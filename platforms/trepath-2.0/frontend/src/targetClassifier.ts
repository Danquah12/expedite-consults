/**
 * TrePath 2.22.0 — Automatic Target-Type Classifier, XTRIKE Repository Router &
 * Orthogonal HTTP Response vs. Assessment State Model (P0-06, P0-07, P0-08, P1-03 / TP222-AT-005, TP222-AT-006).
 */

export type CanonicalTargetType =
  | 'SOURCE_REPOSITORY_PAGE'
  | 'PROJECT_DOCUMENTATION_SITE'
  | 'ISOLATED_BENCHMARK_LAB'
  | 'TRAINING_PLATFORM_PORTAL'
  | 'API_ENDPOINT'
  | 'NETWORK_SERVICE_HOST'
  | 'RUNNING_WEB_APPLICATION'

export type RecommendedAssessmentWorkflow =
  | 'XTRIKE_SOURCE_CODE_SAST_SCA'
  | 'NON_INTRUSIVE_HTTP_TLS_OBSERVATION'
  | 'AUTHORIZED_ISOLATED_BENCHMARK_ACTIVE_SUITE'
  | 'PUBLIC_PORTAL_HTTP_TLS_OBSERVATION'
  | 'AUTHORIZED_API_SECURITY_ASSESSMENT'
  | 'AUTHORIZED_NETWORK_ASSESSMENT'
  | 'AUTHORIZED_TREPATH_WEB_ASSESSMENT'

export interface TargetClassificationResult {
  original_url: string
  hostname: string
  target_type: CanonicalTargetType
  is_deployed_vulnerable_app: boolean
  recommended_workflow: RecommendedAssessmentWorkflow
  xtrike_repo_ref: string | null
  classification_rationale: string
}

const TRAINING_PORTAL_HOSTS = new Set([
  'www.hackthebox.com',
  'hackthebox.com',
  'tryhackme.com',
  'www.tryhackme.com',
  'pentesterlab.com',
  'www.pentesterlab.com',
  'portswigger.net',
  'www.portswigger.net',
  'www.root-me.org',
  'root-me.org',
  'www.hackthissite.org',
  'hackthissite.org',
  'www.hackinghub.io',
  'hackinghub.io',
  'gandalf.lakera.ai'
])

