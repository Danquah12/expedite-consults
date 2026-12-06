import { parseSupplyChain, buildCycloneDxSbom, matchLocalAdvisories, matchOsvAdvisories, dedupeMatches } from '../src/supplyChain.js'
import { analyzePythonProject } from '../src/pythonDataflow.js'
import { analyzeJsTsProject, analyzePhpProject } from '../src/dataflowEngine.js'
import { analyzeJspDataflow } from '../src/jspDataflow.js'
import { analyzeJavaDataflow } from '../src/javaDataflow.js'
import { analyzeGoProject } from '../src/goDataflow.js'
import { analyzeCSharpProject } from '../src/csharpDataflow.js'
import { classifyProviderKey } from '../src/staticSemantics.js'

let pass = 0, fail = 0
const t = (name: string, ok: boolean, extra = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${ok ? '' : extra}`) }

const pkgLock = JSON.stringify({ lockfileVersion: 3, packages: {
  '': { name: 'app', dependencies: { express: '^4.0.0' } },
  'node_modules/express': { version: '4.18.2', dependencies: { qs: '6.5.0' } },
  'node_modules/qs': { version: '6.5.0' },
  'node_modules/lodash': { version: '4.17.15', dev: true }
} })
const sc = parseSupplyChain([
  { path: 'package-lock.json', content: pkgLock },
  { path: 'requirements.txt', content: 'flask==2.0.0\nrequests>=2\n' },
  { path: 'go.sum', content: 'github.com/pkg/errors v0.9.1 h1:abc=\ngithub.com/pkg/errors v0.9.1/go.mod h1:def=\n' }
])
const names = sc.components.map((c) => `${c.ecosystem}:${c.name}@${c.version}`)
t('npm components parsed', names.includes('npm:express@4.18.2') && names.includes('npm:qs@6.5.0'), names.join(','))
t('direct vs transitive', sc.components.find((c) => c.name === 'express')?.direct === true && sc.components.find((c) => c.name === 'qs')?.direct === false)
t('requirements pinned only', names.includes('PyPI:flask@2.0.0') && !names.some((n) => n.startsWith('PyPI:requests')) && sc.unpinned_requirements.length === 1)
t('go.sum dedupes go.mod entries', names.filter((n) => n.includes('pkg/errors')).length === 1)
const sbom: any = buildCycloneDxSbom(sc.components, { serialNumber: 'urn:uuid:00000000-0000-0000-0000-000000000000', timestamp: '2026-01-01T00:00:00Z', subjectName: 'x', toolVersion: 't', subjectVersion: 'v' })
t('SBOM CycloneDX 1.5 with purls', sbom.bomFormat === 'CycloneDX' && sbom.specVersion === '1.5' && sbom.components.every((c: any) => String(c.purl).startsWith('pkg:')))
const local = matchLocalAdvisories(sc.components)
t('local advisory match uses resolved version (lodash 4.17.15)', local.some((m) => m.component.name === 'lodash'), JSON.stringify(local.map((m) => m.component.name)))

const okFetch = async (url: string) => String(url).includes('querybatch')
  ? ({ ok: true, status: 200, json: async () => ({ results: sc.components.map((_, i) => (i === 0 ? { vulns: [{ id: 'GHSA-xxxx' }] } : {})) }) })
  : ({ ok: true, status: 200, json: async () => ({ id: 'GHSA-xxxx', aliases: ['CVE-2000-0001'], summary: 's', severity: [] }) })
const osv = await matchOsvAdvisories(sc.components, okFetch as any, { timeoutMs: 2000 })
t('OSV mocked success', osv.status.ok === true && osv.matches.length >= 1)
const bad = await matchOsvAdvisories(sc.components, (async () => ({ ok: false, status: 503, json: async () => ({}) })) as any, { timeoutMs: 2000 })
t('OSV failure is reported, not silent', bad.status.ok === false && bad.matches.length === 0)
t('dedupe idempotent', dedupeMatches([...local, ...local]).length === local.length)

const files = [
  { path: 'app/util.py', content: 'import os\ndef run(c):\n    os.system(c)\n' },
  { path: 'app/web.py', content: "from flask import Flask, request\nfrom app.util import run\napp = Flask(__name__)\n@app.route('/a')\ndef a():\n    run(request.args.get('c'))\n" },
  { path: 'app/safe.py', content: "from app.util import run\ndef b():\n    run('ls')\n" }
]
const xf = analyzePythonProject(files)
const flagged = [...xf.findings.entries()].filter(([, v]) => v.length > 0).map(([k]) => k)
t('cross-file: only tainted caller flagged', flagged.includes('app/web.py') && !flagged.includes('app/safe.py'), flagged.join(','))

t('provider key AWS format', !!classifyProviderKey('key = "AKIAQ3EGRT5H7JKL2MNP"'))
t('plain word is not a provider key', !classifyProviderKey('key = "hello-world"'))

// 3-file cross-file JS/TS chain: routes.ts -> service.ts -> db.ts
const jsFiles = [
  { path: 'src/db.ts', content: 'export function runQuery(sql: string) {\n  return dbClient.query(sql)\n}\n' },
  { path: 'src/service.ts', content: "import { runQuery } from './db.js'\nexport function fetchUser(name: string) {\n  return runQuery(\"SELECT * FROM users WHERE name='\" + name + \"'\")\n}\n" },
  { path: 'src/routes.ts', content: "import { fetchUser } from './service.js'\nexport function handle(req: any, res: any) {\n  const u = req.query.user\n  return fetchUser(u)\n}\n" },
  { path: 'src/safe.ts', content: "import { fetchUser } from './service.js'\nexport function health() {\n  return fetchUser('alice')\n}\n" }
]
const jsXf = analyzeJsTsProject(jsFiles)
const jsFlagged = [...jsXf.findings.entries()].filter(([, v]) => v.length > 0).map(([k]) => k)
t('cross-file JS/TS 3-file chain: only tainted caller flagged', jsFlagged.includes('src/routes.ts') && !jsFlagged.includes('src/safe.ts'), JSON.stringify(jsFlagged))

// 3-file cross-file PHP chain: index.php -> service.php -> db.php
const phpFiles = [
  { path: 'app/db.php', content: "<?php\nfunction run_query($sql) {\n  return mysqli_query($conn, $sql);\n}\n" },
  { path: 'app/service.php', content: "<?php\nrequire_once __DIR__ . '/db.php';\nfunction fetch_user($name) {\n  return run_query(\"SELECT * FROM users WHERE name='\" . $name . \"'\");\n}\n" },
  { path: 'app/index.php', content: "<?php\nrequire_once __DIR__ . '/service.php';\n$u = $_GET['user'];\nfetch_user($u);\n" },
  { path: 'app/safe.php', content: "<?php\nrequire_once __DIR__ . '/service.php';\n$ok = 'alice';\nfetch_user($ok);\n" }
]
const phpXf = analyzePhpProject(phpFiles)
const phpFlagged = [...phpXf.findings.entries()].filter(([, v]) => v.length > 0).map(([k]) => k)
t('cross-file PHP 3-file chain: only tainted caller flagged', phpFlagged.includes('app/index.php') && !phpFlagged.includes('app/safe.php'), JSON.stringify(phpFlagged))

// JSP static <%@ include file="logic.jsp" %> taint + line mapping + safe twin
const jspFiles = new Map<string, string>([
  ['web/logic.jsp', '<%\n  if (mode == 1) {\n    response.sendRedirect(dest);\n  }\n%>'],
  ['web/vuln.jsp', '<%\n  int mode = 1;\n  String dest = request.getParameter("next");\n%>\n<%@ include file="logic.jsp" %>\n'],
  ['web/safe.jsp', '<%\n  int mode = 1;\n  String dest = "/dashboard.jsp";\n%>\n<%@ include file="logic.jsp" %>\n']
])
const jspVuln = analyzeJspDataflow('web/vuln.jsp', jspFiles.get('web/vuln.jsp')!, { jspFiles })
const jspSafe = analyzeJspDataflow('web/safe.jsp', jspFiles.get('web/safe.jsp')!, { jspFiles })
t(
  'JSP static include: vulnerable flagged on include line (L5), safe constant twin clean',
  jspVuln.findings.some((f) => f.cwe_id === 'CWE-601' && f.line_number === 5) && jspSafe.findings.every((f) => f.cwe_id !== 'CWE-601'),
  JSON.stringify(jspVuln.findings.map((f) => `${f.cwe_id}@${f.line_number}`))
)

// 3-file cross-file Go chain: handlers/web.go -> service/user.go -> store/db.go + safe twin
const goXfFiles = [
  { path: 'go.mod', content: 'module example.com/app\ngo 1.22\n' },
  { path: 'store/db.go', content: 'package store\nimport "database/sql"\nfunc ExecSql(db *sql.DB, q string) {\n  db.Query(q)\n}\n' },
  { path: 'service/user.go', content: 'package service\nimport (\n  "database/sql"\n  "example.com/app/store"\n)\nfunc Lookup(db *sql.DB, name string) {\n  store.ExecSql(db, "SELECT * FROM users WHERE name=\'" + name + "\'")\n}\n' },
  { path: 'handlers/web.go', content: 'package handlers\nimport (\n  "database/sql"\n  "net/http"\n  "example.com/app/service"\n)\nfunc GetUser(db *sql.DB, w http.ResponseWriter, r *http.Request) {\n  u := r.URL.Query().Get("user")\n  service.Lookup(db, u)\n}\n' },
  { path: 'handlers/safe.go', content: 'package handlers\nimport (\n  "database/sql"\n  "example.com/app/service"\n)\nfunc SafeHealth(db *sql.DB) {\n  service.Lookup(db, "alice")\n}\n' }
]
const goXf = analyzeGoProject(goXfFiles)
const goFlagged = [...goXf.findings.entries()].filter(([, v]) => v.length > 0).map(([k]) => k)
t('cross-file Go 3-file chain: only tainted caller flagged', goFlagged.includes('handlers/web.go') && !goFlagged.includes('handlers/safe.go'), JSON.stringify(goFlagged))

// 3-file cross-file C# chain: UsersController -> UserService -> DbRunner + safe twin
const csXfFiles = [
  { path: 'Data/DbRunner.cs', content: 'using System.Data.SqlClient;\nnamespace App.Data {\n  public class DbRunner {\n    public void Run(string sql) { new SqlCommand(sql); }\n  }\n}\n' },
  { path: 'Services/UserService.cs', content: 'using App.Data;\nnamespace App.Services {\n  public class UserService {\n    private readonly DbRunner _db;\n    public void Find(string user) { _db.Run("SELECT * FROM Users WHERE Name=\'" + user + "\'"); }\n  }\n}\n' },
  { path: 'Controllers/UsersController.cs', content: 'using Microsoft.AspNetCore.Mvc;\nusing App.Services;\nnamespace App.Controllers {\n  public class UsersController : ControllerBase {\n    private readonly UserService _svc;\n    [HttpGet("/find")] public void Get([FromQuery] string name) { _svc.Find(name); }\n    [HttpGet("/ok")] public void Ok() { _svc.Find("alice"); }\n  }\n}\n' },
  { path: 'Controllers/SafeController.cs', content: 'using App.Services;\nnamespace App.Controllers {\n  public class SafeController {\n    private readonly UserService _svc;\n    public void Health() { _svc.Find("bob"); }\n  }\n}\n' }
]
const csXf = analyzeCSharpProject(csXfFiles)
const csFlagged = [...csXf.findings.entries()].filter(([, v]) => v.length > 0).map(([k]) => k)
t('cross-file C# 3-file chain: only tainted controller action flagged', csFlagged.includes('Controllers/UsersController.cs') && !csFlagged.includes('Controllers/SafeController.cs'), JSON.stringify(csFlagged))

// Java boolean-flag allowlist guard dominance (positive & negative flag idioms) vs unguarded twin
const javaFlagPositiveSafe = analyzeJavaDataflow(
  'FlagPositiveSafe.java',
  `import javax.servlet.http.*;
public class FlagPositiveSafe extends HttpServlet {
  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {
    String dest = request.getParameter("next");
    boolean allowed = false;
    if (dest.equals("home.jsp") || dest.equals("about.jsp")) { allowed = true; }
    if (!allowed) { throw new SecurityException("bad"); }
    response.sendRedirect(dest);
  }
}`
)
const javaFlagNegativeSafe = analyzeJavaDataflow(
  'FlagNegativeSafe.java',
  `import javax.servlet.http.*;
public class FlagNegativeSafe extends HttpServlet {
  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {
    String dest = request.getParameter("next");
    boolean invalid = false;
    if (!(dest.equals("home.jsp") || dest.equals("about.jsp"))) { invalid = true; }
    if (invalid == true) { throw new SecurityException("bad"); }
    response.sendRedirect(dest);
  }
}`
)
const javaFlagVuln = analyzeJavaDataflow(
  'FlagVuln.java',
  `import javax.servlet.http.*;
public class FlagVuln extends HttpServlet {
  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {
    String dest = request.getParameter("next");
    response.sendRedirect(dest);
  }
}`
)
t(
  'Java boolean-flag allowlist guard dominance kills FP on positive & negative idioms while flagging unguarded twin',
  javaFlagPositiveSafe.findings.every((f) => f.cwe_id !== 'CWE-601') &&
    javaFlagNegativeSafe.findings.every((f) => f.cwe_id !== 'CWE-601') &&
    javaFlagVuln.findings.some((f) => f.cwe_id === 'CWE-601'),
  JSON.stringify({ pos: javaFlagPositiveSafe.findings, neg: javaFlagNegativeSafe.findings, vuln: javaFlagVuln.findings })
)

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)

