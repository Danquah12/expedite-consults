// Serverless Neon Postgres Worldwide Shortest-Path Supplier Directory & Order Sourcing Router for Bazaar.
const crypto = require('crypto');
const { neon } = require('@neondatabase/serverless');

function _getUrl() {
  return (process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
}

function isSourcingDbConfigured() {
  return Boolean(_getUrl());
}

function _getSql() {
  if (!globalThis._bzrNeonSql) {
    const url = _getUrl();
    if (!url) throw new Error('DATABASE_URL is not configured.');
    globalThis._bzrNeonSql = neon(url);
  }
  return globalThis._bzrNeonSql;
}

async function ensureSourcingTables() {
  const sql = _getSql();
  if (globalThis._bzrSourcingSchemaReady) return sql;

  await sql`
    CREATE TABLE IF NOT EXISTS bzr_supplier_sources (
      id TEXT PRIMARY KEY,
      supplier_name TEXT NOT NULL,
      contact_email TEXT NOT NULL DEFAULT '',
      sku_pattern TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      region TEXT NOT NULL DEFAULT '',
      country_code TEXT NOT NULL DEFAULT 'US',
      zip TEXT NOT NULL DEFAULT '',
      lat NUMERIC(9,5) NOT NULL DEFAULT 39.09930,
      lng NUMERIC(9,5) NOT NULL DEFAULT -76.84830,
      handling_days INTEGER NOT NULL DEFAULT 2,
      unit_cost_usd NUMERIC(10,2) NOT NULL DEFAULT 0,
      source_url TEXT NOT NULL DEFAULT '',
      auto_email_enabled BOOLEAN NOT NULL DEFAULT FALSE,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS bzr_sourcing_outreach (
      id TEXT PRIMARY KEY,
      order_number TEXT NOT NULL,
      channel TEXT NOT NULL DEFAULT 'Direct',
      sku TEXT NOT NULL DEFAULT '',
      item_name TEXT NOT NULL DEFAULT '',
      qty INTEGER NOT NULL DEFAULT 1,
      buyer_location TEXT NOT NULL DEFAULT '',
      supplier_name TEXT NOT NULL DEFAULT '',
      supplier_email TEXT NOT NULL DEFAULT '',
      supplier_location TEXT NOT NULL DEFAULT '',
      source_url TEXT NOT NULL DEFAULT '',
      distance_miles NUMERIC(8,1) NOT NULL DEFAULT 0,
      estimated_days TEXT NOT NULL DEFAULT '',
      outreach_status TEXT NOT NULL DEFAULT 'manual_ready',
      email_id TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`CREATE INDEX IF NOT EXISTS idx_bzr_sourcing_outreach_order ON bzr_sourcing_outreach (order_number)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_bzr_sourcing_outreach_created ON bzr_sourcing_outreach (created_at DESC)`;

  globalThis._bzrSourcingSchemaReady = true;
  return sql;
}

const BUILTIN_SUPPLIERS = [
  // Printful Multi-Region Global Print-on-Demand Hubs
  { id: 'bi_pf_us', supplierName: 'Printful US East (Charlotte)', contactEmail: 'support@printful.com', skuPattern: 'pf_live_,imppf', city: 'Charlotte', region: 'NC', countryCode: 'US', zip: '28208', lat: 35.2271, lng: -80.8431, handlingDays: 3, sourceUrl: 'https://www.printful.com/dashboard', autoEmailEnabled: false, builtin: true },
  { id: 'bi_pf_ca', supplierName: 'Printful Canada (Toronto)', contactEmail: 'support@printful.com', skuPattern: 'pf_live_,imppf', city: 'Toronto', region: 'ON', countryCode: 'CA', zip: '', lat: 43.6532, lng: -79.3832, handlingDays: 3, sourceUrl: 'https://www.printful.com/dashboard', autoEmailEnabled: false, builtin: true },
  { id: 'bi_pf_eu_lv', supplierName: 'Printful Europe (Riga)', contactEmail: 'support@printful.com', skuPattern: 'pf_live_,imppf', city: 'Riga', region: 'LV', countryCode: 'EU', zip: '', lat: 56.9496, lng: 24.1052, handlingDays: 3, sourceUrl: 'https://www.printful.com/dashboard', autoEmailEnabled: false, builtin: true },
  { id: 'bi_pf_eu_es', supplierName: 'Printful Europe (Barcelona)', contactEmail: 'support@printful.com', skuPattern: 'pf_live_,imppf', city: 'Barcelona', region: 'ES', countryCode: 'ES', zip: '', lat: 41.3874, lng: 2.1686, handlingDays: 3, sourceUrl: 'https://www.printful.com/dashboard', autoEmailEnabled: false, builtin: true },
  { id: 'bi_pf_au', supplierName: 'Printful Australia (Melbourne)', contactEmail: 'support@printful.com', skuPattern: 'pf_live_,imppf', city: 'Melbourne', region: 'VIC', countryCode: 'AU', zip: '', lat: -37.8136, lng: 144.9631, handlingDays: 3, sourceUrl: 'https://www.printful.com/dashboard', autoEmailEnabled: false, builtin: true },

  // Tech & Seasonal Verified Brand Catalog Suppliers
  { id: 'bi_keychron', supplierName: 'Keychron Global Hub', contactEmail: 'hello@keychron.com', skuPattern: 'st_keychron_,keychron', city: 'Hong Kong', region: 'HK', countryCode: 'HK', zip: '', lat: 22.3193, lng: 114.1694, handlingDays: 2, sourceUrl: 'https://www.keychron.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_sharge', supplierName: 'SHARGE Global Tech Hub', contactEmail: 'distribution@sharge.com', skuPattern: 'st_sharge_,sharge', city: 'Hong Kong', region: 'HK', countryCode: 'HK', zip: '', lat: 22.3193, lng: 114.1694, handlingDays: 2, sourceUrl: 'https://sharge.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_satechi', supplierName: 'Satechi US West', contactEmail: 'support@satechi.com', skuPattern: 'st_satechi_,satechi', city: 'San Diego', region: 'CA', countryCode: 'US', zip: '92101', lat: 32.7157, lng: -117.1611, handlingDays: 1, sourceUrl: 'https://satechi.net', autoEmailEnabled: false, builtin: true },
  { id: 'bi_moft', supplierName: 'MOFT US West', contactEmail: 'sales@moft.us', skuPattern: 'st_moft_,moft', city: 'San Diego', region: 'CA', countryCode: 'US', zip: '92101', lat: 32.7157, lng: -117.1611, handlingDays: 1, sourceUrl: 'https://www.moft.us', autoEmailEnabled: false, builtin: true },
  { id: 'bi_barefoot', supplierName: 'Barefoot Dreams US West', contactEmail: 'sales@barefootdreams.com', skuPattern: 'st_barefootdreams_,barefoot dreams', city: 'San Diego', region: 'CA', countryCode: 'US', zip: '92101', lat: 32.7157, lng: -117.1611, handlingDays: 1, sourceUrl: 'https://www.barefootdreams.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_skullcandy', supplierName: 'Skullcandy Mountain Hub', contactEmail: 'sales.operations@skullcandy.com', skuPattern: 'st_skullcandy_,skullcandy', city: 'Salt Lake City', region: 'UT', countryCode: 'US', zip: '84101', lat: 40.7608, lng: -111.8910, handlingDays: 1, sourceUrl: 'https://www.skullcandy.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_cotopaxi', supplierName: 'Cotopaxi Mountain Hub', contactEmail: 'wholesale@cotopaxi.com', skuPattern: 'st_cotopaxi_,cotopaxi', city: 'Salt Lake City', region: 'UT', countryCode: 'US', zip: '84101', lat: 40.7608, lng: -111.8910, handlingDays: 1, sourceUrl: 'https://www.cotopaxi.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_twinkly_us', supplierName: 'Twinkly US Northeast', contactEmail: '', skuPattern: 'st_twinkly_,twinkly', city: 'New York', region: 'NY', countryCode: 'US', zip: '10001', lat: 40.7506, lng: -73.9971, handlingDays: 1, sourceUrl: 'https://twinkly.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_twinkly_eu', supplierName: 'Twinkly Europe (Milan)', contactEmail: '', skuPattern: 'st_twinkly_,twinkly', city: 'Milan', region: 'IT', countryCode: 'IT', zip: '', lat: 45.4642, lng: 9.1900, handlingDays: 2, sourceUrl: 'https://twinkly.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_brooklinen', supplierName: 'Brooklinen Northeast', contactEmail: 'trade@brooklinen.com', skuPattern: 'st_brooklinen_,brooklinen', city: 'New York', region: 'NY', countryCode: 'US', zip: '10001', lat: 40.7506, lng: -73.9971, handlingDays: 1, sourceUrl: 'https://www.brooklinen.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_homesick', supplierName: 'Homesick Northeast', contactEmail: 'help@homesick.com', skuPattern: 'st_homesick_,homesick', city: 'New York', region: 'NY', countryCode: 'US', zip: '10001', lat: 40.7506, lng: -73.9971, handlingDays: 1, sourceUrl: 'https://homesick.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_kingchristmas', supplierName: 'King of Christmas Central US', contactEmail: 'help@kingofchristmas.com', skuPattern: 'st_kingofchristmas_,king of christmas', city: 'Dallas', region: 'TX', countryCode: 'US', zip: '75201', lat: 32.7876, lng: -96.7985, handlingDays: 2, sourceUrl: 'https://www.kingofchristmas.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_christmaspalace', supplierName: 'Christmas Palace Central US', contactEmail: 'wholesale@allseasonsimports.com', skuPattern: 'st_thechristmaspalace_,christmas palace', city: 'Dallas', region: 'TX', countryCode: 'US', zip: '75201', lat: 32.7876, lng: -96.7985, handlingDays: 2, sourceUrl: 'https://www.thechristmaspalace.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_ororo', supplierName: 'ORORO Midwest Hub', contactEmail: 'support@ororowear.com', skuPattern: 'st_ororo_,ororo', city: 'Kansas City', region: 'MO', countryCode: 'US', zip: '64106', lat: 39.0997, lng: -94.5786, handlingDays: 1, sourceUrl: 'https://www.ororowear.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_oldworld', supplierName: 'Old World Christmas Pacific NW', contactEmail: 'thesource@oldworldchristmas.com', skuPattern: 'st_oldworldchristmas_,old world christmas', city: 'Portland', region: 'OR', countryCode: 'US', zip: '97201', lat: 45.5051, lng: -122.6750, handlingDays: 1, sourceUrl: 'https://oldworldchristmas.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_rumpl', supplierName: 'Rumpl Pacific NW', contactEmail: 'custom@rumpl.com', skuPattern: 'st_rumpl_,rumpl', city: 'Portland', region: 'OR', countryCode: 'US', zip: '97201', lat: 45.5051, lng: -122.6750, handlingDays: 1, sourceUrl: 'https://www.rumpl.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_sunday', supplierName: 'Sunday Afternoons Pacific NW', contactEmail: 'hats@sundayafternoons.com', skuPattern: 'st_sundayafternoons_,sunday afternoons', city: 'Portland', region: 'OR', countryCode: 'US', zip: '97201', lat: 45.5051, lng: -122.6750, handlingDays: 1, sourceUrl: 'https://www.sundayafternoons.com', autoEmailEnabled: false, builtin: true },

  // Wellness & Heritage Pantry
  { id: 'bi_vital', supplierName: 'Vital Root Botanicals', contactEmail: 'wholesale@banyanbotanicals.com', skuPattern: 'vr_', city: 'Brevard', region: 'NC', countryCode: 'US', zip: '28712', lat: 35.2334, lng: -82.7343, handlingDays: 1, sourceUrl: 'https://www.banyanbotanicals.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_roots', supplierName: 'Global Roots Pantry', contactEmail: 'help@theafricanmarket.com', skuPattern: 'gr_', city: 'Atlanta', region: 'GA', countryCode: 'US', zip: '30340', lat: 33.9025, lng: -84.2610, handlingDays: 1, sourceUrl: 'https://www.theafricanmarket.com', autoEmailEnabled: false, builtin: true },

  // General & International Fulfillment Backups
  { id: 'bi_bazaar_md', supplierName: 'Bazaar Direct Mid-Atlantic Hub', contactEmail: 'kasiedu@expediteconsults.com', skuPattern: '*', city: 'Laurel', region: 'MD', countryCode: 'US', zip: '20724', lat: 39.0993, lng: -76.8483, handlingDays: 1, sourceUrl: 'https://bazaar-standalone.vercel.app', autoEmailEnabled: false, builtin: true },
  { id: 'bi_cj_us_w', supplierName: 'CJdropshipping US West', contactEmail: 'support@cjdropshipping.com', skuPattern: 'cj_,*', city: 'Chino', region: 'CA', countryCode: 'US', zip: '91710', lat: 34.0122, lng: -117.6889, handlingDays: 2, sourceUrl: 'https://cjdropshipping.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_cj_us_e', supplierName: 'CJdropshipping US East', contactEmail: 'support@cjdropshipping.com', skuPattern: 'cj_,*', city: 'Cranbury', region: 'NJ', countryCode: 'US', zip: '08512', lat: 40.3120, lng: -74.5160, handlingDays: 2, sourceUrl: 'https://cjdropshipping.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_cj_cn', supplierName: 'CJdropshipping Global Hub', contactEmail: 'support@cjdropshipping.com', skuPattern: 'cj_,*', city: 'Shenzhen', region: 'CN', countryCode: 'CN', zip: '', lat: 22.5431, lng: 114.0579, handlingDays: 3, sourceUrl: 'https://cjdropshipping.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_ghana_partner', supplierName: 'Bazaar West Africa Partner Hub', contactEmail: 'kasiedu@expediteconsults.com', skuPattern: 'gr_,*', city: 'Accra', region: 'GH', countryCode: 'GH', zip: '', lat: 5.6037, lng: -0.1870, handlingDays: 2, sourceUrl: 'https://bazaar-standalone.vercel.app', autoEmailEnabled: false, builtin: true },

  // Global Vendors Worldwide (AU, UK, EU, CA, JP, IN, GH, MX, US)
  { id: 'bi_orbitkey', supplierName: 'Orbitkey Australia Hub', contactEmail: '', skuPattern: 'st_orbitkey_,orbitkey', city: 'Melbourne', region: 'VIC', countryCode: 'AU', zip: '', lat: -37.8136, lng: 144.9631, handlingDays: 2, sourceUrl: 'https://www.orbitkey.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_quadlock', supplierName: 'Quad Lock Australia Hub', contactEmail: '', skuPattern: 'st_quadlock_,quad lock', city: 'Melbourne', region: 'VIC', countryCode: 'AU', zip: '', lat: -37.8136, lng: 144.9631, handlingDays: 2, sourceUrl: 'https://www.quadlockcase.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_frankgreen', supplierName: 'Frank Green Australia Hub', contactEmail: '', skuPattern: 'st_frankgreen_,frank green', city: 'Melbourne', region: 'VIC', countryCode: 'AU', zip: '', lat: -37.8136, lng: 144.9631, handlingDays: 2, sourceUrl: 'https://frankgreen.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_mous', supplierName: 'Mous UK London Hub', contactEmail: '', skuPattern: 'st_mous_,mous', city: 'London', region: 'UK', countryCode: 'GB', zip: '', lat: 51.5072, lng: -0.1276, handlingDays: 1, sourceUrl: 'https://www.mous.co', autoEmailEnabled: false, builtin: true },
  { id: 'bi_nativeunion', supplierName: 'Native Union Paris EU Hub', contactEmail: '', skuPattern: 'st_nativeunion_,native union', city: 'Paris', region: 'FR', countryCode: 'EU', zip: '', lat: 48.8566, lng: 2.3522, handlingDays: 2, sourceUrl: 'https://www.nativeunion.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_rains', supplierName: 'Rains Denmark EU Hub', contactEmail: '', skuPattern: 'st_rains_,rains', city: 'Aarhus', region: 'DK', countryCode: 'EU', zip: '', lat: 56.1629, lng: 10.2039, handlingDays: 2, sourceUrl: 'https://www.rains.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_tentree', supplierName: 'Tentree Canada Hub', contactEmail: '', skuPattern: 'st_tentree_,tentree', city: 'Vancouver', region: 'BC', countryCode: 'CA', zip: '', lat: 49.2827, lng: -123.1207, handlingDays: 2, sourceUrl: 'https://www.tentree.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_kinto', supplierName: 'Kinto Japan Design Hub', contactEmail: '', skuPattern: 'st_kinto_,kinto', city: 'Tokyo', region: 'JP', countryCode: 'JP', zip: '', lat: 35.6762, lng: 139.6503, handlingDays: 2, sourceUrl: 'https://kinto-usa.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_sheayeleen', supplierName: 'Shea Yeleen Ghana Hub', contactEmail: '', skuPattern: 'st_sheayeleen_,shea yeleen', city: 'Accra', region: 'GH', countryCode: 'GH', zip: '', lat: 5.6037, lng: -0.1870, handlingDays: 2, sourceUrl: 'https://sheayeleen.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_bokksu', supplierName: 'Bokksu Market Tokyo Hub', contactEmail: '', skuPattern: 'gr_bokksu_,bokksu', city: 'Tokyo', region: 'JP', countryCode: 'JP', zip: '', lat: 35.6762, lng: 139.6503, handlingDays: 2, sourceUrl: 'https://www.bokksumarket.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_diasporaco', supplierName: 'Diaspora Co. Mumbai Spice Hub', contactEmail: '', skuPattern: 'gr_diasporaco_,diaspora', city: 'Mumbai', region: 'MH', countryCode: 'IN', zip: '', lat: 19.0760, lng: 72.8777, handlingDays: 2, sourceUrl: 'https://www.diasporaco.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_yolele', supplierName: 'Yolele West Africa Hub', contactEmail: '', skuPattern: 'gr_yolele_,yolele,fonio', city: 'Accra', region: 'GH', countryCode: 'GH', zip: '', lat: 5.6037, lng: -0.1870, handlingDays: 2, sourceUrl: 'https://yolele.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_loisa', supplierName: 'Loisa Latin Caribbean Hub', contactEmail: '', skuPattern: 'gr_loisa_,loisa', city: 'Miami', region: 'FL', countryCode: 'US', zip: '33131', lat: 25.7617, lng: -80.1918, handlingDays: 1, sourceUrl: 'https://loisa.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_masienda', supplierName: 'Masienda Mexico City Hub', contactEmail: '', skuPattern: 'gr_masienda_,masienda', city: 'Mexico City', region: 'MX', countryCode: 'MX', zip: '', lat: 19.4326, lng: -99.1332, handlingDays: 2, sourceUrl: 'https://masienda.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_kulikuli', supplierName: 'Kuli Kuli Moringa Hub', contactEmail: '', skuPattern: 'vr_kulikuli_,kuli kuli,moringa', city: 'Oakland', region: 'CA', countryCode: 'US', zip: '94612', lat: 37.8044, lng: -122.2712, handlingDays: 1, sourceUrl: 'https://www.kulikulifoods.com', autoEmailEnabled: false, builtin: true },

  // Verified Live Beauty & Personal Care Hubs
  { id: 'bi_colourpop', supplierName: 'ColourPop Beauty Studio Hub', contactEmail: '', skuPattern: 'st_colourpop_,colourpop', city: 'Oxnard', region: 'CA', countryCode: 'US', zip: '93030', lat: 34.1975, lng: -119.1771, handlingDays: 1, sourceUrl: 'https://colourpop.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_nativecos', supplierName: 'Native Personal Care Hub', contactEmail: '', skuPattern: 'st_nativecos_,deodorant,body wash', city: 'San Francisco', region: 'CA', countryCode: 'US', zip: '94105', lat: 37.7897, lng: -122.3942, handlingDays: 1, sourceUrl: 'https://www.nativecos.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_beardbrand', supplierName: 'Beardbrand Mens Grooming Hub', contactEmail: '', skuPattern: 'st_beardbrand_,beard,styling balm,utility bar', city: 'Austin', region: 'TX', countryCode: 'US', zip: '78701', lat: 30.2672, lng: -97.7431, handlingDays: 1, sourceUrl: 'https://www.beardbrand.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_tower28', supplierName: 'Tower 28 Clean Beauty Hub', contactEmail: '', skuPattern: 'st_tower28_,sos,lip jelly,bronzer', city: 'Los Angeles', region: 'CA', countryCode: 'US', zip: '90015', lat: 34.0407, lng: -118.2669, handlingDays: 1, sourceUrl: 'https://tower28beauty.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_cocokind', supplierName: 'Cocokind Skincare Hub', contactEmail: '', skuPattern: 'st_cocokind_,ceramide,barrier serum,matcha', city: 'San Francisco', region: 'CA', countryCode: 'US', zip: '94107', lat: 37.7648, lng: -122.3975, handlingDays: 1, sourceUrl: 'https://cocokind.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_versedskin', supplierName: 'Versed Derm Skincare Hub', contactEmail: '', skuPattern: 'st_versedskin_,retinol,resurfacing,cleanser', city: 'Los Angeles', region: 'CA', countryCode: 'US', zip: '90036', lat: 34.0696, lng: -118.3522, handlingDays: 1, sourceUrl: 'https://www.versedskin.com', autoEmailEnabled: false, builtin: true },

  // Verified Live Automotive, Portable Power & Gaming Hubs
  { id: 'bi_chemicalguys', supplierName: 'Chemical Guys Detailing Hub', contactEmail: '', skuPattern: 'st_chemicalguys_,wash,wax,ceramic,detail', city: 'Torrance', region: 'CA', countryCode: 'US', zip: '90501', lat: 33.8358, lng: -118.3406, handlingDays: 1, sourceUrl: 'https://www.chemicalguys.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_adamspolishes', supplierName: 'Adams Polishes Auto Care Hub', contactEmail: '', skuPattern: 'st_adamspolishes_,polish,graphene,foam', city: 'Thornton', region: 'CO', countryCode: 'US', zip: '80229', lat: 39.8680, lng: -104.9719, handlingDays: 1, sourceUrl: 'https://adamspolishes.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_jackery', supplierName: 'Jackery Portable Power Hub', contactEmail: '', skuPattern: 'st_jackery_,explorer,solar,power station', city: 'Fremont', region: 'CA', countryCode: 'US', zip: '94538', lat: 37.5485, lng: -121.9886, handlingDays: 1, sourceUrl: 'https://www.jackery.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_ecoflow', supplierName: 'EcoFlow Energy & Auto Hub', contactEmail: '', skuPattern: 'st_ecoflow_,delta,river,battery', city: 'Seattle', region: 'WA', countryCode: 'US', zip: '98101', lat: 47.6062, lng: -122.3321, handlingDays: 1, sourceUrl: 'https://us.ecoflow.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_glorious', supplierName: 'Glorious PC Gaming Hub', contactEmail: '', skuPattern: 'st_glorious_,gmmk,model o,mousepad', city: 'Dallas', region: 'TX', countryCode: 'US', zip: '75201', lat: 32.7876, lng: -96.7985, handlingDays: 1, sourceUrl: 'https://www.gloriousgaming.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_hyperx', supplierName: 'HyperX Pro Audio & Gaming Hub', contactEmail: '', skuPattern: 'st_hyperx_,cloud,quadcast,alloy', city: 'Fountain Valley', region: 'CA', countryCode: 'US', zip: '92708', lat: 33.7092, lng: -117.9544, handlingDays: 1, sourceUrl: 'https://hyperx.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_kontrolfreek', supplierName: 'KontrolFreek Console Hub', contactEmail: '', skuPattern: 'st_kontrolfreek_,thumbstick,ps5,xbox,switch', city: 'Atlanta', region: 'GA', countryCode: 'US', zip: '30303', lat: 33.7490, lng: -84.3880, handlingDays: 1, sourceUrl: 'https://www.kontrolfreek.com', autoEmailEnabled: false, builtin: true },

  // Verified Live Print Bookstores (Fiction, Nonfiction, Comics, Cookbooks & Art Books)
  { id: 'bi_chroniclebooks', supplierName: 'Chronicle Books Fulfillment Hub', contactEmail: '', skuPattern: 'st_chroniclebooks_,book,hardcover,gift', city: 'San Francisco', region: 'CA', countryCode: 'US', zip: '94107', lat: 37.7648, lng: -122.3975, handlingDays: 1, sourceUrl: 'https://www.chroniclebooks.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_nyrb', supplierName: 'NYRB Classics Print Hub', contactEmail: '', skuPattern: 'st_nyrb_,classics,fiction,paperback', city: 'New York', region: 'NY', countryCode: 'US', zip: '10011', lat: 40.7420, lng: -74.0018, handlingDays: 1, sourceUrl: 'https://www.nyrb.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_versobooks', supplierName: 'Verso Nonfiction Books Hub', contactEmail: '', skuPattern: 'st_versobooks_,history,essays,nonfiction', city: 'Brooklyn', region: 'NY', countryCode: 'US', zip: '11201', lat: 40.6943, lng: -73.9903, handlingDays: 1, sourceUrl: 'https://www.versobooks.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_fantagraphics', supplierName: 'Fantagraphics Comics & Graphic Novels Hub', contactEmail: '', skuPattern: 'st_fantagraphics_,comic,graphic novel,manga', city: 'Seattle', region: 'WA', countryCode: 'US', zip: '98108', lat: 47.5515, lng: -122.3137, handlingDays: 1, sourceUrl: 'https://www.fantagraphics.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_booklarder', supplierName: 'Book Larder Cookbook Hub', contactEmail: '', skuPattern: 'st_booklarder_,cookbook,recipe,culinary', city: 'Seattle', region: 'WA', countryCode: 'US', zip: '98103', lat: 47.6615, lng: -122.3422, handlingDays: 1, sourceUrl: 'https://www.booklarder.com', autoEmailEnabled: false, builtin: true },
  { id: 'bi_gestalten', supplierName: 'Gestalten Art & Architecture Hub', contactEmail: '', skuPattern: 'st_gestalten_,art,design,architecture', city: 'New York', region: 'NY', countryCode: 'US', zip: '10013', lat: 40.7200, lng: -74.0052, handlingDays: 1, sourceUrl: 'https://us.gestalten.com', autoEmailEnabled: false, builtin: true }
];

const US_ZIP2_COORDS = {
  '00': [18.47, -66.11, 'PR'], '01': [42.36, -71.06, 'MA'], '02': [42.36, -71.06, 'MA'],
  '03': [43.00, -71.50, 'NH'], '04': [43.66, -70.26, 'ME'], '05': [44.26, -72.58, 'VT'],
  '06': [41.76, -72.68, 'CT'], '07': [40.73, -74.17, 'NJ'], '08': [40.22, -74.76, 'NJ'],
  '10': [40.75, -73.99, 'NY'], '11': [40.68, -73.94, 'NY'], '12': [42.65, -73.76, 'NY'],
  '13': [43.05, -76.15, 'NY'], '14': [42.89, -78.88, 'NY'], '15': [40.44, -80.00, 'PA'],
  '17': [40.27, -76.89, 'PA'], '19': [39.95, -75.16, 'PA'], '20': [39.09, -76.85, 'MD'],
  '21': [39.29, -76.61, 'MD'], '22': [38.80, -77.05, 'VA'], '23': [37.54, -77.44, 'VA'],
  '27': [36.07, -79.79, 'NC'], '28': [35.23, -80.84, 'NC'], '29': [34.00, -81.03, 'SC'],
  '30': [33.75, -84.39, 'GA'], '32': [30.33, -81.66, 'FL'], '33': [25.76, -80.19, 'FL'],
  '35': [33.52, -86.80, 'AL'], '37': [36.16, -86.78, 'TN'], '40': [38.25, -85.76, 'KY'],
  '43': [39.96, -83.00, 'OH'], '46': [39.77, -86.16, 'IN'], '48': [42.33, -83.05, 'MI'],
  '53': [43.04, -87.91, 'WI'], '55': [44.98, -93.27, 'MN'], '60': [41.88, -87.63, 'IL'],
  '63': [38.63, -90.20, 'MO'], '64': [39.10, -94.58, 'MO'], '70': [29.95, -90.07, 'LA'],
  '75': [32.78, -96.80, 'TX'], '77': [29.76, -95.37, 'TX'], '78': [29.42, -98.49, 'TX'],
  '80': [39.74, -104.99, 'CO'], '84': [40.76, -111.89, 'UT'], '85': [33.45, -112.07, 'AZ'],
  '89': [36.17, -115.14, 'NV'], '90': [34.05, -118.24, 'CA'], '92': [32.72, -117.16, 'CA'],
  '94': [37.77, -122.42, 'CA'], '96': [21.31, -157.86, 'HI'], '97': [45.52, -122.68, 'OR'],
  '98': [47.61, -122.33, 'WA'], '99': [61.22, -149.90, 'AK']
};

const WORLD_GEO_TABLE = [
  { re: /\b(?:london|manchester|birmingham|united kingdom|uk|england|scotland|great britain|gb)\b/i, city: 'London', countryCode: 'GB', lat: 51.5072, lng: -0.1276 },
  { re: /\b(?:toronto|vancouver|montreal|calgary|ottawa|canada|ontario|quebec|british columbia)\b/i, city: 'Toronto', countryCode: 'CA', lat: 43.6532, lng: -79.3832 },
  { re: /\b(?:accra|kumasi|tema|ghana)\b/i, city: 'Accra', countryCode: 'GH', lat: 5.6037, lng: -0.1870 },
  { re: /\b(?:lagos|abuja|nigeria)\b/i, city: 'Lagos', countryCode: 'NG', lat: 6.5244, lng: 3.3792 },
  { re: /\b(?:johannesburg|cape town|south africa)\b/i, city: 'Johannesburg', countryCode: 'ZA', lat: -26.2041, lng: 28.0473 },
  { re: /\b(?:nairobi|kenya)\b/i, city: 'Nairobi', countryCode: 'KE', lat: -1.2921, lng: 36.8219 },
  { re: /\b(?:berlin|munich|hamburg|frankfurt|germany|deutschland)\b/i, city: 'Berlin', countryCode: 'EU', lat: 52.5200, lng: 13.4050 },
  { re: /\b(?:paris|lyon|france)\b/i, city: 'Paris', countryCode: 'EU', lat: 48.8566, lng: 2.3522 },
  { re: /\b(?:madrid|barcelona|spain|espana)\b/i, city: 'Barcelona', countryCode: 'ES', lat: 41.3874, lng: 2.1686 },
  { re: /\b(?:rome|milan|italy|italia)\b/i, city: 'Milan', countryCode: 'IT', lat: 45.4642, lng: 9.1900 },
  { re: /\b(?:amsterdam|rotterdam|netherlands|holland)\b/i, city: 'Amsterdam', countryCode: 'EU', lat: 52.3676, lng: 4.9041 },
  { re: /\b(?:stockholm|sweden|helsinki|finland|oslo|norway)\b/i, city: 'Stockholm', countryCode: 'EU', lat: 59.3293, lng: 18.0686 },
  { re: /\b(?:mexico city|guadalajara|monterrey|mexico)\b/i, city: 'Mexico City', countryCode: 'MX', lat: 19.4326, lng: -99.1332 },
  { re: /\b(?:sydney|melbourne|brisbane|perth|australia)\b/i, city: 'Melbourne', countryCode: 'AU', lat: -37.8136, lng: 144.9631 },
  { re: /\b(?:auckland|wellington|new zealand)\b/i, city: 'Auckland', countryCode: 'NZ', lat: -36.8485, lng: 174.7633 },
  { re: /\b(?:dubai|abu dhabi|uae|united arab emirates)\b/i, city: 'Dubai', countryCode: 'AE', lat: 25.2048, lng: 55.2708 },
  { re: /\b(?:tokyo|osaka|japan)\b/i, city: 'Tokyo', countryCode: 'JP', lat: 35.6762, lng: 139.6503 },
  { re: /\b(?:seoul|south korea|korea)\b/i, city: 'Seoul', countryCode: 'KR', lat: 37.5665, lng: 126.9780 },
  { re: /\b(?:singapore)\b/i, city: 'Singapore', countryCode: 'SG', lat: 1.3521, lng: 103.8198 },
  { re: /\b(?:mumbai|delhi|bangalore|india)\b/i, city: 'Mumbai', countryCode: 'IN', lat: 19.0760, lng: 72.8777 },
  { re: /\b(?:hong kong|hk)\b/i, city: 'Hong Kong', countryCode: 'HK', lat: 22.3193, lng: 114.1694 },
  { re: /\b(?:shenzhen|shanghai|beijing|guangzhou|china)\b/i, city: 'Shenzhen', countryCode: 'CN', lat: 22.5431, lng: 114.0579 },
  { re: /\b(?:sao paulo|rio de janeiro|brazil)\b/i, city: 'Sao Paulo', countryCode: 'BR', lat: -23.5505, lng: -46.6333 }
];

function haversineMiles(lat1, lng1, lat2, lng2) {
  const R = 3958.8;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function resolveBuyerLocation(shippingAddress) {
  const raw = String(shippingAddress || '').trim();
  if (!raw) {
    return { label: 'Laurel, MD, US (Default)', city: 'Laurel', countryCode: 'US', zip: '20724', lat: 39.0993, lng: -76.8483 };
  }

  for (const entry of WORLD_GEO_TABLE) {
    if (entry.re.test(raw)) {
      return { label: `${entry.city}, ${entry.countryCode}`, city: entry.city, countryCode: entry.countryCode, zip: '', lat: entry.lat, lng: entry.lng };
    }
  }

  const zipMatch = raw.match(/\b(\d{5})(?:-\d{4})?\b/);
  if (zipMatch) {
    const zip = zipMatch[1];
    try {
      const resp = await fetch(`https://api.zippopotam.us/us/${zip}`, { signal: AbortSignal.timeout(1800) });
      if (resp.ok) {
        const d = await resp.json();
        const pl = Array.isArray(d.places) ? d.places[0] : null;
        if (pl && !Number.isNaN(parseFloat(pl.latitude))) {
          const city = pl['place name'] || '';
          const state = pl['state abbreviation'] || '';
          return {
            label: `${city}${state ? ', ' + state : ''} ${zip}, US`,
            city,
            countryCode: 'US',
            zip,
            lat: parseFloat(pl.latitude),
            lng: parseFloat(pl.longitude)
          };
        }
      }
    } catch (_) {}

    const hit = US_ZIP2_COORDS[zip.slice(0, 2)] || [39.0993, -76.8483, 'US'];
    return {
      label: `${hit[2]} ${zip}, US`,
      city: hit[2],
      countryCode: 'US',
      zip,
      lat: hit[0],
      lng: hit[1]
    };
  }

  return { label: raw.slice(0, 80), city: 'United States', countryCode: 'US', zip: '', lat: 39.8283, lng: -98.5795 };
}

