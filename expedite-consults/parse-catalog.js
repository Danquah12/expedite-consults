const fs = require('fs');
const content = fs.readFileSync('sphera-portal/src/components/connectln/NotificationsView.tsx', 'utf8');

// Find all challenges by id: "CHALLENGE-
let p = 0;
let count = 0;
while ((p = content.indexOf('id: "CHALLENGE-', p)) !== -1) {
  const block = content.substring(p, p + 500);
  const idMatch = block.match(/id:\s*"([^"]+)"/);
  const domainMatch = block.match(/domain:\s*"([^"]+)"/);
  const questionMatch = block.match(/question:\s*"([^"]+)"/);
  const msMatch = block.match(/durationMs:\s*([\d\.]+)/);
  console.log(`[${count}] ID: ${idMatch ? idMatch[1] : 'N/A'} | Domain: ${domainMatch ? domainMatch[1] : 'N/A'} | SLA: ${msMatch ? msMatch[1] : 'N/A'}ms`);
  console.log(`     Q: ${questionMatch ? questionMatch[1].substring(0, 70) : 'N/A'}...`);
  count++;
  p += 14;
}
