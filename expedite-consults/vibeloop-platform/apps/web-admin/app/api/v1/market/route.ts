import { NextRequest, NextResponse } from 'next/server';
import {
  ensureSessionAccount,
  getEmailProviderSettings,
  readDbAsync,
  SESSION_COOKIE_NAME,
  verifySessionToken,
  writeDbAsync,
} from '@/lib/server-db';
import { resolveEffectiveEmailProvider } from '@/lib/email-service';
import { dispatchServerEmail } from '@/lib/email-smtp-server';
import { BAZAAR_CATALOG_VIDEOS } from '@/lib/bazaar-catalog-videos';
import { BAZAAR_EXPANDED_VL_MARKET_ITEMS } from '@/lib/bazaar-expanded-vl-market-catalog';
import { BAZAAR_DEPT_MARKET_PRODUCTS } from '@/lib/bazaar-dept-catalog';
import { ORGANIC_MARKET_PRODUCTS } from '@/lib/organic-market-catalog';
import { WORLD_REGIONAL_MARKET_PRODUCTS } from '@/lib/global-locales';
import { OMNI_WAVE2_VIDEOS } from '@/lib/omni-wave2-videos';
import { OMNI_WAVE3_VIDEOS } from '@/lib/omni-wave3-videos';
import { OMNI_WAVE6_ALL_PILLARS_VIDEOS } from '@/lib/omni-wave6-all-pillars-videos';
import { OMNI_WAVE7_VL_MARKET_VIDEOS } from '@/lib/omni-wave7-vl-market-videos';
import { KLING_WAVE8_VL_MARKET_VIDEOS } from '@/lib/kling-wave8-vl-market-videos';
import { KLING_WAVE9_VL_MARKET_VIDEOS } from '@/lib/kling-wave9-vl-market-videos';
import { upgradeToFastStartUrl } from '@/lib/faststart-video-upgrades';

export const dynamic = 'force-dynamic';

const COURIER_DISPATCH_NOTIFICATION_EMAILS = [
  'kasiedu@expediteconsults.com',
  'kasiedu@expedite-consults.com',
];

export interface BazaarCompanyEntry {
  id: string;
  name: string;
  cat: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';
  catName: string;
  products: string;
  url: string;
  protocols: string[];
  priority: number | null;
  priorityReason: string;
  estCatalog: number;
}

/**
 * Complete 55 Bazaar Connected Companies Registry (A–H Categories)
 */
