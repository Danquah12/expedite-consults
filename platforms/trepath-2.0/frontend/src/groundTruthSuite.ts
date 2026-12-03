/**
 * Ground-truth suite for the PRODUCTION static scanner (`analyzeFileContent` in xtrikeRepoEngine.ts).
 *
 * Every case is executed against the exact function that scans customer repositories — there is no separate
 * "benchmark implementation". Capability-matrix counts are derived from these results (see capabilityMatrix.ts),
 * never typed in by hand.
 *
 * Honest scope: these are small, hand-written, line-level fixtures authored by the same team as the rules. They
 * demonstrate specific behaviours (including the false positives reported in TrePath Scan #5070456) and give
 * regression protection. They are NOT an independent benchmark and do not establish recall/precision on
 * real-world code.
 */
import { analyzeFileContent, type SastScaFinding } from './xtrikeRepoEngine.js'

export type GtCategory =
  | 'Injection'
  | 'Browser security'
  | 'Secrets'
  | 'Server-side security'
  | 'Supply chain'
  | 'Cloud security'

export type GtExpect =
  | { kind: 'DETECT'; cwes: string[]; findingClass?: SastScaFinding['finding_class']; minSeverity?: SastScaFinding['severity'] }
  | { kind: 'NO_FINDING'; cwes: string[] }
  | { kind: 'DETECT_DEPENDENCY'; dependency: string }
  | { kind: 'NO_DEPENDENCY_FINDING'; dependency: string }

export interface GtCase {
  id: string
  /** Reviewer checklist id (TrePath Scan #5070456 §17) when applicable. */
  reviewerRef?: string
  category: GtCategory
  description: string
  filePath: string
  content: string
  expect: GtExpect
}

const SEV_ORDER: Record<SastScaFinding['severity'], number> = { INFO: 0, LOW: 1, MEDIUM: 2, HIGH: 3 }