function _rowToSupplier(r) {
  if (!r) return null;
  return {
    id: r.id,
    supplierName: r.supplier_name || '',
    contactEmail: r.contact_email || '',
    skuPattern: r.sku_pattern || '',
    city: r.city || '',
    region: r.region || '',
    countryCode: (r.country_code || 'US').toUpperCase(),
    zip: r.zip || '',
    lat: Number(r.lat || 39.0993),
    lng: Number(r.lng || -76.8483),
    handlingDays: Math.max(0, Number(r.handling_days || 2)),
    unitCostUsd: Number(r.unit_cost_usd || 0),
    sourceUrl: r.source_url || '',
    autoEmailEnabled: Boolean(r.auto_email_enabled),
    active: r.active !== false,
    builtin: false,
    updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : null
  };
}

async function listCustomSuppliers(limit = 200) {
  if (!isSourcingDbConfigured()) return [];
  const sql = await ensureSourcingTables();
  const safeLim = Math.max(1, Math.min(400, Number(limit) || 200));
  const rows = await sql`SELECT * FROM bzr_supplier_sources WHERE active = TRUE ORDER BY updated_at DESC LIMIT ${safeLim}`;
  return rows.map(_rowToSupplier);
}

async function upsertSupplierSource(body) {
  if (!isSourcingDbConfigured()) throw new Error('DATABASE_URL is not configured.');
  const sql = await ensureSourcingTables();
  const id = String(body.id || '').trim() || `sup_${crypto.randomUUID()}`;
  const supplierName = String(body.supplierName || '').trim().slice(0, 140);
  if (!supplierName) throw new Error('Supplier Name is required.');

  const contactEmail = String(body.contactEmail || '').trim().slice(0, 160);
  const skuPattern = String(body.skuPattern || '*').trim().slice(0, 240);
  const city = String(body.city || '').trim().slice(0, 80);
  const region = String(body.region || '').trim().slice(0, 40);
  const countryCode = String(body.countryCode || 'US').trim().toUpperCase().slice(0, 4);
  const zip = String(body.zip || '').trim().slice(0, 12);
  const handlingDays = Math.max(0, Math.min(30, parseInt(body.handlingDays ?? 2, 10) || 2));
  const unitCostUsd = Math.max(0, parseFloat(body.unitCostUsd ?? 0) || 0);
  const sourceUrl = String(body.sourceUrl || '').trim().slice(0, 300);
  const autoEmailEnabled = Boolean(body.autoEmailEnabled);

  let lat = Number(body.lat);
  let lng = Number(body.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
    const geo = await resolveBuyerLocation(`${city} ${region} ${zip} ${countryCode}`);
    lat = geo.lat;
    lng = geo.lng;
  }

  const rows = await sql`
    INSERT INTO bzr_supplier_sources (
      id, supplier_name, contact_email, sku_pattern, city, region, country_code, zip,
      lat, lng, handling_days, unit_cost_usd, source_url, auto_email_enabled, active, updated_at
    ) VALUES (
      ${id}, ${supplierName}, ${contactEmail}, ${skuPattern}, ${city}, ${region}, ${countryCode}, ${zip},
      ${lat}, ${lng}, ${handlingDays}, ${unitCostUsd}, ${sourceUrl}, ${autoEmailEnabled}, TRUE, NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
      supplier_name = EXCLUDED.supplier_name,
      contact_email = EXCLUDED.contact_email,
      sku_pattern = EXCLUDED.sku_pattern,
      city = EXCLUDED.city,
      region = EXCLUDED.region,
      country_code = EXCLUDED.country_code,
      zip = EXCLUDED.zip,
      lat = EXCLUDED.lat,
      lng = EXCLUDED.lng,
      handling_days = EXCLUDED.handling_days,
      unit_cost_usd = EXCLUDED.unit_cost_usd,
      source_url = EXCLUDED.source_url,
      auto_email_enabled = EXCLUDED.auto_email_enabled,
      updated_at = NOW()
    RETURNING *
  `;
  return _rowToSupplier(rows[0]);
}

