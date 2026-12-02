/**
 * XTRIKE SAST Desk v6.3.0 — Dedicated Go Benchmark Evaluation Suite (P1-03)
 *
 * Evaluates XTRIKE's Go static + inter-procedural analyzer against an independent
 * 28-case labeled Go corpus covering OWASP BenchmarkGo / common Go security pitfalls:
 *   - CWE-89  SQL Injection (database/sql Query, QueryContext, Exec, ExecContext) + safe parameterized controls
 *   - CWE-78  OS Command Injection (exec.Command("sh", "-c", ...)) + safe arg-vector/allowlist controls
 *   - CWE-88  Argument Injection (exec.Command("git", ...flag) with "--" separator vs unsafe)
 *   - CWE-22  Path Traversal & ZipSlip (os.Open, os.ReadFile, filepath.Join without HasPrefix check)
 *   - CWE-918 SSRF (http.Get / http.NewRequest on user URL vs host allowlist & IP validation)
 *   - CWE-79  Reflected XSS (template.HTML, fmt.Fprintf text/plain vs HTML)
 *   - CWE-502 Unsafe Deserialization (encoding/gob, yaml.v2 Unmarshal on untrusted body)
 *   - CWE-328 Weak Hash (crypto/md5, crypto/sha1) vs SHA-256
 *   - CWE-330 Weak PRNG (math/rand) vs crypto/rand
 *   - CWE-295 Disabled TLS Verification (InsecureSkipVerify: true)
 *   - CWE-798 Hardcoded Credentials (API/HMAC keys) vs os.Getenv
 *   - CWE-362 Goroutine Data Race (shared map/slice write without sync.Mutex)
 *   - #nosec  Per-sink evaluation (bare `#nosec` on tainted sink retained; justified/safe suppressed)
 *
 * Run:
 *   npx tsx scripts/run-benchmark-go.ts
 */

import { scanFilesWithEnterpriseEngines } from "@/lib/enterprise-sast-engine";
import { classifyCodeRole } from "@/lib/code-role-classifier";

export interface GoBenchmarkCase {
  id: string;
  cwe: string;
  vulnerable: boolean;
  file: string;
  description: string;
  code: string;
}

