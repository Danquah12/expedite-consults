import crypto from 'node:crypto'
import { classifySubmittedTarget } from './targetClassifier.js'
import { TREPATH_BUILD_MANIFEST } from './buildManifest.js'
import { writePrivateJson } from './blobStore.js'
import { validateFindingCweSemantics } from './cweTaxonomyValidator.js'

export interface SastScaFinding {
  rule_id: string
  category: 'SAST' | 'SCA' | 'IAC' | 'SECRET_SCAN'
  severity: 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO'
  cwe_id: string
  file_path: string
  evidence_line: string
  evidence_sha256: string
}

function sha256(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex')
}

export function analyzeFileContent(filePath: string, content: string): SastScaFinding[] {
  const out: SastScaFinding[] = []
  const lines = content.split(/\r?\n/)
  const add = (
    rule_id: string,
    category: SastScaFinding['category'],
    severity: SastScaFinding['severity'],
    cwe_id: string,
    line: string
  ) => {
    const trimmed = line.trim().slice(0, 140)
    out.push({
      rule_id,
      category,
      severity,
      cwe_id,
      file_path: filePath,
      evidence_line: trimmed,
      evidence_sha256: sha256(`${filePath}:${trimmed}`)
    })
  }

  const isMarkdown = filePath.toLowerCase().endsWith('.md')
  if (!isMarkdown) {
    for (const line of lines) {
      if (/(eval\s*\(|child_process\.exec\(|exec\s*\(|shell_exec\s*\(|system\s*\()/i.test(line) && !/^\s*(\/\/|#|\/\*)/.test(line)) {
        add('XTRIKE-SAST-001', 'SAST', 'HIGH', 'CWE-94', line)
      }
      if (/(dangerouslySetInnerHTML|innerHTML\s*=|document\.write\()/i.test(line)) {
        add('XTRIKE-SAST-002', 'SAST', 'MEDIUM', 'CWE-79', line)
      }
      if (/(SELECT\s+.*\s+FROM\s+.*(\+\s*|\$\{|\.format\(|%s))|(\$_GET|\$_POST).*mysql_query|mysqli_query/i.test(line)) {
        add('XTRIKE-SAST-003', 'SAST', 'HIGH', 'CWE-89', line)
      }
      if (/(password|secret|api_key|db_password)\s*[:=]\s*['"][^'"]{4,}['"]/i.test(line) && !/example|changeme|placeholder|<|null/i.test(line)) {
        add('XTRIKE-SEC-001', 'SECRET_SCAN', 'HIGH', 'CWE-798', line)
      }
      if (/^\s*USER\s+root\b/i.test(line) || /FROM\s+[^\s]+:latest\b/i.test(line)) {
        add('XTRIKE-IAC-001', 'IAC', 'LOW', 'CWE-250', line)
      }
      if (out.length >= 12) break
    }
  }

  if (filePath.endsWith('package.json')) {
    try {
      const pkg = JSON.parse(content)
      const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) }
      for (const [dep, ver] of Object.entries(deps)) {
        const vStr = String(ver || '')
        if (vStr === '*' || vStr === 'latest') {
          add('XTRIKE-SCA-001', 'SCA', 'MEDIUM', 'CWE-1104', `"${dep}": "${vStr}" (unpinned wildcard/latest dependency)`)
        }
      }
    } catch {
      /* ignore */
    }
  } else if (/(requirements.*\.txt|composer\.json|pom\.xml)$/i.test(filePath)) {
    const unpinned = lines.filter(l => l.trim() && !l.trim().startsWith('#') && !/[=<>~]{1,2}\s*\d/.test(l)).slice(0, 3)
    for (const u of unpinned) {
      if (/^[A-Za-z0-9_.-]+$/.test(u.trim())) {
        add('XTRIKE-SCA-002', 'SCA', 'LOW', 'CWE-1104', `${u.trim()} (unpinned Python package version)`)
      }
    }
  }

  return out
}

async function fetchTextSafe(url: string, headers: Record<string, string>, timeoutMs = 4500): Promise<{ status: number; text: string }> {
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

export async function executeXtrikeRepoRouting(
  rawUrls: string[],
  options: { executeSastSca?: boolean; persistJobs?: boolean; maxTargets?: number; maxAnalyzed?: number } = {}
) {
  const executeSastSca = options.executeSastSca !== false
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

  const processRepoTarget = async (rawUrl: string): Promise<any> => {
    const cls = classifySubmittedTarget(rawUrl)
    if (cls.target_type !== 'SOURCE_REPOSITORY_PAGE') {
      return {
        original_url: rawUrl,
        target_type: cls.target_type,
        routed_to_xtrike: false,
        lifecycle_status: 'NOT_A_REPOSITORY',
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
        note: 'Only GitHub repository URLs are currently supported for automated XTRIKE acquisition.'
      }
    }

    const owner = m[1]
    const repo = m[2].replace(/\.git$/i, '')
    const repoResp = await fetchTextSafe(`https://api.github.com/repos/${owner}/${repo}`, ghHeaders, 4500)

    let httpStatus = repoResp.status
    let repoJson: any = null
    if (httpStatus === 200) {
      try {
        repoJson = JSON.parse(repoResp.text)
      } catch {
        repoJson = null
      }
    } else if (httpStatus === 403 || httpStatus === 429 || httpStatus === 0) {
      const webCheck = await fetchTextSafe(`https://github.com/${owner}/${repo}`, { 'User-Agent': ghHeaders['User-Agent'] }, 4000)
      httpStatus = webCheck.status
      if (webCheck.status === 200) {
        const branchMatch = webCheck.text.match(/"defaultBranch":"([^"]+)"/)
        const commitMatch = webCheck.text.match(/\/commit\/([0-9a-f]{40})/)
        repoJson = {
          full_name: `${owner}/${repo}`,
          default_branch: branchMatch ? branchMatch[1] : 'main',
          language: 'Unknown',
          _fallback_commit_sha: commitMatch ? commitMatch[1] : null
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
        lifecycle_stages: [
          { stage: 'REPOSITORY_CLASSIFICATION', status: 'COMPLETED', at: new Date().toISOString() },
          { stage: 'REPOSITORY_AVAILABILITY_VALIDATION', status: 'FAILED', http_status: httpStatus, reason: 'Repository unavailable (HTTP 404/unreachable); XTRIKE job NOT created.' }
        ],
        repository_metadata: {
          inspected: true,
          http_status: httpStatus,
          repo_availability: httpStatus === 404 ? 'REPOSITORY_NOT_FOUND_404' : `HTTP_${httpStatus}`
        },
        boundary_statement: 'Unavailable repository (HTTP 404) rejected prior to XTRIKE SAST/SCA acquisition.'
      }
    }

    const xtrikeJobId = `XTRIKE-JOB-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
    const defaultBranch = String(repoJson?.default_branch || 'main')
    let commitSha: string | null = repoJson?._fallback_commit_sha || null
    let treeFiles: string[] = []
    let filesAnalyzed: string[] = []
    let sastScaFindings: SastScaFinding[] = []
    let lifecycleStatus: 'ROUTED_PENDING_SAST_SCA' | 'SAST_SCA_COMPLETED' = 'ROUTED_PENDING_SAST_SCA'

    const shouldAnalyze = executeSastSca && activeAnalyzeCount < maxAnalyzed
    if (shouldAnalyze) {
      activeAnalyzeCount++
      if (!commitSha) {
        const commitResp = await fetchTextSafe(`https://api.github.com/repos/${owner}/${repo}/commits/${encodeURIComponent(defaultBranch)}`, ghHeaders, 2500)
        if (commitResp.status === 200) {
          try {
            const cj = JSON.parse(commitResp.text)
            commitSha = cj?.sha || null
          } catch {
            commitSha = null
          }
        }
      }

      if (commitSha) {
        const treeResp = await fetchTextSafe(`https://api.github.com/repos/${owner}/${repo}/git/trees/${commitSha}?recursive=1`, ghHeaders, 3000)
        if (treeResp.status === 200) {
          try {
            const tj = JSON.parse(treeResp.text)
            treeFiles = Array.isArray(tj?.tree)
              ? tj.tree.filter((n: any) => n.type === 'blob').map((n: any) => String(n.path))
              : []
          } catch {
            treeFiles = []
          }
        }
      }

      const candidatePaths =
        treeFiles.length > 0
          ? treeFiles
              .filter(p => /(^|\/)(package\.json|requirements.*\.txt|composer\.json|Dockerfile|docker-compose\.ya?ml|pom\.xml|index\.(php|js|ts)|app\.(py|js)|README\.md)$/i.test(p))
              .slice(0, 5)
          : ['README.md', 'package.json', 'requirements.txt', 'composer.json', 'Dockerfile', 'index.php']

      const refForRaw = commitSha || 'HEAD'
      const fetched = await Promise.all(
        candidatePaths.map(async fp => {
          const r = await fetchTextSafe(`https://raw.githubusercontent.com/${owner}/${repo}/${refForRaw}/${fp}`, { 'User-Agent': ghHeaders['User-Agent'] }, 2500)
          return { fp, status: r.status, text: r.text }
        })
      )
      for (const f of fetched) {
        if (f.status === 200 && f.text) {
          filesAnalyzed.push(f.fp)
          sastScaFindings.push(...analyzeFileContent(f.fp, f.text))
        }
      }
      lifecycleStatus = filesAnalyzed.length > 0 ? 'SAST_SCA_COMPLETED' : 'ROUTED_PENDING_SAST_SCA'
    }

    const normalizedFindings = sastScaFindings.map(sf => {
      const cweCheck = validateFindingCweSemantics({
        finding_key: sf.rule_id,
        title: `${sf.category} ${sf.rule_id}`,
        cwe_id: sf.cwe_id
      })
      return {
        ...sf,
        cwe_semantic_validation: cweCheck
      }
    })

    const nowIso = new Date().toISOString()
    const workflowStages = [
      { stage: 'REPO_RETRIEVAL', status: filesAnalyzed.length > 0 ? 'COMPLETED' : lifecycleStatus === 'ROUTED_PENDING_SAST_SCA' && !executeSastSca ? 'PENDING_EXECUTION' : 'PARTIAL', commit_sha: commitSha },
      { stage: 'SAST_SCA_EXECUTION', status: lifecycleStatus === 'SAST_SCA_COMPLETED' ? 'COMPLETED' : 'NOT_EXECUTED', files_analyzed_count: filesAnalyzed.length },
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
        files_inventoried_count: treeFiles.length > 0 ? treeFiles.length : filesAnalyzed.length,
        files_analyzed_count: filesAnalyzed.length,
        files_analyzed: filesAnalyzed
      },
      sast_sca_results: {
        findings_count: normalizedFindings.length,
        findings: normalizedFindings,
        coverage_evidence:
          filesAnalyzed.length > 0
            ? `Acquired ${filesAnalyzed.length} source/manifest file(s) at commit ${(commitSha || defaultBranch).slice(0, 12)} and executed deterministic SAST/SCA/IAC/Secret rules.`
            : 'Repository availability verified ONLY — repository routing alone is NOT classified as completed SAST/SCA.'
      },
      workflow_stages: workflowStages,
      lifecycle_stages: [
        { stage: 'REPOSITORY_CLASSIFICATION', status: 'COMPLETED', at: nowIso },
        { stage: 'REPOSITORY_AVAILABILITY_VALIDATION', status: 'COMPLETED', http_status: 200 },
        { stage: 'XTRIKE_JOB_ACCEPTED', status: 'COMPLETED', xtrike_job_id: xtrikeJobId },
        { stage: 'REPOSITORY_ACQUIRED', status: filesAnalyzed.length > 0 ? 'COMPLETED' : 'QUEUED', commit_sha: commitSha },
        { stage: 'SAST_SCA_COMPLETED', status: lifecycleStatus === 'SAST_SCA_COMPLETED' ? 'COMPLETED' : 'NOT_EXECUTED', findings_count: normalizedFindings.length }
      ],
      boundary_statement:
        'Repository routing alone is NEVER classified as completed source-code assessment. Full 6-stage SAST->Deploy->DAST->Report workflow requires authorized isolated Firecracker execution.'
    }

    if (persistJobs) {
      await writePrivateJson(`trepath-xtrike/jobs/${xtrikeJobId}.json`, record).catch(() => null)
    }
    return record
  }

  const records: any[] = []
  const CONCURRENCY = 6
  for (let i = 0; i < cappedUrls.length; i += CONCURRENCY) {
    const chunk = cappedUrls.slice(i, i + CONCURRENCY)
    const chunkResults = await Promise.all(chunk.map(u => processRepoTarget(u)))
    records.push(...chunkResults)
  }

  const routedCount = records.filter(r => r.routed_to_xtrike).length
  const completedCount = records.filter(r => r.lifecycle_status === 'SAST_SCA_COMPLETED').length
  const pendingCount = records.filter(r => r.lifecycle_status === 'ROUTED_PENDING_SAST_SCA').length
  const unavailableCount = records.filter(r => r.lifecycle_status === 'REPO_UNAVAILABLE_404').length
  const totalSastFindings = records.reduce((acc, r) => acc + Number(r.sast_sca_results?.findings_count || 0), 0)
  const totalFilesAnalyzed = records.reduce((acc, r) => acc + Number(r.acquisition_and_inventory?.files_analyzed_count || 0), 0)

  const workflow_lifecycle =
    routedCount > 0 || unavailableCount > 0
      ? {
          executed_at: new Date().toISOString(),
          routed_count: routedCount,
          completed_sast_sca_count: completedCount,
          pending_count: pendingCount,
          unavailable_404_count: unavailableCount,
          total_files_analyzed: totalFilesAnalyzed,
          total_sast_sca_findings: totalSastFindings,
          stages: [
            {
              stage: '1. REPO_CLASSIFICATION_AND_AVAILABILITY',
              status: routedCount > 0 ? 'COMPLETED' : 'FAILED',
              artifact_id: records.find(r => r.xtrike_job_id)?.xtrike_job_id || 'NONE',
              detail: `${routedCount} live GitHub repository URL(s) verified (HTTP 200); ${unavailableCount} HTTP 404 rejected.`
            },
            {
              stage: '2. SOURCE_ACQUISITION_AT_COMMIT',
              status: totalFilesAnalyzed > 0 ? 'COMPLETED' : 'PENDING',
              artifact_id: `${completedCount}_REPOS`,
              detail: `Acquired ${totalFilesAnalyzed} source & dependency manifest file(s) across ${completedCount} repository snapshot(s).`
            },
            {
              stage: '3. XTRIKE_SAST_SCA_IAC_EXECUTION',
              status: completedCount > 0 ? 'COMPLETED' : 'NOT_EXECUTED',
              artifact_id: `XTRIKE-BATCH-${completedCount}`,
              detail: `Executed deterministic SAST/SCA/Secret/IaC analysis on ${completedCount}/${routedCount} repository(ies); identified ${totalSastFindings} static/dependency finding(s).`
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
              detail: `SAST/SCA repository evidence attached directly to assessment bundle & PDF Section 2.7 (${completedCount} analyzed, ${totalSastFindings} finding(s)).`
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
      unavailable_404_count: unavailableCount,
      findings_count: totalSastFindings,
      files_analyzed_count: totalFilesAnalyzed
    },
    workflow_lifecycle
  }
}