function _patternMatchScore(patternStr, sku, itemName) {
  const tokens = String(patternStr || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  if (tokens.length === 0) return 0;
  const skuLow = String(sku || '').toLowerCase();
  const nameLow = String(itemName || '').toLowerCase();

  let best = 0;
  for (const tok of tokens) {
    if (tok === '*') {
      best = Math.max(best, 1);
    } else if (skuLow && skuLow === tok) {
      best = Math.max(best, 3);
    } else if (skuLow && skuLow.startsWith(tok)) {
      best = Math.max(best, 2);
    } else if (nameLow && nameLow.includes(tok)) {
      best = Math.max(best, 2);
    }
  }
  return best;
}

function _isSameRegionCountry(buyerCountry, supplierCountry) {
  const b = String(buyerCountry || 'US').toUpperCase();
  const s = String(supplierCountry || 'US').toUpperCase();
  if (b === s) return true;
  const euSet = new Set(['EU', 'ES', 'IT', 'GB', 'DE', 'FR', 'NL', 'LV']);
  if (euSet.has(b) && euSet.has(s)) return true;
  return false;
}

function buildCheapestWholesaleLinks(itemName = '', sku = '') {
  const q = String(itemName || sku || 'product').replace(/\|/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
  const enc = encodeURIComponent(q || 'product');
  return {
    cj: `https://cjdropshipping.com/search/${enc}.html`,
    faire: `https://www.faire.com/search?q=${enc}`,
    alibaba: `https://www.alibaba.com/trade/search?SearchText=${enc}`,
    amazon: `https://www.amazon.com/s?k=${enc}`,
    googleShopping: `https://www.google.com/search?tbm=shop&q=${enc}`
  };
}

function calculateUnitProfit({ retailPrice = 0, supplierCost = 0, shippingEst = 5.5, feeRate = 0.029, feeFixed = 0.30 } = {}) {
  const r = Math.max(0, Number(retailPrice) || 0);
  const c = Math.max(0, Number(supplierCost) || 0);
  const s = Math.max(0, Number(shippingEst) || 0);
  const retailRounded = Number(r.toFixed(2));
  const supplierRounded = Number(c.toFixed(2));
  const shippingRounded = Number(s.toFixed(2));
  const stripeFee = retailRounded > 0 ? Number((retailRounded * feeRate + feeFixed).toFixed(2)) : 0;
  const landedCost = Number((supplierRounded + shippingRounded + stripeFee).toFixed(2));
  const netProfitUsd = Number((retailRounded - landedCost).toFixed(2));
  const marginPct = retailRounded > 0 ? Number(((netProfitUsd / retailRounded) * 100).toFixed(1)) : 0;
  const profitTier = marginPct >= 25 ? 'high' : (marginPct >= 10 ? 'moderate' : 'low');
  return {
    retailPrice: retailRounded,
    supplierCost: supplierRounded,
    shippingEst: shippingRounded,
    stripeFee,
    landedCost,
    netProfitUsd,
    marginPct,
    profitTier
  };
}

const STRATEGY_WEIGHTS = {
  balanced: { profit: 0.35, speed: 0.25, reliability: 0.20, actionability: 0.10, history: 0.10 },
  max_profit: { profit: 0.60, speed: 0.10, reliability: 0.15, actionability: 0.10, history: 0.05 },
  fastest: { profit: 0.15, speed: 0.55, reliability: 0.15, actionability: 0.10, history: 0.05 }
};

function scoreStoreCandidate(candidate, { strategy = 'balanced', liveCheck = null, hasDirectProductPage = false, historyStats = null } = {}) {
  const weights = STRATEGY_WEIGHTS[strategy] || STRATEGY_WEIGHTS.balanced;
  const retailPrice = Math.max(0, Number(candidate.retailPrice || 0) || 0);
  const marginPct = Number(candidate.marginPct || 0) || 0;
  const costBasis = String(candidate.costBasis || 'trade_wholesale_est');

  let profit = 65;
  if (retailPrice > 0) {
    if (marginPct >= 65) profit = 100;
    else if (marginPct >= 40) profit = Math.round(90 + ((marginPct - 40) / 25) * 10);
    else if (marginPct >= 25) profit = Math.round(75 + ((marginPct - 25) / 15) * 14);
    else if (marginPct >= 10) profit = Math.round(50 + ((marginPct - 10) / 15) * 24);
    else if (marginPct >= 0) profit = Math.round(25 + (marginPct / 10) * 24);
    else profit = 10;
  } else if (costBasis === 'custom_verified' || costBasis === 'factory_direct_est') {
    profit = 80;
  }

  const dist = Math.max(0, Number(candidate.distanceMiles || 0) || 0);
  const handlingDays = Math.max(0, Number(candidate.handlingDays ?? 1) || 1);
  const handlingBonus = handlingDays <= 1 ? 25 : (handlingDays <= 2 ? 15 : 5);
  const speedRaw = candidate.sameCountry !== false
    ? (75 - Math.min(35, dist / 80) + handlingBonus)
    : (35 - Math.min(25, dist / 250) + (handlingBonus / 2));
  const speed = Math.max(10, Math.min(100, Math.round(speedRaw)));

  let relRaw = Number(candidate.matchLevel || 1) >= 2 ? 70 : 30;
  if (costBasis === 'custom_verified' || costBasis === 'verified_wholesale') relRaw += 20;
  else if (costBasis === 'factory_direct_est') relRaw += 10;
  else relRaw += 5;
  if (liveCheck && liveCheck.inStock === true) relRaw += 10;
  if (liveCheck && liveCheck.exists === false) relRaw -= 35;
  const reliability = Math.max(5, Math.min(100, Math.round(relRaw)));

  const srcUrl = String(candidate.sourceUrl || candidate.directBuyUrl || '').trim();
  const isDirect = Boolean(hasDirectProductPage || /\/products\/|custom\/product-/i.test(srcUrl));
  const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(candidate.contactEmail || '').trim());
  let actRaw = 40;
  if (isDirect) actRaw += 35;
  else if (/^https?:\/\//i.test(srcUrl)) actRaw += 15;
  if (hasEmail) actRaw += 25;
  const actionability = Math.max(0, Math.min(100, Math.round(actRaw)));

  let history = 70;
  if (historyStats && (historyStats.success > 0 || historyStats.failed > 0)) {
    history = Math.max(20, Math.min(100, 70 + (historyStats.success * 5) - (historyStats.failed * 15)));
  }

  const recommendationScore = Math.max(0, Math.min(100, Math.round(
    (profit * weights.profit)
    + (speed * weights.speed)
    + (reliability * weights.reliability)
    + (actionability * weights.actionability)
    + (history * weights.history)
  )));
  const grade = recommendationScore >= 90 ? 'A+'
    : (recommendationScore >= 82 ? 'A'
    : (recommendationScore >= 74 ? 'B+'
    : (recommendationScore >= 65 ? 'B'
    : (recommendationScore >= 55 ? 'C+' : 'C'))));

  const reasons = [];
  if (retailPrice > 0 && marginPct >= 25) reasons.push(`High Margin (${marginPct.toFixed(1)}%)`);
  else if (retailPrice > 0 && marginPct < 10) reasons.push('Low Margin — Compare Cheaper');
  if (candidate.sameCountry !== false) reasons.push(`Domestic Hub (${Math.round(dist)} mi)`);
  if (costBasis === 'custom_verified' || costBasis === 'verified_wholesale') reasons.push('Verified Wholesale Cost');
  if (liveCheck && liveCheck.inStock === true) reasons.push('Verified Live In Stock');
  if (isDirect) reasons.push('Direct Buy Link');
  if (hasEmail) reasons.push('Email Ready');
  if (handlingDays <= 1) reasons.push('Fast 1d Handling');
  if (reasons.length === 0) reasons.push('Balanced Cost & Fulfillment');

  return {
    recommendationScore,
    grade,
    strategy,
    subScores: { profit, speed, reliability, actionability, history },
    reasons: reasons.slice(0, 3)
  };
}

function findClosestSuppliersForItem(item, buyerGeo, customSuppliers = [], opts = {}) {
  const sku = String((item && (item.id || item.sku)) || '').trim();
  const itemName = String((item && (item.name || item.title)) || '').trim();
  const sortBy = opts && ['cheapest', 'recommended', 'shortest'].includes(opts.sortBy) ? opts.sortBy : 'shortest';
  const strategy = (opts && ['balanced', 'max_profit', 'fastest'].includes(opts.strategy))
    ? opts.strategy
    : (sortBy === 'cheapest' ? 'max_profit' : (sortBy === 'shortest' ? 'fastest' : 'balanced'));
  const retailPrice = Math.max(0, Number((opts && opts.retailPrice) ?? (item && item.price) ?? 0) || 0);
  const itemWholesale = Math.max(0, Number((opts && opts.wholesaleCost) ?? (item && (item.wholesaleCost || item.wholesale_cost)) ?? 0) || 0);
  const directUrlOpt = String((opts && opts.directUrl) || '').trim();
  const historyMap = (opts && opts.historyMap) || null;
  const all = [...customSuppliers, ...BUILTIN_SUPPLIERS].filter(s => s && s.active !== false);

  const scored = [];
  for (const sup of all) {
    const matchLevel = _patternMatchScore(sup.skuPattern, sku, itemName);
    if (matchLevel === 0) continue;
    const distanceMiles = Number(haversineMiles(buyerGeo.lat, buyerGeo.lng, sup.lat, sup.lng).toFixed(1));
    const distanceKm = Number((distanceMiles * 1.60934).toFixed(1));
    const sameCountry = _isSameRegionCountry(buyerGeo.countryCode, sup.countryCode);
    // Prefer exact/prefix SKU matches over wildcard '*', then domestic same-region, then shortest path miles
    const specificityPenalty = matchLevel >= 2 ? 0 : 3500;
    const borderPenalty = sameCountry ? 0 : 1200;
    const effectiveScore = specificityPenalty + borderPenalty + distanceMiles;

    const supCost = Number(sup.unitCostUsd || 0);
    let estimatedUnitCost = 0;
    let costBasis = 'trade_wholesale_est';
    if (supCost > 0) {
      estimatedUnitCost = supCost;
      costBasis = 'custom_verified';
    } else if (itemWholesale > 0 && /^(?:bi_pf_|bi_cj_|bi_w2b)/i.test(String(sup.id || ''))) {
      estimatedUnitCost = itemWholesale;
      costBasis = 'verified_wholesale';
    } else if (/^bi_cj_/i.test(String(sup.id || '')) && retailPrice > 0) {
      estimatedUnitCost = Number((retailPrice * 0.38).toFixed(2));
      costBasis = 'factory_direct_est';
    } else if (itemWholesale > 0) {
      estimatedUnitCost = itemWholesale;
      costBasis = 'trade_wholesale_est';
    } else if (retailPrice > 0) {
      estimatedUnitCost = Number((retailPrice * 0.55).toFixed(2));
      costBasis = 'trade_wholesale_est';
    }
    const estShipping = sameCountry ? (distanceMiles < 400 ? 4.5 : 5.5) : 11.5;
    const profit = calculateUnitProfit({ retailPrice, supplierCost: estimatedUnitCost, shippingEst: estShipping });
    const profitScore = (specificityPenalty / 100) + profit.landedCost;

    const transitEstMin = Math.max(1, Number(sup.handlingDays || 1) + (sameCountry ? (distanceMiles < 400 ? 1 : 2) : 5));
    const transitEstMax = transitEstMin + (sameCountry ? 2 : 4);
    const locationLabel = [sup.city, sup.region, sup.countryCode].filter(Boolean).join(', ');
    const resolvedUrl = (matchLevel >= 2 && directUrlOpt) ? directUrlOpt : (sup.sourceUrl || '');
    const histStats = historyMap ? (historyMap.get(String(sup.supplierName || '').toLowerCase()) || null) : null;

    const baseRec = {
      ...sup,
      sourceUrl: resolvedUrl || sup.sourceUrl || '',
      matchLevel,
      sameCountry,
      distanceMiles,
      distanceKm,
      effectiveScore,
      profitScore,
      retailPrice: profit.retailPrice,
      estimatedUnitCost: profit.supplierCost,
      estShipping: profit.shippingEst,
      stripeFee: profit.stripeFee,
      landedCost: profit.landedCost,
      netProfitUsd: profit.netProfitUsd,
      marginPct: profit.marginPct,
      profitTier: profit.profitTier,
      costBasis,
      estimatedDays: `${transitEstMin}–${transitEstMax} biz days`,
      supplierLocation: locationLabel
    };
    const recScore = scoreStoreCandidate(baseRec, {
      strategy,
      liveCheck: opts && opts.liveCheck ? opts.liveCheck : null,
      hasDirectProductPage: Boolean(directUrlOpt && matchLevel >= 2),
      historyStats: histStats
    });

    scored.push({
      ...baseRec,
      ...recScore
    });
  }

  if (sortBy === 'recommended') {
    scored.sort((a, b) =>
      (b.recommendationScore - a.recommendationScore)
      || (b.matchLevel - a.matchLevel)
      || (a.landedCost - b.landedCost)
      || (a.distanceMiles - b.distanceMiles)
    );
  } else if (sortBy === 'cheapest') {
    scored.sort((a, b) => a.profitScore - b.profitScore);
  } else {
    scored.sort((a, b) => a.effectiveScore - b.effectiveScore);
  }
  return {
    bestMatch: scored[0] || null,
    alternatives: scored.slice(0, 4)
  };
}

function _buildSupplierSearchUrl({ sku, itemName, directUrl, supplierBaseUrl }) {
  const qTerm = String(itemName || sku || '').trim();
  const qEnc = encodeURIComponent(qTerm || 'product');
  const pf = /^pf_live_(\d+)/i.test(String(sku || '')) || /printful\.com/i.test(`${directUrl || ''} ${supplierBaseUrl || ''}`);
  if (pf) {
    return `https://www.printful.com/custom/products?search=${qEnc}`;
  }
  const ref = String(directUrl || supplierBaseUrl || '').trim();
  if (/^https?:\/\//i.test(ref) && !/bazaar-standalone\.vercel\.app/i.test(ref)) {
    try {
      const origin = new URL(ref).origin;
      return `${origin}/search?q=${qEnc}`;
    } catch (_) {}
  }
  return `https://www.google.com/search?q=${qEnc}`;
}

async function verifyProductOnSupplierSite({ sku = '', itemName = '', directUrl = '', supplierBaseUrl = '' } = {}) {
  const checkedAt = new Date().toISOString();
  const cleanDirect = String(directUrl || '').trim();
  const cleanBase = String(supplierBaseUrl || '').trim();
  const searchFallbackUrl = _buildSupplierSearchUrl({ sku, itemName, directUrl: cleanDirect, supplierBaseUrl: cleanBase });

  try {
    const pfMatch = String(sku || '').match(/^pf_live_(\d+)/i) || cleanDirect.match(/printful\.com\/custom\/product-(\d+)/i);
    if (pfMatch) {
      const pfId = pfMatch[1];
      const pfBuyUrl = `https://www.printful.com/custom/product-${pfId}`;
      const resp = await fetch(`https://api.printful.com/products/${encodeURIComponent(pfId)}`, {
        headers: { 'User-Agent': 'BazaarCommerce/1.0' },
        signal: AbortSignal.timeout(4500)
      });
      if (resp.ok) {
        const d = await resp.json().catch(() => null);
        const variants = Array.isArray(d?.result?.variants) ? d.result.variants : [];
        const inStockVars = variants.filter(v => v && v.in_stock !== false && parseFloat(v.price) > 0);
        const prices = inStockVars.map(v => parseFloat(v.price)).filter(n => Number.isFinite(n) && n > 0);
        const supplierPrice = prices.length ? `$${Math.min(...prices).toFixed(2)}` : '';
        const inStock = variants.length === 0 ? true : inStockVars.length > 0;
        return {
          verified: true,
          exists: Boolean(d?.result?.product || variants.length),
          inStock,
          availableVariants: inStockVars.length,
          totalVariants: variants.length,
          supplierPrice,
          directBuyUrl: pfBuyUrl,
          searchFallbackUrl,
          checkedAt,
          statusLabel: inStock
            ? `✓ Verified Live on Printful (${inStockVars.length} in-stock variants)`
            : '⚠ Found on Printful (Currently Out of Stock)'
        };
      }
      if (resp.status === 404) {
        return {
          verified: true,
          exists: false,
          inStock: false,
          availableVariants: 0,
          totalVariants: 0,
          supplierPrice: '',
          directBuyUrl: searchFallbackUrl,
          searchFallbackUrl,
          checkedAt,
          statusLabel: '✕ Not Found on Printful (HTTP 404) — Use Search Link'
        };
      }
    }

    if (cleanDirect && /\/products\/[^/?#]+/i.test(cleanDirect)) {
      const cleanAjaxBase = cleanDirect.split('?')[0].replace(/\/+$/, '');
      try {
        const jsResp = await fetch(`${cleanAjaxBase}.js`, {
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; BazaarCommerce/1.0)', Accept: 'application/json' },
          signal: AbortSignal.timeout(4500)
        });
        if (jsResp.ok) {
          const d = await jsResp.json().catch(() => null);
          if (d && (d.title || Array.isArray(d.variants))) {
            const variants = Array.isArray(d.variants) ? d.variants : [];
            const availCount = variants.filter(v => v && v.available).length;
            const inStock = d.available === true || availCount > 0;
            const rawPrice = Number(d.price);
            const supplierPrice = Number.isFinite(rawPrice) && rawPrice > 0 ? `$${(rawPrice / 100).toFixed(2)}` : '';
            return {
              verified: true,
              exists: true,
              inStock,
              availableVariants: availCount,
              totalVariants: variants.length,
              supplierPrice,
              directBuyUrl: cleanDirect,
              searchFallbackUrl,
              checkedAt,
              statusLabel: inStock
                ? `✓ Verified In Stock on Supplier Site${variants.length ? ` (${availCount}/${variants.length} variants)` : ''}`
                : '⚠ Listed on Supplier Site — Out of Stock'
            };
          }
        } else if (jsResp.status === 404) {
          return {
            verified: true,
            exists: false,
            inStock: false,
            availableVariants: 0,
            totalVariants: 0,
            supplierPrice: '',
            directBuyUrl: searchFallbackUrl,
            searchFallbackUrl,
            checkedAt,
            statusLabel: '✕ Product Not Found (HTTP 404) — Use Search Fallback'
          };
        }
      } catch (_) {}

      const htmlResp = await fetch(cleanDirect, {
        method: 'GET',
        redirect: 'follow',
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; BazaarCommerce/1.0)' },
        signal: AbortSignal.timeout(4500)
      });
      if (htmlResp.ok) {
        return {
          verified: true,
          exists: true,
          inStock: true,
          availableVariants: null,
          totalVariants: null,
          supplierPrice: '',
          directBuyUrl: cleanDirect,
          searchFallbackUrl,
          checkedAt,
          statusLabel: `✓ Product Page Verified Live (HTTP ${htmlResp.status})`
        };
      }
      if (htmlResp.status === 404) {
        return {
          verified: true,
          exists: false,
          inStock: false,
          availableVariants: 0,
          totalVariants: 0,
          supplierPrice: '',
          directBuyUrl: searchFallbackUrl,
          searchFallbackUrl,
          checkedAt,
          statusLabel: '✕ Not Found on Supplier Site (HTTP 404)'
        };
      }
    }

    const fallbackTarget = cleanDirect || cleanBase;
    if (fallbackTarget && /^https?:\/\//i.test(fallbackTarget)) {
      const resp = await fetch(fallbackTarget, {
        method: 'GET',
        redirect: 'follow',
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; BazaarCommerce/1.0)' },
        signal: AbortSignal.timeout(4500)
      });
      return {
        verified: resp.ok,
        exists: resp.ok,
        inStock: resp.ok ? null : false,
        availableVariants: null,
        totalVariants: null,
        supplierPrice: '',
        directBuyUrl: fallbackTarget,
        searchFallbackUrl,
        checkedAt,
        statusLabel: resp.ok
          ? '✓ Supplier Site Reachable — Search Product Manually'
          : `⚠ Supplier Returned HTTP ${resp.status} — Use Search Link`
      };
    }
  } catch (_) {}

  return {
    verified: false,
    exists: null,
    inStock: null,
    availableVariants: null,
    totalVariants: null,
    supplierPrice: '',
    directBuyUrl: cleanDirect || cleanBase || searchFallbackUrl,
    searchFallbackUrl,
    checkedAt,
    statusLabel: 'Could not reach supplier site right now — open link manually'
  };
}