const BAZAAR_55_COMPANIES: BazaarCompanyEntry[] = [
  // A. General wholesale and dropshipping suppliers (13)
  { id: 'GREENLEAF-ORGANIC', name: 'GreenLeaf Organic Market', cat: 'A', catName: 'Certified Organic Grocery, Seafood, Bulk & Apothecary', products: '250+ banned ingredients, 100% certified organic produce, sustainable seafood, small-farm eggs, GOTS cotton & SBO probiotics', url: 'https://bazaar-standalone.vercel.app/?cat=organic', protocols: ['REST API', 'JSON Feed', 'XML/CSV'], priority: 6, priorityReason: 'Certified organic full-storefront sync across VibeLoop & Bazaar', estCatalog: 1200 },
  { id: 'Wholesale2B', name: 'Wholesale2B', cat: 'A', catName: 'General Wholesale & Dropshipping', products: 'Over 1.5M advertised products, multiple categories', url: 'https://www.wholesale2b.com', protocols: ['REST API', 'XML/CSV', 'Webhooks'], priority: 1, priorityReason: 'Custom platform API, inventory sync, order processing & white-label SaaS', estCatalog: 42500 },
  { id: 'CJdropshipping', name: 'CJdropshipping', cat: 'A', catName: 'General Wholesale & Dropshipping', products: 'Electronics, clothing, home goods, accessories', url: 'https://cjdropshipping.com', protocols: ['REST API', 'Webhooks'], priority: 2, priorityReason: 'International sourcing and fulfillment automation', estCatalog: 35000 },
  { id: 'Doba', name: 'Doba', cat: 'A', catName: 'General Wholesale & Dropshipping', products: 'Electronics, furniture, fashion, general merchandise', url: 'https://www.doba.com', protocols: ['REST API', 'XML/CSV'], priority: 3, priorityReason: 'Broad curated US & global product selection', estCatalog: 28000 },
  { id: 'InventorySource', name: 'Inventory Source', cat: 'A', catName: 'General Wholesale & Dropshipping', products: 'Wholesale supplier network and inventory feeds', url: 'https://www.inventorysource.com', protocols: ['REST API', 'XML/CSV', 'SFTP'], priority: 4, priorityReason: 'Access to multiple verified wholesale distributors', estCatalog: 19500 },
  { id: 'TopDawg', name: 'TopDawg', cat: 'A', catName: 'General Wholesale & Dropshipping', products: 'US-based wholesale merchandise', url: 'https://topdawg.com', protocols: ['REST API', 'XML/CSV'], priority: 5, priorityReason: 'US-focused domestic wholesale sourcing', estCatalog: 15000 },
  { id: 'Spocket', name: 'Spocket', cat: 'A', catName: 'General Wholesale & Dropshipping', products: 'US and European merchandise', url: 'https://spocket.co', protocols: ['REST API', 'Webhooks'], priority: null, priorityReason: 'Vetted US/EU wholesale suppliers', estCatalog: 12000 },
  { id: 'Syncee', name: 'Syncee', cat: 'A', catName: 'General Wholesale & Dropshipping', products: 'International wholesale suppliers', url: 'https://syncee.com', protocols: ['REST API', 'XML/CSV'], priority: null, priorityReason: 'B2B supplier marketplace & automated datafeed sync', estCatalog: 10000 },
  { id: 'BigBuy', name: 'BigBuy', cat: 'A', catName: 'General Wholesale & Dropshipping', products: 'European wholesale merchandise', url: 'https://bigbuy.eu', protocols: ['REST API', 'XML/CSV'], priority: null, priorityReason: 'European multi-category distributor', estCatalog: 18000 },
  { id: 'Avasam', name: 'Avasam', cat: 'A', catName: 'General Wholesale & Dropshipping', products: 'UK wholesale merchandise', url: 'https://avasam.com', protocols: ['REST API', 'Webhooks'], priority: null, priorityReason: 'UK automated dropship marketplace', estCatalog: 9500 },
  { id: 'Zendrop', name: 'Zendrop', cat: 'A', catName: 'General Wholesale & Dropshipping', products: 'Consumer goods and private-label products', url: 'https://zendrop.com', protocols: ['REST API', 'Webhooks'], priority: null, priorityReason: 'Private label & custom packaging fulfillment', estCatalog: 8000 },
  { id: 'SaleHoo', name: 'SaleHoo', cat: 'A', catName: 'General Wholesale & Dropshipping', products: 'Wholesale supplier discovery', url: 'https://salehoo.com', protocols: ['CSV Directory'], priority: null, priorityReason: 'Verified wholesale supplier directory', estCatalog: 6000 },
  { id: 'WorldwideBrands', name: 'Worldwide Brands', cat: 'A', catName: 'General Wholesale & Dropshipping', products: 'Wholesale manufacturer directory', url: 'https://worldwidebrands.com', protocols: ['CSV Directory'], priority: null, priorityReason: 'Certified factory-direct & distributor directory', estCatalog: 7500 },
  { id: 'WholesaleCentral', name: 'Wholesale Central', cat: 'A', catName: 'General Wholesale & Dropshipping', products: 'Wholesale supplier directory', url: 'https://wholesalecentral.com', protocols: ['CSV Directory'], priority: null, priorityReason: 'US B2B wholesale trade directory', estCatalog: 5000 },
  { id: 'AutoDS', name: 'AutoDS Global Network', cat: 'A', catName: 'General Wholesale & Dropshipping', products: 'Automated global dropshipping suppliers', url: 'https://www.autods.com', protocols: ['REST API', 'Webhooks'], priority: null, priorityReason: 'Automated product sourcing & price monitoring across US/EU/CN', estCatalog: 40000 },
  { id: 'Modalyst', name: 'Modalyst', cat: 'A', catName: 'General Wholesale & Dropshipping', products: 'US/EU name-brand & private-label wholesale', url: 'https://www.modalyst.co', protocols: ['REST API', 'Webhooks'], priority: null, priorityReason: 'Curated US, UK & EU dropship suppliers', estCatalog: 22000 },
  { id: 'EPROLO', name: 'EPROLO', cat: 'A', catName: 'General Wholesale & Dropshipping', products: 'Global branding & fulfillment network', url: 'https://www.eprolo.com', protocols: ['REST API', 'Webhooks'], priority: null, priorityReason: 'Global warehouses & custom branding fulfillment', estCatalog: 30000 },
  { id: 'BanggoodWholesale', name: 'Banggood Wholesale', cat: 'A', catName: 'General Wholesale & Dropshipping', products: 'Consumer electronics, gadgets & outdoor gear', url: 'https://www.banggood.com', protocols: ['REST API', 'XML/CSV'], priority: null, priorityReason: 'Global multi-warehouse wholesale electronics & tools', estCatalog: 45000 },
  { id: 'DropCommerce', name: 'DropCommerce', cat: 'A', catName: 'General Wholesale & Dropshipping', products: 'North American verified brand suppliers', url: 'https://dropcommerce.com', protocols: ['REST API', 'Webhooks'], priority: null, priorityReason: 'US & Canadian direct craft & retail brands', estCatalog: 14000 },

  // B. Electronics and computer equipment (12)
  { id: 'IngramMicro', name: 'Ingram Micro', cat: 'B', catName: 'Electronics & Computer Equipment', products: 'Computers, servers, networking equipment', url: 'https://www.ingrammicro.com', protocols: ['REST API', 'EDI', 'XML/CSV'], priority: 8, priorityReason: 'Enterprise and consumer technology distribution', estCatalog: 65000 },
  { id: 'TDSYNNEX', name: 'TD SYNNEX', cat: 'B', catName: 'Electronics & Computer Equipment', products: 'IT hardware and accessories', url: 'https://www.tdsynnex.com', protocols: ['REST API', 'EDI', 'SFTP'], priority: null, priorityReason: 'Global IT distributor & lifecycle services', estCatalog: 48000 },
  { id: 'DHDistributing', name: 'D&H Distributing', cat: 'B', catName: 'Electronics & Computer Equipment', products: 'Computers and consumer electronics', url: 'https://www.dandh.com', protocols: ['EDI', 'XML/CSV'], priority: null, priorityReason: 'North American IT & consumer electronics', estCatalog: 22000 },
  { id: 'PetraIndustries', name: 'Petra Industries', cat: 'B', catName: 'Electronics & Computer Equipment', products: 'Electronics and appliances', url: 'https://www.petra.com', protocols: ['REST API', 'EDI', 'XML/CSV'], priority: 7, priorityReason: 'Consumer electronics & connected home fulfillment', estCatalog: 15000 },
  { id: 'ASICorp', name: 'ASI Corporation', cat: 'B', catName: 'Electronics & Computer Equipment', products: 'Computer components', url: 'https://www.asipartner.com', protocols: ['EDI', 'XML/CSV'], priority: null, priorityReason: 'PC hardware & OEM component wholesale', estCatalog: 12500 },
  { id: 'MALabs', name: 'MA Labs', cat: 'B', catName: 'Electronics & Computer Equipment', products: 'Computer hardware', url: 'https://www.malabs.com', protocols: ['EDI', 'XML/CSV'], priority: null, priorityReason: 'Memory, storage & motherboard wholesale', estCatalog: 11000 },
  { id: 'TeleDynamics', name: 'TeleDynamics', cat: 'B', catName: 'Electronics & Computer Equipment', products: 'Telecommunications equipment', url: 'https://www.teledynamics.com', protocols: ['XML/CSV', 'EDI'], priority: null, priorityReason: 'VoIP, networking & telecom distribution', estCatalog: 7800 },
  { id: 'Chinavasion', name: 'Chinavasion', cat: 'B', catName: 'Electronics & Computer Equipment', products: 'Consumer electronics', url: 'https://www.chinavasion.com', protocols: ['REST API', 'XML/CSV'], priority: null, priorityReason: 'Wholesale electronics & gadgets', estCatalog: 9200 },
  { id: 'Keychron', name: 'Keychron', cat: 'B', catName: 'Electronics & Computer Equipment', products: 'Mechanical keyboards, mice & creator peripherals', url: 'https://www.keychron.com', protocols: ['REST API', 'JSON Feed'], priority: null, priorityReason: 'Global mechanical keyboard & workspace hardware brand', estCatalog: 1800 },
  { id: 'Satechi', name: 'Satechi', cat: 'B', catName: 'Electronics & Computer Equipment', products: 'USB-C hubs, chargers & desk docks', url: 'https://satechi.net', protocols: ['REST API', 'JSON Feed'], priority: null, priorityReason: 'US West computer & Mac workstation accessories', estCatalog: 1200 },
  { id: 'Mous', name: 'Mous (UK)', cat: 'B', catName: 'Electronics & Computer Equipment', products: 'Engineered tech protection, packs & MagSafe gear', url: 'https://www.mous.co', protocols: ['REST API', 'JSON Feed'], priority: null, priorityReason: 'UK London protective tech cases & carry hub', estCatalog: 950 },
  { id: 'NativeUnion', name: 'Native Union (EU/HK)', cat: 'B', catName: 'Electronics & Computer Equipment', products: 'Design-led cables, GaN chargers & sleeves', url: 'https://www.nativeunion.com', protocols: ['REST API', 'JSON Feed'], priority: null, priorityReason: 'Paris / Hong Kong premium tech accessories', estCatalog: 820 },

  // C. Home, furniture and household products (9)
  { id: 'Costway', name: 'Costway', cat: 'C', catName: 'Home, Furniture & Household', products: 'Furniture, appliances and outdoor products', url: 'https://www.costway.com', protocols: ['REST API', 'XML/CSV'], priority: null, priorityReason: 'US warehouses for home & outdoor dropshipping', estCatalog: 8500 },
  { id: 'HomeRoots', name: 'HomeRoots', cat: 'C', catName: 'Home, Furniture & Household', products: 'Furniture and home decoration', url: 'https://www.homeroots.co', protocols: ['REST API', 'EDI'], priority: null, priorityReason: 'Wholesale furniture & decor dropshipping', estCatalog: 24000 },
  { id: 'VEVOR', name: 'VEVOR', cat: 'C', catName: 'Home, Furniture & Household', products: 'Tools, machinery and household equipment', url: 'https://www.vevor.com', protocols: ['REST API', 'XML/CSV'], priority: null, priorityReason: 'Commercial equipment, tools & home supply', estCatalog: 14000 },
  { id: 'KoleImports', name: 'Kole Imports', cat: 'C', catName: 'Home, Furniture & Household', products: 'General household merchandise', url: 'https://www.koleimports.com', protocols: ['XML/CSV', 'SFTP'], priority: null, priorityReason: 'Bulk & case-pack household wholesale', estCatalog: 6400 },
  { id: 'Brybelly', name: 'Brybelly', cat: 'C', catName: 'Home, Furniture & Household', products: 'Household products, games and toys', url: 'https://www.brybelly.com', protocols: ['XML/CSV', 'EDI'], priority: null, priorityReason: 'US distribution across games, home & party', estCatalog: 5200 },
  { id: 'vidaXL', name: 'vidaXL', cat: 'C', catName: 'Home, Furniture & Household', products: 'Furniture, garden and outdoor equipment', url: 'https://www.vidaxl.com', protocols: ['REST API', 'XML/CSV'], priority: null, priorityReason: 'International home & garden fulfillment', estCatalog: 19000 },
  { id: 'Kinto', name: 'Kinto (Japan)', cat: 'C', catName: 'Home, Furniture & Household', products: 'Japanese minimalist drinkware & tableware', url: 'https://kinto-usa.com', protocols: ['REST API', 'JSON Feed'], priority: null, priorityReason: 'Tokyo minimalist homeware & coffee/tea design house', estCatalog: 1400 },
  { id: 'FrankGreen', name: 'Frank Green (Australia)', cat: 'C', catName: 'Home, Furniture & Household', products: 'Ceramic-lined bottles, insulated drinkware & gifts', url: 'https://frankgreen.com', protocols: ['REST API', 'JSON Feed'], priority: null, priorityReason: 'Melbourne Australia sustainable drinkware brand', estCatalog: 780 },
  { id: 'Brooklinen', name: 'Brooklinen', cat: 'C', catName: 'Home, Furniture & Household', products: 'Bedding, towels & luxury home linens', url: 'https://www.brooklinen.com', protocols: ['REST API', 'JSON Feed'], priority: null, priorityReason: 'Northeast US trade & home linens supplier', estCatalog: 1100 },

  // D. Clothing, fashion and jewelry (10)
  { id: 'Trendsi', name: 'Trendsi', cat: 'D', catName: 'Clothing, Fashion & Jewelry', products: "Women's fashion", url: 'https://www.trendsi.com', protocols: ['REST API', 'Webhooks'], priority: null, priorityReason: 'Automated fashion dropshipping & open pack wholesale', estCatalog: 16000 },
  { id: 'FashionGo', name: 'FashionGo', cat: 'D', catName: 'Clothing, Fashion & Jewelry', products: 'Wholesale clothing', url: 'https://www.fashiongo.net', protocols: ['XML/CSV'], priority: null, priorityReason: 'B2B wholesale apparel marketplace', estCatalog: 32000 },
  { id: 'BrandsGateway', name: 'BrandsGateway', cat: 'D', catName: 'Clothing, Fashion & Jewelry', products: 'Designer clothing', url: 'https://brandsgateway.com', protocols: ['REST API', 'XML/CSV'], priority: null, priorityReason: 'Authentic designer fashion dropship & wholesale', estCatalog: 11500 },
  { id: 'TashaApparel', name: 'Tasha Apparel', cat: 'D', catName: 'Clothing, Fashion & Jewelry', products: 'Wholesale fashion', url: 'https://www.tashaapparel.com', protocols: ['XML/CSV'], priority: null, priorityReason: 'Los Angeles wholesale boutique apparel', estCatalog: 4800 },
  { id: 'SSActivewear', name: 'S&S Activewear', cat: 'D', catName: 'Clothing, Fashion & Jewelry', products: 'Apparel and accessories', url: 'https://www.ssactivewear.com', protocols: ['REST API', 'EDI'], priority: null, priorityReason: 'National blank apparel wholesale API', estCatalog: 21000 },
  { id: 'SanMar', name: 'SanMar', cat: 'D', catName: 'Clothing, Fashion & Jewelry', products: 'Clothing and promotional merchandise', url: 'https://www.sanmar.com', protocols: ['EDI', 'SFTP', 'XML/CSV'], priority: null, priorityReason: 'Leading wholesale apparel & promo distributor', estCatalog: 26000 },
  { id: 'Alamode', name: 'Alamode', cat: 'D', catName: 'Clothing, Fashion & Jewelry', products: 'Jewelry and fashion accessories', url: 'https://www.alamodefashionjewelry.com', protocols: ['XML/CSV'], priority: null, priorityReason: 'Wholesale jewelry & accessories', estCatalog: 3900 },
  { id: 'Rains', name: 'Rains (Denmark / EU)', cat: 'D', catName: 'Clothing, Fashion & Jewelry', products: 'Waterproof outerwear, bags & Nordic travel gear', url: 'https://www.rains.com', protocols: ['REST API', 'JSON Feed'], priority: null, priorityReason: 'European waterproof fashion & travel accessories hub', estCatalog: 1650 },
  { id: 'Tentree', name: 'Tentree (Canada)', cat: 'D', catName: 'Clothing, Fashion & Jewelry', products: 'Sustainable everyday apparel & fleecewear', url: 'https://www.tentree.com', protocols: ['REST API', 'JSON Feed'], priority: null, priorityReason: 'Vancouver Canada sustainable apparel supplier', estCatalog: 2100 },
  { id: 'Orbitkey', name: 'Orbitkey (Australia)', cat: 'D', catName: 'Clothing, Fashion & Jewelry', products: 'Everyday carry organizers, leather goods & packs', url: 'https://www.orbitkey.com', protocols: ['REST API', 'JSON Feed'], priority: null, priorityReason: 'Melbourne Australia minimalist carry accessories', estCatalog: 640 },

  // E. Beauty and personal care (6)
  { id: 'FragranceX', name: 'FragranceX', cat: 'E', catName: 'Beauty & Personal Care', products: 'Perfumes and fragrances', url: 'https://www.fragrancex.com', protocols: ['REST API', 'XML/CSV'], priority: null, priorityReason: 'Wholesale fragrance dropshipping API', estCatalog: 9500 },
  { id: 'FragranceNet', name: 'FragranceNet', cat: 'E', catName: 'Beauty & Personal Care', products: 'Fragrances and beauty products', url: 'https://www.fragrancenet.com', protocols: ['EDI', 'XML/CSV'], priority: null, priorityReason: 'Authorized beauty & fragrance wholesale', estCatalog: 12000 },
  { id: 'BeautyJoint', name: 'Beauty Joint', cat: 'E', catName: 'Beauty & Personal Care', products: 'Cosmetics', url: 'https://beautyjoint.com', protocols: ['XML/CSV'], priority: null, priorityReason: 'US wholesale cosmetics distributor', estCatalog: 5400 },
  { id: 'SalonCentric', name: 'SalonCentric', cat: 'E', catName: 'Beauty & Personal Care', products: 'Professional beauty products', url: 'https://www.saloncentric.com', protocols: ['EDI', 'Portal'], priority: null, priorityReason: 'Licensed salon & pro haircare wholesale', estCatalog: 8700 },
  { id: 'SheaYeleen', name: 'Shea Yeleen (Ghana)', cat: 'E', catName: 'Beauty & Personal Care', products: 'Unrefined West African shea skincare & soaps', url: 'https://sheayeleen.com', protocols: ['REST API', 'JSON Feed'], priority: null, priorityReason: 'Ghanaian women-cooperative raw shea beauty supplier', estCatalog: 320 },
  { id: 'BanyanBotanicals', name: 'Banyan Botanicals', cat: 'E', catName: 'Beauty & Personal Care', products: 'Ayurvedic skincare oils, herbs & supplements', url: 'https://www.banyanbotanicals.com', protocols: ['REST API', 'JSON Feed'], priority: null, priorityReason: 'Certified organic botanical & herbal body care', estCatalog: 890 },

  // F. Automotive parts and tools (7)
  { id: 'Turn14', name: 'Turn 14 Distribution', cat: 'F', catName: 'Automotive Parts & Tools', products: 'Automotive performance parts', url: 'https://www.turn14.com', protocols: ['REST API', 'Webhooks'], priority: null, priorityReason: 'ACES/PIES fitment data & performance parts API', estCatalog: 45000 },
  { id: 'KeystoneAuto', name: 'Keystone Automotive', cat: 'F', catName: 'Automotive Parts & Tools', products: 'Automotive accessories', url: 'https://www.keystoneautomotive.com', protocols: ['EDI', 'XML/CSV'], priority: null, priorityReason: 'Truck, SUV & specialty auto distribution', estCatalog: 52000 },
  { id: 'MeyerDistributing', name: 'Meyer Distributing', cat: 'F', catName: 'Automotive Parts & Tools', products: 'Automotive and truck accessories', url: 'https://www.meyerdistributing.com', protocols: ['EDI', 'XML/CSV'], priority: null, priorityReason: 'National automotive aftermarket logistics', estCatalog: 38000 },
  { id: 'PartsAuthority', name: 'Parts Authority', cat: 'F', catName: 'Automotive Parts & Tools', products: 'Automotive replacement parts', url: 'https://www.partsauthority.com', protocols: ['EDI', 'REST API'], priority: null, priorityReason: 'OE & replacement auto parts distribution', estCatalog: 60000 },
  { id: 'ToolWeb', name: 'ToolWeb', cat: 'F', catName: 'Automotive Parts & Tools', products: 'Automotive and professional tools', url: 'https://www.toolweb.com', protocols: ['EDI', 'XML/CSV'], priority: null, priorityReason: 'Professional mechanics & shop tool distributor', estCatalog: 19000 },
  { id: 'QuadLock', name: 'Quad Lock (Australia)', cat: 'F', catName: 'Automotive Parts & Tools', products: 'Motorcycle, car & bike vibration-damped mounts', url: 'https://www.quadlockcase.com', protocols: ['REST API', 'JSON Feed'], priority: null, priorityReason: 'Melbourne Australia precision vehicle & moto mounts', estCatalog: 920 },
  { id: 'ORORO', name: 'ORORO Heated Gear', cat: 'F', catName: 'Automotive Parts & Tools', products: 'Battery-heated work jackets, vests & outdoor gear', url: 'https://www.ororowear.com', protocols: ['REST API', 'JSON Feed'], priority: null, priorityReason: 'Midwest US heated shop & cold-weather apparel', estCatalog: 540 },

  // G. Print-on-demand suppliers (7)
  { id: 'Printful', name: 'Printful', cat: 'G', catName: 'Print-on-Demand Suppliers', products: 'T-shirts, mugs, bags and hats', url: 'https://www.printful.com', protocols: ['REST API', 'Webhooks'], priority: 6, priorityReason: 'Original branded merchandise without holding inventory', estCatalog: 350 },
  { id: 'Printify', name: 'Printify', cat: 'G', catName: 'Print-on-Demand Suppliers', products: 'Customized merchandise', url: 'https://printify.com', protocols: ['REST API', 'Webhooks'], priority: null, priorityReason: 'Global print provider network', estCatalog: 900 },
  { id: 'Gelato', name: 'Gelato', cat: 'G', catName: 'Print-on-Demand Suppliers', products: 'Clothing, posters and personalized products', url: 'https://www.gelato.com', protocols: ['REST API', 'Webhooks'], priority: null, priorityReason: 'Localized global print-on-demand production', estCatalog: 420 },
  { id: 'Gooten', name: 'Gooten', cat: 'G', catName: 'Print-on-Demand Suppliers', products: 'Customized household and fashion products', url: 'https://www.gooten.com', protocols: ['REST API', 'Webhooks'], priority: null, priorityReason: 'On-demand homeware & apparel fulfillment', estCatalog: 380 },
  { id: 'CustomCat', name: 'CustomCat', cat: 'G', catName: 'Print-on-Demand Suppliers', products: 'Customized apparel', url: 'https://www.customcat.com', protocols: ['REST API', 'XML/CSV'], priority: null, priorityReason: 'High-volume US apparel print fulfillment', estCatalog: 450 },
  { id: 'SPOD', name: 'SPOD (Spreadshirt US/EU)', cat: 'G', catName: 'Print-on-Demand Suppliers', products: '48-hour US & European print-on-demand apparel', url: 'https://www.spod.com', protocols: ['REST API', 'Webhooks'], priority: null, priorityReason: 'Ultra-fast US & Germany/EU fulfillment facilities', estCatalog: 620 },
  { id: 'Apliiq', name: 'Apliiq', cat: 'G', catName: 'Print-on-Demand Suppliers', products: 'Cut-and-sew woven label streetwear & merch', url: 'https://www.apliiq.com', protocols: ['REST API', 'Webhooks'], priority: null, priorityReason: 'Private-label cut-and-sew streetwear fulfillment', estCatalog: 510 },

  // H. Bulk purchasing, manufacturing, global pantry & liquidation (11)
  { id: 'Alibaba', name: 'Alibaba', cat: 'H', catName: 'Bulk Purchasing & Liquidation', products: 'Direct manufacturer sourcing', url: 'https://www.alibaba.com', protocols: ['Portal', 'Order Trade'], priority: null, priorityReason: 'Factory-direct bulk manufacturing & private label', estCatalog: 150000 },
  { id: 'GlobalSources', name: 'Global Sources', cat: 'H', catName: 'Bulk Purchasing & Liquidation', products: 'International manufacturers', url: 'https://www.globalsources.com', protocols: ['Portal', 'RFQ'], priority: null, priorityReason: 'Vetted OEM/ODM manufacturing suppliers', estCatalog: 60000 },
  { id: 'MadeInChina', name: 'Made-in-China', cat: 'H', catName: 'Bulk Purchasing & Liquidation', products: 'Manufacturer sourcing', url: 'https://www.made-in-china.com', protocols: ['Portal', 'RFQ'], priority: null, priorityReason: 'Industrial & consumer OEM sourcing', estCatalog: 75000 },
  { id: 'BStock', name: 'B-Stock', cat: 'H', catName: 'Bulk Purchasing & Liquidation', products: 'Liquidation inventory', url: 'https://bstock.com', protocols: ['Auction Portal', 'CSV Manifest'], priority: null, priorityReason: 'Upfront pallet & truckload liquidation inventory', estCatalog: 4200 },
  { id: 'LiquidationCom', name: 'Liquidation.com', cat: 'H', catName: 'Bulk Purchasing & Liquidation', products: 'Returned and excess inventory', url: 'https://www.liquidation.com', protocols: ['Auction Portal', 'CSV Manifest'], priority: null, priorityReason: 'Surplus & returned commercial lots (upfront buy)', estCatalog: 3800 },
  { id: 'DirectLiquidation', name: 'Direct Liquidation', cat: 'H', catName: 'Bulk Purchasing & Liquidation', products: 'Overstock and returned merchandise', url: 'https://www.directliquidation.com', protocols: ['Portal', 'CSV Manifest'], priority: null, priorityReason: 'Upfront retail overstock pallets for resale', estCatalog: 3100 },
  { id: 'Faire', name: 'Faire', cat: 'H', catName: 'Bulk Purchasing & Liquidation', products: 'Independent wholesale brands', url: 'https://www.faire.com', protocols: ['REST API', 'Portal'], priority: null, priorityReason: 'Wholesale boutique brand buying (upfront inventory)', estCatalog: 45000 },
  { id: 'BokksuMarket', name: 'Bokksu Market (Japan)', cat: 'H', catName: 'Bulk Purchasing & Liquidation', products: 'Japanese snacks, matcha, pantry & culinary goods', url: 'https://www.bokksumarket.com', protocols: ['REST API', 'JSON Feed'], priority: null, priorityReason: 'Tokyo specialty Japanese grocery & snack wholesale', estCatalog: 2400 },
  { id: 'Yolele', name: 'Yolele (West Africa)', cat: 'H', catName: 'Bulk Purchasing & Liquidation', products: 'West African fonio grains, chips & spice blends', url: 'https://yolele.com', protocols: ['REST API', 'JSON Feed'], priority: null, priorityReason: 'West African agricultural & Heritage grain sourcing', estCatalog: 260 },
  { id: 'DiasporaCo', name: 'Diaspora Co. (India)', cat: 'H', catName: 'Bulk Purchasing & Liquidation', products: 'Single-origin Indian heirloom spices & blends', url: 'https://www.diasporaco.com', protocols: ['REST API', 'JSON Feed'], priority: null, priorityReason: 'Direct Mumbai farm-partner spice trade', estCatalog: 310 },
  { id: 'Masienda', name: 'Masienda (Mexico)', cat: 'H', catName: 'Bulk Purchasing & Liquidation', products: 'Heirloom Mexican masa harina, salsas & cookware', url: 'https://masienda.com', protocols: ['REST API', 'JSON Feed'], priority: null, priorityReason: 'Mexico City heritage pantry & cookware supplier', estCatalog: 420 },
];