export const GROUND_TRUTH_CASES: GtCase[] = [
  // ---- Injection -------------------------------------------------------------------------------------------
  {
    id: 'INJ-NEG-CONST-SHELL-PHP', reviewerRef: 'GT-01', category: 'Injection',
    description: 'Constant shell command (DVWA apachectl) must not be an injection finding',
    filePath: 'vulnerabilities/view_help.php',
    content: '<?php\n$out = shell_exec("apachectl -M | grep rewrite_module");\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-78', 'CWE-94'] }
  },
  {
    id: 'INJ-POS-TAINT-SHELL-PHP', reviewerRef: 'GT-02', category: 'Injection',
    description: 'shell_exec with $_GET concatenation is detected as OS command injection',
    filePath: 'vulnerabilities/exec/source/low.php',
    content: '<?php\n$out = shell_exec("ping " . $_GET[\'ip\']);\n',
    expect: { kind: 'DETECT', cwes: ['CWE-78'], findingClass: 'SAME_LINE_TAINT_SOURCE', minSeverity: 'HIGH' }
  },
  {
    id: 'INJ-NEG-FPASSTHRU', reviewerRef: 'GT-03', category: 'Injection',
    description: 'fpassthru() streams a file pointer; it is not code execution',
    filePath: 'vulnerabilities/fi/source/download.php',
    content: '<?php\nfpassthru($fp);\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-78', 'CWE-94'] }
  },
  {
    id: 'INJ-POS-PASSTHRU-TAINT', category: 'Injection',
    description: 'passthru() (real exec sink) with request input is still detected',
    filePath: 'admin/run.php',
    content: '<?php\npassthru($_GET[\'cmd\']);\n',
    expect: { kind: 'DETECT', cwes: ['CWE-78'], minSeverity: 'HIGH' }
  },
  {
    id: 'INJ-POS-EVAL-TAINT-PHP', category: 'Injection',
    description: 'eval() of $_POST is detected as code injection',
    filePath: 'admin/eval.php',
    content: '<?php\neval($_POST[\'code\']);\n',
    expect: { kind: 'DETECT', cwes: ['CWE-94'], minSeverity: 'HIGH' }
  },
  {
    id: 'INJ-NEG-CONST-EVAL-JS', category: 'Injection',
    description: 'eval of a constant string literal has no attacker input',
    filePath: 'src/legacy.js',
    content: 'const two = eval("1 + 1");\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-94', 'CWE-78'] }
  },
  {
    id: 'INJ-POS-TAINT-EVAL-JS', category: 'Injection',
    description: 'JS eval of location.hash is detected at HIGH',
    filePath: 'src/dyn.js',
    content: 'eval(location.hash.slice(1));\n',
    expect: { kind: 'DETECT', cwes: ['CWE-94'], minSeverity: 'HIGH' }
  },
  {
    id: 'INJ-POS-VAR-EVAL-JS-CANDIDATE', category: 'Injection',
    description: 'JS eval of an untraced variable is a candidate, not a HIGH confirmed injection',
    filePath: 'src/dyn.js',
    content: 'function run(code) {\n  return eval(code);\n}\n',
    expect: { kind: 'DETECT', cwes: ['CWE-94'], findingClass: 'PATTERN_CANDIDATE' }
  },
  {
    id: 'INJ-POS-TAINT-OSSYSTEM-PY', category: 'Injection',
    description: 'os.system with request-derived concatenation is detected',
    filePath: 'app/views.py',
    content: 'import os\nos.system("ls " + request.args.get("d"))\n',
    expect: { kind: 'DETECT', cwes: ['CWE-78'], minSeverity: 'HIGH' }
  },
  {
    id: 'INJ-NEG-CONST-OSSYSTEM-PY', category: 'Injection',
    description: 'os.system with a constant command is not injection',
    filePath: 'app/maintenance.py',
    content: 'import os\nos.system("clear")\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-78', 'CWE-94'] }
  },
  {
    id: 'INJ-NEG-SQL-PARAM-PY', reviewerRef: 'GT-10', category: 'Injection',
    description: 'Parameterized SQL (psycopg-style %s with bound args) is not SQLi',
    filePath: 'app/db.py',
    content: 'cursor.execute("SELECT * FROM users WHERE id = %s", (uid,))\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-89'] }
  },
  {
    id: 'INJ-NEG-SQL-PARAM-JS', reviewerRef: 'GT-10', category: 'Injection',
    description: 'Parameterized SQL (? placeholder) is not SQLi',
    filePath: 'src/db.js',
    content: 'db.query("SELECT * FROM users WHERE id = ?", [id], cb);\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-89'] }
  },
  {
    id: 'INJ-NEG-SQL-PARAM-PHP', reviewerRef: 'GT-10', category: 'Injection',
    description: 'PDO prepared statement with named bind is not SQLi',
    filePath: 'app/users.php',
    content: '<?php\n$stmt = $pdo->prepare("SELECT * FROM users WHERE id = :id");\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-89'] }
  },
  {
    id: 'INJ-POS-SQL-CONCAT-JS', reviewerRef: 'GT-11', category: 'Injection',
    description: 'String-concatenated SQL with request param is detected',
    filePath: 'src/users.js',
    content: 'db.query("SELECT * FROM users WHERE id = \'" + req.params.id + "\'", cb);\n',
    expect: { kind: 'DETECT', cwes: ['CWE-89'] }
  },
  {
    id: 'INJ-POS-SQL-PCT-PY', reviewerRef: 'GT-11', category: 'Injection',
    description: 'Python % string-formatting SQL is detected',
    filePath: 'app/users.py',
    content: 'cursor.execute("SELECT * FROM users WHERE id = \'%s\'" % uid)\n',
    expect: { kind: 'DETECT', cwes: ['CWE-89'] }
  },
  {
    id: 'INJ-POS-SQL-CONCAT-PHP', reviewerRef: 'GT-11', category: 'Injection',
    description: 'PHP dot-concatenated $_GET in mysqli_query is detected',
    filePath: 'app/users.php',
    content: '<?php\n$r = mysqli_query($c, "SELECT * FROM users WHERE id = " . $_GET[\'id\']);\n',
    expect: { kind: 'DETECT', cwes: ['CWE-89'] }
  },
  {
    id: 'INJ-POS-SQL-FSTRING-PY', reviewerRef: 'GT-TP-007', category: 'Injection',
    description: 'Python f-string SQL with single-quoted interpolated variable is detected',
    filePath: 'lab_app.py',
    content: 'rows = db.execute(f"SELECT id, tenant, item, amount FROM orders WHERE tenant = \'{t}\'").fetchall()\n',
    expect: { kind: 'DETECT', cwes: ['CWE-89'], findingClass: 'PATTERN_CANDIDATE' }
  },
  {
    id: 'INJ-NEG-SQL-PARAM-SQLITE-PY', reviewerRef: 'GT-TN-006', category: 'Injection',
    description: 'Python SQLite parameterized query (? placeholder) is not SQLi',
    filePath: 'lab_app.py',
    content: 'rows = db.execute("SELECT id, tenant, item, amount FROM orders WHERE tenant = ?", (t,)).fetchall()\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-89'] }
  },
  // ---- Browser security ------------------------------------------------------------------------------------
  {
    id: 'XSS-NEG-CONST-INNERHTML', reviewerRef: 'GT-04', category: 'Browser security',
    description: 'Constant string assigned to innerHTML (DVWA) is not XSS',
    filePath: 'vulnerabilities/xss_r/source/low.js',
    content: "user_info.innerHTML = 'User details: unknown user';\n",
    expect: { kind: 'NO_FINDING', cwes: ['CWE-79'] }
  },
  {
    id: 'XSS-POS-TAINT-INNERHTML', reviewerRef: 'GT-05', category: 'Browser security',
    description: 'location.hash assigned to innerHTML is detected',
    filePath: 'static/app.js',
    content: 'el.innerHTML = location.hash;\n',
    expect: { kind: 'DETECT', cwes: ['CWE-79'], findingClass: 'SAME_LINE_TAINT_SOURCE' }
  },
  {
    id: 'XSS-NEG-GUARDED-INNERHTML', reviewerRef: 'GT-06', category: 'Browser security',
    description: 'DOMPurify-sanitized value assigned to innerHTML is a guarded sink',
    filePath: 'static/app.js',
    content: 'el.innerHTML = DOMPurify.sanitize(location.hash);\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-79'] }
  },
  {
    id: 'XSS-NEG-CONST-TEMPLATE-PY', category: 'Browser security',
    description: 'render_template_string with an inert literal template',
    filePath: 'app/views.py',
    content: 'return render_template_string("<p>hello</p>")\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-79'] }
  },
  {
    id: 'XSS-POS-VAR-TEMPLATE-PY', category: 'Browser security',
    description: 'render_template_string with a variable template is a candidate',
    filePath: 'app/views.py',
    content: 'return render_template_string(user_template)\n',
    expect: { kind: 'DETECT', cwes: ['CWE-79'] }
  },
  // ---- Secrets ---------------------------------------------------------------------------------------------
  {
    id: 'SEC-NEG-MASKED', reviewerRef: 'GT-07', category: 'Secrets',
    description: 'Masked password placeholder is not a hardcoded secret',
    filePath: 'application/models/user_model.php',
    content: '<?php\n$row->password = "********";\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-798'] }
  },
  {
    id: 'SEC-NEG-SQL-VARIABLE', reviewerRef: 'GT-08', category: 'Secrets',
    description: 'SQL column assigned a PHP variable is not a hardcoded secret',
    filePath: 'vulnerabilities/csrf/source/low.php',
    content: '<?php\n$q = "UPDATE users SET password = \'$pass_new\' WHERE user = \'admin\';";\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-798'] }
  },
  {
    id: 'SEC-POS-FIXTURE', reviewerRef: 'GT-09', category: 'Secrets',
    description: 'Credential literal in a fixtures path is detected and classified as fixture credential',
    filePath: 'tests/fixtures/settings.py',
    content: 'DB_PASSWORD = "Tr0ub4dor&3xyz"\n',
    expect: { kind: 'DETECT', cwes: ['CWE-798'], findingClass: 'FIXTURE_CREDENTIAL' }
  },
  {
    id: 'SEC-POS-REAL-LITERAL', category: 'Secrets',
    description: 'Credential literal in application config is detected as a candidate',
    filePath: 'config/settings.py',
    content: 'API_KEY = "k9f8s7d6f5g4h3j2"\n',
    expect: { kind: 'DETECT', cwes: ['CWE-798'], findingClass: 'PATTERN_CANDIDATE', minSeverity: 'HIGH' }
  },
  {
    id: 'SEC-NEG-ENV', category: 'Secrets',
    description: 'Value read from the environment is not a literal secret',
    filePath: 'config/settings.py',
    content: 'password = os.environ["DB_PASSWORD"]\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-798'] }
  },
  {
    id: 'SEC-NEG-PLACEHOLDER-WORD', category: 'Secrets',
    description: 'Documented placeholder word is not a secret',
    filePath: 'config/form.js',
    content: 'const labels = { password: "password" };\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-798'] }
  },
  // ---- Server-side security --------------------------------------------------------------------------------
  {
    id: 'SRV-POS-PICKLE', category: 'Server-side security',
    description: 'pickle.loads of request data is detected',
    filePath: 'app/api.py',
    content: 'data = pickle.loads(request.data)\n',
    expect: { kind: 'DETECT', cwes: ['CWE-502'] }
  },
  {
    id: 'SRV-NEG-YAML-SAFELOADER', category: 'Server-side security',
    description: 'yaml.load with SafeLoader is not unsafe deserialization',
    filePath: 'app/config.py',
    content: 'cfg = yaml.load(f, Loader=yaml.SafeLoader)\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-502'] }
  },
  {
    id: 'SRV-POS-YAML-UNSAFE', category: 'Server-side security',
    description: 'yaml.load without a safe loader is detected',
    filePath: 'app/config.py',
    content: 'cfg = yaml.load(f)\n',
    expect: { kind: 'DETECT', cwes: ['CWE-502'] }
  },
  {
    id: 'SRV-POS-PATH-TAINT', category: 'Server-side security',
    description: 'fs.readFile with request-controlled path is detected',
    filePath: 'src/files.js',
    content: 'fs.readFile(req.query.file, cb);\n',
    expect: { kind: 'DETECT', cwes: ['CWE-22'] }
  },
  {
    id: 'SRV-NEG-PATH-CONST', category: 'Server-side security',
    description: 'fs.readFile of a constant path is not path traversal',
    filePath: 'src/files.js',
    content: "fs.readFile('/etc/app/config.json', cb);\n",
    expect: { kind: 'NO_FINDING', cwes: ['CWE-22'] }
  },
  // ---- Supply chain ----------------------------------------------------------------------------------------
  {
    id: 'SCA-POS-LODASH-VULN', reviewerRef: 'GT-13', category: 'Supply chain',
    description: 'Known-vulnerable lodash version is matched with an advisory reference',
    filePath: 'package.json',
    content: '{\n  "name": "demo",\n  "dependencies": {\n    "lodash": "4.17.15"\n  }\n}\n',
    expect: { kind: 'DETECT_DEPENDENCY', dependency: 'lodash' }
  },
  {
    id: 'SCA-NEG-LODASH-FIXED', reviewerRef: 'GT-13', category: 'Supply chain',
    description: 'Patched lodash version has no advisory finding',
    filePath: 'package.json',
    content: '{\n  "name": "demo",\n  "dependencies": {\n    "lodash": "4.17.21"\n  }\n}\n',
    expect: { kind: 'NO_DEPENDENCY_FINDING', dependency: 'lodash' }
  },
  {
    id: 'SCA-POS-UNPINNED-POLICY', reviewerRef: 'GT-12', category: 'Supply chain',
    description: 'Unpinned dependency is reported as a policy observation (CWE-1104), not a vulnerability',
    filePath: 'requirements.txt',
    content: 'flask\n',
    expect: { kind: 'DETECT', cwes: ['CWE-1104'], findingClass: 'DEPENDENCY_POLICY_OBSERVATION' }
  },
  {
    id: 'SCA-NEG-UNPINNED-NOT-CVE', reviewerRef: 'GT-12', category: 'Supply chain',
    description: 'Unpinned dependency must not be reported as a known-vulnerable component (CWE-1395 + advisory)',
    filePath: 'requirements.txt',
    content: 'flask\n',
    expect: { kind: 'NO_DEPENDENCY_FINDING', dependency: 'flask' }
  },
  {
    id: 'SCA-POS-FLASK-2.3.1', category: 'Supply chain',
    description: 'flask==2.3.1 is inside the verified affected range (>=2.3.0,<2.3.2)',
    filePath: 'requirements.txt',
    content: 'flask==2.3.1\n',
    expect: { kind: 'DETECT_DEPENDENCY', dependency: 'flask' }
  },
  {
    id: 'SCA-NEG-FLASK-2.3.2', category: 'Supply chain',
    description: 'flask==2.3.2 is the fixed release',
    filePath: 'requirements.txt',
    content: 'flask==2.3.2\n',
    expect: { kind: 'NO_DEPENDENCY_FINDING', dependency: 'flask' }
  },
  {
    id: 'SCA-POS-JWT-8.5.1', category: 'Supply chain',
    description: 'jsonwebtoken 8.5.1 is affected (fixed 9.0.0)',
    filePath: 'package.json',
    content: '{\n  "dependencies": {\n    "jsonwebtoken": "8.5.1"\n  }\n}\n',
    expect: { kind: 'DETECT_DEPENDENCY', dependency: 'jsonwebtoken' }
  },
  {
    id: 'SCA-NEG-JWT-9', category: 'Supply chain',
    description: 'jsonwebtoken 9.0.2 is not affected',
    filePath: 'package.json',
    content: '{\n  "dependencies": {\n    "jsonwebtoken": "9.0.2"\n  }\n}\n',
    expect: { kind: 'NO_DEPENDENCY_FINDING', dependency: 'jsonwebtoken' }
  },
  {
    id: 'SCA-NEG-MAVEN-HEURISTIC', category: 'Supply chain',
    description: 'Maven version-branch heuristic (log4j-core 2.20.0, a patched release) is not a vulnerable-component claim',
    filePath: 'pom.xml',
    content:
      '<project><dependencies><dependency><groupId>org.apache.logging.log4j</groupId><artifactId>log4j-core</artifactId><version>2.20.0</version></dependency></dependencies></project>\n',
    expect: { kind: 'NO_DEPENDENCY_FINDING', dependency: 'log4j-core' }
  },
  // ---- Cloud security (container config) -------------------------------------------------------------------
  {
    id: 'IAC-POS-USER-ROOT', category: 'Cloud security',
    description: 'Dockerfile running as root is flagged',
    filePath: 'Dockerfile',
    content: 'FROM node:20.11.1\nUSER root\n',
    expect: { kind: 'DETECT', cwes: ['CWE-250'] }
  },
  {
    id: 'IAC-NEG-USER-APP', category: 'Cloud security',
    description: 'Dockerfile running as non-root with pinned base is not flagged',
    filePath: 'Dockerfile',
    content: 'FROM node:20.11.1\nUSER app\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-250'] }
  },
  // ---- Empty input -----------------------------------------------------------------------------------------
  {
    id: 'EMPTY-FILE', reviewerRef: 'GT-14', category: 'Injection',
    description: 'Empty file yields no findings (file-level only; repository-level empty repo is NOT covered here)',
    filePath: 'src/empty.js',
    content: '',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-78', 'CWE-94', 'CWE-89', 'CWE-79', 'CWE-798'] }
  },
  // ---- Dataflow, Interprocedural & Guard Dominance (TP227-A19 & TP227-A20) ---------------------------------
  {
    id: 'DF-POS-JS-DEFUSE-SQLI', category: 'Injection',
    description: 'JS intraprocedural def-use variable propagation from req.query to db.query SQLi',
    filePath: 'src/orders.js',
    content: 'function getOrder(req, db) {\n  const { tenant } = req.query;\n  const q = `SELECT * FROM orders WHERE tenant = \'${tenant}\'`;\n  return db.query(q);\n}\n',
    expect: { kind: 'DETECT', cwes: ['CWE-89'], findingClass: 'DATAFLOW_TAINT_CONFIRMED', minSeverity: 'HIGH' }
  },
  {
    id: 'DF-NEG-JS-REASSIGN-KILL-SQLI', category: 'Injection',
    description: 'JS variable reassigned to a constant literal kills taint before db.query',
    filePath: 'src/orders.js',
    content: 'function getSafeOrder(req, db) {\n  let t = req.query.tenant;\n  t = "tenant_alpha";\n  return db.query("SELECT * FROM orders WHERE tenant = \'" + t + "\'");\n}\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-89'] }
  },
  {
    id: 'DF-NEG-JS-PARSEINT-SANITIZE-SQLI', category: 'Injection',
    description: 'JS parseInt coercion kills taint before SQL sink',
    filePath: 'src/orders.js',
    content: 'function getById(req, db) {\n  const id = parseInt(req.params.id, 10);\n  return db.query("SELECT * FROM orders WHERE id = " + id);\n}\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-89'] }
  },
  {
    id: 'DF-POS-JS-INTERPROC-SQLI', category: 'Injection',
    description: 'JS interprocedural call passes tainted argument from controller into helper db.query sink',
    filePath: 'src/repo.js',
    content: 'function runSql(db, rawId) {\n  return db.query("SELECT * FROM users WHERE id = \'" + rawId + "\'");\n}\nfunction handler(req, db) {\n  const uid = req.query.id;\n  return runSql(db, uid);\n}\n',
    expect: { kind: 'DETECT', cwes: ['CWE-89'], findingClass: 'INTERPROCEDURAL_TAINT_CONFIRMED', minSeverity: 'HIGH' }
  },
  {
    id: 'DF-POS-JS-INTERPROC-RETURN-CMD', category: 'Injection',
    description: 'JS interprocedural return-value taint from helper function flows into child_process.exec',
    filePath: 'src/runner.js',
    content: 'const cp = require("child_process");\nfunction readHost(req) {\n  return req.query.host;\n}\nfunction pingHost(req) {\n  const h = readHost(req);\n  cp.exec("ping -c 1 " + h);\n}\n',
    expect: { kind: 'DETECT', cwes: ['CWE-78'], findingClass: 'INTERPROCEDURAL_TAINT_CONFIRMED', minSeverity: 'HIGH' }
  },
  {
    id: 'DF-NEG-JS-EARLY-RETURN-GUARD-CMD', category: 'Injection',
    description: 'JS dominating early-return allowlist guard prevents tainted exec call',
    filePath: 'src/runner.js',
    content: 'const ALLOWED = ["alpha", "beta"];\nfunction runTask(req) {\n  const target = req.query.target;\n  if (!ALLOWED.includes(target)) {\n    return;\n  }\n  exec("ping " + target);\n}\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-78'] }
  },
  {
    id: 'DF-NEG-JS-DOMINATING-IF-GUARD-SQLI', category: 'Injection',
    description: 'JS positive allowlist check dominates inner SQL sink',
    filePath: 'src/orders.js',
    content: 'const ALLOWED = ["asc", "desc"];\nfunction listOrders(req, db) {\n  const dir = req.query.dir;\n  if (ALLOWED.includes(dir)) {\n    db.query("SELECT * FROM orders ORDER BY id " + dir);\n  }\n}\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-89'] }
  },
  {
    id: 'DF-POS-JS-NONDOM-SINGLE-BRANCH-XSS', category: 'Browser security',
    description: 'JS non-dominating single-branch sanitization leaves XSS path exploitable after join',
    filePath: 'src/view.js',
    content: 'function renderName(el, req) {\n  let name = req.query.name;\n  if (req.query.safeMode) {\n    name = DOMPurify.sanitize(name);\n  }\n  el.innerHTML = name;\n}\n',
    expect: { kind: 'DETECT', cwes: ['CWE-79'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'DF-NEG-JS-BOTH-BRANCH-SANITIZED-XSS', category: 'Browser security',
    description: 'JS both-branch sanitization makes variable clean after join',
    filePath: 'src/view.js',
    content: 'function renderSafe(el, req) {\n  let name = req.query.name;\n  if (req.query.safeMode) {\n    name = DOMPurify.sanitize(name);\n  } else {\n    name = "guest";\n  }\n  el.innerHTML = name;\n}\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-79'] }
  },
  {
    id: 'DF-NEG-JS-DEAD-BRANCH-EVAL', category: 'Injection',
    description: 'JS unreachable dead branch if (false) suppresses eval sink',
    filePath: 'src/dead.js',
    content: 'function debugOnly(req) {\n  if (false) {\n    eval(req.query.code);\n  }\n}\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-94'] }
  },
  {
    id: 'DF-POS-PY-LABAPP-SQLI', category: 'Injection',
    description: 'Python multi-line parse_qs def-use flow into db.execute f-string SQLi (lab_app pattern)',
    filePath: 'lab_app_orders.py',
    content: 'from urllib.parse import parse_qs\ndef handle_orders(query, db):\n    qs = parse_qs(query)\n    t = qs.get("tenant", ["tenant_alpha"])[0]\n    sql = f"SELECT id, tenant FROM orders WHERE tenant = \'{t}\'"\n    return db.execute(sql).fetchall()\n',
    expect: { kind: 'DETECT', cwes: ['CWE-89'], findingClass: 'DATAFLOW_TAINT_CONFIRMED', minSeverity: 'HIGH' }
  },
  {
    id: 'DF-NEG-PY-EARLY-RETURN-GUARD-SQLI', category: 'Injection',
    description: 'Python dominating early-return allowlist guard suppresses SQLi',
    filePath: 'app/safe_orders.py',
    content: 'ALLOWED = {"tenant_alpha", "tenant_beta"}\ndef handle_orders(request, db):\n    t = request.args.get("tenant", "tenant_alpha")\n    if t not in ALLOWED:\n        return None\n    return db.execute(f"SELECT id FROM orders WHERE tenant = \'{t}\'")\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-89'] }
  },
  {
    id: 'DF-POS-PY-INTERPROC-CMDI', category: 'Injection',
    description: 'Python interprocedural flow passes request param into helper running os.system',
    filePath: 'app/tools.py',
    content: 'import os\ndef run_ping(host):\n    os.system("ping -c 1 " + host)\ndef endpoint(request):\n    h = request.args.get("host")\n    run_ping(h)\n',
    expect: { kind: 'DETECT', cwes: ['CWE-78'], findingClass: 'INTERPROCEDURAL_TAINT_CONFIRMED', minSeverity: 'HIGH' }
  },
  {
    id: 'DF-POS-PHP-DEFUSE-SQLI', category: 'Injection',
    description: 'PHP multi-line $_GET assignment flows into mysqli_query SQLi',
    filePath: 'app/orders.php',
    content: '<?php\n$id = $_GET[\'id\'];\n$sql = "SELECT * FROM orders WHERE id = \'" . $id . "\'";\nmysqli_query($conn, $sql);\n',
    expect: { kind: 'DETECT', cwes: ['CWE-89'], findingClass: 'DATAFLOW_TAINT_CONFIRMED', minSeverity: 'HIGH' }
  },
  {
    id: 'DF-NEG-PHP-INTVAL-KILL-SQLI', category: 'Injection',
    description: 'PHP intval() kills taint before mysqli_query',
    filePath: 'app/orders.php',
    content: '<?php\n$id = intval($_GET[\'id\']);\n$sql = "SELECT * FROM orders WHERE id = " . $id;\nmysqli_query($conn, $sql);\n',
    expect: { kind: 'NO_FINDING', cwes: ['CWE-89'] }
  },
  {
    id: 'DF-POS-PHP-NONDOM-GUARD-CMD', category: 'Injection',
    description: 'PHP non-dominating single-branch escapeshellarg still leaves OS command injection reachable',
    filePath: 'app/ping.php',
    content: '<?php\n$ip = $_GET[\'ip\'];\nif (isset($_GET[\'strict\'])) {\n  $ip = escapeshellarg($ip);\n}\nshell_exec("ping -c 1 " . $ip);\n',
    expect: { kind: 'DETECT', cwes: ['CWE-78'], findingClass: 'DATAFLOW_TAINT_CONFIRMED', minSeverity: 'HIGH' }
  }
]

