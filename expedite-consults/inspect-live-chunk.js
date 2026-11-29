const https = require('https');
const fs = require('fs');

https.get('https://conectln.com/_next/static/chunks/0i67i.zhy2_ch.js', { headers: { 'User-Agent': 'Mozilla/5.0' } }, res => {
  let d = '';
  res.on('data', chunk => d += chunk);
  res.on('end', () => {
    fs.writeFileSync('live_chunk.js', d);
    console.log('Saved live_chunk.js, length:', d.length);

    // Let's inspect aE
    const smrIdx = d.indexOf('CHALLENGE-FRONTIER-SMR-01');
    console.log('smrIdx:', smrIdx);
    const startArr = d.lastIndexOf('=[{', smrIdx);
    console.log('startArr:', startArr);
    const endArr = d.indexOf('];', smrIdx);
    console.log('endArr:', endArr);

    const raw = d.substring(startArr + 1, endArr + 1);
    const arr = eval('(' + raw + ')');
    console.log('Array length in live_chunk.js:', arr.length);
    arr.forEach((item, idx) => {
      console.log(`[${idx}] ID: ${item.id} | Domain: ${item.domain} | SLA: ${item.durationMs}`);
      console.log(`     Q: ${item.question.substring(0, 60)}...`);
    });
  });
});