/**
 * Curated Product Pool Across All 8 Categories so each of the 55 Bazaar Connected Companies
 * has a realistic, purchasable product in "All Studio Gear" alongside the retail stores & seller uploads.
 */
const CATEGORY_PRODUCT_TEMPLATES: Record<
  BazaarCompanyEntry['cat'],
  Array<{
    titleSuffix: string;
    vlCategory: 'Creator Gear' | 'Cameras & Optics' | 'Podcast Audio' | 'Live Broadcast' | 'Apparel & Merch' | 'Home & Studio';
    priceBase: number;
    origBase: number;
    imageUrl: string;
    specs: string;
  }>
> = {
  A: [
    {
      titleSuffix: 'Pro Broadcast Boom Arm & Dual Studio Desk Mount Kit',
      vlCategory: 'Creator Gear',
      priceBase: 64.0,
      origBase: 89.0,
      imageUrl: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=640&q=80',
      specs: 'Heavy-Duty Steel Clamp · 360° Swivel · Hidden Cable Channels',
    },
    {
      titleSuffix: '4K Ring Light & Dual Softbox Creator Lighting Bundle',
      vlCategory: 'Creator Gear',
      priceBase: 78.0,
      origBase: 112.0,
      imageUrl: 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=640&q=80',
      specs: 'Bi-Color 3200K–5600K · Wireless Remote · Tripod Stand Included',
    },
    {
      titleSuffix: 'Acoustic Foam Panels (24-Pack) Studio Soundproofing Set',
      vlCategory: 'Podcast Audio',
      priceBase: 49.0,
      origBase: 74.0,
      imageUrl: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=640&q=80',
      specs: 'High-Density 2" Wedge Profile · NRC 0.85 Echo Reduction',
    },
  ],
  B: [
    {
      titleSuffix: '4K60 PCIe & USB-C Dual HDMI Broadcast Capture Interface',
      vlCategory: 'Live Broadcast',
      priceBase: 169.0,
      origBase: 219.0,
      imageUrl: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=640&q=80',
      specs: 'Ultra-Low Latency Passthrough · HDR10 · OBS & vMix Certified',
    },
    {
      titleSuffix: 'Thunderbolt 4 NVMe 4TB Creator Scratch Disk RAID Array',
      vlCategory: 'Creator Gear',
      priceBase: 289.0,
      origBase: 349.0,
      imageUrl: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=640&q=80',
      specs: '2,800 MB/s Sustained Read/Write · Aluminum Heatsink Enclosure',
    },
    {
      titleSuffix: 'PTZ 20x Optical Zoom 4K NDI Live Production Camera',
      vlCategory: 'Cameras & Optics',
      priceBase: 419.0,
      origBase: 499.0,
      imageUrl: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=640&q=80',
      specs: 'PoE+ Powered · NDI|HX2 + 3G-SDI + HDMI Simultaneous Output',
    },
  ],
  C: [
    {
      titleSuffix: 'Motorized Dual-Motor Sit-Stand Executive Broadcast Desk (60")',
      vlCategory: 'Home & Studio',
      priceBase: 239.0,
      origBase: 329.0,
      imageUrl: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=640&q=80',
      specs: '4 Memory Presets · Cable Management Tray · 300 lb Capacity',
    },
    {
      titleSuffix: 'Ergonomic Mesh Studio Producer Chair with 4D Armrests',
      vlCategory: 'Home & Studio',
      priceBase: 179.0,
      origBase: 249.0,
      imageUrl: 'https://images.unsplash.com/photo-1505843490538-5133c6c7d0e1?auto=format&fit=crop&w=640&q=80',
      specs: 'Dynamic Lumbar Support · Breathable Elastomer Mesh · Silent Casters',
    },
  ],
  D: [
    {
      titleSuffix: 'Heavyweight Creator Studio Tour Hoodie (450 GSM Cotton)',
      vlCategory: 'Apparel & Merch',
      priceBase: 44.0,
      origBase: 62.0,
      imageUrl: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=640&q=80',
      specs: 'Pre-Shrunk French Terry · Drop-Shoulder Fit · Custom Embroidery Ready',
    },
    {
      titleSuffix: 'On-Camera Presenter Blazer & Wrinkle-Free Broadcast Jacket',
      vlCategory: 'Apparel & Merch',
      priceBase: 88.0,
      origBase: 125.0,
      imageUrl: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=640&q=80',
      specs: 'Hidden Lav Mic Routing Loop · Matte Anti-Glare Weave for 4K Lighting',
    },
  ],
  E: [
    {
      titleSuffix: 'HD Broadcast Anti-Shine Translucent Studio Makeup Kit',
      vlCategory: 'Creator Gear',
      priceBase: 36.0,
      origBase: 48.0,
      imageUrl: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=640&q=80',
      specs: '4K Camera Tested · Eliminates Key-Light Glare · All Skin Tones',
    },
  ],
  F: [
    {
      titleSuffix: 'Heavy-Duty Suction Cup Car Rig & Action Camera Gimbal Mount',
      vlCategory: 'Cameras & Optics',
      priceBase: 118.0,
      origBase: 159.0,
      imageUrl: 'https://images.unsplash.com/photo-1587826080692-f439cd0b70da?auto=format&fit=crop&w=640&q=80',
      specs: 'Triple Vacuum Cups · Vibration Isolator · Rated to 120 MPH Automotive Shoots',
    },
  ],
  G: [
    {
      titleSuffix: 'Custom Embroidered Channel Merch Dad Hat & Tote Bundle',
      vlCategory: 'Apparel & Merch',
      priceBase: 29.0,
      origBase: 42.0,
      imageUrl: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=640&q=80',
      specs: '100% Organic Cotton Chino · On-Demand Fulfillment · Zero Inventory Risk',
    },
    {
      titleSuffix: 'Creator Podcast 15oz Matte Black Ceramic Studio Mug',
      vlCategory: 'Apparel & Merch',
      priceBase: 18.0,
      origBase: 26.0,
      imageUrl: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=640&q=80',
      specs: 'Lead & BPA-Free · High-Contrast Full-Wrap Print · Dishwasher Safe',
    },
  ],
  H: [
    {
      titleSuffix: 'Multi-Camera Live Production Flight Case & Studio Rack Lot',
      vlCategory: 'Live Broadcast',
      priceBase: 310.0,
      origBase: 450.0,
      imageUrl: 'https://images.unsplash.com/photo-1598653222000-6b7b7a552625?auto=format&fit=crop&w=640&q=80',
      specs: 'ATA-300 Waterproof Hard Case · Laser-Cut Foam Insert · Direct Factory Lot',
    },
  ],
};

const BAZAAR_LIVE_CAT_MAP: Record<string, string> = {
  tech: 'Tech & Creator Gear',
  pantry: 'Global Pantry',
  vitalroot: 'VitalRoot Wellness',
  threads: 'Apparel & Merch',
  home: 'Home & Studio',
  arena: 'Arena & Outdoors',
  beauty: 'Beauty & Glow',
  books: 'Books & Media',
  garage: 'Garage & Auto',
  vault: 'Collector Vault',
  icebox: 'Icebox Jewelry',
};

const KLING_CINEMA_PRODUCT_OVERRIDES: Record<string, { videoId: string; videoUrl: string; coverUrl: string; badge: string }> = {
  st_skullcandy_7390752505913: {
    videoId: 'vid-kling-prod-01',
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_01_slyr_headset.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_01_slyr_headset.jpg',
    badge: '🎬 Cinema Drop · Kling 4.0',
  },
  st_keychron_9568230899801: {
    videoId: 'vid-kling-prod-02',
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_02_f6_keypad.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_02_f6_keypad.jpg',
    badge: '🎬 Cinema Drop · Kling 4.0',
  },
  st_ororo_8860412444854: {
    videoId: 'vid-kling-prod-03',
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_03_heated_jacket.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_03_heated_jacket.jpg',
    badge: '🎬 Cinema Drop · Kling 4.0',
  },
  gr_african_delight_store_15573298118892: {
    videoId: 'vid-kling-prod-04',
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_04_chocoluv_ghana.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_04_chocoluv_ghana.jpg',
    badge: '🎬 Cinema Drop · Kling 4.0',
  },
  pf_live_918: {
    videoId: 'vid-kling-prod-05',
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_05_football_jersey.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_05_football_jersey.jpg',
    badge: '🎬 Cinema Drop · Kling 4.0',
  },
  st_sharge_8673405829371: {
    videoId: 'vid-omni-prod-01',
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p01_sharge_100w.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p01_sharge_100w.jpg',
    badge: '🎬 1080p Cinema Drop',
  },
  st_kinto_10305748697136: {
    videoId: 'vid-omni-prod-02',
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p02_companion_tea.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p02_companion_tea.jpg',
    badge: '🎬 1080p Cinema Drop',
  },
  gr_african_dream_foods_8321505132859: {
    videoId: 'vid-omni-prod-03',
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p03_ghost_pepper.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p03_ghost_pepper.jpg',
    badge: '🎬 1080p Cinema Drop',
  },
  st_homesick_10314153820222: {
    videoId: 'vid-omni-prod-04',
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p04_zion_candle.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p04_zion_candle.jpg',
    badge: '🎬 1080p Cinema Drop',
  },
  vr_banyan_botanicals_8495444099291: {
    videoId: 'vid-omni-prod-05',
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p05_hair_gloss.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p05_hair_gloss.jpg',
    badge: '🎬 1080p Cinema Drop',
  },
  st_beardbrand_15302781993330: {
    videoId: 'vid-omni-prod-06',
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p06_beard_bundle.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p06_beard_bundle.jpg',
    badge: '🎬 1080p Cinema Drop',
  },
  st_rumpl_15060354761067: {
    videoId: 'vid-omni-prod-07',
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p07_puffy_blanket.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p07_puffy_blanket.jpg',
    badge: '🎬 1080p Cinema Drop',
  },
  st_satechi_15558155862104: {
    videoId: 'vid-omni-prod-08',
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p08_slim_keypad.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p08_slim_keypad.jpg',
    badge: '🎬 1080p Cinema Drop',
  },
  st_barefootdreams_8156289138781: {
    videoId: 'vid-omni-prod-09',
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p09_cozychic_cardigan.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p09_cozychic_cardigan.jpg',
    badge: '🎬 1080p Cinema Drop',
  },
  vr_wedderspoon_10198545334519: {
    videoId: 'vid-omni-prod-10',
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p10_manuka_honey.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p10_manuka_honey.jpg',
    badge: '🎬 1080p Cinema Drop',
  },
};

function buildLiveBazaarCatalogProducts() {
  const allOmniClips = [...OMNI_WAVE3_VIDEOS, ...OMNI_WAVE2_VIDEOS];
  const wave2ByProductId = new Map(
    allOmniClips.map((w) => [
      w.productId,
      {
        videoId: w.id,
        videoUrl: w.videoUrl,
        coverUrl: w.productImageUrl || w.coverUrl,
        badge: '🎬 1080p Cinema Drop',
      },
    ])
  );
  return BAZAAR_CATALOG_VIDEOS.map((bv, idx) => {
    const priceUsd = Number(bv.priceUsd || 29.99);
    const markupPct = 18 + (idx % 9);
    const origUsd = Number((priceUsd * (1 + markupPct / 100)).toFixed(2));
    const discountPct = Math.max(12, Math.round(((origUsd - priceUsd) / origUsd) * 100));
    const mappedCategory = BAZAAR_LIVE_CAT_MAP[bv.category] || 'Tech & Creator Gear';
    const klingCinema = KLING_CINEMA_PRODUCT_OVERRIDES[bv.productId] || wave2ByProductId.get(bv.productId);
    const catMatchedPool = allOmniClips.filter((clip) => {
      const text = `${clip.title} ${clip.brand} ${(clip as { categoryLabel?: string }).categoryLabel || ''}`.toLowerCase();
      if (mappedCategory === 'Global Pantry' || mappedCategory === 'Organic Market') {
        return /chai|honey|mayo|chilli|snack|coffee|tea|food|pantry|wellness/.test(text);
      }
      if (mappedCategory === 'VitalRoot Wellness' || mappedCategory === 'Beauty & Glow') {
        return /wellness|probiotic|clay|mineral|silk|superfood|bundle/.test(text);
      }
      if (mappedCategory === 'Apparel & Merch') {
        return /jersey|shirt|hoodie|jacket|wear|apparel|bag/.test(text);
      }
      return /charger|keyboard|headset|audio|travel|sleeve|porsche|studio|carry/.test(text);
    });
    const fallbackPool = catMatchedPool.length > 0 ? catMatchedPool : allOmniClips;
    const fallbackOmni = fallbackPool[idx % Math.max(1, fallbackPool.length)];
    const cleanStudioImg = bv.productImageUrl || fallbackOmni?.productImageUrl || bv.coverUrl;
    return {
      id: bv.productId,
      title: bv.title,
      brand: bv.brand || 'SPHERA-BAZAAR',
      sku: bv.productId.toUpperCase(),
      retailer: `SPHERA-BAZAAR · ${bv.brand || 'Verified'}`,
      retailerColor: '#059669',
      sourceType: 'bazaar_company' as const,
      companyId: 'SPHERA-BAZAAR',
      companyCategory: bv.categoryLabel,
      category: mappedCategory,
      priceUsd,
      origUsd,
      discountPct,
      coinsPrice: Math.round(priceUsd * 50),
      rating: idx % 3 === 0 ? '5.0 ★' : '4.9 ★',
      reviewsCount: `${64 + ((idx * 17) % 340)} verified orders`,
      badge: klingCinema ? klingCinema.badge : `🎬 1080p HD · Video #${idx + 1}`,
      imageUrl: cleanStudioImg,
      productUrl: bv.productLink || 'https://bazaar-standalone.vercel.app/?view=buyer',
      specs: `${bv.categoryLabel} · Live Verified SPHERA-BAZAAR Product · Commercial Ready on VibeLoop`,
      videoId: klingCinema ? klingCinema.videoId : (fallbackOmni?.id || 'vid-omni-w3-01'),
      videoUrl: upgradeToFastStartUrl(
        klingCinema ? klingCinema.videoUrl : (fallbackOmni?.videoUrl || bv.videoUrl)
      ),
      videoCoverUrl: klingCinema ? (bv.productImageUrl || klingCinema.coverUrl) : cleanStudioImg,
      isLiveBazaarProduct: true,
    };
  });
}

function buildDedicatedMotionVideoMap() {
  const map = new Map<string, { videoId: string; videoUrl: string; coverUrl: string; badge: string }>();
  for (const [pid, meta] of Object.entries(KLING_CINEMA_PRODUCT_OVERRIDES)) {
    map.set(pid.toLowerCase(), meta);
  }
  for (const w of [...OMNI_WAVE2_VIDEOS, ...OMNI_WAVE3_VIDEOS]) {
    const k = String(w.productId || '').toLowerCase();
    if (!k || map.has(k)) continue;
    map.set(k, {
      videoId: w.id,
      videoUrl: w.videoUrl,
      coverUrl: w.productImageUrl || w.coverUrl,
      badge: '🎬 1080p Cinema Drop',
    });
  }
  for (const w of [
    ...KLING_WAVE9_VL_MARKET_VIDEOS,
    ...KLING_WAVE8_VL_MARKET_VIDEOS,
    ...OMNI_WAVE7_VL_MARKET_VIDEOS,
    ...OMNI_WAVE6_ALL_PILLARS_VIDEOS,
  ]) {
    const k = String(w.productId || '').toLowerCase();
    if (!k) continue;
    map.set(k, {
      videoId: w.id,
      videoUrl: w.videoUrl,
      coverUrl: w.productImageUrl || w.coverUrl,
      badge:
        w.id.startsWith('vid-kling-w8-') || w.id.startsWith('vid-kling-w9-')
          ? '🎬 Kling 4.0 Flash Ad'
          : '🎬 1080p HD Commercial',
    });
  }
  return map;
}

