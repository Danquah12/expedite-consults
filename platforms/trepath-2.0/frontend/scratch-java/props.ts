import fs from 'node:fs'
import zlib from 'node:zlib'
const tar = zlib.gunzipSync(fs.readFileSync('../../../.benchmark-cache/BenchmarkJava-cf1a3e951c25e07dee587d5d6f5474f22f81928c.tar.gz'))
let off=0, ln:string|null=null
while(off+512<=tar.length){const h=tar.subarray(off,off+512); if(h.every(b=>b===0))break
 const str=(a:number,b:number)=>h.subarray(a,b).toString('utf8').replace(/\0.*$/,'')
 const size=parseInt(str(124,136).trim()||'0',8)||0; const type=String.fromCharCode(h[156]||48); const st=off+512
 const pre=str(345,500); let name=pre?`${pre}/${str(0,100)}`:str(0,100); if(ln){name=ln;ln=null}
 if(type==='L')ln=tar.subarray(st,st+size).toString('utf8').replace(/\0.*$/,'')
 if(/benchmark\.properties$/.test(name)) console.log(name+'\n'+tar.subarray(st,st+size).toString('utf8'))
 off=st+Math.ceil(size/512)*512}
