const fs = require('fs');
const content = fs.readFileSync('sphera-portal/src/components/connectln/NotificationsView.tsx', 'utf8');

const startMarker = 'export const LOCAL_CHALLENGE_CATALOG: NoctisLocalChallenge[] = [';
const startIdx = content.indexOf(startMarker);
if (startIdx === -1) {
  console.log('Marker not found!');
  process.exit(1);
}

let depth = 0;
let endIdx = -1;
for (let i = startIdx + startMarker.length - 1; i < content.length; i++) {
  if (content[i] === '[') depth++;
  else if (content[i] === ']') {
    depth--;
    if (depth === 0) {
      endIdx = i + 1;
      break;
    }
  }
}

const rawArray = content.substring(startIdx + startMarker.length - 1, endIdx);
const catalog = eval('(' + rawArray + ')');
console.log('Catalog count:', catalog.length);
catalog.forEach((item, idx) => {
  console.log(`\n--- INDEX ${idx} (${item.id}) ---`);
  console.log(`Domain: ${item.domain}`);
  console.log(`SLA: ${item.durationMs}`);
  console.log(`Question: ${item.question.substring(0, 80)}...`);
  console.log(`Verdict: ${item.verdict.substring(0, 80)}...`);
});
