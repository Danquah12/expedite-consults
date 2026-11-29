const https = require('https');

const scripts = [
  '/static/chunks/0ze4gu236oq96.js',
  '/static/chunks/0.zgnd_64ke-f.js',
  '/static/chunks/0bogtdbh.dcu1.js',
  '/static/chunks/0if9fenbv73c6.js',
  '/static/chunks/07uz2g0_38qia.js',
  '/static/chunks/turbopack-0b.vgus42auza.js',
  '/static/chunks/128youa5-lyk6.js',
  '/static/chunks/0~-3bsak4lxcl.js',
  '/static/chunks/0d3shmwh5_nmn.js',
  '/static/chunks/0h2x7aip1bz4v.js',
  '/static/chunks/0tqg.c6kvt4gs.js',
  '/static/chunks/120lxuo_emzec.js',
  '/static/chunks/00s67.qyj_q1i.js',
  '/static/chunks/0roq8idvlo42x.js',
  '/static/chunks/0ot731bzohtsa.js',
  '/static/chunks/0.qjzxs2n02-7.js',
  '/static/chunks/0i67i.zhy2_ch.js',
  '/static/chunks/0txnlfwgk1-_o.js',
  '/static/chunks/03~yq9q893hmn.js'
];

async function run() {
  for (const s of scripts) {
    await new Promise(resolve => {
      https.get(`https://conectln.com/_next${s}`, { headers: { 'User-Agent': 'Mozilla/5.0' } }, res => {
        let d = '';
        res.on('data', chunk => d += chunk);
        res.on('end', () => {
          if (d.includes('Formulated Challenge Question')) {
            console.log('FOUND Formulated Challenge Question in:', s);
            const idx = d.indexOf('Formulated Challenge Question');
            console.log(d.substring(idx - 100, idx + 300));
          } else if (d.includes('CHALLENGE-RMF-CATO-02')) {
            console.log('FOUND CHALLENGE-RMF-CATO-02 in:', s);
          }
          resolve();
        });
      });
    });
  }
  console.log('Done scanning all 19 scripts.');
}

run();