function buildCatalogSourcingList(catalogItems = [], customSuppliers = []) {
  const defaultGeo = { label: 'Laurel, MD, US', city: 'Laurel', countryCode: 'US', zip: '20724', lat: 39.0993, lng: -76.8483 };
  return (catalogItems || []).map(it => {
    const sku = String(it.id || it.sku || '').trim();
    const title = String(it.title || it.name || sku).trim();
    const retailPrice = Math.max(0, parseFloat(String(it.price || '0').replace(/[$,]/g, '')) || 0);
    const rawWholesale = Math.max(0, Number(it.wholesale_cost || 0) || 0);
    const rawShipEst = Math.max(0, Number(it.shipping_est || 5.5) || 5.5);

    const { bestMatch } = findClosestSuppliersForItem(
      { id: sku, name: title, price: retailPrice, wholesaleCost: rawWholesale },
      defaultGeo,
      customSuppliers,
      { sortBy: 'shortest', retailPrice, wholesaleCost: rawWholesale }
    );
    const cheapestMatch = findClosestSuppliersForItem(
      { id: sku, name: title, price: retailPrice, wholesaleCost: rawWholesale },
      defaultGeo,
      customSuppliers,
      { sortBy: 'cheapest', retailPrice, wholesaleCost: rawWholesale }
    ).bestMatch;

    const customCost = bestMatch && Number(bestMatch.unitCostUsd || 0) > 0 ? Number(bestMatch.unitCostUsd) : 0;
    const supplierCost = customCost > 0
      ? customCost
      : (rawWholesale > 0 ? rawWholesale : (retailPrice > 0 ? Number((retailPrice * 0.58).toFixed(2)) : 0));
    const costBasis = customCost > 0
      ? 'custom_verified'
      : (String(it.cost_basis || '').trim() || 'trade_wholesale_est');
    const profit = calculateUnitProfit({ retailPrice, supplierCost, shippingEst: rawShipEst });

    const directUrl = String(it.source_url || '').trim();
    const fallbackUrl = bestMatch ? bestMatch.sourceUrl : 'https://bazaar-standalone.vercel.app';
    const altCost = cheapestMatch ? cheapestMatch.estimatedUnitCost : profit.supplierCost;
    const altProfit = cheapestMatch ? cheapestMatch.netProfitUsd : profit.netProfitUsd;
    const altMargin = cheapestMatch ? cheapestMatch.marginPct : profit.marginPct;

    const directHolidayPrice = profit.supplierCost > 0
      ? Number((Math.ceil((profit.supplierCost + profit.shippingEst + 0.30) / 0.771) - 0.01).toFixed(2))
      : retailPrice;
    const ebayRefPrice = Number(it.ebay_list_price || retailPrice || 0);
    const compareRef = ebayRefPrice > retailPrice ? ebayRefPrice : retailPrice;
    const canSellCheaper = Boolean(compareRef > 0 && directHolidayPrice > 0 && directHolidayPrice < compareRef - 0.50);
    const cheaperSavingsUsd = canSellCheaper ? Number((compareRef - directHolidayPrice).toFixed(2)) : 0;
    const cheaperSavingsPct = (canSellCheaper && compareRef > 0)
      ? Math.round(((compareRef - directHolidayPrice) / compareRef) * 100)
      : 0;
    const beatUnit = calculateUnitProfit({
      retailPrice: directHolidayPrice,
      supplierCost: profit.supplierCost,
      shippingEst: profit.shippingEst
    });
    const priceBeatStatus = (costBasis === 'verified_wholesale' || costBasis === 'custom_verified')
      ? 'ready_now'
      : (canSellCheaper ? 'unlock_b2b_wholesale' : 'already_competitive');
    const amazonSearchUrl = `https://www.amazon.com/s?k=${encodeURIComponent(title.slice(0, 70))}`;

    return {
      sku,
      title,
      price: String(it.price || ''),
      retailPrice: profit.retailPrice,
      supplierCost: profit.supplierCost,
      shippingEst: profit.shippingEst,
      stripeFee: profit.stripeFee,
      landedCost: profit.landedCost,
      netProfitUsd: profit.netProfitUsd,
      marginPct: profit.marginPct,
      profitTier: profit.profitTier,
      costBasis,
      directHolidayPrice,
      canSellCheaper,
      cheaperSavingsUsd,
      cheaperSavingsPct,
      beatPriceNetProfit: beatUnit.netProfitUsd,
      beatPriceMarginPct: beatUnit.marginPct,
      priceBeatStatus,
      amazonSearchUrl,
      cheapestSupplierName: cheapestMatch ? cheapestMatch.supplierName : (String(it.supplier_name || '').trim() || 'Bazaar Direct Mid-Atlantic Hub'),
      cheapestCostUsd: Number((altCost || 0).toFixed(2)),
      cheapestProfitUsd: Number((altProfit || 0).toFixed(2)),
      cheapestMarginPct: Number((altMargin || 0).toFixed(1)),
      wholesaleLinks: buildCheapestWholesaleLinks(title, sku),
      category: String(it.google_product_category || it.cat || ''),
      supplierName: String(it.supplier_name || '').trim() || (bestMatch ? bestMatch.supplierName : 'Bazaar Direct Mid-Atlantic Hub'),
      supplierLocation: bestMatch ? bestMatch.supplierLocation : 'Laurel, MD, US',
      sourceUrl: directUrl || fallbackUrl,
      directBuyUrl: directUrl || fallbackUrl,
      hasDirectProductPage: Boolean(directUrl),
      inStock: it.availability !== 'out_of_stock',
      stock: Number(it.stock || 0),
      contactEmail: bestMatch ? bestMatch.contactEmail : '',
      autoEmailEnabled: Boolean(bestMatch && bestMatch.autoEmailEnabled)
    };
  });
}

