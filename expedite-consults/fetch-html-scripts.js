const https = require('https');

https.get('https://conectln.com/connectin', {
  headers: { 'User-Agent': 'Mozilla/5.0' }
}, res => {
  let d = '';
  res.on('data', c => d += c);
  res.on('end', () => {
    const scripts = d.match(/\/static\/chunks\/[^"']+\.js/g) || [];
    console.log('Scripts in HTML:', [...new Set(scripts)]);
  });
});
