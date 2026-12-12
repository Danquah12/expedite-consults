import crypto from 'node:crypto'
import zlib from 'node:zlib'
import { Readable } from 'node:stream'
import { parse as parseTsEstree } from '@typescript-eslint/typescript-estree'
import { classifySubmittedTarget } from './targetClassifier.js'
import { TREPATH_BUILD_MANIFEST } from './buildManifest.js'
import { writePrivateJson, readPrivateJson } from './blobStore.js'
import { validateFindingCweSemantics } from './cweTaxonomyValidator.js'
import {
  findExecSink,
  findHtmlSink,
  classifySqlConstruction,
  classifySecretLine,
  redactSecretValue,
  classifyProviderKey,
  SECRET_SUPPRESS_ANNOT_RE,
  TAINT_SOURCE_RE,
  VERIFIED_NPM_ADVISORIES,
  VERIFIED_PYPI_ADVISORIES,
  parseDeclaredVersion,
  versionInRanges
} from './staticSemantics.js'
import { analyzeDataflow, analyzeJsTsProject, analyzePhpProject } from './dataflowEngine.js'
import { analyzeGoProject } from './goDataflow.js'
import { analyzeCSharpProject } from './csharpDataflow.js'
import { analyzeRustProject } from './rustDataflow.js'
import { analyzeCppProject } from './cppDataflow.js'
import { type JavaProjectIndex, buildJavaProjectIndex } from './javaDataflow.js'
import { analyzePythonProject, buildPythonProjectExternals, type FnSummary, type PythonProjectFile } from './pythonDataflow.js'
import { misuseFindings } from './misuseRules.js'
import { isLockfilePath, parseSupplyChain, matchLocalAdvisories, matchOsvAdvisories, dedupeMatches, buildCycloneDxSbom, type AdvisoryMatch, type OsvStatus } from './supplyChain.js'
import { analyzeScaReachability, scaMatchKey, type ScaReachabilityStatus } from './scaReachability.js'
import { resolveStaticRemediation } from './remediationRegistry.js'

/**
 * TrePath 2.27.0 (TP227.0) — XTRIKE Deep GitHub Tarball Acquisition, TypeScript Compiler AST & Multi-Mode SAST/SCA/IaC/Secret Engine.
 *
 * Uses immutable commit-pinned tarball streaming (codeload.github.com/tar.gz) + git-upload-pack HEAD SHA
 * discovery so repository analysis is immune to unauthenticated GitHub REST API rate limits, verifies
 * per-file SHA-256 hashes & exact 1-based line numbers, supports 3 distinct assessment modes
 * (rapid | comprehensive | deep), detects .gitmodules submodules & Git LFS pointers, partitions large
 * files with syntax-aware chunking, NEVER treats README-only fetches as completed SAST, and produces
 * complete Section 5.3 static/dependency evidence records cleanly separated from HTTP/TLS.
 */

export type XtrikeScanMode = 'rapid' | 'comprehensive' | 'deep'

export type XtrikeExecutionStateDetail =
  | 'REPOSITORY_DISCOVERED'
  | 'SOURCE_ACQUISITION_FAILED'
  | 'README_ONLY_NOT_SAST'
  | 'SOURCE_PARTIALLY_ACQUIRED'
  | 'MANIFEST_ONLY_ANALYZED'
  | 'SAST_PARTIAL_COMPLETED'
  | 'SAST_FULL_COMPLETED'
  | 'SCA_COMPLETED'
  | 'SCAN_FAILED'
  | 'EVIDENCE_VALIDATED'

export interface AnalyzedFileManifestEntry {
  file_path: string
  sha256: string
  bytes: number
  lines: number
  kind: 'MANIFEST' | 'SOURCE'
  findings_count: number
}

export interface SastScaFinding {
  rule_id: string
  scanner_name: string
  scanner_version: string
  category: 'SAST' | 'SCA' | 'IAC' | 'SECRET_SCAN'
  severity: 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO'
  confidence: 'HIGH' | 'MEDIUM'
  cwe_id: string
  cwe_name: string
  repository_url: string
  commit_sha: string
  file_path: string
  line_number: number
  file_sha256: string
  evidence_line: string
  source_to_sink_trace: string
  dependency_name: string | null
  installed_version: string | null
  advisory_ref: string | null
  verification_status: 'STATIC_PATTERN_MATCHED_NOT_RUNTIME_EXPLOITED'
  /**
   * Semantic classification (TrePath 2.28.0). A PATTERN_CANDIDATE is a sink/literal match whose attacker
   * reachability is NOT established; DANGEROUS_API_OBSERVATION is a sink with constant-only input (informational);
   * FIXTURE_CREDENTIAL is a literal credential located in a test/fixture/sample path.
   */
  finding_class?:
    | 'PATTERN_CANDIDATE'
    | 'SAME_LINE_TAINT_SOURCE'
    | 'DATAFLOW_TAINT_CONFIRMED'
    | 'INTERPROCEDURAL_TAINT_CONFIRMED'
    | 'DANGEROUS_API_OBSERVATION'
    | 'FIXTURE_CREDENTIAL'
    | 'DEVELOPMENT_CREDENTIAL'
    | 'DEPENDENCY_POLICY_OBSERVATION'
  /** production | development | fixture classification of a credential literal */
  secret_context?: string
  /** Human-readable basis for the classification (what was and was not established). */
  semantic_basis?: string
  /** True when a secret literal was replaced by a redaction marker in `evidence_line`. */
  evidence_redacted?: boolean
  reachability_status?: ScaReachabilityStatus
  reachability_evidence?: string
  remediation: string
  xtrike_job_id: string
  evidence_sha256: string
}

function sha256(input: string | Buffer): string {
  return crypto.createHash('sha256').update(input).digest('hex')
}

export function isManifestPath(p: string): boolean {
  const base = p.split('/').pop() || p
  return /^(package\.json|package-lock\.json|requirements.*\.txt|composer\.json|pom\.xml|go\.mod|Cargo\.toml|Gemfile|Dockerfile.*|docker-compose\.ya?ml|\.env.*)$/i.test(base)
}

/** Languages/templates with NO analyzer in this engine: security-relevant but unsupported (must be disclosed, never silently dropped). */
const UNSUPPORTED_SECURITY_RELEVANT_RE = /\.(asp|aspx|ascx|ashx|vbhtml|phtml|tpl|svelte|html?|kt|kts|scala|groovy|swift|m|mm|pl|pm|lua|dart|ex|exs|clj|vb|fs|ps1|bat|cmd|gradle|properties|ini|conf|xml|json|toml)$/i

export type FileDisposition =
  | 'MANIFEST'
  | 'LOCKFILE_SUPPLY_CHAIN'
  | 'ANALYZABLE_SOURCE'
  | 'EXCLUDED_VENDOR_OR_BUILD_DIRECTORY'
  | 'EXCLUDED_TEST_DIRECTORY'
  | 'EXCLUDED_GENERATED_OR_MINIFIED'
  | 'EXCLUDED_BINARY_OR_MEDIA'
  | 'EXCLUDED_DOCUMENTATION'
  | 'UNSUPPORTED_SECURITY_RELEVANT_LANGUAGE'
  | 'EXCLUDED_OTHER'

/** Every archive entry receives exactly one disposition so coverage can be audited (no silent narrowing of 'eligible'). */
export function classifyFileDisposition(p: string): FileDisposition {
  if (isLockfilePath(p) && !/(^|\/)requirements[\w.-]*\.txt$/i.test(p)) return 'LOCKFILE_SUPPLY_CHAIN'
  if (isManifestPath(p)) return 'MANIFEST'
  if (/(^|\/)(node_modules|vendor|\.git|dist|build|target|coverage|bower_components|site-packages|__pycache__)\//i.test(p)) return 'EXCLUDED_VENDOR_OR_BUILD_DIRECTORY'
  if (/\.(min\.js|min\.css|map|bundle\.js|chunk\.js)$/i.test(p)) return 'EXCLUDED_GENERATED_OR_MINIFIED'
  if (/\.(png|jpe?g|gif|svg|ico|webp|bmp|woff2?|ttf|eot|otf|pdf|jar|war|ear|zip|gz|tgz|bz2|7z|class|exe|dll|so|dylib|bin|mp[34]|mov|avi|wav|ogg)$/i.test(p)) return 'EXCLUDED_BINARY_OR_MEDIA'
  if (/\.(md|markdown|txt|rst|adoc|rtf|csv|log)$/i.test(p) || /(^|\/)(LICENSE|NOTICE|CHANGELOG|AUTHORS|CONTRIBUTING)(\..*)?$/i.test(p)) return 'EXCLUDED_DOCUMENTATION'
  if (/(^|\/)(test|tests|__tests__|spec|cypress|e2e)\//i.test(p) || /\.(spec|test)\.(ts|tsx|js|jsx)$/i.test(p)) return 'EXCLUDED_TEST_DIRECTORY'
  if (/\.(js|jsx|mjs|cjs|ts|tsx|py|php|java|jsp|jspx|jspf|go|rb|cs|rs|c|cc|cpp|cxx|h|hpp|tf|tfvars|cshtml|ejs|vue|erb|hbs|handlebars|twig|yml|yaml|sql|sh)$/i.test(p)) return 'ANALYZABLE_SOURCE'
  if (/(^|\/)(\.eslintrc\.json|\.prettierrc\.json|\.babelrc\.json|\.stylelintrc\.json|tsconfig[\w.-]*\.json|jsconfig\.json|manifest\.json|[^/]+\.postman_collection\.json)$/i.test(p)) return 'EXCLUDED_OTHER'
  if (UNSUPPORTED_SECURITY_RELEVANT_RE.test(p)) return 'UNSUPPORTED_SECURITY_RELEVANT_LANGUAGE'
  return 'EXCLUDED_OTHER'
}

function isEligibleSourcePath(p: string): boolean {
  if (
    /(^|\/)(node_modules|vendor|\.git|dist|build|target|coverage|assets|images|static\/vendor|fonts|test|tests|__tests__|spec|cypress|e2e|i18n|locales)\//i.test(
      p
    )
  ) {
    return false
  }
  if (/\.(min\.js|min\.css|map|png|jpe?g|gif|svg|ico|woff2?|ttf|eot|pdf|jar|war|zip|gz|spec\.ts|test\.ts|test\.js|spec\.js)$/i.test(p)) {
    return false
  }
  return /\.(js|jsx|mjs|cjs|ts|tsx|py|php|java|jsp|jspx|jspf|go|rb|cs|rs|c|cc|cpp|cxx|h|hpp|tf|tfvars|cshtml|ejs|vue|erb|hbs|handlebars|twig|yml|yaml|sql|sh)$/i.test(p)
}

export interface AnalyzeFileContext {
  /** key=value pairs from the project's .properties files (resolves getProperty(key, default) calls) */
  projectProperties?: Record<string, string>
  javaIndex?: JavaProjectIndex
  jspFiles?: Map<string, string>
  pythonExternals?: Map<string, FnSummary>
  repositoryUrl?: string
  commitSha?: string
  xtrikeJobId?: string
  fileSha256?: string
  maxFindingsPerFile?: number
  /** Called for every candidate the semantic layer suppressed (constant HTML, guarded sink, masked/variable secret...). */
  onSemanticSuppression?: (rec: {
    rule_id: string
    file_path: string
    line_number: number
    reason: string
    evidence_line: string
  }) => void
}

function partitionLargeTextSyntaxAware(content: string, maxChunkChars = 90000): Array<{ text: string; baseLineOffset: number }> {
  if (content.length <= maxChunkChars) {
    return [{ text: content, baseLineOffset: 0 }]
  }
  const chunks: Array<{ text: string; baseLineOffset: number }> = []
  const lines = content.split(/\r?\n/)
  let curLines: string[] = []
  let curChars = 0
  let startLineIdx = 0
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i]
    curLines.push(ln)
    curChars += ln.length + 1
    if (curChars >= maxChunkChars && (/^\s*[}\]);]?\s*$/.test(ln) || curChars >= maxChunkChars + 15000)) {
      chunks.push({ text: curLines.join('\n'), baseLineOffset: startLineIdx })
      curLines = []
      curChars = 0
      startLineIdx = i + 1
    }
  }
  if (curLines.length > 0) {
    chunks.push({ text: curLines.join('\n'), baseLineOffset: startLineIdx })
  }
  return chunks
}

function isAstSafeLiteralFalse(expr: any): boolean {
  if (!expr || typeof expr !== 'object') return false
  return expr.type === 'Literal' && (expr.value === false || expr.value === 0)
}

function getCalleeName(callee: any): string {
  if (!callee || typeof callee !== 'object') return ''
  if (callee.type === 'Identifier') return String(callee.name || '')
  if (callee.type === 'MemberExpression') {
    const obj = getCalleeName(callee.object)
    const prop = callee.property?.type === 'Identifier' ? String(callee.property.name || '') : ''
    return obj && prop ? `${obj}.${prop}` : prop || obj
  }
  return ''
}

function analyzeJsTsCompilerAst(
  filePath: string,
  content: string,
  add: (
    rule_id: string,
    category: SastScaFinding['category'],
    severity: SastScaFinding['severity'],
    cwe_id: string,
    cwe_name: string,
    lineNumber: number,
    line: string,
    trace: string,
    remediation: string
  ) => void
): boolean {
  const lp = filePath.toLowerCase()
  if (!/\.(js|jsx|ts|tsx|mjs|cjs)$/i.test(lp) || lp.endsWith('.d.ts')) return false
  try {
    const ast = parseTsEstree(content, {
      loc: true,
      range: false,
      jsx: lp.endsWith('.jsx') || lp.endsWith('.tsx') || lp.endsWith('.js'),
      errorOnUnknownASTType: false
    })
    const lines = content.split(/\r?\n/)

    const visit = (node: any) => {
      if (!node || typeof node !== 'object') return
      if (node.type === 'IfStatement' && isAstSafeLiteralFalse(node.test)) {
        if (node.alternate) visit(node.alternate)
        return
      }
      if (node.type === 'CallExpression' || node.type === 'NewExpression') {
        const exprTxt = getCalleeName(node.callee)
        const ln = Number(node.loc?.start?.line || 1)
        const srcLine = lines[ln - 1] || exprTxt
        const args: any[] = Array.isArray(node.arguments) ? node.arguments : []
        if (/^(eval|Function)$/i.test(exprTxt) || exprTxt.endsWith('.eval')) {
          // eval("literal") / Function("literal") has no attacker-controlled input: observation only.
          const constEval = args.length > 0 && args.every((a) => a?.type === 'Literal' && typeof a.value === 'string')
          add(
            constEval ? 'XTRIKE-AST-JS-001-OBS' : 'XTRIKE-AST-JS-001',
            'SAST',
            constEval ? 'INFO' : TAINT_SOURCE_RE.test(srcLine) ? 'HIGH' : 'MEDIUM',
            constEval ? 'CWE-676' : 'CWE-94',
            'Improper Control of Generation of Code (AST Verified Call)',
            ln,
            srcLine,
            `Compiler AST (typescript-estree) confirmed ${exprTxt}() invocation in ${filePath}:${ln}`,
            'Remove dynamic eval/Function execution and replace with static allowlisted dispatch.'
          )
        } else if (/(\bexec\b|\bexecSync\b)/.test(exprTxt) && !/execFile/.test(exprTxt) && args.length > 0 && args[0]?.type !== 'Literal') {
          add(
            'XTRIKE-AST-JS-002',
            'SAST',
            'HIGH',
            'CWE-78',
            'OS Command Injection via Dynamic Shell Invocation',
            ln,
            srcLine,
            `Compiler AST confirmed dynamic shell call ${exprTxt}(...) with non-literal argument in ${filePath}:${ln}`,
            'Replace exec/execSync shell strings with execFile(bin, [args]) and validate arguments.'
          )
        } else if (/\.(query|execute)$/.test(exprTxt) && args.length > 0 && (args[0]?.type === 'BinaryExpression' || args[0]?.type === 'TemplateLiteral')) {
          add(
            'XTRIKE-AST-JS-003',
            'SAST',
            'HIGH',
            'CWE-89',
            'SQL Injection via AST Template/Concatenated Query',
            ln,
            srcLine,
            `Compiler AST confirmed interpolated/concatenated SQL expression passed to ${exprTxt}() in ${filePath}:${ln}`,
            'Use parameterized placeholders (? or $1) instead of string concatenation or template literals.'
          )
        }
      }
      for (const k of Object.keys(node)) {
        if (k === 'parent' || k === 'loc' || k === 'range') continue
        const v = (node as any)[k]
        if (Array.isArray(v)) {
          for (const item of v) {
            if (item && typeof item.type === 'string') visit(item)
          }
        } else if (v && typeof v.type === 'string') {
          visit(v)
        }
      }
    }
    visit(ast)
    return true
  } catch {
    return false
  }
}

