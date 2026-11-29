const https = require('https');

const chunks = [
  '/static/chunks/0ze4gu236oq96.js',
  '/static/chunks/0if9fenbv73c6.js',
  '/static/chunks/07uz2g0_38qia.js',
  '/static/chunks/128youa5-lyk6.js',
  '/static/chunks/0~-3bsak4lxcl.js',
  '/static/chunks/0d3shmwh5_nmn.js',
  '/static/chunks/0h2x7aip1bz4v.js',
  '/static/chunks/120lxuo_emzec.js',
  '/static/chunks/0roq8idvlo42x.js',
  '/static/chunks/0ot731bzohtsa.js',
  '/static/chunks/0txnlfwgk1-_o.js',
  '/static/chunks/03~yq9q893hmn.js'
];

async function check() {
  for (const c of chunks) {
    await new Promise(resolve => {
      https.get(`https://conectln.com/_next${c}`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
      }, res => {
        let d = '';
        res.on('data', chunk => d += chunk);
        res.on('end', () => {
          if (d.includes('CHALLENGE-RMF-CATO-02')) {
            console.log('FOUND IN:', c);
            const idx = d.indexOf('Formulated Challenge Question');
            console.log('Formulated Challenge Question idx:', idx);
            if (idx !== -1) {
              console.log(d.substring(idx - 100, idx + 200));
            }
          }
          resolve();
        });
      });
    });
  }
}

check();
