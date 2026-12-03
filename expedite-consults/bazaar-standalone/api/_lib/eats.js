// Shared Bazaar Eat partner kitchens & menu catalog helper (used by Bazaar Eat API + VibeLoop).
const crypto = require('crypto');
const { neon } = require('@neondatabase/serverless');

globalThis._bzrEatMem = globalThis._bzrEatMem || [];

function _getDbUrl() {
  return String(process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
}

function _getSql() {
  if (!globalThis._bzrNeonSql) {
    const url = _getDbUrl();
    if (!url) return null;
    globalThis._bzrNeonSql = neon(url);
  }
  return globalThis._bzrNeonSql;
}

const RAW_EAT_KITCHENS = [
  {
    name: 'Jolloff Etcetera — Silver Spring',
    lat: 39.0398, lng: -77.0072,
    zip: ['20910', '20902', '20903', '20904', '20905', '20906'],
    address: '11237 New Hampshire Ave, Silver Spring, MD',
    cuisine: 'Nigerian / West African', type: 'african', rating: 4.8,
    time: '25–40 min', min: '$0', phone: '301-000-0000',
    orderUrl: 'https://weborder.swipeby.net/jolloffetcetera/app/home',
    img: '🍛', verified: true,
    menu: [
      { item: 'Party Jollof Rice', price: '$14', img: 'https://images.unsplash.com/photo-1633338050328-64af7862d00e?w=400&q=80', desc: 'Smoky Nigerian party-style jollof with your choice of protein' },
      { item: 'Egusi Soup + Pounded Yam', price: '$18', img: 'https://images.unsplash.com/photo-1608500218890-c4f9de9fb1f9?w=400&q=80', desc: 'Ground melon seed soup cooked with assorted meat' },
      { item: 'Suya Platter', price: '$16', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=80', desc: 'Spiced grilled beef skewers with suya spice & onions' },
      { item: 'Pepper Soup (Goat)', price: '$15', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400&q=80', desc: 'Light peppery broth with goat meat & traditional spices' },
      { item: 'Fried Plantains', price: '$6', img: 'https://images.unsplash.com/photo-1599490659213-e2b9527bd87b?w=400&q=80', desc: 'Sweet ripe plantains, deep-fried to golden perfection' }
    ]
  },
  {
    name: 'Jolloff Etcetera — Washington DC',
    lat: 38.9171, lng: -76.9993,
    zip: ['20001', '20002', '20003', '20004', '20005', '20009', '20010', '20011'],
    address: '2000 5th St NE, Washington, DC',
    cuisine: 'Nigerian / West African', type: 'african', rating: 4.8,
    time: '20–35 min', min: '$0', phone: '202-000-0000',
    orderUrl: 'https://weborder.swipeby.net/jolloffetceterawashington/app/home',
    img: '🍛', verified: true,
    menu: [
      { item: 'Party Jollof Rice', price: '$14', img: 'https://images.unsplash.com/photo-1633338050328-64af7862d00e?w=400&q=80', desc: 'Smoky Nigerian party-style jollof with your choice of protein' },
      { item: 'Egusi Soup + Eba', price: '$18', img: 'https://images.unsplash.com/photo-1608500218890-c4f9de9fb1f9?w=400&q=80', desc: 'Ground melon seed soup with cassava eba' },
      { item: 'Suya Platter', price: '$16', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=80', desc: 'Spiced grilled skewers with suya pepper blend' },
      { item: 'Puff Puff', price: '$5', img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80', desc: 'Sweet West African fried dough balls' }
    ]
  },
  {
    name: 'Jolloff Etcetera — Hyattsville',
    lat: 38.9493, lng: -76.8851,
    zip: ['20781', '20782', '20783', '20784', '20785'],
    address: '7463 Annapolis Rd, Landover Hills, MD',
    cuisine: 'Nigerian / West African', type: 'african', rating: 4.7,
    time: '25–40 min', min: '$0', phone: '301-000-0001',
    orderUrl: 'https://weborder.swipeby.net/jolloffetceteraowingmills1/app/home',
    img: '🍛', verified: true,
    menu: [
      { item: 'Party Jollof Rice', price: '$14', img: 'https://images.unsplash.com/photo-1633338050328-64af7862d00e?w=400&q=80', desc: 'Smoky jollof with choice of protein' },
      { item: 'Egusi Soup', price: '$18', img: 'https://images.unsplash.com/photo-1608500218890-c4f9de9fb1f9?w=400&q=80', desc: 'Traditional egusi with assorted meats' },
      { item: 'Suya', price: '$16', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=80', desc: 'Grilled beef suya skewers' }
    ]
  },
  {
    name: 'Pleroma Cuisine',
    lat: 39.0993, lng: -76.8483,
    zip: ['20707', '20708', '20706', '20770', '20771'],
    address: '952 4th Street, Laurel, MD 20707',
    cuisine: 'Nigerian / Cameroonian Fusion', type: 'african', rating: 4.9,
    time: '30–45 min', min: '$15', phone: '(240) 701-5854',
    orderUrl: 'https://www.pleromacuisine.net/shop/online-menu/BIHHK5N6DSADNRFLJZ7TVE54',
    img: '🥘', verified: true,
    menu: [
      { item: 'Achu (Cameroonian)', price: '$22', img: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400&q=80', desc: 'Traditional Cameroonian yellow soup with cocoyam fufu' },
      { item: 'Spicy Goat', price: '$24', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=80', desc: 'Slow-cooked spicy goat meat — rich bold flavors' },
      { item: 'Lamb Chops', price: '$28', img: 'https://images.unsplash.com/photo-1599490659213-e2b9527bd87b?w=400&q=80', desc: 'Grilled lamb chops with African herb seasoning' },
      { item: 'Lunch Special — Jollof Rice + Chicken Wings + Plantains', price: '$15', img: 'https://images.unsplash.com/photo-1633338050328-64af7862d00e?w=400&q=80', desc: 'Tue–Fri 12–3PM only' },
      { item: 'Pepper Soup', price: '$18', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400&q=80', desc: 'Traditional pepper soup with choice of meat' }
    ]
  },
  {
    name: 'Little Lagos',
    lat: 33.8606, lng: -84.3070,
    zip: ['30345', '30341', '30329', '30306', '30324', '30319'],
    address: '3979 Buford Hwy Suite 112, Atlanta, GA 30345',
    cuisine: "ATL's #1 Nigerian Restaurant", type: 'african', rating: 4.8,
    time: '25–40 min', min: '$12', phone: '(404) 835-2465',
    orderUrl: 'https://littlelagosatl.com/order/',
    img: '🍲', verified: true,
    menu: [
      { item: 'Jollof Rice', price: '$14', img: 'https://images.unsplash.com/photo-1633338050328-64af7862d00e?w=400&q=80', desc: 'Classic Nigerian party jollof rice with choice of protein' },
      { item: 'Egusi Soup', price: '$17', img: 'https://images.unsplash.com/photo-1608500218890-c4f9de9fb1f9?w=400&q=80', desc: 'Creamy egusi with assorted meats — served with swallow' },
      { item: 'Fried Salmon Bites', price: '$13', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400&q=80', desc: 'Crispy fried salmon with African spice rub' },
      { item: 'Chicken Stew', price: '$16', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=80', desc: 'Slow-cooked chicken in rich tomato & pepper stew' },
      { item: 'Goat Stew', price: '$19', img: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400&q=80', desc: 'Tender goat in rich Nigerian stew sauce' }
    ]
  },
  {
    name: 'Pass D Jollof',
    lat: 47.6001, lng: -122.3340,
    zip: ['98104', '98101', '98102', '98103', '98105', '98107', '98108', '98109'],
    address: '209 1st Ave S, Seattle, WA 98104',
    cuisine: 'Nigerian — All Halal', type: 'african', rating: 4.9,
    time: '20–35 min', min: '$0', phone: 'Contact via website',
    orderUrl: 'https://order.toasttab.com/online/pass-d-jollof-pioneer-square',
    img: '🫕', verified: true,
    menu: [
      { item: 'Signature Jollof Rice', price: '$15', img: 'https://images.unsplash.com/photo-1633338050328-64af7862d00e?w=400&q=80', desc: 'Authentic Nigerian jollof — slow-cooked in tomato & pepper sauce' },
      { item: 'Nigerian Stew', price: '$17', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400&q=80', desc: 'Rich tomato-based stew with your choice of Halal protein' },
      { item: 'Pepper Soup', price: '$14', img: 'https://images.unsplash.com/photo-1605197788044-8f4541de3f57?w=400&q=80', desc: 'Spicy aromatic broth with West African spices' },
      { item: 'Puff Puff', price: '$6', img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80', desc: 'Nigerian fried dough — sweet & pillowy' },
      { item: 'Catering Platter (feeds 10)', price: '$120', img: 'https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?w=400&q=80', desc: 'Full catering spread — order ahead via Toast' }
    ]
  },
  {
    name: 'Paradiz African Restaurant',
    lat: 36.2768, lng: -86.6789,
    zip: ['37115', '37072', '37076', '37066', '37013'],
    address: '1613 Comanche Run, Madison, TN 37115',
    cuisine: 'Pan-African / Nigerian', type: 'african', rating: 4.7,
    time: '30–45 min', min: '$12', phone: '(615) 602-4824',
    orderUrl: 'https://www.paradizafricanrestaurant.com/uvqdm3m5/paradiz-african-restaurant-madison-37115/order-online',
    img: '🍽️', verified: true,
    menu: [
      { item: 'Jollof Rice', price: '$13', img: 'https://images.unsplash.com/photo-1633338050328-64af7862d00e?w=400&q=80', desc: 'Rich Nigerian jollof with seasoned protein' },
      { item: 'Egusi Soup', price: '$16', img: 'https://images.unsplash.com/photo-1608500218890-c4f9de9fb1f9?w=400&q=80', desc: 'Ground melon seed soup — traditional & hearty' },
      { item: 'Suya', price: '$14', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=80', desc: 'Spiced skewered meat with suya pepper blend' },
      { item: 'Curry Chicken', price: '$15', img: 'https://images.unsplash.com/photo-1625943553852-781c6dd46faa?w=400&q=80', desc: 'African-spiced curry chicken with rice' },
      { item: 'Grilled Tilapia', price: '$18', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400&q=80', desc: 'Whole grilled tilapia with pepper sauce' }
    ]
  },
  {
    name: 'Jolloff Etcetera — Owings Mills',
    lat: 39.4310, lng: -76.7833,
    zip: ['21117', '21133', '21244', '21207', '21208'],
    address: '11316 Reisterstown Rd, Owings Mills, MD',
    cuisine: 'Nigerian / West African', type: 'african', rating: 4.8,
    time: '25–40 min', min: '$0', phone: '410-000-0000',
    orderUrl: 'https://weborder.swipeby.net/jolloffetceteraowingmills/app/home',
    img: '🍛', verified: true,
    menu: [
      { item: 'Party Jollof Rice', price: '$14', img: 'https://images.unsplash.com/photo-1633338050328-64af7862d00e?w=400&q=80', desc: 'Smoky Nigerian jollof with choice of protein' },
      { item: 'Egusi Soup + Fufu', price: '$18', img: 'https://images.unsplash.com/photo-1608500218890-c4f9de9fb1f9?w=400&q=80', desc: 'Creamy egusi with pounded yam or fufu' },
      { item: 'Suya Platter', price: '$16', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=80', desc: 'Grilled suya skewers — spicy & smoky' }
    ]
  },
  {
    name: 'Buka Restaurant',
    lat: 40.6828, lng: -73.9631,
    zip: ['11238', '11216', '11205', '11217', '10452', '10451', '10453', '10456', '10457', '10458', '10459', '10460'],
    address: '946 Fulton St, Brooklyn, NY 11238',
    cuisine: 'Nigerian / West African', type: 'african', rating: 4.7,
    time: '25–40 min', min: '$15', phone: '(718) 230-0172',
    orderUrl: 'https://www.bukanyc.com/order-online',
    img: '🍛', verified: true,
    menu: [
      { item: 'Jollof Rice', price: '$16', img: 'https://images.unsplash.com/photo-1633338050328-64af7862d00e?w=400&q=80', desc: "Smoky party jollof rice — NYC's best rated" },
      { item: 'Suya', price: '$18', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=80', desc: 'Charcoal-grilled beef suya with onions & spice' },
      { item: 'Egusi Soup', price: '$20', img: 'https://images.unsplash.com/photo-1608500218890-c4f9de9fb1f9?w=400&q=80', desc: 'Rich melon seed soup with assorted meats' },
      { item: 'Fried Plantain', price: '$8', img: 'https://images.unsplash.com/photo-1599490659213-e2b9527bd87b?w=400&q=80', desc: 'Sweet ripe plantains fried golden' }
    ]
  },
  {
    name: 'Finger Licking Bukateria',
    lat: 29.6744, lng: -95.5739,
    zip: ['77036', '77072', '77099', '77074', '77031', '77042', '77077'],
    address: '11210 Bissonnet St, Houston, TX 77099',
    cuisine: 'Nigerian / West African', type: 'african', rating: 4.6,
    time: '30–50 min', min: '$10', phone: '(832) 651-4802',
    orderUrl: 'https://www.toasttab.com/finger-licking-bukateria/v3',
    img: '🍛', verified: true,
    menu: [
      { item: 'Jollof Rice & Chicken', price: '$15', img: 'https://images.unsplash.com/photo-1633338050328-64af7862d00e?w=400&q=80', desc: 'Party-style jollof with grilled chicken' },
      { item: 'Pepper Soup', price: '$14', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400&q=80', desc: 'Spicy goat pepper soup with yam' },
      { item: 'Fried Rice', price: '$14', img: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400&q=80', desc: 'Nigerian party fried rice' },
      { item: 'Puff Puff', price: '$6', img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80', desc: 'Sweet fried dough balls — classic snack' }
    ]
  },
  {
    name: 'Demera Ethiopian Restaurant',
    lat: 41.9693, lng: -87.6596,
    zip: ['60660', '60640', '60613', '60626', '60625', '60618', '60614'],
    address: '4801 N Broadway, Chicago, IL 60640',
    cuisine: 'Ethiopian / Eritrean', type: 'ethiopian', rating: 4.7,
    time: '25–40 min', min: '$12', phone: '(773) 334-8787',
    orderUrl: 'https://www.demeraethiopian.com/order',
    img: '🫕', verified: true,
    menu: [
      { item: 'Doro Wot', price: '$18', img: 'https://images.unsplash.com/photo-1567749012296-bf62a9cee3cc?w=400&q=80', desc: 'Spicy chicken stew slow-cooked in berbere sauce' },
      { item: 'Kitfo (Ethiopian Tartare)', price: '$20', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=80', desc: 'Prime lean beef seasoned with mitmita & spiced butter' },
      { item: 'Veggie Combo (6 items)', price: '$16', img: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400&q=80', desc: 'Misir wot, gomen, shiro, lentils, collard & injera' },
      { item: 'Injera Bread (extra)', price: '$3', img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80', desc: 'Traditional fermented teff flatbread' }
    ]
  },
  {
    name: 'Dukem Ethiopian Restaurant',
    lat: 38.9170, lng: -77.0273,
    zip: ['20009', '20001', '20010', '20011', '20002', '20003', '20005'],
    address: '1114 U St NW, Washington, DC 20009',
    cuisine: 'Ethiopian', type: 'ethiopian', rating: 4.6,
    time: '20–35 min', min: '$10', phone: '(202) 667-8735',
    orderUrl: 'https://www.dukemrestaurant.com/menu',
    img: '🫕', verified: true,
    menu: [
      { item: 'Doro Wot', price: '$17', img: 'https://images.unsplash.com/photo-1567749012296-bf62a9cee3cc?w=400&q=80', desc: 'Slow-cooked chicken in berbere, eggs, & onion sauce' },
      { item: 'Yebeg Tibs (Lamb)', price: '$19', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=80', desc: 'Sautéed lamb cubes with jalapeño, onion & rosemary' },
      { item: 'Veggie Sampler', price: '$15', img: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400&q=80', desc: '5 veggie dishes served on fresh injera' },
      { item: 'Ethiopian Coffee Ceremony', price: '$8', img: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=400&q=80', desc: 'Traditional roasted & brewed Ethiopian coffee' }
    ]
  },
  {
    name: "Naomi's Garden Restaurant",
    lat: 25.8404, lng: -80.2072,
    zip: ['33127', '33137', '33150', '33142', '33136', '33132', '33128'],
    address: '650 NW 71st St, Miami, FL 33150',
    cuisine: 'Jamaican / Caribbean', type: 'caribbean', rating: 4.8,
    time: '25–40 min', min: '$10', phone: '(305) 456-8389',
    orderUrl: 'https://www.naomisgardenrestaurant.com/order',
    img: '🏝️', verified: true,
    menu: [
      { item: 'Jerk Chicken', price: '$16', img: 'https://images.unsplash.com/photo-1604467702422-cc8f5985b52f?w=400&q=80', desc: 'Authentic Jamaican jerk chicken — slow-smoked & spicy' },
      { item: 'Oxtail Stew', price: '$22', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400&q=80', desc: 'Tender braised oxtail in rich Caribbean sauce' },
      { item: 'Curry Goat', price: '$20', img: 'https://images.unsplash.com/photo-1625943553852-781c6dd46faa?w=400&q=80', desc: 'Caribbean curry goat — island-style with rice & peas' },
      { item: 'Festival (Fried Dumplings)', price: '$6', img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80', desc: 'Sweet cornmeal dumplings fried golden' }
    ]
  },
  {
    name: 'Reggae Hut Cafe',
    lat: 29.7263, lng: -95.3771,
    zip: ['77004', '77003', '77002', '77006', '77021', '77019', '77098'],
    address: '4814 Almeda Rd, Houston, TX 77004',
    cuisine: 'Jamaican / Caribbean', type: 'caribbean', rating: 4.6,
    time: '25–35 min', min: '$0', phone: '(713) 520-7171',
    orderUrl: 'https://www.reggaehuthouston.com/order',
    img: '🏝️', verified: true,
    menu: [
      { item: 'Jerk Chicken Platter', price: '$14', img: 'https://images.unsplash.com/photo-1604467702422-cc8f5985b52f?w=400&q=80', desc: 'Authentic jerk seasoning grilled to perfection' },
      { item: 'Brown Stew Chicken', price: '$13', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=80', desc: 'Savory brown-stewed chicken with rice & peas' },
      { item: 'Curry Shrimp', price: '$17', img: 'https://images.unsplash.com/photo-1625943553852-781c6dd46faa?w=400&q=80', desc: 'Jumbo shrimp in Caribbean curry sauce' },
      { item: 'Plantain & Rice', price: '$5', img: 'https://images.unsplash.com/photo-1599490659213-e2b9527bd87b?w=400&q=80', desc: 'Sweet fried plantain with coconut rice' }
    ]
  },
  {
    name: 'Safari Restaurant',
    lat: 44.9480, lng: -93.2707,
    zip: ['55404', '55407', '55408', '55409', '55406', '55405', '55411', '55412'],
    address: '3010 4th Ave S, Minneapolis, MN 55408',
    cuisine: 'Somali / East African', type: 'african', rating: 4.7,
    time: '20–35 min', min: '$10', phone: '(612) 353-5341',
    orderUrl: 'https://www.safarirestaurantmn.com/order',
    img: '🥘', verified: true,
    menu: [
      { item: 'Goat Suqaar', price: '$15', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=80', desc: 'Diced goat sautéed with veggies & Somali spices' },
      { item: 'Chicken Suqaar', price: '$13', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400&q=80', desc: 'Spiced chicken stir-fry with basmati rice' },
      { item: 'Sambusa (6pc)', price: '$8', img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80', desc: 'Crispy Somali samosa — spiced beef filling' },
      { item: 'Somali Chai Tea', price: '$4', img: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=400&q=80', desc: 'Spiced chai with cardamom & cinnamon' }
    ]
  },
  {
    name: "Hoyo's Kitchen",
    lat: 39.9477, lng: -83.1031,
    zip: ['43211', '43219', '43224', '43229', '43231', '43213', '43227'],
    address: '3889 Sullivant Ave, Columbus, OH 43228',
    cuisine: 'Somali / East African', type: 'african', rating: 4.5,
    time: '25–40 min', min: '$10', phone: '(614) 683-0014',
    orderUrl: 'https://www.hoyoskitchen.com/order',
    img: '🥘', verified: true,
    menu: [
      { item: 'Bariis Iskukaris', price: '$14', img: 'https://images.unsplash.com/photo-1633338050328-64af7862d00e?w=400&q=80', desc: 'Somali spiced rice with raisins & choice of meat' },
      { item: 'Goat Hilib (Roasted)', price: '$18', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=80', desc: 'Slow-roasted goat with Somali spice blend' },
      { item: 'Canjeero (Somali Crepe)', price: '$6', img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80', desc: 'Spongy fermented crepe — like injera but sweeter' }
    ]
  },
  {
    name: 'Taptap Haitian Restaurant',
    lat: 39.9508, lng: -75.1687,
    zip: ['19104', '19103', '19102', '19130', '19121', '19143', '19146'],
    address: '132 S 17th St, Philadelphia, PA 19103',
    cuisine: 'Haitian', type: 'caribbean', rating: 4.6,
    time: '25–40 min', min: '$12', phone: '(215) 665-0600',
    orderUrl: 'https://www.taptaprestaurant.com/order',
    img: '🏝️', verified: true,
    menu: [
      { item: 'Griot (Fried Pork)', price: '$18', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=80', desc: 'Braised then fried pork cubes — Haitian classic' },
      { item: 'Legume (Haitian Stew)', price: '$16', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400&q=80', desc: 'Hearty vegetable stew with eggplant, cabbage & spinach' },
      { item: 'Tasso (Fried Turkey)', price: '$17', img: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400&q=80', desc: 'Marinated fried turkey — spiced & crispy' },
      { item: 'Diri ak Djon Djon', price: '$10', img: 'https://images.unsplash.com/photo-1633338050328-64af7862d00e?w=400&q=80', desc: 'Black mushroom rice — signature Haitian dish' }
    ]
  },
  {
    name: 'The Hunger Tamer — Laurel',
    lat: 39.0928, lng: -76.8495,
    zip: ['20707', '20708', '20723', '20724', '20725', '20726'],
    address: '8730 Cherry Lane, Suite 4, Laurel, MD 20707',
    cuisine: 'Ghanaian / West African', type: 'african', rating: 4.7,
    time: '25–40 min', min: '$0', phone: '(240) 280-8220',
    orderUrl: 'https://thehungertamer.com',
    img: '🍛', verified: true,
    menu: [
      { item: 'Jollof Rice with Chicken', price: '$15', img: 'https://images.unsplash.com/photo-1633338050328-64af7862d00e?w=400&q=80', desc: 'Authentic smoky jollof rice with grilled chicken' },
      { item: 'Stewed Goat', price: '$18', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400&q=80', desc: 'Slow-cooked goat in savory pepper sauce' },
      { item: 'Waakye with Fish', price: '$16', img: 'https://images.unsplash.com/photo-1608500218890-c4f9de9fb1f9?w=400&q=80', desc: 'Rice & beans with fried fish and shito' },
      { item: 'Fried Yam with Croaker', price: '$14', img: 'https://images.unsplash.com/photo-1599490659213-e2b9527bd87b?w=400&q=80', desc: 'Crispy fried yam served with seasoned fried croaker' },
      { item: 'Meat Pie', price: '$5', img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80', desc: 'Flaky pastry filled with seasoned beef' }
    ]
  },
  {
    name: 'Cape Coast Cuisine — Beltsville',
    lat: 39.0510, lng: -76.8980,
    zip: ['20705', '20704', '20782', '20783', '20740', '20741', '20742'],
    address: '4939 Harford Avenue, Beltsville, MD 20705',
    cuisine: 'Ghanaian / West African', type: 'african', rating: 4.6,
    time: '30–45 min', min: '$0', phone: '(301) 937-6200',
    orderUrl: 'https://www.clover.com/online-ordering/cape-coast-cuisine-beltsville',
    img: '🍛', verified: true,
    menu: [
      { item: 'Banku with Okra Soup', price: '$16', img: 'https://images.unsplash.com/photo-1608500218890-c4f9de9fb1f9?w=400&q=80', desc: 'Traditional fermented corn dough with rich okra stew' },
      { item: 'Fufu with Palm Nut Soup', price: '$18', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400&q=80', desc: 'Pounded fufu with hearty palm nut soup & assorted meat' },
      { item: 'Fried Fish with Kenkey', price: '$15', img: 'https://images.unsplash.com/photo-1534604973900-c43ab4c2e0ab?w=400&q=80', desc: 'Whole fried fish served with traditional Ga kenkey' },
      { item: 'Grilled Tilapia', price: '$17', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=80', desc: 'Whole grilled tilapia with pepper sauce & banku' },
      { item: 'Kelewele', price: '$8', img: 'https://images.unsplash.com/photo-1599490659213-e2b9527bd87b?w=400&q=80', desc: 'Spicy fried plantain cubes — Ghanaian street food classic' },
      { item: 'Spinach & Egusi Stew', price: '$16', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400&q=80', desc: 'Rich melon seed stew with spinach and assorted proteins' }
    ]
  }
];

const DEFAULT_FOOD_IMG = 'https://images.unsplash.com/photo-1633338050328-64af7862d00e?w=400&q=80';

function _normalizeKitchen(k, idx = 0) {
  const slug = String(k.id || k.name || `kitchen_${idx}`).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const zipList = Array.isArray(k.zip)
    ? k.zip
    : String(k.zip || '').split(/[\s,;]+/).filter(Boolean);
  const cleanZips = [...new Set(zipList.map(z => String(z).replace(/\D+/g, '').slice(0, 5)).filter(z => z.length === 5))];
  const menu = (Array.isArray(k.menu) ? k.menu : []).map((m, mi) => {
    const numPrice = Number(m.numPrice ?? parseFloat(String(m.price || '0').replace(/[^0-9.]/g, ''))) || 14;
    const rawImg = String(m.img || '').trim();
    return {
      id: m.id || `eat_${slug}_${mi}`,
      item: String(m.item || 'House Special').slice(0, 120),
      price: String(m.price || `$${numPrice.toFixed(2).replace(/\.00$/, '')}`),
      numPrice,
      img: /^https?:\/\//i.test(rawImg) ? rawImg : DEFAULT_FOOD_IMG,
      desc: String(m.desc || 'Freshly prepared partner kitchen dish').slice(0, 240)
    };
  });
  return {
    id: slug,
    name: String(k.name || 'Bazaar Eat Partner Kitchen').slice(0, 120),
    lat: Number(k.lat || 0),
    lng: Number(k.lng || 0),
    zip: cleanZips,
    address: String(k.address || '').slice(0, 180),
    cuisine: String(k.cuisine || 'Specialty Kitchen').slice(0, 80),
    type: String(k.type || 'african').toLowerCase(),
    rating: Number(k.rating || 4.8),
    time: String(k.time || '25–40 min'),
    min: String(k.min || '$0'),
    phone: String(k.phone || '').slice(0, 40),
    contactEmail: String(k.contactEmail || k.contact_email || '').trim().toLowerCase().slice(0, 120),
    orderUrl: String(k.orderUrl || ''),
    img: String(k.img || '🍛'),
    verified: k.verified !== false,
    menu
  };
}

const BZR_EAT_KITCHENS = RAW_EAT_KITCHENS.map((k, idx) => _normalizeKitchen(k, idx));

async function ensureEatKitchensTable() {
  const sql = _getSql();
  if (!sql) return null;
  if (globalThis._bzrEatSchemaReady) return sql;
  await sql`
    CREATE TABLE IF NOT EXISTS bzr_eat_kitchens (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      address TEXT NOT NULL DEFAULT '',
      zip_json TEXT NOT NULL DEFAULT '[]',
      cuisine TEXT NOT NULL DEFAULT 'Specialty Kitchen',
      type TEXT NOT NULL DEFAULT 'african',
      rating NUMERIC(3,1) NOT NULL DEFAULT 4.8,
      eta TEXT NOT NULL DEFAULT '25–40 min',
      min_order TEXT NOT NULL DEFAULT '$0',
      phone TEXT NOT NULL DEFAULT '',
      order_url TEXT NOT NULL DEFAULT '',
      contact_email TEXT NOT NULL DEFAULT '',
      menu_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`ALTER TABLE bzr_eat_kitchens ADD COLUMN IF NOT EXISTS contact_email TEXT NOT NULL DEFAULT ''`.catch(() => {});
  globalThis._bzrEatSchemaReady = true;
  return sql;
}

async function listEatKitchens({ zip = '', cuisine = 'all', q = '' } = {}) {
  let custom = [];
  try {
    const sql = await ensureEatKitchensTable();
    if (sql) {
      const rows = await sql`SELECT * FROM bzr_eat_kitchens WHERE status = 'active' ORDER BY created_at DESC`;
      custom = rows.map((r, i) => _normalizeKitchen({
        id: r.id,
        name: r.name,
        address: r.address,
        zip: JSON.parse(r.zip_json || '[]'),
        cuisine: r.cuisine,
        type: r.type,
        rating: Number(r.rating || 4.8),
        time: r.eta,
        min: r.min_order,
        phone: r.phone,
        contactEmail: r.contact_email || '',
        orderUrl: r.order_url,
        menu: JSON.parse(r.menu_json || '[]'),
        verified: true
      }, i));
    }
  } catch (_) {}

  const all = [...custom, ...BZR_EAT_KITCHENS, ...globalThis._bzrEatMem];
  const dedup = [];
  const seen = new Set();
  for (const k of all) {
    if (!seen.has(k.id)) {
      seen.add(k.id);
      dedup.push(k);
    }
  }

  const cleanCuis = String(cuisine || 'all').trim().toLowerCase();
  const cleanQ = String(q || '').trim().toLowerCase();
  const cleanZip = String(zip || '').replace(/\D+/g, '').slice(0, 5);

  let pool = dedup.filter(k => {
    if (cleanCuis && cleanCuis !== 'all') {
      if (cleanCuis === 'halal') {
        if (!/halal/i.test(`${k.cuisine} ${k.name}`)) return false;
      } else if (cleanCuis === 'african') {
        if (k.type !== 'african' && k.type !== 'ethiopian') return false;
      } else if (k.type !== cleanCuis && !k.cuisine.toLowerCase().includes(cleanCuis)) {
        return false;
      }
    }
    if (cleanQ) {
      const dishHay = (k.menu || []).map(m => `${m.item} ${m.desc}`).join(' ');
      const hay = `${k.name} ${k.address} ${k.cuisine} ${dishHay}`.toLowerCase();
      if (!hay.includes(cleanQ)) return false;
    }
    return true;
  });

  let zipMatchedCount = 0;
  if (cleanZip.length === 5) {
    const exact = pool.filter(k => k.zip.includes(cleanZip));
    zipMatchedCount = exact.length;
    if (exact.length > 0) {
      const rest = pool.filter(k => !k.zip.includes(cleanZip));
      pool = [
        ...exact.map(k => ({ ...k, zipMatch: true })),
        ...rest.map(k => ({ ...k, zipMatch: false }))
      ];
    } else {
      pool = pool.map(k => ({ ...k, zipMatch: false }));
    }
  } else {
    pool = pool.map(k => ({ ...k, zipMatch: true }));
  }

  const totalDishes = pool.reduce((sum, k) => sum + (k.menu || []).length, 0);
  return {
    kitchens: pool,
    count: pool.length,
    total_dishes: totalDishes,
    zip_matched_count: zipMatchedCount
  };
}

async function addEatKitchen(payload = {}) {
  const id = `eat_k_${Date.now().toString(36)}_${crypto.randomBytes(2).toString('hex')}`;
  const normalized = _normalizeKitchen({ ...payload, id }, 0);
  try {
    const sql = await ensureEatKitchensTable();
    if (sql) {
      await sql`
        INSERT INTO bzr_eat_kitchens (id, name, address, zip_json, cuisine, type, rating, eta, min_order, phone, contact_email, order_url, menu_json, status)
        VALUES (
          ${normalized.id}, ${normalized.name}, ${normalized.address}, ${JSON.stringify(normalized.zip)},
          ${normalized.cuisine}, ${normalized.type}, ${normalized.rating}, ${normalized.time},
          ${normalized.min}, ${normalized.phone}, ${normalized.contactEmail || ''}, ${normalized.orderUrl}, ${JSON.stringify(normalized.menu)}, 'active'
        )
      `;
    }
  } catch (_) {}
  globalThis._bzrEatMem.unshift(normalized);
  return normalized;
}

async function removeEatKitchen({ id, contactEmail = '', isAdmin = false } = {}) {
  const cleanId = String(id || '').trim();
  const cleanEmail = String(contactEmail || '').trim().toLowerCase();
  if (!cleanId) return { ok: false, error: 'Missing kitchen id.' };
  let updated = false;
  try {
    const sql = await ensureEatKitchensTable();
    if (sql) {
      const rows = isAdmin
        ? await sql`UPDATE bzr_eat_kitchens SET status = 'paused' WHERE id = ${cleanId} RETURNING id`
        : await sql`UPDATE bzr_eat_kitchens SET status = 'paused' WHERE id = ${cleanId} AND (LOWER(contact_email) = ${cleanEmail} OR contact_email = '') RETURNING id`;
      if (rows.length > 0) updated = true;
    }
  } catch (_) {}
  const idx = globalThis._bzrEatMem.findIndex(k => k.id === cleanId && (isAdmin || !k.contactEmail || k.contactEmail === cleanEmail));
  if (idx >= 0) {
    globalThis._bzrEatMem.splice(idx, 1);
    updated = true;
  }
  return updated ? { ok: true, id: cleanId } : { ok: false, error: 'Kitchen not found or email mismatch.' };
}

module.exports = {
  BZR_EAT_KITCHENS,
  ensureEatKitchensTable,
  listEatKitchens,
  addEatKitchen,
  removeEatKitchen
};