function buildProfitAnalyticsSummary(catalogSources = [], orders = [], customSuppliers = []) {
  const list = Array.isArray(catalogSources) ? catalogSources : [];
  const totalSkus = list.length;
  let verifiedWholesaleSkus = 0;
  let highProfitSkus = 0;
  let moderateProfitSkus = 0;
  let lowMarginSkus = 0;
  let sumRetail = 0;
  let sumCost = 0;
  let sumProfit = 0;
  let sumMargin = 0;

  const supBuckets = new Map();
  const catBuckets = new Map();

  for (const it of list) {
    const retail = Number(it.retailPrice || 0);
    const cost = Number(it.supplierCost || 0);
    const ship = Number(it.shippingEst || 0);
    const profit = Number(it.netProfitUsd || 0);
    const margin = Number(it.marginPct || 0);
    const basis = String(it.costBasis || 'trade_wholesale_est');
    if (basis === 'verified_wholesale' || basis === 'custom_verified') verifiedWholesaleSkus++;
    if (margin >= 25) highProfitSkus++;
    else if (margin >= 10) moderateProfitSkus++;
    else lowMarginSkus++;

    sumRetail += retail;
    sumCost += cost;
    sumProfit += profit;
    sumMargin += margin;

    const sKey = String(it.supplierName || 'Bazaar Direct Mid-Atlantic Hub');
    if (!supBuckets.has(sKey)) {
      supBuckets.set(sKey, {
        supplierName: sKey,
        supplierLocation: it.supplierLocation || 'Laurel, MD, US',
        contactEmail: it.contactEmail || '',
        sourceUrl: it.sourceUrl || '',
        skuCount: 0,
        inStockCount: 0,
        sumRetail: 0,
        sumCost: 0,
        sumShip: 0,
        sumProfit: 0,
        sumMargin: 0,
        bestMarginPct: -999,
        costBasis: basis
      });
    }
    const sb = supBuckets.get(sKey);
    sb.skuCount++;
    if (it.inStock !== false) sb.inStockCount++;
    sb.sumRetail += retail;
    sb.sumCost += cost;
    sb.sumShip += ship;
    sb.sumProfit += profit;
    sb.sumMargin += margin;
    if (margin > sb.bestMarginPct) sb.bestMarginPct = margin;
    if (basis === 'verified_wholesale' || basis === 'custom_verified') sb.costBasis = basis;
    if (!sb.contactEmail && it.contactEmail) sb.contactEmail = it.contactEmail;

    const rawCat = String(it.category || 'Uncategorized').split('>').pop().trim() || 'General';
    if (!catBuckets.has(rawCat)) {
      catBuckets.set(rawCat, { category: rawCat, skuCount: 0, sumRetail: 0, sumCost: 0, sumProfit: 0, sumMargin: 0 });
    }
    const cb = catBuckets.get(rawCat);
    cb.skuCount++;
    cb.sumRetail += retail;
    cb.sumCost += cost;
    cb.sumProfit += profit;
    cb.sumMargin += margin;
  }

  const bySupplier = [...supBuckets.values()].map(b => ({
    supplierName: b.supplierName,
    supplierLocation: b.supplierLocation,
    contactEmail: b.contactEmail,
    sourceUrl: b.sourceUrl,
    skuCount: b.skuCount,
    inStockCount: b.inStockCount,
    avgRetailUsd: b.skuCount ? Number((b.sumRetail / b.skuCount).toFixed(2)) : 0,
    avgCostUsd: b.skuCount ? Number((b.sumCost / b.skuCount).toFixed(2)) : 0,
    avgShippingUsd: b.skuCount ? Number((b.sumShip / b.skuCount).toFixed(2)) : 0,
    avgProfitUsd: b.skuCount ? Number((b.sumProfit / b.skuCount).toFixed(2)) : 0,
    avgMarginPct: b.skuCount ? Number((b.sumMargin / b.skuCount).toFixed(1)) : 0,
    bestMarginPct: b.bestMarginPct > -999 ? Number(b.bestMarginPct.toFixed(1)) : 0,
    costBasis: b.costBasis
  })).sort((a, b) => b.avgMarginPct - a.avgMarginPct);

  const byCategory = [...catBuckets.values()].map(b => ({
    category: b.category,
    skuCount: b.skuCount,
    avgRetailUsd: b.skuCount ? Number((b.sumRetail / b.skuCount).toFixed(2)) : 0,
    avgCostUsd: b.skuCount ? Number((b.sumCost / b.skuCount).toFixed(2)) : 0,
    avgProfitUsd: b.skuCount ? Number((b.sumProfit / b.skuCount).toFixed(2)) : 0,
    avgMarginPct: b.skuCount ? Number((b.sumMargin / b.skuCount).toFixed(1)) : 0
  })).sort((a, b) => b.avgMarginPct - a.avgMarginPct);

  const paidOrders = (Array.isArray(orders) ? orders : []).filter(o => String(o.paymentStatus || '').toLowerCase() === 'paid');
  let paidRevenueUsd = 0;
  let estPaidProfitUsd = 0;
  for (const o of paidOrders) {
    const rev = Number(o.totalPaid || 0) || 0;
    paidRevenueUsd += rev;
    let orderCost = 0;
    const oItems = Array.isArray(o.items) ? o.items : [];
    for (const oi of oItems) {
      const q = Math.max(1, Number(oi.qty) || 1);
      const match = _findCatalogRecord(oi, list);
      if (match && Number(match.supplierCost || 0) > 0) {
        orderCost += Number(match.supplierCost) * q;
      } else {
        const linePrice = Number(oi.price || 0) * q;
        orderCost += (linePrice > 0 ? linePrice : (oItems.length === 1 ? rev : 0)) * 0.58;
      }
    }
    if (orderCost <= 0 && rev > 0) orderCost = rev * 0.58;
    const stripe = rev > 0 ? (rev * 0.029 + 0.30) : 0;
    estPaidProfitUsd += (rev - orderCost - 5.5 - stripe);
  }
  paidRevenueUsd = Number(paidRevenueUsd.toFixed(2));
  estPaidProfitUsd = Number(estPaidProfitUsd.toFixed(2));

  let readyNowCount = 0;
  let unlockWholesaleCount = 0;
  let sumBeatCutPct = 0;
  let beatCutItems = 0;
  for (const it of list) {
    if (it.priceBeatStatus === 'ready_now') readyNowCount++;
    else if (it.priceBeatStatus === 'unlock_b2b_wholesale') unlockWholesaleCount++;
    if (it.canSellCheaper && Number(it.cheaperSavingsPct || 0) > 0) {
      sumBeatCutPct += Number(it.cheaperSavingsPct);
      beatCutItems++;
    }
  }
  const priceBeatSummary = {
    readyNowCount,
    unlockWholesaleCount,
    avgPossibleCutPct: beatCutItems ? Math.round(sumBeatCutPct / beatCutItems) : 0,
    topBeatOpportunities: [...list]
      .filter(it => Number(it.cheaperSavingsPct || 0) > 0 || it.priceBeatStatus === 'ready_now')
      .sort((a, b) => (Number(b.cheaperSavingsPct || 0) - Number(a.cheaperSavingsPct || 0)) || (Number(b.beatPriceNetProfit || 0) - Number(a.beatPriceNetProfit || 0)))
      .slice(0, 20)
  };

  return {
    kpis: {
      totalSkus,
      verifiedWholesaleSkus,
      highProfitSkus,
      moderateProfitSkus,
      lowMarginSkus,
      avgRetailUsd: totalSkus ? Number((sumRetail / totalSkus).toFixed(2)) : 0,
      avgCostUsd: totalSkus ? Number((sumCost / totalSkus).toFixed(2)) : 0,
      avgProfitUsd: totalSkus ? Number((sumProfit / totalSkus).toFixed(2)) : 0,
      avgMarginPct: totalSkus ? Number((sumMargin / totalSkus).toFixed(1)) : 0,
      paidOrderCount: paidOrders.length,
      paidRevenueUsd,
      estPaidProfitUsd,
      estPaidMarginPct: paidRevenueUsd > 0 ? Number(((estPaidProfitUsd / paidRevenueUsd) * 100).toFixed(1)) : 0,
      customSupplierCount: Array.isArray(customSuppliers) ? customSuppliers.length : 0
    },
    priceBeatSummary,
    bySupplier,
    byCategory,
    topProfitItems: [...list].sort((a, b) => Number(b.netProfitUsd || 0) - Number(a.netProfitUsd || 0)).slice(0, 15),
    needsCheaperSourceCount: lowMarginSkus,
    generatedAt: new Date().toISOString()
  };
}