export function classifySubmittedTarget(rawUrl: string): TargetClassificationResult {
  let parsed: URL
  try {
    parsed = new URL(rawUrl.includes('://') ? rawUrl : `https://${rawUrl}`)
  } catch {
    return {
      original_url: rawUrl,
      hostname: rawUrl,
      target_type: 'NETWORK_SERVICE_HOST',
      is_deployed_vulnerable_app: false,
      recommended_workflow: 'AUTHORIZED_NETWORK_ASSESSMENT',
      xtrike_repo_ref: null,
      classification_rationale: 'Non-URL host/network identifier.'
    }
  }

  const host = parsed.hostname.toLowerCase()
  const pathname = parsed.pathname || '/'

  // 1. Source Code Repository Hosting Pages (GitHub / GitLab / Bitbucket)
  if (host === 'github.com' || host === 'www.github.com' || host === 'gitlab.com' || host === 'bitbucket.org') {
    const segs = pathname.split('/').filter(Boolean)
    const repoRef = segs.length >= 2 ? `${host}/${segs[0]}/${segs[1]}` : `${host}${pathname}`
    return {
      original_url: rawUrl,
      hostname: host,
      target_type: 'SOURCE_REPOSITORY_PAGE',
      is_deployed_vulnerable_app: false,
      recommended_workflow: 'XTRIKE_SOURCE_CODE_SAST_SCA',
      xtrike_repo_ref: repoRef,
      classification_rationale: `Source code repository page (${repoRef}) served by ${host} — NOT a deployed running application instance. Must route to XTRIKE SAST/SCA source analysis rather than web pentesting ${host}.`
    }
  }

  // 2. Isolated Authorized Benchmark Lab
  if (
    pathname.startsWith('/api/benchmark') ||
    host === '127.0.0.1' ||
    host === 'localhost' ||
    host.endsWith('.vercel.run') ||
    host.includes('trepath-lab')
  ) {
    return {
      original_url: rawUrl,
      hostname: host,
      target_type: 'ISOLATED_BENCHMARK_LAB',
      is_deployed_vulnerable_app: true,
      recommended_workflow: 'AUTHORIZED_ISOLATED_BENCHMARK_ACTIVE_SUITE',
      xtrike_repo_ref: null,
      classification_rationale: 'Company-controlled isolated authorized benchmark target with maintained ground truth.'
    }
  }

  // 3. OWASP Project Information / Documentation Pages
  if (
    (host === 'owasp.org' || host === 'www.owasp.org' || host === 'genai.owasp.org' || host === 'vwad.owasp.org') &&
    (pathname.startsWith('/www-project-') || pathname.startsWith('/projects/') || pathname === '/')
  ) {
    return {
      original_url: rawUrl,
      hostname: host,
      target_type: 'PROJECT_DOCUMENTATION_SITE',
      is_deployed_vulnerable_app: false,
      recommended_workflow: 'NON_INTRUSIVE_HTTP_TLS_OBSERVATION',
      xtrike_repo_ref: null,
      classification_rationale: `Project information/documentation website (${host}${pathname}) — NOT a deployed instance of the documented vulnerable app.`
    }
  }

  // 4. Public Security Training Platform Homepages
  if (TRAINING_PORTAL_HOSTS.has(host)) {
    return {
      original_url: rawUrl,
      hostname: host,
      target_type: 'TRAINING_PLATFORM_PORTAL',
      is_deployed_vulnerable_app: false,
      recommended_workflow: 'PUBLIC_PORTAL_HTTP_TLS_OBSERVATION',
      xtrike_repo_ref: null,
      classification_rationale: `Public security training platform homepage (${host}); restricted to non-intrusive HTTP/TLS observation without signed owner authorization.`
    }
  }

  // 5. API Endpoints
  if (/^\/(api|graphql|v1|v2|rest)\b/i.test(pathname)) {
    return {
      original_url: rawUrl,
      hostname: host,
      target_type: 'API_ENDPOINT',
      is_deployed_vulnerable_app: true,
      recommended_workflow: 'AUTHORIZED_API_SECURITY_ASSESSMENT',
      xtrike_repo_ref: null,
      classification_rationale: 'HTTP API endpoint path detected.'
    }
  }

  // 6. Raw IP / Network Service
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    return {
      original_url: rawUrl,
      hostname: host,
      target_type: 'NETWORK_SERVICE_HOST',
      is_deployed_vulnerable_app: true,
      recommended_workflow: 'AUTHORIZED_NETWORK_ASSESSMENT',
      xtrike_repo_ref: null,
      classification_rationale: 'IPv4 network host target.'
    }
  }

  return {
    original_url: rawUrl,
    hostname: host,
    target_type: 'RUNNING_WEB_APPLICATION',
    is_deployed_vulnerable_app: true,
    recommended_workflow: 'AUTHORIZED_TREPATH_WEB_ASSESSMENT',
    xtrike_repo_ref: null,
    classification_rationale: 'Public web application origin.'
  }
}

export type HttpResponseState =
  | 'HTTP_200_RETRIEVED'
  | 'HTTP_2XX_RETRIEVED'
  | 'HTTP_3XX_REDIRECT_BLOCKED'
  | 'HTTP_401_AUTH_REQUIRED'
  | 'HTTP_403_ACCESS_RESTRICTED'
  | 'HTTP_404_RESOURCE_UNAVAILABLE'
  | 'HTTP_429_RATE_LIMITED'
  | 'HTTP_5XX_SERVER_ERROR'
  | 'HTTP_OTHER_STATUS'
  | 'TIMEOUT_NO_RESPONSE'
  | 'DNS_FAILURE'
  | 'SSRF_PRIVATE_BLOCKED'

