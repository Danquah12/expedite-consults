import { acquireRepoSourceFromTarGz, tarOptsForMode } from '../src/xtrikeRepoEngine.js'
const r = await acquireRepoSourceFromTarGz('blabla1337','skf-labs','master',{repositoryUrl:'x',commitSha:'master',xtrikeJobId:'t'},{...tarOptsForMode('deep'),osv:false})
console.log(r.stopReason, r.totalFilesWalked, r.eligibleFilesDiscovered, 'compressed', r.compressedBytesRead, 'telemetry', JSON.stringify(r.telemetry))
