import { parseSupplyChain, buildCycloneDxSbom, matchLocalAdvisories, matchOsvAdvisories, dedupeMatches } from '../src/supplyChain.js'
import { analyzePythonProject } from '../src/pythonDataflow.js'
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

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)

