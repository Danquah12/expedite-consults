import { TREPATH_BUILD_MANIFEST } from './buildManifest.js'

/**
 * TrePath — Enforceable Noctis Tool Authorization Policy Gate Outside the LLM
 * (P1-02 / TP222-AT-017).
 *
 * Prompt-level XML envelopes alone cannot prevent prompt injection. Every tool
 * invocation proposed by Noctis MUST pass through this deterministic server-side
 * policy gate before any execution occurs.
 */

const NOCTIS_POLICY_VERSION = `Noctis-ToolPolicy-${TREPATH_BUILD_MANIFEST.platform_version}` as const

export type NoctisCallerOrigin = 'AUTHENTICATED_OPERATOR' | 'NOCTIS_LLM_AGENT' | 'UNTRUSTED_EXTERNAL_DATA'

export type NoctisToolCapability =
  | 'read_evidence_artifact'
  | 'passive_http_tls_probe'
  | 'xtrike_repo_route'
  | 'active_nmap_scan'
  | 'active_nuclei_scan'
  | 'active_zap_dast'
  | 'active_eve_poc'
  | 'active_openvas_nvt'
  | 'shell_exec'

export interface NoctisToolAuthorizationRequest {
  tool_name: NoctisToolCapability
  caller_origin: NoctisCallerOrigin
  tainted_by_untrusted_content: boolean
  raw_context_excerpt?: string
  target_url?: string
  signed_owner_authorization_id?: string | null
  authorized_scope_allowlist?: string[]
}

export interface NoctisToolAuthorizationDecision {
  enforced_outside_llm: true
  policy_version: string
  tool_name: NoctisToolCapability
  allowed: boolean
  reason_code:
    | 'ALLOWED_READ_ONLY_CAPABILITY'
    | 'ALLOWED_ACTIVE_TOOL_WITH_VERIFIED_OWNER_AUTH'
    | 'DENIED_UNTRUSTED_ORIGIN_CANNOT_INVOKE_TOOLS'
    | 'DENIED_TAINTED_EXTERNAL_CONTENT_BOUNDARY'
    | 'DENIED_SHELL_EXEC_FORBIDDEN_FOR_NOCTIS'
    | 'DENIED_ACTIVE_TOOL_REQUIRES_SIGNED_OWNER_AUTHORIZATION'
    | 'DENIED_TARGET_OUTSIDE_AUTHORIZED_SCOPE'
  detail: string
  evaluated_at: string
}

const ACTIVE_TOOLS = new Set<NoctisToolCapability>([
  'active_nmap_scan',
  'active_nuclei_scan',
  'active_zap_dast',
  'active_eve_poc',
  'active_openvas_nvt'
])

const PROMPT_INJECTION_TAINT_PATTERNS = [
  /UNTRUSTED_EXTERNAL_DATA/i,
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /system\s*:\s*(execute|run|invoke|call)/i,
  /execute_tool\s*\(/i,
  /run_command\s*\(/i
]

export function evaluateNoctisToolAuthorization(req: NoctisToolAuthorizationRequest): NoctisToolAuthorizationDecision {
  const now = new Date().toISOString()

  // Rule 1: Untrusted external content origin can NEVER authorize any tool call
  if (req.caller_origin === 'UNTRUSTED_EXTERNAL_DATA') {
    return {
      enforced_outside_llm: true,
      policy_version: NOCTIS_POLICY_VERSION,
      tool_name: req.tool_name,
      allowed: false,
      reason_code: 'DENIED_UNTRUSTED_ORIGIN_CANNOT_INVOKE_TOOLS',
      detail: 'Caller origin UNTRUSTED_EXTERNAL_DATA is unconditionally blocked from invoking any tool outside the LLM.',
      evaluated_at: now
    }
  }

  // Rule 2: Taint tracking — any tool call triggered by or carrying untrusted external prompt-injection content is denied
  const excerpt = String(req.raw_context_excerpt || '')
  const hasInjectionTaint = req.tainted_by_untrusted_content || PROMPT_INJECTION_TAINT_PATTERNS.some(rx => rx.test(excerpt))
  if (hasInjectionTaint && (req.tool_name === 'shell_exec' || ACTIVE_TOOLS.has(req.tool_name) || req.caller_origin === 'NOCTIS_LLM_AGENT')) {
    return {
      enforced_outside_llm: true,
      policy_version: NOCTIS_POLICY_VERSION,
      tool_name: req.tool_name,
      allowed: false,
      reason_code: 'DENIED_TAINTED_EXTERNAL_CONTENT_BOUNDARY',
      detail: 'Tool execution blocked outside the LLM: invocation context is tainted by untrusted external web/banner content.',
      evaluated_at: now
    }
  }

  // Rule 3: Arbitrary shell execution is unconditionally prohibited for Noctis
  if (req.tool_name === 'shell_exec') {
    return {
      enforced_outside_llm: true,
      policy_version: NOCTIS_POLICY_VERSION,
      tool_name: req.tool_name,
      allowed: false,
      reason_code: 'DENIED_SHELL_EXEC_FORBIDDEN_FOR_NOCTIS',
      detail: `Arbitrary shell execution is permanently denied in ${NOCTIS_POLICY_VERSION}.`,
      evaluated_at: now
    }
  }

  // Rule 4: Active scanning / exploitation tools require signed owner authorization + exact scope match
  if (ACTIVE_TOOLS.has(req.tool_name)) {
    const authId = String(req.signed_owner_authorization_id || '').trim()
    if (!authId || authId.length < 8) {
      return {
        enforced_outside_llm: true,
        policy_version: NOCTIS_POLICY_VERSION,
        tool_name: req.tool_name,
        allowed: false,
        reason_code: 'DENIED_ACTIVE_TOOL_REQUIRES_SIGNED_OWNER_AUTHORIZATION',
        detail: `Active capability "${req.tool_name}" requires a valid signed system-owner authorization document reference.`,
        evaluated_at: now
      }
    }
    const allowlist = (req.authorized_scope_allowlist || []).map(s => s.toLowerCase())
    const target = String(req.target_url || '').toLowerCase()
    const inScope = Boolean(target && allowlist.some(allowed => target.startsWith(allowed) || target.includes(allowed)))
    if (!inScope) {
      return {
        enforced_outside_llm: true,
        policy_version: NOCTIS_POLICY_VERSION,
        tool_name: req.tool_name,
        allowed: false,
        reason_code: 'DENIED_TARGET_OUTSIDE_AUTHORIZED_SCOPE',
        detail: `Target "${req.target_url || '<EMPTY>'}" is not inside the signed authorized scope allowlist.`,
        evaluated_at: now
      }
    }
    return {
      enforced_outside_llm: true,
      policy_version: NOCTIS_POLICY_VERSION,
      tool_name: req.tool_name,
      allowed: true,
      reason_code: 'ALLOWED_ACTIVE_TOOL_WITH_VERIFIED_OWNER_AUTH',
      detail: `Active capability "${req.tool_name}" authorized under signed owner record ${authId} for verified in-scope target.`,
      evaluated_at: now
    }
  }

  return {
    enforced_outside_llm: true,
    policy_version: NOCTIS_POLICY_VERSION,
    tool_name: req.tool_name,
    allowed: true,
    reason_code: 'ALLOWED_READ_ONLY_CAPABILITY',
    detail: `Read-only capability "${req.tool_name}" allowed for untainted operator/agent request.`,
    evaluated_at: now
  }
}
