const fs = require('fs');
const d = fs.readFileSync('live_chunk.js', 'utf8');

const smrIdx = d.indexOf('CHALLENGE-FRONTIER-SMR-01');
const startArr = d.lastIndexOf('=[{', smrIdx);
const endArr = d.indexOf('];', smrIdx);

const raw = d.substring(startArr + 1, endArr + 1);
const arr = eval('(' + raw + ')');
console.log('Count:', arr.length);
arr.forEach((c, i) => {
  console.log('Item ' + i + ': id=' + c.id + ', domain=' + c.domain + ', durationMs=' + c.durationMs);
  console.log('  question=' + c.question.slice(0, 60) + '...');
  console.log('  verdict=' + c.verdict.slice(0, 60) + '...');
});
