const https = require('https');
const options = {
  hostname: 'sphera-portal-d8yk5qyf3-kwesi-asiedus-projects.vercel.app',
  path: '/connectin',
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  }
};
https.get(options, res => {
  console.log('Direct Vercel Status:', res.statusCode);
  console.log('Location:', res.headers['location']);
  console.log('Age:', res.headers['age']);
  console.log('X-Vercel-Cache:', res.headers['x-vercel-cache']);
  let data = '';
  res.on('data', c => data += c);
  res.on('end', () => {
    const scripts = data.match(/src="[^"]+"/g) || [];
    console.log('Total scripts:', scripts.length);
    scripts.filter(s => s.includes('chunk')).slice(0, 5).forEach(s => console.log(s));
  });
});
