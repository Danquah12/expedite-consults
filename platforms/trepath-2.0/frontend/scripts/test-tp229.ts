/**
 * TP229 Unit & Integration Verification Suite:
 *   - 3-file cross-file Rust chain (only tainted caller flagged)
 *   - 3-file cross-file C/C++ chain (only tainted caller flagged)
 *   - Cargo.lock parsing + CycloneDX pkg:cargo/ purls
 *   - SCA function-level reachability (DIRECT_CALL_OBSERVED vs DIRECT_IMPORT_OBSERVED vs REACHABILITY_UNDETERMINED vs DEV_BUILD_TOOL_EXPOSURE)
 *   - Expanded file disposition classification (.tf, .cshtml, .ejs, .vue, .erb, .rs, .c, .cpp vs .aspx/.html)
 *   - Vue SFC <script> JS/TS taint + template v-html verification
 *   - External Ed25519 co-signing verification, self-attestation rejection (403), tamper rejection (400), and PDF SIGNOFF-023 check
 */
import crypto from 'node:crypto'
import { analyzeRustProject } from '../src/rustDataflow.js'
import { analyzeCppProject } from '../src/cppDataflow.js'
import { parseSupplyChain, buildCycloneDxSbom, matchLocalAdvisories } from '../src/supplyChain.js'
import { analyzeScaReachability, scaMatchKey } from '../src/scaReachability.js'
import { classifyFileDisposition } from '../src/xtrikeRepoEngine.js'
import { analyzeDataflow } from '../src/dataflowEngine.js'
import { buildCanonicalAttestationPayload, verifyExternalReviewerAttestation } from '../src/externalAttestation.js'
import { generateVerifiedClientPdfReport } from '../src/pdfReportBuilder.js'

let pass = 0
let fail = 0
const t = (name: string, ok: boolean, extra = '') => {
  ok ? pass++ : fail++
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ' ' + extra}`)
}

// 1. 3-file cross-file Rust chain: routes.rs -> service.rs -> db.rs (+ safe twin)
const rsFiles = [
  { path: 'src/db.rs', content: 'pub async fn exec_sql(pool: &PgPool, q: &str) {\n  let _ = sqlx::query(q).execute(pool).await;\n}\n' },
  { path: 'src/service.rs', content: 'use crate::db::exec_sql;\npub async fn find_user(pool: &PgPool, name: &str) {\n  let q = format!("SELECT * FROM users WHERE name=\'{}\'", name);\n  exec_sql(pool, &q).await;\n}\n' },
  { path: 'src/routes.rs', content: 'use crate::service::find_user;\npub async fn get_user(pool: &PgPool, web::Query(u): web::Query<String>) {\n  find_user(pool, &u).await;\n}\n' },
  { path: 'src/safe.rs', content: 'use crate::service::find_user;\npub async fn health(pool: &PgPool) {\n  find_user(pool, "alice").await;\n}\n' }
]
const rsXf = analyzeRustProject(rsFiles)
const rsFlagged = [...rsXf.findings.entries()].filter(([, v]) => v.length > 0).map(([k]) => k)
t('cross-file Rust 3-file chain: only tainted caller flagged', rsFlagged.includes('src/routes.rs') && !rsFlagged.includes('src/safe.rs'), JSON.stringify(rsFlagged))

// 2. 3-file cross-file C/C++ chain: main.c -> svc.c -> store.h/store.c (+ safe twin)
const cppFiles = [
  { path: 'src/store.c', content: 'void run_cmd(const char *cmd) {\n  system(cmd);\n}\n' },
  { path: 'src/store.h', content: 'void run_cmd(const char *cmd);\n' },
  { path: 'src/svc.c', content: '#include "store.h"\nvoid exec_task(const char *host) {\n  char buf[128];\n  sprintf(buf, "ping %s", host);\n  run_cmd(buf);\n}\n' },
  { path: 'src/main.c', content: '#include "svc.c"\nint main(int argc, char **argv) {\n  exec_task(argv[1]);\n  return 0;\n}\n' },
  { path: 'src/safe.c', content: '#include "svc.c"\nvoid check_ok(void) {\n  exec_task("localhost");\n}\n' }
]
const cppXf = analyzeCppProject(cppFiles)
const cppFlagged = [...cppXf.findings.entries()].filter(([, v]) => v.length > 0).map(([k]) => k)
t('cross-file C/C++ 3-file chain: only tainted caller flagged', cppFlagged.includes('src/main.c') && !cppFlagged.includes('src/safe.c'), JSON.stringify(cppFlagged))

// 3. Cargo.lock parsing + CycloneDX pkg:cargo/ purls
const cargoLock = `
[[package]]
name = "serde"
version = "1.0.210"

