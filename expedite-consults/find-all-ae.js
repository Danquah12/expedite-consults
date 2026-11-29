const fs = require('fs');
const d = fs.readFileSync('live_chunk.js', 'utf8');

// Find all occurrences of 'aE'
let p = 0;
const results = [];
while ((p = d.indexOf('aE', p)) !== -1) {
  results.push({ pos: p, snippet: d.substring(Math.max(0, p - 30), Math.min(d.length, p + 50)) });
  p += 2;
}

console.log('Total aE occurrences:', results.length);
results.forEach(r => console.log(r.pos + ': ' + r.snippet.replace(/\n/g, ' ')));
