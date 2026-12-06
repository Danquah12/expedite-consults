/**
 * TrePath / XTRIKE Infrastructure-as-Code Dataflow & Policy Analyzer (`TP229-IAC`).
 *
 * Covers:
 *   1. Terraform (`.tf`, `.tfvars`): public S3 ACL / public-access-block bypass (CWE-732),
 *      unrestricted 0.0.0.0/0 / ::/0 admin/DB/all-port ingress (CWE-284),
 *      wildcard IAM Allow * / * policies (CWE-250), unencrypted RDS/EBS storage or
 *      publicly accessible DB instances (CWE-311), hardcoded secret literals (CWE-798),
 *      and disabled TLS verification (`insecure = true` / `skip_tls_verify = true`, CWE-295).
 *   2. Kubernetes YAML (`.yml`, `.yaml` containing both `apiVersion:` and `kind:`):
 *      `privileged: true` / `allowPrivilegeEscalation: true` (CWE-250),
 *      `runAsUser: 0` / `runAsNonRoot: false` (CWE-250),
 *      `hostNetwork` / `hostPID` / `hostIPC` / sensitive `hostPath` mounts (CWE-250),
 *      dangerous Linux capabilities (`SYS_ADMIN`, `NET_ADMIN`, `SYS_PTRACE`, `ALL`, CWE-250),
 *      and wildcard RBAC `Role`/`ClusterRole` or `system:anonymous`/`system:unauthenticated`
 *      `ClusterRoleBinding` (CWE-269).
 *
 * Pure module: zero `node:*` imports.
 */
import type { DataflowAnalysisResult, DataflowFinding, DataflowSuppression } from './dataflowEngine.js'
import { detectCloudProvider, resolveStaticRemediation } from './remediationRegistry.js'

const SENSITIVE_PORTS = new Set([22, 3389, 3306, 5432, 27017, 6379, 1433, 9200])
const PLACEHOLDER_SECRET_RE = /^(?:changeme|example|placeholder|dummy|test|sample|none|null|your[-_]|xxx+|\*+|\.\.\.|<[^>]+>|\$\{[^}]+\})$/i

function maskComments(src: string): string {
  const out: string[] = []
  let i = 0
  let quote: string | null = null
  while (i < src.length) {
    const ch = src[i]
    const nx = src[i + 1]
    if (quote) {
      out.push(ch)
      if (ch === '\\' && i + 1 < src.length) {
        out.push(src[i + 1])
        i += 2
        continue
      }
      if (ch === quote) quote = null
      i++
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
      out.push(ch)
      i++
      continue
    }
    if (ch === '#' || (ch === '/' && nx === '/')) {
      while (i < src.length && src[i] !== '\n') {
        out.push(' ')
        i++
      }
      continue
    }
    if (ch === '/' && nx === '*') {
      out.push(' ', ' ')
      i += 2
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) {
        out.push(src[i] === '\n' ? '\n' : ' ')
        i++
      }
      if (i < src.length) {
        out.push(' ', ' ')
        i += 2
      }
      continue
    }
    out.push(ch)
    i++
  }
  return out.join('')
}

function findMatchingBrace(src: string, openIdx: number): number {
  let depth = 0
  let quote: string | null = null
  for (let i = openIdx; i < src.length; i++) {
    const ch = src[i]
    if (quote) {
      if (ch === '\\') {
        i++
        continue
      }
      if (ch === quote) quote = null
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
      continue
    }
    if (ch === '{') depth++
    else if (ch === '}') {
      depth--
      if (depth === 0) return i
    }
  }
  return src.length - 1
}

function lineNumberAt(src: string, offset: number): number {
  let ln = 1
  for (let i = 0; i < offset && i < src.length; i++) {
    if (src[i] === '\n') ln++
  }
  return ln
}

