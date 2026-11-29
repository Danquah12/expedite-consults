/**
 * FIRST.org CVSS v3.1 Deterministic Base Score Calculator & Vector Validator
 * Implements Appendix A (Floating Point Rounding — Roundup) verbatim so every
 * reported score matches its CVSS v3.1 vector with 0.0 drift (Gate CVSS-002 / TP-AT-005).
 */

const METRIC_WEIGHTS = {
  AV: { N: 0.85, A: 0.62, L: 0.55, P: 0.2 },
  AC: { L: 0.77, H: 0.44 },
  PR_UNCHANGED: { N: 0.85, L: 0.62, H: 0.27 },
  PR_CHANGED: { N: 0.85, L: 0.68, H: 0.5 },
  UI: { N: 0.85, R: 0.62 },
  CIA: { N: 0.0, L: 0.22, H: 0.56 }
} as const

export type CvssSeverityBand = 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

export interface Cvss31Result {
  valid: boolean
  vector: string
  baseScore: number
  severity: CvssSeverityBand
  error?: string
}

/**
 * Official FIRST.org CVSS v3.1 Roundup function (integer micro-unit implementation
 * to eliminate IEEE-754 floating-point drift).
 */
function cvssRoundup(input: number): number {
  const intInput = Math.round(input * 100000)
  if (intInput % 10000 === 0) {
    return intInput / 100000.0
  }
  return (Math.floor(intInput / 10000) + 1) / 10.0
}

export function scoreToCvssSeverity(score: number): CvssSeverityBand {
  if (score === 0) return 'NONE'
  if (score < 4.0) return 'LOW'
  if (score < 7.0) return 'MEDIUM'
  if (score < 9.0) return 'HIGH'
  return 'CRITICAL'
}

export function calculateCvss31BaseScore(vector: string): Cvss31Result {
  const raw = String(vector || '').trim()
  if (!raw.startsWith('CVSS:3.1/')) {
    return { valid: false, vector: raw, baseScore: 0.0, severity: 'NONE', error: 'Vector must start with CVSS:3.1/' }
  }

  const parts = raw.slice('CVSS:3.1/'.length).split('/')
  const map: Record<string, string> = {}
  for (const p of parts) {
    const [k, v] = p.split(':')
    if (!k || !v) {
      return { valid: false, vector: raw, baseScore: 0.0, severity: 'NONE', error: `Malformed metric pair: ${p}` }
    }
    map[k] = v
  }

  const av = METRIC_WEIGHTS.AV[map.AV as keyof typeof METRIC_WEIGHTS.AV]
  const ac = METRIC_WEIGHTS.AC[map.AC as keyof typeof METRIC_WEIGHTS.AC]
  const s = map.S
  const prTable = s === 'C' ? METRIC_WEIGHTS.PR_CHANGED : METRIC_WEIGHTS.PR_UNCHANGED
  const pr = prTable[map.PR as keyof typeof METRIC_WEIGHTS.PR_UNCHANGED]
  const ui = METRIC_WEIGHTS.UI[map.UI as keyof typeof METRIC_WEIGHTS.UI]
  const c = METRIC_WEIGHTS.CIA[map.C as keyof typeof METRIC_WEIGHTS.CIA]
  const i = METRIC_WEIGHTS.CIA[map.I as keyof typeof METRIC_WEIGHTS.CIA]
  const a = METRIC_WEIGHTS.CIA[map.A as keyof typeof METRIC_WEIGHTS.CIA]

  if (
    av === undefined ||
    ac === undefined ||
    (s !== 'U' && s !== 'C') ||
    pr === undefined ||
    ui === undefined ||
    c === undefined ||
    i === undefined ||
    a === undefined
  ) {
    return { valid: false, vector: raw, baseScore: 0.0, severity: 'NONE', error: 'Missing or invalid mandatory CVSS 3.1 Base metrics' }
  }

  const iss = 1 - (1 - c) * (1 - i) * (1 - a)
  const impact = s === 'U' ? 6.42 * iss : 7.52 * (iss - 0.029) - 3.25 * Math.pow(iss - 0.02, 15)
  const exploitability = 8.22 * av * ac * pr * ui

  let baseScore = 0.0
  if (impact <= 0) {
    baseScore = 0.0
  } else if (s === 'U') {
    baseScore = cvssRoundup(Math.min(impact + exploitability, 10.0))
  } else {
    baseScore = cvssRoundup(Math.min(1.08 * (impact + exploitability), 10.0))
  }

  return {
    valid: true,
    vector: raw,
    baseScore,
    severity: scoreToCvssSeverity(baseScore)
  }
}

export function verifyCvssScoreMatchesVector(reportedScore: number | null | undefined, vector: string | null | undefined): {
  valid: boolean
  calculatedScore: number | null
  calculatedSeverity: CvssSeverityBand
  reason: string
} {
  if (!vector || vector === 'N/A' || vector === 'HARDENING_OBSERVATION_NO_CVSS') {
    if (reportedScore === null || reportedScore === undefined || reportedScore === 0) {
      return {
        valid: true,
        calculatedScore: null,
        calculatedSeverity: 'NONE',
        reason: 'Hardening observation without standalone CVSS base score.'
      }
    }
    return {
      valid: false,
      calculatedScore: null,
      calculatedSeverity: 'NONE',
      reason: `Reported CVSS score (${reportedScore}) has no valid CVSS v3.1 vector.`
    }
  }

  const calc = calculateCvss31BaseScore(vector)
  if (!calc.valid) {
    return {
      valid: false,
      calculatedScore: null,
      calculatedSeverity: 'NONE',
      reason: calc.error || 'Invalid CVSS v3.1 vector'
    }
  }

  const rep = Number(reportedScore)
  if (!Number.isFinite(rep) || Math.abs(rep - calc.baseScore) > 0.001) {
    return {
      valid: false,
      calculatedScore: calc.baseScore,
      calculatedSeverity: calc.severity,
      reason: `CVSS math mismatch: reported ${reportedScore} != calculated ${calc.baseScore} for ${vector}`
    }
  }

  return {
    valid: true,
    calculatedScore: calc.baseScore,
    calculatedSeverity: calc.severity,
    reason: `Verified exact FIRST.org CVSS v3.1 math: ${calc.baseScore} (${calc.severity})`
  }
}
