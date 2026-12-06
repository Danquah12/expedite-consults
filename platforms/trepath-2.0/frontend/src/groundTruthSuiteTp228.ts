/**
 * TP228 regression fixtures for the additional vulnerability families (SSRF, open redirect, XPath/LDAP injection, XXE,
 * trust boundary, cryptography, authentication, authorization, API security, business logic/concurrency, AI security,
 * secret classification, multi-language misuse rules). All fixtures are synthetic and were written independently of any
 * external benchmark.
 */
import type { GtCase } from './groundTruthSuite.js'

export const GROUND_TRUTH_CASES_TP228: GtCase[] = [
  // ---- SSRF / open redirect ---------------------------------------------------------------------------------
  {
    id: 'T228-POS-SSRF-REQUESTS', category: 'Server-side security', description: 'Attacker-controlled URL fetched server-side',
    filePath: 'web/fetch.py',
    content: `import requests\ndef fetch(request):\n    u = request.args.get('u')\n    return requests.get(u).text\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-918'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-NEG-SSRF-CONSTANT-URL', category: 'Server-side security', description: 'Constant URL is not SSRF',
    filePath: 'web/fetch.py',
    content: `import requests\ndef fetch(request):\n    return requests.get('https://api.example.com/v1/status').text\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-918'] }
  },
  {
    id: 'T228-NEG-SSRF-HOST-ALLOWLIST', category: 'Server-side security', description: 'Parsed host checked against an allowlist before the request',
    filePath: 'web/fetch.py',
    content: `import requests\nfrom urllib.parse import urlparse\ndef fetch(request):\n    u = request.args.get('u')\n    p = urlparse(u)\n    if p.netloc not in ['api.example.com']:\n        return 'blocked'\n    return requests.get(u).text\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-918'] }
  },
  {
    id: 'T228-POS-OPEN-REDIRECT', category: 'Server-side security', description: 'Redirect target taken from the request',
    filePath: 'web/nav.py',
    content: `from flask import redirect\n@app.route('/go')\ndef go():\n    return redirect(request.args.get('next'))\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-601'] }
  },
  {
    id: 'T228-NEG-OPEN-REDIRECT-ALLOWLIST', category: 'Server-side security', description: 'Redirect host validated against an allowlist',
    filePath: 'web/nav.py',
    content: `from flask import redirect\nfrom urllib.parse import urlparse\n@app.route('/go')\ndef go():\n    nxt = request.args.get('next')\n    u = urlparse(nxt)\n    if u.netloc not in ['example.com']:\n        return 'bad'\n    return redirect(nxt)\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-601'] }
  },
  // ---- XPath / LDAP / XXE / trust boundary ------------------------------------------------------------------
  {
    id: 'T228-POS-XPATH', category: 'Injection', description: 'Request value concatenated into an XPath expression',
    filePath: 'web/x.py',
    content: `import lxml.etree\ndef find(request, root):\n    v = request.args.get('id')\n    q = f"/emp[@id='{v}']"\n    return lxml.etree.XPath(q)(root)\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-643'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-NEG-XPATH-QUOTE-ESCAPED', category: 'Injection', description: 'Quote characters neutralised before use in a quoted XPath predicate',
    filePath: 'web/x.py',
    content: `import lxml.etree\ndef find(request, root):\n    v = request.args.get('id')\n    safe = v.replace("'", "&apos;")\n    q = f"/emp[@id='{safe}']"\n    return lxml.etree.XPath(q)(root)\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-643'] }
  },
  {
    id: 'T228-POS-LDAP', category: 'Injection', description: 'Request value concatenated into an LDAP filter',
    filePath: 'web/l.py',
    content: `import ldap3\ndef lookup(request, conn):\n    uid = request.args.get('uid')\n    flt = f'(&(objectclass=person)(uid={uid}))'\n    conn.search('ou=users,dc=x', flt)\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-90'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-NEG-LDAP-ESCAPED', category: 'Injection', description: 'LDAP filter value escaped',
    filePath: 'web/l.py',
    content: `import ldap3\nfrom ldap3.utils.conv import escape_filter_chars\ndef lookup(request, conn):\n    uid = escape_filter_chars(request.args.get('uid'))\n    flt = f'(&(objectclass=person)(uid={uid}))'\n    conn.search('ou=users,dc=x', flt)\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-90'] }
  },
  {
    id: 'T228-POS-XXE', category: 'Server-side security', description: 'Parser with entity resolution enabled parses request data',
    filePath: 'web/xml.py',
    content: `import lxml.etree\ndef parse(request):\n    body = request.get_data()\n    parser = lxml.etree.XMLParser(resolve_entities=True)\n    return lxml.etree.fromstring(body, parser)\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-611'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-NEG-XXE-ENTITIES-OFF', category: 'Server-side security', description: 'Parser with entity resolution disabled',
    filePath: 'web/xml.py',
    content: `import lxml.etree\ndef parse(request):\n    body = request.get_data()\n    parser = lxml.etree.XMLParser(resolve_entities=False)\n    return lxml.etree.fromstring(body, parser)\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-611'] }
  },
  {
    id: 'T228-POS-TRUST-BOUNDARY', category: 'Server-side security', description: 'Request data chooses the session key',
    filePath: 'web/s.py',
    content: `import flask\ndef store(request):\n    k = request.args.get('k')\n    flask.session[k] = '1'\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-501'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-NEG-TRUST-BOUNDARY-FIXED-KEY', category: 'Server-side security', description: 'Constant session key and constant value',
    filePath: 'web/s.py',
    content: `import flask\ndef store(request):\n    flask.session['seen'] = '1'\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-501'] }
  },
  // ---- Cryptography ----------------------------------------------------------------------------------------
  {
    id: 'T228-POS-WEAK-HASH-MD5', category: 'Cryptography', description: 'MD5 used to hash a password',
    filePath: 'auth/h.py',
    content: `import hashlib\ndef h(pw):\n    return hashlib.md5(pw.encode()).hexdigest()\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-328'] }
  },
  {
    id: 'T228-POS-WEAK-HASH-NEW-SHA1', category: 'Cryptography', description: 'hashlib.new selects sha1',
    filePath: 'auth/h.py',
    content: `import hashlib\ndef h(pw):\n    alg = 'sha1'\n    m = hashlib.new(alg)\n    m.update(pw)\n    return m.digest()\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-328'] }
  },
  {
    id: 'T228-NEG-STRONG-HASH', category: 'Cryptography', description: 'SHA-256 is acceptable',
    filePath: 'auth/h.py',
    content: `import hashlib\ndef h(pw):\n    return hashlib.sha256(pw.encode()).hexdigest()\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-328'] }
  },
  {
    id: 'T228-NEG-MD5-NOT-FOR-SECURITY', category: 'Cryptography', description: 'MD5 explicitly flagged usedforsecurity=False (cache key)',
    filePath: 'auth/h.py',
    content: `import hashlib\ndef key(s):\n    return hashlib.md5(s, usedforsecurity=False).hexdigest()\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-328'] }
  },
  {
    id: 'T228-POS-ECB-MODE', category: 'Cryptography', description: 'AES in ECB mode',
    filePath: 'crypto/c.py',
    content: `from Crypto.Cipher import AES\ndef enc(key, data):\n    return AES.new(key, AES.MODE_ECB).encrypt(data)\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-327'] }
  },
  {
    id: 'T228-NEG-GCM-MODE', category: 'Cryptography', description: 'AES-GCM is acceptable',
    filePath: 'crypto/c.py',
    content: `from Crypto.Cipher import AES\ndef enc(key, nonce, data):\n    return AES.new(key, AES.MODE_GCM, nonce=nonce).encrypt(data)\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-327'] }
  },
  {
    id: 'T228-POS-WEAK-PRNG-TOKEN', category: 'Cryptography', description: 'Session token generated with random',
    filePath: 'auth/t.py',
    content: `import random\ndef issue(sessions, user):\n    token = str(random.getrandbits(64))\n    sessions[user] = token\n    return token\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-330'] }
  },
  {
    id: 'T228-NEG-CSPRNG-TOKEN', category: 'Cryptography', description: 'Session token generated with secrets',
    filePath: 'auth/t.py',
    content: `import secrets\ndef issue(sessions, user):\n    token = secrets.token_hex(32)\n    sessions[user] = token\n    return token\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-330'] }
  },
  {
    id: 'T228-NEG-PRNG-NONSECURITY', category: 'Cryptography', description: 'random used for a non-security shuffle',
    filePath: 'ui/shuffle.py',
    content: `import random\ndef order(items):\n    random.shuffle(items)\n    return items\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-330'] }
  },
  {
    id: 'T228-POS-TLS-VERIFY-OFF', category: 'Cryptography', description: 'requests with verify=False',
    filePath: 'net/c.py',
    content: `import requests\ndef get():\n    return requests.get('https://internal.example.com', verify=False)\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-295'] }
  },
  {
    id: 'T228-NEG-TLS-VERIFY-DEFAULT', category: 'Cryptography', description: 'requests with default verification',
    filePath: 'net/c.py',
    content: `import requests\ndef get():\n    return requests.get('https://internal.example.com')\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-295'] }
  },
  // ---- Authentication --------------------------------------------------------------------------------------
  {
    id: 'T228-POS-COOKIE-NO-SECURE', category: 'Authentication', description: 'Session cookie without Secure',
    filePath: 'auth/ck.py',
    content: `from flask import make_response\ndef login():\n    r = make_response('ok')\n    r.set_cookie('sid', 'abc', httponly=True)\n    return r\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-614'] }
  },
  {
    id: 'T228-NEG-COOKIE-SECURE', category: 'Authentication', description: 'Cookie with Secure and HttpOnly',
    filePath: 'auth/ck.py',
    content: `from flask import make_response\ndef login():\n    r = make_response('ok')\n    r.set_cookie('sid', 'abc', secure=True, httponly=True)\n    return r\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-614', 'CWE-1004'] }
  },
  {
    id: 'T228-POS-JWT-VERIFY-OFF', category: 'Authentication', description: 'JWT decoded without signature verification',
    filePath: 'auth/j.py',
    content: `import jwt\ndef who(tok):\n    return jwt.decode(tok, options={'verify_signature': False})\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-347'] }
  },
  {
    id: 'T228-NEG-JWT-VERIFIED', category: 'Authentication', description: 'JWT verified with a pinned algorithm',
    filePath: 'auth/j.py',
    content: `import jwt\ndef who(tok, key):\n    return jwt.decode(tok, key, algorithms=['HS256'])\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-347'] }
  },
  {
    id: 'T228-POS-HARDCODED-SECRET-KEY', category: 'Authentication', description: 'Flask secret key is a literal',
    filePath: 'app/cfg.py',
    content: `from flask import Flask\napp = Flask(__name__)\napp.secret_key = 'super-secret-literal-value'\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-798'] }
  },
  {
    id: 'T228-NEG-SECRET-KEY-FROM-ENV', category: 'Authentication', description: 'Flask secret key loaded from the environment',
    filePath: 'app/cfg.py',
    content: `import os\nfrom flask import Flask\napp = Flask(__name__)\napp.secret_key = os.environ['SECRET_KEY']\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-798'] }
  },
  {
    id: 'T228-POS-CSRF-DISABLED', category: 'Authentication', description: 'CSRF protection disabled globally',
    filePath: 'app/cfg.py',
    content: `from flask import Flask\napp = Flask(__name__)\napp.config['WTF_CSRF_ENABLED'] = False\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-352'] }
  },
  {
    id: 'T228-POS-ADMIN-ROUTE-NO-AUTH', category: 'Authentication', description: 'Administrative route with no authentication',
    filePath: 'app/admin.py',
    content: `@app.route('/admin/export')\ndef export_all():\n    return dump_everything()\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-306'] }
  },
  {
    id: 'T228-NEG-ADMIN-ROUTE-LOGIN-REQUIRED', category: 'Authentication', description: 'Administrative route protected by login_required',
    filePath: 'app/admin.py',
    content: `@app.route('/admin/export')\n@login_required\ndef export_all():\n    return dump_everything()\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-306'] }
  },
  // ---- Authorization / API security ------------------------------------------------------------------------
  {
    id: 'T228-POS-IDOR', category: 'Authorization', description: 'Object fetched by request-supplied id with no ownership check',
    filePath: 'api/docs.py',
    content: `@app.route('/doc')\ndef doc():\n    d = Doc.query.get(request.args.get('id'))\n    return d.body\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-639'] }
  },
  {
    id: 'T228-NEG-IDOR-OWNER-SCOPED', category: 'Authorization', description: 'Lookup scoped to the current user',
    filePath: 'api/docs.py',
    content: `@app.route('/doc')\n@login_required\ndef doc():\n    d = Doc.query.filter_by(id=request.args.get('id'), owner=current_user.id).first()\n    return d.body\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-639'] }
  },
  {
    id: 'T228-POS-MASS-ASSIGNMENT', category: 'API security', description: 'Request JSON expanded into a model constructor',
    filePath: 'api/users.py',
    content: `@app.route('/users', methods=['POST'])\n@login_required\ndef create():\n    u = User(**request.get_json())\n    return u.id\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-915'] }
  },
  {
    id: 'T228-NEG-EXPLICIT-FIELDS', category: 'API security', description: 'Explicit field mapping',
    filePath: 'api/users.py',
    content: `@app.route('/users', methods=['POST'])\n@login_required\ndef create():\n    data = request.get_json()\n    u = User(name=data['name'])\n    return u.id\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-915'] }
  },
  {
    id: 'T228-POS-CORS-WILDCARD-CREDENTIALS', category: 'API security', description: 'CORS allows all origins with credentials',
    filePath: 'api/cors.py',
    content: `from flask_cors import CORS\nCORS(app, origins='*', supports_credentials=True)\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-942'], minSeverity: 'HIGH' }
  },
  {
    id: 'T228-NEG-CORS-ALLOWLIST', category: 'API security', description: 'CORS limited to an explicit origin',
    filePath: 'api/cors.py',
    content: `from flask_cors import CORS\nCORS(app, origins=['https://app.example.com'], supports_credentials=True)\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-942'] }
  },
  // ---- Business logic / concurrency ------------------------------------------------------------------------
  {
    id: 'T228-POS-CLIENT-PRICE', category: 'Business logic', description: 'Order price taken from the request',
    filePath: 'shop/order.py',
    content: `@app.route('/buy', methods=['POST'])\n@login_required\ndef buy():\n    price = request.form.get('price')\n    return charge(price)\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-472'] }
  },
  {
    id: 'T228-NEG-SERVER-SIDE-PRICE', category: 'Business logic', description: 'Order price looked up server-side',
    filePath: 'shop/order.py',
    content: `@app.route('/buy', methods=['POST'])\n@login_required\ndef buy():\n    sku = request.form.get('sku')\n    price = lookup_price(sku)\n    return charge(price)\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-472'] }
  },
  {
    id: 'T228-POS-TOCTOU', category: 'Business logic', description: 'exists() check followed by open() on the same path',
    filePath: 'files/t.py',
    content: `import os\ndef read(path):\n    if os.path.exists(path):\n        return open(path).read()\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-367'] }
  },
  {
    id: 'T228-NEG-NO-CHECK-THEN-USE', category: 'Business logic', description: 'Direct open without a preceding check',
    filePath: 'files/t.py',
    content: `def read(path):\n    try:\n        return open(path).read()\n    except FileNotFoundError:\n        return ''\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-367'] }
  },
  // ---- AI security -----------------------------------------------------------------------------------------
  {
    id: 'T228-POS-LLM-OUTPUT-EVAL', category: 'AI security', description: 'Model response executed with eval (insecure output handling)',
    filePath: 'ai/agent.py',
    content: `import openai\nclient = openai.OpenAI()\ndef run(prompt):\n    r = client.chat.completions.create(model='m', messages=[{'role': 'user', 'content': prompt}])\n    return eval(r.choices[0].message.content)\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-94'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-NEG-LLM-OUTPUT-LITERAL-EVAL', category: 'AI security', description: 'Model response parsed with ast.literal_eval',
    filePath: 'ai/agent.py',
    content: `import ast\nimport openai\nclient = openai.OpenAI()\ndef run(prompt):\n    r = client.chat.completions.create(model='m', messages=[{'role': 'user', 'content': prompt}])\n    return ast.literal_eval(r.choices[0].message.content)\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-94'] }
  },
  {
    id: 'T228-POS-PROMPT-INJECTION-SYSTEM', category: 'AI security', description: 'Request data placed in the system prompt',
    filePath: 'ai/chat.py',
    content: `import openai\nclient = openai.OpenAI()\ndef chat(request):\n    persona = request.args.get('persona')\n    return client.chat.completions.create(model='m', messages=[{'role': 'system', 'content': f'You are {persona}'}, {'role': 'user', 'content': 'hi'}])\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-1427'] }
  },
  {
    id: 'T228-NEG-USER-CONTENT-IS-INTENDED', category: 'AI security', description: 'Request data in the user message of a fixed system prompt is the intended channel',
    filePath: 'ai/chat.py',
    content: `import openai\nclient = openai.OpenAI()\ndef chat(request):\n    q = request.args.get('q')\n    return client.chat.completions.create(model='m', messages=[{'role': 'system', 'content': 'You are a helpful assistant'}, {'role': 'user', 'content': q}])\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-1427'] }
  },
  {
    id: 'T228-POS-LLM-TOOL-SHELL', category: 'AI security', description: 'Agent tool passes the model-controlled argument to a shell',
    filePath: 'ai/tools.py',
    content: `import os\n@tool\ndef run_shell(cmd: str):\n    return os.system(cmd)\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-78'] }
  },
  // ---- Secrets: provider formats, contexts, documented suppression -----------------------------------------
  {
    id: 'T228-POS-AWS-KEY-FORMAT', category: 'Secrets', description: 'Literal matching the AWS access key id format',
    filePath: 'infra/deploy.py',
    content: `AWS_ACCESS_KEY_ID = "AKIAZ4ABCDEFGHIJKLMN"\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-798'], findingClass: 'PATTERN_CANDIDATE', minSeverity: 'HIGH' }
  },
  {
    id: 'T228-NEG-KEY-FROM-ENV', category: 'Secrets', description: 'Key read from the environment',
    filePath: 'infra/deploy.py',
    content: `import os\nAWS_ACCESS_KEY_ID = os.environ['AWS_ACCESS_KEY_ID']\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-798'] }
  },
  {
    id: 'T228-NEG-DOCUMENTED-SUPPRESSION', category: 'Secrets', description: 'Reviewed literal carrying an allowlist annotation',
    filePath: 'config/settings.py',
    content: `DB_PASSWORD = "Tr0ub4dor&3xyz"  # pragma: allowlist secret\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-798'] }
  },
  {
    id: 'T228-POS-DEV-CREDENTIAL-CONTEXT', category: 'Secrets', description: 'Credential literal in a development settings module is classified as development credential',
    filePath: 'config/settings_dev.py',
    content: `DB_PASSWORD = "devpassword9"\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-798'], findingClass: 'DEVELOPMENT_CREDENTIAL' }
  },
  // ---- Multi-language misuse rules -------------------------------------------------------------------------
  {
    id: 'T228-POS-JS-MD5', category: 'Cryptography', description: 'Node crypto md5',
    filePath: 'src/h.js', content: `const crypto = require('crypto');\nconst h = crypto.createHash('md5').update(pw).digest('hex');\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-328'] }
  },
  {
    id: 'T228-NEG-JS-SHA256', category: 'Cryptography', description: 'Node crypto sha256',
    filePath: 'src/h.js', content: `const crypto = require('crypto');\nconst h = crypto.createHash('sha256').update(pw).digest('hex');\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-328'] }
  },
  {
    id: 'T228-POS-JS-TLS-OFF', category: 'Cryptography', description: 'rejectUnauthorized false',
    filePath: 'src/c.js', content: `const agent = new https.Agent({ rejectUnauthorized: false });\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-295'] }
  },
  {
    id: 'T228-POS-JAVA-ECB', category: 'Cryptography', description: 'Java bare AES (ECB default)',
    filePath: 'src/C.java', content: `Cipher c = Cipher.getInstance("AES");\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-327'] }
  },
  {
    id: 'T228-NEG-JAVA-GCM', category: 'Cryptography', description: 'Java AES/GCM',
    filePath: 'src/C.java', content: `Cipher c = Cipher.getInstance("AES/GCM/NoPadding");\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-327'] }
  },
  {
    id: 'T228-POS-GO-INSECURE-SKIP-VERIFY', category: 'Cryptography', description: 'Go InsecureSkipVerify',
    filePath: 'main.go', content: `cfg := &tls.Config{InsecureSkipVerify: true}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-295'] }
  },
  {
    id: 'T228-POS-PHP-CURL-VERIFY-OFF', category: 'Cryptography', description: 'PHP cURL verification off',
    filePath: 'app/c.php', content: `<?php\ncurl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-295'] }
  },
  {
    id: 'T228-POS-JAVA-SQLI', category: 'Server-side security', description: 'Java: request parameter concatenated into Statement.executeQuery',
    filePath: 'src/T.java',
    content: `import javax.servlet.http.*;\nimport java.util.*;\npublic class T extends HttpServlet {\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String param = request.getParameter(\"p\");\n    java.sql.Statement st = conn.createStatement();\n    st.executeQuery(\"SELECT * FROM u WHERE n='\" + param + \"'\");\n  }\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-89'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-NEG-JAVA-SQLI-CONST-TERNARY', category: 'Server-side security', description: 'Java: constant-folded ternary selects the safe constant',
    filePath: 'src/T.java',
    content: `import javax.servlet.http.*;\nimport java.util.*;\npublic class T extends HttpServlet {\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String param = request.getParameter(\"p\");\n    String bar = (7 * 42) - 86 > 200 ? \"safe\" : param;\n    java.sql.Statement st = conn.createStatement();\n    st.executeQuery(\"SELECT * FROM u WHERE n='\" + bar + \"'\");\n  }\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-89'] }
  },
  {
    id: 'T228-POS-JAVA-LIST-INDEX', category: 'Server-side security', description: 'Java: list index selects the tainted element',
    filePath: 'src/T.java',
    content: `import javax.servlet.http.*;\nimport java.util.*;\npublic class T extends HttpServlet {\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String param = request.getParameter(\"p\");\n    List<String> l = new ArrayList<String>();\n    l.add(\"safe\"); l.add(param);\n    String bar = l.get(1);\n    response.getWriter().println(bar);\n  }\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-79'] }
  },
  {
    id: 'T228-NEG-JAVA-LIST-INDEX', category: 'Server-side security', description: 'Java: list index selects the constant element',
    filePath: 'src/T.java',
    content: `import javax.servlet.http.*;\nimport java.util.*;\npublic class T extends HttpServlet {\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String param = request.getParameter(\"p\");\n    List<String> l = new ArrayList<String>();\n    l.add(\"safe\"); l.add(param);\n    String bar = l.get(0);\n    response.getWriter().println(bar);\n  }\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-79'] }
  },
  {
    id: 'T228-POS-JAVA-MAP-KEY', category: 'Server-side security', description: 'Java: map key lookup returns the tainted value',
    filePath: 'src/T.java',
    content: `import javax.servlet.http.*;\nimport java.util.*;\npublic class T extends HttpServlet {\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String param = request.getParameter(\"p\");\n    Map<String,String> m = new HashMap<String,String>();\n    m.put(\"a\", \"x\"); m.put(\"b\", param);\n    response.getWriter().println(m.get(\"b\"));\n  }\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-79'] }
  },
  {
    id: 'T228-NEG-JAVA-MAP-KEY', category: 'Server-side security', description: 'Java: map key lookup returns the constant value',
    filePath: 'src/T.java',
    content: `import javax.servlet.http.*;\nimport java.util.*;\npublic class T extends HttpServlet {\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String param = request.getParameter(\"p\");\n    Map<String,String> m = new HashMap<String,String>();\n    m.put(\"a\", \"x\"); m.put(\"b\", param);\n    response.getWriter().println(m.get(\"a\"));\n  }\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-79'] }
  },
  {
    id: 'T228-POS-JAVA-CMDI', category: 'Server-side security', description: 'Java: request data reaches Runtime.exec',
    filePath: 'src/T.java',
    content: `import javax.servlet.http.*;\nimport java.util.*;\npublic class T extends HttpServlet {\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String param = request.getParameter(\"p\");\n    Runtime.getRuntime().exec(\"echo \" + param);\n  }\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-78'] }
  },
  {
    id: 'T228-NEG-JAVA-CMDI-SWITCH-CONST', category: 'Server-side security', description: 'Java: constant switch selector takes the constant branch',
    filePath: 'src/T.java',
    content: `import javax.servlet.http.*;\nimport java.util.*;\npublic class T extends HttpServlet {\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String param = request.getParameter(\"p\");\n    String sel = \"ABC\"; char c = sel.charAt(1);\n    String bar;\n    switch (c) { case 'A': bar = param; break; case 'B': bar = \"const\"; break; default: bar = param; }\n    Runtime.getRuntime().exec(\"echo \" + bar);\n  }\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-78'] }
  },
  {
    id: 'T228-POS-JAVA-XSS', category: 'Server-side security', description: 'Java: request parameter written to the response',
    filePath: 'src/T.java',
    content: `import javax.servlet.http.*;\nimport java.util.*;\npublic class T extends HttpServlet {\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String param = request.getParameter(\"p\");\n    response.getWriter().println(\"Hi \" + param);\n  }\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-79'] }
  },
  {
    id: 'T228-NEG-JAVA-XSS-HTML-ENCODER', category: 'Server-side security', description: 'Java: HTML encoder neutralizes CWE-79',
    filePath: 'src/T.java',
    content: `import javax.servlet.http.*;\nimport java.util.*;\npublic class T extends HttpServlet {\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String param = request.getParameter(\"p\");\n    response.getWriter().println(org.owasp.esapi.ESAPI.encoder().encodeForHTML(param));\n  }\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-79'] }
  },
  {
    id: 'T228-POS-JAVA-XSS-WRONG-ENCODER', category: 'Server-side security', description: 'Java: an SQL encoder does NOT neutralize XSS',
    filePath: 'src/T.java',
    content: `import javax.servlet.http.*;\nimport java.util.*;\npublic class T extends HttpServlet {\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String param = request.getParameter(\"p\");\n    response.getWriter().println(org.owasp.esapi.ESAPI.encoder().encodeForSQL(codec, param));\n  }\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-79'] }
  },
  {
    id: 'T228-POS-JAVA-PATH', category: 'Server-side security', description: 'Java: request data used as a file path',
    filePath: 'src/T.java',
    content: `import javax.servlet.http.*;\nimport java.util.*;\npublic class T extends HttpServlet {\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String param = request.getParameter(\"p\");\n    java.io.FileInputStream f = new java.io.FileInputStream(\"/data/\" + param);\n  }\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-22'] }
  },
  {
    id: 'T228-NEG-JAVA-PATH-CONST', category: 'Server-side security', description: 'Java: constant file path',
    filePath: 'src/T.java',
    content: `import javax.servlet.http.*;\nimport java.util.*;\npublic class T extends HttpServlet {\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String param = request.getParameter(\"p\");\n    java.io.FileInputStream f = new java.io.FileInputStream(\"/data/app.cfg\");\n  }\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-22'] }
  },
  {
    id: 'T228-POS-JAVA-TRUSTBOUND', category: 'Server-side security', description: 'Java: request data stored in the session under a tainted key',
    filePath: 'src/T.java',
    content: `import javax.servlet.http.*;\nimport java.util.*;\npublic class T extends HttpServlet {\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String param = request.getParameter(\"p\");\n    request.getSession().setAttribute(param, \"v\");\n  }\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-501'] }
  },
  {
    id: 'T228-POS-JAVA-HASH-MD5', category: 'Cryptography', description: 'Java: MD5 MessageDigest',
    filePath: 'src/T.java',
    content: `import javax.servlet.http.*;\nimport java.util.*;\npublic class T extends HttpServlet {\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String param = request.getParameter(\"p\");\n    java.security.MessageDigest md = java.security.MessageDigest.getInstance(\"MD5\");\n  }\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-328'] }
  },
  {
    id: 'T228-NEG-JAVA-HASH-SHA256', category: 'Cryptography', description: 'Java: SHA-256 MessageDigest',
    filePath: 'src/T.java',
    content: `import javax.servlet.http.*;\nimport java.util.*;\npublic class T extends HttpServlet {\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String param = request.getParameter(\"p\");\n    java.security.MessageDigest md = java.security.MessageDigest.getInstance(\"SHA-256\");\n  }\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-328'] }
  },
  {
    id: 'T228-POS-JAVA-CIPHER-DES', category: 'Cryptography', description: 'Java: DES cipher',
    filePath: 'src/T.java',
    content: `import javax.servlet.http.*;\nimport java.util.*;\npublic class T extends HttpServlet {\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String param = request.getParameter(\"p\");\n    javax.crypto.Cipher c = javax.crypto.Cipher.getInstance(\"DES/CBC/PKCS5Padding\");\n  }\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-327'] }
  },
  {
    id: 'T228-NEG-JAVA-CIPHER-GCM', category: 'Cryptography', description: 'Java: AES-GCM cipher',
    filePath: 'src/T.java',
    content: `import javax.servlet.http.*;\nimport java.util.*;\npublic class T extends HttpServlet {\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String param = request.getParameter(\"p\");\n    javax.crypto.Cipher c = javax.crypto.Cipher.getInstance(\"AES/GCM/NoPadding\");\n  }\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-327'] }
  },
  {
    id: 'T228-NEG-JAVA-CIPHER-RSA-ECB-NAMING', category: 'Cryptography', description: 'Java: RSA transformation names carry a legacy ECB token but are not block-cipher ECB',
    filePath: 'src/T.java',
    content: `import javax.servlet.http.*;\nimport java.util.*;\npublic class T extends HttpServlet {\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String param = request.getParameter(\"p\");\n    javax.crypto.Cipher c = javax.crypto.Cipher.getInstance(\"RSA/ECB/OAEPWithSHA-512AndMGF1Padding\");\n  }\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-327'] }
  },
  {
    id: 'T228-POS-JAVA-WEAKRAND', category: 'Cryptography', description: 'Java: java.util.Random',
    filePath: 'src/T.java',
    content: `import javax.servlet.http.*;\nimport java.util.*;\npublic class T extends HttpServlet {\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String param = request.getParameter(\"p\");\n    int x = new java.util.Random().nextInt();\n  }\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-330'] }
  },
  {
    id: 'T228-NEG-JAVA-SECURERANDOM', category: 'Cryptography', description: 'Java: SecureRandom',
    filePath: 'src/T.java',
    content: `import javax.servlet.http.*;\nimport java.util.*;\npublic class T extends HttpServlet {\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String param = request.getParameter(\"p\");\n    int x = new java.security.SecureRandom().nextInt();\n  }\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-330'] }
  },
  {
    id: 'T228-POS-JAVA-SPRING-SQLI', category: 'Server-side security', description: 'Java: @RequestParam reaches JdbcTemplate.queryForList by concatenation',
    filePath: 'src/C.java',
    content: `@RestController\npublic class C {\n  @GetMapping("/q")\n  public Object q(@RequestParam String name) {\n    return jdbcTemplate.queryForList("SELECT * FROM u WHERE n='" + name + "'");\n  }\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-89'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-POS-JAVA-INTERPROC', category: 'Server-side security', description: 'Java: taint flows through a same-file helper method into the sink',
    filePath: 'src/H.java',
    content: `import javax.servlet.http.*;\npublic class H extends HttpServlet {\n  private String passthrough(String s) { return s.trim(); }\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String p = passthrough(request.getParameter("p"));\n    response.getWriter().println(p);\n  }\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-79'] }
  },
  {
    id: 'T228-NEG-JAVA-INTERPROC-CONSTANT', category: 'Server-side security', description: 'Java: helper method returns a constant, so the sink is safe',
    filePath: 'src/H.java',
    content: `import javax.servlet.http.*;\npublic class H extends HttpServlet {\n  private String pick(String s) { return "fixed"; }\n  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {\n    String p = pick(request.getParameter("p"));\n    response.getWriter().println(p);\n  }\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-79'] }
  },
  // ---- JSP scriptlets & EL ---------------------------------------------------------------------------------
  {
    id: 'T228-POS-JSP-SCRIPTLET-XSS', category: 'Server-side security', description: 'JSP: scriptlet prints unescaped request parameter to response',
    filePath: 'web/search.jsp',
    content: `<%@ page contentType="text/html" %>\n<html><body>\n<%\n  String q = request.getParameter("q");\n  out.println("Result: " + q);\n%>\n</body></html>\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-79'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-NEG-JSP-COUT-ESCAPED', category: 'Server-side security', description: 'JSP: <c:out> HTML-escapes EL output by default',
    filePath: 'web/search.jsp',
    content: `<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core" %>\n<html><body><p><c:out value="\${param.q}" /></p></body></html>\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-79'] }
  },
  {
    id: 'T228-NEG-JSP-FN-ESCAPEXML', category: 'Server-side security', description: 'JSP: fn:escapeXml neutralizes EL XSS',
    filePath: 'web/search.jsp',
    content: `<%@ taglib prefix="fn" uri="http://java.sun.com/jsp/jstl/functions" %>\n<html><body><p>\${fn:escapeXml(param.q)}</p></body></html>\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-79'] }
  },
  {
    id: 'T228-POS-JSP-SCRIPTLET-SQLI', category: 'Server-side security', description: 'JSP: scriptlet concatenates request parameter into Statement.executeQuery',
    filePath: 'web/users.jsp',
    content: `<%\n  String u = request.getParameter("user");\n  java.sql.Statement st = conn.createStatement();\n  st.executeQuery("SELECT * FROM users WHERE name='" + u + "'");\n%>\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-89'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-POS-JSP-REDIRECT', category: 'Server-side security', description: 'JSP: response.sendRedirect receives untrusted request parameter',
    filePath: 'web/redir.jsp',
    content: `<%\n  String next = request.getParameter("next");\n  response.sendRedirect(next);\n%>\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-601'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-NEG-JSP-CONSTANT-REDIRECT', category: 'Server-side security', description: 'JSP: response.sendRedirect to a constant path is safe',
    filePath: 'web/redir.jsp',
    content: `<%\n  String next = request.getParameter("next");\n  String dest = "/home.jsp";\n  response.sendRedirect(dest);\n%>\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-601'] }
  },
  // ---- Go dataflow & crypto/TLS (12 fixtures: 6 POS + 6 NEG) ------------------------------------------------
  {
    id: 'T228-POS-GO-SQLI', category: 'Server-side security', description: 'Go: r.URL.Query().Get concatenated into db.Query SQL string',
    filePath: 'handlers/users.go',
    content: `package handlers\nimport (\n  "database/sql"\n  "net/http"\n)\nfunc GetUser(db *sql.DB, w http.ResponseWriter, r *http.Request) {\n  u := r.URL.Query().Get("name")\n  rows, _ := db.Query("SELECT * FROM users WHERE name='" + u + "'")\n  _ = rows\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-89'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-NEG-GO-SQLI-PARAM', category: 'Server-side security', description: 'Go: parameterized $1 db.Query with tainted argument is safe',
    filePath: 'handlers/users.go',
    content: `package handlers\nimport (\n  "database/sql"\n  "net/http"\n)\nfunc GetUserSafe(db *sql.DB, w http.ResponseWriter, r *http.Request) {\n  u := r.URL.Query().Get("name")\n  rows, _ := db.Query("SELECT * FROM users WHERE name = $1", u)\n  _ = rows\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-89'] }
  },
  {
    id: 'T228-POS-GO-CMDI', category: 'Server-side security', description: 'Go: shell exec.Command("sh", "-c", ...) receives untrusted parameter',
    filePath: 'handlers/cmd.go',
    content: `package handlers\nimport (\n  "net/http"\n  "os/exec"\n)\nfunc RunPing(w http.ResponseWriter, r *http.Request) {\n  host := r.FormValue("host")\n  exec.Command("sh", "-c", "ping -c 1 " + host).Run()\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-78'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-NEG-GO-CMDI-ALLOWLIST', category: 'Server-side security', description: 'Go: early-return map allowlist guard neutralizes command argument',
    filePath: 'handlers/cmd.go',
    content: `package handlers\nimport (\n  "net/http"\n  "os/exec"\n)\nvar allowedHosts = map[string]bool{"localhost": true}\nfunc RunPingSafe(w http.ResponseWriter, r *http.Request) {\n  host := r.FormValue("host")\n  if !allowedHosts[host] {\n    http.Error(w, "bad host", 400)\n    return\n  }\n  exec.Command("sh", "-c", "ping -c 1 " + host).Run()\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-78'] }
  },
  {
    id: 'T228-POS-GO-PATH', category: 'Server-side security', description: 'Go: os.ReadFile with query parameter without traversal check',
    filePath: 'handlers/files.go',
    content: `package handlers\nimport (\n  "net/http"\n  "os"\n)\nfunc ReadDoc(w http.ResponseWriter, r *http.Request) {\n  f := r.URL.Query().Get("file")\n  data, _ := os.ReadFile("/var/docs/" + f)\n  w.Write(data)\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-22'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-NEG-GO-PATH-BASENAME', category: 'Server-side security', description: 'Go: filepath.Base neutralizes path traversal',
    filePath: 'handlers/files.go',
    content: `package handlers\nimport (\n  "net/http"\n  "os"\n  "path/filepath"\n)\nfunc ReadDocSafe(w http.ResponseWriter, r *http.Request) {\n  f := filepath.Base(r.URL.Query().Get("file"))\n  _, _ = os.ReadFile("/var/docs/" + f)\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-22'] }
  },
  {
    id: 'T228-POS-GO-XSS', category: 'Server-side security', description: 'Go: fmt.Fprintf writes unescaped request query input',
    filePath: 'handlers/greet.go',
    content: `package handlers\nimport (\n  "fmt"\n  "net/http"\n)\nfunc Greet(w http.ResponseWriter, r *http.Request) {\n  name := r.URL.Query().Get("name")\n  fmt.Fprintf(w, "<h1>%s</h1>", name)\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-79'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-NEG-GO-XSS-ESCAPED', category: 'Server-side security', description: 'Go: html.EscapeString neutralizes XSS before fmt.Fprintf',
    filePath: 'handlers/greet.go',
    content: `package handlers\nimport (\n  "fmt"\n  "html"\n  "net/http"\n)\nfunc GreetSafe(w http.ResponseWriter, r *http.Request) {\n  name := html.EscapeString(r.URL.Query().Get("name"))\n  fmt.Fprintf(w, "<h1>%s</h1>", name)\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-79'] }
  },
  {
    id: 'T228-POS-GO-REDIRECT', category: 'Server-side security', description: 'Go: http.Redirect receives unvalidated query redirect target',
    filePath: 'handlers/auth.go',
    content: `package handlers\nimport "net/http"\nfunc LoginRedirect(w http.ResponseWriter, r *http.Request) {\n  next := r.URL.Query().Get("next")\n  http.Redirect(w, r, next, http.StatusFound)\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-601'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-NEG-GO-REDIRECT-CONST', category: 'Server-side security', description: 'Go: http.Redirect to constant local route is safe',
    filePath: 'handlers/auth.go',
    content: `package handlers\nimport "net/http"\nfunc LoginRedirectSafe(w http.ResponseWriter, r *http.Request) {\n  _ = r.URL.Query().Get("next")\n  http.Redirect(w, r, "/home", http.StatusFound)\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-601'] }
  },
  {
    id: 'T228-POS-GO-SSRF', category: 'Server-side security', description: 'Go: http.Get receives tainted URL from query parameter',
    filePath: 'handlers/proxy.go',
    content: `package handlers\nimport "net/http"\nfunc Proxy(w http.ResponseWriter, r *http.Request) {\n  u := r.URL.Query().Get("url")\n  http.Get(u)\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-918'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-POS-GO-TLS-SKIP', category: 'Server-side security', description: 'Go: tls.Config InsecureSkipVerify: true disables cert verification',
    filePath: 'handlers/tls.go',
    content: `package handlers\nimport "crypto/tls"\nfunc clientCfg() *tls.Config {\n  return &tls.Config{InsecureSkipVerify: true}\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-295'], findingClass: 'PATTERN_CANDIDATE' }
  },
  // ---- C# / ASP.NET dataflow & crypto/deser/XXE (12 fixtures: 7 POS + 5 NEG) --------------------------------
  {
    id: 'T228-POS-CS-SQLI', category: 'Server-side security', description: 'C#: ASP.NET controller concatenates route/query param into SqlCommand',
    filePath: 'Controllers/UsersController.cs',
    content: `using Microsoft.AspNetCore.Mvc;\nusing System.Data.SqlClient;\npublic class UsersController : ControllerBase {\n  [HttpGet("/users")]\n  public IActionResult Get([FromQuery] string name) {\n    var cmd = new SqlCommand("SELECT * FROM Users WHERE Name = '" + name + "'");\n    return Ok(cmd);\n  }\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-89'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-NEG-CS-SQLI-PARAM', category: 'Server-side security', description: 'C#: parameterized SqlCommand with @name placeholder is safe',
    filePath: 'Controllers/UsersController.cs',
    content: `using Microsoft.AspNetCore.Mvc;\nusing System.Data.SqlClient;\npublic class UsersController : ControllerBase {\n  [HttpGet("/users")]\n  public IActionResult GetSafe([FromQuery] string name) {\n    var cmd = new SqlCommand("SELECT * FROM Users WHERE Name = @name");\n    cmd.Parameters.AddWithValue("@name", name);\n    return Ok(cmd);\n  }\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-89'] }
  },
  {
    id: 'T228-POS-CS-CMDI', category: 'Server-side security', description: 'C#: Process.Start launches cmd.exe with tainted query parameter',
    filePath: 'Controllers/DiagController.cs',
    content: `using Microsoft.AspNetCore.Mvc;\nusing System.Diagnostics;\npublic class DiagController : ControllerBase {\n  [HttpGet("/diag")]\n  public IActionResult Ping([FromQuery] string host) {\n    Process.Start("cmd.exe", "/c ping " + host);\n    return Ok();\n  }\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-78'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-NEG-CS-CMDI-NUMERIC', category: 'Server-side security', description: 'C#: int.TryParse early-return guard neutralizes tainted string',
    filePath: 'Controllers/DiagController.cs',
    content: `using Microsoft.AspNetCore.Mvc;\nusing System.Diagnostics;\npublic class DiagController : ControllerBase {\n  [HttpGet("/diag")]\n  public IActionResult PingSafe([FromQuery] string count) {\n    if (!int.TryParse(count, out _)) { return BadRequest(); }\n    Process.Start("cmd.exe", "/c echo " + count);\n    return Ok();\n  }\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-78'] }
  },
  {
    id: 'T228-POS-CS-PATH', category: 'Server-side security', description: 'C#: File.ReadAllText reads path concatenated with query input',
    filePath: 'Controllers/FilesController.cs',
    content: `using Microsoft.AspNetCore.Mvc;\nusing System.IO;\npublic class FilesController : ControllerBase {\n  [HttpGet("/file")]\n  public IActionResult Read([FromQuery] string name) {\n    var text = File.ReadAllText("/srv/data/" + name);\n    return Ok(text);\n  }\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-22'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-NEG-CS-PATH-FILENAME', category: 'Server-side security', description: 'C#: Path.GetFileName prevents directory traversal',
    filePath: 'Controllers/FilesController.cs',
    content: `using Microsoft.AspNetCore.Mvc;\nusing System.IO;\npublic class FilesController : ControllerBase {\n  [HttpGet("/file")]\n  public IActionResult ReadSafe([FromQuery] string name) {\n    var safeName = Path.GetFileName(name);\n    var text = File.ReadAllText("/srv/data/" + safeName);\n    return Ok(text);\n  }\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-22'] }
  },
  {
    id: 'T228-POS-CS-XSS', category: 'Server-side security', description: 'C#: HTML content response writes unencoded query param',
    filePath: 'Controllers/HomeController.cs',
    content: `using Microsoft.AspNetCore.Mvc;\npublic class HomeController : Controller {\n  [HttpGet("/greet")]\n  public IActionResult Greet([FromQuery] string name) {\n    return Content("<b>" + name + "</b>", "text/html");\n  }\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-79'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-NEG-CS-XSS-ENCODED', category: 'Server-side security', description: 'C#: HtmlEncoder.Default.Encode neutralizes XSS before Content output',
    filePath: 'Controllers/HomeController.cs',
    content: `using Microsoft.AspNetCore.Mvc;\nusing System.Text.Encodings.Web;\npublic class HomeController : Controller {\n  [HttpGet("/greet")]\n  public IActionResult GreetSafe([FromQuery] string name) {\n    var clean = HtmlEncoder.Default.Encode(name);\n    return Content("<b>" + clean + "</b>", "text/html");\n  }\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-79'] }
  },
  {
    id: 'T228-POS-CS-REDIRECT', category: 'Server-side security', description: 'C#: Redirect receives untrusted query URL',
    filePath: 'Controllers/AccountController.cs',
    content: `using Microsoft.AspNetCore.Mvc;\npublic class AccountController : Controller {\n  [HttpGet("/go")]\n  public IActionResult Go([FromQuery] string next) {\n    return Redirect(next);\n  }\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-601'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T228-NEG-CS-REDIRECT-LOCALURL', category: 'Server-side security', description: 'C#: Url.IsLocalUrl guard dominates Redirect safely',
    filePath: 'Controllers/AccountController.cs',
    content: `using Microsoft.AspNetCore.Mvc;\npublic class AccountController : Controller {\n  [HttpGet("/go")]\n  public IActionResult GoSafe([FromQuery] string next) {\n    if (!Url.IsLocalUrl(next)) { return BadRequest(); }\n    return Redirect(next);\n  }\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-601'] }
  },
  {
    id: 'T228-POS-CS-DESER', category: 'Server-side security', description: 'C#: BinaryFormatter unsafe deserialization',
    filePath: 'Services/SessionStore.cs',
    content: `using System.Runtime.Serialization.Formatters.Binary;\npublic class SessionStore {\n  public object Load(System.IO.Stream s) {\n    return new BinaryFormatter().Deserialize(s);\n  }\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-502'], findingClass: 'PATTERN_CANDIDATE' }
  },
  {
    id: 'T228-POS-CS-XXE', category: 'Server-side security', description: 'C#: XmlReaderSettings enables DtdProcessing.Parse (XXE)',
    filePath: 'Services/XmlLoader.cs',
    content: `using System.Xml;\npublic class XmlLoader {\n  public XmlReaderSettings Settings() {\n    return new XmlReaderSettings { DtdProcessing = DtdProcessing.Parse };\n  }\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-611'], findingClass: 'PATTERN_CANDIDATE' }
  },
  // ---- TP229: IaC (Terraform + Kubernetes YAML, 10 fixtures: 5 POS + 5 NEG) --------------------------------
  {
    id: 'T229-POS-IAC-TF-S3-PUBLIC', category: 'Cloud security', description: 'Terraform: public S3 bucket ACL public-read',
    filePath: 'infra/s3.tf',
    content: `resource "aws_s3_bucket" "data" {\n  bucket = "company-data"\n  acl    = "public-read"\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-732'] }
  },
  {
    id: 'T229-NEG-IAC-TF-S3-PRIVATE', category: 'Cloud security', description: 'Terraform: private S3 bucket ACL with public access block enabled is safe',
    filePath: 'infra/s3.tf',
    content: `resource "aws_s3_bucket" "data" {\n  bucket = "company-data"\n  acl    = "private"\n}\nresource "aws_s3_bucket_public_access_block" "data" {\n  bucket = aws_s3_bucket.data.id\n  block_public_acls = true\n  block_public_policy = true\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-732'] }
  },
  {
    id: 'T229-POS-IAC-TF-SG-SSH', category: 'Cloud security', description: 'Terraform: security group exposes SSH port 22 to 0.0.0.0/0',
    filePath: 'infra/net.tf',
    content: `resource "aws_security_group" "web" {\n  ingress {\n    from_port   = 22\n    to_port     = 22\n    protocol    = "tcp"\n    cidr_blocks = ["0.0.0.0/0"]\n  }\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-284'] }
  },
  {
    id: 'T229-NEG-IAC-TF-SG-HTTPS', category: 'Cloud security', description: 'Terraform: security group exposing only 443 to 0.0.0.0/0 is intentional web ingress',
    filePath: 'infra/net.tf',
    content: `resource "aws_security_group" "web" {\n  ingress {\n    from_port   = 443\n    to_port     = 443\n    protocol    = "tcp"\n    cidr_blocks = ["0.0.0.0/0"]\n  }\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-284'] }
  },
  {
    id: 'T229-POS-IAC-TF-IAM-WILD', category: 'Cloud security', description: 'Terraform: IAM policy allows Action * on Resource *',
    filePath: 'infra/iam.tf',
    content: `resource "aws_iam_policy" "admin" {\n  policy = jsonencode({\n    Statement = [{ Effect = "Allow", "Action": "*", "Resource": "*" }]\n  })\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-250'] }
  },
  {
    id: 'T229-NEG-IAC-TF-RDS-ENCRYPTED', category: 'Cloud security', description: 'Terraform: encrypted non-public RDS instance is safe',
    filePath: 'infra/db.tf',
    content: `resource "aws_db_instance" "main" {\n  storage_encrypted   = true\n  publicly_accessible = false\n  password            = var.db_password\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-311', 'CWE-798'] }
  },
  {
    id: 'T229-POS-IAC-K8S-PRIVILEGED', category: 'Cloud security', description: 'Kubernetes: container runs privileged: true',
    filePath: 'k8s/deploy.yaml',
    content: `apiVersion: apps/v1\nkind: Deployment\nspec:\n  template:\n    spec:\n      containers:\n        - name: app\n          securityContext:\n            privileged: true\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-250'] }
  },
  {
    id: 'T229-NEG-IAC-K8S-HARDENED', category: 'Cloud security', description: 'Kubernetes: non-privileged non-root pod is safe',
    filePath: 'k8s/deploy.yaml',
    content: `apiVersion: apps/v1\nkind: Deployment\nspec:\n  template:\n    spec:\n      containers:\n        - name: app\n          securityContext:\n            privileged: false\n            allowPrivilegeEscalation: false\n            runAsNonRoot: true\n            runAsUser: 1000\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-250'] }
  },
  {
    id: 'T229-POS-IAC-K8S-RBAC-WILD', category: 'Authorization', description: 'Kubernetes: ClusterRole permits wildcard verbs over secrets',
    filePath: 'k8s/rbac.yml',
    content: `apiVersion: rbac.authorization.k8s.io/v1\nkind: ClusterRole\nrules:\n  - apiGroups: [""]\n    resources: ["secrets"]\n    verbs: ["*"]\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-269'] }
  },
  {
    id: 'T229-NEG-IAC-GHA-YAML', category: 'Cloud security', description: 'Non-Kubernetes GitHub Actions YAML is skipped by K8s analyzer',
    filePath: '.github/workflows/ci.yml',
    content: `name: CI\non: [push]\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo ok\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-250', 'CWE-269'] }
  },
  // ---- TP229: Templates (.cshtml / .ejs / .vue / .erb / .hbs / .twig, 10 fixtures: 5 POS + 5 NEG) ----------
  {
    id: 'T229-POS-TPL-RAZOR-RAW', category: 'Browser security', description: 'Razor: @Html.Raw(Model.Bio) bypasses auto-encoding',
    filePath: 'Views/Profile.cshtml',
    content: `@model UserProfile\n<div>@Html.Raw(Model.Bio)</div>\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-79'] }
  },
  {
    id: 'T229-NEG-TPL-RAZOR-SAFE', category: 'Browser security', description: 'Razor: standard @Model.Bio auto-encodes output',
    filePath: 'Views/Profile.cshtml',
    content: `@model UserProfile\n<div>@Model.Bio</div>\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-79'] }
  },
  {
    id: 'T229-POS-TPL-EJS-UNESCAPED', category: 'Browser security', description: 'EJS: <%- req.query.msg %> emits unescaped HTML',
    filePath: 'views/banner.ejs',
    content: `<p><%- req.query.msg %></p>\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-79'] }
  },
  {
    id: 'T229-NEG-TPL-EJS-INCLUDE-AND-ESCAPED', category: 'Browser security', description: 'EJS: <%= msg %> and <%- include("partial") %> are safe',
    filePath: 'views/banner.ejs',
    content: `<%- include('partials/header') %><p><%= msg %></p>\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-79'] }
  },
  {
    id: 'T229-POS-TPL-VUE-VHTML', category: 'Browser security', description: 'Vue SFC: v-html="userBio" binds unsanitized HTML',
    filePath: 'src/Card.vue',
    content: `<template><div v-html="userBio"></div></template>\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-79'] }
  },
  {
    id: 'T229-NEG-TPL-VUE-DOMPURIFY', category: 'Browser security', description: 'Vue SFC: v-html wrapped in DOMPurify.sanitize is safe',
    filePath: 'src/Card.vue',
    content: `<template><div v-html="DOMPurify.sanitize(userBio)"></div></template>\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-79'] }
  },
  {
    id: 'T229-POS-TPL-ERB-HTMLSAFE', category: 'Browser security', description: 'ERB: params[:bio].html_safe disables Rails auto-escape',
    filePath: 'app/views/user.erb',
    content: `<p><%= params[:bio].html_safe %></p>\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-79'] }
  },
  {
    id: 'T229-NEG-TPL-ERB-ESCAPED', category: 'Browser security', description: 'ERB: standard <%= @user.bio %> auto-escapes safely',
    filePath: 'app/views/user.erb',
    content: `<p><%= @user.bio %></p>\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-79'] }
  },
  {
    id: 'T229-POS-TPL-HBS-TRIPLE', category: 'Browser security', description: 'Handlebars: {{{ comment }}} emits raw unescaped HTML',
    filePath: 'templates/post.hbs',
    content: `<div class="body">{{{ comment }}}</div>\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-79'] }
  },
  {
    id: 'T229-NEG-TPL-TWIG-SAFE', category: 'Browser security', description: 'Twig: standard {{ user.bio }} auto-escapes safely',
    filePath: 'templates/user.twig',
    content: `<div>{{ user.bio }}</div>\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-79'] }
  },
  // ---- TP229: Rust dataflow & TLS (6 fixtures: 4 POS + 2 NEG) ---------------------------------------------
  {
    id: 'T229-POS-RS-SQLI', category: 'Injection', description: 'Rust: Actix web::Query input formatted into sqlx::query',
    filePath: 'src/handlers.rs',
    content: `pub async fn find_user(pool: &PgPool, q: web::Query<Params>) {\n  let name = q.into_inner();\n  let sql = format!("SELECT * FROM users WHERE name = '{}'", name);\n  let _ = sqlx::query(&sql).execute(pool).await;\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-89'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T229-NEG-RS-SQLI-PARAM', category: 'Injection', description: 'Rust: static parameterized sqlx::query with $1 and .bind is safe',
    filePath: 'src/handlers.rs',
    content: `pub async fn find_user_safe(pool: &PgPool, q: web::Query<Params>) {\n  let name = q.into_inner();\n  let _ = sqlx::query("SELECT * FROM users WHERE name = $1").bind(&name).execute(pool).await;\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-89'] }
  },
  {
    id: 'T229-POS-RS-CMDI', category: 'Injection', description: 'Rust: tainted shell command arg in std::process::Command',
    filePath: 'src/cmd.rs',
    content: `pub fn run_ping(Query(host): Query<String>) {\n  let _ = std::process::Command::new("sh").arg("-c").arg(host).output();\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-78'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T229-NEG-RS-NUMERIC-PARSE', category: 'Injection', description: 'Rust: .parse::<u64>() numeric conversion neutralizes taint',
    filePath: 'src/cmd.rs',
    content: `pub fn run_count(Query(count_str): Query<String>) {\n  let count = count_str.parse::<u64>().unwrap_or(0);\n  let _ = std::process::Command::new("sh").arg("-c").arg(count).output();\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-78'] }
  },
  {
    id: 'T229-POS-RS-PATH', category: 'Server-side security', description: 'Rust: fs::read_to_string reads tainted query path',
    filePath: 'src/files.rs',
    content: `pub fn read_doc(Query(path): Query<String>) -> String {\n  std::fs::read_to_string(path).unwrap_or_default()\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-22'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T229-POS-RS-TLS-SKIP', category: 'Cryptography', description: 'Rust: danger_accept_invalid_certs(true) disables TLS verification',
    filePath: 'src/net.rs',
    content: `pub fn mk_client() -> reqwest::Client {\n  reqwest::Client::builder().danger_accept_invalid_certs(true).build().unwrap()\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-295'] }
  },
  // ---- TP229: C/C++ dataflow, memory & UAF (6 fixtures: 4 POS + 2 NEG) ------------------------------------
  {
    id: 'T229-POS-CPP-STRCPY-OVERFLOW', category: 'Server-side security', description: 'C: getenv input copied into fixed buffer via unbounded strcpy',
    filePath: 'src/auth.c',
    content: `void load_user(void) {\n  char buf[32];\n  char *u = getenv("USER_INPUT");\n  strcpy(buf, u);\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-120'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T229-POS-CPP-FMTSTR', category: 'Server-side security', description: 'C: tainted getenv value passed as printf format string',
    filePath: 'src/log.c',
    content: `void log_msg(void) {\n  char *m = getenv("MSG");\n  printf(m);\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-134'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T229-NEG-CPP-FMTSTR-SAFE', category: 'Server-side security', description: 'C: constant "%s" format string with tainted argument is safe',
    filePath: 'src/log.c',
    content: `void log_msg_safe(void) {\n  char *m = getenv("MSG");\n  printf("%s", m);\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-134'] }
  },
  {
    id: 'T229-POS-CPP-CMDI', category: 'Injection', description: 'C: argv input concatenated via sprintf into system()',
    filePath: 'src/exec.c',
    content: `int main(int argc, char **argv) {\n  char cmd[128];\n  sprintf(cmd, "ls %s", argv[1]);\n  system(cmd);\n  return 0;\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-78'], findingClass: 'DATAFLOW_TAINT_CONFIRMED' }
  },
  {
    id: 'T229-POS-CPP-UAF', category: 'Server-side security', description: 'C: pointer dereferenced after free() without reassignment',
    filePath: 'src/mem.c',
    content: `void bad_uaf(char *p) {\n  free(p);\n  printf("%c", *p);\n}\n`,
    expect: { kind: 'DETECT', cwes: ['CWE-416'] }
  },
  {
    id: 'T229-NEG-CPP-SQLITE-PARAM', category: 'Injection', description: 'C: sqlite3_prepare_v2 with static SQL placeholder is safe',
    filePath: 'src/db.c',
    content: `void query_safe(sqlite3 *db, char *user) {\n  sqlite3_stmt *stmt;\n  sqlite3_prepare_v2(db, "SELECT * FROM users WHERE name = ?", -1, &stmt, NULL);\n}\n`,
    expect: { kind: 'NO_FINDING', cwes: ['CWE-89'] }
  }
]
