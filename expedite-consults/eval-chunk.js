const fs = require('fs');
const content = fs.readFileSync('sphera-portal/.next/static/chunks/005jws1xnto.n.js', 'utf8');

const smrIdx = content.indexOf('CHALLENGE-FRONTIER-SMR-01');
console.log('smrIdx:', smrIdx);
const startArr = content.lastIndexOf('=[{', smrIdx);
console.log('startArr:', startArr);
const endArr = content.indexOf('];', smrIdx);
console.log('endArr:', endArr);

const raw = content.substring(startArr + 1, endArr + 1);
const arr = eval('(' + raw + ')');
console.log('arr length:', arr.length);
arr.forEach((item, idx) => {
  console.log(idx, item.id, item.domain, item.durationMs);
  console.log('  Q:', item.question.substring(0, 60));
});