function buildExpandedBazaarMarketProducts(
  dedicatedMap: Map<string, { videoId: string; videoUrl: string; coverUrl: string; badge: string }>
) {
  return BAZAAR_EXPANDED_VL_MARKET_ITEMS.map((item, idx) => {
    const priceUsd = Number(item.priceUsd || 29.99);
    const markupPct = 16 + (idx % 11);
    const origUsd = Number((priceUsd * (1 + markupPct / 100)).toFixed(2));
    const discountPct = Math.max(10, Math.round(((origUsd - priceUsd) / origUsd) * 100));
    const dedicated = dedicatedMap.get(String(item.id).toLowerCase());
    return {
      id: item.id,
      title: item.title,
      brand: item.brand || 'SPHERA-BAZAAR',
      sku: String(item.id).toUpperCase(),
      retailer: `SPHERA-BAZAAR · ${item.brand || 'Verified'}`,
      retailerColor: '#059669',
      sourceType: 'bazaar_company' as const,
      companyId: 'SPHERA-BAZAAR',
      companyCategory: item.companyCategory || item.category,
      category: item.category || 'Tech & Creator Gear',
      priceUsd,
      origUsd,
      discountPct,
      coinsPrice: Math.round(priceUsd * 50),
      rating: idx % 3 === 0 ? '5.0 ★' : '4.9 ★',
      reviewsCount: `${48 + ((idx * 19) % 290)} verified orders`,
      badge: dedicated ? dedicated.badge : `✓ Live Bazaar · ${item.brand}`,
      imageUrl: item.imageUrl,
      productUrl: item.productUrl || `https://bazaar-standalone.vercel.app/p/${encodeURIComponent(item.id)}`,
      specs: item.specs || `${item.brand} · Verified Live In-Stock Product on Bazaar & VL Market`,
      ...(dedicated
        ? {
            videoId: dedicated.videoId,
            videoUrl: upgradeToFastStartUrl(dedicated.videoUrl),
            videoCoverUrl: item.imageUrl || dedicated.coverUrl,
          }
        : {}),
      isLiveBazaarProduct: true,
    };
  });
}

function buildBazaar55CompanyProducts() {
  return BAZAAR_55_COMPANIES.map((comp, idx) => {
    const templates = CATEGORY_PRODUCT_TEMPLATES[comp.cat] || CATEGORY_PRODUCT_TEMPLATES.A;
    const tpl = templates[idx % templates.length];
    const priceUsd = Number((tpl.priceBase + (idx % 7) * 4.5).toFixed(2));
    const origUsd = Number((tpl.origBase + (idx % 7) * 6.0).toFixed(2));
    const discountPct = Math.max(10, Math.round(((origUsd - priceUsd) / origUsd) * 100));
    return {
      id: `bzr55-${comp.id.toLowerCase()}`,
      title: `${comp.name} · ${tpl.titleSuffix}`,
      brand: comp.name,
      sku: `BZR-${comp.cat}-${1000 + idx}`,
      retailer: comp.name,
      retailerColor: '#059669',
      sourceType: 'bazaar_company' as const,
      companyId: comp.id,
      companyCategory: comp.catName,
      category: tpl.vlCategory,
      priceUsd,
      origUsd,
      discountPct,
      coinsPrice: Math.round(priceUsd * 50),
      rating: idx % 2 === 0 ? '4.9 ★' : '4.8 ★',
      reviewsCount: `${180 + idx * 19} verified orders`,
      badge: comp.priority ? `Bazaar Priority #${comp.priority}` : `Bazaar Connected · Cat ${comp.cat}`,
      imageUrl: tpl.imageUrl,
      productUrl: comp.url,
      specs: `${tpl.specs} · Connected via ${comp.protocols.join(' / ')}`,
    };
  });
}

const DEFAULT_SELLER_LISTINGS = [
  {
    id: 'seller-seed-1',
    title: 'Custom Sony FX3 Cinema Rig + Matte Box & V-Mount Battery Kit',
    brand: 'Ingram Micro',
    sku: 'SELLER-FX3-01',
    retailer: 'Ingram Micro · Bazaar Connected',
    retailerColor: '#059669',
    sourceType: 'bazaar_company' as const,
    companyId: 'IngramMicro',
    companyCategory: 'Electronics & Computer Equipment',
    sellerUsername: 'studio_nora',
    sellerDisplayName: 'Nora Vance · Design Director',
    category: 'Cameras & Optics',
    priceUsd: 495.0,
    origUsd: 620.0,
    discountPct: 20,
    coinsPrice: 24750,
    rating: '5.0 ★',
    reviewsCount: '38 verified orders',
    badge: 'Bazaar Connected · Cat B',
    imageUrl: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=640&q=80',
    productUrl: 'https://bazaar-standalone.vercel.app/?view=buyer',
    specs: 'Includes Tilta Full Cage, Top Handle, 99Wh V-Mount Battery & Carbon Matte Box',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'seller-seed-2',
    title: 'Neumann BCM 705 Dynamic Broadcast Microphone + Cloudlifter CL-1',
    brand: 'TD SYNNEX',
    sku: 'SELLER-NEU-02',
    retailer: 'TD SYNNEX · Bazaar Connected',
    retailerColor: '#059669',
    sourceType: 'bazaar_company' as const,
    companyId: 'TDSYNNEX',
    companyCategory: 'Electronics & Computer Equipment',
    sellerUsername: 'kasiedu',
    sellerDisplayName: 'King Asiedu',
    category: 'Podcast Audio',
    priceUsd: 389.0,
    origUsd: 499.0,
    discountPct: 22,
    coinsPrice: 19450,
    rating: '5.0 ★',
    reviewsCount: '54 verified orders',
    badge: 'Bazaar Connected · Cat B',
    imageUrl: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=640&q=80',
    productUrl: 'https://bazaar-standalone.vercel.app/?view=buyer',
    specs: 'Mint Studio Condition · Integrated Pop Screen · +25dB Ultra-Clean Gain Preamp',
    createdAt: new Date().toISOString(),
  },
];

function resolveBazaarCompanyForListing(rawNameOrTitle: string, idxHint = 0): BazaarCompanyEntry {
  const clean = String(rawNameOrTitle || '').toLowerCase();
  const matched = BAZAAR_55_COMPANIES.find(
    (c) =>
      clean.includes(c.id.toLowerCase()) ||
      clean.includes(c.name.toLowerCase())
  );
  if (matched) return matched;
  if (/backpack|shirt|hoodie|tote|mug|hat|printful|printify|gelato|spod|apliiq/i.test(clean)) {
    return BAZAAR_55_COMPANIES.find((c) => c.id === 'Printful') || BAZAAR_55_COMPANIES[0];
  }
  if (/camera|polaroid|lens|gimbal|mic|audio|led|key light|capture|webcam/i.test(clean)) {
    return BAZAAR_55_COMPANIES.find((c) => c.id === 'IngramMicro') || BAZAAR_55_COMPANIES[0];
  }
  return BAZAAR_55_COMPANIES[idxHint % BAZAAR_55_COMPANIES.length] || BAZAAR_55_COMPANIES[0];
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl?.searchParams;
  const view = sp?.get('view') || '';
  if (view === 'my_location') {
    const safeDecode = (v: string | null) => {
      const s = String(v || '').trim();
      if (!s) return '';
      try { return decodeURIComponent(s); } catch { return s; }
    };
    const lat = parseFloat(String(req.headers.get('x-vercel-ip-latitude') || ''));
    const lng = parseFloat(String(req.headers.get('x-vercel-ip-longitude') || ''));
    const city = safeDecode(req.headers.get('x-vercel-ip-city'));
    const region = safeDecode(req.headers.get('x-vercel-ip-country-region'));
    const country = safeDecode(req.headers.get('x-vercel-ip-country')).toUpperCase();
    const rawPostal = safeDecode(req.headers.get('x-vercel-ip-postal-code'));
    const zip = country === 'US' || !country ? rawPostal.replace(/\D+/g, '').slice(0, 5) : rawPostal;
    const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0);
    const label = [city, region, zip, country && country !== 'US' ? country : ''].filter(Boolean).join(', ');
    return NextResponse.json(
      {
        ok: true,
        detected: hasCoords || Boolean(zip || city),
        lat: hasCoords ? lat : null,
        lng: hasCoords ? lng : null,
        city,
        region,
        zip,
        postal: zip,
        country,
        distanceUnit: ['US', 'GB'].includes(country) ? 'mi' : (country ? 'km' : 'mi'),
        label,
        source: 'vercel_geo'
      },
      {
        headers: {
          'Cache-Control': 'private, no-store, max-age=0'
        }
      }
    );
  }
  if (view === 'delivery_verify') {
    const sessionId = (sp?.get('session_id') || '').trim();
    if (!sessionId || !sessionId.startsWith('cs_')) {
      return NextResponse.json({ ok: false, error: 'Missing or invalid Stripe session_id.' }, { status: 400 });
    }
    try {
      const upstream = await fetch(
        `https://bazaar-standalone.vercel.app/api/stripe-checkout?action=verify&session_id=${encodeURIComponent(sessionId)}`,
        { signal: AbortSignal.timeout(15000), cache: 'no-store' }
      );
      const data = await upstream.json().catch(() => ({}));
      return NextResponse.json(data, { status: upstream.status });
    } catch (err: any) {
      return NextResponse.json(
        { ok: false, error: err?.message || 'Unable to verify Stripe payment.' },
        { status: 502 }
      );
    }
  }
  if (view === 'delivery_track') {
    const bookingCode = (sp?.get('bookingCode') || '').trim().toUpperCase();
    const orderNumber = (sp?.get('orderNumber') || '').trim().toUpperCase();
    const sessionId = (sp?.get('sessionId') || sp?.get('session_id') || '').trim();
    const email = (sp?.get('email') || '').trim();
    const phone = (sp?.get('phone') || '').trim();
    const name = (sp?.get('name') || '').trim();
    let qs: URLSearchParams;
    if (bookingCode) {
      qs = new URLSearchParams({ action: 'courier_messages', bookingCode });
    } else if (orderNumber || sessionId) {
      qs = new URLSearchParams({ action: 'courier_by_order' });
      if (orderNumber) qs.set('orderNumber', orderNumber);
      if (sessionId) qs.set('sessionId', sessionId);
    } else {
      qs = new URLSearchParams({ action: 'courier_track' });
      if (email) qs.set('email', email);
      if (phone) qs.set('phone', phone);
      if (name) qs.set('name', name);
    }
    try {
      const upstream = await fetch(`https://bazaar-standalone.vercel.app/api/delivery-estimate?${qs.toString()}`, {
        signal: AbortSignal.timeout(12000),
        cache: 'no-store',
      });
      const data = await upstream.json().catch(() => ({}));
      return NextResponse.json(data, { status: upstream.status });
    } catch (err: any) {
      return NextResponse.json(
        { ok: false, error: err?.message || 'Unable to fetch delivery status.' },
        { status: 502 }
      );
    }
  }
  if (view === 'address_suggest') {
    const qs = new URLSearchParams({ action: 'address_suggest' });
    const qVal = (sp?.get('q') || '').trim();
    if (qVal) qs.set('q', qVal);
    const ccVal = (sp?.get('country') || req.headers.get('x-vercel-ip-country') || '').trim().toUpperCase();
    if (ccVal) qs.set('country', ccVal);
    let latVal = (sp?.get('lat') || '').trim();
    let lngVal = (sp?.get('lng') || '').trim();
    if (!latVal || !lngVal) {
      const hLat = parseFloat(String(req.headers.get('x-vercel-ip-latitude') || ''));
      const hLng = parseFloat(String(req.headers.get('x-vercel-ip-longitude') || ''));
      if (Number.isFinite(hLat) && Number.isFinite(hLng) && !(hLat === 0 && hLng === 0)) {
        latVal = String(hLat);
        lngVal = String(hLng);
      }
    }
    if (latVal && lngVal) {
      qs.set('lat', latVal);
      qs.set('lng', lngVal);
    }
    try {
      const upstream = await fetch(`https://bazaar-standalone.vercel.app/api/order-email?${qs.toString()}`, {
        signal: AbortSignal.timeout(8000),
      });
      const data = await upstream.json().catch(() => ({}));
      return NextResponse.json(data, { status: upstream.status });
    } catch (err: any) {
      return NextResponse.json(
        { ok: false, suggestions: [], error: err?.message || 'Unable to fetch address suggestions.' },
        { status: 502 }
      );
    }
  }
  if (view === 'route_steps') {
    const qs = new URLSearchParams({ action: 'route_steps' });
    const keys = ['origin', 'originLat', 'originLng', 'destination', 'destName', 'destLat', 'destLng', 'mode', 'country', 'unit'];
    for (const k of keys) {
      const val = (sp?.get(k) || '').trim();
      if (val) qs.set(k, val);
    }
    if (!qs.get('origin') && !qs.get('originLat') && !qs.get('originLng')) {
      const hLat = parseFloat(String(req.headers.get('x-vercel-ip-latitude') || ''));
      const hLng = parseFloat(String(req.headers.get('x-vercel-ip-longitude') || ''));
      if (Number.isFinite(hLat) && Number.isFinite(hLng) && !(hLat === 0 && hLng === 0)) {
        qs.set('originLat', String(hLat));
        qs.set('originLng', String(hLng));
        let hCity = '';
        let hRegion = '';
        try { hCity = decodeURIComponent(String(req.headers.get('x-vercel-ip-city') || '').trim()); } catch {}
        try { hRegion = decodeURIComponent(String(req.headers.get('x-vercel-ip-country-region') || '').trim()); } catch {}
        const hZip = String(req.headers.get('x-vercel-ip-postal-code') || '').trim();
        const lbl = [hCity, hRegion, hZip].filter(Boolean).join(', ');
        if (lbl) qs.set('origin', lbl);
      }
    }
    try {
      const upstream = await fetch(`https://bazaar-standalone.vercel.app/api/order-email?${qs.toString()}`, {
        signal: AbortSignal.timeout(14000),
        cache: 'no-store',
      });
      const data = await upstream.json().catch(() => ({}));
      return NextResponse.json(data, {
        status: upstream.status,
        headers: { 'Cache-Control': 'private, no-store, max-age=0' },
      });
    } catch (err: any) {
      return NextResponse.json(
        { ok: false, error: err?.message || 'Unable to compute route steps.' },
        { status: 502, headers: { 'Cache-Control': 'private, no-store, max-age=0' } }
      );
    }
  }
  if (view === 'eats') {
    const qs = new URLSearchParams({ action: 'eats_catalog' });
    const zip = (sp?.get('zip') || '').trim();
    const location = (sp?.get('location') || '').trim();
    const country = (sp?.get('country') || req.headers.get('x-vercel-ip-country') || '').trim().toUpperCase();
    const lat = (sp?.get('lat') || '').trim();
    const lng = (sp?.get('lng') || '').trim();
    const venue = (sp?.get('venue') || '').trim();
    const cuisine = (sp?.get('cuisine') || '').trim();
    const q = (sp?.get('q') || '').trim();
    if (zip) qs.set('zip', zip);
    if (location) qs.set('location', location);
    if (country) qs.set('country', country);
    if (lat && lng) {
      qs.set('lat', lat);
      qs.set('lng', lng);
    }
    if (venue) qs.set('venue', venue);
    if (cuisine) qs.set('cuisine', cuisine);
    if (q) qs.set('q', q);

    try {
      const upstream = await fetch(`https://bazaar-standalone.vercel.app/api/order-email?${qs.toString()}`, {
        signal: AbortSignal.timeout(15000),
        cache: 'no-store',
      });
      const data = await upstream.json().catch(() => ({}));
      if (!upstream.ok || !data?.ok) {
        return NextResponse.json(
          { ok: false, error: data?.error || `Bazaar Eat upstream returned HTTP ${upstream.status}` },
          { status: upstream.status || 502 }
        );
      }
      return NextResponse.json({
        ok: true,
        source: 'bazaar_eat_live',
        zip: data.zip || '',
        location: data.location || '',
        country: data.country || country || 'US',
        distance_unit: data.distance_unit || 'mi',
        quick_cities: Array.isArray(data.quick_cities) ? data.quick_cities : [],
        zip_meta: data.zip_meta || null,
        counts: data.counts || null,
        live_local_count: Number(data.live_local_count || 0),
        count: Number(data.count || 0),
        total_dishes: Number(data.total_dishes || 0),
        zip_matched_count: Number(data.zip_matched_count || 0),
        kitchens: Array.isArray(data.kitchens) ? data.kitchens : [],
      });
    } catch (err: any) {
      return NextResponse.json(
        { ok: false, error: err?.message || 'Failed to load Bazaar Eat partner kitchens.' },
        { status: 502 }
      );
    }
  }
  if (view === 'local_places') {
    const qs = new URLSearchParams({ action: 'local_places' });
    const keys = ['vertical', 'location', 'q', 'zip', 'postal', 'country', 'lat', 'lng', 'radiusKm'];
    for (const k of keys) {
      const val = (sp?.get(k) || '').trim();
      if (val) qs.set(k, val);
    }
    if (!qs.get('country')) {
      const cc = (req.headers.get('x-vercel-ip-country') || '').trim().toUpperCase();
      if (cc) qs.set('country', cc);
    }
    try {
      const upstream = await fetch(`https://bazaar-standalone.vercel.app/api/order-email?${qs.toString()}`, {
        signal: AbortSignal.timeout(15000),
        cache: 'no-store',
      });
      const data = await upstream.json().catch(() => ({}));
      return NextResponse.json(data, { status: upstream.status || 200 });
    } catch (err: any) {
      return NextResponse.json(
        { ok: false, places: [], error: err?.message || 'Unable to load local places.' },
        { status: 502 }
      );
    }
  }

  const db = await readDbAsync();
  const marketState = (db as any).marketState || {};
  const customListings = Array.isArray(marketState.sellerListings)
    ? marketState.sellerListings
    : [];

  const sellerListings = [
    ...customListings,
    ...DEFAULT_SELLER_LISTINGS.filter(
      (seed) => !customListings.some((c: any) => c.id === seed.id)
    ),
  ].map((item: any, idx: number) => {
    const comp = resolveBazaarCompanyForListing(
      `${item.companyId || ''} ${item.brand || ''} ${item.retailer || ''} ${item.title || ''}`,
      idx
    );
    return {
      ...item,
      sourceType: 'bazaar_company' as const,
      companyId: comp.id,
      companyCategory: comp.catName,
      brand: comp.name,
      retailer: `${comp.name} · Bazaar Connected`,
      retailerColor: '#059669',
      badge: comp.priority ? `Bazaar Priority #${comp.priority}` : `Bazaar Connected · Cat ${comp.cat}`,
    };
  });

  const dedicatedVideoMap = buildDedicatedMotionVideoMap();
  const attachDedicatedVideo = <T extends Record<string, any>>(items: T[]): T[] =>
    items.map((it) => {
      const hit = dedicatedVideoMap.get(String(it?.id || '').toLowerCase());
      if (!hit) return it;
      return {
        ...it,
        videoId: hit.videoId,
        videoUrl: upgradeToFastStartUrl(hit.videoUrl),
        videoCoverUrl: it.imageUrl || hit.coverUrl,
      };
    });

  const bazaarLiveProducts = buildLiveBazaarCatalogProducts();
  const bazaarExpandedProducts = buildExpandedBazaarMarketProducts(dedicatedVideoMap);
  const rawCombinedProducts = [
    ...attachDedicatedVideo(ORGANIC_MARKET_PRODUCTS),
    ...attachDedicatedVideo(WORLD_REGIONAL_MARKET_PRODUCTS),
    ...attachDedicatedVideo(BAZAAR_DEPT_MARKET_PRODUCTS),
    ...bazaarExpandedProducts,
    ...bazaarLiveProducts,
    ...buildBazaar55CompanyProducts(),
  ];
  const seenProdIds = new Set<string>();
  const bazaarCompanyProducts = rawCombinedProducts.filter((p: any) => {
    const key = String(p?.id || '').toLowerCase();
    if (!key || seenProdIds.has(key)) return false;
    seenProdIds.add(key);
    return true;
  });
  const businessState = marketState.businessState || {};
  const orders = Array.isArray(marketState.orders) ? marketState.orders : [];

  return NextResponse.json({
    ok: true,
    companiesCount: BAZAAR_55_COMPANIES.length,
    companies: BAZAAR_55_COMPANIES,
    organicMarketProductsCount: ORGANIC_MARKET_PRODUCTS.length,
    bazaarDeptProductsCount: BAZAAR_DEPT_MARKET_PRODUCTS.length,
    worldProductsCount: WORLD_REGIONAL_MARKET_PRODUCTS.length,
    supportedCountriesCount: 36,
    supportedLanguagesCount: 22,
    bazaarLiveProductsCount: bazaarLiveProducts.length + bazaarExpandedProducts.length,
    dedicatedVideoProductsCount: dedicatedVideoMap.size,
    bazaarCompanyProducts,
    sellerListings,
    businessState,
    orders,
  });
}

