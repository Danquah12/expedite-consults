import { evaluateNoctisToolAuthorization } from '../../src/noctisPolicyGate.js'

/**
 * TrePath 2.22.0 — Enforceable Noctis Tool Authorization Gate API (P1-02 / TP222-AT-017).
 * Deterministic policy enforcement executed strictly outside the LLM.
 */
export async function POST(request: Request) {
  let body: any = {}
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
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