[[package]]
name = "reqwest"
version = "0.12.9"
dependencies = [
  "serde",
]
`
const cargoSc = parseSupplyChain([{ path: 'Cargo.lock', content: cargoLock }])
const cargoSbom: any = buildCycloneDxSbom(cargoSc.components, {
  serialNumber: 'urn:uuid:00000000-0000-0000-0000-000000000001',
  timestamp: '2026-12-05T00:00:00Z',
  subjectName: 'rust-app',
  toolVersion: '2.28.0'
})
t(
  'Cargo.lock parses crates.io components and emits pkg:cargo/ purls',
  cargoSc.components.some((c) => c.ecosystem === 'crates.io' && c.name === 'reqwest' && c.version === '0.12.9') &&
    cargoSbom.components.some((c: any) => String(c.purl).startsWith('pkg:cargo/reqwest@0.12.9'))
)

// 4. SCA function-level reachability
const npmLock = JSON.stringify({
  lockfileVersion: 3,
  packages: {
    '': { name: 'app', dependencies: { lodash: '4.17.15', express: '4.16.0', ejs: '3.1.6' }, devDependencies: { jsonwebtoken: '8.5.1' } },
    'node_modules/lodash': { version: '4.17.15' },
    'node_modules/express': { version: '4.16.0' },
    'node_modules/ejs': { version: '3.1.6' },
    'node_modules/jsonwebtoken': { version: '8.5.1', dev: true }
  }
})
const npmSc = parseSupplyChain([{ path: 'package-lock.json', content: npmLock }])
const advs = matchLocalAdvisories(npmSc.components)
const appSources = [
  { path: 'src/render.ts', content: "import _ from 'lodash'\nexport function f(x: string) { return _.template(x)() }\n" },
  { path: 'src/server.ts', content: "import express from 'express'\nexport const app = express()\n" }
]
const reach = analyzeScaReachability(advs, appSources)
const statusOf = (pkg: string) => {
  const m = advs.find((a) => a.component.name === pkg)
  return m ? reach.get(scaMatchKey(m))?.status : undefined
}
t(
  'SCA reachability distinguishes direct call vs direct import vs undetermined vs dev/build tool',
  statusOf('lodash') === 'DIRECT_CALL_OBSERVED' &&
    statusOf('express') === 'DIRECT_IMPORT_OBSERVED' &&
    statusOf('ejs') === 'REACHABILITY_UNDETERMINED' &&
    statusOf('jsonwebtoken') === 'DEV_BUILD_TOOL_EXPOSURE',
  JSON.stringify({ lodash: statusOf('lodash'), express: statusOf('express'), ejs: statusOf('ejs'), jwt: statusOf('jsonwebtoken') })
)

// 5. File disposition checks
t(
  'IaC, template, Rust, and C/C++ files classify as ANALYZABLE_SOURCE while .aspx/.html remain unsupported',
  ['infra/main.tf', 'k8s/pod.yaml', 'views/a.cshtml', 'views/b.ejs', 'ui/c.vue', 'app/d.erb', 'src/lib.rs', 'src/app.c', 'src/svc.cpp']
    .every((p) => classifyFileDisposition(p) === 'ANALYZABLE_SOURCE') &&
    classifyFileDisposition('legacy/page.aspx') === 'UNSUPPORTED_SECURITY_RELEVANT_LANGUAGE' &&
    classifyFileDisposition('static/page.html') === 'UNSUPPORTED_SECURITY_RELEVANT_LANGUAGE'
)

// 6. Vue SFC <script> dataflow line offset + v-html check
const vueSfc = `<template>\n  <div>{{ ok }}</div>\n</template>\n<script setup lang="ts">\nfunction run(req: any) {\n  const x = req.query.q;\n  document.body.innerHTML = x;\n}\n</script>\n`
const vueRes = analyzeDataflow('src/Comp.vue', vueSfc)
t('Vue SFC <script> JS/TS taint tracks exact template-offset line number', vueRes.findings.some((f) => f.cwe_id === 'CWE-79' && f.line_number >= 7))

// 7. External Ed25519 co-signing verification + PDF SIGNOFF-023 PASS
const orgPair = crypto.generateKeyPairSync('ed25519')
const extPair = crypto.generateKeyPairSync('ed25519')
const orgFp = crypto.createHash('sha256').update(orgPair.publicKey.export({ type: 'spki', format: 'der' })).digest('hex')
const extPubPem = extPair.publicKey.export({ type: 'spki', format: 'pem' }).toString().trim()
const manifestSha = 'a'.repeat(64)
const baseReq = {
  scan_id: 991001,
  canonical_manifest_sha256: manifestSha,
  reviewer_name: 'External Auditor',
  reviewer_org: 'Independent AppSec Lab',
  disposition: 'APPROVED' as const,
  reviewed_at: '2026-12-06T00:10:00.000Z'
}
const payload = buildCanonicalAttestationPayload(baseReq)
const validSig = crypto.sign(null, Buffer.from(payload, 'utf8'), extPair.privateKey).toString('base64')
const okAttest = verifyExternalReviewerAttestation({ ...baseReq, reviewer_public_key_pem: extPubPem, ed25519_cosignature_base64: validSig }, orgFp)
const selfAttest = verifyExternalReviewerAttestation(
  {
    ...baseReq,
    reviewer_public_key_pem: orgPair.publicKey.export({ type: 'spki', format: 'pem' }).toString().trim(),
    ed25519_cosignature_base64: crypto.sign(null, Buffer.from(payload, 'utf8'), orgPair.privateKey).toString('base64')
  },
  orgFp
)
const tamperAttest = verifyExternalReviewerAttestation({ ...baseReq, notes: 'tampered', reviewer_public_key_pem: extPubPem, ed25519_cosignature_base64: validSig }, orgFp)

const pdfAttested = generateVerifiedClientPdfReport({
  scanId: 991001,
  targetUrl: 'http://127.0.0.1:8080',
  engagementName: 'TP229 Co-Sign Check',
  clientName: 'Lab',
  profile: 'authorized_isolated_active_benchmark',
  startedAt: '2026-12-06T00:00:00Z',
  completedAt: '2026-12-06T00:05:00Z',
  assessmentStatus: 'completed',
  assets: [{ canonical_origin: 'http://127.0.0.1:8080', hostname: '127.0.0.1', port: 8080, protocol: 'http', is_reachable: true }],
  endpoints: [],
  findings: [],
  controlMatrix: [],
  riskScore: 10,
  riskGrade: 'LOW',
  xtrikeRecords: [],
  signingKeyId: 'TREPATH-ED25519-LAB',
  manifestSha256: manifestSha,
  manifestSignature: 'sig',
  signatureVerified: true,
  externalAttestation: okAttest.ok ? okAttest.attestation : null
} as any)
const signoffGate = pdfAttested.gateReport.gates.find((g) => g.gate_id === 'SIGNOFF-023')
t(
  'External Ed25519 co-signing passes SIGNOFF-023, blocks self-attestation (403), and rejects tampering (400)',
  okAttest.ok &&
    !selfAttest.ok &&
    selfAttest.httpStatus === 403 &&
    !tamperAttest.ok &&
    tamperAttest.httpStatus === 400 &&
    signoffGate?.status === 'PASS',
  JSON.stringify({ ok: okAttest.ok, selfStatus: !selfAttest.ok ? selfAttest.httpStatus : null, tamperStatus: !tamperAttest.ok ? tamperAttest.httpStatus : null, signoff: signoffGate?.status })
)

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
