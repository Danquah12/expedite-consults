// Transactional email sender for Bazaar using Resend HTTP API.
const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const STORE_URL = 'https://bazaar-standalone.vercel.app/';

function _getApiKey() {
  return (process.env.RESEND_API_KEY || '').trim();
}

function getFromEmail() {
  return (process.env.RESEND_FROM_EMAIL || 'BAZAAR <auth@expediteconsults.com>').trim();
}

function getOwnerAlertEmail() {
  return (process.env.OWNER_ALERT_EMAIL || 'kasiedu@expediteconsults.com').trim();
}

function isEmailConfigured() {
  return Boolean(_getApiKey());
}

function _esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function _money(n) {
  const num = Number(n) || 0;
  return '$' + num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function _renderItemsRows(items) {
  const list = Array.isArray(items) && items.length > 0
    ? items
    : [{ name: 'Bazaar Marketplace Order', qty: 1, price: 0 }];
  return list.map(it => {
    const qty = Math.max(1, Number(it.qty) || 1);
    const unit = parseFloat(String(it.price || 0).replace(/[$,]/g, '')) || 0;
    const line = unit * qty;
    return `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #ece6dd;font-size:13px;color:#1c1917">
          ${_esc(it.name || 'Bazaar Item')}
          <div style="font-size:11px;color:#6b655e;margin-top:2px">Qty: ${qty}</div>
        </td>
        <td align="right" style="padding:10px 0;border-bottom:1px solid #ece6dd;font-size:13px;font-weight:600;color:#1c1917;white-space:nowrap">
          ${line > 0 ? _money(line) : 'Included'}
        </td>
      </tr>
    `;
  }).join('');
}

function _wrapLayout({ badgeText, badgeBg, title, intro, order, extraCardHtml }) {
  const name = order.customerName || 'Customer';
  const itemsHtml = _renderItemsRows(order.items);
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#faf8f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1c1917">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#faf8f5;padding:28px 14px">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:#ffffff;border:1px solid #e7e1d8;border-radius:16px;overflow:hidden">
          <tr>
            <td style="padding:24px 28px;border-bottom:1px solid #efeae2;background:#ffffff">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="vertical-align:middle">
                    <img src="https://bazaar-standalone.vercel.app/brand/bazaar-logo-128.png" width="26" height="26" alt="Bazaar" style="display:inline-block;vertical-align:middle;margin-right:8px;border:0" />
                    <span style="vertical-align:middle;font-family:Georgia,'Times New Roman',serif;font-size:21px;font-weight:700;letter-spacing:-0.01em;color:#1c1917">Bazaar</span>
                  </td>
                  <td align="right">
                    <span style="display:inline-block;background:${badgeBg};color:#ffffff;font-size:11px;font-weight:700;padding:5px 11px;border-radius:999px;letter-spacing:0.03em">${_esc(badgeText)}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px">
              <h1 style="margin:0 0 8px;font-size:22px;line-height:1.25;color:#1c1917">${_esc(title)}</h1>
              <p style="margin:0 0 18px;font-size:14px;line-height:1.55;color:#57534e">Hi ${_esc(name)}, ${_esc(intro)}</p>

              <table width="100%" cellpadding="0" cellspacing="0" style="background:#faf8f5;border:1px solid #ece6dd;border-radius:12px;padding:14px 16px;margin-bottom:18px">
                <tr>
                  <td style="font-size:12px;color:#6b655e">Order Number</td>
                  <td align="right" style="font-size:13px;font-weight:700;color:#b85c38">#${_esc(order.orderNumber)}</td>
                </tr>
                ${order.deliveryEstimate ? `
                <tr>
                  <td style="font-size:12px;color:#6b655e;padding-top:6px">Estimated Delivery</td>
                  <td align="right" style="font-size:12px;font-weight:600;color:#3f6b54;padding-top:6px">${_esc(order.deliveryEstimate)}</td>
                </tr>` : ''}
                ${order.shippingAddress ? `
                <tr>
                  <td style="font-size:12px;color:#6b655e;padding-top:6px;vertical-align:top">Ship To</td>
                  <td align="right" style="font-size:12px;color:#1c1917;padding-top:6px">${_esc(order.shippingAddress)}</td>
                </tr>` : ''}
              </table>

              ${extraCardHtml || ''}

              <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#6b655e;margin-bottom:6px">Items in Your Order</div>
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:14px">
                ${itemsHtml}
              </table>

              <table width="100%" cellpadding="0" cellspacing="0" style="border-top:2px solid #efeae2;padding-top:10px;font-size:13px">
                <tr>
                  <td style="color:#6b655e;padding:3px 0">Subtotal</td>
                  <td align="right" style="color:#1c1917;padding:3px 0">${_money(order.subtotal)}</td>
                </tr>
                <tr>
                  <td style="color:#6b655e;padding:3px 0">Shipping &amp; Delivery</td>
                  <td align="right" style="color:#3f6b54;padding:3px 0">${Number(order.shippingCost) > 0 ? _money(order.shippingCost) : 'FREE'}</td>
                </tr>
                <tr>
                  <td style="font-size:15px;font-weight:700;color:#1c1917;padding-top:8px">Total Paid</td>
                  <td align="right" style="font-size:15px;font-weight:700;color:#b85c38;padding-top:8px">${_money(order.totalPaid)}</td>
                </tr>
              </table>

              <div style="margin-top:24px;text-align:center">
                <a href="${STORE_URL}" style="display:inline-block;background:#1c1917;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;padding:12px 24px;border-radius:10px">Visit Bazaar Store</a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px;background:#faf8f5;border-top:1px solid #efeae2;font-size:11px;color:#6b655e;text-align:center">
              BAZAAR Marketplace · Questions? Reply to this email and our fulfillment team will help.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function _sendViaResend({ to, subject, html, text, replyTo }) {
  const apiKey = _getApiKey();
  if (!apiKey) {
    throw new Error('RESEND_API_KEY is not configured.');
  }
  const payload = {
    from: getFromEmail(),
    to: [to],
    subject,
    html,
    text
  };
  if (replyTo && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(replyTo).trim())) {
    payload.reply_to = String(replyTo).trim();
  }
  const resp = await fetch(RESEND_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
  const raw = await resp.text();
  let parsed = {};
  try {
    parsed = JSON.parse(raw || '{}');
  } catch (_) {
    parsed = { message: raw };
  }
  if (!resp.ok) {
    const errMsg = parsed.message || parsed.error?.message || `Resend error (${resp.status})`;
    const err = new Error(errMsg);
    err.statusCode = resp.status;
    throw err;
  }
  return parsed;
}

async function sendOrderReceivedEmail(order) {
  const subject = `Order Confirmed #${order.orderNumber} — We've received your Bazaar order`;
  const html = _wrapLayout({
    badgeText: 'ORDER RECEIVED',
    badgeBg: '#3f6b54',
    title: 'Thanks for your Bazaar order!',
    intro: `we've received order #${order.orderNumber} and our fulfillment team is preparing your items now. You'll receive another email with tracking details as soon as your package ships.`,
    order,
    extraCardHtml: ''
  });
  const lines = (order.items || []).map(i => `- ${i.name || 'Item'} x${i.qty || 1} (${_money((parseFloat(String(i.price || 0).replace(/[$,]/g, '')) || 0) * (Number(i.qty) || 1))})`);
  const text = [
    `Hi ${order.customerName || 'Customer'},`,
    '',
    `We've received your Bazaar order #${order.orderNumber} and our team is preparing it for shipment.`,
    order.deliveryEstimate ? `Estimated Delivery: ${order.deliveryEstimate}` : '',
    order.shippingAddress ? `Ship To: ${order.shippingAddress}` : '',
    '',
    'Items:',
    ...lines,
    '',
    `Subtotal: ${_money(order.subtotal)}`,
    `Shipping & Delivery: ${Number(order.shippingCost) > 0 ? _money(order.shippingCost) : 'FREE'}`,
    `Total Paid: ${_money(order.totalPaid)}`,
    '',
    `View store: ${STORE_URL}`
  ].filter(Boolean).join('\n');

  return _sendViaResend({ to: order.customerEmail, subject, html, text });
}

async function sendOrderShippedEmail(order) {
  const carrier = order.carrier || 'Bazaar Express Fulfillment';
  const tracking = order.trackingNumber || `BZRTRK-${String(order.orderNumber).slice(-6)}`;
  const eta = order.eta || order.deliveryEstimate || '2–4 business days';
  const subject = `Your Bazaar Order #${order.orderNumber} Has Shipped!`;
  const extraCardHtml = `
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f2f7f4;border:1px solid #cce0d4;border-radius:12px;padding:14px 16px;margin-bottom:18px">
      <tr>
        <td style="font-size:12px;font-weight:700;color:#3f6b54" colspan="2">SHIPMENT &amp; TRACKING DETAILS</td>
      </tr>
      <tr>
        <td style="font-size:12px;color:#57534e;padding-top:8px">Carrier</td>
        <td align="right" style="font-size:12px;font-weight:600;color:#1c1917;padding-top:8px">${_esc(carrier)}</td>
      </tr>
      <tr>
        <td style="font-size:12px;color:#57534e;padding-top:6px">Tracking Number</td>
        <td align="right" style="font-size:12px;font-weight:700;color:#1c1917;padding-top:6px;font-family:monospace">${_esc(tracking)}</td>
      </tr>
      <tr>
        <td style="font-size:12px;color:#57534e;padding-top:6px">Arrival Window</td>
        <td align="right" style="font-size:12px;font-weight:600;color:#3f6b54;padding-top:6px">${_esc(eta)}</td>
      </tr>
    </table>
  `;
  const html = _wrapLayout({
    badgeText: 'SHIPPED',
    badgeBg: '#b85c38',
    title: 'Your Bazaar items are on the way!',
    intro: `great news — order #${order.orderNumber} has shipped and is on its way to you.`,
    order,
    extraCardHtml
  });
  const lines = (order.items || []).map(i => `- ${i.name || 'Item'} x${i.qty || 1}`);
  const text = [
    `Hi ${order.customerName || 'Customer'},`,
    '',
    `Great news! Your Bazaar order #${order.orderNumber} has shipped.`,
    `Carrier: ${carrier}`,
    `Tracking Number: ${tracking}`,
    `Arrival Window: ${eta}`,
    order.shippingAddress ? `Destination: ${order.shippingAddress}` : '',
    '',
    'Shipped Items:',
    ...lines,
    '',
    `Visit store: ${STORE_URL}`
  ].filter(Boolean).join('\n');

  return _sendViaResend({ to: order.customerEmail, subject, html, text });
}

function _buildOwnerLeadCard(order, noteText) {
  const sourceLabel = order.trafficSource || 'Direct';
  return `
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3efe9;border:1px solid #e7e1d8;border-radius:12px;padding:14px 16px;margin-bottom:18px">
      <tr>
        <td style="font-size:12px;font-weight:700;color:#1c1917" colspan="2">BUYER &amp; CHANNEL DETAILS</td>
      </tr>
      <tr>
        <td style="font-size:12px;color:#57534e;padding-top:8px">Buyer Name</td>
        <td align="right" style="font-size:12px;font-weight:600;color:#1c1917;padding-top:8px">${_esc(order.customerName || 'Customer')}</td>
      </tr>
      <tr>
        <td style="font-size:12px;color:#57534e;padding-top:6px">Buyer Email</td>
        <td align="right" style="font-size:12px;font-weight:600;color:#b85c38;padding-top:6px">${_esc(order.customerEmail || 'Not provided')}</td>
      </tr>
      ${order.customerPhone ? `
      <tr>
        <td style="font-size:12px;color:#57534e;padding-top:6px">Phone</td>
        <td align="right" style="font-size:12px;color:#1c1917;padding-top:6px">${_esc(order.customerPhone)}</td>
      </tr>` : ''}
      <tr>
        <td style="font-size:12px;color:#57534e;padding-top:6px">Traffic Source</td>
        <td align="right" style="font-size:12px;font-weight:700;color:#3f6b54;padding-top:6px">${_esc(sourceLabel)}</td>
      </tr>
      ${noteText ? `
      <tr>
        <td colspan="2" style="font-size:11.5px;color:#57534e;padding-top:10px;border-top:1px solid #e7e1d8;margin-top:8px">${_esc(noteText)}</td>
      </tr>` : ''}
    </table>
  `;
}

function normalizeChannelBadge(source) {
  const s = String(source || '').toLowerCase();
  if (s.includes('amazon') || s.includes('amzn')) return { key: 'amazon', tag: 'AMAZON SALE', badge: 'AMAZON MARKETPLACE', bg: '#d97706' };
  if (s.includes('walmart')) return { key: 'walmart', tag: 'WALMART SALE', badge: 'WALMART MARKETPLACE', bg: '#0071ce' };
  if (s.includes('tiktok')) return { key: 'tiktok', tag: 'TIKTOK SHOP SALE', badge: 'TIKTOK SHOP', bg: '#111827' };
  if (s.includes('pinterest')) return { key: 'pinterest', tag: 'PINTEREST SALE', badge: 'PINTEREST CATALOG', bg: '#bd081c' };
  if (s.includes('facebook') || s.includes('meta') || s.includes('instagram')) return { key: 'facebook', tag: 'FACEBOOK / META SALE', badge: 'META (FB / IG)', bg: '#1877f2' };
  if (s.includes('google')) return { key: 'google', tag: 'GOOGLE SHOPPING SALE', badge: 'GOOGLE SHOPPING', bg: '#3f6b54' };
  return { key: 'direct', tag: 'BAZAAR SALE', badge: 'PAID · READY TO SHIP', bg: '#3f6b54' };
}

function _buildSourcingSheetHtml(sourcingSummary) {
  if (!sourcingSummary || !Array.isArray(sourcingSummary.plan) || sourcingSummary.plan.length === 0) return '';
  const rows = sourcingSummary.plan.map(p => {
    const m = p.bestMatch || {};
    const lc = p.liveCheck || null;
    const statusTxt = p.outreachStatus === 'emailed_supplier'
      ? '✓ Auto-Emailed Supplier'
      : '📋 Ready for Manual Fulfillment';
    const buyUrl = (lc && lc.directBuyUrl) || m.sourceUrl || '';
    const srcLink = buyUrl
      ? `<a href="${_esc(buyUrl)}" style="color:#b85c38;font-weight:700;text-decoration:underline">${_esc(m.supplierName || 'Supplier')} — Order Directly on Supplier Site ↗</a>`
      : _esc(m.supplierName || 'Supplier');
    const liveLine = lc && lc.statusLabel
      ? `<br><span style="color:${lc.inStock === true ? '#3f6b54' : (lc.exists === false ? '#b9382c' : '#854d0e')};font-weight:700">${_esc(lc.statusLabel)}${lc.supplierPrice ? ' · Supplier Price ' + _esc(lc.supplierPrice) : ''}</span>`
      : '';
    const recScoreBadge = Number.isFinite(Number(m.recommendationScore))
      ? `<br><span style="background:#3f6b54;color:#fff;padding:1px 6px;border-radius:999px;font-size:10px;font-weight:700">⭐ Recommended ${Number(m.recommendationScore)}/100 (${_esc(m.grade || '')})</span>${Array.isArray(m.reasons) && m.reasons.length ? ' <span style="color:#57534e;font-size:11px">· ' + _esc(m.reasons.slice(0, 2).join(' · ')) + '</span>' : ''}${Number(m.netProfitUsd) > 0 ? ' <span style="color:#3f6b54;font-weight:700;font-size:11px">· Est. Profit ' + _money(m.netProfitUsd) + ' (' + Number(m.marginPct || 0).toFixed(1) + '%)</span>' : ''}`
      : '';
    return `
      <tr>
        <td style="padding:7px 0;border-bottom:1px solid #e7e1d8;font-size:12px;color:#1c1917">
          <strong>${_esc(p.itemName)}</strong> (x${Number(p.qty || 1)})<br>
          <span style="color:#57534e">Closest Source: ${srcLink} · ${_esc(m.supplierLocation || '')}</span>${recScoreBadge}${liveLine}
        </td>
        <td align="right" style="padding:7px 0;border-bottom:1px solid #e7e1d8;font-size:11.5px;color:#3f6b54;font-weight:700;white-space:nowrap">
          ${Number(m.distanceMiles || 0).toFixed(0)} mi · ${_esc(m.estimatedDays || '')}<br>
          <span style="color:#57534e;font-weight:600">${statusTxt}</span>
        </td>
      </tr>
    `;
  }).join('');
  return `
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#faf8f5;border:1px solid #e7e1d8;border-radius:12px;padding:14px 16px;margin-bottom:18px">
      <tr>
        <td style="font-size:12px;font-weight:700;color:#1c1917" colspan="2">SHORTEST-PATH SOURCING SHEET (${_esc(sourcingSummary.buyerGeo?.label || 'Buyer Location')})</td>
      </tr>
      ${rows}
    </table>
  `;
}

async function sendOwnerCheckoutStartedAlert(order) {
  const ownerEmail = getOwnerAlertEmail();
  const ch = normalizeChannelBadge(order.trafficSource);
  const subject = `🛒 [${ch.badge}] Checkout Started #${order.orderNumber} (${_money(order.totalPaid)}) — ${order.customerName || 'Customer'}`;
  const note = 'This buyer filled out shipping details and clicked Pay with Stripe. A PAID confirmation email will follow automatically if they finish payment; otherwise you can reply directly to this email to follow up.';
  const html = _wrapLayout({
    badgeText: `BUYER LEAD · ${ch.badge}`,
    badgeBg: ch.bg === '#3f6b54' ? '#b85c38' : ch.bg,
    title: `Shopper started Stripe Checkout (${ch.badge})`,
    intro: `here is a live buyer lead on Bazaar (#${order.orderNumber} via ${order.trafficSource || 'Direct'}).`,
    order: { ...order, customerName: 'Bazaar Owner' },
    extraCardHtml: _buildOwnerLeadCard(order, note)
  });
  const lines = (order.items || []).map(i => `- ${i.name || 'Item'} x${i.qty || 1} (${_money((parseFloat(String(i.price || 0).replace(/[$,]/g, '')) || 0) * (Number(i.qty) || 1))})`);
  const text = [
    `New Buyer Checkout Started (${ch.badge}): #${order.orderNumber}`,
    `Buyer: ${order.customerName || 'Customer'} (${order.customerEmail || ''})`,
    order.customerPhone ? `Phone: ${order.customerPhone}` : '',
    order.shippingAddress ? `Ship To: ${order.shippingAddress}` : '',
    `Traffic Source: ${order.trafficSource || 'Direct'}`,
    '',
    'Items:',
    ...lines,
    '',
    `Total: ${_money(order.totalPaid)}`,
    note,
    `Admin panel: ${STORE_URL}`
  ].filter(Boolean).join('\n');

  return _sendViaResend({ to: ownerEmail, subject, html, text, replyTo: order.customerEmail });
}

async function sendOwnerOrderPaidAlert(order, sourcingSummary = null) {
  const ownerEmail = getOwnerAlertEmail();
  const ch = normalizeChannelBadge(order.trafficSource);
  const subject = `💰 [${ch.tag}] Order #${order.orderNumber} (${_money(order.totalPaid)}) — Ready to Ship`;
  const note = 'Payment succeeded! Open Bazaar Admin → Global Sourcing to view the closest warehouse link & buyer address for manual shipping (or Orders & Shipments to add tracking).';
  const sourcingHtml = _buildSourcingSheetHtml(sourcingSummary);
  const html = _wrapLayout({
    badgeText: `${ch.badge} · PAID`,
    badgeBg: ch.bg,
    title: `${ch.tag} #${order.orderNumber} (${_money(order.totalPaid)})`,
    intro: `you received a completed payment via ${order.trafficSource || 'Direct'}.`,
    order: { ...order, customerName: 'Bazaar Owner' },
    extraCardHtml: sourcingHtml + _buildOwnerLeadCard(order, note)
  });
  const lines = (order.items || []).map(i => `- ${i.name || 'Item'} x${i.qty || 1} (${_money((parseFloat(String(i.price || 0).replace(/[$,]/g, '')) || 0) * (Number(i.qty) || 1))})`);
  const srcLines = (sourcingSummary && Array.isArray(sourcingSummary.plan))
    ? sourcingSummary.plan.map(p => `- ${p.itemName} -> ${p.bestMatch?.supplierName || ''} (${p.bestMatch?.supplierLocation || ''}, ${Number(p.bestMatch?.distanceMiles || 0).toFixed(0)} mi) ${p.bestMatch?.sourceUrl || ''}`)
    : [];
  const text = [
    `${ch.tag} #${order.orderNumber} — ${_money(order.totalPaid)}`,
    `Buyer: ${order.customerName || 'Customer'} (${order.customerEmail || ''})`,
    order.customerPhone ? `Phone: ${order.customerPhone}` : '',
    order.shippingAddress ? `Ship To: ${order.shippingAddress}` : '',
    `Channel: ${order.trafficSource || 'Direct'}`,
    '',
    'Items:',
    ...lines,
    ...(srcLines.length ? ['', 'Closest Worldwide Sources:', ...srcLines] : []),
    '',
    `Total Paid: ${_money(order.totalPaid)}`,
    note,
    `Open Bazaar Admin: ${STORE_URL}`
  ].filter(Boolean).join('\n');

  return _sendViaResend({ to: ownerEmail, subject, html, text, replyTo: order.customerEmail });
}

async function sendSupplierProcurementEmail({ toEmail, supplierName, order, item, distanceMiles, buyerLocation }) {
  const ownerEmail = getOwnerAlertEmail();
  const qty = Math.max(1, Number(item?.qty) || 1);
  const itemName = String(item?.name || item?.title || 'Bazaar Order Item');
  const sku = String(item?.id || item?.sku || '');
  const subject = `📦 Fulfillment Request — Order #${order.orderNumber} (${itemName} x${qty})`;
  const html = _wrapLayout({
    badgeText: 'FULFILLMENT REQUEST',
    badgeBg: '#1c1917',
    title: `Fulfillment request for #${order.orderNumber}`,
    intro: `please confirm stock & fulfillment to our customer in ${buyerLocation || order.shippingAddress || 'the destination region'} (~${Number(distanceMiles || 0).toFixed(0)} mi shortest-path route).`,
    order: {
      orderNumber: order.orderNumber,
      customerName: supplierName || 'Supplier Team',
      customerEmail: toEmail,
      deliveryEstimate: order.deliveryEstimate || 'Standard Tracked Shipping',
      shippingAddress: order.shippingAddress || buyerLocation || '',
      items: [{ name: sku ? `${itemName} [SKU: ${sku}]` : itemName, qty, price: Number(item?.price || 0) }],
      subtotal: Number(item?.price || 0) * qty,
      shippingCost: 0,
      totalPaid: Number(item?.price || 0) * qty
    },
    extraCardHtml: `<div style="background:#f3efe9;border-radius:10px;padding:12px 14px;font-size:12.5px;color:#1c1917;margin-bottom:14px"><strong>Buyer Ship-To:</strong><br>${_esc(order.customerName || 'Customer')}<br>${_esc(order.shippingAddress || buyerLocation || '')}${order.customerPhone ? '<br>Phone: ' + _esc(order.customerPhone) : ''}</div>`
  });
  const text = [
    `Hello ${supplierName || 'Supplier Team'},`,
    '',
    `Please fulfill / confirm availability for Bazaar Order #${order.orderNumber}:`,
    `Item: ${itemName}${sku ? ' (SKU: ' + sku + ')' : ''} x${qty}`,
    `Ship To: ${order.customerName || 'Customer'}, ${order.shippingAddress || buyerLocation || ''}`,
    `Channel: ${order.trafficSource || 'Direct'}`,
    '',
    `Reply directly to this email (${ownerEmail}) with invoice / tracking details.`,
  ].join('\n');
  return _sendViaResend({ to: toEmail, subject, html, text, replyTo: ownerEmail });
}

async function sendOwnerTestAlert() {
  const ownerEmail = getOwnerAlertEmail();
  const subject = '✓ Bazaar Owner Alerts Active — Buyer & Transaction Notifications';
  const sampleOrder = {
    orderNumber: 'TEST-ALERT',
    customerName: 'Bazaar Owner',
    customerEmail: ownerEmail,
    deliveryEstimate: 'Instant notifications enabled',
    shippingAddress: '3 Oak Run Rd, Laurel, MD 20724',
    items: [{ name: 'Owner Alert & Buyer Tracker Verification', qty: 1, price: 0 }],
    subtotal: 0,
    shippingCost: 0,
    totalPaid: 0
  };
  const html = _wrapLayout({
    badgeText: 'OWNER ALERTS ACTIVE',
    badgeBg: '#3f6b54',
    title: 'Your Bazaar owner alerts are working!',
    intro: 'this test confirms you will receive instant emails here whenever a buyer starts Stripe checkout or completes a paid order.',
    order: sampleOrder,
    extraCardHtml: ''
  });
  const text = `Your Bazaar owner alerts are active for ${ownerEmail}. You will receive instant emails when a buyer starts Stripe checkout or completes a payment. Store: ${STORE_URL}`;
  return _sendViaResend({ to: ownerEmail, subject, html, text });
}

async function sendOwnerLowStockAlert(alerts, orderNumber) {
  if (!Array.isArray(alerts) || alerts.length === 0) return null;
  const ownerEmail = getOwnerAlertEmail();
  const subject = `⚠️ Low Stock Alert on Bazaar — ${alerts.length} SKU${alerts.length > 1 ? 's' : ''} Need Restock`;
  const rowsHtml = alerts.map(a => `
    <tr>
      <td style="padding:8px 0;border-bottom:1px solid #ece6dd;font-size:13px;color:#1c1917">
        <strong>${_esc(a.productName || a.sku)}</strong>
        <div style="font-size:11px;color:#6b655e">SKU: ${_esc(a.sku)} · Source: ${_esc(a.fulfillmentSource)}</div>
      </td>
      <td align="right" style="padding:8px 0;border-bottom:1px solid #ece6dd;font-size:13px;font-weight:700;color:#b9382c;white-space:nowrap">
        ${Number(a.onHand)} left (min ${Number(a.lowStockThreshold)})
      </td>
    </tr>
  `).join('');
  const extraCardHtml = `
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#fdf3f2;border:1px solid #f0c9c4;border-radius:12px;padding:14px 16px;margin-bottom:18px">
      <tr>
        <td style="font-size:12px;font-weight:700;color:#b9382c" colspan="2">LOW STOCK SKUS (TRIGGERED BY #${_esc(orderNumber || 'ORDER')})</td>
      </tr>
      ${rowsHtml}
    </table>
  `;
  const html = _wrapLayout({
    badgeText: 'LOW STOCK ALERT',
    badgeBg: '#b9382c',
    title: 'Restock or pause low-inventory SKUs',
    intro: 'an order just decremented your Bazaar stock below threshold. Open Inventory & Fulfillment in Bazaar Admin to restock or pause so customers never buy an out-of-stock item.',
    order: {
      orderNumber: orderNumber || 'INVENTORY',
      customerName: 'Bazaar Owner',
      customerEmail: ownerEmail,
      items: alerts.map(a => ({ name: `${a.productName || a.sku} (${a.onHand} left)`, qty: 1, price: 0 })),
      subtotal: 0,
      shippingCost: 0,
      totalPaid: 0
    },
    extraCardHtml
  });
  const text = [
    `Low Stock Alert on Bazaar (triggered by #${orderNumber || 'ORDER'}):`,
    ...alerts.map(a => `- ${a.sku} (${a.productName || a.sku}): ${a.onHand} left (threshold ${a.lowStockThreshold}, source ${a.fulfillmentSource})`),
    `Manage inventory: ${STORE_URL}`
  ].join('\n');
  return _sendViaResend({ to: ownerEmail, subject, html, text });
}

const EMAIL_VALID_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const COURIER_TIME_LABELS = {
  asap: 'ASAP (30–60 min)',
  '1hr': 'Within 1 Hour',
  '2hr': 'Within 2 Hours',
  sameday: 'Same Day',
  nextday: 'Next Day'
};

function _courierBookingAdapterOrder(booking, recipientName, deliveryLabel) {
  return {
    orderNumber: booking.bookingCode,
    customerName: recipientName || booking.customerName || 'Customer',
    customerEmail: booking.customerEmail || '',
    deliveryEstimate: deliveryLabel || (COURIER_TIME_LABELS[booking.preferredTime] || booking.preferredTime || 'ASAP'),
    shippingAddress: booking.deliveryAddress || '',
    items: [{ name: `${booking.storeName || 'Local Pickup'}: ${booking.items || 'Courier Package'}`, qty: 1, price: Number(booking.deliveryFee || 0) }],
    subtotal: Number(booking.deliveryFee || 0),
    shippingCost: 0,
    totalPaid: Number(booking.deliveryFee || 0)
  };
}

async function sendCourierBookingOwnerAlert(booking) {
  const ownerEmail = getOwnerAlertEmail();
  const subject = `🚚 New Local Courier Booking ${booking.bookingCode} (${_money(booking.deliveryFee)}) — ${booking.storeName}`;
  const note = `Pickup: ${booking.pickupAddress} · Dropoff: ${booking.deliveryAddress} · Phone: ${booking.customerPhone}. Open Delivery Hub → Admin to assign a driver.`;
  const extraCardHtml = `
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3efe9;border:1px solid #e7e1d8;border-radius:12px;padding:14px 16px;margin-bottom:18px">
      <tr><td style="font-size:12px;font-weight:700;color:#1c1917" colspan="2">LOCAL COURIER REQUEST</td></tr>
      <tr><td style="font-size:12px;color:#57534e;padding-top:8px">Pickup Store</td><td align="right" style="font-size:12px;font-weight:600;color:#1c1917;padding-top:8px">${_esc(booking.storeName)}</td></tr>
      <tr><td style="font-size:12px;color:#57534e;padding-top:6px">Pickup Address</td><td align="right" style="font-size:12px;color:#1c1917;padding-top:6px">${_esc(booking.pickupAddress)}</td></tr>
      <tr><td style="font-size:12px;color:#57534e;padding-top:6px">Customer</td><td align="right" style="font-size:12px;font-weight:600;color:#1c1917;padding-top:6px">${_esc(booking.customerName)} (${_esc(booking.customerPhone)})</td></tr>
      ${booking.customerEmail ? `<tr><td style="font-size:12px;color:#57534e;padding-top:6px">Customer Email</td><td align="right" style="font-size:12px;color:#b85c38;padding-top:6px">${_esc(booking.customerEmail)}</td></tr>` : ''}
      ${booking.routeSummary ? `<tr><td style="font-size:12px;color:#57534e;padding-top:6px">Route</td><td align="right" style="font-size:12px;color:#3f6b54;padding-top:6px">${_esc(booking.routeSummary)}</td></tr>` : ''}
      ${booking.specialInstructions ? `<tr><td colspan="2" style="font-size:11.5px;color:#57534e;padding-top:10px;border-top:1px solid #e7e1d8">Notes: ${_esc(booking.specialInstructions)}</td></tr>` : ''}
    </table>
  `;
  const html = _wrapLayout({
    badgeText: 'COURIER · NEW BOOKING',
    badgeBg: '#b85c38',
    title: `New Courier Booking ${booking.bookingCode}`,
    intro: `a customer requested a local Bazaar courier pickup (${COURIER_TIME_LABELS[booking.preferredTime] || booking.preferredTime}).`,
    order: _courierBookingAdapterOrder(booking, 'Bazaar Dispatch'),
    extraCardHtml
  });
  const text = [
    `New Local Courier Booking: ${booking.bookingCode}`,
    `Store: ${booking.storeName} (${booking.pickupAddress})`,
    `Dropoff: ${booking.deliveryAddress}`,
    `Items: ${booking.items}`,
    `Customer: ${booking.customerName} | ${booking.customerPhone}${booking.customerEmail ? ' | ' + booking.customerEmail : ''}`,
    `Fee: ${_money(booking.deliveryFee)}`,
    note,
    `Dispatch: ${STORE_URL}`
  ].join('\n');
  return _sendViaResend({ to: ownerEmail, subject, html, text, replyTo: booking.customerEmail });
}

async function sendCourierBookingCustomerEmail(booking) {
  if (!EMAIL_VALID_RE.test(String(booking.customerEmail || '').trim())) return null;
  const subject = `🚚 Bazaar Courier Confirmed — ${booking.bookingCode}`;
  const extraCardHtml = `
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3efe9;border:1px solid #e7e1d8;border-radius:12px;padding:14px 16px;margin-bottom:18px">
      <tr><td style="font-size:12px;font-weight:700;color:#1c1917" colspan="2">PICKUP &amp; ROUTE</td></tr>
      <tr><td style="font-size:12px;color:#57534e;padding-top:8px">Pickup Store</td><td align="right" style="font-size:12px;font-weight:600;color:#1c1917;padding-top:8px">${_esc(booking.storeName)}</td></tr>
      <tr><td style="font-size:12px;color:#57534e;padding-top:6px">Pickup Address</td><td align="right" style="font-size:12px;color:#1c1917;padding-top:6px">${_esc(booking.pickupAddress)}</td></tr>
      ${booking.routeSummary ? `<tr><td style="font-size:12px;color:#57534e;padding-top:6px">Route Estimate</td><td align="right" style="font-size:12px;color:#3f6b54;padding-top:6px">${_esc(booking.routeSummary)}</td></tr>` : ''}
    </table>
  `;
  const html = _wrapLayout({
    badgeText: 'BOOKING CONFIRMED',
    badgeBg: '#3f6b54',
    title: 'Your Bazaar courier request is confirmed',
    intro: `we received your local courier booking. Track progress anytime inside Bazaar Delivery Hub using confirmation code ${booking.bookingCode}.`,
    order: _courierBookingAdapterOrder(booking, booking.customerName),
    extraCardHtml
  });
  const text = [
    `Bazaar Courier Booking Confirmed: ${booking.bookingCode}`,
    `Pickup: ${booking.storeName} — ${booking.pickupAddress}`,
    `Deliver To: ${booking.deliveryAddress}`,
    `Items: ${booking.items}`,
    `Estimated Fee: ${_money(booking.deliveryFee)}`,
    `Track your delivery on Bazaar: ${STORE_URL}`
  ].join('\n');
  return _sendViaResend({ to: booking.customerEmail.trim(), subject, html, text });
}

async function sendCourierStatusUpdateEmail(booking) {
  if (!EMAIL_VALID_RE.test(String(booking.customerEmail || '').trim())) return null;
  const statusMap = {
    assigned: { badge: 'DRIVER ASSIGNED', color: '#1c1917', title: 'A Bazaar driver accepted your delivery', intro: 'a verified driver is now assigned to pick up your order.' },
    picked_up: { badge: 'PICKED UP', color: '#b85c38', title: 'Your courier picked up the order', intro: `your driver has picked up your items from ${booking.storeName || 'the store'}.` },
    in_transit: { badge: 'ON THE WAY', color: '#3f6b54', title: 'Your courier is in transit to you', intro: 'your Bazaar courier is heading to your delivery address now.' },
    delivered: { badge: 'DELIVERED', color: '#3f6b54', title: 'Your courier delivery is complete!', intro: 'your order has been delivered. Open Delivery Hub → My Bookings to confirm receipt.' }
  };
  const meta = statusMap[booking.status];
  if (!meta) return null;
  const subject = `🚚 Courier Update (${meta.badge}) — ${booking.bookingCode}`;
  const extraCardHtml = booking.driverName ? `
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3efe9;border:1px solid #e7e1d8;border-radius:12px;padding:14px 16px;margin-bottom:18px">
      <tr><td style="font-size:12px;font-weight:700;color:#1c1917" colspan="2">ASSIGNED DRIVER</td></tr>
      <tr><td style="font-size:12px;color:#57534e;padding-top:8px">Driver</td><td align="right" style="font-size:12px;font-weight:600;color:#1c1917;padding-top:8px">${_esc(booking.driverName)}</td></tr>
      ${booking.driverVehicle ? `<tr><td style="font-size:12px;color:#57534e;padding-top:6px">Vehicle</td><td align="right" style="font-size:12px;color:#1c1917;padding-top:6px">${_esc(booking.driverVehicle)}</td></tr>` : ''}
      ${booking.driverPhone ? `<tr><td style="font-size:12px;color:#57534e;padding-top:6px">Phone</td><td align="right" style="font-size:12px;color:#3f6b54;padding-top:6px">${_esc(booking.driverPhone)}</td></tr>` : ''}
    </table>
  ` : '';
  const html = _wrapLayout({
    badgeText: meta.badge,
    badgeBg: meta.color,
    title: meta.title,
    intro: meta.intro,
    order: _courierBookingAdapterOrder(booking, booking.customerName, meta.badge),
    extraCardHtml
  });
  const text = [
    `Bazaar Courier Update (${meta.badge}): ${booking.bookingCode}`,
    booking.driverName ? `Driver: ${booking.driverName}${booking.driverPhone ? ' (' + booking.driverPhone + ')' : ''}` : '',
    `Deliver To: ${booking.deliveryAddress}`,
    `Open Delivery Hub: ${STORE_URL}`
  ].filter(Boolean).join('\n');
  return _sendViaResend({ to: booking.customerEmail.trim(), subject, html, text });
}

async function sendDriverRegistrationOwnerAlert(driver) {
  const ownerEmail = getOwnerAlertEmail();
  const subject = `🚗 New Driver Application — ${driver.fullName} (ZIP ${driver.serviceZip || 'N/A'})`;
  const extraCardHtml = `
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3efe9;border:1px solid #e7e1d8;border-radius:12px;padding:14px 16px;margin-bottom:18px">
      <tr><td style="font-size:12px;font-weight:700;color:#1c1917" colspan="2">APPLICANT DETAILS</td></tr>
      <tr><td style="font-size:12px;color:#57534e;padding-top:8px">Name</td><td align="right" style="font-size:12px;font-weight:600;color:#1c1917;padding-top:8px">${_esc(driver.fullName)}</td></tr>
      <tr><td style="font-size:12px;color:#57534e;padding-top:6px">Email</td><td align="right" style="font-size:12px;color:#b85c38;padding-top:6px">${_esc(driver.email)}</td></tr>
      <tr><td style="font-size:12px;color:#57534e;padding-top:6px">Phone</td><td align="right" style="font-size:12px;color:#1c1917;padding-top:6px">${_esc(driver.phone)}</td></tr>
      <tr><td style="font-size:12px;color:#57534e;padding-top:6px">Vehicle</td><td align="right" style="font-size:12px;color:#1c1917;padding-top:6px">${_esc([driver.vehicleType, driver.vehicleDetails].filter(Boolean).join(' · '))}</td></tr>
      <tr><td style="font-size:12px;color:#57534e;padding-top:6px">Insurance / State</td><td align="right" style="font-size:12px;color:#3f6b54;padding-top:6px">${_esc(driver.insuranceProvider)} (${_esc(driver.licenseState || 'US')})</td></tr>
    </table>
  `;
  const html = _wrapLayout({
    badgeText: 'DRIVER APPLICATION',
    badgeBg: '#1c1917',
    title: `New Courier Driver Application: ${driver.fullName}`,
    intro: 'a new driver submitted an application and consent forms. Open Bazaar Delivery Hub → Admin to review and approve or suspend.',
    order: {
      orderNumber: String(driver.id || 'DRIVER').slice(0, 8).toUpperCase(),
      customerName: 'Bazaar Admin',
      customerEmail: ownerEmail,
      deliveryEstimate: `Service ZIP ${driver.serviceZip || 'N/A'}`,
      shippingAddress: `${driver.vehicleType || 'Vehicle'} · ${driver.insuranceProvider || ''}`,
      items: [{ name: `Driver Application: ${driver.fullName}`, qty: 1, price: 0 }],
      subtotal: 0,
      shippingCost: 0,
      totalPaid: 0
    },
    extraCardHtml
  });
  const text = `New Bazaar driver application from ${driver.fullName} (${driver.email}, ${driver.phone}), ZIP ${driver.serviceZip}, Vehicle: ${driver.vehicleType} ${driver.vehicleDetails}, Insurance: ${driver.insuranceProvider}. Review in Delivery Hub -> Admin: ${STORE_URL}`;
  return _sendViaResend({ to: ownerEmail, subject, html, text, replyTo: driver.email });
}

async function sendCourierIssueAlert(booking, issueNote) {
  const ownerEmail = getOwnerAlertEmail();
  const subject = `⚠️ Courier Issue Reported — ${booking.bookingCode} (${booking.customerName})`;
  const extraCardHtml = `
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#fdf3f2;border:1px solid #f0c9c4;border-radius:12px;padding:14px 16px;margin-bottom:18px">
      <tr><td style="font-size:12px;font-weight:700;color:#b9382c" colspan="2">REPORTED ISSUE DETAILS</td></tr>
      <tr><td colspan="2" style="font-size:13px;color:#1c1917;padding-top:8px">${_esc(issueNote)}</td></tr>
      <tr><td style="font-size:12px;color:#57534e;padding-top:8px">Customer</td><td align="right" style="font-size:12px;color:#1c1917;padding-top:8px">${_esc(booking.customerName)} (${_esc(booking.customerPhone)})</td></tr>
      ${booking.driverName ? `<tr><td style="font-size:12px;color:#57534e;padding-top:6px">Assigned Driver</td><td align="right" style="font-size:12px;color:#1c1917;padding-top:6px">${_esc(booking.driverName)} (${_esc(booking.driverPhone)})</td></tr>` : ''}
    </table>
  `;
  const html = _wrapLayout({
    badgeText: 'COURIER ISSUE',
    badgeBg: '#b9382c',
    title: `Delivery issue reported on ${booking.bookingCode}`,
    intro: 'a customer reported an issue with their local courier booking. Review in Delivery Hub → Admin.',
    order: _courierBookingAdapterOrder(booking, 'Bazaar Support', booking.status),
    extraCardHtml
  });
  const text = `Courier issue reported on ${booking.bookingCode} by ${booking.customerName} (${booking.customerPhone}): ${issueNote}. Open Delivery Hub -> Admin: ${STORE_URL}`;
  return _sendViaResend({ to: ownerEmail, subject, html, text, replyTo: booking.customerEmail });
}

module.exports = {
  isEmailConfigured,
  getFromEmail,
  getOwnerAlertEmail,
  sendOrderReceivedEmail,
  sendOrderShippedEmail,
  sendOwnerCheckoutStartedAlert,
  sendOwnerOrderPaidAlert,
  sendOwnerTestAlert,
  sendOwnerLowStockAlert,
  sendCourierBookingOwnerAlert,
  sendCourierBookingCustomerEmail,
  sendCourierStatusUpdateEmail,
  sendDriverRegistrationOwnerAlert,
  sendCourierIssueAlert,
  sendSupplierProcurementEmail
};