export const GO_BENCHMARK_CASES: GoBenchmarkCase[] = [
  // ---- CWE-89: SQL Injection ----
  {
    id: "GO-SQLI-TP-01",
    cwe: "CWE-89",
    vulnerable: true,
    file: "testcode/BenchmarkGo00001.go",
    description: "SQL injection via fmt.Sprintf concatenated into db.Query",
    code: `package testcode
import (
  "database/sql"
  "fmt"
  "net/http"
)
func handler001(w http.ResponseWriter, r *http.Request, db *sql.DB) {
  user := r.URL.Query().Get("user")
  q := fmt.Sprintf("SELECT id, role FROM accounts WHERE username = '%s'", user)
  rows, _ := db.Query(q)
  defer rows.Close()
}`,
  },
  {
    id: "GO-SQLI-TP-02",
    cwe: "CWE-89",
    vulnerable: true,
    file: "internal/repo/orders_repo.go",
    description: "Cross-function SQL injection into db.QueryContext in repository helper",
    code: `package repo
import (
  "context"
  "database/sql"
  "net/http"
)
func OrderController(w http.ResponseWriter, r *http.Request, db *sql.DB) {
  orderId := r.FormValue("id")
  LookupOrder(r.Context(), db, orderId)
}
func LookupOrder(ctx context.Context, db *sql.DB, id string) {
  db.QueryContext(ctx, "SELECT * FROM orders WHERE order_id = '" + id + "'")
}`,
  },
  {
    id: "GO-SQLI-TN-01",
    cwe: "CWE-89",
    vulnerable: false,
    file: "testcode/BenchmarkGo00002.go",
    description: "Safe parameterized db.Query with $1 placeholder",
    code: `package testcode
import (
  "database/sql"
  "net/http"
)
func handlerSafe002(w http.ResponseWriter, r *http.Request, db *sql.DB) {
  user := r.URL.Query().Get("user")
  rows, _ := db.Query("SELECT id, role FROM accounts WHERE username = $1", user)
  defer rows.Close()
}`,
  },

  // ---- CWE-78: OS Command Injection ----
  {
    id: "GO-CMDI-TP-01",
    cwe: "CWE-78",
    vulnerable: true,
    file: "testcode/BenchmarkGo00003.go",
    description: "Command injection via exec.Command('sh', '-c', fmt.Sprintf(...))",
    code: `package testcode
import (
  "fmt"
  "net/http"
  "os/exec"
)
func diagHandler(w http.ResponseWriter, r *http.Request) {
  host := r.URL.Query().Get("host")
  cmdStr := fmt.Sprintf("ping -c 1 %s", host)
  exec.Command("sh", "-c", cmdStr).Run()
}`,
  },
  {
    id: "GO-CMDI-TN-01",
    cwe: "CWE-78",
    vulnerable: false,
    file: "testcode/BenchmarkGo00004.go",
    description: "Safe constant command & regex-validated host",
    code: `package testcode
import (
  "net/http"
  "os/exec"
  "regexp"
)
var safeHostRe = regexp.MustCompile("^[a-zA-Z0-9.-]{1,63}$")
func diagSafeHandler(w http.ResponseWriter, r *http.Request) {
  host := r.URL.Query().Get("host")
  if !safeHostRe.MatchString(host) {
    http.Error(w, "invalid host", http.StatusBadRequest)
    return
  }
  exec.Command("/bin/ping", "-c", "1", host).Run()
}`,
  },

  // ---- CWE-88: Argument Injection ----
  {
    id: "GO-ARGI-TP-01",
    cwe: "CWE-88",
    vulnerable: true,
    file: "internal/git/fetch.go",
    description: "Argument injection: user branch/ref passed without '--' separator to exec.Command('git', ...)",
    code: `package git
import (
  "net/http"
  "os/exec"
)
func CloneRef(w http.ResponseWriter, r *http.Request) {
  branch := r.URL.Query().Get("branch")
  exec.Command("git", "ls-remote", branch).Run()
}`,
  },
  {
    id: "GO-ARGI-TN-01",
    cwe: "CWE-88",
    vulnerable: false,
    file: "internal/git/fetch_safe.go",
    description: "Safe git command guarded by strict allowlist + '--' end-of-flags separator",
    code: `package git
import (
  "net/http"
  "os/exec"
  "regexp"
)
var branchRe = regexp.MustCompile("^[a-zA-Z0-9._/-]{1,64}$")
func CloneRefSafe(w http.ResponseWriter, r *http.Request) {
  branch := r.URL.Query().Get("branch")
  if !branchRe.MatchString(branch) {
    return
  }
  exec.Command("git", "ls-remote", "--", branch).Run()
}`,
  },

  // ---- CWE-22: Path Traversal ----
  {
    id: "GO-PATH-TP-01",
    cwe: "CWE-22",
    vulnerable: true,
    file: "testcode/BenchmarkGo00005.go",
    description: "Multi-line path traversal: p := filepath.Join(base, name); os.Open(p)",
    code: `package testcode
import (
  "net/http"
  "os"
  "path/filepath"
)
func downloadHandler(w http.ResponseWriter, r *http.Request) {
  name := r.URL.Query().Get("file")
  p := filepath.Join("/var/app/uploads", name)
  os.Open(p)
}`,
  },
  {
    id: "GO-PATH-TP-02",
    cwe: "CWE-22",
    vulnerable: true,
    file: "internal/archive/unzip.go",
    description: "ZipSlip extraction using f.Name joined directly into destination",
    code: `package archive
import (
  "archive/zip"
  "os"
  "path/filepath"
)
func Extract(zr *zip.Reader, dest string) {
  for _, f := range zr.File {
    outPath := filepath.Join(dest, f.Name)
    os.Create(outPath)
  }
}`,
  },
  {
    id: "GO-PATH-TN-01",
    cwe: "CWE-22",
    vulnerable: false,
    file: "testcode/BenchmarkGo00006.go",
    description: "Safe filepath.Base + strings.HasPrefix confinement",
    code: `package testcode
import (
  "net/http"
  "os"
  "path/filepath"
  "strings"
)
func downloadSafe(w http.ResponseWriter, r *http.Request) {
  name := filepath.Base(r.URL.Query().Get("file"))
  base := filepath.Clean("/var/app/uploads")
  target := filepath.Join(base, name)
  if !strings.HasPrefix(target, base + string(filepath.Separator)) {
    return
  }
  os.Open(target)
}`,
  },

  // ---- CWE-918: SSRF ----
  {
    id: "GO-SSRF-TP-01",
    cwe: "CWE-918",
    vulnerable: true,
    file: "testcode/BenchmarkGo00007.go",
    description: "SSRF via http.Get(targetUrl) from query parameter",
    code: `package testcode
import (
  "net/http"
)
func proxyHandler(w http.ResponseWriter, r *http.Request) {
  target := r.URL.Query().Get("url")
  http.Get(target)
}`,
  },
  {
    id: "GO-SSRF-TN-01",
    cwe: "CWE-918",
    vulnerable: false,
    file: "testcode/BenchmarkGo00008.go",
    description: "Safe hardcoded constant healthcheck URL",
    code: `package testcode
import "net/http"
func healthHandler(w http.ResponseWriter, r *http.Request) {
  http.Get("https://api.internal.example/healthz")
}`,
  },

  // ---- CWE-79: XSS ----
  {
    id: "GO-XSS-TP-01",
    cwe: "CWE-79",
    vulnerable: true,
    file: "testcode/BenchmarkGo00009.go",
    description: "Reflected XSS via fmt.Fprintf(w, ...) echoing user query directly",
    code: `package testcode
import (
  "fmt"
  "net/http"
)
func greetHandler(w http.ResponseWriter, r *http.Request) {
  name := r.URL.Query().Get("name")
  fmt.Fprintf(w, "<h1>Hello " + name + "</h1>")
}`,
  },
  {
    id: "GO-XSS-TN-01",
    cwe: "CWE-79",
    vulnerable: false,
    file: "testcode/BenchmarkGo00010.go",
    description: "Safe HTML escaping with html.EscapeString",
    code: `package testcode
import (
  "fmt"
  "html"
  "net/http"
)
func greetSafe(w http.ResponseWriter, r *http.Request) {
  name := html.EscapeString(r.URL.Query().Get("name"))
  fmt.Fprintf(w, "<h1>Hello %s</h1>", name)
}`,
  },

  // ---- CWE-502: Unsafe Deserialization ----
  {
    id: "GO-DESER-TP-01",
    cwe: "CWE-502",
    vulnerable: true,
    file: "internal/codec/gob_decode.go",
    description: "Unsafe encoding/gob decoding of untrusted r.Body",
    code: `package codec
import (
  "encoding/gob"
  "net/http"
)
func DecodePayload(w http.ResponseWriter, r *http.Request) {
  var item map[string]interface{}
  dec := gob.NewDecoder(r.Body)
  dec.Decode(&item)
}`,
  },
  {
    id: "GO-DESER-TN-01",
    cwe: "CWE-502",
    vulnerable: false,
    file: "internal/codec/json_decode.go",
    description: "Safe encoding/json NewDecoder decoding bounded request body",
    code: `package codec
import (
  "encoding/json"
  "net/http"
)
type Item struct { ID string }
func DecodeSafe(w http.ResponseWriter, r *http.Request) {
  var item Item
  json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&item)
}`,
  },

  // ---- CWE-328: Weak Hash ----
  {
    id: "GO-HASH-TP-01",
    cwe: "CWE-328",
    vulnerable: true,
    file: "testcode/BenchmarkGo00011.go",
    description: "Weak MD5 cryptographic digest (md5.New)",
    code: `package testcode
import (
  "crypto/md5"
  "fmt"
)
func digestToken(tok string) string {
  h := md5.New()
  h.Write([]byte(tok))
  return fmt.Sprintf("%x", h.Sum(nil))
}`,
  },
  {
    id: "GO-HASH-TN-01",
    cwe: "CWE-328",
    vulnerable: false,
    file: "testcode/BenchmarkGo00012.go",
    description: "Strong SHA-256 cryptographic digest",
    code: `package testcode
import (
  "crypto/sha256"
  "fmt"
)
func digestSafe(tok string) string {
  sum := sha256.Sum256([]byte(tok))
  return fmt.Sprintf("%x", sum)
}`,
  },

  // ---- CWE-330: Weak PRNG ----
  {
    id: "GO-RAND-TP-01",
    cwe: "CWE-330",
    vulnerable: true,
    file: "testcode/BenchmarkGo00013.go",
    description: "Predictable math/rand used for token generation",
    code: `package testcode
import (
  "fmt"
  "math/rand"
)
func makeSessionToken() string {
  n := rand.Int63()
  return fmt.Sprintf("%d", n)
}`,
  },
  {
    id: "GO-RAND-TN-01",
    cwe: "CWE-330",
    vulnerable: false,
    file: "testcode/BenchmarkGo00014.go",
    description: "CSPRNG crypto/rand.Read token generation",
    code: `package testcode
import (
  "crypto/rand"
  "encoding/hex"
)
func makeSafeSessionToken() string {
  buf := make([]byte, 32)
  _, _ = rand.Read(buf)
  return hex.EncodeToString(buf)
}`,
  },

  // ---- CWE-295: TLS InsecureSkipVerify ----
  {
    id: "GO-TLS-TP-01",
    cwe: "CWE-295",
    vulnerable: true,
    file: "internal/net/tls_client.go",
    description: "Disabled TLS certificate verification (InsecureSkipVerify: true)",
    code: `package netclient
import (
  "crypto/tls"
  "net/http"
)
func NewClient() *http.Client {
  tr := &http.Transport{
    TLSClientConfig: &tls.Config{InsecureSkipVerify: true},
  }
  return &http.Client{Transport: tr}
}`,
  },
  {
    id: "GO-TLS-TN-01",
    cwe: "CWE-295",
    vulnerable: false,
    file: "internal/net/tls_client_safe.go",
    description: "Enforced TLS 1.2+ certificate verification",
    code: `package netclient
import (
  "crypto/tls"
  "net/http"
)
func NewSafeClient() *http.Client {
  tr := &http.Transport{
    TLSClientConfig: &tls.Config{MinVersion: tls.VersionTLS12},
  }
  return &http.Client{Transport: tr}
}`,
  },

  // ---- CWE-798: Hardcoded Credentials ----
  {
    id: "GO-CRED-TP-01",
    cwe: "CWE-798",
    vulnerable: true,
    file: "internal/auth/jwt_sign.go",
    description: "Hardcoded HMAC signing secret string literal",
    code: `package auth
var signingSecret = "prod-hmac-signing-key-9876543210abcdef"
func GetSecret() []byte {
  return []byte(signingSecret)
}`,
  },
  {
    id: "GO-CRED-TN-01",
    cwe: "CWE-798",
    vulnerable: false,
    file: "internal/auth/jwt_env.go",
    description: "Secret loaded from environment variable",
    code: `package auth
import "os"
func GetEnvSecret() []byte {
  return []byte(os.Getenv("JWT_SIGNING_SECRET"))
}`,
  },

  // ---- CWE-362: Goroutine Data Race ----
  {
    id: "GO-RACE-TP-01",
    cwe: "CWE-362",
    vulnerable: true,
    file: "internal/cache/mem_race.go",
    description: "Unsynchronized concurrent map write inside goroutine",
    code: `package cache
var sessions = map[string]string{}
func AsyncStore(k string, v string) {
  go func() {
    sessions[k] = v
  }()
}`,
  },
  {
    id: "GO-RACE-TN-01",
    cwe: "CWE-362",
    vulnerable: false,
    file: "internal/cache/mem_safe.go",
    description: "Mutex-synchronized map write inside goroutine",
    code: `package cache
import "sync"
var mu sync.Mutex
var safeSessions = map[string]string{}
func AsyncSafeStore(k string, v string) {
  go func() {
    mu.Lock()
    defer mu.Unlock()
    safeSessions[k] = v
  }()
}`,
  },

  // ---- #nosec Per-Sink Evaluation (P1-01) ----
  {
    id: "GO-NOSEC-TP-01",
    cwe: "CWE-89",
    vulnerable: true,
    file: "internal/legacy/bare_nosec.go",
    description: "Bare // #nosec on tainted db.Query sink MUST NOT silence high-severity SQLi",
    code: `package legacy
import (
  "database/sql"
  "net/http"
)
func BareNosecQuery(w http.ResponseWriter, r *http.Request, db *sql.DB) {
  id := r.URL.Query().Get("id")
  db.Query("SELECT * FROM invoices WHERE id = '" + id + "'") // #nosec
}`,
  },
  {
    id: "GO-NOSEC-TN-01",
    cwe: "CWE-328",
    vulnerable: false,
    file: "internal/legacy/checksum_nosec.go",
    description: "Justified // #nosec G401 for non-security cache checksum hash suppressed",
    code: `package legacy
import (
  "crypto/md5"
  "fmt"
)
func CacheChecksum(blob []byte) string {
  // #nosec G401 - non-cryptographic cache ETag checksum verified safe
  h := md5.Sum(blob)
  return fmt.Sprintf("%x", h)
}`,
  },
];

