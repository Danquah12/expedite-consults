async function test() {
  const res = await fetch('https://conectln.com/connectin', {
    headers: { 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' }
  });
  const html = await res.text();
  console.log('HTML length:', html.length);
  const m = html.match(/\/static\/chunks\/[^"'\s>]+\.js/g) || [];
  console.log('Total JS files in fresh HTML:', m.length);
  for (const js of m) {
    const chunkUrl = 'https://conectln.com/_next' + js.replace('/_next', '');
    const r = await fetch(chunkUrl);
    const code = await r.text();
    if (code.includes('CHALLENGE-RMF-CATO-02')) {
      console.log('FOUND CHALLENGE-RMF-CATO-02 in fresh chunk:', js);
      // Let's inspect where G.domain is in this chunk!
      const idx = code.indexOf('Formulated Challenge Question');
      console.log('Snippet in fresh chunk:', code.substring(idx - 100, idx + 300));
    }
  }
}
test();