export interface GtCaseResult {
  id: string
  category: GtCategory
  reviewerRef?: string
  polarity: 'POSITIVE' | 'NEGATIVE'
  outcome: 'TP' | 'FN' | 'TN' | 'FP'
  detail: string
}

function evaluate(c: GtCase): GtCaseResult {
  const findings = analyzeFileContent(c.filePath, c.content, {
    repositoryUrl: 'https://github.com/ground-truth/fixtures',
    commitSha: '0'.repeat(40),
    xtrikeJobId: 'GT'
  })
  const ex = c.expect
  if (ex.kind === 'DETECT') {
    const hit = findings.find(
      (f) =>
        ex.cwes.includes(f.cwe_id) &&
        (!ex.findingClass || f.finding_class === ex.findingClass) &&
        (!ex.minSeverity || SEV_ORDER[f.severity] >= SEV_ORDER[ex.minSeverity])
    )
    return {
      id: c.id, category: c.category, reviewerRef: c.reviewerRef, polarity: 'POSITIVE',
      outcome: hit ? 'TP' : 'FN',
      detail: hit
        ? `${hit.cwe_id} ${hit.severity}/${hit.confidence} ${hit.finding_class ?? ''}`.trim()
        : `expected ${ex.cwes.join('|')}${ex.findingClass ? ' class=' + ex.findingClass : ''}${ex.minSeverity ? ' >=' + ex.minSeverity : ''}; got [${findings.map((f) => `${f.cwe_id}/${f.severity}/${f.finding_class}`).join(', ')}]`
    }
  }
  if (ex.kind === 'NO_FINDING') {
    const bad = findings.filter((f) => ex.cwes.includes(f.cwe_id))
    return {
      id: c.id, category: c.category, reviewerRef: c.reviewerRef, polarity: 'NEGATIVE',
      outcome: bad.length === 0 ? 'TN' : 'FP',
      detail: bad.length === 0 ? 'no finding for guarded CWE(s)' : `unexpected ${bad.map((f) => `${f.cwe_id}/${f.severity}`).join(', ')}`
    }
  }
  if (ex.kind === 'DETECT_DEPENDENCY') {
    const hit = findings.find(
      (f) => f.dependency_name === ex.dependency && f.cwe_id === 'CWE-1395' && /^(CVE|GHSA)-/.test(f.advisory_ref ?? '')
    )
    return {
      id: c.id, category: c.category, reviewerRef: c.reviewerRef, polarity: 'POSITIVE',
      outcome: hit ? 'TP' : 'FN',
      detail: hit ? `${hit.dependency_name}@${hit.installed_version} -> ${hit.advisory_ref}` : `no advisory finding for ${ex.dependency}`
    }
  }
  const bad = findings.filter(
    (f) => f.dependency_name === ex.dependency && f.cwe_id === 'CWE-1395' && /^(CVE|GHSA)-/.test(f.advisory_ref ?? '')
  )
  return {
    id: c.id, category: c.category, reviewerRef: c.reviewerRef, polarity: 'NEGATIVE',
    outcome: bad.length === 0 ? 'TN' : 'FP',
    detail: bad.length === 0 ? 'no advisory finding' : `unexpected advisory ${bad.map((f) => f.advisory_ref).join(',')}`
  }
}

export interface GtCategoryTally {
  tp: number
  tn: number
  fp: number
  fn: number
}

export function runGroundTruthSuite(): {
  cases: GtCaseResult[]
  byCategory: Record<string, GtCategoryTally>
  totals: GtCategoryTally
} {
  const cases = GROUND_TRUTH_CASES.map(evaluate)
  const byCategory: Record<string, GtCategoryTally> = {}
  const totals: GtCategoryTally = { tp: 0, tn: 0, fp: 0, fn: 0 }
  for (const r of cases) {
    const t = (byCategory[r.category] ??= { tp: 0, tn: 0, fp: 0, fn: 0 })
    const k = r.outcome.toLowerCase() as keyof GtCategoryTally
    t[k]++
    totals[k]++
  }
  return { cases, byCategory, totals }
}
