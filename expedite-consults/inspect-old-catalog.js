const { execSync } = require('child_process');
const out = execSync('git show 0613f76:expedite-consults/sphera-portal/src/components/connectln/NotificationsView.tsx', { maxBuffer: 10*1024*1024 }).toString();

const smrIdx = out.indexOf('CHALLENGE-FRONTIER-SMR-01');
const startArr = out.lastIndexOf('=[', smrIdx);
const endArr = out.indexOf('];', smrIdx);

const raw = out.substring(startArr + 1, endArr + 1);
const arr = eval('(' + raw + ')');
console.log('Array length in 0613f76:', arr.length);
arr.forEach((item, idx) => {
  console.log(`[${idx}] ID: ${item.id} | Domain: ${item.domain} | SLA: ${item.durationMs}`);
  console.log(`     Q: ${item.question ? item.question.substring(0, 70) : 'NO QUESTION'}`);
});