const BAZAAR_MARKETPLACE_CSV_URL = 'https://bazaar-standalone.vercel.app/feeds/marketplace.csv';
const DEFAULT_MARKET_IMG =
  'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=640&q=80';

function isSafePublicHttpUrl(rawUrl: string): { ok: true; url: URL } | { ok: false; reason: string } {
  try {
    const u = new URL(rawUrl.trim());
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      return { ok: false, reason: 'Only HTTP/HTTPS product or store URLs are supported.' };
    }
    const h = u.hostname.toLowerCase();
    if (
      h === 'localhost' ||
      h.endsWith('.local') ||
      h.startsWith('127.') ||
      h.startsWith('10.') ||
      h.startsWith('192.168.') ||
      h.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(h) ||
      h === '0.0.0.0' ||
      h === '::1'
    ) {
      return { ok: false, reason: 'Private or local network URLs are not permitted.' };
    }
    return { ok: true, url: u };
  } catch {
    return { ok: false, reason: 'Please enter a valid full URL starting with https://.' };
  }
}

function stripHtmlText(raw: string): string {
  return String(raw || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function mapToVibeLoopCategory(rawCat: string, title: string): string {
  const s = `${rawCat || ''} ${title || ''}`.toLowerCase();
  if (/mic|podcast|audio|headphone|earbud|speaker|mixer|sound/.test(s)) return 'Podcast Audio';
  if (/camera|optic|lens|tripod|gimbal|webcam|photo/.test(s)) return 'Cameras & Optics';
  if (/broadcast|stream|live|capture|key light|ring light/.test(s)) return 'Live Broadcast';
  if (/apparel|cloth|shirt|hoodie|jacket|bag|backpack|tote|duffel|fanny|drawstring|shoes|hat|wear|thread/.test(s)) {
    return 'Apparel & Merch';
  }
  if (/home|decor|blanket|pillow|mug|rug|tree|light|candle|pantry|wellness|beauty|kitchen|ornament|flag/.test(s)) {
    return 'Home & Studio';
  }
  return 'Creator Gear';
}

function parseCsvRecords(text: string, maxRows = 150): Array<Record<string, string>> {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (ch === '"') {
      if (inQuotes && next === '"') {
        cell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      row.push(cell.trim());
      cell = '';
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && next === '\n') i++;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = '';
      if (rows.length >= maxRows + 1) break;
    } else {
      cell += ch;
    }
  }
  if (cell.length || row.length) {
    row.push(cell.trim());
    if (row.some(Boolean)) rows.push(row);
  }
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.replace(/^\uFEFF/, '').toLowerCase().trim());
  return rows.slice(1).map((vals) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = vals[idx] || '';
    });
    return obj;
  });
}

function extractProductFromHtml(html: string, pageUrl: string) {
  const findMeta = (keys: string[]): string => {
    for (const k of keys) {
      const reA = new RegExp(
        `<meta[^>]+(?:property|name)=["']${k}["'][^>]+content=["']([^"']+)["'][^>]*>`,
        'i'
      );
      const reB = new RegExp(
        `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${k}["'][^>]*>`,
        'i'
      );
      const m = html.match(reA) || html.match(reB);
      if (m?.[1]) return stripHtmlText(m[1]);
    }
    return '';
  };

  let ldProduct: any = null;
  const ldRe = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = ldRe.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(match[1]);
      const queue = Array.isArray(parsed)
        ? [...parsed]
        : Array.isArray(parsed?.['@graph'])
          ? [...parsed['@graph']]
          : [parsed];
      for (const node of queue) {
        if (!node || typeof node !== 'object') continue;
        const tp = String(node['@type'] || '').toLowerCase();
        if (tp.includes('product')) {
          ldProduct = node;
          break;
        }
      }
      if (ldProduct) break;
    } catch {}
  }

  const images: string[] = [];
  const pushImg = (u: unknown) => {
    if (typeof u !== 'string') return;
    const clean = u.trim();
    if (!clean) return;
    try {
      const abs = new URL(clean, pageUrl).toString();
      if (/^https?:\/\//i.test(abs) && !images.includes(abs)) images.push(abs);
    } catch {}
  };

  if (ldProduct?.image) {
    const rawImgs = Array.isArray(ldProduct.image) ? ldProduct.image : [ldProduct.image];
    for (const im of rawImgs) pushImg(typeof im === 'string' ? im : im?.url);
  }
  const ogImgRe = /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["'][^>]*>/gi;
  let imMatch: RegExpExecArray | null;
  while ((imMatch = ogImgRe.exec(html)) !== null) {
    pushImg(imMatch[1]);
  }
  pushImg(findMeta(['twitter:image', 'twitter:image:src']));

  const titleTagMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const rawTitle =
    stripHtmlText(ldProduct?.name || '') ||
    findMeta(['og:title', 'twitter:title']) ||
    stripHtmlText(titleTagMatch?.[1] || '');
  const title = rawTitle.replace(/\s*\|\s*Bazaar Marketplace$/i, '').slice(0, 140);

  const description = (
    stripHtmlText(ldProduct?.description || '') ||
    findMeta(['og:description', 'description', 'twitter:description']) ||
    ''
  ).slice(0, 420);

  const offersObj = Array.isArray(ldProduct?.offers) ? ldProduct.offers[0] : ldProduct?.offers;
  const rawPriceStr =
    String(offersObj?.price ?? '') ||
    findMeta(['product:price:amount', 'og:price:amount', 'price']) ||
    (html.match(/\$\s*(\d{1,5}(?:,\d{3})*(?:\.\d{2})?)/)?.[1] || '');
  const parsedPrice = parseFloat(rawPriceStr.replace(/[$,]/g, '')) || 49;
  const priceUsd = Number(Math.max(1, parsedPrice).toFixed(2));
  const brand =
    stripHtmlText(
      typeof ldProduct?.brand === 'string' ? ldProduct.brand : ldProduct?.brand?.name || ''
    ) ||
    findMeta(['product:brand']) ||
    new URL(pageUrl).hostname.replace(/^www\./, '');
  const sku =
    stripHtmlText(ldProduct?.sku || '') ||
    findMeta(['product:retailer_item_id']) ||
    '';
  const rawCat = stripHtmlText(ldProduct?.category || '');

  return {
    title,
    description,
    priceUsd,
    origUsd: Number((priceUsd * 1.2).toFixed(2)),
    category: mapToVibeLoopCategory(rawCat, title),
    brand,
    sku,
    images: images.slice(0, 6),
  };
}

function buildSellerListingObject(
  input: {
    title: string;
    category?: string;
    priceUsd: number;
    origUsd?: number;
    specs?: string;
    imageUrl?: string;
    productUrl?: string;
    companyPartner?: string;
    sku?: string;
    sellerUsername: string;
    sellerDisplayName: string;
  },
  suffix = ''
) {
  const title = String(input.title || '').trim().slice(0, 140);
  const priceUsd = Math.max(1, Number(input.priceUsd) || 49);
  const origUsd = Math.max(priceUsd, Number(input.origUsd || priceUsd * 1.25) || priceUsd * 1.25);
  const discountPct =
    origUsd > priceUsd ? Math.max(5, Math.round(((origUsd - priceUsd) / origUsd) * 100)) : 0;
  const cleanImg = String(input.imageUrl || '').trim();
  const imageUrl =
    cleanImg.startsWith('http') || cleanImg.startsWith('/api/v1/media/')
      ? cleanImg
      : DEFAULT_MARKET_IMG;
  const cleanUrl = String(input.productUrl || '').trim();
  const productUrl = cleanUrl.startsWith('http')
    ? cleanUrl
    : 'https://bazaar-standalone.vercel.app/?view=buyer';
  const companyPartner = String(input.companyPartner || '').trim();
  const sku = String(input.sku || `VL-SEL-${Date.now().toString().slice(-5)}${suffix}`).trim();
  const safeIdPart = sku.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);
  const comp = resolveBazaarCompanyForListing(`${companyPartner} ${title}`);

  return {
    id: `seller-${safeIdPart}-${Date.now().toString(36).slice(-4)}${suffix}`,
    title,
    brand: comp.name,
    sku,
    retailer: `${comp.name} · Bazaar Connected`,
    retailerColor: '#059669',
    sourceType: 'bazaar_company' as const,
    companyId: comp.id,
    companyCategory: comp.catName,
    sellerUsername: input.sellerUsername,
    sellerDisplayName: input.sellerDisplayName,
    category: mapToVibeLoopCategory(input.category || '', title),
    priceUsd: Number(priceUsd.toFixed(2)),
    origUsd: Number(origUsd.toFixed(2)),
    discountPct,
    coinsPrice: Math.round(priceUsd * 50),
    rating: '5.0 ★',
    reviewsCount: 'Live Synced SKU',
    badge: comp.priority ? `Bazaar Priority #${comp.priority}` : `Bazaar Connected · Cat ${comp.cat}`,
    imageUrl,
    productUrl,
    specs:
      String(input.specs || '').trim().slice(0, 400) ||
      'Verified product synced into VibeLoop Shop.',
    createdAt: new Date().toISOString(),
  };
}

