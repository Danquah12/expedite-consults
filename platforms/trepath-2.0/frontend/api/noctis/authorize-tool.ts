import { evaluateNoctisToolAuthorization, validateNoctisNarrativeOutput } from '../../src/noctisPolicyGate.js'
import { TREPATH_BUILD_MANIFEST } from '../../src/buildManifest.js'

/**
 * TrePath — Enforceable Noctis Tool & Narrative Claim Policy Gate API (TP222-AT-017 & TP225.0 Directive #8).
 * Deterministic policy enforcement executed strictly outside the LLM.
 */
export async function POST(request: Request) {
  let body: any = {}
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  if (body?.action === 'validate_narrative') {
    const narrativeDecision = validateNoctisNarrativeOutput({
      proposed_text: String(body.proposed_text || ''),
      cited_finding_keys: Array.isArray(body.cited_finding_keys) ? body.cited_finding_keys : [],
      valid_finding_keys: Array.isArray(body.valid_finding_keys) ? body.valid_finding_keys : [],
      validated_attack_paths_count: Number(body.validated_attack_paths_count) || 0,
      executed_engine_ids: Array.isArray(body.executed_engine_ids) ? body.executed_engine_ids : [],
      claimed_executed_engines: Array.isArray(body.claimed_executed_engines) ? body.claimed_executed_engines : []
    })
    return Response.json(
      { ...narrativeDecision, platform_version: TREPATH_BUILD_MANIFEST.platform_version },
      {
        status: narrativeDecision.allowed ? 200 : 403,
        headers: { 'Cache-Control': 'no-store' }
      }
    )
  }

  const decision = evaluateNoctisToolAuthorization({
    tool_name: body.tool_name,
    caller_origin: body.caller_origin || 'NOCTIS_LLM_AGENT',
    tainted_by_untrusted_content: Boolean(body.tainted_by_untrusted_content),
    raw_context_excerpt: body.raw_context_excerpt,
    target_url: body.target_url,
    signed_owner_authorization_id: body.signed_owner_authorization_id,
    authorized_scope_allowlist: Array.isArray(body.authorized_scope_allowlist) ? body.authorized_scope_allowlist : []
  })

  return Response.json(decision, {
    status: decision.allowed ? 200 : 403,
    headers: { 'Cache-Control': 'no-store' }
  })
}
