const https = require('https');

https.get('https://conectln.com/connectin', {
  headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
}, res => {
  let d = '';
  res.on('data', chunk => d += chunk);
  res.on('end', () => {
    const matches = d.match(/[\w\-~.]+\.js/g) || [];
    const unique = [...new Set(matches.filter(m => m.endsWith('.js')))];
    console.log('Total .js mentions in HTML:', unique.length);
    console.log(unique.slice(0, 30));
  });
});