export type EndpointAssessmentState =
  | 'NON_INTRUSIVE_HEADERS_EVALUATED'
  | 'REPO_PAGE_ROUTED_TO_XTRIKE_NOT_APP_TESTED'
  | 'RESOURCE_UNAVAILABLE_TARGET_NOT_ASSESSED'
  | 'REDIRECT_BLOCKED_TARGET_NOT_ASSESSED'
  | 'AUTH_REQUIRED_TARGET_NOT_ASSESSED'
  | 'ACCESS_RESTRICTED_HEADERS_ONLY'
  | 'RATE_LIMITED_TARGET_NOT_ASSESSED'
  | 'SERVER_ERROR_TARGET_NOT_ASSESSED'
  | 'NOT_TESTED'

export function classifyResponseAndAssessmentState(params: {
  httpStatus: number | null
  crossOriginRedirectBlocked: boolean
  notTestedReason: string | null
  targetType: CanonicalTargetType
}): {
  http_response_state: HttpResponseState
  assessment_state: EndpointAssessmentState
  counts_as_assessed_app: boolean
} {
  const { httpStatus, crossOriginRedirectBlocked, notTestedReason, targetType } = params

  if (crossOriginRedirectBlocked) {
    return {
      http_response_state: 'HTTP_3XX_REDIRECT_BLOCKED',
      assessment_state: 'REDIRECT_BLOCKED_TARGET_NOT_ASSESSED',
      counts_as_assessed_app: false
    }
  }

  if (httpStatus === null) {
    const r = String(notTestedReason || '').toUpperCase()
    if (r.includes('PRIVATE') || r.includes('SSRF')) {
      return { http_response_state: 'SSRF_PRIVATE_BLOCKED', assessment_state: 'NOT_TESTED', counts_as_assessed_app: false }
    }
    if (r.includes('DNS')) {
      return { http_response_state: 'DNS_FAILURE', assessment_state: 'NOT_TESTED', counts_as_assessed_app: false }
    }
    return { http_response_state: 'TIMEOUT_NO_RESPONSE', assessment_state: 'NOT_TESTED', counts_as_assessed_app: false }
  }

  if (httpStatus === 404 || httpStatus === 410) {
    return {
      http_response_state: 'HTTP_404_RESOURCE_UNAVAILABLE',
      assessment_state: 'RESOURCE_UNAVAILABLE_TARGET_NOT_ASSESSED',
      counts_as_assessed_app: false
    }
  }
  if (httpStatus === 401) {
    return {
      http_response_state: 'HTTP_401_AUTH_REQUIRED',
      assessment_state: 'AUTH_REQUIRED_TARGET_NOT_ASSESSED',
      counts_as_assessed_app: false
    }
  }
  if (httpStatus === 403) {
    return {
      http_response_state: 'HTTP_403_ACCESS_RESTRICTED',
      assessment_state: 'ACCESS_RESTRICTED_HEADERS_ONLY',
      counts_as_assessed_app: false
    }
  }
  if (httpStatus === 429) {
    return {
      http_response_state: 'HTTP_429_RATE_LIMITED',
      assessment_state: 'RATE_LIMITED_TARGET_NOT_ASSESSED',
      counts_as_assessed_app: false
    }
  }
  if (httpStatus >= 500) {
    return {
      http_response_state: 'HTTP_5XX_SERVER_ERROR',
      assessment_state: 'SERVER_ERROR_TARGET_NOT_ASSESSED',
      counts_as_assessed_app: false
    }
  }
  if (httpStatus >= 200 && httpStatus < 300) {
    const respState: HttpResponseState = httpStatus === 200 ? 'HTTP_200_RETRIEVED' : 'HTTP_2XX_RETRIEVED'
    if (targetType === 'SOURCE_REPOSITORY_PAGE') {
      return {
        http_response_state: respState,
        assessment_state: 'REPO_PAGE_ROUTED_TO_XTRIKE_NOT_APP_TESTED',
        counts_as_assessed_app: false
      }
    }
    return {
      http_response_state: respState,
      assessment_state: 'NON_INTRUSIVE_HEADERS_EVALUATED',
      counts_as_assessed_app: true
    }
  }

  return {
    http_response_state: 'HTTP_OTHER_STATUS',
    assessment_state: 'NON_INTRUSIVE_HEADERS_EVALUATED',
    counts_as_assessed_app: false
  }
}
