import crypto from 'node:crypto'
import { classifySubmittedTarget } from '../../src/targetClassifier.js'

/**
 * TrePath 2.22.0 — XTRIKE Source-Code Repository Workflow Router (P0-07, P1-03 / TP222-AT-005).
 * Separates GitHub/GitLab repository URLs from deployed running web applications and
 * dispatches them to the XTRIKE SAST/SCA workflow with live GitHub repository verification.
 */
export async function POST(request: Request) {
  let body: any = {}
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const rawUrls: string[] = Array.isArray(body?.targets)
    ? body.targets.map((s: unknown) => String(s || '').trim()).filter(Boolean)
    : body?.url
    ? [String(body.url).trim()]
    : []

  if (rawUrls.length === 0) {
    return Response.json({ error: 'Provide targets[] or url.' }, { status: 400 })
  }

  const records = []
  for (const rawUrl of rawUrls.slice(0, 40)) {
    const cls = classifySubmittedTarget(rawUrl)
    if (cls.target_type !== 'SOURCE_REPOSITORY_PAGE') {
      records.push({
        original_url: rawUrl,
        target_type: cls.target_type,
        routed_to_xtrike: false,
        recommended_workflow: cls.recommended_workflow,
        note: 'Not a source code repository page; retained for TrePath web/network pipeline.'
      })
      continue
    }

    const m = rawUrl.match(/^https?:\/\/(?:www\.)?github\.com\/([^/\s]+)\/([^/\s?#]+)/i)
    let repoMeta: Record<string, any> = { inspected: false }
    if (m) {
      const owner = m[1]
      const repo = m[2].replace(/\.git$/i, '')
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 4500)
      try {
        const resp = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
          headers: { 'User-Agent': 'TrePath-XTRIKE-Router/2.22.0', Accept: 'application/vnd.github+json' },
          signal: ctrl.signal
        })
        clearTimeout(timer)
        if (resp.ok) {
          const json: any = await resp.json()
          repoMeta = {
            inspected: true,
            http_status: resp.status,
            repo_availability: 'REPOSITORY_AVAILABLE',
            full_name: json.full_name,
            primary_language: json.language || 'Unknown',
            default_branch: json.default_branch || 'main',
            archived: Boolean(json.archived),
            stars: json.stargazers_count ?? 0,
            updated_at: json.updated_at || null
          }
        } else {
          repoMeta = {
            inspected: true,
            http_status: resp.status,
            repo_availability: resp.status === 404 ? 'REPOSITORY_NOT_FOUND_404' : `GITHUB_API_HTTP_${resp.status}`
          }
        }
      } catch (err: unknown) {
        clearTimeout(timer)
        repoMeta = {
          inspected: false,
          repo_availability: 'GITHUB_API_UNREACHABLE',
          error: err instanceof Error ? err.message : 'fetch failed'
        }
      }
    }

    records.push({
      dispatch_id: `XTRIKE-REPO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      original_url: rawUrl,
      target_type: 'SOURCE_REPOSITORY_PAGE',
      routed_to_xtrike: true,
      recommended_workflow: 'XTRIKE_SOURCE_CODE_SAST_SCA',
      xtrike_repo_ref: cls.xtrike_repo_ref,
      xtrike_pipeline_stages: ['GIT_CLONE_READONLY', 'SAST_SEMGREP_CODEQL', 'SCA_LOCKFILE_SBOM', 'SECRET_SCANNING'],
      repository_metadata: repoMeta,
      boundary_statement:
        'Repository URL routed to XTRIKE source-code assessment. Scanning github.com HTTP headers does NOT assess the vulnerable application inside this repository.'
    })
  }

  return Response.json(
    {
      schema: 'TrePath-XTRIKE-RepoRouter-v2.22.0',
      total_submitted: rawUrls.length,
      routed_to_xtrike_count: records.filter(r => r.routed_to_xtrike).length,
      records
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  )
}