async function listOutreachLogs(limit = 50) {
  if (!isSourcingDbConfigured()) return [];
  const sql = await ensureSourcingTables();
  const safeLim = Math.max(1, Math.min(150, Number(limit) || 50));
  const rows = await sql`SELECT * FROM bzr_sourcing_outreach ORDER BY created_at DESC LIMIT ${safeLim}`;
  return rows.map(r => ({
    id: r.id,
    orderNumber: r.order_number,
    channel: r.channel || 'Direct',
    sku: r.sku || '',
    itemName: r.item_name || '',
    qty: Number(r.qty || 1),
    buyerLocation: r.buyer_location || '',
    supplierName: r.supplier_name || '',
    supplierEmail: r.supplier_email || '',
    supplierLocation: r.supplier_location || '',
    sourceUrl: r.source_url || '',
    distanceMiles: Number(r.distance_miles || 0),
    estimatedDays: r.estimated_days || '',
    outreachStatus: r.outreach_status || 'manual_ready',
    emailId: r.email_id || '',
    createdAt: r.created_at ? new Date(r.created_at).toISOString() : null
  }));
}

async function recordOutreachEntry(entry) {
  if (!isSourcingDbConfigured()) return null;
  const sql = await ensureSourcingTables();
  const id = `src_${crypto.randomUUID()}`;
  await sql`
    INSERT INTO bzr_sourcing_outreach (
      id, order_number, channel, sku, item_name, qty,
      buyer_location, supplier_name, supplier_email, supplier_location,
      source_url, distance_miles, estimated_days, outreach_status, email_id
    ) VALUES (
      ${id},
      ${String(entry.orderNumber || '').slice(0, 60)},
      ${String(entry.channel || 'Direct').slice(0, 60)},
      ${String(entry.sku || '').slice(0, 120)},
      ${String(entry.itemName || '').slice(0, 200)},
      ${Math.max(1, Number(entry.qty || 1))},
      ${String(entry.buyerLocation || '').slice(0, 140)},
      ${String(entry.supplierName || '').slice(0, 140)},
      ${String(entry.supplierEmail || '').slice(0, 160)},
      ${String(entry.supplierLocation || '').slice(0, 140)},
      ${String(entry.sourceUrl || '').slice(0, 300)},
      ${Number(entry.distanceMiles || 0)},
      ${String(entry.estimatedDays || '').slice(0, 40)},
      ${String(entry.outreachStatus || 'manual_ready').slice(0, 40)},
      ${String(entry.emailId || '').slice(0, 120)}
    )
  `;
  return id;
}

