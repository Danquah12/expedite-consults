// eBay Marketplace Account Deletion / Closure Notification Webhook
// Implements eBay's required SHA-256 challenge handshake on GET and HTTP 200 acknowledgement on POST.
const crypto = require('crypto');

const VERIFICATION_TOKEN = (
  process.env.EBAY_DELETION_VERIFICATION_TOKEN ||
  'bazaar_sphera_ebay_deletion_verify_token_2026_prod_v1'
).trim();

const ENDPOINT_URL = (
  process.env.EBAY_DELETION_ENDPOINT ||
  'https://bazaar-standalone.vercel.app/api/ebay-account-deletion'
).trim();

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method === 'GET') {
    const challengeCode = req.query?.challenge_code;
    if (challengeCode !== undefined && String(challengeCode).length > 0) {
      const hash = crypto.createHash('sha256');
      hash.update(String(challengeCode));
      hash.update(VERIFICATION_TOKEN);
      hash.update(ENDPOINT_URL);
      const challengeResponse = hash.digest('hex');
      return res.status(200).json({ challengeResponse });
    }
    return res.status(200).json({
      ok: true,
      service: 'Bazaar eBay Marketplace Account Deletion Webhook',
      endpoint: ENDPOINT_URL
    });
  }

  if (req.method === 'POST') {
    const payload = typeof req.body === 'string'
      ? (() => { try { return JSON.parse(req.body || '{}'); } catch (_) { return {}; } })()
      : (req.body || {});
    const notificationId = payload?.notification?.notificationId || null;
    const topic = payload?.metadata?.topic || 'MARKETPLACE_ACCOUNT_DELETION';
    console.log('[eBay Account Deletion Notice]', { topic, notificationId });
    return res.status(200).json({ status: 'acknowledged', received: true });
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
};