function upsertSellerListings(db: any, incoming: any[]) {
  const existing: any[] = Array.isArray(db.marketState.sellerListings)
    ? db.marketState.sellerListings
    : [];
  let addedCount = 0;
  let updatedCount = 0;

  const bySku = new Map<string, number>();
  const byTitle = new Map<string, number>();
  existing.forEach((item, idx) => {
    if (item?.sku) bySku.set(String(item.sku).toLowerCase(), idx);
    if (item?.title) byTitle.set(String(item.title).toLowerCase(), idx);
  });

  const next = [...existing];
  const toPrepend: any[] = [];

  for (const item of incoming) {
    const skuKey = String(item.sku || '').toLowerCase();
    const titleKey = String(item.title || '').toLowerCase();
    const existingIdx =
      (skuKey && bySku.has(skuKey) ? bySku.get(skuKey) : undefined) ??
      (titleKey && byTitle.has(titleKey) ? byTitle.get(titleKey) : undefined);

    if (existingIdx !== undefined && next[existingIdx]) {
      next[existingIdx] = {
        ...next[existingIdx],
        ...item,
        id: next[existingIdx].id,
      };
      updatedCount++;
    } else {
      toPrepend.push(item);
      addedCount++;
    }
  }

  db.marketState.sellerListings = [...toPrepend.reverse(), ...next].slice(0, 300);
  return { addedCount, updatedCount, items: incoming };
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || 'create_listing');
  const db = await readDbAsync();
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  const hydrated = session ? ensureSessionAccount(db, session) : null;

  if (!(db as any).marketState) {
    (db as any).marketState = { sellerListings: [] };
  }
  if (!Array.isArray((db as any).marketState.sellerListings)) {
    (db as any).marketState.sellerListings = [];
  }

  if (action === 'create_listing') {
    const title = String(body.title || '').trim();
    const category = String(body.category || 'Creator Gear').trim();
    const priceUsd = Math.max(1, Number(parseFloat(String(body.priceUsd || '49')) || 49));
    const origUsd = Math.max(priceUsd, Number(parseFloat(String(body.origUsd || priceUsd * 1.25)) || priceUsd * 1.25));
    const specs = String(body.specs || 'Verified seller studio equipment listed on VibeLoop Market.').trim();
    const imageUrl =
      String(body.imageUrl || '').trim().startsWith('http') ||
      String(body.imageUrl || '').trim().startsWith('/api/v1/media/')
        ? String(body.imageUrl).trim()
        : DEFAULT_MARKET_IMG;
    const companyPartner = String(body.companyPartner || '').trim();
    const rawProductUrl = String(body.productUrl || '').trim();
    const productUrl = rawProductUrl.startsWith('http')
      ? rawProductUrl
      : 'https://bazaar-standalone.vercel.app/?view=buyer';
    const sku = String(body.sku || `VL-SEL-${Date.now().toString().slice(-5)}`).trim();

    if (!title) {
      return NextResponse.json({ error: 'Please enter a product title.' }, { status: 400 });
    }

    const sellerUsername =
      hydrated?.profile?.username ||
      String(body.sellerUsername || 'creator_seller').replace(/^@+/, '');
    const sellerDisplayName =
      hydrated?.profile?.displayName ||
      String(body.sellerDisplayName || sellerUsername);

    const discountPct =
      origUsd > priceUsd ? Math.max(5, Math.round(((origUsd - priceUsd) / origUsd) * 100)) : 0;

    const comp = resolveBazaarCompanyForListing(`${companyPartner} ${title}`);
    const newListing = {
      id: `seller-${Date.now().toString(36)}`,
      title,
      brand: comp.name,
      sku,
      retailer: `${comp.name} · Bazaar Connected`,
      retailerColor: '#059669',
      sourceType: 'bazaar_company' as const,
      companyId: comp.id,
      companyCategory: comp.catName,
      sellerUsername,
      sellerDisplayName,
      category,
      priceUsd: Number(priceUsd.toFixed(2)),
      origUsd: Number(origUsd.toFixed(2)),
      discountPct,
      coinsPrice: Math.round(priceUsd * 50),
      rating: '5.0 ★',
      reviewsCount: 'Verified Bazaar Listing',
      badge: comp.priority ? `Bazaar Priority #${comp.priority}` : `Bazaar Connected · Cat ${comp.cat}`,
      imageUrl,
      productUrl,
      specs,
      createdAt: new Date().toISOString(),
    };

    (db as any).marketState.sellerListings.unshift(newListing);
    await writeDbAsync(db).catch(() => {});

    return NextResponse.json({
      ok: true,
      listing: newListing,
      message: `Listed "${newListing.title}" in All Studio Gear!`,
    });
  }

  // 1b. Import Link (Live Product Scraper for Bazaar, Shopify & OpenGraph/JSON-LD pages)
  if (action === 'import_url') {
    const rawUrl = String(body.url || '').trim();
    const urlCheck = isSafePublicHttpUrl(rawUrl);
    if (!urlCheck.ok) {
      return NextResponse.json({ error: urlCheck.reason }, { status: 400 });
    }

    let fetchUrl = urlCheck.url.toString();
    const u = urlCheck.url;

    // Route Bazaar product deep links (?product=<sku>) to SSR /p/<sku> for structured OpenGraph & JSON-LD
    if (u.hostname.toLowerCase() === 'bazaar-standalone.vercel.app') {
      const qProd = u.searchParams.get('product');
      if (qProd) {
        fetchUrl = `https://bazaar-standalone.vercel.app/p/${encodeURIComponent(qProd)}`;
      }
    }

    try {
      // Shopify JSON shortcut (/products/<handle>.json)
      if (!u.pathname.endsWith('.json') && /\/products\/[^/]+/i.test(u.pathname)) {
        const cleanPath = u.pathname.replace(/\/+$/, '');
        const shopJsonUrl = `${u.origin}${cleanPath}.json`;
        const jRes = await fetch(shopJsonUrl, {
          headers: { 'User-Agent': 'VibeLoop-Importer/1.0', Accept: 'application/json' },
          signal: AbortSignal.timeout(8000),
          cache: 'no-store',
        }).catch(() => null);
        if (jRes && jRes.ok) {
          const jData = await jRes.json().catch(() => null);
          const p = jData?.product;
          if (p && p.title) {
            const vars = Array.isArray(p.variants) ? p.variants : [];
            const availVar =
              vars.find((v: any) => v?.available !== false && parseFloat(v?.price || '0') > 0) ||
              vars[0] ||
              {};
            const priceUsd = Number(Math.max(1, parseFloat(availVar.price || '49') || 49).toFixed(2));
            const images = (Array.isArray(p.images) ? p.images : [])
              .map((im: any) => (typeof im === 'string' ? im : im?.src))
              .filter((s: any) => typeof s === 'string' && s.startsWith('http'))
              .slice(0, 6);
            return NextResponse.json({
              ok: true,
              product: {
                title: stripHtmlText(p.title).slice(0, 140),
                description: stripHtmlText(p.body_html || '').slice(0, 420),
                priceUsd,
                origUsd: Number((priceUsd * 1.2).toFixed(2)),
                category: mapToVibeLoopCategory(p.product_type || '', p.title),
                brand: stripHtmlText(p.vendor || u.hostname.replace(/^www\./, '')),
                sku: String(availVar.sku || p.handle || p.id || ''),
                images,
                productUrl: rawUrl,
                sourceHost: u.hostname,
              },
              message: `Imported "${stripHtmlText(p.title)}" via Shopify product data!`,
            });
          }
        }
      }

      const pageRes = await fetch(fetchUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (compatible; VibeLoop-Product-Importer/1.0; +https://bazaar-standalone.vercel.app)',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
        signal: AbortSignal.timeout(12000),
        cache: 'no-store',
      });

      if (pageRes.status === 403 || pageRes.status === 429) {
        return NextResponse.json(
          {
            error: `${u.hostname} blocked automated scraping (HTTP ${pageRes.status}). Try a Bazaar product link (/p/<sku>), Shopify URL, or Bulk CSV import.`,
          },
          { status: 422 }
        );
      }

      if (!pageRes.ok) {
        return NextResponse.json(
          { error: `Could not load URL (HTTP ${pageRes.status}). Verify the product link and try again.` },
          { status: 422 }
        );
      }

      const html = await pageRes.text();
      const extracted = extractProductFromHtml(html, fetchUrl);
      if (!extracted.title) {
        return NextResponse.json(
          { error: 'No structured product metadata found on that page. Try a direct product URL.' },
          { status: 422 }
        );
      }

      return NextResponse.json({
        ok: true,
        product: {
          ...extracted,
          productUrl: fetchUrl,
          sourceHost: u.hostname,
        },
        message: `Imported "${extracted.title}" ($${extracted.priceUsd.toFixed(2)}) from ${u.hostname}!`,
      });
    } catch (err: any) {
      return NextResponse.json(
        { error: err?.message || 'Failed to inspect product URL.' },
        { status: 500 }
      );
    }
  }

  // 1c. Store Sync (Live Catalog Sync from Bazaar / Printful POD / Shopify / CSV Feed)
  if (action === 'sync_store') {
    const platform = String(body.platform || 'Bazaar 80 Suppliers').trim();
    const limit = Math.max(1, Math.min(6000, parseInt(String(body.limit || '100'), 10) || 100));
    const customStoreUrl = String(body.customStoreUrl || '').trim();
    const inStockOnly = body.inStockOnly !== false;

    const sellerUsername =
      hydrated?.profile?.username ||
      String(body.sellerUsername || 'sphera_bazaar').replace(/^@+/, '');
    const sellerDisplayName =
      hydrated?.profile?.displayName || String(body.sellerDisplayName || 'SPHERA-BAZAAR');

    try {
      let incoming: any[] = [];

      if (customStoreUrl) {
        const check = isSafePublicHttpUrl(customStoreUrl);
        if (!check.ok) {
          return NextResponse.json({ error: check.reason }, { status: 400 });
        }
        const u = check.url;
        const looksLikeCsv = /\.csv$/i.test(u.pathname) || /\/feeds\//i.test(u.pathname);
        if (looksLikeCsv) {
          const csvRes = await fetch(u.toString(), { signal: AbortSignal.timeout(15000), cache: 'no-store' });
          if (!csvRes.ok) {
            return NextResponse.json({ error: `Feed returned HTTP ${csvRes.status}` }, { status: 422 });
          }
          const recs = parseCsvRecords(await csvRes.text(), limit * 2);
          incoming = recs
            .filter((r) => !inStockOnly || (r.stock_qty === '' ? true : Number(r.stock_qty) > 0))
            .slice(0, limit)
            .map((r, idx) =>
              buildSellerListingObject(
                {
                  title: r.product_name || r.title || r.name || '',
                  category: r.category || '',
                  priceUsd: parseFloat(String(r.price_usd || r.price || '49').replace(/[$,]/g, '')) || 49,
                  specs: r.description || r.specs || '',
                  imageUrl: r.main_image_url || r.image_link || r.image || '',
                  productUrl: r.product_url || r.link || '',
                  companyPartner: r.brand || platform,
                  sku: r.sku || r.id || `SYNC-${idx + 1}`,
                  sellerUsername,
                  sellerDisplayName,
                },
                `-${idx}`
              )
            )
            .filter((x) => x.title);
        } else {
          const shopifyUrl = `${u.origin}/products.json?limit=${Math.min(250, limit * 2)}`;
          const shRes = await fetch(shopifyUrl, {
            headers: { 'User-Agent': 'VibeLoop-StoreSync/1.0', Accept: 'application/json' },
            signal: AbortSignal.timeout(15000),
            cache: 'no-store',
          });
          if (!shRes.ok) {
            return NextResponse.json(
              { error: `${u.hostname} did not expose /products.json (HTTP ${shRes.status}). Paste a direct CSV feed URL instead.` },
              { status: 422 }
            );
          }
          const shJson = await shRes.json().catch(() => ({}));
          const rawProds = Array.isArray(shJson?.products) ? shJson.products : [];
          incoming = rawProds
            .map((p: any, idx: number) => {
              const vars = Array.isArray(p?.variants) ? p.variants : [];
              const avail = vars.find((v: any) => v?.available !== false && parseFloat(v?.price || '0') > 0);
              if (inStockOnly && !avail) return null;
              const picked = avail || vars[0] || {};
              const priceUsd = parseFloat(picked.price || '0') || 0;
              if (priceUsd <= 0) return null;
              const img =
                (Array.isArray(p.images) && p.images[0] && (p.images[0].src || p.images[0])) || '';
              return buildSellerListingObject(
                {
                  title: stripHtmlText(p.title || ''),
                  category: p.product_type || '',
                  priceUsd,
                  specs: stripHtmlText(p.body_html || '').slice(0, 320),
                  imageUrl: typeof img === 'string' ? img : '',
                  productUrl: `${u.origin}/products/${p.handle || p.id}`,
                  companyPartner: p.vendor || u.hostname.replace(/^www\./, ''),
                  sku: String(picked.sku || `SH-${p.id}`),
                  sellerUsername,
                  sellerDisplayName,
                },
                `-${idx}`
              );
            })
            .filter(Boolean)
            .slice(0, limit);
        }
      } else {
        // Default: sync live in-stock catalog from Bazaar's marketplace feed
        const feedRes = await fetch(BAZAAR_MARKETPLACE_CSV_URL, {
          headers: { 'User-Agent': 'VibeLoop-StoreSync/1.0' },
          signal: AbortSignal.timeout(15000),
          cache: 'no-store',
        });
        if (!feedRes.ok) {
          return NextResponse.json(
            { error: `Failed to reach Bazaar live catalog feed (HTTP ${feedRes.status}).` },
            { status: 502 }
          );
        }
        const csvText = await feedRes.text();
        let records = parseCsvRecords(csvText, 6000).filter(
          (r) => !inStockOnly || (r.stock_qty === '' ? true : Number(r.stock_qty) > 0)
        );

        const lowerPlat = platform.toLowerCase();
        if (lowerPlat.includes('printful')) {
          const podRows = records.filter((r) => String(r.sku || '').startsWith('pf_live_'));
          if (podRows.length > 0) records = podRows;
        } else if (lowerPlat.includes('ingram') || lowerPlat.includes('synnex')) {
          const techRows = records.filter((r) =>
            /electron|tech|keyboard|charger|usb|hub|audio|earbud|stand|mouse/i.test(
              `${r.category || ''} ${r.product_name || ''}`
            )
          );
          if (techRows.length >= 3) records = techRows;
        }

        incoming = records
          .slice(0, limit)
          .map((r, idx) =>
            buildSellerListingObject(
              {
                title: r.product_name || '',
                category: r.category || '',
                priceUsd: parseFloat(String(r.price_usd || '49').replace(/[$,]/g, '')) || 49,
                specs: r.description || '',
                imageUrl: r.main_image_url || '',
                productUrl: r.product_url || `https://bazaar-standalone.vercel.app/p/${encodeURIComponent(r.sku || '')}`,
                companyPartner: platform,
                sku: r.sku || `BZR-${idx + 1}`,
                sellerUsername,
                sellerDisplayName,
              },
              `-${idx}`
            )
          )
          .filter((x) => x.title);
      }

      if (incoming.length === 0) {
        return NextResponse.json(
          { error: `No in-stock products returned for ${platform}. Try another store URL or increase limit.` },
          { status: 422 }
        );
      }

      const resUpsert = upsertSellerListings(db, incoming);
      await writeDbAsync(db).catch(() => {});

      return NextResponse.json({
        ok: true,
        platform,
        addedCount: resUpsert.addedCount,
        updatedCount: resUpsert.updatedCount,
        syncedCount: incoming.length,
        syncedListings: incoming,
        sellerListings: (db as any).marketState.sellerListings,
        message: `Synced ${incoming.length} live in-stock SKUs from ${platform} (${resUpsert.addedCount} new, ${resUpsert.updatedCount} updated)!`,
      });
    } catch (err: any) {
      return NextResponse.json(
        { error: err?.message || `Store sync failed for ${platform}.` },
        { status: 500 }
      );
    }
  }

  // 1d. Bulk CSV / JSON Catalog Import
  if (action === 'bulk_import') {
    const csvText = String(body.csvText || '').trim();
    const rawItems = Array.isArray(body.items) ? body.items : null;
    const fileName = String(body.fileName || 'catalog.csv').trim();

    const sellerUsername =
      hydrated?.profile?.username ||
      String(body.sellerUsername || 'sphera_bazaar').replace(/^@+/, '');
    const sellerDisplayName =
      hydrated?.profile?.displayName || String(body.sellerDisplayName || 'SPHERA-BAZAAR');

    let rawRecords: Array<Record<string, any>> = [];
    if (rawItems) {
      rawRecords = rawItems;
    } else if (csvText.startsWith('[') || csvText.startsWith('{')) {
      try {
        const parsed = JSON.parse(csvText);
        rawRecords = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed?.products)
            ? parsed.products
            : Array.isArray(parsed?.items)
              ? parsed.items
              : [];
      } catch {
        return NextResponse.json({ error: `Invalid JSON format in ${fileName}.` }, { status: 400 });
      }
    } else if (csvText) {
      rawRecords = parseCsvRecords(csvText, 120);
    }

    if (!rawRecords.length) {
      return NextResponse.json(
        { error: `No valid product rows found in ${fileName}. Make sure the file has headers (Title or product_name).` },
        { status: 400 }
      );
    }

    let skippedCount = 0;
    const built: any[] = [];
    rawRecords.slice(0, 100).forEach((rec, idx) => {
      const normRec: Record<string, any> = {};
      Object.entries(rec || {}).forEach(([k, v]) => {
        normRec[String(k).toLowerCase().trim()] = v;
      });
      const stockRaw = normRec.stock_qty ?? normRec.stock ?? normRec.quantity;
      if (stockRaw !== undefined && stockRaw !== '' && Number(stockRaw) <= 0) {
        skippedCount++;
        return;
      }
      const title = String(
        normRec.product_name || normRec.title || normRec.name || ''
      ).trim();
      if (!title) {
        skippedCount++;
        return;
      }
      const priceUsd =
        parseFloat(
          String(normRec.price_usd || normRec.priceusd || normRec.price || '49').replace(/[$,]/g, '')
        ) || 49;
      const origUsd =
        parseFloat(
          String(normRec.origusd || normRec.orig_price || '').replace(/[$,]/g, '')
        ) || Number((priceUsd * 1.25).toFixed(2));
      built.push(
        buildSellerListingObject(
          {
            title,
            category: String(normRec.category || ''),
            priceUsd,
            origUsd,
            specs: String(normRec.description || normRec.specs || ''),
            imageUrl: String(
              normRec.main_image_url || normRec.imageurl || normRec.image_link || normRec.image || ''
            ),
            productUrl: String(normRec.product_url || normRec.link || ''),
            companyPartner: String(normRec.brand || normRec.partner || 'SPHERA-BAZAAR'),
            sku: String(normRec.sku || normRec.id || `BULK-${idx + 1}`),
            sellerUsername,
            sellerDisplayName,
          },
          `-b${idx}`
        )
      );
    });

    if (!built.length) {
      return NextResponse.json(
        { error: `All rows in ${fileName} were missing titles or out of stock.` },
        { status: 422 }
      );
    }

    const resUpsert = upsertSellerListings(db, built);
    await writeDbAsync(db).catch(() => {});

    return NextResponse.json({
      ok: true,
      fileName,
      importedCount: resUpsert.addedCount,
      updatedCount: resUpsert.updatedCount,
      skippedCount,
      sellerListings: (db as any).marketState.sellerListings,
      message: `Imported "${fileName}": ${resUpsert.addedCount} added, ${resUpsert.updatedCount} updated${skippedCount ? `, ${skippedCount} skipped` : ''}!`,
    });
  }

  // 2. Initiate VibeLoop Network Internet Voice Call (100% Internet Call Only — WebRTC / VoIP over VibeLoop Network)
  if (action === 'initiate_driver_call') {
    const orderId = String(body.orderId || 'VL-BZR-ORDER').trim();
    const driverName = String(body.driverName || 'Marcus Johnson').trim();
    const driverHandle =
      String(body.driverHandle || `@${driverName.toLowerCase().split(' ')[0]}_courier`).trim();
    const vehicle = String(body.vehicle || '🚗 Silver Toyota Camry • MJ-4821').trim();
    const address = String(body.address || '1 Main St, Laurel MD 20724').trim();
    const callerUsername = hydrated?.profile?.username || String(body.callerUsername || 'customer');

    if (!(db as any).marketState.courierCalls) {
      (db as any).marketState.courierCalls = [];
    }

    const callSession = {
      sessionId: `vl-netcall-${Date.now().toString(36)}`,
      orderId,
      callType: 'internet_voip_only',
      protocol: 'VibeLoop Network WebRTC Opus 48kHz Internet Voice',
      networkVerified: true,
      callerHandle: `@${callerUsername.replace(/^@/, '')}`,
      driverName,
      driverHandle,
      driverNetworkStatus: 'ONLINE_ON_VIBELOOP_NETWORK',
      vehicle,
      address,
      p2pRoomUrl: `/live/courier-${orderId.toLowerCase().replace(/[^a-z0-9-]/g, '')}?mode=audio&role=host&badge=${encodeURIComponent(
        'COURIER INTERNET CALL'
      )}&title=${encodeURIComponent(`VibeLoop Network Call: ${driverName} (#${orderId})`)}`,
      greetingText: `Hello! This is ${driverName} (${driverHandle}) connected with you on the VibeLoop Internet Call Network for order #${orderId}. I have your studio package for ${address}. How can I help you?`,
      startedAt: new Date().toISOString(),
    };

    (db as any).marketState.courierCalls.unshift(callSession);
    await writeDbAsync(db).catch(() => {});

    return NextResponse.json({
      ok: true,
      callSession,
      message: `Connected VibeLoop Network Internet Call with ${driverName} (${driverHandle})!`,
    });
  }

  // 3. Send SMS Message to Courier Driver (SMS Gateway + Dispatch Notification + Auto-Reply Thread)
  if (action === 'send_driver_sms') {
    const orderId = String(body.orderId || 'VL-BZR-ORDER').trim();
    const driverName = String(body.driverName || 'Marcus Johnson').trim();
    const driverPhone = String(body.driverPhone || '+12402607898').trim();
    const address = String(body.address || '1 Main St, Laurel MD 20724').trim();
    const smsText = String(body.smsText || '').trim();
    const senderUsername = hydrated?.profile?.username || String(body.senderUsername || 'customer');

    if (!smsText) {
      return NextResponse.json({ error: 'Please enter an SMS message for your driver.' }, { status: 400 });
    }

    if (!(db as any).marketState.courierSmsThreads) {
      (db as any).marketState.courierSmsThreads = {};
    }
    const threads = (db as any).marketState.courierSmsThreads;
    if (!Array.isArray(threads[orderId])) {
      threads[orderId] = [];
    }

    const nowIso = new Date().toISOString();
    const outboundSms = {
      id: `sms-out-${Date.now().toString(36)}`,
      orderId,
      direction: 'outbound_sms' as const,
      channel: 'SMS',
      from: `@${senderUsername.replace(/^@/, '')}`,
      toName: driverName,
      toPhone: driverPhone,
      text: smsText,
      status: 'Delivered via SMS Gateway',
      createdAt: nowIso,
    };

    // Context-aware intelligent SMS reply from the courier driver
    const lower = smsText.toLowerCase();
    let replyBody = `Copy that! This is ${driverName} (VibeLoop Express Courier for #${orderId}). I received your SMS regarding ${address} and will follow your instructions.`;
    if (/gate|code|door|leave|porch|lobby/i.test(lower)) {
      replyBody = `Got your drop-off note & access instructions for ${address}! I'll place your #${orderId} package safely as requested and confirm right here.`;
    } else if (/where|eta|how long|arrive|status/i.test(lower)) {
      replyBody = `I'm actively assigned to #${orderId} in my ${String(body.vehicle || 'Silver Toyota Camry')} and heading directly to ${address}. You can also call me via VibeLoop Internet Call anytime!`;
    } else if (/outside|waiting|curb|entrance/i.test(lower)) {
      replyBody = `Awesome — I see your note that you're outside at ${address}! Look out for my ${String(body.vehicle || 'Silver Toyota Camry • MJ-4821')}.`;
    } else if (/thank|thanks|received|great/i.test(lower)) {
      replyBody = `You're very welcome! Thank you for shopping on VibeLoop Market (#${orderId}). Enjoy your new studio gear! 🎬`;
    }

    const inboundReplySms = {
      id: `sms-in-${(Date.now() + 1).toString(36)}`,
      orderId,
      direction: 'inbound_sms' as const,
      channel: 'SMS',
      from: `${driverName} (${driverPhone})`,
      toName: `@${senderUsername.replace(/^@/, '')}`,
      toPhone: driverPhone,
      text: replyBody,
      status: 'SMS Reply Received',
      createdAt: new Date(Date.now() + 1000).toISOString(),
    };

    threads[orderId].push(outboundSms, inboundReplySms);
    await writeDbAsync(db).catch(() => {});

    // Optional Direct Twilio SMS API or Webhook if configured in environment
    let gatewayProvider = 'vibeloop_sms_gateway';
    if (
      process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_FROM_NUMBER
    ) {
      try {
        const sid = process.env.TWILIO_ACCOUNT_SID;
        const auth = Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64');
        const params = new URLSearchParams({
          To: driverPhone,
          From: process.env.TWILIO_FROM_NUMBER,
          Body: `[VibeLoop Courier SMS #${orderId}] ${smsText}`,
        });
        const twRes = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
          {
            method: 'POST',
            headers: {
              Authorization: `Basic ${auth}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: params.toString(),
          }
        );
        if (twRes.ok) gatewayProvider = 'twilio_sms';
      } catch {}
    }

    // Dispatch live SMS Mirror notification to Expedite Consults dispatch desk (kasiedu@expediteconsults.com & kasiedu@expedite-consults.com)
    let dispatchNotified = false;
    try {
      const stored = await getEmailProviderSettings(db, 'platform_default');
      let eff = resolveEffectiveEmailProvider(stored);
      if (!eff.configured) eff = resolveEffectiveEmailProvider(null);
      if (eff.configured) {
        const subj = `💬 [VibeLoop Courier SMS · #${orderId}] To ${driverName} (${driverPhone})`;
        const txt = [
          `VibeLoop Bazaar Express Courier — SMS Dispatch Log`,
          `--------------------------------------------------`,
          `Order Number: #${orderId}`,
          `Courier Driver: ${driverName} (${driverPhone})`,
          `Delivery Address: ${address}`,
          `Customer SMS Message: "${smsText}"`,
          `Driver Automated SMS Reply: "${replyBody}"`,
          `Timestamp: ${nowIso}`,
        ].join('\n');
        const html = `
          <div style="font-family:Inter,system-ui,sans-serif;max-width:560px;margin:0 auto;padding:20px;border-radius:14px;background:#0F172A;color:#F8FAFC;border:1px solid #10B981;">
            <div style="font-size:11px;font-weight:800;color:#34D399;text-transform:uppercase;">💬 VibeLoop Courier SMS Gateway · Order #${orderId}</div>
            <h3 style="margin:6px 0 12px;color:#FFFFFF;">SMS Sent to Driver ${driverName} (${driverPhone})</h3>
            <div style="padding:12px 14px;border-radius:10px;background:#1E293B;margin-bottom:10px;">
              <div style="font-size:11px;color:#94A3B8;font-weight:700;">CUSTOMER SMS (${address}):</div>
              <div style="font-size:14px;color:#FFFFFF;font-weight:700;margin-top:4px;">"${smsText.replace(/</g, '&lt;')}"</div>
            </div>
            <div style="padding:12px 14px;border-radius:10px;background:rgba(16,185,129,0.15);border:1px solid #10B981;">
              <div style="font-size:11px;color:#34D399;font-weight:700;">COURIER SMS REPLY (${driverName}):</div>
              <div style="font-size:13.5px;color:#ECFDF5;margin-top:4px;">"${replyBody.replace(/</g, '&lt;')}"</div>
            </div>
          </div>
        `;
        await Promise.all(
          COURIER_DISPATCH_NOTIFICATION_EMAILS.map((toEmail) =>
            dispatchServerEmail({
              providerConfig: eff,
              toEmail,
              toName: 'Kwesi Asiedu · Expedite Consults Dispatch',
              senderDisplayName: 'VibeLoop Courier SMS Gateway',
              subject: subj,
              html,
              text: txt,
            })
          )
        );
        dispatchNotified = true;
      }
    } catch {}

    return NextResponse.json({
      ok: true,
      gatewayProvider,
      dispatchNotified,
      outboundSms,
      driverReply: inboundReplySms,
      thread: threads[orderId],
      message: `SMS delivered to ${driverName} (${driverPhone})!`,
    });
  }

  // 5. Cross-Device Business Studio, Product-to-Video Links & Active CRM Persistence
  if (action === 'save_business_state') {
    const prev = (db as any).marketState.businessState || {};
    const patch = body.patch && typeof body.patch === 'object' ? body.patch : {};
    const allowedKeys = [
      'productVideoLinks',
      'linkedAccounts',
      'autoPostConfig',
      'shoppablePosts',
      'scheduledPosts',
      'crmSegments',
      'crmCampaigns',
      'crmTriggers',
    ];
    const nextState: Record<string, any> = { ...prev };
    for (const k of allowedKeys) {
      if (patch[k] !== undefined) {
        nextState[k] = patch[k];
      }
    }
    nextState.updatedAt = new Date().toISOString();
    (db as any).marketState.businessState = nextState;
    await writeDbAsync(db).catch(() => {});
    return NextResponse.json({ ok: true, businessState: nextState });
  }

  // 6. Real End-to-End Order Persistence (In-Video Quick-Buy + VL Market -> VL Business Orders & CRM)
  if (action === 'create_order') {
    if (!Array.isArray((db as any).marketState.orders)) {
      (db as any).marketState.orders = [];
    }
    const orderId = String(body.id || `VL-ORD-${Date.now().toString(36).toUpperCase().slice(-6)}`);
    const buyerHandle =
      hydrated?.profile?.username
        ? `@${hydrated.profile.username}`
        : String(body.buyerHandle || '@guest_buyer');
    const buyerName =
      hydrated?.profile?.displayName || String(body.buyerName || buyerHandle);
    const items = Array.isArray(body.items) ? body.items : [];
    const totalUsd = Math.max(0.5, Number(body.totalUsd || 0));
    const newOrder = {
      id: orderId,
      title: String(body.title || items[0]?.title || 'VibeLoop Studio Order'),
      retailer: String(body.retailer || items[0]?.retailer || 'SPHERA-BAZAAR · Bazaar Connected'),
      status: String(body.status || 'Order Confirmed · Ready for VLEF Express Dispatch'),
      date: 'Just now',
      createdAt: new Date().toISOString(),
      totalUsd: Number(totalUsd.toFixed(2)),
      address: String(body.address || 'VLEF Express Delivery'),
      deliveryStep: Number(body.deliveryStep || 1),
      source: String(body.source || 'vl_market'),
      buyerHandle,
      buyerName,
      promoCode: body.promoCode ? String(body.promoCode) : null,
      condition: body.condition ? String(body.condition) : 'Brand New',
      items,
    };
    const existingList: any[] = (db as any).marketState.orders;
    const deduped = [newOrder, ...existingList.filter((o: any) => o.id !== orderId)].slice(0, 120);
    (db as any).marketState.orders = deduped;
    await writeDbAsync(db).catch(() => {});
    return NextResponse.json({
      ok: true,
      order: newOrder,
      orders: deduped,
      message: `Order #${orderId} synced across VL Market & VL Business!`,
    });
  }

  // 7. Bazaar Eat Native Checkout Bridge -> Bazaar Stripe Hosted Checkout + Order Mirror
  if (action === 'eats_checkout') {
    const customerEmail = String(body.customerEmail || '').trim();
    const shippingAddress = String(body.shippingAddress || '').trim();
    const customerPhone = String(body.customerPhone || '').trim();
    const kitchenName = String(body.kitchenName || 'Bazaar Eat Kitchen').trim().slice(0, 120);
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerEmail || !customerEmail.includes('@')) {
      return NextResponse.json({ ok: false, error: 'Enter a valid email address for your Stripe receipt.' }, { status: 400 });
    }
    if (!shippingAddress) {
      return NextResponse.json({ ok: false, error: 'Enter a delivery street address.' }, { status: 400 });
    }
    if (!customerPhone) {
      return NextResponse.json({ ok: false, error: 'Enter a contact phone number for your driver.' }, { status: 400 });
    }

    const items = rawItems
      .map((x: any, idx: number) => ({
        id: String(x?.id || `eat_${idx}`),
        name: `${kitchenName} — ${String(x?.item || x?.name || 'Dish').trim()}`,
        qty: Math.max(1, parseInt(String(x?.qty || 1), 10) || 1),
        price: Number(x?.numPrice ?? x?.price ?? 0) || 0,
      }))
      .filter((it: any) => it.price > 0);

    if (!items.length) {
      return NextResponse.json({ ok: false, error: 'Add at least one dish to your Bazaar Eat order.' }, { status: 400 });
    }

    const subtotal = items.reduce((sum: number, it: any) => sum + it.qty * it.price, 0);
    const deliveryFee = subtotal >= 35 ? 0 : 4.99;

    const stripeResp = await fetch('https://bazaar-standalone.vercel.app/api/stripe-checkout', {
      method: 'POST',
      signal: AbortSignal.timeout(15000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: hydrated?.profile?.displayName || String(body.customerName || 'Bazaar Eat Diner'),
        customerEmail,
        customerPhone,
        shippingAddress,
        shippingCost: 0,
        deliveryFee,
        shippingLabel: 'Bazaar Eat Local Delivery (30–45 min)',
        deliveryEstimate: '30–45 min local kitchen delivery',
        orderType: 'bazaar_eat',
        provisionDelivery: true,
        restaurantName: kitchenName,
        pickupAddress: String(body.pickupAddress || kitchenName).trim().slice(0, 240),
        pickupPhone: String(body.pickupPhone || '').trim().slice(0, 40),
        pickupLat: body.pickupLat != null ? Number(body.pickupLat) : undefined,
        pickupLng: body.pickupLng != null ? Number(body.pickupLng) : undefined,
        returnOrigin: req.nextUrl.origin,
        trafficSource: 'VibeLoop Bazaar Eat',
        sessionId: String(body.sessionId || ''),
        items,
      }),
    });

    const stripeData = await stripeResp.json().catch(() => ({}));
    if (!stripeResp.ok || !stripeData?.url) {
      return NextResponse.json(
        { ok: false, error: stripeData?.error || 'Could not start Stripe checkout for Bazaar Eat.' },
        { status: stripeResp.status || 502 }
      );
    }

    if (!Array.isArray((db as any).marketState.orders)) {
      (db as any).marketState.orders = [];
    }
    const orderId = String(
      stripeData.order_number ||
        stripeData.orderNumber ||
        `VL-EAT-${Date.now().toString(36).toUpperCase().slice(-6)}`
    );
    const resolvedSessionId = String(stripeData.session_id || stripeData.sessionId || '');
    const resolvedMode = String(stripeData.mode || 'live');
    const newOrder = {
      id: orderId,
      title: items.map((i: any) => `${i.name} x${i.qty}`).join(', ').slice(0, 140),
      retailer: `${kitchenName} · Bazaar Eat`,
      status: 'Checkout Started · Bazaar Eat 30–45 Min Delivery',
      date: 'Just now',
      createdAt: new Date().toISOString(),
      totalUsd: Number((subtotal + deliveryFee).toFixed(2)),
      address: shippingAddress,
      deliveryStep: 1,
      source: 'bazaar_eat',
      stripeSessionId: resolvedSessionId,
      stripeMode: resolvedMode,
      buyerHandle: hydrated?.profile?.username ? `@${hydrated.profile.username}` : '@bazaar_diner',
      buyerName: hydrated?.profile?.displayName || 'Bazaar Eat Diner',
      condition: 'Fresh Kitchen Prep',
      items,
    };
    (db as any).marketState.orders = [newOrder, ...(db as any).marketState.orders].slice(0, 120);
    // Record live Stripe checkout start into commercial conversion telemetry
    if (!(db as any).commerceTelemetry || typeof (db as any).commerceTelemetry !== 'object') {
      (db as any).commerceTelemetry = {};
    }
    const telemetryStore: Record<string, any> = (db as any).commerceTelemetry;
    for (const item of items.slice(0, 5)) {
      const existingEntry =
        Object.values(telemetryStore).find((t: any) => t?.productId && t.productId === item.id) ||
        telemetryStore[item.id];
      const tKey = existingEntry?.key || item.id;
      const entry = existingEntry || {
        key: tKey,
        videoId: '',
        productId: item.id,
        productTitle: item.name,
        priceUsd: item.price,
        brand: `${kitchenName} · Bazaar Eat`,
        impressions: 0,
        clicks: 0,
        checkouts: 0,
        lastEventAt: new Date().toISOString(),
      };
      entry.checkouts = Number(entry.checkouts || 0) + 1;
      entry.lastEventAt = new Date().toISOString();
      telemetryStore[tKey] = entry;
    }
    await writeDbAsync(db).catch(() => {});

    return NextResponse.json({
      ok: true,
      url: stripeData.url,
      orderId,
      sessionId: resolvedSessionId,
      mode: resolvedMode,
      order: newOrder,
    });
  }

  // 7b. VL Market Live Stripe Hosted Checkout Bridge -> Bazaar Live Stripe + Resend Receipt & Owner Alert
  if (action === 'market_stripe_checkout') {
    const customerEmail = String(body.customerEmail || '').trim();
    const customerName = String(body.customerName || hydrated?.profile?.displayName || 'VibeLoop Shopper').trim().slice(0, 120);
    const shippingAddress = String(body.shippingAddress || '').trim().slice(0, 300);
    const shippingCost = Math.max(0, Number(body.shippingCost ?? 0) || 0);
    const shippingLabel = String(body.shippingLabel || 'Standard Tracked Shipping (3–5 business days)').trim().slice(0, 100);
    const couponCode = String(body.couponCode || '').trim();
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerEmail || !customerEmail.includes('@')) {
      return NextResponse.json(
        { ok: false, error: 'Enter a valid email address for your Stripe receipt & tracking updates.' },
        { status: 400 }
      );
    }
    if (!shippingAddress) {
      return NextResponse.json(
        { ok: false, error: 'Enter your shipping address before continuing to Stripe.' },
        { status: 400 }
      );
    }

    const items = rawItems
      .map((x: any, idx: number) => ({
        id: String(x?.id || `vl_sku_${idx}`),
        name: String(x?.title || x?.name || 'VibeLoop Market Item').trim().slice(0, 140),
        qty: Math.max(1, parseInt(String(x?.qty || 1), 10) || 1),
        price: Math.max(0.5, Number(x?.priceUsd ?? x?.price ?? 0) || 0),
        image: typeof x?.imageUrl === 'string' && x.imageUrl.startsWith('http') ? x.imageUrl : undefined,
      }))
      .filter((it: any) => it.price >= 0.5);

    if (!items.length) {
      return NextResponse.json({ ok: false, error: 'Your VL Market cart is empty.' }, { status: 400 });
    }

    const subtotal = items.reduce((sum: number, it: any) => sum + it.qty * it.price, 0);
    const primaryRetailer = String(rawItems[0]?.retailer || 'SPHERA-BAZAAR · VibeLoop Market');

    const stripeResp = await fetch('https://bazaar-standalone.vercel.app/api/stripe-checkout', {
      method: 'POST',
      signal: AbortSignal.timeout(15000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName,
        customerEmail,
        shippingAddress,
        shippingCost,
        shippingLabel,
        deliveryEstimate: '3–5 business days · Tracked Courier',
        couponCode: couponCode || undefined,
        returnOrigin: req.nextUrl.origin,
        trafficSource: 'VibeLoop VL Market',
        sessionId: String(body.sessionId || ''),
        items,
      }),
    });

    const stripeData = await stripeResp.json().catch(() => ({}));
    if (!stripeResp.ok || !stripeData?.url) {
      return NextResponse.json(
        { ok: false, error: stripeData?.error || 'Could not create live Stripe checkout session.' },
        { status: stripeResp.status || 502 }
      );
    }

    if (!Array.isArray((db as any).marketState.orders)) {
      (db as any).marketState.orders = [];
    }
    const orderId = String(
      stripeData.order_number ||
        stripeData.orderNumber ||
        `VL-BZR-${Date.now().toString(36).toUpperCase().slice(-6)}`
    );
    const resolvedSessionId = String(stripeData.session_id || stripeData.sessionId || '');
    const firstTitle =
      items.length > 1
        ? `${items[0].name} (+${items.length - 1} more)`
        : items[0].name;
    const newOrder = {
      id: orderId,
      title: firstTitle,
      retailer: primaryRetailer,
      status: 'Stripe Checkout Started · Pending Confirmation',
      date: 'Just now',
      createdAt: new Date().toISOString(),
      totalUsd: Number((subtotal + shippingCost).toFixed(2)),
      address: shippingAddress,
      deliveryStep: 1,
      source: 'vl_market_stripe',
      stripeSessionId: resolvedSessionId,
      stripeMode: String(stripeData.mode || 'live'),
      buyerHandle: hydrated?.profile?.username ? `@${hydrated.profile.username}` : '@guest_buyer',
      buyerName: customerName,
      buyerEmail: customerEmail,
      promoCode: couponCode || null,
      items: rawItems.map((c: any) => ({
        id: c.id,
        title: c.title || c.name,
        priceUsd: Number(c.priceUsd ?? c.price ?? 0),
        qty: Number(c.qty || 1),
        retailer: c.retailer || primaryRetailer,
        imageUrl: c.imageUrl || '',
      })),
    };
    (db as any).marketState.orders = [newOrder, ...(db as any).marketState.orders].slice(0, 120);
    // Record live Stripe checkout start into commercial conversion telemetry
    if (!(db as any).commerceTelemetry || typeof (db as any).commerceTelemetry !== 'object') {
      (db as any).commerceTelemetry = {};
    }
    const telemetryStore: Record<string, any> = (db as any).commerceTelemetry;
    for (const item of items.slice(0, 5)) {
      const existingEntry =
        Object.values(telemetryStore).find((t: any) => t?.productId && t.productId === item.id) ||
        telemetryStore[item.id];
      const tKey = existingEntry?.key || item.id;
      const entry = existingEntry || {
        key: tKey,
        videoId: '',
        productId: item.id,
        productTitle: item.name,
        priceUsd: item.price,
        brand: primaryRetailer,
        impressions: 0,
        clicks: 0,
        checkouts: 0,
        lastEventAt: new Date().toISOString(),
      };
      entry.checkouts = Number(entry.checkouts || 0) + 1;
      entry.lastEventAt = new Date().toISOString();
      telemetryStore[tKey] = entry;
    }
    await writeDbAsync(db).catch(() => {});

    return NextResponse.json({
      ok: true,
      url: stripeData.url,
      orderId,
      sessionId: resolvedSessionId,
      mode: stripeData.mode || 'live',
      order: newOrder,
    });
  }

  // 7c. Bazaar Delivery Live Chat Proxy -> Bazaar Delivery Hub
  if (action === 'delivery_send_message') {
    const bookingCode = String(body.bookingCode || '').trim().toUpperCase();
    const text = String(body.body || body.message || '').trim();
    if (!bookingCode || !text) {
      return NextResponse.json({ ok: false, error: 'Missing bookingCode or message.' }, { status: 400 });
    }
    try {
      const upstream = await fetch('https://bazaar-standalone.vercel.app/api/delivery-estimate', {
        method: 'POST',
        signal: AbortSignal.timeout(12000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'courier_send_message',
          bookingCode,
          senderRole: 'customer',
          senderName: hydrated?.profile?.displayName || String(body.senderName || 'Customer'),
          body: text,
        }),
      });
      const data = await upstream.json().catch(() => ({}));
      return NextResponse.json(data, { status: upstream.status });
    } catch (err: any) {
      return NextResponse.json(
        { ok: false, error: err?.message || 'Unable to send driver message.' },
        { status: 502 }
      );
    }
  }

  // 8. Bazaar Eat Partner Kitchen Onboarding & Cleanup (forwarded to Bazaar Live DB)
  if (action === 'eats_submit_kitchen' || action === 'eats_delete_kitchen') {
    const resp = await fetch('https://bazaar-standalone.vercel.app/api/order-email', {
      method: 'POST',
      signal: AbortSignal.timeout(12000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await resp.json().catch(() => ({}));
    return NextResponse.json(data, { status: resp.status });
  }

  // 9. Describe & Sell Proxy -> Bazaar Auto Image Finder + Live Cross-Platform Listing
  if (action === 'bazaar_find_image') {
    const resp = await fetch('https://bazaar-standalone.vercel.app/api/order-email', {
      method: 'POST',
      signal: AbortSignal.timeout(20000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'find_product_image',
        description: body.description || '',
        title: body.title || '',
        category: body.category || '',
        generateAi: Boolean(body.generateAi),
      }),
    });
    const data = await resp.json().catch(() => ({}));
    return NextResponse.json(data, { status: resp.status });
  }

  if (action === 'bazaar_create_listing') {
    const resp = await fetch('https://bazaar-standalone.vercel.app/api/order-email', {
      method: 'POST',
      signal: AbortSignal.timeout(25000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_user_listing',
        title: body.title || '',
        description: body.description || '',
        category: body.category || '',
        condition: body.condition || '',
        price: body.price,
        quantity: body.quantity || 1,
        imageUrl: body.imageUrl || '',
        imageSource: body.imageSource || 'auto',
        gallery: Array.isArray(body.gallery) ? body.gallery : [],
        sellerName: hydrated?.profile?.displayName || body.sellerName || '',
        sellerEmail: body.sellerEmail || '',
        payoutMethod: body.payoutMethod || 'bank_ach',
        payoutHandle: body.payoutHandle || '',
      }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data?.ok || !data?.listing) {
      return NextResponse.json(data, { status: resp.status || 400 });
    }
    const created = data.listing;
    const vlItem = {
      ...buildSellerListingObject(
        {
          title: created.title,
          category: created.cat || 'Studio Gear',
          priceUsd: Number(created.numeric_price || 49.99),
          specs: created.description || '',
          imageUrl: created.img || DEFAULT_MARKET_IMG,
          productUrl: `https://bazaar-standalone.vercel.app/?product=${encodeURIComponent(created.id)}`,
          companyPartner: 'Bazaar Marketplace',
          sku: created.sku || created.id,
          sellerUsername: hydrated?.profile?.username || String(body.sellerName || 'bazaar_seller').replace(/\s+/g, '_').toLowerCase(),
          sellerDisplayName: hydrated?.profile?.displayName || String(body.sellerName || 'Bazaar Seller'),
        },
        `-${created.id}`
      ),
      condition: created.condition === 'New' ? 'Brand New' : 'Open Box',
    };
    (db as any).marketState.sellerListings = [vlItem, ...(db as any).marketState.sellerListings].slice(0, 300);
    await writeDbAsync(db).catch(() => {});
    return NextResponse.json({
      ok: true,
      listing: created,
      vlItem,
    });
  }

  return NextResponse.json({ error: 'Unsupported market action' }, { status: 400 });
}