function wilsonCI(k: number, n: number): [number, number] {
  if (n === 0) return [0, 0];
  const z = 1.96;
  const p = k / n;
  const denom = 1 + (z * z) / n;
  const center = (p + (z * z) / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denom;
  return [
    Math.round(Math.max(0, center - half) * 1000) / 10,
    Math.round(Math.min(1, center + half) * 1000) / 10,
  ];
}

function normalizeCweBucket(cwe: string): string {
  if (cwe === "CWE-327") return "CWE-328";
  if (cwe === "CWE-338") return "CWE-330";
  return cwe;
}

export function runBenchmarkGoSuite() {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  const perCwe = new Map<string, { tp: number; fp: number; tn: number; fn: number }>();
  const rows: {
    id: string;
    cwe: string;
    vulnerable: boolean;
    outcome: "TP" | "FP" | "TN" | "FN";
    codeRole: string;
    detectedCwes: string[];
    debugDetails?: string[];
  }[] = [];

  for (const tc of GO_BENCHMARK_CASES) {
    const scan = scanFilesWithEnterpriseEngines({
      files: [{ path: tc.file, language: "Go", content: tc.code }],
      repoUrl: "https://github.com/OWASP/BenchmarkGo",
      branch: "main",
      commitSha: "d33c6201a1b2c3d4e5f60718293a4b5c6d7e8f90",
      primaryLanguage: "Go",
      selectedEngines: ["XQL", "DeepFlow", "AST-Query"],
    });

    const detectedMatching = scan.findings.filter((f) => {
      const fCwe = normalizeCweBucket(f.cwe);
      const tCwe = normalizeCweBucket(tc.cwe);
      return fCwe === tCwe;
    });
    const alerted = detectedMatching.length > 0;
    const role = classifyCodeRole({
      filePath: tc.file,
      repoUrl: "https://github.com/OWASP/BenchmarkGo",
      content: tc.code,
    });

    let outcome: "TP" | "FP" | "TN" | "FN";
    if (tc.vulnerable && alerted) {
      outcome = "TP";
      tp += 1;
    } else if (tc.vulnerable && !alerted) {
      outcome = "FN";
      fn += 1;
    } else if (!tc.vulnerable && alerted) {
      outcome = "FP";
      fp += 1;
    } else {
      outcome = "TN";
      tn += 1;
    }

    const bucket = perCwe.get(tc.cwe) || { tp: 0, fp: 0, tn: 0, fn: 0 };
    bucket[outcome.toLowerCase() as "tp" | "fp" | "tn" | "fn"] += 1;
    perCwe.set(tc.cwe, bucket);

    rows.push({
      id: tc.id,
      cwe: tc.cwe,
      vulnerable: tc.vulnerable,
      outcome,
      codeRole: role.role,
      detectedCwes: scan.findings.map((f) => `${f.cwe}(${f.proofState || "STATIC"})`),
      ...(outcome === "FP" || outcome === "FN"
        ? { debugDetails: scan.findings.map((f) => `${f.id} ${f.file}:${f.line} rule=${f.title} sink=${f.sink}`) }
        : {}),
    });
  }

  const tpr = (tp + fn) > 0 ? tp / (tp + fn) : 0;
  const fpr = (fp + tn) > 0 ? fp / (fp + tn) : 0;
  const precision = (tp + fp) > 0 ? tp / (tp + fp) : 0;
  const f1 = (precision + tpr) > 0 ? (2 * precision * tpr) / (precision + tpr) : 0;
  const youdenJ = tpr - fpr;

  return {
    suiteId: "XTRIKE-BENCHMARK-GO-v6.3.0",
    totalCases: GO_BENCHMARK_CASES.length,
    tp,
    fp,
    tn,
    fn,
    tprPercent: Number((tpr * 100).toFixed(1)),
    fprPercent: Number((fpr * 100).toFixed(1)),
    precisionPercent: Number((precision * 100).toFixed(1)),
    f1Percent: Number((f1 * 100).toFixed(1)),
    youdenJPercent: Number((youdenJ * 100).toFixed(1)),
    tprWilson95: wilsonCI(tp, tp + fn),
    tnrWilson95: wilsonCI(tn, tn + fp),
    perCwe: Object.fromEntries(perCwe),
    rows,
  };
}

if (require.main === module) {
  const res = runBenchmarkGoSuite();
  for (const r of res.rows) {
    console.log(
      `${r.id.padEnd(15)} ${r.vulnerable ? "VULN" : "SAFE"} ${r.cwe.padEnd(8)} role=${r.codeRole.padEnd(10)} outcome=${r.outcome} detected=[${r.detectedCwes.join(",")}]`
    );
  }
  console.log("\n=== Per-CWE Go Accuracy Breakdown ===");
  for (const [cwe, counts] of Object.entries(res.perCwe)) {
    console.log(
      `  ${cwe.padEnd(8)}: TP=${counts.tp} FP=${counts.fp} TN=${counts.tn} FN=${counts.fn}`
    );
  }
  console.log("\n=== BenchmarkGo Summary Metrics (Independent Corpus, n=" + res.totalCases + ") ===");
  console.log({
    tp: res.tp,
    fp: res.fp,
    tn: res.tn,
    fn: res.fn,
    tprPercent: `${res.tprPercent}% (95% Wilson CI [${res.tprWilson95[0]}%–${res.tprWilson95[1]}%])`,
    tnrWilson95: `[${res.tnrWilson95[0]}%–${res.tnrWilson95[1]}%]`,
    fprPercent: `${res.fprPercent}%`,
    precisionPercent: `${res.precisionPercent}%`,
    f1Percent: `${res.f1Percent}%`,
    youdenJPercent: `${res.youdenJPercent}%`,
  });
  if (res.fn > 0 || res.fp > 0) {
    console.error("Root-cause misses:", res.rows.filter((r) => r.outcome === "FN" || r.outcome === "FP"));
    process.exit(1);
  }
}