function _findCatalogRecord(item, catalogItems = []) {
  if (!Array.isArray(catalogItems) || catalogItems.length === 0) return null;
  const skuLow = String((item && (item.id || item.sku)) || '').trim().toLowerCase();
  const nameLow = String((item && (item.name || item.title)) || '').trim().toLowerCase();
  if (skuLow) {
    const byId = catalogItems.find(c => String(c.id || c.sku || '').trim().toLowerCase() === skuLow);
    if (byId) return byId;
  }
  if (nameLow) {
    const byExactName = catalogItems.find(c => String(c.title || c.name || '').trim().toLowerCase() === nameLow);
    if (byExactName) return byExactName;
    if (nameLow.length >= 8) {
      const bySub = catalogItems.find(c => {
        const t = String(c.title || c.name || '').trim().toLowerCase();
        return t && (t.includes(nameLow) || nameLow.includes(t));
      });
      if (bySub) return bySub;
    }
  }
  return null;
}

function _buildHistoryMap(outreachLogs = []) {
  const map = new Map();
  for (const log of (Array.isArray(outreachLogs) ? outreachLogs : [])) {
    const key = String(log.supplierName || '').trim().toLowerCase();
    if (!key) continue;
    if (!map.has(key)) map.set(key, { success: 0, failed: 0 });
    const rec = map.get(key);
    if (String(log.outreachStatus || '').toLowerCase() === 'failed') rec.failed++;
    else rec.success++;
  }
  return map;
}

