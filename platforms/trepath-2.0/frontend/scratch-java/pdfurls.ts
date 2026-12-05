import fs from 'node:fs'
import zlib from 'node:zlib'
const b = fs.readFileSync(process.argv[2])
const urls = new Set<string>()
const add = (s: string) => { for (const m of s.matchAll(/https?:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/g)) urls.add(m[0].replace(/\.git$/, '')) }
add(b.toString('latin1'))
let i = 0
while ((i = b.indexOf('stream', i)) >= 0) {
  const st = b.indexOf('\n', i) + 1
  const en = b.indexOf('endstream', st)
  if (en < 0) break
  try { add(zlib.inflateSync(b.subarray(st, en)).toString('latin1')) } catch {}
  i = en + 9
}
console.log([...urls].length); console.log([...urls].join('\n'))
