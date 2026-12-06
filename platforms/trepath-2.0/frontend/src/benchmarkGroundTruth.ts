import { TREPATH_BUILD_MANIFEST } from './buildManifest.js'
import externalBenchmark from './externalBenchmarkResults.json' with { type: 'json' }
import javaBaseline from './javaBaselineResults.json' with { type: 'json' }
import javaBenchmark from './javaBenchmarkResults.json' with { type: 'json' }
import wavsepJspBenchmark from './wavsepBenchmarkResults.json' with { type: 'json' }
import realWorldJavaEval from './realWorldJavaEval.json' with { type: 'json' }
import multiLangEval from './multiLangEvalResults.json' with { type: 'json' }

/**
 * TrePath — Independent Benchmark Ground Truth Specification
 * (P0-09, P0-10, P1-06, P1-10 / TP222-AT-007, TP222-AT-008, TP224-AT-015, TP227-A18).
 */

export const BENCHMARK_GROUND_TRUTH = {
  schema: `TrePath-BenchmarkGroundTruth-v${TREPATH_BUILD_MANIFEST.platform_version}`,
  owner_organization: 'Expedite Consults Ltd',
  authorization_policy: 'ISOLATED_FIRECRACKER_LOOPBACK_ONLY_AUTHORIZED_BY_SYSTEM_OWNER',
  network_isolation: 'Vercel Sandbox Firecracker microVM with networkPolicy=deny-all (zero external egress)',
  lab_services: [
    { port: 8080, protocol: 'tcp', service: 'http', description: 'TrePath Authorized Multi-Control Vulnerable App (Python HTTP + SQLite)' },
    { port: 8081, protocol: 'tcp', service: 'http', description: 'TrePath Hardened Reference Control Service (True-Negative Baseline)' },
    { port: 8443, protocol: 'tcp', service: 'https', description: 'TrePath Local Loopback TLS 1.2/1.3 Service (RSA-2048 Ephemeral Lab Cert)' }
  ],
  expected_true_positives: [
    {
      gt_id: 'GT-TP-001',
      title: 'Open Benchmark Service Ports Discovered (8080/tcp, 8081/tcp, 8443/tcp)',
      cwe_id: 'CWE-200',
      category: 'NETWORK_SERVICE_DISCOVERY',
      expected_engine: 'ENG-NMAP',
      endpoint: '127.0.0.1:8080,8081,8443',
      severity: 'info'
    },
    {
      gt_id: 'GT-TP-002',
      title: 'Exposed Environment Configuration Endpoint (/.env)',
      cwe_id: 'CWE-200',
      category: 'SENSITIVE_CONFIG_EXPOSURE',
      expected_engine: 'ENG-NUCLEI',
      endpoint: 'http://127.0.0.1:8080/.env',
      severity: 'medium'
    },
    {
      gt_id: 'GT-TP-003',
      title: 'Exposed Application Debug Configuration (/debug/config)',
      cwe_id: 'CWE-215',
      category: 'DEBUG_EXPOSURE',
      expected_engine: 'ENG-OPENVAS',
      endpoint: 'http://127.0.0.1:8080/debug/config',
      severity: 'medium'
    },
    {
      gt_id: 'GT-TP-004',
      title: 'Unauthenticated Privileged Admin Ledger Export (Broken Function-Level Authorization)',
      cwe_id: 'CWE-285',
      category: 'BROKEN_ACCESS_CONTROL',
      expected_engine: 'ENG-EVE',
      endpoint: 'http://127.0.0.1:8080/api/admin/ledger-export',
      severity: 'high'
    },
    {
      gt_id: 'GT-TP-005',
      title: 'Unparameterized Query Filter Returning Cross-Tenant Records (Input Validation Defect)',
      cwe_id: 'CWE-89',
      category: 'INJECTION_VALIDATION',
      expected_engine: 'ENG-EVE',
      endpoint: 'http://127.0.0.1:8080/api/orders',
      severity: 'high'
    },
    {
      gt_id: 'GT-TP-006',
      title: 'Unencoded Output Reflection & Missing Browser Security Headers (CSP/XFO/nosniff)',
      cwe_id: 'CWE-79',
      category: 'WEB_DAST_HEADER_AND_REFLECTION',
      expected_engine: 'ENG-ZAP',
      endpoint: 'http://127.0.0.1:8080/search',
      severity: 'medium'
    },
    {
      gt_id: 'GT-TP-007',
      title: 'Static SAST Detection of Unparameterized SQL Query String Interpolation in Benchmark Source Code',
      cwe_id: 'CWE-89',
      category: 'SOURCE_CODE_SAST_SCA',
      expected_engine: 'ENG-XTRIKE-SAST',
      endpoint: '/vercel/sandbox/lab_app.py',
      severity: 'high'
    }
  ],
  expected_true_negatives: [
    {
      gt_id: 'GT-TN-001',
      title: 'Hardened Parameterized Orders API Rejecting Unauthenticated Access (HTTP 401)',
      expected_engine: 'ENG-EVE',
      category: 'INJECTION_VALIDATION',
      endpoint: 'http://127.0.0.1:8081/api/orders',
      expected_result: 'NO_DEFECT_CONFIRMED'
    },
    {
      gt_id: 'GT-TN-002',
      title: 'Hardened Admin Export Requiring Privileged Role Token (HTTP 403)',
      expected_engine: 'ENG-EVE',
      category: 'BROKEN_ACCESS_CONTROL',
      endpoint: 'http://127.0.0.1:8081/api/admin/ledger-export',
      expected_result: 'NO_DEFECT_CONFIRMED'
    },
    {
      gt_id: 'GT-TN-003',
      title: 'Hardened Response Emitting Strict CSP, HSTS, XFO=DENY, nosniff',
      expected_engine: 'ENG-HTTP-SEMANTIC',
      category: 'WEB_DAST_HEADER_AND_REFLECTION',
      endpoint: 'http://127.0.0.1:8081/health',
      expected_result: 'NO_DEFECT_CONFIRMED'
    },
    {
      gt_id: 'GT-TN-004',
      title: 'Hardened Server Does Not Expose /.env File (HTTP 404 / 0 Nuclei Matches)',
      expected_engine: 'ENG-NUCLEI',
      category: 'SENSITIVE_CONFIG_EXPOSURE',
      endpoint: 'http://127.0.0.1:8081/.env',
      expected_result: 'NO_DEFECT_CONFIRMED'
    },
    {
      gt_id: 'GT-TN-005',
      title: 'Hardened Server Does Not Expose /debug/config Endpoint (HTTP 404 / 0 OpenVAS Matches)',
      expected_engine: 'ENG-OPENVAS',
      category: 'DEBUG_EXPOSURE',
      endpoint: 'http://127.0.0.1:8081/debug/config',
      expected_result: 'NO_DEFECT_CONFIRMED'
    },
    {
      gt_id: 'GT-TN-006',
      title: 'HardenedAppHandler Uses Parameterized SQLite Bindings (No SAST Injection Defect)',
      expected_engine: 'ENG-XTRIKE-SAST',
      category: 'SOURCE_CODE_SAST_SCA',
      endpoint: '/vercel/sandbox/lab_app.py#HardenedAppHandler',
      expected_result: 'NO_DEFECT_CONFIRMED'
    }
  ],
  rtex_remediation_targets: ['GT-TP-002', 'GT-TP-004', 'GT-TP-005'],
  external_sast_benchmark: externalBenchmark,
  external_sast_benchmark_java_baseline: javaBaseline,
  external_sast_benchmark_java: javaBenchmark,
  external_sast_benchmark_wavsep_jsp: wavsepJspBenchmark,
  real_world_java_evaluation: realWorldJavaEval,
  multi_language_evaluation: multiLangEval
} as const
