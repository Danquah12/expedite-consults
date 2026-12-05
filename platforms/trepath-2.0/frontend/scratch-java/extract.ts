import fs from 'node:fs'
import zlib from 'node:zlib'
const buf = fs.readFileSync('../../../.benchmark-cache/BenchmarkJava-cf1a3e951c25e07dee587d5d6f5474f22f81928c.tar.gz')
const tar = zlib.gunzipSync(buf)
let off=0, pax:string|null=null, ln:string|null=null
fs.mkdirSync('scratch-java/cases',{recursive:true})
const want = new Set(process.argv.slice(2))
while (off+512<=tar.length){ const h=tar.subarray(off,off+512); if(h.every(b=>b===0))break
 const str=(a:number,b:number)=>h.subarray(a,b).toString('utf8').replace(/\0.*$/,'')
 const size=parseInt(str(124,136).trim()||'0',8)||0; const type=String.fromCharCode(h[156]||48); const st=off+512; const nx=st+Math.ceil(size/512)*512
 const pre=str(345,500); let name=pre?`${pre}/${str(0,100)}`:str(0,100)
 if(ln){name=ln;ln=null}else if(pax){name=pax;pax=null}
 if(type==='x'){const m=tar.subarray(st,st+size).toString('utf8').match(/\d+ path=([^\n]+)\n/);pax=m?m[1]:null}
 else if(type==='L')ln=tar.subarray(st,st+size).toString('utf8').replace(/\0.*$/,'')
 else if(type==='0'){ if(/helpers\/(SeparateClassRequest|ThingFactory|Thing|ThingInterface|Utils)\.java$/.test(name)){fs.mkdirSync('scratch-java/helpers',{recursive:true});fs.writeFileSync('scratch-java/helpers/'+name.split('/').pop(),tar.subarray(st,st+size).toString('utf8'))}const m=name.match(/BenchmarkTest(\d+)\.java$/); if(m&&parseInt(m[1])%2===0&&want.has(m[1])) fs.writeFileSync(`scratch-java/cases/${m[1]}.java`,tar.subarray(st,st+size).toString('utf8'))}
 off=nx}