function analyzeTerraform(filePath: string, content: string): DataflowAnalysisResult {
  const lines = content.split(/\r?\n/)
  const masked = maskComments(content)
  const findings: DataflowFinding[] = []
  const suppressions: DataflowSuppression[] = []
  const suppressedSinkLines = new Set<string>()
  const seen = new Set<string>()

  const add = (f: DataflowFinding) => {
    const k = `${f.cwe_id}:${f.line_number}:${f.rule_id}`
    if (seen.has(k)) return
    seen.add(k)
    findings.push({
      ...f,
      remediation: f.remediation || resolveStaticRemediation({
        rule_id: f.rule_id,
        cwe_id: f.cwe_id,
        file_path: filePath,
        evidence_line: f.evidence_line,
        resource_type: f.resource_type
      })
    })
  }

  // Extract top-level blocks (`resource "..." "..." { ... }`, `data ...`, `provider ...`, `locals { ... }`)
  const blockRe = /(?:^|\n)\s*(resource|data|provider|module|variable|locals)\b([^{;\n]*)\{/g
  let bm: RegExpExecArray | null
  const blockRanges: Array<{ kind: string; header: string; body: string; startOffset: number; bodyOffset: number }> = []
  while ((bm = blockRe.exec(masked)) !== null) {
    const openIdx = masked.indexOf('{', bm.index + bm[0].length - 1)
    if (openIdx < 0) continue
    const closeIdx = findMatchingBrace(masked, openIdx)
    blockRanges.push({
      kind: bm[1],
      header: bm[2].trim(),
      body: masked.slice(openIdx + 1, closeIdx),
      startOffset: bm.index,
      bodyOffset: openIdx + 1
    })
    blockRe.lastIndex = closeIdx + 1
  }

  const checkBlock = (body: string, baseOffset: number, header: string) => {
    const bLines = body.split(/\r?\n/)
    const baseLine = lineNumberAt(masked, baseOffset)

    // 1. Public cloud object storage ACL or disabled public-access block (AWS S3, Alibaba Cloud OSS, Azure Blob, GCP GCS)
    if (/(?:aws_s3_bucket|alicloud_oss_bucket|azurerm_storage|google_storage_bucket)/i.test(header) || /\bacl\s*=/.test(body)) {
      const storageProv = detectCloudProvider({ file_path: filePath, resource_type: header, rule_id: 'XTRIKE-IAC-TF-001' })
      const storageLabel =
        storageProv === 'alicloud'
          ? 'Alibaba Cloud OSS ACL'
          : storageProv === 'azure'
          ? 'Azure Storage ACL'
          : storageProv === 'gcp'
          ? 'GCP Cloud Storage ACL'
          : 'AWS S3 ACL'
      bLines.forEach((lnText, i) => {
        const absLn = baseLine + i
        const aclM = /\bacl\s*=\s*"(public-read|public-read-write|authenticated-read)"/i.exec(lnText)
        if (aclM) {
          add({
            rule_id: 'XTRIKE-IAC-TF-001',
            cwe_id: 'CWE-732',
            cwe_name: 'Incorrect Permission Assignment for Critical Resource',
            severity: 'HIGH',
            finding_class: 'PATTERN_CANDIDATE',
            confidence: 'HIGH',
            line_number: absLn,
            evidence_line: (lines[absLn - 1] || lnText).trim().slice(0, 180),
            resource_type: header,
            source_to_sink_trace: `${filePath}:${absLn} ${storageLabel} set to "${aclM[1]}"`,
            semantic_basis: `${storageLabel.replace(' ACL', '')} configuration grants public or all-users ACL access.`,
            remediation: resolveStaticRemediation({
              rule_id: 'XTRIKE-IAC-TF-001',
              cwe_id: 'CWE-732',
              file_path: filePath,
              resource_type: header,
              evidence_line: lnText
            })
          })
        }
        const pabM = /\b(block_public_acls|block_public_policy|ignore_public_acls|restrict_public_buckets)\s*=\s*false\b/i.exec(lnText)
        if (pabM) {
          add({
            rule_id: 'XTRIKE-IAC-TF-001',
            cwe_id: 'CWE-732',
            cwe_name: 'Incorrect Permission Assignment for Critical Resource',
            severity: 'HIGH',
            finding_class: 'PATTERN_CANDIDATE',
            confidence: 'HIGH',
            line_number: absLn,
            evidence_line: (lines[absLn - 1] || lnText).trim().slice(0, 180),
            resource_type: header,
            source_to_sink_trace: `${filePath}:${absLn} ${pabM[1]} = false`,
            semantic_basis: 'Terraform object storage Public Access Block explicitly disables public access protection.',
            remediation: resolveStaticRemediation({
              rule_id: 'XTRIKE-IAC-TF-001',
              cwe_id: 'CWE-732',
              file_path: filePath,
              resource_type: header,
              evidence_line: lnText
            })
          })
        }
      })
    }

    // 2. Ingress 0.0.0.0/0 or ::/0 on admin/DB/all ports
    const ingressRe = /\bingress\s*\{/g
    let im: RegExpExecArray | null
    const subIngress: Array<{ text: string; offset: number }> = []
    while ((im = ingressRe.exec(body)) !== null) {
      const openIdx = body.indexOf('{', im.index)
      const closeIdx = findMatchingBrace(body, openIdx)
      subIngress.push({ text: body.slice(openIdx + 1, closeIdx), offset: baseOffset + openIdx + 1 })
      ingressRe.lastIndex = closeIdx + 1
    }
    const sgCandidates = /aws_security_group(?:_rule)?/i.test(header) && subIngress.length === 0 ? [{ text: body, offset: baseOffset }] : subIngress
    for (const ig of sgCandidates) {
      if (/aws_security_group_rule/i.test(header) && !/type\s*=\s*"ingress"/i.test(ig.text)) continue
      const hasWorldCidr = /"(?:0\.0\.0\.0\/0|::\/0)"/.test(ig.text)
      if (!hasWorldCidr) continue
      const fromM = /\bfrom_port\s*=\s*(-?\d+)/.exec(ig.text)
      const toM = /\bto_port\s*=\s*(-?\d+)/.exec(ig.text)
      const protoM = /\bprotocol\s*=\s*"([^"]+)"/i.exec(ig.text)
      const fromP = fromM ? Number(fromM[1]) : 0
      const toP = toM ? Number(toM[1]) : 65535
      const allProto = protoM?.[1] === '-1' || protoM?.[1]?.toLowerCase() === 'all'
      const spansWide = fromP === 0 && toP >= 1024
      let hitsSensitive = allProto || spansWide
      if (!hitsSensitive) {
        for (const sp of SENSITIVE_PORTS) {
          if (sp >= fromP && sp <= toP) {
            hitsSensitive = true
            break
          }
        }
      }
      if (hitsSensitive) {
        const cidrRelOffset = ig.text.search(/"(?:0\.0\.0\.0\/0|::\/0)"/)
        const absLn = lineNumberAt(masked, ig.offset + Math.max(0, cidrRelOffset))
        add({
          rule_id: 'XTRIKE-IAC-TF-002',
          cwe_id: 'CWE-284',
          cwe_name: 'Improper Access Control',
          severity: 'HIGH',
          finding_class: 'PATTERN_CANDIDATE',
          confidence: 'HIGH',
          line_number: absLn,
          evidence_line: (lines[absLn - 1] || '').trim().slice(0, 180),
          source_to_sink_trace: `${filePath}:${absLn} ingress 0.0.0.0/0 on port range ${fromP}-${toP} (protocol=${protoM?.[1] || 'any'})`,
          semantic_basis: 'Terraform security group exposes administrative, database, or wildcard port range to 0.0.0.0/0 or ::/0.'
        })
      }
    }

    // 3. IAM wildcard policy (`Allow` + `Action: "*"` + `Resource: "*"`)
    const hasAllow = /"Effect"\s*:\s*"Allow"|effect\s*=\s*"Allow"/i.test(body)
    const hasWildAct = /"Action"\s*:\s*(?:"\*"|\[\s*"\*"\s*\])|\bactions\s*=\s*\[\s*"\*"\s*\]/i.test(body)
    const hasWildRes = /"Resource"\s*:\s*(?:"\*"|\[\s*"\*"\s*\])|\bresources\s*=\s*\[\s*"\*"\s*\]/i.test(body)
    if (hasAllow && hasWildAct && hasWildRes) {
      const idx = body.search(/\bresources?\s*=|"Resource"\s*:/i)
      const absLn = lineNumberAt(masked, baseOffset + Math.max(0, idx))
      add({
        rule_id: 'XTRIKE-IAC-TF-003',
        cwe_id: 'CWE-250',
        cwe_name: 'Execution with Unnecessary Privileges',
        severity: 'HIGH',
        finding_class: 'PATTERN_CANDIDATE',
        confidence: 'HIGH',
        line_number: absLn,
        evidence_line: (lines[absLn - 1] || '').trim().slice(0, 180),
        source_to_sink_trace: `${filePath}:${absLn} IAM policy grants Effect=Allow Action=* Resource=*`,
        semantic_basis: 'IAM policy statement allows all actions on all resources without least-privilege scoping.'
      })
    }

    // 4. Unencrypted DB/volume (`XTRIKE-IAC-TF-004` CWE-311) vs publicly accessible DB (`XTRIKE-IAC-TF-007` CWE-284) + 5. TLS skip verify
    bLines.forEach((lnText, i) => {
      const absLn = baseLine + i
      if (/\b(?:storage_encrypted|encrypted)\s*=\s*false\b/i.test(lnText)) {
        add({
          rule_id: 'XTRIKE-IAC-TF-004',
          cwe_id: 'CWE-311',
          cwe_name: 'Missing Encryption of Sensitive Data',
          severity: 'MEDIUM',
          finding_class: 'PATTERN_CANDIDATE',
          confidence: 'HIGH',
          line_number: absLn,
          evidence_line: (lines[absLn - 1] || lnText).trim().slice(0, 180),
          resource_type: header,
          source_to_sink_trace: `${filePath}:${absLn} ${lnText.trim()}`,
          semantic_basis: 'Terraform storage/database resource explicitly disables encryption at rest.'
        })
      }
      if (/aws_db_instance|aws_rds_cluster|alicloud_db_instance|azurerm_mssql_server|google_sql_database_instance/i.test(header) && /\bpublicly_accessible\s*=\s*true\b/i.test(lnText)) {
        add({
          rule_id: 'XTRIKE-IAC-TF-007',
          cwe_id: 'CWE-284',
          cwe_name: 'Improper Access Control',
          severity: 'HIGH',
          finding_class: 'PATTERN_CANDIDATE',
          confidence: 'HIGH',
          line_number: absLn,
          evidence_line: (lines[absLn - 1] || lnText).trim().slice(0, 180),
          resource_type: header,
          source_to_sink_trace: `${filePath}:${absLn} ${lnText.trim()}`,
          semantic_basis: 'Terraform managed database instance enables public network accessibility (publicly_accessible = true).'
        })
      }
      if (/\b(?:insecure|skip_tls_verify)\s*=\s*true\b/i.test(lnText)) {
        add({
          rule_id: 'XTRIKE-IAC-TF-006',
          cwe_id: 'CWE-295',
          cwe_name: 'Improper Certificate Validation',
          severity: 'HIGH',
          finding_class: 'PATTERN_CANDIDATE',
          confidence: 'HIGH',
          line_number: absLn,
          evidence_line: (lines[absLn - 1] || lnText).trim().slice(0, 180),
          source_to_sink_trace: `${filePath}:${absLn} ${lnText.trim()}`,
          semantic_basis: 'Terraform provider/module explicitly disables TLS certificate validation.'
        })
      }
    })
  }

  for (const blk of blockRanges) {
    checkBlock(blk.body, blk.bodyOffset, blk.header)
  }

  // 5. Hardcoded secrets in `.tf` and `.tfvars`
  lines.forEach((rawLine, idx) => {
    const absLn = idx + 1
    const ml = maskComments(rawLine)
    const secM = /\b(?:master_password|db_password|admin_password|password|secret_key|access_key|api_token|private_key)\s*=\s*"([^"]{4,})"/i.exec(ml)
    if (secM) {
      const val = secM[1].trim()
      if (!PLACEHOLDER_SECRET_RE.test(val) && !val.includes('${') && !/^var\.|^data\.|^local\./i.test(val)) {
        const redacted = rawLine.trim().replace(val, `${val.slice(0, 2)}***REDACTED***`).slice(0, 180)
        add({
          rule_id: 'XTRIKE-IAC-TF-005',
          cwe_id: 'CWE-798',
          cwe_name: 'Use of Hard-coded Credentials',
          severity: 'HIGH',
          finding_class: 'PATTERN_CANDIDATE',
          confidence: 'MEDIUM',
          line_number: absLn,
          evidence_line: redacted,
          source_to_sink_trace: `${filePath}:${absLn} hardcoded credential attribute`,
          semantic_basis: 'Terraform/tfvars configuration assigns a non-variable literal to a credential attribute.'
        })
      }
    }
  })

  return { findings, suppressions, suppressedSinkLines, analyzedLanguage: 'iac' }
}

