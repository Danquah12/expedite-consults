// Server-rendered Store Compliance Policy Pages for Google Merchant Center,
// Meta Commerce Manager, Pinterest, Walmart Marketplace, TikTok Shop, Amazon, Newegg & Etsy.
const STORE_URL = 'https://bazaar-standalone.vercel.app';

const PAGES = {
  shipping: {
    title: 'Shipping Policy',
    desc: 'Handling times, USPS/UPS/FedEx carrier rates, delivery windows, local courier fees, and customs disclosure for Bazaar Marketplace.',
    body: `
      <h2>Order Handling &amp; Cutoff Time</h2>
      <p>Orders placed on Bazaar before <strong>2:00 PM ET (Monday–Friday)</strong> begin processing the same business day. Standard handling time is <strong>1–3 business days</strong> for in-stock items and <strong>2–4 business days</strong> for made-to-order custom apparel.</p>

      <h2>Shipping Rates &amp; Delivery Options</h2>
      <ul>
        <li><strong>Standard Tracked Shipping (Domestic US):</strong> $4.99 flat rate, or <strong>FREE on orders of $75.00+</strong> (3–6 business days via USPS Ground Advantage or UPS Ground).</li>
        <li><strong>Expedited Air Shipping (Domestic US):</strong> $14.99 (1–3 business days via UPS 2nd Day Air / FedEx 2Day).</li>
        <li><strong>Oversized Seasonal / Freight Items:</strong> $14.99 standard ground freight / $29.99 expedited saver.</li>
        <li><strong>Bazaar Local Courier Delivery (Eligible Metro Orders):</strong> Optional doorstep courier add-on of $5.99 (Standard 45–60 min final mile) or $9.99 (Express 20–30 min final mile) displayed at checkout.</li>
        <li><strong>International Hub Dispatch:</strong> $8.99 standard ($0 on $95+ import orders) / $22.99 DHL Express Worldwide. US customs pre-clearance (DDP) adds 2–3 business days; non-US DDU shipments may be subject to local import duties upon arrival.</li>
      </ul>

      <h2>Shipment Confirmation &amp; Tracking</h2>
      <p>Every order receives an immediate <strong>Order Confirmed</strong> email upon Stripe payment, followed by a <strong>Shipping Confirmation</strong> email with carrier name and tracking number once dispatched from our fulfillment hub.</p>
    `
  },
  returns: {
    title: 'Return & Refund Policy',
    desc: '30-day return window, condition requirements, return shipping instructions, and refund timelines for Bazaar Marketplace.',
    body: `
      <h2>30-Day Return Window</h2>
      <p>Bazaar Marketplace (operated by <strong>Expedite Consults LLC</strong>) accepts returns within <strong>30 calendar days</strong> of the confirmed delivery date. To be eligible for a return, items must be unused, unwashed, undamaged, and in their original packaging with all tags and accessories included.</p>

      <h2>Non-Returnable Items</h2>
      <p>Perishable pantry food items, opened personal care/beauty products, and custom made-to-order items are final sale unless damaged, defective, or incorrect upon arrival.</p>

      <h2>How to Start a Return</h2>
      <ol>
        <li>Email <a href="mailto:kasiedu@expediteconsults.com">kasiedu@expediteconsults.com</a> with your <strong>Order Number</strong> (e.g., <code>#BZR-XXXXXXXX</code>) and the reason for your return (attach photos if the item arrived damaged or defective).</li>
        <li>Our support team replies within <strong>1 business day</strong> with return authorization instructions and the US return warehouse address in <strong>Laurel, MD, USA</strong>.</li>
        <li>Return shipping is free for defective, damaged, or wrong items; buyer-remorse returns may have actual return label costs deducted from the refund.</li>
      </ol>

      <h2>Refund Processing</h2>
      <p>Approved refunds are issued back to your original <strong>Stripe payment method</strong> within <strong>5–7 business days</strong> of receiving and inspecting the returned item.</p>
    `
  },
  privacy: {
    title: 'Privacy Policy',
    desc: 'How Bazaar Marketplace and Expedite Consults LLC collect, use, and safeguard customer personal and payment information.',
    body: `
      <h2>Information We Collect</h2>
      <p>When you browse, create an account, or place an order on Bazaar, we collect only the information needed to fulfill your purchase: your name, email address, phone number, shipping address, and order items.</p>

      <h2>Payment Security (Stripe PCI-DSS)</h2>
      <p>All payments on Bazaar are processed securely through <strong>Stripe Hosted Checkout</strong>. Credit/debit card numbers, CVC codes, and Apple/Google Pay tokens never touch or get stored on Bazaar servers.</p>

      <h2>Transactional Emails &amp; Account Sessions</h2>
      <p>We store user accounts and order records in encrypted Postgres storage solely for authentication (using signed <code>HttpOnly</code> session cookies) and to deliver order confirmation and shipping tracking updates via Resend from <code>auth@expediteconsults.com</code>. We do not sell or rent customer data to third parties.</p>

      <h2>Data Access &amp; Deletion Requests</h2>
      <p>To request a copy or permanent deletion of your account or order data, email <a href="mailto:kasiedu@expediteconsults.com">kasiedu@expediteconsults.com</a>.</p>
    `
  },
  terms: {
    title: 'Terms of Service',
    desc: 'Terms and conditions governing purchases and storefront usage on Bazaar Marketplace (Expedite Consults LLC).',
    body: `
      <h2>Storefront Operator</h2>
      <p>Bazaar Marketplace (<a href="${STORE_URL}">${STORE_URL}</a>) is operated by <strong>Expedite Consults LLC</strong>, headquartered in Laurel, Maryland, USA.</p>

      <h2>Pricing, Availability &amp; Orders</h2>
      <p>All product prices are listed in US Dollars (USD). Shipping and optional local delivery fees are displayed transparently prior to Stripe checkout confirmation. We reserve the right to cancel and refund any order affected by an upstream inventory stockout or pricing error.</p>

      <h2>Limitation of Liability &amp; Governing Law</h2>
      <p>Products are covered by our 30-day return guarantee for damaged or defective deliveries. To the extent permitted by law, total liability for any claim is limited to the purchase price paid for the order. These terms are governed by the laws of the State of Maryland, United States.</p>
    `
  },
  contact: {
    title: 'Contact & Business Information',
    desc: 'Customer support, order assistance, and verified US LLC merchant contact details for Bazaar Marketplace.',
    body: `
      <h2>Merchant &amp; Customer Support</h2>
      <table style="width:100%;border-collapse:collapse;margin:14px 0;font-size:14px">
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #e7e1d8;color:#6b655e;width:190px">Legal Business Name</td>
          <td style="padding:10px 0;border-bottom:1px solid #e7e1d8;font-weight:600">Expedite Consults LLC (dba Bazaar Marketplace)</td>
        </tr>
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #e7e1d8;color:#6b655e">Business Location</td>
          <td style="padding:10px 0;border-bottom:1px solid #e7e1d8;font-weight:600">Laurel, Maryland 20724, United States</td>
        </tr>
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #e7e1d8;color:#6b655e">Customer Support Email</td>
          <td style="padding:10px 0;border-bottom:1px solid #e7e1d8;font-weight:600"><a href="mailto:kasiedu@expediteconsults.com">kasiedu@expediteconsults.com</a></td>
        </tr>
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #e7e1d8;color:#6b655e">Order Notifications</td>
          <td style="padding:10px 0;border-bottom:1px solid #e7e1d8"><code>auth@expediteconsults.com</code></td>
        </tr>
        <tr>
          <td style="padding:10px 0;color:#6b655e">Support Hours</td>
          <td style="padding:10px 0">Monday – Friday, 9:00 AM – 6:00 PM ET (replies within 1 business day)</td>
        </tr>
      </table>

      <h2>Need Help With an Order?</h2>
      <p>Include your <strong>Order Number</strong> (e.g., <code>#BZR-XXXXXXXX</code>) when emailing <a href="mailto:kasiedu@expediteconsults.com">kasiedu@expediteconsults.com</a> for tracking updates, address changes prior to shipment, or return authorization.</p>
    `
  }
};

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).send('Method not allowed');
  }
  const key = String(req.query?.page || 'contact').trim().toLowerCase();
  const page = PAGES[key] || PAGES.contact;

  const navLinks = [
    ['shipping', 'Shipping Policy', '/shipping-policy'],
    ['returns', 'Return Policy', '/return-policy'],
    ['privacy', 'Privacy Policy', '/privacy-policy'],
    ['terms', 'Terms of Service', '/terms'],
    ['contact', 'Contact', '/contact']
  ].map(([k, label, href]) => {
    const active = k === (PAGES[key] ? key : 'contact');
    return `<a href="${href}" style="text-decoration:none;font-size:12.5px;font-weight:${active ? '700' : '500'};color:${active ? '#b85c38' : '#57534e'};padding:6px 10px;border-radius:8px;background:${active ? '#faf8f5' : 'transparent'};border:1px solid ${active ? '#e7e1d8' : 'transparent'}">${label}</a>`;
  }).join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1.0">
  <title>${page.title} — Bazaar Marketplace</title>
  <meta name="description" content="${page.desc}">
  <style>
    body{margin:0;background:#faf8f5;color:#1c1917;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;line-height:1.65}
    .wrap{max-width:780px;margin:0 auto;padding:28px 18px 60px}
    .top{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:20px}
    .brand{font-size:18px;font-weight:800;letter-spacing:.08em;color:#1c1917;text-decoration:none}
    .back{font-size:13px;font-weight:600;color:#fff;background:#1c1917;padding:8px 14px;border-radius:9px;text-decoration:none}
    .nav{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:20px}
    .card{background:#ffffff;border:1px solid rgba(28,25,23,.10);border-radius:16px;padding:30px;box-shadow:0 8px 28px rgba(28,25,23,.05)}
    h1{margin:0 0 8px;font-size:28px;color:#1c1917}
    .meta{font-size:12.5px;color:#6b655e;margin-bottom:22px;padding-bottom:14px;border-bottom:1px solid #efeae2}
    h2{margin:24px 0 8px;font-size:17px;color:#1c1917}
    p,li{font-size:14px;color:#44403c}
    ul,ol{padding-left:20px}
    li{margin-bottom:6px}
    a{color:#b85c38}
    code{background:#faf8f5;padding:2px 6px;border-radius:5px;font-size:12.5px;border:1px solid #e7e1d8}
    footer{margin-top:26px;text-align:center;font-size:12px;color:#6b655e}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="top">
      <a class="brand" href="${STORE_URL}">BAZAAR</a>
      <a class="back" href="${STORE_URL}">← Back to Storefront</a>
    </div>
    <nav class="nav" aria-label="Store policies">${navLinks}</nav>
    <main class="card">
      <h1>${page.title}</h1>
      <div class="meta">Bazaar Marketplace · Operated by Expedite Consults LLC · Laurel, MD, USA · Last updated November 2026</div>
      ${page.body}
    </main>
    <footer>© 2026 Bazaar Marketplace · Expedite Consults LLC · <a href="mailto:kasiedu@expediteconsults.com">kasiedu@expediteconsults.com</a></footer>
  </div>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return res.status(200).send(html);
};
