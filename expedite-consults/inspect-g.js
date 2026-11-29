const fs = require('fs');
const d = fs.readFileSync('live_chunk.js', 'utf8');

const idx = d.indexOf('Formulated Challenge Question');
console.log('Formulated Challenge Question at:', idx);
console.log(d.substring(idx - 100, idx + 400));

// Find where G is defined before idx
const gIdx = d.lastIndexOf(',G=aE[', idx);
console.log('G=aE[ at:', gIdx);
console.log(d.substring(gIdx - 80, gIdx + 250));