function analyzeKubernetesYaml(filePath: string, content: string): DataflowAnalysisResult {
  const lines = content.split(/\r?\n/)
  const findings: DataflowFinding[] = []
  const suppressions: DataflowSuppression[] = []
  const suppressedSinkLines = new Set<string>()
  const seen = new Set<string>()

  const add = (f: DataflowFinding) => {
    const k = `${f.cwe_id}:${f.line_number}:${f.rule_id}`
    if (seen.has(k)) return
    seen.add(k)
    findings.push({
      ...f,
      remediation: f.remediation || resolveStaticRemediation({
        rule_id: f.rule_id,
        cwe_id: f.cwe_id,
        file_path: filePath,
        evidence_line: f.evidence_line,
        resource_type: f.resource_type
      })
    })
  }

  // Split into multi-doc YAML chunks while preserving exact 1-based line offsets
  const docs: Array<{ startLine: number; lines: string[] }> = []
  let cur: { startLine: number; lines: string[] } = { startLine: 1, lines: [] }
  lines.forEach((ln, idx) => {
    if (/^---\s*(?:#.*)?$/.test(ln)) {
      if (cur.lines.length > 0) docs.push(cur)
      cur = { startLine: idx + 2, lines: [] }
    } else {
      cur.lines.push(ln)
    }
  })
  if (cur.lines.length > 0) docs.push(cur)

  for (const doc of docs) {
    const docText = doc.lines.join('\n')
    const isK8s = /^\s*apiVersion\s*:/m.test(docText) && /^\s*kind\s*:/m.test(docText)
    if (!isK8s) continue

    const kindM = /^\s*kind\s*:\s*([A-Za-z0-9_]+)/m.exec(docText)
    const kind = kindM ? kindM[1] : ''

    for (let i = 0; i < doc.lines.length; i++) {
      const raw = doc.lines[i]
      const clean = raw.replace(/#.*$/, '')
      const absLn = doc.startLine + i
      const evidence = raw.trim().slice(0, 180)

      if (/\b(?:privileged|allowPrivilegeEscalation)\s*:\s*true\b/i.test(clean)) {
        add({
          rule_id: 'XTRIKE-IAC-K8S-001',
          cwe_id: 'CWE-250',
          cwe_name: 'Execution with Unnecessary Privileges',
          severity: 'HIGH',
          finding_class: 'PATTERN_CANDIDATE',
          confidence: 'HIGH',
          line_number: absLn,
          evidence_line: evidence,
          source_to_sink_trace: `${filePath}:${absLn} (${kind}) ${clean.trim()}`,
          semantic_basis: 'Kubernetes container securityContext runs privileged or permits privilege escalation.'
        })
      }

      if (/\brunAsUser\s*:\s*0\b/i.test(clean) || /\brunAsNonRoot\s*:\s*false\b/i.test(clean)) {
        add({
          rule_id: 'XTRIKE-IAC-K8S-002',
          cwe_id: 'CWE-250',
          cwe_name: 'Execution with Unnecessary Privileges',
          severity: 'HIGH',
          finding_class: 'PATTERN_CANDIDATE',
          confidence: 'HIGH',
          line_number: absLn,
          evidence_line: evidence,
          source_to_sink_trace: `${filePath}:${absLn} (${kind}) ${clean.trim()}`,
          semantic_basis: 'Kubernetes pod/container permits running as UID 0 (root).'
        })
      }

      if (/\b(?:hostNetwork|hostPID|hostIPC)\s*:\s*true\b/i.test(clean)) {
        add({
          rule_id: 'XTRIKE-IAC-K8S-003',
          cwe_id: 'CWE-250',
          cwe_name: 'Execution with Unnecessary Privileges',
          severity: 'HIGH',
          finding_class: 'PATTERN_CANDIDATE',
          confidence: 'HIGH',
          line_number: absLn,
          evidence_line: evidence,
          source_to_sink_trace: `${filePath}:${absLn} (${kind}) ${clean.trim()}`,
          semantic_basis: 'Kubernetes Pod shares host network, PID, or IPC namespace.'
        })
      }

      if (/\bhostPath\s*:/i.test(clean)) {
        const nextChunk = doc.lines.slice(i, i + 4).join(' ')
        const hpM = /\bpath\s*:\s*['"]?(\/(?:etc|var\/run\/docker\.sock|root)?\b|\/(?=\s|$))['"]?/i.exec(nextChunk)
        if (hpM) {
          add({
            rule_id: 'XTRIKE-IAC-K8S-003',
            cwe_id: 'CWE-250',
            cwe_name: 'Execution with Unnecessary Privileges',
            severity: 'HIGH',
            finding_class: 'PATTERN_CANDIDATE',
            confidence: 'HIGH',
            line_number: absLn,
            evidence_line: evidence,
            source_to_sink_trace: `${filePath}:${absLn} (${kind}) hostPath mounts sensitive host path ${hpM[1]}`,
            semantic_basis: 'Kubernetes hostPath volume exposes sensitive host filesystem or Docker socket.'
          })
        }
      }

      if (/\bcapabilities\s*:/i.test(clean)) {
        const capBlock = doc.lines.slice(i, i + 8).join('\n')
        const capM = /-\s*['"]?(SYS_ADMIN|NET_ADMIN|SYS_PTRACE|ALL)['"]?/i.exec(capBlock)
        if (capM) {
          add({
            rule_id: 'XTRIKE-IAC-K8S-004',
            cwe_id: 'CWE-250',
            cwe_name: 'Execution with Unnecessary Privileges',
            severity: 'MEDIUM',
            finding_class: 'PATTERN_CANDIDATE',
            confidence: 'HIGH',
            line_number: absLn,
            evidence_line: evidence,
            source_to_sink_trace: `${filePath}:${absLn} (${kind}) adds dangerous Linux capability ${capM[1]}`,
            semantic_basis: 'Kubernetes securityContext grants overly broad Linux kernel capability.'
          })
        }
      }
    }

    // RBAC Role / ClusterRole wildcard & anonymous cluster-admin binding
    if (/^(?:Cluster)?Role$/i.test(kind)) {
      const hasWildVerbs = /verbs\s*:[^\n]*\*/i.test(docText) || /verbs\s*:\s*\n(?:\s*-\s*['"]?\*['"]?)/i.test(docText)
      const hasWildRes =
        /resources\s*:[^\n]*(?:\*|secrets)/i.test(docText) || /resources\s*:\s*\n(?:\s*-\s*['"]?(?:\*|secrets)['"]?)/i.test(docText)
      if (hasWildVerbs && hasWildRes) {
        const ruleLn = doc.startLine + Math.max(0, doc.lines.findIndex((l) => /verbs\s*:/i.test(l)))
        add({
          rule_id: 'XTRIKE-IAC-K8S-005',
          cwe_id: 'CWE-269',
          cwe_name: 'Improper Privilege Management',
          severity: 'HIGH',
          finding_class: 'PATTERN_CANDIDATE',
          confidence: 'HIGH',
          line_number: ruleLn,
          evidence_line: (lines[ruleLn - 1] || '').trim().slice(0, 180),
          source_to_sink_trace: `${filePath}:${ruleLn} (${kind}) wildcard verbs on wildcard/secrets resources`,
          semantic_basis: 'Kubernetes RBAC Role/ClusterRole permits wildcard verbs over cluster resources or secrets.'
        })
      }
    } else if (/^(?:Cluster)?RoleBinding$/i.test(kind)) {
      const hasAdmin = /\bname\s*:\s*['"]?cluster-admin['"]?/i.test(docText)
      const hasAnon = /\bname\s*:\s*['"]?(?:system:anonymous|system:unauthenticated)['"]?/i.test(docText)
      if (hasAdmin && hasAnon) {
        const bLn = doc.startLine + Math.max(0, doc.lines.findIndex((l) => /system:(?:anonymous|unauthenticated)/i.test(l)))
        add({
          rule_id: 'XTRIKE-IAC-K8S-005',
          cwe_id: 'CWE-269',
          cwe_name: 'Improper Privilege Management',
          severity: 'HIGH',
          finding_class: 'PATTERN_CANDIDATE',
          confidence: 'HIGH',
          line_number: bLn,
          evidence_line: (lines[bLn - 1] || '').trim().slice(0, 180),
          source_to_sink_trace: `${filePath}:${bLn} (${kind}) binds cluster-admin to anonymous/unauthenticated subject`,
          semantic_basis: 'Kubernetes RBAC RoleBinding binds cluster-admin to anonymous or unauthenticated subjects.'
        })
      }
    }
  }

  return { findings, suppressions, suppressedSinkLines, analyzedLanguage: 'iac' }
}

export function analyzeIacDataflow(filePath: string, content: string): DataflowAnalysisResult {
  const lp = filePath.toLowerCase()
  if (/\.(?:tf|tfvars)$/i.test(lp)) {
    return analyzeTerraform(filePath, content)
  }
  if (/\.(?:yml|yaml)$/i.test(lp)) {
    return analyzeKubernetesYaml(filePath, content)
  }
  return { findings: [], suppressions: [], suppressedSinkLines: new Set(), analyzedLanguage: 'none' }
}