export function analyzeFileContent(
  filePath: string,
  content: string,
  ctx: AnalyzeFileContext = {}
): SastScaFinding[] {
  const out: SastScaFinding[] = []
  const maxFindingsHere = ctx.maxFindingsPerFile ?? 30
  const fileSha = ctx.fileSha256 || sha256(Buffer.from(content, 'utf8'))
  const repoUrl = ctx.repositoryUrl || 'unknown'
  const commitSha = ctx.commitSha || 'HEAD_UNRESOLVED'
  const jobId = ctx.xtrikeJobId || 'XTRIKE-STATIC'
  const seenKey = new Set<string>()
  const suppressedSinkKeys = new Set<string>()

  const add = (
    rule_id: string,
    category: SastScaFinding['category'],
    severity: SastScaFinding['severity'],
    cwe_id: string,
    cwe_name: string,
    lineNumber: number,
    line: string,
    trace: string,
    remediation: string,
    dep?: { name: string; version: string; advisory: string | null },
    opts?: {
      finding_class?: SastScaFinding['finding_class']
      semantic_basis?: string
      confidence?: SastScaFinding['confidence']
      /** Display line override (e.g. secret value redacted). The evidence hash is still computed from the RAW line. */
      displayLine?: string
      evidence_redacted?: boolean
      secret_context?: string
      bypassSuppressionCheck?: boolean
    }
  ) => {
    if (out.length >= maxFindingsHere) return
    if (!opts?.bypassSuppressionCheck && suppressedSinkKeys.has(`${cwe_id}:${lineNumber}`)) return
    const rawTrimmed = line.trim().slice(0, 140)
    const trimmed = (opts?.displayLine ?? line).trim().slice(0, 140)
    if (rawTrimmed.length > 300) return
    const key = `${cwe_id}:${lineNumber}:${rawTrimmed.slice(0, 48)}`
    if (seenKey.has(key)) return
    seenKey.add(key)
    out.push({
      rule_id,
      scanner_name: rule_id.startsWith('XTRIKE-DF-')
        ? 'XTRIKE-Dataflow-AST'
        : rule_id.startsWith('XTRIKE-AST-')
        ? 'XTRIKE-Compiler-AST'
        : 'XTRIKE-SAST-SCA',
      scanner_version: TREPATH_BUILD_MANIFEST.platform_version,
      category,
      severity,
      // Confidence is decided by the rule that matched (opts.confidence). The old line-text heuristic
      // (`/_GET|_POST|shell=True|innerHTML/`) promoted constant `innerHTML = '...'` assignments to HIGH.
      confidence:
        opts?.confidence ??
        (dep || category === 'SECRET_SCAN' || rule_id.startsWith('XTRIKE-AST-') ? 'HIGH' : 'MEDIUM'),
      cwe_id,
      cwe_name,
      repository_url: repoUrl,
      commit_sha: commitSha,
      file_path: filePath,
      line_number: lineNumber,
      file_sha256: fileSha,
      evidence_line: trimmed,
      source_to_sink_trace: trace,
      dependency_name: dep?.name ?? null,
      installed_version: dep?.version ?? null,
      advisory_ref: dep?.advisory ?? null,
      verification_status: 'STATIC_PATTERN_MATCHED_NOT_RUNTIME_EXPLOITED',
      finding_class: opts?.finding_class ?? 'PATTERN_CANDIDATE',
      semantic_basis:
        opts?.semantic_basis ??
        'Line-level pattern match; attacker reachability and guards were NOT verified (no CFG/def-use/interprocedural dataflow).',
      evidence_redacted: opts?.evidence_redacted,
      secret_context: opts?.secret_context,
      remediation,
      xtrike_job_id: jobId,
      evidence_sha256: sha256(`${repoUrl}@${commitSha}:${filePath}:${lineNumber}:${rawTrimmed}`)
    })
  }

  const lowerPath = filePath.toLowerCase()
  const isDocOrTest = lowerPath.endsWith('.md') || lowerPath.endsWith('.txt')

  if (!isDocOrTest) {
    for (const mf of misuseFindings(filePath, content)) {
      add(
        `XTRIKE-MISUSE-${mf.rule_suffix}`,
        'SAST',
        mf.severity,
        mf.cwe_id,
        mf.cwe_name,
        mf.line_number,
        mf.evidence_line,
        `Deterministic insecure-API usage in ${filePath}:${mf.line_number}: ${mf.basis}`,
        mf.remediation,
        undefined,
        { finding_class: 'PATTERN_CANDIDATE', semantic_basis: `${mf.basis} Attacker reachability was NOT analyzed (line-level rule).`, confidence: 'HIGH' }
      )
    }
    const df = analyzeDataflow(filePath, content, { properties: ctx.projectProperties, index: ctx.javaIndex, jspFiles: ctx.jspFiles, pythonExternals: ctx.pythonExternals })
    for (const sk of df.suppressedSinkLines) {
      suppressedSinkKeys.add(sk)
    }
    for (const sup of df.suppressions) {
      ctx.onSemanticSuppression?.({
        rule_id: sup.rule_id,
        file_path: sup.file_path,
        line_number: sup.line_number,
        reason: sup.reason,
        evidence_line: sup.evidence_line
      })
    }
    for (const dfFinding of df.findings) {
      suppressedSinkKeys.add(`${dfFinding.cwe_id}:${dfFinding.line_number}`)
      add(
        dfFinding.rule_id,
        'SAST',
        dfFinding.severity,
        dfFinding.cwe_id,
        dfFinding.cwe_name,
        dfFinding.line_number,
        dfFinding.evidence_line,
        dfFinding.source_to_sink_trace,
        dfFinding.remediation ||
          resolveStaticRemediation({
            rule_id: dfFinding.rule_id,
            cwe_id: dfFinding.cwe_id,
            file_path: filePath,
            evidence_line: dfFinding.evidence_line,
            resource_type: dfFinding.resource_type
          }),
        undefined,
        {
          finding_class: dfFinding.finding_class,
          semantic_basis: dfFinding.semantic_basis,
          confidence: dfFinding.confidence ?? 'HIGH',
          bypassSuppressionCheck: true
        }
      )
    }
  }

  const chunks = partitionLargeTextSyntaxAware(content, 90000)
  for (const chunk of chunks) {
    if (!isDocOrTest) {
      analyzeJsTsCompilerAst(filePath, chunk.text, (r, cat, sev, cwe, cweName, ln, lnStr, tr, rem) =>
        add(
          r,
          cat,
          sev,
          cwe,
          cweName,
          ln + chunk.baseLineOffset,
          lnStr,
          tr,
          rem,
          undefined,
          r.endsWith('-OBS')
            ? {
                finding_class: 'DANGEROUS_API_OBSERVATION',
                semantic_basis: 'Compiler AST: call has constant string arguments only; no attacker-controlled input.',
                confidence: 'MEDIUM'
              }
            : undefined
        )
      )
    }
  }

  const lines = content.split(/\r?\n/)

  if (!isDocOrTest) {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      if (line.length > 500) continue // skip minified bundles
      const isComment = /^\s*(\/\/|#|\/\*|\*)/.test(line)
      const ln = i + 1

      if (!isComment) {
        const execSink = findExecSink(line)
        const htmlSink = findHtmlSink(line)
        const secretVerdict = classifySecretLine(line, filePath)
        if (htmlSink && (htmlSink.cls === 'CONSTANT' || htmlSink.cls === 'GUARDED')) {
          ctx.onSemanticSuppression?.({
            rule_id: 'XTRIKE-SAST-002',
            file_path: filePath,
            line_number: ln,
            reason: htmlSink.cls === 'CONSTANT' ? 'CONSTANT_HTML_ASSIGNMENT_NO_ATTACKER_INPUT' : 'SANITIZER_GUARDS_HTML_SINK',
            evidence_line: line.trim().slice(0, 140)
          })
        }
        if (secretVerdict && secretVerdict.kind === 'SUPPRESS') {
          ctx.onSemanticSuppression?.({
            rule_id: 'XTRIKE-SEC-001',
            file_path: filePath,
            line_number: ln,
            reason: secretVerdict.reason,
            evidence_line: line.trim().slice(0, 140).replace(/(['"])[^'"\s]{6,}\1/, '$1[VALUE]$1')
          })
        }
        if (execSink) {
          if (execSink.argClass === 'CONSTANT') {
            add(
              'XTRIKE-SAST-001-OBS',
              'SAST',
              'INFO',
              'CWE-676',
              'Use of Potentially Dangerous Function (constant arguments)',
              ln,
              line,
              `${execSink.api}() invoked with constant-only arguments in ${filePath}:${ln}; no attacker-controlled input reaches the call on this line`,
              'No injection fix is required for constant arguments; prefer a non-shell API where one exists.',
              undefined,
              {
                finding_class: 'DANGEROUS_API_OBSERVATION',
                semantic_basis: 'Argument is a constant string. Injection precondition (attacker-controlled input) is NOT met.',
                confidence: 'MEDIUM'
              }
            )
          } else {
            const taintedExec = execSink.argClass === 'TAINTED_SOURCE'
            add(
              'XTRIKE-SAST-001',
              'SAST',
              taintedExec ? 'HIGH' : 'MEDIUM',
              execSink.kind === 'CODE_EVAL' ? 'CWE-94' : 'CWE-78',
              execSink.kind === 'CODE_EVAL'
                ? 'Improper Control of Generation of Code (Code Injection)'
                : 'Improper Neutralization of Special Elements used in an OS Command (OS Command Injection)',
              ln,
              line,
              taintedExec
                ? `${execSink.api}() argument contains a known attacker-controlled source on the same line in ${filePath}:${ln} (full source-to-sink path and guards NOT verified)`
                : `${execSink.api}() invoked with a non-constant argument in ${filePath}:${ln}; attacker reachability NOT established (requires dataflow/runtime confirmation)`,
              'Replace dynamic code evaluation or shell interpolation with parameterized APIs (execFile/subprocess array args without shell=True).',
              undefined,
              {
                finding_class: taintedExec ? 'SAME_LINE_TAINT_SOURCE' : 'PATTERN_CANDIDATE',
                semantic_basis: taintedExec
                  ? 'Same-line attacker-controlled source inside the argument; no guard-dominance or interprocedural proof.'
                  : 'Non-constant argument with no attacker-controlled source identified on this line.',
                confidence: taintedExec ? 'HIGH' : 'MEDIUM'
              }
            )
          }
        } else if (htmlSink && htmlSink.cls !== 'CONSTANT' && htmlSink.cls !== 'GUARDED') {
          const taintedHtml = htmlSink.cls === 'TAINTED_SOURCE'
          add(
            'XTRIKE-SAST-002',
            'SAST',
            taintedHtml ? 'MEDIUM' : 'LOW',
            'CWE-79',
            'Improper Neutralization of Input During Web Page Generation (XSS)',
            ln,
            line,
            taintedHtml
              ? `Attacker-controlled source flows into ${htmlSink.api} on the same line in ${filePath}:${ln} (sanitizer/guard NOT verified)`
              : `Non-constant value reaches ${htmlSink.api} in ${filePath}:${ln}; attacker reachability NOT established`,
            'Use contextual auto-escaping templates or DOMPurify sanitization prior to rendering HTML.',
            undefined,
            {
              finding_class: taintedHtml ? 'SAME_LINE_TAINT_SOURCE' : 'PATTERN_CANDIDATE',
              semantic_basis: taintedHtml
                ? 'Same-line attacker-controlled source; no dataflow/guard proof.'
                : 'Value is not a constant and no source was identified on this line.',
              confidence: taintedHtml ? 'HIGH' : 'MEDIUM'
            }
          )
        } else if (
          classifySqlConstruction(line) === 'STRING_BUILT' ||
          /(\$_GET|\$_POST|\$_REQUEST).*?(mysql_query|mysqli_query)|executeQuery\s*\([^)]*\+/i.test(line)
        ) {
          add(
            'XTRIKE-SAST-003',
            'SAST',
            TAINT_SOURCE_RE.test(line) ? 'HIGH' : 'MEDIUM',
            'CWE-89',
            'Improper Neutralization of Special Elements used in an SQL Command (SQL Injection)',
            ln,
            line,
            `Dynamic SQL query string construction/concatenation sink matched in ${filePath}:${ln}`,
            'Use parameterized prepared statements or bound ORM query parameters exclusively.',
            undefined,
            {
              finding_class: TAINT_SOURCE_RE.test(line) ? 'SAME_LINE_TAINT_SOURCE' : 'PATTERN_CANDIDATE',
              semantic_basis: TAINT_SOURCE_RE.test(line)
                ? 'SQL text is assembled from a variable and a known attacker-controlled source appears on the same line; guards and the full path were NOT verified.'
                : 'SQL text is assembled from a variable/interpolation (not a bound placeholder); no attacker-controlled source was identified on this line.',
              confidence: TAINT_SOURCE_RE.test(line) ? 'HIGH' : 'MEDIUM'
            }
          )
        } else if (/(pickle\.loads\s*\(|yaml\.load\s*\([^)]*(?!Loader\s*=\s*yaml\.SafeLoader)|unserialize\s*\(\s*\$_(GET|POST|COOKIE|REQUEST)|new\s+ObjectInputStream\s*\()/i.test(line) && !/\b(?:C?SafeLoader|yaml\.safe_load)\b/.test(line)) {
          add(
            'XTRIKE-SAST-004',
            'SAST',
            'HIGH',
            'CWE-502',
            'Deserialization of Untrusted Data',
            ln,
            line,
            `Unsafe object deserialization call matched in ${filePath}:${ln}`,
            'Use safe structured data formats (JSON) or yaml.safe_load / strict ObjectInputFilter allowlists.'
          )
        } else if (/(fs\.readFile(Sync)?|send_file|sendFile|\b(include|require)(_once)?)\s*\([^)]*(\$_GET|\$_POST|req\.|request\.|params\.|query\.)/i.test(line)) {
          add(
            'XTRIKE-SAST-005',
            'SAST',
            'HIGH',
            'CWE-22',
            'Improper Limitation of a Pathname to a Restricted Directory (Path Traversal)',
            ln,
            line,
            `User-controlled path parameter flows to file read/include sink in ${filePath}:${ln}`,
            'Canonicalize resolved file paths and enforce strict base-directory containment allowlists.'
          )
        } else if (classifyProviderKey(line) && !SECRET_SUPPRESS_ANNOT_RE.test(line)) {
          const pk = classifyProviderKey(line)!
          const fixtureLike = /(^|\/)(tests?|__tests__|spec|fixtures?|samples?|examples?|mocks?|demo)(\/|\.|_)/i.test(filePath)
          add(
            'XTRIKE-SEC-002',
            'SECRET_SCAN',
            fixtureLike ? 'LOW' : 'HIGH',
            'CWE-798',
            'Use of Hard-coded Credentials',
            ln,
            line,
            `Literal matching the published token format of ${pk.provider} in ${filePath}:${ln} (format validation only; NOT tested against the provider)`,
            'Revoke/rotate the credential, remove it from history, and load it from a secret store at runtime.',
            undefined,
            {
              finding_class: fixtureLike ? 'FIXTURE_CREDENTIAL' : 'PATTERN_CANDIDATE',
              semantic_basis: `Matches the ${pk.provider} format; liveness/scope were NOT verified (no provider call is made).`,
              confidence: 'HIGH',
              displayLine: redactSecretValue(line, pk.value, sha256(pk.value).slice(0, 8)),
              evidence_redacted: true,
              secret_context: fixtureLike ? 'FIXTURE_CREDENTIAL' : 'PRODUCTION_CANDIDATE'
            }
          )
        } else if (
          secretVerdict &&
          secretVerdict.kind === 'SECRET' &&
          !/example|changeme|placeholder|dummy|process\.env|getenv|<\w+>|null|true|false/i.test(line)
        ) {
          // TP227-03/04/20: masked values, variables, SQL column references and placeholders were already
          // suppressed by classifySecretLine(); the literal is never printed in the report evidence line.
          const valueHash8 = sha256(secretVerdict.value).slice(0, 8)
          add(
            'XTRIKE-SEC-001',
            'SECRET_SCAN',
            secretVerdict.context === 'PRODUCTION_CANDIDATE' ? 'HIGH' : 'LOW',
            'CWE-798',
            'Use of Hard-coded Credentials',
            ln,
            line,
            secretVerdict.fixture
              ? `Credential-like literal in a test/fixture/sample path ${filePath}:${ln} (not evidence of a production secret)`
              : `Hardcoded credential/secret literal assigned in ${filePath}:${ln}`,
            'Move secrets out of source control into runtime secret stores / environment injection.',
            undefined,
            {
              finding_class: secretVerdict.context === 'FIXTURE_CREDENTIAL' ? 'FIXTURE_CREDENTIAL' : secretVerdict.context === 'DEVELOPMENT_CREDENTIAL' ? 'DEVELOPMENT_CREDENTIAL' : 'PATTERN_CANDIDATE',
              secret_context: secretVerdict.context,
              semantic_basis: secretVerdict.context === 'FIXTURE_CREDENTIAL'
                ? 'Literal located in a test/fixture/sample path; classified as fixture credential, not an active secret.'
                : secretVerdict.context === 'DEVELOPMENT_CREDENTIAL'
                ? 'Literal located in a development/local configuration path or equals a well-known development default; classified as development credential (rotate if reused outside development).'
                : 'String literal (not a variable, bind placeholder, masked value or documented placeholder) assigned to a credential-named identifier; actual use for authentication NOT verified.',
              confidence: secretVerdict.context === 'PRODUCTION_CANDIDATE' ? 'HIGH' : 'MEDIUM',
              displayLine: redactSecretValue(line, secretVerdict.value, valueHash8),
              evidence_redacted: true
            }
          )
        } else if (/^\s*USER\s+root\b/i.test(line) || /\bprivileged:\s*true\b/i.test(line) || /FROM\s+[^\s]+:latest\b/i.test(line)) {
          add(
            'XTRIKE-IAC-001',
            'IAC',
            'LOW',
            'CWE-250',
            'Execution with Unnecessary Privileges',
            ln,
            line,
            `Privileged container or mutable :latest base tag in ${filePath}:${ln}`,
            'Pin immutable image digests/versions and drop privileges via non-root USER directives.'
          )
        }
      }
      if (out.length >= maxFindingsHere) break
    }
  }

  const depSeverityRank = (s: 'HIGH' | 'MEDIUM' | 'LOW') => s
  const declaredNote = (exact: boolean) =>
    exact
      ? 'Exact pinned version declared in the manifest.'
      : 'Declared range lower bound shown; the resolved version is unknown without lockfile resolution.'

  if (lowerPath.endsWith('package.json')) {
    try {
      const pkg = JSON.parse(content)
      const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) }
      for (const [dep, ver] of Object.entries(deps)) {
        const vStr = String(ver || '').trim()
        const lnIdx = Math.max(0, lines.findIndex((l) => l.includes(`"${dep}"`))) + 1
        if (vStr === '*' || vStr === 'latest') {
          add(
            'XTRIKE-SCA-001',
            'SCA',
            'MEDIUM',
            'CWE-1104',
            'Use of Unmaintained or Unpinned Third Party Components',
            lnIdx,
            `"${dep}": "${vStr}"`,
            `Unpinned wildcard/latest dependency manifest entry in ${filePath}:${lnIdx}`,
            `Pin "${dep}" to an explicit audited semantic version + lockfile digest.`,
            { name: dep, version: vStr, advisory: null },
            {
              finding_class: 'DEPENDENCY_POLICY_OBSERVATION',
              semantic_basis: 'Dependency policy gap (unpinned specifier). This is NOT a vulnerability claim; no advisory was matched.',
              confidence: 'HIGH'
            }
          )
          continue
        }
        const adv = VERIFIED_NPM_ADVISORIES[dep]
        const decl = parseDeclaredVersion(vStr)
        if (adv && decl && versionInRanges(decl.version, adv.ranges)) {
          add(
            'XTRIKE-SCA-003',
            'SCA',
            depSeverityRank(adv.severity),
            'CWE-1395',
            'Dependency on Vulnerable Third-Party Component',
            lnIdx,
            `"${dep}": "${vStr}"`,
            `"${dep}@${decl.version}" is inside the verified affected range of ${adv.advisory}${adv.summary ? ` (${adv.summary})` : ''} (first fixed: ${adv.ranges.map((r) => r.lt).join(' / ')}) in ${filePath}:${lnIdx}`,
            `Upgrade "${dep}" to a fixed release (${adv.ranges.map((r) => '>= ' + r.lt).join(' or ')}) to remediate ${adv.advisory}${adv.summary ? ` (${adv.summary})` : ''}.`,
            { name: dep, version: vStr, advisory: adv.advisory },
            {
              finding_class: 'PATTERN_CANDIDATE',
              semantic_basis: `Version-range match against a verified advisory. ${declaredNote(decl.exact)} Reachability of the vulnerable API was NOT analyzed.`,
              confidence: decl.exact ? 'HIGH' : 'MEDIUM'
            }
          )
        }
        if (out.length >= 8) break
      }
    } catch {
      /* ignore invalid JSON */
    }
  } else if (/requirements.*\.txt$/i.test(lowerPath)) {
    for (let i = 0; i < lines.length && out.length < 8; i++) {
      const rawL = lines[i].trim()
      if (!rawL || rawL.startsWith('#') || rawL.startsWith('-')) continue
      const m = rawL.match(/^([A-Za-z0-9_.-]+)(?:([=<>~!]+)\s*([0-9][0-9A-Za-z._-]*))?/)
      if (!m) continue
      const pkg = m[1]
      const op = m[2] || ''
      const ver = m[3] || ''
      const adv = VERIFIED_PYPI_ADVISORIES[pkg.toLowerCase()]
      const decl = ver ? parseDeclaredVersion(`${op === '==' ? '' : op}${ver}`) : null
      if (adv && decl && versionInRanges(decl.version, adv.ranges)) {
        add(
          'XTRIKE-SCA-003',
          'SCA',
          depSeverityRank(adv.severity),
          'CWE-1395',
          'Dependency on Vulnerable Third-Party Component',
          i + 1,
          rawL,
          `"${pkg}==${decl.version}" is inside the verified affected range of ${adv.advisory} (first fixed: ${adv.ranges.map((r) => r.lt).join(' / ')}) in ${filePath}:${i + 1}`,
          `Upgrade "${pkg}" to a fixed release (${adv.ranges.map((r) => '>= ' + r.lt).join(' or ')}) to remediate ${adv.advisory}.`,
          { name: pkg, version: ver, advisory: adv.advisory },
          {
            finding_class: 'PATTERN_CANDIDATE',
            semantic_basis: `Version-range match against a verified advisory. ${declaredNote(decl.exact)} Reachability of the vulnerable API was NOT analyzed.`,
            confidence: decl.exact ? 'HIGH' : 'MEDIUM'
          }
        )
      } else if (!op && !ver && /^[A-Za-z0-9_.-]+$/.test(rawL)) {
        add(
          'XTRIKE-SCA-002',
          'SCA',
          'LOW',
          'CWE-1104',
          'Use of Unmaintained or Unpinned Third Party Components',
          i + 1,
          rawL,
          `Unpinned Python dependency "${pkg}" in ${filePath}:${i + 1}`,
          `Pin "${pkg}" with an exact == version specifier and hash.`,
          { name: pkg, version: 'UNPINNED', advisory: null },
          {
            finding_class: 'DEPENDENCY_POLICY_OBSERVATION',
            semantic_basis: 'Dependency policy gap (unpinned requirement). NOT a vulnerability claim; no advisory was matched.',
            confidence: 'HIGH'
          }
        )
      }
    }
  } else if (lowerPath.endsWith('pom.xml')) {
    const xmlText = content
    const depMatches = [...xmlText.matchAll(/<dependency>[\s\S]*?<artifactId>([^<]+)<\/artifactId>[\s\S]*?(?:<version>([^<]+)<\/version>)?[\s\S]*?<\/dependency>/gi)]
    for (const dm of depMatches) {
      const art = dm[1]?.trim() || ''
      const ver = dm[2]?.trim() || ''
      // No verified Maven advisory table exists in this engine. A major-version heuristic is NOT evidence of a
      // vulnerability, so this is reported as a policy observation (no advisory_ref, no CWE-1395).
      if (/log4j|struts|spring-boot-starter|commons-collections|jackson-databind/i.test(art) && ver && /^[12]\./.test(ver)) {
        const lnIdx = Math.max(1, content.slice(0, dm.index ?? 0).split(/\r?\n/).length)
        add(
          'XTRIKE-SCA-004',
          'SCA',
          'LOW',
          'CWE-1104',
          'Use of Unmaintained or Unpinned Third Party Components',
          lnIdx,
          `<artifactId>${art}</artifactId> <version>${ver}</version>`,
          `Legacy-branch Maven dependency "${art}:${ver}" in ${filePath}:${lnIdx} (version-branch heuristic; no advisory matched)`,
          `Resolve the effective POM and check "${art}" against OSV/GHSA for ${ver}; upgrade if an advisory applies.`,
          { name: art, version: ver, advisory: null },
          {
            finding_class: 'DEPENDENCY_POLICY_OBSERVATION',
            semantic_basis: 'Major-version heuristic only. NOT a vulnerability claim: no advisory or affected range was matched and the effective (resolved) version is unknown.',
            confidence: 'MEDIUM'
          }
        )
        if (out.length >= 8) break
      }
    }
  }
  return out
}

async function fetchTextSafe(url: string, headers: Record<string, string>, timeoutMs = 5500): Promise<{ status: number; text: string }> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const resp = await fetch(url, { headers, signal: ctrl.signal })
    clearTimeout(timer)
    const text = await resp.text().catch(() => '')
    return { status: resp.status, text }
  } catch {
    clearTimeout(timer)
    return { status: 0, text: '' }
  }
}

interface TarballAcquisitionResult {
  httpStatus: number
  archiveUrl: string
  archiveComplete: boolean
  compressedBytesRead: number
  totalFilesWalked: number
  eligibleFilesDiscovered: number
  sourceFilesAnalyzedCount: number
  manifestFilesAnalyzedCount: number
  bytesAnalyzed: number
  syntaxAwareChunkedFilesCount: number
  submodulesDetected: string[]
  lfsPointersDetected: string[]
  excludedReasonsCounts: {
    vendor_assets: number
    docs: number
    oversized_binary: number
    submodules: number
    lfs_pointers: number
    /** TP228 per-disposition accounting (every walked archive entry is counted in exactly one bucket) */
    by_disposition?: Record<string, number>
  }
  /** analyzer exceptions (file seen but not analyzed) */
  filesFailed: Array<{ file_path: string; error: string }>
  /** cross-file (whole-project) Python taint analysis summary (TP228-P1-06) */
  supplyChain?: {
    components_count: number
    direct_count: number
    transitive_count: number
    ecosystems: Record<string, number>
    lockfiles: string[]
    unsupported_lockfiles: string[]
    unpinned_requirements_count: number
    advisory_sources: string[]
    osv: OsvStatus | null
    vulnerable_components_count: number
    advisories_count: number
    findings_added: number
    reachability_summary?: {
      direct_call_observed: number
      direct_import_observed: number
      reachability_undetermined: number
      dev_build_tool_exposure: number
    }
    sbom_artifact: string | null
    sbom_sha256: string | null
  }
  javaProject?: { java_files: number; classes_indexed: number; properties_files: number; property_keys: number; files_reanalyzed: number; files_with_changed_findings: number; findings_delta: number; ms: number }
  crossFile?: { python_files_considered: number; participants: number; rounds: number; exported_functions: number; skipped_reason: string | null; findings_count: number; findings_dropped_by_cap: number }
  crossFileJsTs?: { files_considered: number; participants: number; rounds: number; exported_functions: number; skipped_reason: string | null; findings_count: number; findings_dropped_by_cap: number }
  crossFilePhp?: { files_considered: number; participants: number; rounds: number; exported_functions: number; skipped_reason: string | null; findings_count: number; findings_dropped_by_cap: number }
  crossFileGo?: { files_considered: number; participants: number; rounds: number; exported_functions: number; skipped_reason: string | null; findings_count: number; findings_dropped_by_cap: number }
  crossFileCSharp?: { files_considered: number; participants: number; rounds: number; exported_functions: number; skipped_reason: string | null; findings_count: number; findings_dropped_by_cap: number }
  crossFileRust?: { files_considered: number; participants: number; rounds: number; exported_functions: number; skipped_reason: string | null; findings_count: number; findings_dropped_by_cap: number }
  crossFileCpp?: { files_considered: number; participants: number; rounds: number; exported_functions: number; skipped_reason: string | null; findings_count: number; findings_dropped_by_cap: number }
  /** why acquisition stopped: COMPLETE | FILE_BUDGET | TIME_OR_BYTE_BUDGET | SLICE_BUDGET */
  stopReason: 'COMPLETE' | 'FILE_BUDGET' | 'TIME_OR_BYTE_BUDGET' | 'SLICE_BUDGET'
  /** number of eligible files already processed (resume point) when the walk stopped early in a resumable mode */
  nextCursor: number | null
  /** state needed to resume (and to run whole-project analyses once every slice has completed) */
  checkpoint?: { cursor: number; py: PythonProjectFile[]; locks: Array<{ path: string; content: string }>; java?: Array<{ path: string; content: string }>; props?: Array<{ path: string; content: string }>; jsp?: Array<{ path: string; content: string }>; js?: Array<{ path: string; content: string }>; php?: Array<{ path: string; content: string }>; go?: Array<{ path: string; content: string }>; cs?: Array<{ path: string; content: string }>; rs?: Array<{ path: string; content: string }>; cpp?: Array<{ path: string; content: string }> }
  /** findings recomputed for files analyzed in EARLIER slices once cross-file Java context became available */
  crossSliceUpdates?: Array<{ path: string; findings: SastScaFinding[] }>
  telemetry: {
    acquisition_total_ms: number
    analysis_ms: number
    cross_file_ms: number
    supply_chain_ms: number
    osv_ms: number
    bytes_walked_uncompressed: number
    bytes_analyzed: number
    bytes_skipped: number
    compressed_bytes_read: number
    files_failed: number
    cache: { hits: number; fresh_executions: number; note: string }
    peak_rss_mb: number
  }
  unsupportedSecurityRelevantCount: number
  unsupportedSecurityRelevantSamples: string[]
  filesAnalyzed: string[]
  filesManifest: AnalyzedFileManifestEntry[]
  findings: SastScaFinding[]
  /** Candidates the semantic layer suppressed (false-positive suppression evidence); capped sample + exact count. */
  semanticSuppressionCount: number
  semanticSuppressions: Array<{ rule_id: string; file_path: string; line_number: number; reason: string; evidence_line: string }>
  /** Optional bounded subset of analyzed files + lockfiles for isolated Firecracker external scanners (not persisted in Blob JSON). */
  stagedFiles?: Array<{ relPath: string; content: Buffer }>
}

function parseNullString(b: Buffer, start: number, end: number): string {
  const slice = b.subarray(start, end)
  const z = slice.indexOf(0)
  return slice.subarray(0, z >= 0 ? z : slice.length).toString('utf8')
}

export async function acquireRepoSourceFromTarGz(
  owner: string,
  repo: string,
  ref: string,
  ctxBase: { repositoryUrl: string; commitSha: string; xtrikeJobId: string },
  opts: {
    timeoutMs?: number
    maxCompressedBytes?: number
    maxSourceFiles?: number
    maxManifestFiles?: number
    maxFindingsPerRepo?: number
    maxFileBytes?: number
    maxFindingsPerFile?: number
    /** query the OSV.dev authoritative advisory dataset for resolved lockfile versions */
    osv?: boolean
    /** resume: number of eligible files already processed in earlier slices (skipped, not re-analyzed) */
    skipEligible?: number
    /** stop (resumably) after analyzing this many eligible files in this invocation */
    eligibleBudget?: number
    /** non-rapid modes can be resumed: whole-project analyses are deferred until the final slice */
    resumable?: boolean
    /** Python/lock files retained from earlier slices (cross-file + supply-chain analyses need the whole project) */
    preloaded?: { py: PythonProjectFile[]; locks: Array<{ path: string; content: string }>; java?: Array<{ path: string; content: string }>; props?: Array<{ path: string; content: string }>; jsp?: Array<{ path: string; content: string }>; js?: Array<{ path: string; content: string }>; php?: Array<{ path: string; content: string }>; go?: Array<{ path: string; content: string }>; cs?: Array<{ path: string; content: string }>; rs?: Array<{ path: string; content: string }>; cpp?: Array<{ path: string; content: string }> }
    /** Optional bounded source collection for isolated Firecracker multi-engine repo scanning. */
    collectSourceFiles?: { maxFilesPerRepo: number; maxBytesPerFile: number; maxRepoBytes?: number }
  } = {}
): Promise<TarballAcquisitionResult> {
  const archiveUrl = `https://codeload.github.com/${owner}/${repo}/tar.gz/${encodeURIComponent(ref)}`
  const timeoutMs = opts.timeoutMs ?? 8000
  const maxCompressedBytes = opts.maxCompressedBytes ?? 9 * 1024 * 1024
  const maxSourceFiles = opts.maxSourceFiles ?? 80
  const maxManifestFiles = opts.maxManifestFiles ?? 15
  const maxFindings = opts.maxFindingsPerRepo ?? 25
  const maxFileBytes = opts.maxFileBytes ?? 256 * 1024
  const maxFindingsPerFile = opts.maxFindingsPerFile ?? 30

  const emptyResult = (httpStatus: number): TarballAcquisitionResult => ({
    httpStatus,
    archiveUrl,
    archiveComplete: false,
    compressedBytesRead: 0,
    totalFilesWalked: 0,
    eligibleFilesDiscovered: 0,
    sourceFilesAnalyzedCount: 0,
    manifestFilesAnalyzedCount: 0,
    bytesAnalyzed: 0,
    syntaxAwareChunkedFilesCount: 0,
    submodulesDetected: [],
    lfsPointersDetected: [],
    excludedReasonsCounts: {
      vendor_assets: 0,
      docs: 0,
      oversized_binary: 0,
      submodules: 0,
      lfs_pointers: 0,
      by_disposition: {}
    },
    filesFailed: [],
    stopReason: 'COMPLETE',
    nextCursor: null,
    telemetry: {
      acquisition_total_ms: 0,
      analysis_ms: 0,
      cross_file_ms: 0,
      supply_chain_ms: 0,
      osv_ms: 0,
      bytes_walked_uncompressed: 0,
      bytes_analyzed: 0,
      bytes_skipped: 0,
      compressed_bytes_read: 0,
      files_failed: 0,
      cache: { hits: 0, fresh_executions: 0, note: 'NO_RESULT_CACHE (every file is analyzed fresh)' },
      peak_rss_mb: 0
    },
    unsupportedSecurityRelevantCount: 0,
    unsupportedSecurityRelevantSamples: [],
    filesAnalyzed: [],
    filesManifest: [],
    findings: [],
    semanticSuppressionCount: 0,
    semanticSuppressions: [],
    ...(opts.collectSourceFiles ? { stagedFiles: [] } : {})
  })

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const resp = await fetch(archiveUrl, {
      headers: { 'User-Agent': `TrePath-XTRIKE-Router/${TREPATH_BUILD_MANIFEST.platform_version}` },
      signal: ctrl.signal
    })
    if (resp.status !== 200 || !resp.body) {
      clearTimeout(timer)
      return emptyResult(resp.status)
    }

    const result = emptyResult(200)
    const seenPaths = new Set<string>()
    const collectOpts = opts.collectSourceFiles
    const stagedFiles: Array<{ relPath: string; content: Buffer }> = []
    let stagedBytes = 0
    const tryStageFile = (rp: string, buf: Buffer) => {
      if (!collectOpts) return
      if (!rp || rp.includes('..') || rp.includes('\0') || rp.startsWith('/')) return
      if (stagedFiles.length >= collectOpts.maxFilesPerRepo) return
      if (buf.length === 0 || buf.length > collectOpts.maxBytesPerFile) return
      const repoCap = collectOpts.maxRepoBytes ?? collectOpts.maxFilesPerRepo * collectOpts.maxBytesPerFile
      if (stagedBytes + buf.length > repoCap) return
      stagedFiles.push({ relPath: rp, content: Buffer.from(buf) })
      stagedBytes += buf.length
    }
    const pyProject: PythonProjectFile[] = [...(opts.preloaded?.py || [])]
    const lockTexts: Array<{ path: string; content: string }> = [...(opts.preloaded?.locks || [])]
    let pyProjectBytes = 0
    const javaFiles: Array<{ path: string; content: string }> = [...(opts.preloaded?.java || [])]
    let javaBytes = javaFiles.reduce((a, f) => a + f.content.length, 0)
    const propTexts: Array<{ path: string; content: string }> = [...(opts.preloaded?.props || [])]
    const jspFiles: Array<{ path: string; content: string }> = [...(opts.preloaded?.jsp || [])]
    let jspBytes = jspFiles.reduce((a, f) => a + f.content.length, 0)
    const jsFiles: Array<{ path: string; content: string }> = [...(opts.preloaded?.js || [])]
    let jsBytes = jsFiles.reduce((a, f) => a + f.content.length, 0)
    const phpFiles: Array<{ path: string; content: string }> = [...(opts.preloaded?.php || [])]
    let phpBytes = phpFiles.reduce((a, f) => a + f.content.length, 0)
    const goFiles: Array<{ path: string; content: string }> = [...(opts.preloaded?.go || [])]
    let goBytes = goFiles.reduce((a, f) => a + f.content.length, 0)
    const csFiles: Array<{ path: string; content: string }> = [...(opts.preloaded?.cs || [])]
    let csBytes = csFiles.reduce((a, f) => a + f.content.length, 0)
    const rustFiles: Array<{ path: string; content: string }> = [...(opts.preloaded?.rs || [])]
    let rustBytes = rustFiles.reduce((a, f) => a + f.content.length, 0)
    const cppFiles: Array<{ path: string; content: string }> = [...(opts.preloaded?.cpp || [])]
    let cppBytes = cppFiles.reduce((a, f) => a + f.content.length, 0)
    const tStart = Date.now()
    let analysisMs = 0
    let bytesWalked = 0
    let peakRss = 0
    let eligibleOrdinal = 0
    let lastProcessedOrdinal = 0
    let analyzedThisSlice = 0
    const skipEligible = opts.skipEligible ?? 0
    let gunzipBuf: Buffer<ArrayBufferLike> = Buffer.alloc(0)
    let gnuLongName: string | null = null
    let paxPath: string | null = null
    let stoppingEarly = false

    const processTarChunks = () => {
      if (result.stopReason === 'SLICE_BUDGET') return // slice already ended; later chunks must not advance the cursor
      let off = 0
      while (off + 512 <= gunzipBuf.length) {
        const hdr = gunzipBuf.subarray(off, off + 512)
        if (hdr.every(byte => byte === 0)) {
          result.archiveComplete = !stoppingEarly
          off += 512
          break
        }
        const typeFlag = String.fromCharCode(hdr[156] || 48)
        const sizeOctal = parseNullString(hdr, 124, 136).trim().replace(/\0/g, '')
        const size = parseInt(sizeOctal || '0', 8) || 0
        const padded = Math.ceil(size / 512) * 512
        if (off + 512 + padded > gunzipBuf.length) break

        const rawName = parseNullString(hdr, 0, 100)
        const prefix = parseNullString(hdr, 345, 500)
        let fullName = prefix ? `${prefix}/${rawName}` : rawName
        if (gnuLongName) {
          fullName = gnuLongName
          gnuLongName = null
        } else if (paxPath) {
          fullName = paxPath
          paxPath = null
        }

        const payload = gunzipBuf.subarray(off + 512, off + 512 + size)
        off += 512 + padded

        if (typeFlag === 'L') {
          gnuLongName = payload.toString('utf8').replace(/\0.*$/, '')
          continue
        }
        if (typeFlag === 'x') {
          const paxTxt = payload.toString('utf8')
          const pm = paxTxt.match(/\d+\s+path=([^\n]+)/)
          if (pm?.[1]) paxPath = pm[1].trim()
          continue
        }
        if (typeFlag !== '0' && typeFlag !== '\0') continue

        // Strip leading root tarball directory `<owner>-<repo>-<ref>/`
        const slashIdx = fullName.indexOf('/')
        const relPath = slashIdx >= 0 ? fullName.slice(slashIdx + 1) : fullName
        if (!relPath || relPath.endsWith('/')) continue

        result.totalFilesWalked++
        bytesWalked += size
        if (relPath === '.gitmodules' || relPath.endsWith('/.gitmodules')) {
          const gmText = payload.toString('utf8')
          const smMatches = [...gmText.matchAll(/path\s*=\s*([^\r\n]+)/g)].map(mm => mm[1].trim()).filter(Boolean)
          result.submodulesDetected.push(...smMatches)
          result.excludedReasonsCounts.submodules += smMatches.length
          continue
        }
        if (seenPaths.has(relPath) || size === 0) continue
        // TP228-P1-07: lockfiles feed the supply-chain engine (resolved/transitive versions, SBOM) regardless of the per-file size cap
        if (isLockfilePath(relPath) && size <= 12 * 1024 * 1024 && lockTexts.length < 60) {
          if (!lockTexts.some((x) => x.path === relPath)) lockTexts.push({ path: relPath, content: payload.toString('utf8') })
          tryStageFile(relPath, payload)
          if (!/(^|\/)requirements[\w.-]*\.txt$/i.test(relPath)) {
            const bdl = (result.excludedReasonsCounts.by_disposition ??= {})
            bdl['LOCKFILE_SUPPLY_CHAIN'] = (bdl['LOCKFILE_SUPPLY_CHAIN'] ?? 0) + 1
            continue
          }
        }
        if (/\.properties$/i.test(relPath) && size <= 256 * 1024 && propTexts.length < 60 && !propTexts.some((x) => x.path === relPath)) {
          propTexts.push({ path: relPath, content: payload.toString('utf8') })
        }
        if (size > maxFileBytes) {
          result.excludedReasonsCounts.oversized_binary++
          continue
        }

        const disposition = classifyFileDisposition(relPath)
        const bd = (result.excludedReasonsCounts.by_disposition ??= {})
        bd[disposition] = (bd[disposition] ?? 0) + 1
        const isMan = disposition === 'MANIFEST'
        const isSrc = disposition === 'ANALYZABLE_SOURCE' && isEligibleSourcePath(relPath)
        if (disposition === 'UNSUPPORTED_SECURITY_RELEVANT_LANGUAGE') {
          result.unsupportedSecurityRelevantCount++
          if (result.unsupportedSecurityRelevantSamples.length < 12) result.unsupportedSecurityRelevantSamples.push(relPath)
        }
        if (!isMan && !isSrc) {
          if (disposition === 'EXCLUDED_DOCUMENTATION') result.excludedReasonsCounts.docs++
          else result.excludedReasonsCounts.vendor_assets++
          continue
        }

        const previewHead = payload.subarray(0, Math.min(payload.length, 160)).toString('utf8')
        if (previewHead.startsWith('version https://git-lfs.github.com/spec/v1')) {
          result.lfsPointersDetected.push(relPath)
          result.excludedReasonsCounts.lfs_pointers++
          continue
        }

        result.eligibleFilesDiscovered++
        eligibleOrdinal++
        if (eligibleOrdinal <= skipEligible) continue // analyzed in an earlier slice
        if (opts.eligibleBudget !== undefined && analyzedThisSlice >= opts.eligibleBudget) {
          result.stopReason = 'SLICE_BUDGET'
          result.nextCursor = eligibleOrdinal - 1
          stoppingEarly = true
          ctrl.abort()
          break
        }
        lastProcessedOrdinal = eligibleOrdinal
        if (isMan && result.manifestFilesAnalyzedCount >= maxManifestFiles) continue
        if (isSrc && result.sourceFilesAnalyzedCount >= maxSourceFiles) {
          if (result.manifestFilesAnalyzedCount >= 4 && opts.maxSourceFiles !== undefined && opts.maxSourceFiles <= 120) {
            result.stopReason = 'FILE_BUDGET'
            stoppingEarly = true
            ctrl.abort()
            break
          }
          continue
        }

        seenPaths.add(relPath)
        tryStageFile(relPath, payload)
        const fileSha = sha256(payload)
        const text = payload.toString('utf8')
        if (text.length > 90000) {
          result.syntaxAwareChunkedFilesCount++
        }
        const lineCount = text.split(/\r?\n/).length
        if (/\.py$/i.test(relPath) && pyProject.length < 1500 && pyProjectBytes < 24 * 1024 * 1024) {
          pyProject.push({ path: relPath, content: text })
          pyProjectBytes += size
        }
        if (/\.java$/i.test(relPath) && javaFiles.length < 3000 && javaBytes < 24 * 1024 * 1024) {
          javaFiles.push({ path: relPath, content: text })
          javaBytes += size
        }
        if (/\.(jsp|jspx|jspf)$/i.test(relPath) && jspFiles.length < 2500 && jspBytes < 24 * 1024 * 1024) {
          jspFiles.push({ path: relPath, content: text })
          jspBytes += size
        }
        if (/\.(js|jsx|ts|tsx|mjs|cjs)$/i.test(relPath) && !/\.d\.ts$/i.test(relPath) && jsFiles.length < 1500 && jsBytes < 24 * 1024 * 1024) {
          jsFiles.push({ path: relPath, content: text })
          jsBytes += size
        }
        if (/\.php$/i.test(relPath) && phpFiles.length < 1500 && phpBytes < 24 * 1024 * 1024) {
          phpFiles.push({ path: relPath, content: text })
          phpBytes += size
        }
        if (((/\.go$/i.test(relPath) && !/_test\.go$/i.test(relPath)) || /(?:^|\/)go\.mod$/i.test(relPath)) && goFiles.length < 1500 && goBytes < 24 * 1024 * 1024) {
          goFiles.push({ path: relPath, content: text })
          goBytes += size
        }
        if (/\.cs$/i.test(relPath) && csFiles.length < 1500 && csBytes < 24 * 1024 * 1024) {
          csFiles.push({ path: relPath, content: text })
          csBytes += size
        }
        if (/\.rs$/i.test(relPath) && rustFiles.length < 1500 && rustBytes < 24 * 1024 * 1024) {
          rustFiles.push({ path: relPath, content: text })
          rustBytes += size
        }
        if (/\.(?:c|cc|cpp|cxx|h|hpp)$/i.test(relPath) && cppFiles.length < 1500 && cppBytes < 24 * 1024 * 1024) {
          cppFiles.push({ path: relPath, content: text })
          cppBytes += size
        }
        let fFindings: SastScaFinding[] = []
        const tAnalysis0 = Date.now()
        try {
          fFindings = analyzeFileContent(relPath, text, {
            repositoryUrl: ctxBase.repositoryUrl,
            commitSha: ctxBase.commitSha,
            xtrikeJobId: ctxBase.xtrikeJobId,
            fileSha256: fileSha,
            maxFindingsPerFile,
            onSemanticSuppression: (rec) => {
              result.semanticSuppressionCount++
              if (result.semanticSuppressions.length < 200) result.semanticSuppressions.push(rec)
            }
          })
        } catch (err: any) {
          result.filesFailed.push({ file_path: relPath, error: String(err?.message || err).slice(0, 160) })
          continue
        }

        if (isMan) result.manifestFilesAnalyzedCount++
        else result.sourceFilesAnalyzedCount++
        analyzedThisSlice++
        analysisMs += Date.now() - tAnalysis0
        peakRss = Math.max(peakRss, process.memoryUsage().rss)

        result.bytesAnalyzed += size
        result.filesAnalyzed.push(relPath)
        result.filesManifest.push({
          file_path: relPath,
          sha256: fileSha,
          bytes: size,
          lines: lineCount,
          kind: isMan ? 'MANIFEST' : 'SOURCE',
          findings_count: fFindings.length
        })
        if (result.findings.length < maxFindings) {
          result.findings.push(...fFindings.slice(0, maxFindings - result.findings.length))
        }

        if (result.sourceFilesAnalyzedCount >= maxSourceFiles && result.manifestFilesAnalyzedCount >= 3) {
          result.stopReason = 'FILE_BUDGET'
          stoppingEarly = true
          ctrl.abort()
          break
        }
      }
      if (off > 0) {
        gunzipBuf = gunzipBuf.subarray(off)
      }
    }

    await new Promise<void>(resolve => {
      const gunzip = zlib.createGunzip()
      const webStream = Readable.fromWeb(resp.body as any)

      const done = () => {
        clearTimeout(timer)
        resolve()
      }

      webStream.on('data', (chunk: Buffer) => {
        result.compressedBytesRead += chunk.length
        if (result.compressedBytesRead > maxCompressedBytes && !stoppingEarly) {
          result.stopReason = 'TIME_OR_BYTE_BUDGET'
          stoppingEarly = true
          ctrl.abort()
        }
      })
      webStream.on('error', () => {
        /* expected on intentional early abort */
        gunzip.end()
      })

      gunzip.on('data', (d: Buffer) => {
        if (stoppingEarly && result.sourceFilesAnalyzedCount >= maxSourceFiles) return
        gunzipBuf = Buffer.concat([gunzipBuf, d])
        processTarChunks()
      })
      gunzip.on('end', () => {
        processTarChunks()
        if (!stoppingEarly && result.compressedBytesRead <= maxCompressedBytes) {
          result.archiveComplete = true
        }
        done()
      })
      gunzip.on('error', () => {
        processTarChunks()
        done()
      })

      webStream.pipe(gunzip)
    })

    if (!result.archiveComplete && result.stopReason === 'COMPLETE') result.stopReason = 'TIME_OR_BYTE_BUDGET'
    if (result.stopReason === 'TIME_OR_BYTE_BUDGET') result.nextCursor = lastProcessedOrdinal
    const deferAnalyses = result.stopReason === 'SLICE_BUDGET' || (result.stopReason === 'TIME_OR_BYTE_BUDGET' && Boolean(opts.resumable))
    if (opts.resumable && result.nextCursor !== null) {
      result.checkpoint = { cursor: result.nextCursor, py: pyProject, locks: lockTexts, java: javaFiles, props: propTexts, jsp: jspFiles, js: jsFiles, php: phpFiles, go: goFiles, cs: csFiles, rs: rustFiles, cpp: cppFiles }
    }
    // TP228: Java/JSP project pass — resolve calls into helper classes of OTHER files, getProperty() values from
    // .properties files, and static `<%@ include file="..." %>` directives across JSP pages (when not deferred).
    if (!deferAnalyses) try {
      if (javaFiles.length > 0 && (propTexts.length > 0 || javaFiles.length > 1) || jspFiles.length > 0) {
        const tJ0 = Date.now()
        const props: Record<string, string> = {}
        for (const pf of propTexts) {
          for (const ln of pf.content.split(/\r?\n/)) {
            const m = /^\s*([\w.\-]+)\s*[=:]\s*(.*?)\s*$/.exec(ln)
            if (m && !/^\s*[#!]/.test(ln)) props[m[1]] = m[2]
          }
        }
        const jIndex = javaFiles.length > 0 ? buildJavaProjectIndex(javaFiles) : undefined
        const classNames = new Set(jIndex ? jIndex.classes.keys() : [])
        const jspMap = new Map(jspFiles.map((f) => [f.path.replace(/\\/g, '/'), f.content]))
        let reanalyzed = 0
        let replaced = 0
        let delta = 0
        const applyProjectReanalysis = (fp: string, content: string) => {
          const fm = result.filesManifest.find((x) => x.file_path === fp)
          reanalyzed++
          const nf = analyzeFileContent(fp, content, {
            repositoryUrl: ctxBase.repositoryUrl,
            commitSha: ctxBase.commitSha,
            xtrikeJobId: ctxBase.xtrikeJobId,
            fileSha256: fm ? fm.sha256 : sha256(Buffer.from(content, 'utf8')),
            maxFindingsPerFile,
            projectProperties: props,
            javaIndex: jIndex,
            jspFiles: jspMap
          })
          if (!fm) {
            // file was analyzed in an EARLIER slice: hand the recomputed findings to the resume merge
            ;(result.crossSliceUpdates ??= []).push({ path: fp, findings: nf })
            return
          }
          const old = result.findings.filter((f) => f.file_path === fp)
          const oldKeys = old.map((f) => `${f.rule_id}:${f.line_number}`).sort().join('|')
          const newKeys = nf.map((f) => `${f.rule_id}:${f.line_number}`).sort().join('|')
          if (oldKeys === newKeys) return
          result.findings = result.findings.filter((f) => f.file_path !== fp)
          const room = Math.max(0, maxFindings - result.findings.length)
          result.findings.push(...nf.slice(0, room))
          fm.findings_count = nf.length
          delta += nf.length - old.length
          replaced++
        }
        for (const jf of javaFiles) {
          if (Date.now() - tJ0 > 20000 || reanalyzed >= 600) break
          const base = jf.path.split('/').pop()!.replace(/\.java$/i, '')
          let uses = /getProperty\(/.test(jf.content)
          if (!uses) {
            for (const id of new Set(jf.content.match(/\b[A-Z][A-Za-z0-9_]*\b/g) || [])) {
              if (id !== base && classNames.has(id)) { uses = true; break }
            }
          }
          if (!uses) continue
          applyProjectReanalysis(jf.path, jf.content)
        }
        for (const jsp of jspFiles) {
          if (Date.now() - tJ0 > 20000 || reanalyzed >= 1400) break
          let uses = /<%@\s*include\b/i.test(jsp.content) || (/getProperty\(/.test(jsp.content) && Object.keys(props).length > 0)
          if (!uses && classNames.size > 0) {
            for (const id of new Set(jsp.content.match(/\b[A-Z][A-Za-z0-9_]*\b/g) || [])) {
              if (classNames.has(id)) { uses = true; break }
            }
          }
          if (!uses) continue
          applyProjectReanalysis(jsp.path, jsp.content)
        }
        result.javaProject = { java_files: javaFiles.length, classes_indexed: classNames.size, properties_files: propTexts.length, property_keys: Object.keys(props).length, files_reanalyzed: reanalyzed, files_with_changed_findings: replaced, findings_delta: delta, ms: Date.now() - tJ0 }
      }
    } catch {
      /* the project pass is best effort; per-file results stand */
    }
    const tXf0 = Date.now()
    // TP228-P1-06: whole-project Python taint & class-method summaries visible across imports
    if (deferAnalyses) {
      result.crossFile = { python_files_considered: pyProject.length, participants: 0, rounds: 0, exported_functions: 0, skipped_reason: 'DEFERRED_UNTIL_FINAL_SLICE', findings_count: 0, findings_dropped_by_cap: 0 }
    } else try {
      if (pyProject.length > 1) {
        const pyExternals = buildPythonProjectExternals(pyProject)
        if (pyExternals.size > 0) {
          for (const pf of pyProject.slice(0, 400)) {
            if (!/\bimport\b/.test(pf.content)) continue
            const fm = result.filesManifest.find((x) => x.file_path === pf.path)
            if (!fm) continue
            const nf = analyzeFileContent(pf.path, pf.content, {
              repositoryUrl: ctxBase.repositoryUrl,
              commitSha: ctxBase.commitSha,
              xtrikeJobId: ctxBase.xtrikeJobId,
              fileSha256: fm.sha256,
              maxFindingsPerFile,
              pythonExternals: pyExternals
            })
            const oldKeys = result.findings.filter((f) => f.file_path === pf.path).map((f) => `${f.rule_id}:${f.line_number}`).sort().join('|')
            const newKeys = nf.map((f) => `${f.rule_id}:${f.line_number}`).sort().join('|')
            if (oldKeys !== newKeys) {
              result.findings = result.findings.filter((f) => f.file_path !== pf.path)
              const room = Math.max(0, maxFindings - result.findings.length)
              result.findings.push(...nf.slice(0, room))
              fm.findings_count = nf.length
            }
          }
        }
      }
      const xf = analyzePythonProject(pyProject)
      let added = 0
      let dropped = 0
      for (const [p, fl] of xf.findings) {
        for (const df of fl) {
          if (result.findings.length >= maxFindings) {
            dropped++
            continue
          }
          const fm = result.filesManifest.find((x) => x.file_path === p)
          result.findings.push({
            rule_id: df.rule_id,
            scanner_name: 'XTRIKE-Dataflow-AST',
            scanner_version: TREPATH_BUILD_MANIFEST.platform_version,
            category: 'SAST',
            severity: df.severity,
            confidence: 'HIGH',
            cwe_id: df.cwe_id,
            cwe_name: df.cwe_name,
            repository_url: ctxBase.repositoryUrl,
            commit_sha: ctxBase.commitSha,
            file_path: p,
            line_number: df.line_number,
            file_sha256: fm?.sha256 || sha256(pyProject.find((x) => x.path === p)?.content || ''),
            evidence_line: df.evidence_line,
            source_to_sink_trace: df.source_to_sink_trace,
            dependency_name: null,
            installed_version: null,
            advisory_ref: null,
            verification_status: 'STATIC_PATTERN_MATCHED_NOT_RUNTIME_EXPLOITED',
            finding_class: 'INTERPROCEDURAL_TAINT_CONFIRMED',
            semantic_basis: 'Whole-project Python dataflow: attacker input crosses a module boundary through imported function summaries into this sink; no feasible-path sanitizer or validator kills it.',
            remediation: resolveStaticRemediation({ rule_id: df.rule_id, cwe_id: df.cwe_id, file_path: p, evidence_line: df.evidence_line }),
            xtrike_job_id: ctxBase.xtrikeJobId,
            evidence_sha256: sha256(`${ctxBase.repositoryUrl}@${ctxBase.commitSha}:${p}:${df.line_number}:${df.evidence_line}`)
          })
          added++
        }
      }
      result.crossFile = { python_files_considered: xf.pythonFilesConsidered, participants: xf.participants, rounds: xf.rounds, exported_functions: xf.exportedFunctions, skipped_reason: xf.skippedReason, findings_count: added, findings_dropped_by_cap: dropped }
    } catch {
      result.crossFile = { python_files_considered: pyProject.length, participants: 0, rounds: 0, exported_functions: 0, skipped_reason: 'ANALYSIS_ERROR', findings_count: 0, findings_dropped_by_cap: 0 }
    }
    const tSc0 = Date.now()
    // TP228-P1-06: cross-file JS/TS and PHP taint analysis (when not deferred)
    const runLangCrossFile = (
      langFiles: Array<{ path: string; content: string }>,
      runner: (files: Array<{ path: string; content: string }>) => { findings: Map<string, any[]>; participants: number; rounds: number; exported_functions: number; skipped_reason: string | null },
      semanticBasis: string
    ) => {
      if (deferAnalyses) {
        return { files_considered: langFiles.length, participants: 0, rounds: 0, exported_functions: 0, skipped_reason: 'DEFERRED_UNTIL_FINAL_SLICE', findings_count: 0, findings_dropped_by_cap: 0 }
      }
      try {
        const xf = runner(langFiles)
        let added = 0
        let dropped = 0
        for (const [p, fl] of xf.findings) {
          for (const df of fl) {
            if (result.findings.length >= maxFindings) { dropped++; continue }
            const fm = result.filesManifest.find((x) => x.file_path === p)
            result.findings.push({
              rule_id: df.rule_id,
              scanner_name: 'XTRIKE-Dataflow-AST',
              scanner_version: TREPATH_BUILD_MANIFEST.platform_version,
              category: 'SAST',
              severity: df.severity,
              confidence: 'HIGH',
              cwe_id: df.cwe_id,
              cwe_name: df.cwe_name,
              repository_url: ctxBase.repositoryUrl,
              commit_sha: ctxBase.commitSha,
              file_path: p,
              line_number: df.line_number,
              file_sha256: fm?.sha256 || sha256(langFiles.find((x) => x.path === p)?.content || ''),
              evidence_line: df.evidence_line,
              source_to_sink_trace: df.source_to_sink_trace,
              dependency_name: null,
              installed_version: null,
              advisory_ref: null,
              verification_status: 'STATIC_PATTERN_MATCHED_NOT_RUNTIME_EXPLOITED',
              finding_class: 'INTERPROCEDURAL_TAINT_CONFIRMED',
              semantic_basis: semanticBasis,
              remediation: resolveStaticRemediation({ rule_id: df.rule_id, cwe_id: df.cwe_id, file_path: p, evidence_line: df.evidence_line }),
              xtrike_job_id: ctxBase.xtrikeJobId,
              evidence_sha256: sha256(`${ctxBase.repositoryUrl}@${ctxBase.commitSha}:${p}:${df.line_number}:${df.evidence_line}`)
            })
            added++
          }
        }
        return { files_considered: langFiles.length, participants: xf.participants, rounds: xf.rounds, exported_functions: xf.exported_functions, skipped_reason: xf.skipped_reason, findings_count: added, findings_dropped_by_cap: dropped }
      } catch {
        return { files_considered: langFiles.length, participants: 0, rounds: 0, exported_functions: 0, skipped_reason: 'ANALYSIS_ERROR', findings_count: 0, findings_dropped_by_cap: 0 }
      }
    }
    result.crossFileJsTs = runLangCrossFile(
      jsFiles,
      analyzeJsTsProject,
      'Whole-project JS/TS AST dataflow: attacker input crosses a module boundary through imported function summaries into this sink.'
    )
    result.crossFilePhp = runLangCrossFile(
      phpFiles,
      analyzePhpProject,
      'Whole-project PHP dataflow: attacker input crosses an include/require boundary through function summaries into this sink.'
    )
    result.crossFileGo = runLangCrossFile(
      goFiles,
      analyzeGoProject,
      'Whole-project Go dataflow: attacker input crosses a package/import boundary through function summaries into this sink.'
    )
    result.crossFileCSharp = runLangCrossFile(
      csFiles,
      analyzeCSharpProject,
      'Whole-project C# dataflow: attacker input crosses a class/service boundary through method summaries into this sink.'
    )
    result.crossFileRust = runLangCrossFile(
      rustFiles,
      analyzeRustProject,
      'Whole-project Rust dataflow: attacker input crosses a module/crate boundary through function summaries into this sink.'
    )
    result.crossFileCpp = runLangCrossFile(
      cppFiles,
      analyzeCppProject,
      'Whole-project C/C++ dataflow: attacker input crosses an #include header/module boundary through function summaries into this sink.'
    )
    const tAfterXf = Date.now()
    result.telemetry.cross_file_ms = tAfterXf - tXf0
    // TP228-P1-07 + TP229-SCA: supply chain (lockfile-resolved versions, transitive graph, SBOM, advisory matching, function-level reachability)
    if (!deferAnalyses) try {
      if (lockTexts.length > 0) {
        const sc = parseSupplyChain(lockTexts)
        let matches: AdvisoryMatch[] = matchLocalAdvisories(sc.components)
        const sources = ['LOCAL_VERIFIED_TABLE']
        let osvStatus: OsvStatus | null = null
        if (opts.osv) {
          const osv = await matchOsvAdvisories(sc.components, (u, i) => fetch(u, { ...i, signal: AbortSignal.timeout(15000) }) as any, { timeoutMs: 25000 })
          osvStatus = osv.status
          matches = dedupeMatches([...osv.matches, ...matches])
          if (osv.status.ok) sources.push('OSV.dev')
        }
        const reachMap = analyzeScaReachability(matches, [...jsFiles, ...pyProject, ...phpFiles, ...goFiles, ...csFiles, ...javaFiles, ...rustFiles, ...cppFiles])
        const reachSummary = { direct_call_observed: 0, direct_import_observed: 0, reachability_undetermined: 0, dev_build_tool_exposure: 0 }
        let added = 0
        const idOrAlias = (m: AdvisoryMatch) =>
          [m.advisory_id, ...m.aliases].find((x) => /^(?:CVE|GHSA)-/i.test(x)) ||
          [m.advisory_id, ...m.aliases].find((x) => /^(?:GO|PYSEC|RUSTSEC|OSV|MAL)-/i.test(x)) ||
          m.advisory_id
        for (const m of matches) {
          const reach = reachMap.get(scaMatchKey(m))
          if (reach?.status === 'DIRECT_CALL_OBSERVED') reachSummary.direct_call_observed++
          else if (reach?.status === 'DIRECT_IMPORT_OBSERVED') reachSummary.direct_import_observed++
          else if (reach?.status === 'DEV_BUILD_TOOL_EXPOSURE') reachSummary.dev_build_tool_exposure++
          else reachSummary.reachability_undetermined++
          if (result.findings.length >= maxFindings) continue
          const lockText = lockTexts.find((x) => x.path === m.component.source_file)?.content || ''
          const adv = idOrAlias(m)
          const reachDetail =
            reach?.status === 'DIRECT_CALL_OBSERVED'
              ? `Direct vulnerable API call at ${reach.call_sites[0]?.file_path}:${reach.call_sites[0]?.line_number} (${reach.call_sites[0]?.symbol}).`
              : reach?.status === 'DIRECT_IMPORT_OBSERVED'
              ? `Directly imported in ${reach.import_sites.length} file(s); indirect/framework/transitive call paths remain unverified.`
              : reach?.status === 'DEV_BUILD_TOOL_EXPOSURE'
              ? 'Dev/build dependency in lockfile; applicable to CI/CD, build, and developer environments (not assumed unaffected).'
              : 'Reachability undetermined: no direct imports or curated calls matched in scanned non-test source files; transitive/dynamic invocation not resolved.'
          result.findings.push({
            rule_id: 'XTRIKE-SCA-010',
            scanner_name: 'XTRIKE-SAST-SCA',
            scanner_version: TREPATH_BUILD_MANIFEST.platform_version,
            category: 'SCA',
            severity: m.severity,
            confidence: 'HIGH',
            cwe_id: 'CWE-1395',
            cwe_name: 'Dependency on Vulnerable Third-Party Component',
            repository_url: ctxBase.repositoryUrl,
            commit_sha: ctxBase.commitSha,
            file_path: m.component.source_file,
            line_number: 1,
            file_sha256: sha256(lockText),
            evidence_line: `${m.component.name}@${m.component.version} (${m.component.direct ? 'direct' : 'transitive'}${m.component.dev ? ', dev/build' : ''}) [${reach?.status || 'REACHABILITY_UNDETERMINED'}]`,
            source_to_sink_trace: `Resolved ${m.component.ecosystem} component ${m.component.name}@${m.component.version} from lockfile ${m.component.source_file} matches ${adv} (${m.source})${m.fixed_in ? `; fixed in ${m.fixed_in}` : ''} | Reachability: ${reachDetail}`,
            dependency_name: m.component.name,
            installed_version: m.component.version,
            advisory_ref: adv,
            verification_status: 'STATIC_PATTERN_MATCHED_NOT_RUNTIME_EXPLOITED',
            finding_class: 'PATTERN_CANDIDATE',
            semantic_basis: `Exact resolved version (from lockfile, ${m.component.direct ? 'direct' : 'transitive'} dependency) is inside affected range of ${adv} per ${m.source}. Function-level reachability: ${reachDetail}`,
            reachability_status: reach?.status,
            reachability_evidence: reachDetail,
            remediation: `Upgrade ${m.component.name} to a fixed release${m.fixed_in ? ` (${m.fixed_in})` : ''} and regenerate the lockfile.`,
            xtrike_job_id: ctxBase.xtrikeJobId,
            evidence_sha256: sha256(`${ctxBase.repositoryUrl}@${ctxBase.commitSha}:${m.component.source_file}:${m.component.name}@${m.component.version}:${adv}`)
          })
          added++
        }
        const sbom = buildCycloneDxSbom(sc.components, { serialNumber: `urn:uuid:${crypto.randomUUID()}`, timestamp: new Date().toISOString(), subjectName: ctxBase.repositoryUrl, toolVersion: TREPATH_BUILD_MANIFEST.platform_version, subjectVersion: ctxBase.commitSha })
        const sbomJson = JSON.stringify(sbom)
        const sbomPath = `trepath-xtrike/sbom/${ctxBase.xtrikeJobId}.cdx.json`
        const persisted = await writePrivateJson(sbomPath, sbom).catch(() => null)
        const ecos: Record<string, number> = {}
        for (const c of sc.components) ecos[c.ecosystem] = (ecos[c.ecosystem] ?? 0) + 1
        result.supplyChain = {
          components_count: sc.components.length,
          direct_count: sc.components.filter((c) => c.direct).length,
          transitive_count: sc.components.filter((c) => !c.direct).length,
          ecosystems: ecos,
          lockfiles: sc.lockfiles,
          unsupported_lockfiles: sc.unsupported_lockfiles,
          unpinned_requirements_count: sc.unpinned_requirements.length,
          advisory_sources: sources,
          osv: osvStatus,
          vulnerable_components_count: new Set(matches.map((m) => `${m.component.name}@${m.component.version}`)).size,
          advisories_count: matches.length,
          findings_added: added,
          reachability_summary: reachSummary,
          sbom_artifact: persisted ? sbomPath : null,
          sbom_sha256: sha256(sbomJson)
        }
      }
    } catch {
      /* supply-chain analysis is best effort; absence is reported via supply_chain: null */
    }
    result.telemetry.supply_chain_ms = Date.now() - tSc0
    result.telemetry.acquisition_total_ms = Date.now() - tStart
    result.telemetry.analysis_ms = analysisMs
    result.telemetry.bytes_walked_uncompressed = bytesWalked
    result.telemetry.bytes_analyzed = result.bytesAnalyzed
    result.telemetry.bytes_skipped = Math.max(0, bytesWalked - result.telemetry.bytes_analyzed)
    result.telemetry.files_failed = result.filesFailed.length
    result.telemetry.compressed_bytes_read = result.compressedBytesRead
    result.telemetry.peak_rss_mb = Math.round(Math.max(peakRss, process.memoryUsage().rss) / 1048576)
    if (collectOpts) result.stagedFiles = stagedFiles
    return result
  } catch {
    clearTimeout(timer)
    return emptyResult(0)
  }
}

export function tarOptsForMode(scanMode: XtrikeScanMode) {
  return scanMode === 'deep'
    ? {
        timeoutMs: 120000,
        maxCompressedBytes: 700 * 1024 * 1024,
        maxSourceFiles: Number.MAX_SAFE_INTEGER, // TP228: no fixed source-file cap in deep mode (time/byte budgets are reported via stop_reason)
        osv: true,
        maxManifestFiles: 400,
        maxFindingsPerRepo: 500,
        maxFileBytes: 4 * 1024 * 1024,
        maxFindingsPerFile: 50
      }
    : scanMode === 'comprehensive'
    ? {
        timeoutMs: 60000,
        maxCompressedBytes: 400 * 1024 * 1024,
        maxSourceFiles: Number.MAX_SAFE_INTEGER, // TP228: no fixed source-file cap in comprehensive mode
        osv: true,
        maxManifestFiles: 250,
        maxFindingsPerRepo: 300,
        maxFileBytes: 2 * 1024 * 1024,
        maxFindingsPerFile: 40
      }
    : {
        timeoutMs: 12000,
        maxCompressedBytes: 12 * 1024 * 1024,
        maxSourceFiles: 120,
        maxManifestFiles: 25,
        maxFindingsPerRepo: 50,
        maxFileBytes: 256 * 1024,
        maxFindingsPerFile: 15
      }
}

export async function executeXtrikeRepoRouting(
  rawUrls: string[],
  options: {
    executeSastSca?: boolean
    scan_mode?: XtrikeScanMode
    deep_mode?: boolean
    persistJobs?: boolean
    maxTargets?: number
    maxAnalyzed?: number
    /** stop (resumably) after this many eligible files; used for incremental slices and tests */
    eligibleBudget?: number
    /** Optional source collection for isolated Firecracker external scanners (kept out of persisted records). */
    collectSourceFiles?: { maxFilesPerRepo: number; maxBytesPerFile: number; maxTotalBytes: number }
  } = {}
) {
  const executeSastSca = options.executeSastSca !== false
  const scanMode: XtrikeScanMode =
    options.scan_mode === 'deep'
      ? 'deep'
      : options.scan_mode === 'comprehensive'
      ? 'comprehensive'
      : options.scan_mode === 'rapid'
      ? 'rapid'
      : options.deep_mode
      ? 'deep'
      : 'rapid'
  const deepMode = scanMode !== 'rapid'
  const persistJobs = options.persistJobs !== false
  const maxTargets = options.maxTargets ?? 40
  const maxAnalyzed = options.maxAnalyzed ?? 30

  const ghHeaders: Record<string, string> = {
    'User-Agent': `TrePath-XTRIKE-Router/${TREPATH_BUILD_MANIFEST.platform_version}`,
    Accept: 'application/vnd.github+json'
  }
  if (process.env.GITHUB_TOKEN) {
    ghHeaders.Authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`
  }

  const cappedUrls = rawUrls.slice(0, maxTargets)
  let activeAnalyzeCount = 0
  const stagedSourceFiles: Array<{ repo_slug: string; repo_url: string; commit_sha: string; rel_path: string; content: Buffer }> = []
  let totalStagedBytes = 0

  const processRepoTarget = async (rawUrl: string): Promise<any> => {
    const cls = classifySubmittedTarget(rawUrl)
    if (cls.target_type !== 'SOURCE_REPOSITORY_PAGE') {
      return {
        original_url: rawUrl,
        target_type: cls.target_type,
        routed_to_xtrike: false,
        lifecycle_status: 'NOT_A_REPOSITORY',
        sast_sca_execution_state: 'SCAN_FAILED' as XtrikeExecutionStateDetail,
        recommended_workflow: cls.recommended_workflow,
        note: 'Not a source code repository page; retained for TrePath web/network pipeline.'
      }
    }

    const m = rawUrl.match(/^https?:\/\/(?:www\.)?github\.com\/([^/\s]+)\/([^/\s?#]+)/i)
    if (!m) {
      return {
        original_url: rawUrl,
        target_type: 'SOURCE_REPOSITORY_PAGE',
        routed_to_xtrike: false,
        lifecycle_status: 'UNSUPPORTED_REPO_HOST',
        sast_sca_execution_state: 'SCAN_FAILED' as XtrikeExecutionStateDetail,
        note: 'Only GitHub repository URLs are currently supported for automated XTRIKE acquisition.'
      }
    }

    const owner = m[1]
    const repo = m[2].replace(/\.git$/i, '')

    // Resolve immutable commit SHA & availability via GitHub API OR rate-limit-free git-upload-pack smart HTTP
    const [repoResp, gitRefsResp] = await Promise.all([
      fetchTextSafe(`https://api.github.com/repos/${owner}/${repo}`, ghHeaders, 4000),
      fetchTextSafe(`https://github.com/${owner}/${repo}.git/info/refs?service=git-upload-pack`, { 'User-Agent': 'git/2.40.0' }, 5000)
    ])

    let httpStatus = repoResp.status
    let repoJson: any = null
    const symrefMatch = gitRefsResp.text.match(/symref=HEAD:refs\/heads\/([^\s\0]+)/)
    const gitHeadMatch = gitRefsResp.text.match(/([0-9a-f]{40})\s+HEAD(?:\0|\s|$)/)

    if (httpStatus === 200) {
      try {
        repoJson = JSON.parse(repoResp.text)
      } catch {
        repoJson = null
      }
    }
    if (!repoJson && (httpStatus === 403 || httpStatus === 429 || httpStatus === 0)) {
      if (gitRefsResp.status === 200 && gitHeadMatch?.[1]) {
        httpStatus = 200
        repoJson = {
          full_name: `${owner}/${repo}`,
          default_branch: symrefMatch?.[1] || 'main',
          language: 'Unknown',
          _fallback_commit_sha: gitHeadMatch[1]
        }
      } else {
        const webCheck = await fetchTextSafe(`https://github.com/${owner}/${repo}`, { 'User-Agent': ghHeaders['User-Agent'] }, 5500)
        httpStatus = webCheck.status
        if (webCheck.status === 200) {
          const branchMatch = webCheck.text.match(/"defaultBranch":"([^"]+)"/)
          const htmlCommitMatch = webCheck.text.match(/\/commit\/([0-9a-f]{40})/)
          repoJson = {
            full_name: `${owner}/${repo}`,
            default_branch: symrefMatch?.[1] || branchMatch?.[1] || 'main',
            language: 'Unknown',
            _fallback_commit_sha: gitHeadMatch?.[1] || htmlCommitMatch?.[1] || null
          }
        }
      }
    }

    if (httpStatus === 404 || (httpStatus !== 200 && !repoJson)) {
      return {
        dispatch_id: null,
        xtrike_job_id: null,
        original_url: rawUrl,
        target_type: 'SOURCE_REPOSITORY_PAGE',
        routed_to_xtrike: false,
        xtrike_job_accepted: false,
        lifecycle_status: httpStatus === 404 ? 'REPO_UNAVAILABLE_404' : `REPO_UNREACHABLE_HTTP_${httpStatus}`,
        sast_sca_execution_state: 'SOURCE_ACQUISITION_FAILED' as XtrikeExecutionStateDetail,
        recommended_workflow: 'MARK_UNAVAILABLE_404_DO_NOT_ASSESS',
        repository_metadata: { inspected: true, http_status: httpStatus, repo_availability: 'REPOSITORY_404_UNAVAILABLE' },
        lifecycle_stages: [
          { stage: 'REPOSITORY_CLASSIFICATION', status: 'COMPLETED', at: new Date().toISOString() },
          { stage: 'REPOSITORY_AVAILABILITY_VALIDATION', status: 'FAILED_404', http_status: httpStatus },
          { stage: 'SAST_SCA_EXECUTION', status: 'NOT_EXECUTED_REPO_UNAVAILABLE' }
        ],
        note: `GitHub returned HTTP ${httpStatus}; no XTRIKE job scheduled.`
      }
    }

    const defaultBranch = String(repoJson?.default_branch || symrefMatch?.[1] || 'main')
    const xtrikeJobId = `XTRIKE-JOB-${sha256(`${owner}/${repo}:${rawUrl}`).slice(0, 10).toUpperCase()}`
    let commitSha: string | null = repoJson?._fallback_commit_sha || gitHeadMatch?.[1] || null

    if (!commitSha) {
      const commitResp = await fetchTextSafe(`https://api.github.com/repos/${owner}/${repo}/commits/${encodeURIComponent(defaultBranch)}`, ghHeaders, 3000)
      if (commitResp.status === 200) {
        try {
          const cj = JSON.parse(commitResp.text)
          commitSha = cj?.sha || null
        } catch {
          commitSha = null
        }
      }
    }

    let tarRes: TarballAcquisitionResult | null = null
    let filesAnalyzed: string[] = []
    let filesManifest: AnalyzedFileManifestEntry[] = []
    let sastScaFindings: SastScaFinding[] = []
    let acquisitionMethod = 'NONE'
    let totalFilesWalked = 0
    let eligibleFilesDiscovered = 0
    let sourceFilesCount = 0
    let manifestFilesCount = 0
    let bytesAnalyzed = 0
    let syntaxAwareChunkedFilesCount = 0
    let submodulesDetected: string[] = []
    let lfsPointersDetected: string[] = []
    let excludedReasonsCounts: TarballAcquisitionResult['excludedReasonsCounts'] = { vendor_assets: 0, docs: 0, oversized_binary: 0, submodules: 0, lfs_pointers: 0, by_disposition: {} }
    let filesFailed: Array<{ file_path: string; error: string }> = []
    let stopReason: TarballAcquisitionResult['stopReason'] = 'COMPLETE'
    let unsupportedSecurityRelevantCount = 0
    let unsupportedSecurityRelevantSamples: string[] = []
    let archiveComplete = false
    let lifecycleStatus: 'SAST_SCA_COMPLETED' | 'ROUTED_PENDING_SAST_SCA' | 'SOURCE_ACQUISITION_FAILED' = 'ROUTED_PENDING_SAST_SCA'

    const tarOpts = tarOptsForMode(scanMode)
    let checkpointBlob: string | null = null

    const shouldAnalyze = executeSastSca && activeAnalyzeCount < maxAnalyzed
    if (shouldAnalyze) {
      activeAnalyzeCount++
      const refForFetch = commitSha || defaultBranch || 'HEAD'
      tarRes = await acquireRepoSourceFromTarGz(
        owner,
        repo,
        refForFetch,
        {
          repositoryUrl: rawUrl,
          commitSha: commitSha || refForFetch,
          xtrikeJobId
        },
        {
          ...tarOpts,
          resumable: scanMode !== 'rapid',
          eligibleBudget: options.eligibleBudget,
          ...(options.collectSourceFiles
            ? {
                collectSourceFiles: {
                  maxFilesPerRepo: options.collectSourceFiles.maxFilesPerRepo,
                  maxBytesPerFile: options.collectSourceFiles.maxBytesPerFile,
                  maxRepoBytes: Math.max(0, options.collectSourceFiles.maxTotalBytes - totalStagedBytes)
                }
              }
            : {})
        }
      )
      if (tarRes.stagedFiles && tarRes.stagedFiles.length > 0 && options.collectSourceFiles) {
        const slug = `${owner}__${repo}`.replace(/[^a-zA-Z0-9._-]/g, '_')
        for (const sf of tarRes.stagedFiles) {
          if (totalStagedBytes + sf.content.length > options.collectSourceFiles.maxTotalBytes) break
          stagedSourceFiles.push({
            repo_slug: slug,
            repo_url: rawUrl,
            commit_sha: commitSha || refForFetch,
            rel_path: sf.relPath,
            content: sf.content
          })
          totalStagedBytes += sf.content.length
        }
      }
      if (tarRes.checkpoint) {
        checkpointBlob = `trepath-xtrike/checkpoints/${xtrikeJobId}.json`
        await writePrivateJson(checkpointBlob, {
          schema: 'XTRIKE-CHECKPOINT-v1',
          xtrike_job_id: xtrikeJobId,
          owner,
          repo,
          ref: refForFetch,
          repository_url: rawUrl,
          commit_sha: commitSha || refForFetch,
          scan_mode: scanMode,
          cursor: tarRes.checkpoint.cursor,
          py: tarRes.checkpoint.py,
          locks: tarRes.checkpoint.locks,
          java: tarRes.checkpoint.java,
          props: tarRes.checkpoint.props,
          jsp: tarRes.checkpoint.jsp,
          js: tarRes.checkpoint.js,
          php: tarRes.checkpoint.php,
          go: tarRes.checkpoint.go,
          cs: tarRes.checkpoint.cs,
          rs: tarRes.checkpoint.rs,
          cpp: tarRes.checkpoint.cpp
        }).catch(() => { checkpointBlob = null })
      }

      if (tarRes.filesAnalyzed.length > 0) {
        acquisitionMethod = 'GITHUB_TARBALL_STREAM_AT_COMMIT'
        filesAnalyzed = tarRes.filesAnalyzed
        filesManifest = tarRes.filesManifest
        sastScaFindings = tarRes.findings
        totalFilesWalked = tarRes.totalFilesWalked
        eligibleFilesDiscovered = tarRes.eligibleFilesDiscovered
        sourceFilesCount = tarRes.sourceFilesAnalyzedCount
        manifestFilesCount = tarRes.manifestFilesAnalyzedCount
        bytesAnalyzed = tarRes.bytesAnalyzed
        syntaxAwareChunkedFilesCount = tarRes.syntaxAwareChunkedFilesCount
        submodulesDetected = tarRes.submodulesDetected
        lfsPointersDetected = tarRes.lfsPointersDetected
        excludedReasonsCounts = tarRes.excludedReasonsCounts
        archiveComplete = tarRes.archiveComplete
        filesFailed = tarRes.filesFailed
        stopReason = tarRes.stopReason
        unsupportedSecurityRelevantCount = tarRes.unsupportedSecurityRelevantCount
        unsupportedSecurityRelevantSamples = tarRes.unsupportedSecurityRelevantSamples
      } else {
        // Fallback probe checks ONLY actual code/manifests — NEVER marks README-only repos as SAST_SCA_COMPLETED
        acquisitionMethod = 'RAW_GITHUB_FALLBACK'
        const candidatePaths = ['package.json', 'requirements.txt', 'go.mod', 'composer.json', 'pom.xml', 'Dockerfile', 'index.php', 'app.js', 'server.js', 'app.py', 'README.md']
        const fetched = await Promise.all(
          candidatePaths.map(async fp => {
            const r = await fetchTextSafe(`https://raw.githubusercontent.com/${owner}/${repo}/${refForFetch}/${fp}`, { 'User-Agent': ghHeaders['User-Agent'] }, 4000)
            return { fp, status: r.status, text: r.text }
          })
        )
        for (const f of fetched) {
          if (f.status === 200 && f.text) {
            totalFilesWalked++
            const lowerFp = f.fp.toLowerCase()
            if (lowerFp.endsWith('.md')) {
              excludedReasonsCounts.docs++
              continue
            }
            const fileSha = sha256(Buffer.from(f.text, 'utf8'))
            const ff = analyzeFileContent(f.fp, f.text, {
              repositoryUrl: rawUrl,
              commitSha: commitSha || refForFetch,
              xtrikeJobId,
              fileSha256: fileSha,
              maxFindingsPerFile: tarOpts.maxFindingsPerFile
            })
            const isMan = isManifestPath(f.fp)
            if (isMan) manifestFilesCount++
            else sourceFilesCount++
            bytesAnalyzed += Buffer.byteLength(f.text, 'utf8')
            filesAnalyzed.push(f.fp)
            filesManifest.push({
              file_path: f.fp,
              sha256: fileSha,
              bytes: Buffer.byteLength(f.text, 'utf8'),
              lines: f.text.split(/\r?\n/).length,
              kind: isMan ? 'MANIFEST' : 'SOURCE',
              findings_count: ff.length
            })
            sastScaFindings.push(...ff)
          }
        }
      }
      lifecycleStatus =
        filesAnalyzed.length > 0 && (sourceFilesCount > 0 || manifestFilesCount > 0)
          ? 'SAST_SCA_COMPLETED'
          : 'SOURCE_ACQUISITION_FAILED'
    }

    const sastScaExecutionState: XtrikeExecutionStateDetail =
      filesAnalyzed.length === 0
        ? shouldAnalyze
          ? excludedReasonsCounts.docs > 0 && totalFilesWalked > 0
            ? 'README_ONLY_NOT_SAST'
            : 'SOURCE_ACQUISITION_FAILED'
          : 'REPOSITORY_DISCOVERED'
        : sourceFilesCount === 0
        ? 'MANIFEST_ONLY_ANALYZED'
        : scanMode === 'rapid'
        ? 'SAST_PARTIAL_COMPLETED'
        : // TP228-P1-05: FULL requires a complete archive walk, zero pending eligible files, zero analyzer failures and zero
          // security-relevant files in languages this engine cannot analyze (those are disclosed, never silently narrowed away).
          archiveComplete &&
          filesFailed.length === 0 &&
          unsupportedSecurityRelevantCount === 0 &&
          (eligibleFilesDiscovered === 0 || filesAnalyzed.length >= eligibleFilesDiscovered)
        ? 'SAST_FULL_COMPLETED'
        : 'SAST_PARTIAL_COMPLETED'

    const normalizedFindings = sastScaFindings.map(sf => {
      const cweCheck = validateFindingCweSemantics({
        finding_key: sf.rule_id,
        title: `${sf.category} ${sf.rule_id} (${sf.cwe_name})`,
        cwe_id: sf.cwe_id
      })
      return {
        ...sf,
        cwe_semantic_validation: cweCheck
      }
    })

    const nowIso = new Date().toISOString()
    const workflowStages = [
      { stage: 'REPO_RETRIEVAL', status: filesAnalyzed.length > 0 ? 'COMPLETED' : shouldAnalyze ? 'FAILED' : 'PENDING_EXECUTION', commit_sha: commitSha },
      { stage: 'SAST_SCA_EXECUTION', status: sastScaExecutionState, files_analyzed_count: filesAnalyzed.length, total_files_walked: totalFilesWalked },
      { stage: 'FINDING_NORMALIZATION', status: lifecycleStatus === 'SAST_SCA_COMPLETED' ? 'COMPLETED' : 'NOT_EXECUTED', normalized_count: normalizedFindings.length },
      { stage: 'ISOLATED_APP_DEPLOYMENT', status: 'NOT_EXECUTED_REQUIRES_AUTHORIZED_SANDBOX_DEPLOY', note: 'External repository not deployed live without owner authorization; see /api/benchmark/lab-run for full Firecracker runtime workflow.' },
      { stage: 'AUTHORIZED_RUNTIME_VALIDATION', status: 'NOT_EXECUTED_REQUIRES_AUTHORIZED_SANDBOX_DEPLOY' },
      { stage: 'CONSOLIDATED_REPORTING', status: lifecycleStatus === 'SAST_SCA_COMPLETED' ? 'SAST_ONLY_PERSISTED' : 'ROUTING_RECORD_ONLY' }
    ]

    const record = {
      dispatch_id: xtrikeJobId,
      xtrike_job_id: xtrikeJobId,
      original_url: rawUrl,
      target_type: 'SOURCE_REPOSITORY_PAGE',
      routed_to_xtrike: true,
      xtrike_job_accepted: true,
      routing_alone_is_not_completed_sast: true,
      lifecycle_status: lifecycleStatus,
      sast_sca_execution_state: sastScaExecutionState,
      recommended_workflow: 'XTRIKE_SOURCE_CODE_SAST_SCA',
      xtrike_repo_ref: cls.xtrike_repo_ref,
      repository_metadata: {
        inspected: true,
        http_status: 200,
        repo_availability: 'REPOSITORY_AVAILABLE',
        full_name: repoJson?.full_name || `${owner}/${repo}`,
        primary_language: repoJson?.language || 'Unknown',
        default_branch: defaultBranch,
        commit_sha: commitSha || 'HEAD_UNRESOLVED',
        archived: Boolean(repoJson?.archived),
        stars: repoJson?.stargazers_count ?? 0,
        updated_at: repoJson?.updated_at || null
      },
      acquisition_and_inventory: {
        commit_sha: commitSha,
        scan_mode: scanMode,
        acquisition_method: acquisitionMethod,
        archive_url: tarRes?.archiveUrl || null,
        archive_complete: archiveComplete,
        total_files_in_archive_walked: totalFilesWalked,
        discovered_files_count: totalFilesWalked,
        eligible_files_count: eligibleFilesDiscovered,
        files_analyzed_count: filesAnalyzed.length,
        source_files_analyzed_count: sourceFilesCount,
        manifest_files_analyzed_count: manifestFilesCount,
        pending_files_count: Math.max(0, eligibleFilesDiscovered - filesAnalyzed.length - filesFailed.length),
        cross_file_analysis: tarRes?.crossFile ?? { skipped_reason: 'NOT_RUN' },
        cross_file_js_ts: tarRes?.crossFileJsTs ?? null,
        cross_file_php: tarRes?.crossFilePhp ?? null,
        cross_file_go: tarRes?.crossFileGo ?? null,
        cross_file_csharp: tarRes?.crossFileCSharp ?? null,
        cross_file_rust: tarRes?.crossFileRust ?? null,
        cross_file_cpp: tarRes?.crossFileCpp ?? null,
        java_project_analysis: tarRes?.javaProject ?? null,
        supply_chain: tarRes?.supplyChain ?? null,
        files_failed_count: filesFailed.length,
        files_failed: filesFailed.slice(0, 25),
        stop_reason: stopReason,
        execution_telemetry: tarRes?.telemetry ?? null,
        checkpoint: checkpointBlob
          ? { resumable: true, cursor: tarRes?.nextCursor ?? null, blob: checkpointBlob, owner, repo, ref: commitSha || defaultBranch || 'HEAD' }
          : { resumable: false, cursor: null, blob: null },
        unsupported_security_relevant_files_count: unsupportedSecurityRelevantCount,
        unsupported_security_relevant_samples: unsupportedSecurityRelevantSamples,
        exclusions_by_disposition: excludedReasonsCounts.by_disposition ?? {},
        coverage_completeness: {
          scan_mode: scanMode,
          eligible_supported_files: eligibleFilesDiscovered,
          analyzed: filesAnalyzed.length,
          pending: Math.max(0, eligibleFilesDiscovered - filesAnalyzed.length - filesFailed.length),
          failed: filesFailed.length,
          unsupported_security_relevant: unsupportedSecurityRelevantCount,
          archive_walk_complete: archiveComplete,
          fully_analyzed: sastScaExecutionState === 'SAST_FULL_COMPLETED',
          partial_reason:
            sastScaExecutionState === 'SAST_FULL_COMPLETED'
              ? null
              : scanMode === 'rapid'
              ? 'RAPID_MODE_FILE_BUDGET'
              : !archiveComplete
              ? `ARCHIVE_WALK_INCOMPLETE:${stopReason}`
              : filesFailed.length > 0
              ? 'ANALYZER_FAILURES'
              : unsupportedSecurityRelevantCount > 0
              ? 'SECURITY_RELEVANT_FILES_IN_UNSUPPORTED_LANGUAGES'
              : 'PENDING_ELIGIBLE_FILES'
        },
        excluded_reasons_counts: excludedReasonsCounts,
        submodules_detected: submodulesDetected,
        lfs_pointers_detected: lfsPointersDetected,
        syntax_aware_chunked_files_count: syntaxAwareChunkedFilesCount,
        bytes_analyzed: bytesAnalyzed,
        files_analyzed: filesAnalyzed,
        files_analyzed_manifest: filesManifest.slice(0, 40)
      },
      sast_sca_results: {
        findings_count: normalizedFindings.length,
        execution_scope: sastScaExecutionState,
        scan_mode: scanMode,
        is_partial_assessment: scanMode === 'rapid' || sastScaExecutionState === 'SAST_PARTIAL_COMPLETED',
        findings: normalizedFindings,
        coverage_evidence:
          filesAnalyzed.length > 0
            ? `[${sastScaExecutionState} · mode=${scanMode}] Acquired ${filesAnalyzed.length}/${eligibleFilesDiscovered || filesAnalyzed.length} eligible file(s) (${sourceFilesCount} source, ${manifestFilesCount} manifest; chunked=${syntaxAwareChunkedFilesCount}; ${bytesAnalyzed} bytes) across ${totalFilesWalked} archive entry(ies) via ${acquisitionMethod} at commit ${(commitSha || defaultBranch).slice(0, 12)}.`
            : sastScaExecutionState === 'README_ONLY_NOT_SAST'
            ? 'README/documentation files only discovered; refused SAST_SCA_COMPLETED classification (README_ONLY_NOT_SAST).'
            : 'Repository availability verified ONLY — source files not acquired.'
      },
      workflow_stages: workflowStages,
      lifecycle_stages: [
        { stage: 'REPOSITORY_CLASSIFICATION', status: 'COMPLETED', at: nowIso },
        { stage: 'REPOSITORY_AVAILABILITY_VALIDATION', status: 'COMPLETED', http_status: 200 },
        { stage: 'XTRIKE_JOB_ACCEPTED', status: 'COMPLETED', xtrike_job_id: xtrikeJobId },
        { stage: 'REPOSITORY_ACQUIRED', status: filesAnalyzed.length > 0 ? 'COMPLETED' : 'FAILED', commit_sha: commitSha, files_analyzed: filesAnalyzed.length },
        { stage: sastScaExecutionState, status: lifecycleStatus === 'SAST_SCA_COMPLETED' ? 'COMPLETED' : 'NOT_EXECUTED', findings_count: normalizedFindings.length }
      ],
      boundary_statement:
        'Static SAST/SCA findings remain strictly separated from live HTTP/TLS DAST findings and NEVER establish runtime exploitability without Firecracker sandbox deployment.'
    }

    if (persistJobs) {
      await writePrivateJson(`trepath-xtrike/jobs/${xtrikeJobId}.json`, record).catch(() => null)
      if (checkpointBlob && tarRes?.checkpoint) {
        await upsertPendingCheckpoint({
          xtrike_job_id: xtrikeJobId,
          owner,
          repo,
          ref: commitSha || defaultBranch || 'HEAD',
          cursor: tarRes.checkpoint.cursor,
          checkpoint_blob: checkpointBlob
        })
      }
    }
    return record
  }

  const records: any[] = []
  const CONCURRENCY = deepMode ? 4 : 8
  for (let i = 0; i < cappedUrls.length; i += CONCURRENCY) {
    const chunk = cappedUrls.slice(i, i + CONCURRENCY)
    const chunkResults = await Promise.all(chunk.map(u => processRepoTarget(u)))
    records.push(...chunkResults)
  }

  const routedCount = records.filter(r => r.routed_to_xtrike).length
  const completedCount = records.filter(r => r.lifecycle_status === 'SAST_SCA_COMPLETED').length
  const fullCompletedCount = records.filter(r => r.sast_sca_execution_state === 'SAST_FULL_COMPLETED').length
  const partialCompletedCount = records.filter(r => r.sast_sca_execution_state === 'SAST_PARTIAL_COMPLETED').length
  const manifestOnlyCount = records.filter(r => r.sast_sca_execution_state === 'MANIFEST_ONLY_ANALYZED').length
  const failedAcqCount = records.filter(r => r.sast_sca_execution_state === 'SOURCE_ACQUISITION_FAILED').length
  const pendingCount = records.filter(r => r.lifecycle_status === 'ROUTED_PENDING_SAST_SCA').length
  const unavailableCount = records.filter(r => r.lifecycle_status === 'REPO_UNAVAILABLE_404').length
  const totalSastFindings = records.reduce((acc, r) => acc + Number(r.sast_sca_results?.findings_count || 0), 0)
  const totalFilesAnalyzed = records.reduce((acc, r) => acc + Number(r.acquisition_and_inventory?.files_analyzed_count || 0), 0)
  const totalFilesWalked = records.reduce((acc, r) => acc + Number(r.acquisition_and_inventory?.total_files_in_archive_walked || 0), 0)

  const workflow_lifecycle =
    routedCount > 0 || unavailableCount > 0
      ? {
          executed_at: new Date().toISOString(),
          routed_count: routedCount,
          completed_sast_sca_count: completedCount,
          sast_full_completed_count: fullCompletedCount,
          sast_partial_completed_count: partialCompletedCount,
          manifest_only_analyzed_count: manifestOnlyCount,
          source_acquisition_failed_count: failedAcqCount,
          pending_count: pendingCount,
          unavailable_404_count: unavailableCount,
          total_files_discovered: totalFilesWalked,
          total_files_analyzed: totalFilesAnalyzed,
          total_sast_sca_findings: totalSastFindings,
          stages: [
            {
              stage: '1. REPO_CLASSIFICATION_AND_AVAILABILITY',
              status: routedCount > 0 ? 'COMPLETED' : 'FAILED',
              artifact_id: records.find(r => r.xtrike_job_id)?.xtrike_job_id || 'NONE',
              detail: `${routedCount} live GitHub repository URL(s) verified (HTTP 200) with immutable 40-char commit SHA resolution; ${unavailableCount} HTTP 404 rejected.`
            },
            {
              stage: '2. SOURCE_ACQUISITION_AT_COMMIT',
              status: totalFilesAnalyzed > 0 ? 'COMPLETED' : 'FAILED',
              artifact_id: `${completedCount}_REPOS`,
              detail: `Streamed commit-pinned tar.gz source archives & verified SHA-256 manifests for ${totalFilesAnalyzed} analyzed source/dependency file(s) across ${totalFilesWalked} archive entry(ies) in ${completedCount}/${routedCount} repo(s) (${fullCompletedCount} full, ${partialCompletedCount} partial, ${manifestOnlyCount} manifest-only).`
            },
            {
              stage: '3. XTRIKE_SAST_SCA_IAC_EXECUTION',
              status: completedCount > 0 ? (partialCompletedCount > 0 ? 'SAST_PARTIAL_AND_FULL_MIXED' : 'COMPLETED') : 'NOT_EXECUTED',
              artifact_id: `XTRIKE-BATCH-${completedCount}`,
              detail: `Executed deterministic SAST/SCA/Secret/IaC analysis across ${totalFilesAnalyzed} file(s) in ${completedCount}/${routedCount} repo(s); identified ${totalSastFindings} static/dependency finding(s) with line numbers & file SHA-256 hashes (kept separate from HTTP/TLS counts).`
            },
            {
              stage: '4. ISOLATED_SANDBOX_BUILD_DEPLOY',
              status: 'NOT_EXECUTED_EXTERNAL_REPO',
              artifact_id: 'FIRECRACKER-LAB-ONLY',
              detail: 'Third-party public GitHub repositories are not deployed live without system-owner authorization (see /api/benchmark/lab-run).'
            },
            {
              stage: '5. AUTHORIZED_DAST_RUNTIME_CORRELATION',
              status: 'NOT_EXECUTED_EXTERNAL_REPO',
              artifact_id: 'WITHHELD_NO_OWNER_AUTH',
              detail: 'Runtime exploit verification is restricted to isolated Firecracker lab or signed TrePath-OwnerAuth-v1 scopes.'
            },
            {
              stage: '6. CONSOLIDATED_SAST_EVIDENCE_REPORTING',
              status: completedCount > 0 ? 'COMPLETED' : 'ROUTED_ONLY',
              artifact_id: `SAST-${totalSastFindings}-FINDINGS`,
              detail: `Per-file SHA-256 manifests and structured Section 2.7B static/dependency evidence records attached to bundle & PDF (${completedCount} analyzed, ${totalSastFindings} finding(s)).`
            }
          ]
        }
      : null

  return {
    records,
    summary: {
      total_submitted: rawUrls.length,
      routed_to_xtrike_count: routedCount,
      routed_pending_sast_sca_count: pendingCount,
      completed_sast_sca_count: completedCount,
      sast_full_completed_count: fullCompletedCount,
      sast_partial_completed_count: partialCompletedCount,
      manifest_only_analyzed_count: manifestOnlyCount,
      source_acquisition_failed_count: failedAcqCount,
      unavailable_404_count: unavailableCount,
      findings_count: totalSastFindings,
      files_discovered_count: totalFilesWalked,
      files_analyzed_count: totalFilesAnalyzed
    },
    workflow_lifecycle,
    ...(options.collectSourceFiles ? { staged_source_files: stagedSourceFiles } : {})
  }
}


/**
 * TP228-P1-05: resume a non-rapid repo job that stopped on a time/byte/slice budget. Re-streams the archive at the pinned
 * commit, skips the eligible files already analyzed (cursor), analyzes the next slice, merges results (dedupe by
 * evidence_sha256), and recomputes the execution state. FULL is only claimed when the archive walk completes with zero
 * pending/failed/unsupported files.
 */
export async function resumeXtrikeRepoJob(
  jobId: string,
  opts: { eligibleBudget?: number } = {}
): Promise<{ ok: boolean; error?: string; record?: any; slice?: { analyzed_this_slice: number; cursor_before: number; cursor_after: number | null; complete: boolean } }> {
  const record: any = await readPrivateJson<any>(`trepath-xtrike/jobs/${jobId}.json`, null)
  if (!record) return { ok: false, error: 'JOB_NOT_FOUND' }
  const cpPath = record.acquisition_and_inventory?.checkpoint?.blob
  if (!cpPath) return { ok: false, error: 'JOB_NOT_RESUMABLE' }
  const cp: any = await readPrivateJson<any>(cpPath, null)
  if (!cp || cp.schema !== 'XTRIKE-CHECKPOINT-v1') return { ok: false, error: 'CHECKPOINT_MISSING' }
  const scanMode: XtrikeScanMode = cp.scan_mode
  if (scanMode === 'rapid') return { ok: false, error: 'RAPID_MODE_NOT_RESUMABLE' }

  const tarOpts = tarOptsForMode(scanMode)
  const res = await acquireRepoSourceFromTarGz(
    cp.owner,
    cp.repo,
    cp.ref,
    { repositoryUrl: cp.repository_url, commitSha: cp.commit_sha, xtrikeJobId: jobId },
    { ...tarOpts, resumable: true, skipEligible: cp.cursor, eligibleBudget: opts.eligibleBudget, preloaded: { py: cp.py, locks: cp.locks, java: cp.java, props: cp.props, jsp: cp.jsp, js: cp.js, php: cp.php, go: cp.go, cs: cp.cs, rs: cp.rs, cpp: cp.cpp } }
  )
  if (res.totalFilesWalked === 0) return { ok: false, error: 'ARCHIVE_UNAVAILABLE' }

  const inv = record.acquisition_and_inventory
  const prevFindings: any[] = record.sast_sca_results?.findings ?? []
  const seen = new Set(prevFindings.map((f) => f.evidence_sha256))
  const merged = [...prevFindings]
  for (const sf of res.findings) {
    if (seen.has(sf.evidence_sha256)) continue
    seen.add(sf.evidence_sha256)
    merged.push({
      ...sf,
      cwe_semantic_validation: validateFindingCweSemantics({ finding_key: sf.rule_id, title: `${sf.category} ${sf.rule_id} (${sf.cwe_name})`, cwe_id: sf.cwe_id })
    })
  }
  // files analyzed in earlier slices whose findings changed once the whole Java project (helper classes, .properties) was visible
  for (const up of res.crossSliceUpdates ?? []) {
    const oldKeys = merged.filter((f) => f.file_path === up.path).map((f) => `${f.rule_id}:${f.line_number}`).sort().join('|')
    const newKeys = up.findings.map((f) => `${f.rule_id}:${f.line_number}`).sort().join('|')
    if (oldKeys === newKeys) continue
    for (let i = merged.length - 1; i >= 0; i--) if (merged[i].file_path === up.path) merged.splice(i, 1)
    for (const sf of up.findings) {
      seen.add(sf.evidence_sha256)
      merged.push({ ...sf, cwe_semantic_validation: validateFindingCweSemantics({ finding_key: sf.rule_id, title: `${sf.category} ${sf.rule_id} (${sf.cwe_name})`, cwe_id: sf.cwe_id }) })
    }
  }
  const analyzedTotal = (inv.files_analyzed_count as number) + res.filesAnalyzed.length
  const failedTotal = (inv.files_failed_count as number) + res.filesFailed.length
  const eligible = res.eligibleFilesDiscovered
  const complete = res.archiveComplete && res.stopReason === 'COMPLETE'
  const state: XtrikeExecutionStateDetail =
    complete && failedTotal === 0 && res.unsupportedSecurityRelevantCount === 0 && analyzedTotal >= eligible
      ? 'SAST_FULL_COMPLETED'
      : 'SAST_PARTIAL_COMPLETED'

  inv.files_analyzed = [...(inv.files_analyzed ?? []), ...res.filesAnalyzed]
  inv.files_analyzed_manifest = [...(inv.files_analyzed_manifest ?? []), ...res.filesManifest].slice(0, 40)
  inv.files_analyzed_count = analyzedTotal
  inv.source_files_analyzed_count += res.sourceFilesAnalyzedCount
  inv.manifest_files_analyzed_count += res.manifestFilesAnalyzedCount
  inv.bytes_analyzed += res.bytesAnalyzed
  inv.files_failed_count = failedTotal
  inv.files_failed = [...(inv.files_failed ?? []), ...res.filesFailed].slice(0, 25)
  inv.total_files_in_archive_walked = res.totalFilesWalked
  inv.discovered_files_count = res.totalFilesWalked
  inv.eligible_files_count = eligible
  inv.pending_files_count = Math.max(0, eligible - analyzedTotal - failedTotal)
  inv.archive_complete = res.archiveComplete
  inv.stop_reason = res.stopReason
  inv.unsupported_security_relevant_files_count = res.unsupportedSecurityRelevantCount
  inv.unsupported_security_relevant_samples = res.unsupportedSecurityRelevantSamples
  inv.cross_file_analysis = res.crossFile ?? inv.cross_file_analysis
  inv.cross_file_js_ts = res.crossFileJsTs ?? inv.cross_file_js_ts
  inv.cross_file_php = res.crossFilePhp ?? inv.cross_file_php
  inv.cross_file_go = res.crossFileGo ?? inv.cross_file_go
  inv.cross_file_csharp = res.crossFileCSharp ?? inv.cross_file_csharp
  inv.cross_file_rust = res.crossFileRust ?? inv.cross_file_rust
  inv.cross_file_cpp = res.crossFileCpp ?? inv.cross_file_cpp
  inv.java_project_analysis = res.javaProject ?? inv.java_project_analysis
  inv.supply_chain = res.supplyChain ?? inv.supply_chain
  inv.execution_telemetry = {
    ...res.telemetry,
    slices: ((inv.execution_telemetry?.slices as number) ?? 1) + 1,
    acquisition_total_ms: ((inv.execution_telemetry?.acquisition_total_ms as number) ?? 0) + res.telemetry.acquisition_total_ms,
    analysis_ms: ((inv.execution_telemetry?.analysis_ms as number) ?? 0) + res.telemetry.analysis_ms
  }
  inv.coverage_completeness = {
    ...inv.coverage_completeness,
    eligible_supported_files: eligible,
    analyzed: analyzedTotal,
    pending: inv.pending_files_count,
    failed: failedTotal,
    unsupported_security_relevant: res.unsupportedSecurityRelevantCount,
    archive_walk_complete: res.archiveComplete,
    fully_analyzed: state === 'SAST_FULL_COMPLETED',
    partial_reason:
      state === 'SAST_FULL_COMPLETED'
        ? null
        : !res.archiveComplete
        ? `ARCHIVE_WALK_INCOMPLETE:${res.stopReason}`
        : failedTotal > 0
        ? 'ANALYZER_FAILURES'
        : res.unsupportedSecurityRelevantCount > 0
        ? 'SECURITY_RELEVANT_FILES_IN_UNSUPPORTED_LANGUAGES'
        : 'PENDING_ELIGIBLE_FILES'
  }
  inv.checkpoint = complete
    ? { resumable: false, cursor: null, blob: cpPath, completed_at: new Date().toISOString() }
    : { resumable: true, cursor: res.nextCursor, blob: cpPath, owner: cp.owner, repo: cp.repo, ref: cp.ref }
  record.sast_sca_execution_state = state
  record.sast_sca_results = {
    ...record.sast_sca_results,
    findings_count: merged.length,
    execution_scope: state,
    is_partial_assessment: state !== 'SAST_FULL_COMPLETED',
    findings: merged
  }
  if (res.checkpoint) {
    await writePrivateJson(cpPath, { ...cp, cursor: res.checkpoint.cursor, py: res.checkpoint.py, locks: res.checkpoint.locks, java: res.checkpoint.java, props: res.checkpoint.props, jsp: res.checkpoint.jsp, js: res.checkpoint.js, php: res.checkpoint.php, go: res.checkpoint.go, cs: res.checkpoint.cs, rs: res.checkpoint.rs, cpp: res.checkpoint.cpp })
  }
  await writePrivateJson(`trepath-xtrike/jobs/${jobId}.json`, record)
  if (complete) {
    await removePendingCheckpoint(jobId)
  } else if (res.checkpoint) {
    await upsertPendingCheckpoint({
      xtrike_job_id: jobId,
      owner: cp.owner,
      repo: cp.repo,
      ref: cp.ref,
      cursor: res.checkpoint.cursor,
      checkpoint_blob: cpPath,
      incrementAttempt: true
    })
  }
  return { ok: true, record, slice: { analyzed_this_slice: res.filesAnalyzed.length, cursor_before: cp.cursor, cursor_after: res.nextCursor, complete } }
}

export interface PendingXtrikeCheckpoint {
  xtrike_job_id: string
  owner: string
  repo: string
  ref: string
  cursor: number
  checkpoint_blob: string
  updated_at: string
  attempts: number
}

const PENDING_CHECKPOINTS_BLOB = 'trepath-xtrike/checkpoints/pending.json'

async function readPendingCheckpoints(): Promise<PendingXtrikeCheckpoint[]> {
  const list = await readPrivateJson<PendingXtrikeCheckpoint[]>(PENDING_CHECKPOINTS_BLOB, [])
  return Array.isArray(list) ? list : []
}

async function upsertPendingCheckpoint(
  entry: Omit<PendingXtrikeCheckpoint, 'updated_at' | 'attempts'> & { incrementAttempt?: boolean }
): Promise<void> {
  const list = await readPendingCheckpoints()
  const idx = list.findIndex((x) => x.xtrike_job_id === entry.xtrike_job_id)
  const prevAttempts = idx >= 0 ? list[idx].attempts : 0
  const next: PendingXtrikeCheckpoint = {
    xtrike_job_id: entry.xtrike_job_id,
    owner: entry.owner,
    repo: entry.repo,
    ref: entry.ref,
    cursor: entry.cursor,
    checkpoint_blob: entry.checkpoint_blob,
    updated_at: new Date().toISOString(),
    attempts: entry.incrementAttempt ? prevAttempts + 1 : prevAttempts
  }
  if (idx >= 0) list[idx] = next
  else list.push(next)
  await writePrivateJson(PENDING_CHECKPOINTS_BLOB, list.slice(-100)).catch(() => null)
}

async function removePendingCheckpoint(jobId: string): Promise<void> {
  const list = await readPendingCheckpoints()
  const next = list.filter((x) => x.xtrike_job_id !== jobId)
  if (next.length !== list.length) {
    await writePrivateJson(PENDING_CHECKPOINTS_BLOB, next).catch(() => null)
  }
}

export async function listPendingXtrikeCheckpoints(): Promise<PendingXtrikeCheckpoint[]> {
  return readPendingCheckpoints()
}

/**
 * Autonomous background checkpoint drainer (`TP228-DRAIN`): resumes incomplete multi-slice
 * repo jobs stored in `pending.json` within a strict wall-clock and slice budget.
 */
export async function drainPendingXtrikeCheckpoints(
  opts: {
    maxJobs?: number
    maxSlicesPerJob?: number
    timeBudgetMs?: number
    eligibleBudget?: number
  } = {}
): Promise<{
  ok: boolean
  jobs_attempted: number
  jobs_completed: number
  slices_run: number
  remaining_pending: number
  elapsed_ms: number
  results: Array<{
    xtrike_job_id: string
    owner: string
    repo: string
    slices_run: number
    complete: boolean
    cursor_after: number | null
    error?: string
  }>
}> {
  const t0 = Date.now()
  const maxJobs = opts.maxJobs ?? 4
  const maxSlicesPerJob = opts.maxSlicesPerJob ?? 8
  const timeBudgetMs = opts.timeBudgetMs ?? 90_000
  const pending = (await readPendingCheckpoints()).slice(0, maxJobs)
  const results: Array<{
    xtrike_job_id: string
    owner: string
    repo: string
    slices_run: number
    complete: boolean
    cursor_after: number | null
    error?: string
  }> = []
  let jobsCompleted = 0
  let totalSlices = 0

  for (const item of pending) {
    if (Date.now() - t0 >= timeBudgetMs) break
    let jobSlices = 0
    let complete = false
    let cursorAfter: number | null = item.cursor
    let lastErr: string | undefined
    for (let s = 0; s < maxSlicesPerJob; s++) {
      if (Date.now() - t0 >= timeBudgetMs) break
      const out = await resumeXtrikeRepoJob(item.xtrike_job_id, { eligibleBudget: opts.eligibleBudget }).catch((e: any) => ({
        ok: false as const,
        error: String(e?.message || e)
      }))
      if (!out.ok) {
        lastErr = out.error
        if (out.error === 'JOB_NOT_FOUND' || out.error === 'JOB_NOT_RESUMABLE' || out.error === 'CHECKPOINT_MISSING') {
          await removePendingCheckpoint(item.xtrike_job_id)
        }
        break
      }
      jobSlices++
      totalSlices++
      cursorAfter = out.slice?.cursor_after ?? null
      complete = Boolean(out.slice?.complete)
      if (complete) {
        jobsCompleted++
        break
      }
    }
    results.push({
      xtrike_job_id: item.xtrike_job_id,
      owner: item.owner,
      repo: item.repo,
      slices_run: jobSlices,
      complete,
      cursor_after: cursorAfter,
      ...(lastErr ? { error: lastErr } : {})
    })
  }

  const remaining = (await readPendingCheckpoints()).length
  return {
    ok: true,
    jobs_attempted: results.length,
    jobs_completed: jobsCompleted,
    slices_run: totalSlices,
    remaining_pending: remaining,
    elapsed_ms: Date.now() - t0,
    results
  }
}