async function buildOrderItemRecommendations(orders = [], catalogSources = [], customSuppliers = [], outreachLogs = [], { strategy = 'balanced' } = {}) {
  const safeStrategy = ['balanced', 'max_profit', 'fastest'].includes(strategy) ? strategy : 'balanced';
  const historyMap = _buildHistoryMap(outreachLogs);
  const geoCache = new Map();
  const resolveCachedGeo = async (addr) => {
    const key = String(addr || '').trim() || '__default__';
    if (geoCache.has(key)) return geoCache.get(key);
    const geo = await resolveBuyerLocation(key === '__default__' ? '' : key);
    geoCache.set(key, geo);
    return geo;
  };

  // Prioritize paid unshipped orders first, then most recent orders (max 40)
  const sortedOrders = [...(Array.isArray(orders) ? orders : [])].sort((a, b) => {
    const scoreOrd = (o) => {
      const paid = String(o.paymentStatus || '').toLowerCase() === 'paid';
      const shipped = String(o.fulfillmentStatus || '').toLowerCase() === 'shipped';
      if (paid && !shipped) return 0;
      if (!paid) return 1;
      return 2;
    };
    const d = scoreOrd(a) - scoreOrd(b);
    if (d !== 0) return d;
    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
  }).slice(0, 40);

  const itemRecommendations = [];
  const storeRollup = new Map();
  let unshippedPaidItems = 0;
  let totalOrderedRevenueUsd = 0;
  let totalRecommendedCostUsd = 0;
  let totalEstProfitUsd = 0;
  let sumScores = 0;

  for (const ord of sortedOrders) {
    const buyerGeo = await resolveCachedGeo(ord.shippingAddress || '');
    const items = Array.isArray(ord.items) && ord.items.length > 0
      ? ord.items
      : [{ id: '', name: 'Bazaar Order Item', qty: 1, price: Number(ord.totalPaid || 0) }];
    const isPaid = String(ord.paymentStatus || '').toLowerCase() === 'paid';
    const isShipped = String(ord.fulfillmentStatus || '').toLowerCase() === 'shipped';

    for (const oi of items) {
      const qty = Math.max(1, Number(oi.qty) || 1);
      const sku = String(oi.id || oi.sku || '').trim();
      const itemName = String(oi.name || oi.title || 'Bazaar Order Item').trim();
      const matchedCat = _findCatalogRecord({ id: sku, name: itemName }, catalogSources);

      const unitPrice = Math.max(
        0,
        Number(oi.price || 0) || (matchedCat ? Number(matchedCat.retailPrice || 0) : 0) || (items.length === 1 ? Number(ord.totalPaid || 0) / qty : 0)
      );
      const lineTotal = Number((unitPrice * qty).toFixed(2));
      const wholesaleCost = matchedCat ? Number(matchedCat.supplierCost || 0) : 0;
      const directUrl = String((matchedCat && (matchedCat.directBuyUrl || matchedCat.sourceUrl)) || oi.source_url || '').trim();

      const ranked = findClosestSuppliersForItem(
        { id: sku, name: itemName, price: unitPrice, wholesaleCost },
        buyerGeo,
        customSuppliers,
        { sortBy: 'recommended', strategy: safeStrategy, retailPrice: unitPrice, wholesaleCost, directUrl, historyMap }
      );
      const best = ranked.bestMatch;
      if (!best) continue;

      const unitCost = Number(best.estimatedUnitCost || 0);
      const shipCost = Number(best.estShipping || 0);
      const lineStripe = lineTotal > 0 ? Number((lineTotal * 0.029 + 0.30).toFixed(2)) : 0;
      const lineCostUsd = Number(((unitCost * qty) + shipCost + lineStripe).toFixed(2));
      const lineNetProfitUsd = Number((lineTotal - lineCostUsd).toFixed(2));
      const marginPct = lineTotal > 0 ? Number(((lineNetProfitUsd / lineTotal) * 100).toFixed(1)) : Number(best.marginPct || 0);

      if (isPaid && !isShipped) unshippedPaidItems++;
      totalOrderedRevenueUsd += lineTotal;
      totalRecommendedCostUsd += lineCostUsd;
      totalEstProfitUsd += lineNetProfitUsd;
      sumScores += Number(best.recommendationScore || 0);

      const recommendedStore = {
        supplierName: best.supplierName,
        supplierLocation: best.supplierLocation,
        distanceMiles: best.distanceMiles,
        estimatedDays: best.estimatedDays,
        directBuyUrl: best.sourceUrl || directUrl || '',
        contactEmail: best.contactEmail || '',
        estimatedUnitCost: unitCost,
        estShipping: shipCost,
        lineCostUsd,
        lineNetProfitUsd,
        marginPct,
        recommendationScore: best.recommendationScore,
        grade: best.grade,
        subScores: best.subScores,
        reasons: best.reasons || []
      };

      if (!storeRollup.has(best.supplierName)) {
        storeRollup.set(best.supplierName, {
          supplierName: best.supplierName,
          supplierLocation: best.supplierLocation,
          contactEmail: best.contactEmail || '',
          sourceUrl: best.sourceUrl || directUrl || '',
          recommendedCount: 0,
          sumScore: 0,
          sumMargin: 0,
          sumProfit: 0,
          totalMiles: 0,
          reasonsSet: new Set()
        });
      }
      const sr = storeRollup.get(best.supplierName);
      sr.recommendedCount++;
      sr.sumScore += Number(best.recommendationScore || 0);
      sr.sumMargin += marginPct;
      sr.sumProfit += lineNetProfitUsd;
      sr.totalMiles += Number(best.distanceMiles || 0);
      (best.reasons || []).forEach(r => sr.reasonsSet.add(r));

      itemRecommendations.push({
        orderNumber: ord.orderNumber || '',
        paymentStatus: ord.paymentStatus || 'pending',
        fulfillmentStatus: ord.fulfillmentStatus || 'pending',
        channel: ord.trafficSource || 'Direct',
        customerName: ord.customerName || 'Buyer',
        customerPhone: ord.customerPhone || '',
        shippingAddress: ord.shippingAddress || buyerGeo.label,
        buyerLocation: buyerGeo.label,
        createdAt: ord.createdAt || null,
        sku,
        itemName,
        qty,
        unitPrice: Number(unitPrice.toFixed(2)),
        lineTotal,
        recommendedStore,
        alternatives: (ranked.alternatives || []).slice(1, 3).map(a => ({
          supplierName: a.supplierName,
          supplierLocation: a.supplierLocation,
          distanceMiles: a.distanceMiles,
          estimatedDays: a.estimatedDays,
          sourceUrl: a.sourceUrl || '',
          contactEmail: a.contactEmail || '',
          estimatedUnitCost: a.estimatedUnitCost,
          netProfitUsd: a.netProfitUsd,
          marginPct: a.marginPct,
          recommendationScore: a.recommendationScore,
          grade: a.grade,
          reasons: a.reasons || []
        })),
        wholesaleLinks: buildCheapestWholesaleLinks(itemName, sku)
      });
    }
  }

  const totalOrderedItems = itemRecommendations.length;
  const avgRecommendationScore = totalOrderedItems ? Math.round(sumScores / totalOrderedItems) : 0;
  totalOrderedRevenueUsd = Number(totalOrderedRevenueUsd.toFixed(2));
  totalRecommendedCostUsd = Number(totalRecommendedCostUsd.toFixed(2));
  totalEstProfitUsd = Number(totalEstProfitUsd.toFixed(2));
  const overallMarginPct = totalOrderedRevenueUsd > 0
    ? Number(((totalEstProfitUsd / totalOrderedRevenueUsd) * 100).toFixed(1))
    : 0;

  // Fallback leaderboard from catalogSources if no orders exist yet
  let rankedStores = [];
  if (storeRollup.size > 0) {
    rankedStores = [...storeRollup.values()].map(s => ({
      supplierName: s.supplierName,
      supplierLocation: s.supplierLocation,
      contactEmail: s.contactEmail,
      sourceUrl: s.sourceUrl,
      recommendedCount: s.recommendedCount,
      avgScore: Math.round(s.sumScore / s.recommendedCount),
      grade: (s.sumScore / s.recommendedCount) >= 90 ? 'A+'
        : ((s.sumScore / s.recommendedCount) >= 82 ? 'A'
        : ((s.sumScore / s.recommendedCount) >= 74 ? 'B+'
        : ((s.sumScore / s.recommendedCount) >= 65 ? 'B' : 'C+'))),
      avgMarginPct: Number((s.sumMargin / s.recommendedCount).toFixed(1)),
      totalProfitUsd: Number(s.sumProfit.toFixed(2)),
      avgDistanceMiles: Math.round(s.totalMiles / s.recommendedCount),
      reasons: [...s.reasonsSet].slice(0, 3)
    })).sort((a, b) => (b.avgScore - a.avgScore) || (b.recommendedCount - a.recommendedCount));
  } else {
    const defaultGeo = { label: 'Laurel, MD, US', city: 'Laurel', countryCode: 'US', zip: '20724', lat: 39.0993, lng: -76.8483 };
    const seenStores = new Map();
    for (const c of (Array.isArray(catalogSources) ? catalogSources.slice(0, 120) : [])) {
      const r = findClosestSuppliersForItem(
        { id: c.sku, name: c.title, price: c.retailPrice, wholesaleCost: c.supplierCost },
        defaultGeo,
        customSuppliers,
        { sortBy: 'recommended', strategy: safeStrategy, retailPrice: c.retailPrice, wholesaleCost: c.supplierCost, directUrl: c.directBuyUrl, historyMap }
      ).bestMatch;
      if (!r) continue;
      if (!seenStores.has(r.supplierName)) {
        seenStores.set(r.supplierName, {
          supplierName: r.supplierName,
          supplierLocation: r.supplierLocation,
          contactEmail: r.contactEmail || '',
          sourceUrl: r.sourceUrl || '',
          recommendedCount: 0,
          sumScore: 0,
          sumMargin: 0,
          sumProfit: 0,
          totalMiles: 0,
          reasonsSet: new Set()
        });
      }
      const sr = seenStores.get(r.supplierName);
      sr.recommendedCount++;
      sr.sumScore += Number(r.recommendationScore || 0);
      sr.sumMargin += Number(r.marginPct || 0);
      sr.sumProfit += Number(r.netProfitUsd || 0);
      sr.totalMiles += Number(r.distanceMiles || 0);
      (r.reasons || []).forEach(x => sr.reasonsSet.add(x));
    }
    rankedStores = [...seenStores.values()].map(s => ({
      supplierName: s.supplierName,
      supplierLocation: s.supplierLocation,
      contactEmail: s.contactEmail,
      sourceUrl: s.sourceUrl,
      recommendedCount: s.recommendedCount,
      avgScore: Math.round(s.sumScore / s.recommendedCount),
      grade: (s.sumScore / s.recommendedCount) >= 90 ? 'A+'
        : ((s.sumScore / s.recommendedCount) >= 82 ? 'A'
        : ((s.sumScore / s.recommendedCount) >= 74 ? 'B+'
        : ((s.sumScore / s.recommendedCount) >= 65 ? 'B' : 'C+'))),
      avgMarginPct: Number((s.sumMargin / s.recommendedCount).toFixed(1)),
      totalProfitUsd: Number(s.sumProfit.toFixed(2)),
      avgDistanceMiles: Math.round(s.totalMiles / s.recommendedCount),
      reasons: [...s.reasonsSet].slice(0, 3)
    })).sort((a, b) => (b.avgScore - a.avgScore) || (b.recommendedCount - a.recommendedCount));
  }

  return {
    strategy: safeStrategy,
    kpis: {
      totalOrderedItems,
      unshippedPaidItems,
      avgRecommendationScore,
      totalOrderedRevenueUsd,
      totalRecommendedCostUsd,
      totalEstProfitUsd,
      overallMarginPct
    },
    itemRecommendations,
    rankedStores: rankedStores.slice(0, 20),
    generatedAt: new Date().toISOString()
  };
}

async function runOrderSourcing(order, { sendEmailFn, catalogItems = [] } = {}) {
  const buyerGeo = await resolveBuyerLocation(order?.shippingAddress || '');
  const customSuppliers = await listCustomSuppliers(200).catch(() => []);
  let feedList = Array.isArray(catalogItems) ? catalogItems : [];
  if (feedList.length === 0) {
    try {
      const { getFeedItems } = require('../product-feed');
      feedList = await Promise.race([
        getFeedItems(),
        new Promise(resolve => setTimeout(() => resolve([]), 2500))
      ]);
    } catch (_) {
      feedList = [];
    }
  }

  const items = Array.isArray(order?.items) && order.items.length > 0
    ? order.items
    : [{ name: 'Bazaar Order Item', qty: 1, id: '' }];

  const orderNumber = String(order?.orderNumber || '').trim();
  let alreadyLogged = false;
  if (orderNumber && isSourcingDbConfigured()) {
    try {
      const sql = await ensureSourcingTables();
      const existing = await sql`SELECT id FROM bzr_sourcing_outreach WHERE order_number = ${orderNumber} LIMIT 1`;
      alreadyLogged = existing.length > 0;
    } catch (_) {}
  }

  const plan = [];
  let autoEmailedCount = 0;

  for (const it of items) {
    const sku = String(it.id || it.sku || '');
    const itemName = String(it.name || 'Bazaar Item');
    const matchedCat = _findCatalogRecord(it, feedList);
    const directUrl = String((matchedCat && matchedCat.source_url) || it.source_url || '').trim();
    const retailPrice = Math.max(0, Number(it.price || (matchedCat && matchedCat.price) || 0) || 0);
    const wholesaleCost = Math.max(0, Number((matchedCat && matchedCat.wholesale_cost) || 0) || 0);

    const ranked = findClosestSuppliersForItem(it, buyerGeo, customSuppliers, {
      sortBy: 'recommended',
      strategy: 'balanced',
      retailPrice,
      wholesaleCost,
      directUrl
    });
    const best = ranked.bestMatch;
    if (!best) continue;

    const liveCheck = await verifyProductOnSupplierSite({
      sku,
      itemName,
      directUrl,
      supplierBaseUrl: best.sourceUrl || ''
    }).catch(() => null);
    const resolvedBuyUrl = (liveCheck && liveCheck.directBuyUrl) || directUrl || best.sourceUrl || '';
    let enrichedBest = { ...best, sourceUrl: resolvedBuyUrl };
    const finalRec = scoreStoreCandidate(enrichedBest, {
      strategy: 'balanced',
      liveCheck,
      hasDirectProductPage: Boolean(directUrl)
    });
    enrichedBest = { ...enrichedBest, ...finalRec };

    let outreachStatus = 'manual_ready';
    let emailId = '';
    const canAutoEmail = Boolean(
      !alreadyLogged &&
      enrichedBest.autoEmailEnabled === true &&
      enrichedBest.contactEmail &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(enrichedBest.contactEmail) &&
      typeof sendEmailFn === 'function'
    );

    if (canAutoEmail) {
      try {
        const sent = await sendEmailFn({
          toEmail: enrichedBest.contactEmail,
          supplierName: enrichedBest.supplierName,
          order,
          item: it,
          distanceMiles: enrichedBest.distanceMiles,
          buyerLocation: buyerGeo.label
        });
        outreachStatus = 'emailed_supplier';
        emailId = sent && sent.id ? String(sent.id) : '';
        autoEmailedCount++;
      } catch (_) {
        outreachStatus = 'failed';
      }
    }

    if (!alreadyLogged && orderNumber) {
      await recordOutreachEntry({
        orderNumber,
        channel: order?.trafficSource || 'Direct',
        sku,
        itemName,
        qty: Math.max(1, Number(it.qty) || 1),
        buyerLocation: buyerGeo.label,
        supplierName: enrichedBest.supplierName,
        supplierEmail: enrichedBest.contactEmail || '',
        supplierLocation: enrichedBest.supplierLocation,
        sourceUrl: resolvedBuyUrl,
        distanceMiles: enrichedBest.distanceMiles,
        estimatedDays: enrichedBest.estimatedDays,
        outreachStatus,
        emailId
      }).catch(() => {});
    }

    plan.push({
      sku,
      itemName,
      qty: Math.max(1, Number(it.qty) || 1),
      bestMatch: enrichedBest,
      alternatives: ranked.alternatives,
      liveCheck,
      outreachStatus
    });
  }

  return {
    buyerGeo,
    plan,
    autoEmailedCount
  };
}

module.exports = {
  BUILTIN_SUPPLIERS,
  STRATEGY_WEIGHTS,
  isSourcingDbConfigured,
  ensureSourcingTables,
  resolveBuyerLocation,
  findClosestSuppliersForItem,
  scoreStoreCandidate,
  verifyProductOnSupplierSite,
  buildCheapestWholesaleLinks,
  calculateUnitProfit,
  buildCatalogSourcingList,
  buildProfitAnalyticsSummary,
  buildOrderItemRecommendations,
  listCustomSuppliers,
  upsertSupplierSource,
  listOutreachLogs,
  recordOutreachEntry,
  runOrderSourcing
};
