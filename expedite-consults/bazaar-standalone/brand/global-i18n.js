/* Bazaar Global Multi-Country, Multi-Language & Multi-Currency Storefront Engine */
(function (global) {
  'use strict';

  const REGIONS = [
    { code: 'NA', name: 'North America' },
    { code: 'EU', name: 'Europe' },
    { code: 'AF', name: 'Africa' },
    { code: 'ME', name: 'Middle East' },
    { code: 'APAC', name: 'Asia-Pacific' },
    { code: 'LATAM', name: 'Latin America' }
  ];

  const COUNTRIES = [
    // North America (3)
    { code: 'US', slug: 'us', name: 'United States', nativeName: 'United States', flag: '🇺🇸', region: 'NA', defaultLang: 'en', currency: 'USD', symbol: '$', rate: 1, hub: 'New York / Washington DC Hub' },
    { code: 'CA', slug: 'ca', name: 'Canada', nativeName: 'Canada', flag: '🇨🇦', region: 'NA', defaultLang: 'en', currency: 'CAD', symbol: 'CA$', rate: 1.38, hub: 'Toronto / Vancouver Hub' },
    { code: 'MX', slug: 'mx', name: 'Mexico', nativeName: 'México', flag: '🇲🇽', region: 'NA', defaultLang: 'es', currency: 'MXN', symbol: 'MX$', rate: 19.8, hub: 'CDMX / Monterrey Hub' },

    // Europe (12)
    { code: 'GB', slug: 'uk', name: 'United Kingdom', nativeName: 'United Kingdom', flag: '🇬🇧', region: 'EU', defaultLang: 'en', currency: 'GBP', symbol: '£', rate: 0.79, hub: 'London / Manchester Hub' },
    { code: 'FR', slug: 'fr', name: 'France', nativeName: 'France', flag: '🇫🇷', region: 'EU', defaultLang: 'fr', currency: 'EUR', symbol: '€', rate: 0.92, hub: 'Paris / Lyon Hub' },
    { code: 'DE', slug: 'de', name: 'Germany', nativeName: 'Deutschland', flag: '🇩🇪', region: 'EU', defaultLang: 'de', currency: 'EUR', symbol: '€', rate: 0.92, hub: 'Berlin / Munich Hub' },
    { code: 'ES', slug: 'es', name: 'Spain', nativeName: 'España', flag: '🇪🇸', region: 'EU', defaultLang: 'es', currency: 'EUR', symbol: '€', rate: 0.92, hub: 'Madrid / Barcelona Hub' },
    { code: 'IT', slug: 'it', name: 'Italy', nativeName: 'Italia', flag: '🇮🇹', region: 'EU', defaultLang: 'it', currency: 'EUR', symbol: '€', rate: 0.92, hub: 'Milan / Rome Hub' },
    { code: 'PT', slug: 'pt', name: 'Portugal', nativeName: 'Portugal', flag: '🇵🇹', region: 'EU', defaultLang: 'pt', currency: 'EUR', symbol: '€', rate: 0.92, hub: 'Lisbon / Porto Hub' },
    { code: 'NL', slug: 'nl', name: 'Netherlands', nativeName: 'Nederland', flag: '🇳🇱', region: 'EU', defaultLang: 'nl', currency: 'EUR', symbol: '€', rate: 0.92, hub: 'Amsterdam / Rotterdam Hub' },
    { code: 'PL', slug: 'pl', name: 'Poland', nativeName: 'Polska', flag: '🇵🇱', region: 'EU', defaultLang: 'pl', currency: 'PLN', symbol: 'zł', rate: 4.02, hub: 'Warsaw / Kraków Hub' },
    { code: 'SE', slug: 'se', name: 'Sweden', nativeName: 'Sverige', flag: '🇸🇪', region: 'EU', defaultLang: 'sv', currency: 'SEK', symbol: 'kr', rate: 10.6, hub: 'Stockholm Hub' },
    { code: 'TR', slug: 'tr', name: 'Turkey', nativeName: 'Türkiye', flag: '🇹🇷', region: 'EU', defaultLang: 'tr', currency: 'TRY', symbol: '₺', rate: 34.5, hub: 'Istanbul / Ankara Hub' },
    { code: 'CH', slug: 'ch', name: 'Switzerland', nativeName: 'Schweiz / Suisse', flag: '🇨🇭', region: 'EU', defaultLang: 'de', currency: 'CHF', symbol: 'CHF ', rate: 0.88, hub: 'Zurich / Geneva Hub' },
    { code: 'RU', slug: 'ru', name: 'Russia', nativeName: 'Россия', flag: '🇷🇺', region: 'EU', defaultLang: 'ru', currency: 'RUB', symbol: '₽', rate: 95.0, hub: 'Moscow Logistics Hub' },

    // Africa (6)
    { code: 'GH', slug: 'gh', name: 'Ghana', nativeName: 'Ghana', flag: '🇬🇭', region: 'AF', defaultLang: 'tw', currency: 'GHS', symbol: 'GH₵', rate: 15.4, hub: 'Accra / Kumasi Hub' },
    { code: 'NG', slug: 'ng', name: 'Nigeria', nativeName: 'Nigeria', flag: '🇳🇬', region: 'AF', defaultLang: 'en', currency: 'NGN', symbol: '₦', rate: 1620, hub: 'Lagos / Abuja Hub', noDecimals: true },
    { code: 'KE', slug: 'ke', name: 'Kenya', nativeName: 'Kenya', flag: '🇰🇪', region: 'AF', defaultLang: 'sw', currency: 'KES', symbol: 'KSh ', rate: 129, hub: 'Nairobi Hub', noDecimals: true },
    { code: 'ZA', slug: 'za', name: 'South Africa', nativeName: 'South Africa', flag: '🇿🇦', region: 'AF', defaultLang: 'en', currency: 'ZAR', symbol: 'R ', rate: 18.1, hub: 'Johannesburg / Cape Town Hub' },
    { code: 'EG', slug: 'eg', name: 'Egypt', nativeName: 'مصر', flag: '🇪🇬', region: 'AF', defaultLang: 'ar', currency: 'EGP', symbol: 'E£', rate: 49.5, hub: 'Cairo Hub' },
    { code: 'MA', slug: 'ma', name: 'Morocco', nativeName: 'Maroc', flag: '🇲🇦', region: 'AF', defaultLang: 'fr', currency: 'MAD', symbol: 'DH ', rate: 9.9, hub: 'Casablanca Hub' },

    // Middle East (2)
    { code: 'AE', slug: 'ae', name: 'United Arab Emirates', nativeName: 'الإمارات', flag: '🇦🇪', region: 'ME', defaultLang: 'ar', currency: 'AED', symbol: 'د.إ ', rate: 3.67, hub: 'Dubai / Abu Dhabi Hub' },
    { code: 'SA', slug: 'sa', name: 'Saudi Arabia', nativeName: 'السعودية', flag: '🇸🇦', region: 'ME', defaultLang: 'ar', currency: 'SAR', symbol: 'ر.س ', rate: 3.75, hub: 'Riyadh Hub' },

    // Asia-Pacific (10)
    { code: 'IN', slug: 'in', name: 'India', nativeName: 'भारत', flag: '🇮🇳', region: 'APAC', defaultLang: 'hi', currency: 'INR', symbol: '₹', rate: 84.4, hub: 'Mumbai / Bengaluru Hub', noDecimals: true },
    { code: 'CN', slug: 'cn', name: 'China', nativeName: '中国', flag: '🇨🇳', region: 'APAC', defaultLang: 'zh', currency: 'CNY', symbol: '¥', rate: 7.24, hub: 'Shanghai / Shenzhen Hub' },
    { code: 'JP', slug: 'jp', name: 'Japan', nativeName: '日本', flag: '🇯🇵', region: 'APAC', defaultLang: 'ja', currency: 'JPY', symbol: '¥', rate: 153, hub: 'Tokyo / Osaka Hub', noDecimals: true },
    { code: 'KR', slug: 'kr', name: 'South Korea', nativeName: '대한민국', flag: '🇰🇷', region: 'APAC', defaultLang: 'ko', currency: 'KRW', symbol: '₩', rate: 1395, hub: 'Seoul Hub', noDecimals: true },
    { code: 'VN', slug: 'vn', name: 'Vietnam', nativeName: 'Việt Nam', flag: '🇻🇳', region: 'APAC', defaultLang: 'vi', currency: 'VND', symbol: '₫', rate: 25300, hub: 'Ho Chi Minh Hub', noDecimals: true },
    { code: 'ID', slug: 'id', name: 'Indonesia', nativeName: 'Indonesia', flag: '🇮🇩', region: 'APAC', defaultLang: 'id', currency: 'IDR', symbol: 'Rp ', rate: 15800, hub: 'Jakarta Hub', noDecimals: true },
    { code: 'TH', slug: 'th', name: 'Thailand', nativeName: 'ประเทศไทย', flag: '🇹🇭', region: 'APAC', defaultLang: 'th', currency: 'THB', symbol: '฿', rate: 34.6, hub: 'Bangkok Hub' },
    { code: 'PH', slug: 'ph', name: 'Philippines', nativeName: 'Philippines', flag: '🇵🇭', region: 'APAC', defaultLang: 'tl', currency: 'PHP', symbol: '₱', rate: 58.5, hub: 'Manila Hub' },
    { code: 'SG', slug: 'sg', name: 'Singapore', nativeName: 'Singapore', flag: '🇸🇬', region: 'APAC', defaultLang: 'en', currency: 'SGD', symbol: 'S$', rate: 1.34, hub: 'Singapore Hub' },
    { code: 'AU', slug: 'au', name: 'Australia', nativeName: 'Australia', flag: '🇦🇺', region: 'APAC', defaultLang: 'en', currency: 'AUD', symbol: 'A$', rate: 1.53, hub: 'Sydney / Melbourne Hub' },

    // Latin America (3)
    { code: 'BR', slug: 'br', name: 'Brazil', nativeName: 'Brasil', flag: '🇧🇷', region: 'LATAM', defaultLang: 'pt', currency: 'BRL', symbol: 'R$', rate: 5.80, hub: 'São Paulo / Rio Hub' },
    { code: 'CO', slug: 'co', name: 'Colombia', nativeName: 'Colombia', flag: '🇨🇴', region: 'LATAM', defaultLang: 'es', currency: 'COP', symbol: 'COL$', rate: 4350, hub: 'Bogotá Hub', noDecimals: true },
    { code: 'AR', slug: 'ar', name: 'Argentina', nativeName: 'Argentina', flag: '🇦🇷', region: 'LATAM', defaultLang: 'es', currency: 'ARS', symbol: 'AR$', rate: 1010, hub: 'Buenos Aires Hub', noDecimals: true }
  ];

  const LANGUAGES = [
    { code: 'en', name: 'English', nativeName: 'English', rtl: false },
    { code: 'es', name: 'Spanish', nativeName: 'Español', rtl: false },
    { code: 'fr', name: 'French', nativeName: 'Français', rtl: false },
    { code: 'de', name: 'German', nativeName: 'Deutsch', rtl: false },
    { code: 'pt', name: 'Portuguese', nativeName: 'Português', rtl: false },
    { code: 'it', name: 'Italian', nativeName: 'Italiano', rtl: false },
    { code: 'ar', name: 'Arabic', nativeName: 'العربية', rtl: true },
    { code: 'zh', name: 'Chinese', nativeName: '中文', rtl: false },
    { code: 'ja', name: 'Japanese', nativeName: '日本語', rtl: false },
    { code: 'ko', name: 'Korean', nativeName: '한국어', rtl: false },
    { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', rtl: false },
    { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', rtl: false },
    { code: 'tw', name: 'Twi / Akan', nativeName: 'Twi (Ghana)', rtl: false },
    { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', rtl: false },
    { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', rtl: false },
    { code: 'pl', name: 'Polish', nativeName: 'Polski', rtl: false },
    { code: 'sv', name: 'Swedish', nativeName: 'Svenska', rtl: false },
    { code: 'ru', name: 'Russian', nativeName: 'Русский', rtl: false },
    { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', rtl: false },
    { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', rtl: false },
    { code: 'th', name: 'Thai', nativeName: 'ไทย', rtl: false },
    { code: 'tl', name: 'Filipino / Tagalog', nativeName: 'Filipino', rtl: false }
  ];

  const EN = {
    searchPlaceholder: 'Search Bazaar globally for any product, brand, or category…',
    allDepartments: 'All Departments',
    bazaarDept: '🏬 Bazaar Dept',
    winterEdit: '🎁 Winter Edit',
    currentDeals: 'Current Deals',
    signIn: 'Sign In',
    watchlist: 'Saved',
    cart: 'Cart',
    deliveryHub: 'Delivery Hub',
    bazaarCard: '💳 Bazaar Card',
    registry: '🍼 Baby & Gift Registry',
    coupons: '🏷️ Bazaar Coupons',
    help: '❓ Help',
    superWeekendDeals: 'SUPER WEEKEND DEALS',
    upTo50Off: 'UP TO 50% OFF',
    shopAllDeals: 'Shop All Department Deals',
    filters: 'Filters',
    sort: 'Sort',
    category: 'Category',
    occasion: 'Occasion',
    gender: 'Gender',
    ageRange: 'Age Range',
    sizeRange: 'Size Range',
    size: 'Size',
    brand: 'Brand',
    material: 'Material',
    warmthStyle: 'Warmth / Style',
    price: 'Price',
    worldRegion: '🌍 World Region',
    freeDeliveryToday: 'Free Bazaar Delivery Today',
    freePickupToday: 'Free Pickup Ready Today',
    changeStore: 'Change Store / Country',
    addToCart: 'Add to Cart',
    buyNow: 'Buy Now',
    bestSeller: 'Best Seller',
    topRated: 'Top Rated',
    bestSellersShelf: 'Best Sellers available for pickup & fast delivery!',
    featuredShelf: 'Featured Global Bazaar Products',
    comfortJoyTitle: 'COMFORT & JOY',
    comfortJoySub: 'Style for all your worldwide moments · Extra 20% off with BAZAAR20',
    shopDeals: 'Shop Deals',
    couponsFound: 'Bazaar Coupon codes found!',
    applyCodes: 'Apply Codes',
    showItems: 'Show Items',
    clearAll: 'Clear all',
    allWorld: 'All Worldwide',
    localPicks: 'Local Country Picks',
    shippedWorldwide: 'Shipping Worldwide',
    globalSiteTagline: 'Switch Country / Language (36 Countries · 22 Languages)'
  };

  const I18N = {
    en: EN,
    es: {
      searchPlaceholder: 'Busca en Bazaar cualquier producto, marca o categoría mundial…',
      allDepartments: 'Todos los Departamentos',
      bazaarDept: '🏬 Tienda Dept Bazaar',
      winterEdit: '🎁 Edición Invierno',
      currentDeals: 'Ofertas Actuales',
      signIn: 'Iniciar Sesión',
      watchlist: 'Guardados',
      cart: 'Carrito',
      deliveryHub: 'Centro de Entregas',
      bazaarCard: '💳 Tarjeta Bazaar',
      registry: '🍼 Lista de Regalos',
      coupons: '🏷️ Cupones Bazaar',
      help: '❓ Ayuda',
      superWeekendDeals: 'SUPER OFERTAS FIN DE SEMANA',
      upTo50Off: 'HASTA 50% DESCUENTO',
      shopAllDeals: 'Ver Todas las Ofertas',
      filters: 'Filtros',
      sort: 'Ordenar',
      category: 'Categoría',
      occasion: 'Ocasión',
      gender: 'Género',
      ageRange: 'Edad',
      sizeRange: 'Tallas',
      size: 'Talla',
      brand: 'Marca',
      material: 'Material',
      warmthStyle: 'Calidez / Estilo',
      price: 'Precio',
      worldRegion: '🌍 Región Mundial',
      freeDeliveryToday: 'Entrega Gratis Hoy con Bazaar',
      freePickupToday: 'Recogida Gratis Hoy',
      changeStore: 'Cambiar País / Tienda',
      addToCart: 'Añadir al Carrito',
      buyNow: 'Comprar Ahora',
      bestSeller: 'Más Vendido',
      topRated: 'Mejor Valorado',
      bestSellersShelf: '¡Más vendidos para entrega rápida y recogida!',
      featuredShelf: 'Productos Globales Destacados',
      comfortJoyTitle: 'CONFORT Y ALEGRÍA',
      comfortJoySub: 'Estilo global de temporada · 20% extra con BAZAAR20',
      shopDeals: 'Ver Ofertas',
      couponsFound: '¡Códigos de cupón Bazaar disponibles!',
      applyCodes: 'Aplicar Códigos',
      showItems: 'Mostrar Artículos',
      clearAll: 'Limpiar todo',
      allWorld: 'Todo el Mundo',
      localPicks: 'Selección Local',
      shippedWorldwide: 'Envíos a Todo el Mundo',
      globalSiteTagline: 'Cambiar País / Idioma (36 Países · 22 Idiomas)'
    },
    fr: {
      searchPlaceholder: 'Rechercher dans Bazaar tous produits, marques ou catégories…',
      allDepartments: 'Tous les Rayons',
      bazaarDept: '🏬 Grands Magasins Bazaar',
      winterEdit: '🎁 Collection Hiver',
      currentDeals: 'Offres du Moment',
      signIn: 'Connexion',
      watchlist: 'Favoris',
      cart: 'Panier',
      deliveryHub: 'Centre de Livraison',
      bazaarCard: '💳 Carte Bazaar',
      registry: '🍼 Liste de Cadeaux',
      coupons: '🏷️ Bons Bazaar',
      help: '❓ Aide',
      superWeekendDeals: 'SUPER OFFRES WEEK-END',
      upTo50Off: "JUSQU'À -50%",
      shopAllDeals: 'Découvrir les Offres',
      filters: 'Filtres',
      sort: 'Trier',
      category: 'Catégorie',
      occasion: 'Occasion',
      gender: 'Genre',
      ageRange: 'Âge',
      sizeRange: 'Gamme de Tailles',
      size: 'Taille',
      brand: 'Marque',
      material: 'Matière',
      warmthStyle: 'Chaleur / Style',
      price: 'Prix',
      worldRegion: '🌍 Région du Monde',
      freeDeliveryToday: 'Livraison Gratuite Aujourd’hui',
      freePickupToday: 'Retrait Gratuit Aujourd’hui',
      changeStore: 'Changer de Pays / Boutique',
      addToCart: 'Ajouter au Panier',
      buyNow: 'Acheter',
      bestSeller: 'Meilleure Vente',
      topRated: 'Mieux Noté',
      bestSellersShelf: 'Meilleures ventes prêtes pour livraison express !',
      featuredShelf: 'Sélection Mondiale Bazaar',
      comfortJoyTitle: 'CONFORT & JOIE',
      comfortJoySub: 'Élégance hivernale mondiale · -20% avec BAZAAR20',
      shopDeals: 'Voir les Offres',
      couponsFound: 'Codes promo Bazaar trouvés !',
      applyCodes: 'Appliquer',
      showItems: 'Voir les Articles',
      clearAll: 'Tout effacer',
      allWorld: 'Monde Entier',
      localPicks: 'Sélection Locale',
      shippedWorldwide: 'Livraison Internationale',
      globalSiteTagline: 'Changer de Pays / Langue (36 Pays · 22 Langues)'
    },
    de: {
      searchPlaceholder: 'Bazaar weltweit nach Produkten, Marken oder Kategorien durchsuchen…',
      allDepartments: 'Alle Abteilungen',
      bazaarDept: '🏬 Bazaar Kaufhaus',
      winterEdit: '🎁 Winter-Edition',
      currentDeals: 'Aktuelle Angebote',
      signIn: 'Anmelden',
      watchlist: 'Merkliste',
      cart: 'Warenkorb',
      deliveryHub: 'Lieferzentrum',
      bazaarCard: '💳 Bazaar Karte',
      registry: '🍼 Wunschliste',
      coupons: '🏷️ Gutscheine',
      help: '❓ Hilfe',
      superWeekendDeals: 'SUPER WOCHENEND-DEALS',
      upTo50Off: 'BIS ZU 50% RABATT',
      shopAllDeals: 'Alle Angebote ansehen',
      filters: 'Filter',
      sort: 'Sortieren',
      category: 'Kategorie',
      occasion: 'Anlass',
      gender: 'Geschlecht',
      ageRange: 'Altersgruppe',
      sizeRange: 'Größenbereich',
      size: 'Größe',
      brand: 'Marke',
      material: 'Material',
      warmthStyle: 'Wärmegrad / Stil',
      price: 'Preis',
      worldRegion: '🌍 Weltregion',
      freeDeliveryToday: 'Gratis Lieferung heute',
      freePickupToday: 'Gratis Abholung heute',
      changeStore: 'Land / Shop wechseln',
      addToCart: 'In den Warenkorb',
      buyNow: 'Jetzt kaufen',
      bestSeller: 'Bestseller',
      topRated: 'Top Bewertet',
      bestSellersShelf: 'Bestseller für Express-Lieferung verfügbar!',
      featuredShelf: 'Ausgewählte Weltweite Produkte',
      comfortJoyTitle: 'KOMFORT & FREUDE',
      comfortJoySub: 'Weltweite Saison-Styles · 20% extra mit BAZAAR20',
      shopDeals: 'Angebote öffnen',
      couponsFound: 'Bazaar Gutscheincodes gefunden!',
      applyCodes: 'Codes einlösen',
      showItems: 'Artikel anzeigen',
      clearAll: 'Alle löschen',
      allWorld: 'Weltweit',
      localPicks: 'Regionale Auswahl',
      shippedWorldwide: 'Weltweiter Versand',
      globalSiteTagline: 'Land / Sprache wählen (36 Länder · 22 Sprachen)'
    },
    pt: {
      searchPlaceholder: 'Pesquise no Bazaar mundial qualquer produto ou categoria…',
      allDepartments: 'Todos os Departamentos',
      bazaarDept: '🏬 Loja Dept Bazaar',
      winterEdit: '🎁 Edição Inverno',
      currentDeals: 'Ofertas Atuais',
      signIn: 'Entrar',
      watchlist: 'Salvos',
      cart: 'Carrinho',
      deliveryHub: 'Central de Entregas',
      bazaarCard: '💳 Cartão Bazaar',
      registry: '🍼 Lista de Presentes',
      coupons: '🏷️ Cupons Bazaar',
      help: '❓ Ajuda',
      superWeekendDeals: 'SUPER OFERTAS DE FIM DE SEMANA',
      upTo50Off: 'ATÉ 50% OFF',
      shopAllDeals: 'Ver Todas as Ofertas',
      filters: 'Filtros',
      sort: 'Ordenar',
      category: 'Categoria',
      occasion: 'Ocasião',
      gender: 'Gênero',
      ageRange: 'Faixa Etária',
      sizeRange: 'Numeração',
      size: 'Tamanho',
      brand: 'Marca',
      material: 'Material',
      warmthStyle: 'Aquecimento / Estilo',
      price: 'Preço',
      worldRegion: '🌍 Região Global',
      freeDeliveryToday: 'Entrega Grátis Hoje',
      freePickupToday: 'Retirada Grátis Hoje',
      changeStore: 'Mudar País / Loja',
      addToCart: 'Adicionar ao Carrinho',
      buyNow: 'Comprar Agora',
      bestSeller: 'Mais Vendido',
      topRated: 'Melhor Avaliado',
      bestSellersShelf: 'Mais vendidos para entrega rápida hoje!',
      featuredShelf: 'Destaques Mundiais Bazaar',
      comfortJoyTitle: 'CONFORTO & ALEGRIA',
      comfortJoySub: 'Moda global para o seu momento · 20% OFF com BAZAAR20',
      shopDeals: 'Ver Ofertas',
      couponsFound: 'Cupons Bazaar encontrados!',
      applyCodes: 'Aplicar Códigos',
      showItems: 'Mostrar Itens',
      clearAll: 'Limpar tudo',
      allWorld: 'Todo o Mundo',
      localPicks: 'Seleção Regional',
      shippedWorldwide: 'Envio Internacional',
      globalSiteTagline: 'Alterar País / Idioma (36 Países · 22 Idiomas)'
    },
    it: {
      searchPlaceholder: 'Cerca su Bazaar prodotti, brand e categorie dal mondo…',
      allDepartments: 'Tutti i Reparti',
      bazaarDept: '🏬 Grandi Magazzini Bazaar',
      winterEdit: '🎁 Collezione Inverno',
      currentDeals: 'Offerte Attuali',
      signIn: 'Accedi',
      watchlist: 'Preferiti',
      cart: 'Carrello',
      deliveryHub: 'Hub Consegne',
      bazaarCard: '💳 Carta Bazaar',
      registry: '🍼 Lista Regali',
      coupons: '🏷️ Coupon Bazaar',
      help: '❓ Aiuto',
      superWeekendDeals: 'SUPER OFFERTE WEEKEND',
      upTo50Off: 'FINO AL 50% DI SCONTO',
      shopAllDeals: 'Scopri Tutte le Offerte',
      filters: 'Filtri',
      sort: 'Ordina',
      category: 'Categoria',
      occasion: 'Occasione',
      gender: 'Genere',
      ageRange: 'Età',
      sizeRange: 'Gamma Taglie',
      size: 'Taglia',
      brand: 'Brand',
      material: 'Materiale',
      warmthStyle: 'Calore / Stile',
      price: 'Prezzo',
      worldRegion: '🌍 Regione',
      freeDeliveryToday: 'Consegna Gratuita Oggi',
      freePickupToday: 'Ritiro Gratuito Oggi',
      changeStore: 'Cambia Paese / Negozio',
      addToCart: 'Aggiungi al Carrello',
      buyNow: 'Acquista Ora',
      bestSeller: 'Più Venduto',
      topRated: 'Più Votato',
      bestSellersShelf: 'I più venduti pronti per consegna rapida!',
      featuredShelf: 'Prodotti Globali in Evidenza',
      comfortJoyTitle: 'COMFORT & GIOIA',
      comfortJoySub: 'Stile stagionale dal mondo · Extra 20% con BAZAAR20',
      shopDeals: 'Scopri Offerte',
      couponsFound: 'Codici sconto Bazaar trovati!',
      applyCodes: 'Applica Codici',
      showItems: 'Mostra Articoli',
      clearAll: 'Cancella tutto',
      allWorld: 'Tutto il Mondo',
      localPicks: 'Selezione Locale',
      shippedWorldwide: 'Spedizione Globale',
      globalSiteTagline: 'Cambia Paese / Lingua (36 Paesi · 22 Lingue)'
    },
    ar: {
      searchPlaceholder: 'ابحث في بازار العالمي عن أي منتج أو علامة تجارية أو قسم…',
      allDepartments: 'جميع الأقسام',
      bazaarDept: '🏬 متجر بازار الشامل',
      winterEdit: '🎁 تشكيلة الشتاء',
      currentDeals: 'العروض الحالية',
      signIn: 'تسجيل الدخول',
      watchlist: 'المحفوظات',
      cart: 'السلة',
      deliveryHub: 'مركز التوصيل',
      bazaarCard: '💳 بطاقة بازار',
      registry: '🍼 سجل الهدايا',
      coupons: '🏷️ كوبونات بازار',
      help: '❓ المساعدة',
      superWeekendDeals: 'عروض نهاية الأسبوع الكبرى',
      upTo50Off: 'خصم يصل إلى 50%',
      shopAllDeals: 'تسوّق جميع العروض',
      filters: 'تصفية',
      sort: 'ترتيب',
      category: 'الفئة',
      occasion: 'المناسبة',
      gender: 'الجنس',
      ageRange: 'الفئة العمرية',
      sizeRange: 'نطاق المقاس',
      size: 'المقاس',
      brand: 'العلامة التجارية',
      material: 'الخامة',
      warmthStyle: 'الدفء / النمط',
      price: 'السعر',
      worldRegion: '🌍 منطقة العالم',
      freeDeliveryToday: 'توصيل بازار مجاني اليوم',
      freePickupToday: 'استلام مجاني اليوم',
      changeStore: 'تغيير البلد / المتجر',
      addToCart: 'أضف إلى السلة',
      buyNow: 'اشترِ الآن',
      bestSeller: 'الأكثر مبيعاً',
      topRated: 'الأعلى تقييماً',
      bestSellersShelf: 'الأكثر مبيعاً متوفرة للتوصيل السريع!',
      featuredShelf: 'منتجات بازار العالمية المختارة',
      comfortJoyTitle: 'الراحة والبهجة',
      comfortJoySub: 'أناقة لكل لحظاتك العالمية · خصم إضافي 20% بكود BAZAAR20',
      shopDeals: 'تسوّق العروض',
      couponsFound: 'تم العثور على أكواد خصم بازار!',
      applyCodes: 'تطبيق الأكواد',
      showItems: 'عرض المنتجات',
      clearAll: 'مسح الكل',
      allWorld: 'كل العالم',
      localPicks: 'اختيارات محلية',
      shippedWorldwide: 'شحن لجميع أنحاء العالم',
      globalSiteTagline: 'تغيير البلد / اللغة (36 دولة · 22 لغة)'
    },
    zh: {
      searchPlaceholder: '在 Bazaar 全球站搜索任意商品、品牌或分类…',
      allDepartments: '全部分类',
      bazaarDept: '🏬 Bazaar 全球百货',
      winterEdit: '🎁 冬季精选',
      currentDeals: '限时特惠',
      signIn: '登录',
      watchlist: '收藏夹',
      cart: '购物车',
      deliveryHub: '配送中心',
      bazaarCard: '💳 Bazaar 礼卡',
      registry: '🍼 礼单中心',
      coupons: '🏷️ 优惠券',
      help: '❓ 帮助中心',
      superWeekendDeals: '周末超级特惠',
      upTo50Off: '低至 5 折',
      shopAllDeals: '选购全部百货特惠',
      filters: '筛选',
      sort: '排序',
      category: '分类',
      occasion: '适用场合',
      gender: '性别',
      ageRange: '年龄段',
      sizeRange: '尺码系列',
      size: '尺码',
      brand: '品牌',
      material: '材质面料',
      warmthStyle: '保暖 / 款式',
      price: '价格',
      worldRegion: '🌍 全球地区',
      freeDeliveryToday: '今日免费极速配送',
      freePickupToday: '今日门店免费自提',
      changeStore: '切换国家 / 站点',
      addToCart: '加入购物车',
      buyNow: '立即购买',
      bestSeller: '热销爆款',
      topRated: '高分好评',
      bestSellersShelf: '支持极速配送的热销好物',
      featuredShelf: '全球精选 Bazaar 商品',
      comfortJoyTitle: '温暖与欢聚',
      comfortJoySub: '全球季节风尚 · 使用优惠码 BAZAAR20 再享8折',
      shopDeals: '立即选购',
      couponsFound: '发现可用 Bazaar 优惠券！',
      applyCodes: '一键领券',
      showItems: '显示商品',
      clearAll: '清除全部',
      allWorld: '全球好物',
      localPicks: '本地站点精选',
      shippedWorldwide: '全球直邮配送',
      globalSiteTagline: '切换国家 / 语言 (36个国家 · 22种语言)'
    },
    ja: {
      searchPlaceholder: 'Bazaar グローバルで世界中の商品・ブランドを検索…',
      allDepartments: 'すべての部門',
      bazaarDept: '🏬 Bazaar 百貨店',
      winterEdit: '🎁 ウィンター特集',
      currentDeals: '本日のセール',
      signIn: 'ログイン',
      watchlist: 'お気に入り',
      cart: 'カート',
      deliveryHub: '配送ハブ',
      bazaarCard: '💳 Bazaar カード',
      registry: '🍼 ギフトリスト',
      coupons: '🏷️ クーポン',
      help: '❓ ヘルプ',
      superWeekendDeals: 'スーパー週末セール',
      upTo50Off: '最大50% OFF',
      shopAllDeals: 'すべてのセールを見る',
      filters: 'フィルター',
      sort: '並び替え',
      category: 'カテゴリー',
      occasion: 'シーン',
      gender: '性別',
      ageRange: '年齢層',
      sizeRange: 'サイズ範囲',
      size: 'サイズ',
      brand: 'ブランド',
      material: '素材',
      warmthStyle: '暖かさ・スタイル',
      price: '価格',
      worldRegion: '🌍 世界の地域',
      freeDeliveryToday: '本日無料エクスプレス配送',
      freePickupToday: '本日店舗受取無料',
      changeStore: '国・ストアを変更',
      addToCart: 'カートに追加',
      buyNow: '今すぐ購入',
      bestSeller: 'ベストセラー',
      topRated: '高評価',
      bestSellersShelf: '即日配送対応のベストセラー商品',
      featuredShelf: '世界の注目 Bazaar コレクション',
      comfortJoyTitle: 'COMFORT & JOY',
      comfortJoySub: '世界中の冬スタイル · クーポン BAZAAR20 でさらに20% OFF',
      shopDeals: 'セールを見る',
      couponsFound: 'Bazaar クーポンが利用可能です！',
      applyCodes: 'クーポン適用',
      showItems: '商品を表示',
      clearAll: 'すべてクリア',
      allWorld: '全世界',
      localPicks: '地域限定セレクト',
      shippedWorldwide: '世界各国へ配送',
      globalSiteTagline: '国・言語を切替 (36ヶ国 · 22言語)'
    },
    ko: {
      searchPlaceholder: '전 세계 Bazaar에서 상품, 브랜드, 카테고리를 검색하세요…',
      allDepartments: '전체 카테고리',
      bazaarDept: '🏬 Bazaar 백화점',
      winterEdit: '🎁 윈터 에디션',
      currentDeals: '오늘의 특가',
      signIn: '로그인',
      watchlist: '찜한 상품',
      cart: '장바구니',
      deliveryHub: '배송 허브',
      bazaarCard: '💳 Bazaar 카드',
      registry: '🍼 기프트 레지스트리',
      coupons: '🏷️ 쿠폰함',
      help: '❓ 고객센터',
      superWeekendDeals: '슈퍼 주말 특가',
      upTo50Off: '최대 50% 할인',
      shopAllDeals: '전체 특가 쇼핑하기',
      filters: '필터',
      sort: '정렬',
      category: '카테고리',
      occasion: '상황/테마',
      gender: '성별',
      ageRange: '연령대',
      sizeRange: '사이즈 범위',
      size: '사이즈',
      brand: '브랜드',
      material: '소재',
      warmthStyle: '보온성 / 스타일',
      price: '가격',
      worldRegion: '🌍 세계 지역',
      freeDeliveryToday: '오늘 무료 바자르 배송',
      freePickupToday: '오늘 매장 무료 픽업',
      changeStore: '국가 / 스토어 변경',
      addToCart: '장바구니 담기',
      buyNow: '바로 구매',
      bestSeller: '베스트셀러',
      topRated: '평점 최고',
      bestSellersShelf: '빠른 배송 및 픽업 가능 베스트셀러!',
      featuredShelf: '글로벌 추천 Bazaar 상품',
      comfortJoyTitle: 'COMFORT & JOY',
      comfortJoySub: '전 세계 시즌 스타일 · BAZAAR20 코드로 20% 추가 할인',
      shopDeals: '특가 보기',
      couponsFound: '사용 가능한 Bazaar 쿠폰 코드가 있습니다!',
      applyCodes: '쿠폰 적용',
      showItems: '상품 보기',
      clearAll: '모두 지우기',
      allWorld: '전 세계',
      localPicks: '현지 추천 상품',
      shippedWorldwide: '전 세계 배송',
      globalSiteTagline: '국가 / 언어 변경 (36개국 · 22개 언어)'
    },
    hi: {
      searchPlaceholder: 'दुनिया भर के बाज़ार में कोई भी उत्पाद, ब्रांड या श्रेणी खोजें…',
      allDepartments: 'सभी विभाग',
      bazaarDept: '🏬 बाज़ार डिपार्टमेंट स्टोर',
      winterEdit: '🎁 विंटर कलेक्शन',
      currentDeals: 'ताज़ा डील्स',
      signIn: 'साइन इन',
      watchlist: 'पसंदीदा',
      cart: 'कार्ट',
      deliveryHub: 'डिलीवरी हब',
      bazaarCard: '💳 बाज़ार कार्ड',
      registry: '🍼 गिफ्ट रजिस्ट्री',
      coupons: '🏷️ बाज़ार कूपन',
      help: '❓ सहायता',
      superWeekendDeals: 'सुपर वीकेंड डील्स',
      upTo50Off: '50% तक की छूट',
      shopAllDeals: 'सभी डील्स देखें',
      filters: 'फ़िल्टर',
      sort: 'क्रमबद्ध करें',
      category: 'श्रेणी',
      occasion: 'अवसर',
      gender: 'लिंग',
      ageRange: 'आयु वर्ग',
      sizeRange: 'साइज़ रेंज',
      size: 'साइज़',
      brand: 'ब्रांड',
      material: 'कपड़ा / मटेरियल',
      warmthStyle: 'स्टाइल',
      price: 'कीमत',
      worldRegion: '🌍 विश्व क्षेत्र',
      freeDeliveryToday: 'आज मुफ़्त बाज़ार डिलीवरी',
      freePickupToday: 'आज मुफ़्त पिकअप',
      changeStore: 'देश / स्टोर बदलें',
      addToCart: 'कार्ट में जोड़ें',
      buyNow: 'अभी खरीदें',
      bestSeller: 'बेस्ट सेलर',
      topRated: 'शीर्ष रेटेड',
      bestSellersShelf: 'तेज़ डिलीवरी के लिए उपलब्ध बेस्ट सेलर्स!',
      featuredShelf: 'प्रमुख वैश्विक बाज़ार उत्पाद',
      comfortJoyTitle: 'आराम और खुशियाँ',
      comfortJoySub: 'दुनिया भर के लिए विंटर स्टाइल · BAZAAR20 से अतिरिक्त 20% छूट',
      shopDeals: 'डील्स देखें',
      couponsFound: 'बाज़ार कूपन कोड उपलब्ध हैं!',
      applyCodes: 'कोड लागू करें',
      showItems: 'आइटम दिखाएं',
      clearAll: 'सभी साफ़ करें',
      allWorld: 'पूरा विश्व',
      localPicks: 'क्षेत्रीय पसंद',
      shippedWorldwide: 'विश्व भर में शिपिंग',
      globalSiteTagline: 'देश / भाषा बदलें (36 देश · 22 भाषाएँ)'
    },
    sw: {
      searchPlaceholder: 'Tafuta bidhaa yoyote, chapa au kategoria duniani kote kwenye Bazaar…',
      allDepartments: 'Idara Zote',
      bazaarDept: '🏬 Duka Kuu la Bazaar',
      winterEdit: '🎁 Toleo la Baridi',
      currentDeals: 'Ofa za Leo',
      signIn: 'Ingia',
      watchlist: 'Zilizohifadhiwa',
      cart: 'Kikapu',
      deliveryHub: 'Kituo cha Usafirishaji',
      bazaarCard: '💳 Kadi ya Bazaar',
      registry: '🍼 Orodha ya Zawadi',
      coupons: '🏷️ Kuponi za Bazaar',
      help: '❓ Msaada',
      superWeekendDeals: 'OFA KUBWA ZA WIKENDI',
      upTo50Off: 'PUNGUZO HADI 50%',
      shopAllDeals: 'Nunua Ofa Zote',
      filters: 'Vichujio',
      sort: 'Panga',
      category: 'Kategoria',
      occasion: 'Tukio',
      gender: 'Jinsia',
      ageRange: 'Umri',
      sizeRange: 'Aina ya Ukubwa',
      size: 'Ukubwa',
      brand: 'Chapa',
      material: 'Nyenzo',
      warmthStyle: 'Mtindo',
      price: 'Bei',
      worldRegion: '🌍 Eneo la Dunia',
      freeDeliveryToday: 'Usafirishaji Bila Malipo Leo',
      freePickupToday: 'Chukua Dukani Leo Bure',
      changeStore: 'Badilisha Nchi / Duka',
      addToCart: 'Weka Kikapuni',
      buyNow: 'Nunua Sasa',
      bestSeller: 'Inauzwa Zaidi',
      topRated: 'Bora Zaidi',
      bestSellersShelf: 'Bidhaa bora tayari kusafirishwa leo!',
      featuredShelf: 'Bidhaa Maalum za Dunia',
      comfortJoyTitle: 'FARAJA & FURAHA',
      comfortJoySub: 'Mitindo ya kimataifa · Punguzo la ziada 20% na BAZAAR20',
      shopDeals: 'Tazama Ofa',
      couponsFound: 'Kuponi za Bazaar zimepatikana!',
      applyCodes: 'Tumia Kuponi',
      showItems: 'Onyesha Bidhaa',
      clearAll: 'Futa zote',
      allWorld: 'Dunia Nzima',
      localPicks: 'Chaguo la Nyumbani',
      shippedWorldwide: 'Inasafirishwa Duniani Kote',
      globalSiteTagline: 'Badilisha Nchi / Lugha (Nchi 36 · Lugha 22)'
    },
    tw: {
      searchPlaceholder: 'Hwehwɛ ade biara wɔ Bazaar wiase nyinaa dwadibea…',
      allDepartments: 'Nkyekyɛmu Nyinaa',
      bazaarDept: '🏬 Bazaar Dwadibea Kɛse',
      winterEdit: '🎁 Awɔw Bere Nneɛma',
      currentDeals: 'Nnɛ Nhyehyɛe Pa',
      signIn: 'Kɔ Mu',
      watchlist: 'Nea Wopɛ',
      cart: 'Kɛntɛn',
      deliveryHub: 'Nneɛma Soma Bea',
      bazaarCard: '💳 Bazaar Kaade',
      registry: '🍼 Ayɛyɛde Nhoma',
      coupons: '🏷️ Bazaar Nhyehyɛe',
      help: '❓ Mmoa',
      superWeekendDeals: 'DAPƐN AWIEI BOƆ PA',
      upTo50Off: 'SO TEW KƆSI 50%',
      shopAllDeals: 'Tɔ Nneɛma Nyinaa',
      filters: 'Yiyi Mu',
      sort: 'Hyehyɛ',
      category: 'Nkyekyɛmu',
      occasion: 'Bere',
      gender: 'Bɔbeasu',
      ageRange: 'Mfeɛ',
      sizeRange: 'Kɛseɛ Mu',
      size: 'Kɛseɛ',
      brand: 'Din',
      material: 'Ntoma / Nneɛma',
      warmthStyle: 'Ahosiesie',
      price: 'Boɔ',
      worldRegion: '🌍 Wiase Mpɔtam',
      freeDeliveryToday: 'Bazaar Soma Kwa Nnɛ',
      freePickupToday: 'Fa Kwa Wɔ Sotɔɔ Nnɛ',
      changeStore: 'Sesa Ɔman / Sotɔɔ',
      addToCart: 'Fa To Kɛntɛn Mu',
      buyNow: 'Tɔ Seesei',
      bestSeller: 'Nea Wɔtɔ Paa',
      topRated: 'Nea Ɛwɔ Anim',
      bestSellersShelf: 'Nneɛma a wɔtɔ paa a ɛbɛba wo nkyɛn ntɛm!',
      featuredShelf: 'Wiase Nneɛma Pa Foforɔ',
      comfortJoyTitle: 'AHOTƆ NE ANIGYE',
      comfortJoySub: 'Wiase nyinaa ntadeɛ fɛfɛ · Nya 20% so tew foforɔ fa BAZAAR20',
      shopDeals: 'Hwɛ Boɔ Pa',
      couponsFound: 'Yɛanya Bazaar Nhyehyɛe Pa!',
      applyCodes: 'Fa Di Dwuma',
      showItems: 'Kyerɛ Nneɛma',
      clearAll: 'Popa nyinaa',
      allWorld: 'Wiase Nyinaa',
      localPicks: 'Ghana & Afrika Nneɛma',
      shippedWorldwide: 'Yɛsoma Kɔ Wiase Nyinaa',
      globalSiteTagline: 'Sesa Ɔman / Kasa (Aman 36 · Kasa 22)'
    },
    tr: {
      allDepartments: 'Tüm Bölümler',
      bazaarDept: '🏬 Bazaar Mağaza',
      cart: 'Sepet',
      addToCart: 'Sepete Ekle',
      filters: 'Filtreler',
      material: 'Materyal',
      worldRegion: '🌍 Dünya Bölgesi',
      changeStore: 'Ülke / Mağaza Değiştir'
    },
    nl: {
      allDepartments: 'Alle Afdelingen',
      bazaarDept: '🏬 Bazaar Warenhuis',
      cart: 'Winkelwagen',
      addToCart: 'In winkelwagen',
      filters: 'Filters',
      material: 'Materiaal',
      worldRegion: '🌍 Wereldregio',
      changeStore: 'Land / Winkel wijzigen'
    },
    pl: {
      allDepartments: 'Wszystkie Działy',
      bazaarDept: '🏬 Dom Towarowy Bazaar',
      cart: 'Koszyk',
      addToCart: 'Dodaj do koszyka',
      filters: 'Filtry',
      material: 'Materiał',
      worldRegion: '🌍 Region Świata',
      changeStore: 'Zmień Kraj / Sklep'
    },
    sv: {
      allDepartments: 'Alla Avdelningar',
      bazaarDept: '🏬 Bazaar Varuhus',
      cart: 'Varukorg',
      addToCart: 'Lägg i varukorg',
      filters: 'Filter',
      material: 'Material',
      worldRegion: '🌍 Världsregion',
      changeStore: 'Byt Land / Butik'
    },
    ru: {
      searchPlaceholder: 'Поиск товаров и брендов Bazaar по всему миру…',
      allDepartments: 'Все разделы',
      bazaarDept: '🏬 Универмаг Bazaar',
      cart: 'Корзина',
      addToCart: 'В корзину',
      filters: 'Фильтры',
      material: 'Материал',
      worldRegion: '🌍 Регион мира',
      changeStore: 'Сменить страну / магазин'
    },
    vi: {
      allDepartments: 'Tất Cả Danh Mục',
      bazaarDept: '🏬 Trung Tâm Bazaar',
      cart: 'Giỏ hàng',
      addToCart: 'Thêm vào giỏ',
      filters: 'Bộ lọc',
      material: 'Chất liệu',
      worldRegion: '🌍 Khu vực thế giới',
      changeStore: 'Đổi Quốc Gia / Cửa Hàng'
    },
    id: {
      allDepartments: 'Semua Departemen',
      bazaarDept: '🏬 Toserba Bazaar',
      cart: 'Keranjang',
      addToCart: 'Tambah ke Keranjang',
      filters: 'Filter',
      material: 'Bahan',
      worldRegion: '🌍 Wilayah Dunia',
      changeStore: 'Ubah Negara / Toko'
    },
    th: {
      allDepartments: 'ทุกหมวดหมู่',
      bazaarDept: '🏬 ห้างสรรพสินค้า Bazaar',
      cart: 'ตะกร้า',
      addToCart: 'เพิ่มลงตะกร้า',
      filters: 'ตัวกรอง',
      material: 'วัสดุ',
      worldRegion: '🌍 ภูมิภาคโลก',
      changeStore: 'เปลี่ยนประเทศ / ร้านค้า'
    },
    tl: {
      allDepartments: 'Lahat ng Departamento',
      bazaarDept: '🏬 Bazaar Tindahan',
      cart: 'Cart',
      addToCart: 'Idagdag sa Cart',
      filters: 'Mga Filter',
      material: 'Materyales',
      worldRegion: '🌍 Rehiyon sa Mundo',
      changeStore: 'Palitan ang Bansa / Tindahan'
    }
  };

  // 12 Worldwide Signature Products representing all continents
  const WORLD_PRODUCTS = [
    {
      id: 'bzr_world_gh_shea_beauty',
      name: 'Accra Botanical Shea & Bronze Glow Ritual Set',
      brand: 'Bazaar Africa Heritage',
      cat: 'beauty',
      deptGroup: 'beauty',
      originCountry: 'GH',
      originLabel: '🇬🇭 Ghana',
      regionCode: 'AF',
      price: '$28.50',
      numeric_price: 28.50,
      origPrice: '$56.00',
      promoCode: 'CLIP10',
      promoPrice: '$25.65',
      rating: 4.9,
      reviews: 412,
      swatches: [{ name: 'Sunlit Shea', hex: '#d97706' }, { name: 'Pure Dew', hex: '#86efac' }],
      img: 'https://bazaar-standalone.vercel.app/brand/dept/dept-beauty-jewelry.jpg',
      badge: 'hot',
      bestSeller: true,
      topRated: true,
      occasions: ['Gift Ready', 'Holiday & Festive', 'Casual'],
      gender: ['Womens', 'Gender Neutral'],
      ageRange: ['Adult', 'Teens'],
      sizeRange: ['One Size'],
      sizes: ['One Size'],
      material: 'Botanical',
      style: 'Lightweight',
      freePickup: true,
      fastDelivery: true,
      desc: 'Raw West African shea skincare oil paired with bronze radiance drops handcrafted cleanly for all skin tones.',
      supplier: 'Bazaar Direct'
    },
    {
      id: 'bzr_world_jp_tokyo_knit',
      name: 'Tokyo Minimalist Ribbed Knit Studio Pullover',
      brand: 'Bazaar Asia Atelier',
      cat: 'threads',
      deptGroup: 'sweaters',
      originCountry: 'JP',
      originLabel: '🇯🇵 Japan',
      regionCode: 'APAC',
      price: '$36.00',
      numeric_price: 36.00,
      origPrice: '$68.00',
      promoCode: 'WINTER15',
      promoPrice: '$30.60',
      rating: 4.9,
      reviews: 318,
      swatches: [{ name: 'Wabi Oatmeal', hex: '#d6c8b6' }, { name: 'Sumi Ink', hex: '#1c1917' }],
      img: 'https://bazaar-standalone.vercel.app/brand/dept/dept-sweater-model.jpg',
      badge: 'hot',
      bestSeller: true,
      occasions: ['Work & Tailored', 'Casual', 'Cold Weather'],
      gender: ['Womens', 'Gender Neutral'],
      ageRange: ['Adult'],
      sizeRange: ['Regular', 'Petite'],
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      material: 'Cotton',
      style: 'Casual Knit',
      freePickup: true,
      fastDelivery: true,
      desc: 'Architectural Tokyo-inspired fine-gauge cotton knit sweater engineered for featherlight drape and breathability.',
      supplier: 'Bazaar Direct'
    },
    {
      id: 'bzr_world_kr_seoul_active',
      name: 'Seoul Studio Lightweight Zip Track Jacket',
      brand: 'Bazaar Seoul Edit',
      cat: 'threads',
      deptGroup: 'outerwear',
      originCountry: 'KR',
      originLabel: '🇰🇷 South Korea',
      regionCode: 'APAC',
      price: '$41.50',
      numeric_price: 41.50,
      origPrice: '$79.00',
      promoCode: 'WINTER15',
      promoPrice: '$35.28',
      rating: 4.8,
      reviews: 265,
      swatches: [{ name: 'Obsidian', hex: '#18181b' }, { name: 'Ice Mist', hex: '#cbd5e1' }],
      img: 'https://bazaar-standalone.vercel.app/brand/dept/dept-active-shine-jacket.jpg',
      badge: 'deal',
      bestSeller: false,
      topRated: true,
      occasions: ['Active & Gym', 'Casual'],
      gender: ['Womens', 'Juniors'],
      ageRange: ['Adult', 'Teens'],
      sizeRange: ['Regular', 'Petite'],
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      material: 'Cotton Blend',
      style: 'Lightweight',
      freePickup: true,
      fastDelivery: true,
      desc: 'Minimalist Seoul athletic mock-neck zip jacket tailored in smooth stretch interlock fabric.',
      supplier: 'Bazaar Direct'
    },
    {
      id: 'bzr_world_it_milan_coat',
      name: 'Milano Double-Breasted Wool Blend Overcoat',
      brand: 'Bazaar Europa',
      cat: 'threads',
      deptGroup: 'outerwear',
      originCountry: 'IT',
      originLabel: '🇮🇹 Italy',
      regionCode: 'EU',
      price: '$124.00',
      numeric_price: 124.00,
      origPrice: '$240.00',
      promoCode: 'BAZAAR20',
      promoPrice: '$99.20',
      rating: 4.9,
      reviews: 441,
      swatches: [{ name: 'Roman Taupe', hex: '#8b7365' }, { name: 'Espresso', hex: '#4a3228' }, { name: 'Noir', hex: '#171717' }],
      img: 'https://bazaar-standalone.vercel.app/brand/dept/dept-wool-trench.jpg',
      badge: 'hot',
      bestSeller: true,
      occasions: ['Work & Tailored', 'Holiday & Festive', 'Cold Weather'],
      gender: ['Womens'],
      ageRange: ['Adult'],
      sizeRange: ['Regular', 'Plus', 'Petite'],
      sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
      material: 'Wool & Wool Blend',
      style: 'Tailored',
      freePickup: true,
      fastDelivery: true,
      desc: 'Milanese brushed wool-blend tailored coat with sharp notched lapels and silky full lining.',
      supplier: 'Bazaar Direct'
    },
    {
      id: 'bzr_world_fr_paris_cardigan',
      name: 'Paris Rive Gauche Plaid Flannel & Blazer Edit',
      brand: 'Bazaar Europa',
      cat: 'threads',
      deptGroup: 'menswear',
      originCountry: 'FR',
      originLabel: '🇫🇷 France',
      regionCode: 'EU',
      price: '$62.00',
      numeric_price: 62.00,
      origPrice: '$138.00',
      promoCode: 'WINTER15',
      promoPrice: '$52.70',
      rating: 4.9,
      reviews: 208,
      swatches: [{ name: 'Paris Navy', hex: '#1e3a5f' }, { name: 'Charcoal', hex: '#374151' }],
      img: 'https://bazaar-standalone.vercel.app/brand/dept/dept-mens-tailored.jpg',
      badge: 'hot',
      bestSeller: true,
      occasions: ['Work & Tailored', 'Holiday & Festive'],
      gender: ['Mens'],
      ageRange: ['Adult'],
      sizeRange: ['Regular', 'Big & Tall'],
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      material: 'Wool & Wool Blend',
      style: 'Tailored',
      freePickup: true,
      fastDelivery: true,
      desc: 'Parisian soft-shoulder tailored stretch blazer crafted for seamless international travel.',
      supplier: 'Bazaar Direct'
    },
    {
      id: 'bzr_world_de_berlin_buffet',
      name: 'Berlin Precision Stainless Triple Server',
      brand: 'Bazaar Global Kitchen',
      cat: 'home',
      deptGroup: 'kitchen',
      originCountry: 'DE',
      originLabel: '🇩🇪 Germany',
      regionCode: 'EU',
      price: '$54.00',
      numeric_price: 54.00,
      origPrice: '$129.00',
      promoCode: 'WINTER15',
      promoPrice: '$45.90',
      rating: 4.8,
      reviews: 390,
      swatches: [{ name: 'Brushed Inox', hex: '#94a3b8' }, { name: 'Obsidian', hex: '#1f2937' }],
      img: 'https://bazaar-standalone.vercel.app/brand/dept/dept-kitchen-buffet.jpg',
      badge: 'deal',
      bestSeller: true,
      occasions: ['Holiday & Festive', 'Home & Lounge', 'Gift Ready'],
      gender: ['Gender Neutral'],
      ageRange: ['Adult'],
      sizeRange: ['One Size'],
      sizes: ['One Size'],
      material: 'Stainless Steel',
      style: 'Everyday Home',
      freePickup: true,
      fastDelivery: true,
      desc: 'Heavy-gauge stainless three-zone buffet cooker engineered for festive banquets and family dinners worldwide.',
      supplier: 'Bazaar Direct'
    },
    {
      id: 'bzr_world_br_sao_leather_boot',
      name: 'São Paulo Artisanal Leather Lug Boot',
      brand: 'Bazaar Americas',
      cat: 'threads',
      deptGroup: 'footwear',
      originCountry: 'BR',
      originLabel: '🇧🇷 Brazil',
      regionCode: 'LATAM',
      price: '$44.00',
      numeric_price: 44.00,
      origPrice: '$92.00',
      promoCode: 'CLIP10',
      promoPrice: '$39.60',
      rating: 4.8,
      reviews: 287,
      swatches: [{ name: 'Caramel Cognac', hex: '#9a5b32' }, { name: 'Noir', hex: '#1c1917' }],
      img: 'https://bazaar-standalone.vercel.app/brand/dept/dept-boots-flatlay.jpg',
      badge: 'hot',
      bestSeller: true,
      occasions: ['Casual', 'Work & Tailored'],
      gender: ['Womens', 'Mens'],
      ageRange: ['Adult'],
      sizeRange: ['Regular'],
      sizes: ['S', 'M', 'L', 'XL'],
      material: 'Leather',
      style: 'Midweight',
      freePickup: true,
      fastDelivery: true,
      desc: 'Supple Brazilian tumbled-leather ankle boot with cushioned insole and all-terrain grip sole.',
      supplier: 'Bazaar Direct'
    },
    {
      id: 'bzr_world_in_jaipur_linens',
      name: 'Jaipur Handloom Lofty Organic Bath Towel Set',
      brand: 'Bazaar World Home',
      cat: 'home',
      deptGroup: 'home_cozy',
      originCountry: 'IN',
      originLabel: '🇮🇳 India',
      regionCode: 'APAC',
      price: '$18.50',
      numeric_price: 18.50,
      origPrice: '$38.00',
      promoCode: 'CLIP10',
      promoPrice: '$16.65',
      rating: 4.9,
      reviews: 1240,
      swatches: [{ name: 'Lotus Ivory', hex: '#f5f5f0' }, { name: 'Peacock Blue', hex: '#2563eb' }, { name: 'Saffron Rose', hex: '#9f1239' }],
      img: 'https://bazaar-standalone.vercel.app/brand/dept/dept-bath-home-cozy.jpg',
      badge: 'hot',
      bestSeller: true,
      occasions: ['Home & Lounge', 'Gift Ready'],
      gender: ['Gender Neutral'],
      ageRange: ['Adult'],
      sizeRange: ['One Size'],
      sizes: ['One Size'],
      material: 'Cotton',
      style: 'Everyday Home',
      freePickup: true,
      fastDelivery: true,
      desc: 'Long-staple Indian combed cotton bath sheets & chevron throws spun for lasting softness.',
      supplier: 'Bazaar Direct'
    },
    {
      id: 'bzr_world_ae_dubai_jewelry',
      name: 'Dubai 14K Gold-Plated Heirloom Gift Box & Watch',
      brand: 'Bazaar Gulf IceBox',
      cat: 'icebox',
      deptGroup: 'jewelry_watches',
      originCountry: 'AE',
      originLabel: '🇦🇪 UAE',
      regionCode: 'ME',
      price: '$58.00',
      numeric_price: 58.00,
      origPrice: '$128.00',
      promoCode: 'WINTER15',
      promoPrice: '$49.30',
      rating: 4.9,
      reviews: 312,
      swatches: [{ name: '24K Hue Gold', hex: '#eab308' }, { name: 'Rose Sand', hex: '#fda4af' }],
      img: 'https://bazaar-standalone.vercel.app/brand/dept/dept-beauty-jewelry.jpg',
      badge: 'hot',
      bestSeller: true,
      occasions: ['Gift Ready', 'Holiday & Festive', 'Work & Tailored'],
      gender: ['Womens', 'Mens'],
      ageRange: ['Adult'],
      sizeRange: ['One Size'],
      sizes: ['One Size'],
      material: '14K Gold Plate',
      style: 'Tailored',
      freePickup: true,
      fastDelivery: true,
      desc: 'Signature keepsake jewelry & sapphire-coated quartz timepiece gift box curated in Dubai.',
      supplier: 'Bazaar Direct'
    },
    {
      id: 'bzr_world_gb_london_parka',
      name: 'London Rain-Guard Quilted Nylon Bomber',
      brand: 'Bazaar UK Outdoors',
      cat: 'threads',
      deptGroup: 'outerwear',
      originCountry: 'GB',
      originLabel: '🇬🇧 UK',
      regionCode: 'EU',
      price: '$48.00',
      numeric_price: 48.00,
      origPrice: '$96.00',
      promoCode: 'WINTER15',
      promoPrice: '$40.80',
      rating: 4.8,
      reviews: 215,
      swatches: [{ name: 'British Racing Olive', hex: '#3f6212' }, { name: 'Navy', hex: '#1e3a5f' }],
      img: 'https://bazaar-standalone.vercel.app/brand/dept/dept-nylon-bomber.jpg',
      badge: 'deal',
      bestSeller: false,
      topRated: true,
      occasions: ['Cold Weather', 'Casual'],
      gender: ['Womens', 'Mens'],
      ageRange: ['Adult'],
      sizeRange: ['Regular', 'Big & Tall', 'Plus'],
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      material: 'Nylon',
      style: 'Midweight',
      freePickup: true,
      fastDelivery: true,
      desc: 'Showerproof quilted flight bomber tuned for misty London commutes and crisp autumn weekends.',
      supplier: 'Bazaar Direct'
    },
    {
      id: 'bzr_world_ke_nairobi_fleece',
      name: 'Nairobi Highland Sherpa Half-Snap Cozy Pullover',
      brand: 'Bazaar East Africa',
      cat: 'arena',
      deptGroup: 'activewear',
      originCountry: 'KE',
      originLabel: '🇰🇪 Kenya',
      regionCode: 'AF',
      price: '$39.50',
      numeric_price: 39.50,
      origPrice: '$74.00',
      promoCode: 'CLIP10',
      promoPrice: '$35.55',
      rating: 4.9,
      reviews: 279,
      swatches: [{ name: 'Charcoal Ridge', hex: '#27272a' }, { name: 'Savanna Clay', hex: '#991b1b' }],
      img: 'https://bazaar-standalone.vercel.app/brand/dept/dept-fleece-pullover.jpg',
      badge: 'hot',
      bestSeller: true,
      occasions: ['Active & Gym', 'Casual', 'Cold Weather'],
      gender: ['Womens', 'Mens', 'Gender Neutral'],
      ageRange: ['Adult', 'Teens'],
      sizeRange: ['Regular', 'Plus'],
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      material: 'Sherpa',
      style: 'Midweight',
      freePickup: true,
      fastDelivery: true,
      desc: 'Breathable lofted sherpa pullover crafted for highland mornings, trails & everyday comfort.',
      supplier: 'Bazaar Direct'
    },
    {
      id: 'bzr_world_au_sydney_vest',
      name: 'Sydney Coast Quilted Insulated Trail Vest',
      brand: 'Bazaar Oceania',
      cat: 'threads',
      deptGroup: 'outerwear',
      originCountry: 'AU',
      originLabel: '🇦🇺 Australia',
      regionCode: 'APAC',
      price: '$42.00',
      numeric_price: 42.00,
      origPrice: '$78.00',
      promoCode: 'CLIP10',
      promoPrice: '$37.80',
      rating: 4.8,
      reviews: 194,
      swatches: [{ name: 'Uluru Rust', hex: '#991b1b' }, { name: 'Pacific Slate', hex: '#475569' }],
      img: 'https://bazaar-standalone.vercel.app/brand/dept/dept-quilted-vest.jpg',
      badge: 'deal',
      bestSeller: false,
      topRated: true,
      occasions: ['Active & Gym', 'Casual'],
      gender: ['Mens', 'Gender Neutral'],
      ageRange: ['Adult'],
      sizeRange: ['Regular', 'Big & Tall'],
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      material: 'Nylon',
      style: 'Midweight',
      freePickup: true,
      fastDelivery: true,
      desc: 'Packable insulated ripstop nylon vest built for coastal breezes and outdoor adventures.',
      supplier: 'Bazaar Direct'
    }
  ];

  const COUNTRY_BY_CODE = {};
  const COUNTRY_BY_SLUG = {};
  COUNTRIES.forEach(c => {
    COUNTRY_BY_CODE[c.code] = c;
    COUNTRY_BY_SLUG[c.slug] = c;
  });

  const LANG_BY_CODE = {};
  LANGUAGES.forEach(l => { LANG_BY_CODE[l.code] = l; });
  function normalizeLangCode(raw) {
    const low = String(raw || '').trim().toLowerCase();
    if (!low) return '';
    if (LANG_BY_CODE[low]) return low;
    if (low === 'zh-cn' || low === 'zh-tw' || low.startsWith('zh-')) return 'zh';
    if (low === 'ak') return 'tw';
    const base = low.split('-')[0];
    return LANG_BY_CODE[base] ? base : '';
  }

  const state = {
    country: 'US',
    lang: 'en',
    modalRegion: 'ALL'
  };

  function resolveInitialLocale() {
    try {
      const sp = new URLSearchParams(global.location.search || '');
      const qCountry = (sp.get('country') || '').toUpperCase();
      const qLang = normalizeLangCode(sp.get('lang') || '');
      const pathSlug = (global.location.pathname || '').replace(/^\/+|\/+$/g, '').split('/')[0].toLowerCase();

      if (qCountry && COUNTRY_BY_CODE[qCountry]) {
        state.country = qCountry;
        state.lang = qLang || COUNTRY_BY_CODE[qCountry].defaultLang;
        return;
      }
      if (pathSlug && COUNTRY_BY_SLUG[pathSlug]) {
        const c = COUNTRY_BY_SLUG[pathSlug];
        state.country = c.code;
        state.lang = qLang || c.defaultLang;
        return;
      }
      if (qLang) {
        state.lang = qLang;
      }
      const saved = global.localStorage && global.localStorage.getItem('bzrGlobalLocale');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.country && COUNTRY_BY_CODE[parsed.country]) state.country = parsed.country;
        const nSavedLang = normalizeLangCode(parsed.lang);
        if (nSavedLang) state.lang = nSavedLang;
        if (qLang) state.lang = qLang;
      } else {
        const fCountry = (global.localStorage && global.localStorage.getItem('bzr_global_country_v1') || '').toUpperCase();
        const fLang = normalizeLangCode(global.localStorage && global.localStorage.getItem('bzr_global_lang_v1'));
        if (fCountry && COUNTRY_BY_CODE[fCountry]) {
          state.country = fCountry;
          state.lang = fLang || COUNTRY_BY_CODE[fCountry].defaultLang;
        } else if (fLang) {
          state.lang = fLang;
        }
      }
    } catch (_) {}
  }

  function getCountry() {
    return COUNTRY_BY_CODE[state.country] || COUNTRY_BY_CODE.US;
  }

  function getLang() {
    return LANG_BY_CODE[state.lang] || LANG_BY_CODE.en;
  }

  function t(key) {
    const dict = I18N[state.lang] || EN;
    return dict[key] || EN[key] || key;
  }

  function formatPrice(usdInput) {
    const c = getCountry();
    const numUsd = typeof usdInput === 'number'
      ? usdInput
      : parseFloat(String(usdInput || '0').replace(/[^0-9.]/g, '')) || 0;
    const converted = numUsd * (c.rate || 1);
    if (c.noDecimals) {
      return c.symbol + Math.round(converted).toLocaleString();
    }
    return c.symbol + converted.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function applyDomLocale() {
    const c = getCountry();
    const l = getLang();
    try {
      document.documentElement.lang = l.code;
      document.documentElement.dir = l.rtl ? 'rtl' : 'ltr';
    } catch (_) {}

    const btn = document.getElementById('bzrGlobalLocaleBtn');
    if (btn) {
      btn.setAttribute('data-no-translate', 'true');
      btn.innerHTML = `<span style="font-size:15px;line-height:1">${c.flag}</span><span><span class="bb-util-sub">${c.name}</span><span class="bb-util-main">${l.code.toUpperCase()} · ${c.currency}</span></span>`;
    }

    const barWrap = document.getElementById('bzrGlobalSiteBar');
    if (barWrap) barWrap.setAttribute('data-no-translate', 'true');
    const bar = document.getElementById('bzrGlobalSiteBarText');
    if (bar) {
      bar.innerHTML = `${c.flag} <strong>BAZAAR ${c.nativeName.toUpperCase()}</strong> · ${c.hub} · ${l.nativeName} · ${c.currency} (${c.symbol.trim()}) · ${t('shippedWorldwide')}`;
    }
    const barBtn = document.getElementById('bzrGlobalSiteSwitchBtn');
    if (barBtn) barBtn.textContent = t('globalSiteTagline');
    const cartTot = document.getElementById('bzrCartTotalA');
    if (cartTot) cartTot.setAttribute('data-no-translate', 'true');

    const storeLbl = document.getElementById('bzrDeptStoreLabel');
    if (storeLbl) storeLbl.textContent = `${c.flag} ${c.hub}`;

    const sInp = document.getElementById('searchInput');
    if (sInp) sInp.placeholder = t('searchPlaceholder');

    document.querySelectorAll('[data-bzr-i18n]').forEach(el => {
      el.setAttribute('data-no-translate', 'true');
      const k = el.getAttribute('data-bzr-i18n');
      if (k) el.textContent = t(k);
    });

    const catMap = {
      '': t('allDepartments'),
      dept: t('bazaarDept'),
      holiday: t('winterEdit'),
      deals: t('currentDeals')
    };
    const scEl = document.getElementById('bzrSearchScope');
    if (scEl) {
      Array.from(scEl.options).forEach(opt => {
        if (catMap[opt.value]) opt.textContent = catMap[opt.value];
      });
    }

    const signEl = document.querySelector('#bzrSignInBtn .bb-util-main');
    if (signEl && /Sign In|Iniciar|Connexion|Anmelden|Entrar|Accedi|تسجيل|登录|ログイン|로그인/i.test(signEl.textContent || '')) {
      signEl.textContent = t('signIn');
    }
    const delivEl = document.querySelector('.bb-util-btn[title="Delivery Hub"] .bb-util-main');
    if (delivEl) delivEl.textContent = t('deliveryHub');
    const cardBtn = document.querySelector('button[title="Bazaar Card & Rewards"]');
    if (cardBtn) cardBtn.textContent = t('bazaarCard');
    const regBtn = document.querySelector('button[title="Baby & Gift Registry"]');
    if (regBtn) regBtn.textContent = t('registry');
    const coupBtn = document.querySelector('button[title="Bazaar Coupons & Promo Codes"]');
    if (coupBtn) coupBtn.textContent = t('coupons');
    const helpBtn = document.querySelector('button[title="Bazaar Help Center"]');
    if (helpBtn) helpBtn.textContent = t('help');
  }

  function setLocale(countryCode, langCode, updateUrl, skipFabSync) {
    const cc = String(countryCode || state.country).toUpperCase();
    const rawLang = langCode || (COUNTRY_BY_CODE[cc] ? COUNTRY_BY_CODE[cc].defaultLang : state.lang);
    const lc = normalizeLangCode(rawLang) || 'en';
    if (COUNTRY_BY_CODE[cc]) state.country = cc;
    if (LANG_BY_CODE[lc]) state.lang = lc;

    try {
      if (global.localStorage) {
        global.localStorage.setItem('bzrGlobalLocale', JSON.stringify({ country: state.country, lang: state.lang }));
        global.localStorage.setItem('bzr_global_country_v1', state.country);
        global.localStorage.setItem('bzr_global_lang_v1', state.lang === 'zh' ? 'zh-CN' : state.lang === 'tw' ? 'ak' : state.lang);
      }
    } catch (_) {}

    if (updateUrl !== false) {
      try {
        const u = new URL(global.location.href);
        u.searchParams.set('country', state.country);
        u.searchParams.set('lang', state.lang);
        global.history.replaceState({}, '', u.pathname + u.search + u.hash);
      } catch (_) {}
    }

    applyDomLocale();
    try {
      if (typeof global.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        global.dispatchEvent(new CustomEvent('bzr:localechange', { detail: { country: getCountry(), lang: getLang(), fromFab: Boolean(skipFabSync) } }));
      }
    } catch (_) {}
    if (typeof global._bzrUpdateBadge === 'function') global._bzrUpdateBadge();
    if (typeof global.bzrDeptRenderCarousel === 'function') global.bzrDeptRenderCarousel();
    if (typeof global.bzrDeptFilter === 'function') global.bzrDeptFilter(global._bzrDeptActiveGroup || 'all', false, true);
    if (typeof global.renderProducts === 'function') global.renderProducts();
    if (!skipFabSync && typeof global.showBzrToast === 'function') {
      const c = getCountry();
      const l = getLang();
      global.showBzrToast(`${c.flag} Bazaar ${c.name} (${l.nativeName} · ${c.currency}) activated`, '#6e0d3a');
    }
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function renderModalContent(query) {
    const body = document.getElementById('bzrGlobalModalBody');
    if (!body) return;
    const q = String(query || '').trim().toLowerCase();
    const c = getCountry();
    const l = getLang();

    const filteredCountries = COUNTRIES.filter(item => {
      if (state.modalRegion !== 'ALL' && item.region !== state.modalRegion) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.nativeName.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.currency.toLowerCase().includes(q) ||
        item.hub.toLowerCase().includes(q)
      );
    });

    body.innerHTML = `
      <div style="margin-bottom:14px">
        <div style="font-size:12px;font-weight:900;color:#6e0d3a;text-transform:uppercase;letter-spacing:.05em;margin-bottom:8px">1. Choose Language (22 Major Languages Worldwide)</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          ${LANGUAGES.map(langObj => {
            const act = langObj.code === l.code;
            return `<button type="button" onclick="window.BZR_GLOBAL.setLocale('${c.code}','${langObj.code}');window.BZR_GLOBAL.renderModalContent(document.getElementById('bzrGlobalSearch')?.value||'')" style="border:1.5px solid ${act ? '#6e0d3a' : '#d6d3d1'};background:${act ? '#6e0d3a' : '#ffffff'};color:${act ? '#ffffff' : '#1c1917'};border-radius:999px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer">${esc(langObj.nativeName)} <span style="opacity:.75;font-size:10.5px">(${langObj.code.toUpperCase()})</span></button>`;
          }).join('')}
        </div>
      </div>

      <div style="margin-top:16px;padding-top:14px;border-top:1px solid #e7e5e4">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px">
          <div style="font-size:12px;font-weight:900;color:#6e0d3a;text-transform:uppercase;letter-spacing:.05em">2. Select Country Storefront &amp; Currency (${filteredCountries.length} Countries)</div>
          <div style="display:flex;gap:5px;flex-wrap:wrap">
            <button type="button" onclick="window.BZR_GLOBAL.setModalRegion('ALL')" style="border:1px solid ${state.modalRegion === 'ALL' ? '#1c1917' : '#d6d3d1'};background:${state.modalRegion === 'ALL' ? '#1c1917' : '#fff'};color:${state.modalRegion === 'ALL' ? '#fff' : '#1c1917'};border-radius:999px;padding:3px 9px;font-size:11px;font-weight:700;cursor:pointer">All World</button>
            ${REGIONS.map(r => `<button type="button" onclick="window.BZR_GLOBAL.setModalRegion('${r.code}')" style="border:1px solid ${state.modalRegion === r.code ? '#1c1917' : '#d6d3d1'};background:${state.modalRegion === r.code ? '#1c1917' : '#fff'};color:${state.modalRegion === r.code ? '#fff' : '#1c1917'};border-radius:999px;padding:3px 9px;font-size:11px;font-weight:700;cursor:pointer">${esc(r.name)}</button>`).join('')}
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:9px">
          ${filteredCountries.map(co => {
            const act = co.code === c.code;
            return `<button type="button" onclick="window.BZR_GLOBAL.setLocale('${co.code}','${co.defaultLang}');window.BZR_GLOBAL.closeModal()" style="text-align:left;border:1.5px solid ${act ? '#6e0d3a' : '#e7e5e4'};background:${act ? '#fdf2f8' : '#fafaf9'};color:#1c1917;border-radius:10px;padding:10px 12px;cursor:pointer;display:flex;align-items:center;gap:10px">
              <span style="font-size:24px;line-height:1">${co.flag}</span>
              <span style="min-width:0;flex:1">
                <span style="display:block;font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(co.nativeName)}</span>
                <span style="display:block;font-size:11px;color:#57534e">${esc(co.currency)} (${esc(co.symbol.trim())}) · ${esc(co.hub)}</span>
              </span>
            </button>`;
          }).join('')}
        </div>
      </div>
    `;
  }

  function closeModal() {
    const ov = document.getElementById('bzrGlobalLocaleModal');
    if (ov) ov.remove();
  }

  function openModal() {
    closeModal();
    const ov = document.createElement('div');
    ov.id = 'bzrGlobalLocaleModal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.58);z-index:10040;display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(3px)';
    ov.onclick = function (e) { if (e.target === ov) closeModal(); };
    ov.innerHTML = `
      <div style="background:#ffffff;color:#1c1917;border-radius:18px;max-width:860px;width:100%;max-height:88vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 70px rgba(0,0,0,.35);border-top:5px solid #6e0d3a">
        <div style="padding:16px 20px;border-bottom:1px solid #e7e5e4;display:flex;align-items:center;justify-content:space-between;gap:12px">
          <div>
            <div style="font-size:19px;font-weight:900;color:#6e0d3a">🌍 Bazaar Worldwide · Country, Language &amp; Currency</div>
            <div style="font-size:12px;color:#57534e;margin-top:2px">Cloned regional storefronts for 36 countries across 6 continents &amp; 22 major languages.</div>
          </div>
          <button type="button" onclick="window.BZR_GLOBAL.closeModal()" style="background:none;border:none;font-size:20px;cursor:pointer;color:#44403c;padding:4px 8px">✕</button>
        </div>
        <div style="padding:12px 20px 0">
          <input id="bzrGlobalSearch" placeholder="Search country, language, currency, or city hub (e.g. France, Tokyo, Ghana, EUR, Arabic)…" oninput="window.BZR_GLOBAL.renderModalContent(this.value)" style="width:100%;box-sizing:border-box;border:1.5px solid #d6d3d1;border-radius:10px;padding:10px 14px;font-size:13.5px;outline:none"/>
        </div>
        <div id="bzrGlobalModalBody" style="padding:16px 20px;overflow-y:auto;flex:1"></div>
      </div>
    `;
    document.body.appendChild(ov);
    renderModalContent('');
  }

  const CITY_GEO_MAP = {
    US: { lat: 39.0993, lng: -76.8483, useMiles: true, primaryCity: 'Laurel / Washington DC', deptStore: { name: 'Bazaar Dept — Mid-Atlantic Flagship (Laurel, MD)', address: '14700 Baltimore Ave, Laurel, MD 20707', hours: 'Mon–Sun 9:00 AM – 9:00 PM' }, cities: [{ q: '20707', label: '20707 · Laurel MD' }, { q: '10001', label: '10001 · New York' }, { q: '30345', label: '30345 · Atlanta' }, { q: '77036', label: '77036 · Houston' }, { q: '60611', label: '60611 · Chicago' }, { q: '90015', label: '90015 · Los Angeles' }] },
    CA: { lat: 43.6532, lng: -79.3832, useMiles: false, primaryCity: 'Toronto', deptStore: { name: 'Bazaar Dept — Toronto Eaton Centre Hub', address: '220 Yonge St, Toronto, ON M5B 2H1', hours: 'Mon–Sun 10:00 AM – 9:00 PM' }, cities: [{ q: 'Toronto', label: 'Toronto' }, { q: 'Montreal', label: 'Montreal' }, { q: 'Vancouver', label: 'Vancouver' }, { q: 'Calgary', label: 'Calgary' }, { q: 'Ottawa', label: 'Ottawa' }] },
    MX: { lat: 19.4326, lng: -99.1332, useMiles: false, primaryCity: 'Mexico City', deptStore: { name: 'Bazaar Dept — CDMX Polanco Hub', address: 'Av. Pdte. Masaryk 111, Polanco, Ciudad de México', hours: 'Mon–Sun 10:00 AM – 9:00 PM' }, cities: [{ q: 'Mexico City', label: 'CDMX' }, { q: 'Guadalajara', label: 'Guadalajara' }, { q: 'Monterrey', label: 'Monterrey' }, { q: 'Cancun', label: 'Cancún' }] },
    GB: { lat: 51.5072, lng: -0.1276, useMiles: true, primaryCity: 'London', deptStore: { name: 'Bazaar Dept — London Oxford Street Hub', address: '318 Oxford St, London W1C 1HF, UK', hours: 'Mon–Sat 9:30 AM – 9:00 PM' }, cities: [{ q: 'London', label: 'London' }, { q: 'Manchester', label: 'Manchester' }, { q: 'Birmingham', label: 'Birmingham' }, { q: 'Edinburgh', label: 'Edinburgh' }, { q: 'Bristol', label: 'Bristol' }] },
    FR: { lat: 48.8566, lng: 2.3522, useMiles: false, primaryCity: 'Paris', deptStore: { name: 'Bazaar Dept — Paris Haussmann Hub', address: '42 Boulevard Haussmann, 75009 Paris', hours: 'Mon–Sat 10:00 AM – 8:30 PM' }, cities: [{ q: 'Paris', label: 'Paris · 75001' }, { q: 'Lyon', label: 'Lyon' }, { q: 'Marseille', label: 'Marseille' }, { q: 'Toulouse', label: 'Toulouse' }, { q: 'Nice', label: 'Nice' }] },
    DE: { lat: 52.5200, lng: 13.4050, useMiles: false, primaryCity: 'Berlin', deptStore: { name: 'Bazaar Dept — Berlin Mitte Flagship', address: 'Friedrichstraße 180, 10117 Berlin', hours: 'Mon–Sat 10:00 AM – 8:00 PM' }, cities: [{ q: 'Berlin', label: 'Berlin' }, { q: 'Munich', label: 'München' }, { q: 'Hamburg', label: 'Hamburg' }, { q: 'Frankfurt', label: 'Frankfurt' }] },
    ES: { lat: 40.4168, lng: -3.7038, useMiles: false, primaryCity: 'Madrid', deptStore: { name: 'Bazaar Dept — Madrid Gran Vía Hub', address: 'Gran Vía 38, 28013 Madrid', hours: 'Mon–Sun 10:00 AM – 9:30 PM' }, cities: [{ q: 'Madrid', label: 'Madrid' }, { q: 'Barcelona', label: 'Barcelona' }, { q: 'Valencia', label: 'Valencia' }, { q: 'Seville', label: 'Sevilla' }] },
    IT: { lat: 45.4642, lng: 9.1900, useMiles: false, primaryCity: 'Milan', deptStore: { name: 'Bazaar Dept — Milano Duomo Hub', address: 'Corso Vittorio Emanuele II 24, 20122 Milano', hours: 'Mon–Sun 10:00 AM – 8:30 PM' }, cities: [{ q: 'Milan', label: 'Milano' }, { q: 'Rome', label: 'Roma' }, { q: 'Florence', label: 'Firenze' }, { q: 'Naples', label: 'Napoli' }] },
    PT: { lat: 38.7223, lng: -9.1393, useMiles: false, primaryCity: 'Lisbon', deptStore: { name: 'Bazaar Dept — Lisboa Chiado Hub', address: 'Rua Garrett 80, 1200-204 Lisboa', hours: 'Mon–Sun 10:00 AM – 8:00 PM' }, cities: [{ q: 'Lisbon', label: 'Lisboa' }, { q: 'Porto', label: 'Porto' }, { q: 'Faro', label: 'Faro' }] },
    NL: { lat: 52.3676, lng: 4.9041, useMiles: false, primaryCity: 'Amsterdam', deptStore: { name: 'Bazaar Dept — Amsterdam Dam Hub', address: 'Dam 1, 1012 JS Amsterdam', hours: 'Mon–Sun 10:00 AM – 8:00 PM' }, cities: [{ q: 'Amsterdam', label: 'Amsterdam' }, { q: 'Rotterdam', label: 'Rotterdam' }, { q: 'Utrecht', label: 'Utrecht' }] },
    PL: { lat: 52.2297, lng: 21.0122, useMiles: false, primaryCity: 'Warsaw', deptStore: { name: 'Bazaar Dept — Warszawa Centrum Hub', address: 'ul. Marszałkowska 104, 00-017 Warszawa', hours: 'Mon–Sat 9:00 AM – 9:00 PM' }, cities: [{ q: 'Warsaw', label: 'Warszawa' }, { q: 'Krakow', label: 'Kraków' }, { q: 'Gdansk', label: 'Gdańsk' }] },
    SE: { lat: 59.3293, lng: 18.0686, useMiles: false, primaryCity: 'Stockholm', deptStore: { name: 'Bazaar Dept — Stockholm Norrmalm Hub', address: 'Hamngatan 18, 111 47 Stockholm', hours: 'Mon–Fri 10:00 AM – 7:00 PM' }, cities: [{ q: 'Stockholm', label: 'Stockholm' }, { q: 'Gothenburg', label: 'Göteborg' }, { q: 'Malmo', label: 'Malmö' }] },
    TR: { lat: 41.0082, lng: 28.9784, useMiles: false, primaryCity: 'Istanbul', deptStore: { name: 'Bazaar Dept — Istanbul Nişantaşı Hub', address: 'Abdi İpekçi Cd. No:32, İstanbul', hours: 'Mon–Sun 10:00 AM – 10:00 PM' }, cities: [{ q: 'Istanbul', label: 'İstanbul' }, { q: 'Ankara', label: 'Ankara' }, { q: 'Izmir', label: 'İzmir' }] },
    CH: { lat: 47.3769, lng: 8.5417, useMiles: false, primaryCity: 'Zurich', deptStore: { name: 'Bazaar Dept — Zürich Bahnhofstrasse Hub', address: 'Bahnhofstrasse 52, 8001 Zürich', hours: 'Mon–Sat 9:00 AM – 8:00 PM' }, cities: [{ q: 'Zurich', label: 'Zürich' }, { q: 'Geneva', label: 'Genève' }, { q: 'Basel', label: 'Basel' }] },
    RU: { lat: 55.7558, lng: 37.6173, useMiles: false, primaryCity: 'Moscow', deptStore: { name: 'Bazaar Dept — Moscow Tverskaya Hub', address: 'Tverskaya St 14, Moscow', hours: 'Mon–Sun 10:00 AM – 10:00 PM' }, cities: [{ q: 'Moscow', label: 'Москва' }, { q: 'Saint Petersburg', label: 'Санкт-Петербург' }] },
    GH: { lat: 5.6037, lng: -0.1870, useMiles: false, primaryCity: 'Accra', deptStore: { name: 'Bazaar Dept — Accra Airport City & Osu Hub', address: 'Liberation Rd, Airport Residential Area, Accra', hours: 'Mon–Sun 8:30 AM – 9:00 PM' }, cities: [{ q: 'Accra', label: 'Accra' }, { q: 'Kumasi', label: 'Kumasi' }, { q: 'Takoradi', label: 'Takoradi' }, { q: 'Tema', label: 'Tema' }, { q: 'Tamale', label: 'Tamale' }] },
    NG: { lat: 6.5244, lng: 3.3792, useMiles: false, primaryCity: 'Lagos', deptStore: { name: 'Bazaar Dept — Victoria Island Lagos Hub', address: 'Adeola Odeku St, Victoria Island, Lagos', hours: 'Mon–Sun 8:30 AM – 9:30 PM' }, cities: [{ q: 'Lagos', label: 'Lagos' }, { q: 'Abuja', label: 'Abuja' }, { q: 'Port Harcourt', label: 'Port Harcourt' }, { q: 'Ibadan', label: 'Ibadan' }] },
    KE: { lat: -1.2921, lng: 36.8219, useMiles: false, primaryCity: 'Nairobi', deptStore: { name: 'Bazaar Dept — Nairobi Westlands Hub', address: 'Woodvale Grove, Westlands, Nairobi', hours: 'Mon–Sun 8:30 AM – 9:00 PM' }, cities: [{ q: 'Nairobi', label: 'Nairobi' }, { q: 'Mombasa', label: 'Mombasa' }, { q: 'Kisumu', label: 'Kisumu' }] },
    ZA: { lat: -26.2041, lng: 28.0473, useMiles: false, primaryCity: 'Johannesburg', deptStore: { name: 'Bazaar Dept — Sandton City Johannesburg Hub', address: '83 Rivonia Rd, Sandton 2196', hours: 'Mon–Sun 9:00 AM – 8:00 PM' }, cities: [{ q: 'Johannesburg', label: 'Johannesburg' }, { q: 'Cape Town', label: 'Cape Town' }, { q: 'Durban', label: 'Durban' }] },
    EG: { lat: 30.0444, lng: 31.2357, useMiles: false, primaryCity: 'Cairo', deptStore: { name: 'Bazaar Dept — Cairo Zamalek Hub', address: '26th of July Corridor, Zamalek, Cairo', hours: 'Mon–Sun 10:00 AM – 11:00 PM' }, cities: [{ q: 'Cairo', label: 'Cairo · القاهرة' }, { q: 'Alexandria', label: 'Alexandria' }, { q: 'Giza', label: 'Giza' }] },
    MA: { lat: 33.5731, lng: -7.5898, useMiles: false, primaryCity: 'Casablanca', deptStore: { name: 'Bazaar Dept — Casablanca Maarif Hub', address: 'Bd d\'Anfa, Casablanca 20250', hours: 'Mon–Sun 9:30 AM – 9:30 PM' }, cities: [{ q: 'Casablanca', label: 'Casablanca' }, { q: 'Marrakech', label: 'Marrakech' }, { q: 'Rabat', label: 'Rabat' }] },
    AE: { lat: 25.2048, lng: 55.2708, useMiles: false, primaryCity: 'Dubai', deptStore: { name: 'Bazaar Dept — Dubai Downtown Hub', address: 'Sheikh Mohammed bin Rashid Blvd, Downtown Dubai', hours: 'Mon–Sun 10:00 AM – 11:00 PM' }, cities: [{ q: 'Dubai', label: 'Dubai · دبي' }, { q: 'Abu Dhabi', label: 'Abu Dhabi · أبوظبي' }, { q: 'Sharjah', label: 'Sharjah' }] },
    SA: { lat: 24.7136, lng: 46.6753, useMiles: false, primaryCity: 'Riyadh', deptStore: { name: 'Bazaar Dept — Riyadh Olaya Flagship Hub', address: 'King Fahd Rd, Al Olaya, Riyadh 12211', hours: 'Sat–Thu 9:30 AM – 11:00 PM' }, cities: [{ q: 'Riyadh', label: 'Riyadh · الرياض' }, { q: 'Jeddah', label: 'Jeddah · جدة' }] },
    IN: { lat: 19.0760, lng: 72.8777, useMiles: false, primaryCity: 'Mumbai', deptStore: { name: 'Bazaar Dept — Mumbai Bandra-Kurla Hub', address: 'G Block BKC, Bandra East, Mumbai 400051', hours: 'Mon–Sun 10:00 AM – 10:00 PM' }, cities: [{ q: 'Mumbai', label: 'Mumbai · मुंबई' }, { q: 'New Delhi', label: 'Delhi · दिल्ली' }, { q: 'Bengaluru', label: 'Bengaluru' }, { q: 'Hyderabad', label: 'Hyderabad' }] },
    CN: { lat: 31.2304, lng: 121.4737, useMiles: false, primaryCity: 'Shanghai', deptStore: { name: 'Bazaar Dept — Shanghai Jing\'an Hub', address: '1266 Nanjing Rd W, Shanghai 200040', hours: 'Mon–Sun 10:00 AM – 10:00 PM' }, cities: [{ q: 'Shanghai', label: '上海 Shanghai' }, { q: 'Beijing', label: '北京 Beijing' }, { q: 'Shenzhen', label: '深圳 Shenzhen' }] },
    JP: { lat: 35.6762, lng: 139.6503, useMiles: false, primaryCity: 'Tokyo', deptStore: { name: 'Bazaar Dept — Tokyo Shibuya Scramble Hub', address: '2-24-12 Shibuya, Tokyo 150-0002', hours: 'Mon–Sun 10:00 AM – 9:00 PM' }, cities: [{ q: 'Tokyo', label: '東京 Tokyo' }, { q: 'Osaka', label: '大阪 Osaka' }, { q: 'Kyoto', label: '京都 Kyoto' }, { q: 'Yokohama', label: '横浜 Yokohama' }] },
    KR: { lat: 37.5665, lng: 126.9780, useMiles: false, primaryCity: 'Seoul', deptStore: { name: 'Bazaar Dept — Seoul Myeongdong & Gangnam Hub', address: '81 Namdaemun-ro, Jung-gu, Seoul', hours: 'Mon–Sun 10:30 AM – 8:30 PM' }, cities: [{ q: 'Seoul', label: '서울 Seoul' }, { q: 'Busan', label: '부산 Busan' }] },
    VN: { lat: 10.8231, lng: 106.6297, useMiles: false, primaryCity: 'Ho Chi Minh City', deptStore: { name: 'Bazaar Dept — Ho Chi Minh District 1 Hub', address: '65 Lê Lợi, Quận 1, TP.HCM', hours: 'Mon–Sun 9:30 AM – 10:00 PM' }, cities: [{ q: 'Ho Chi Minh City', label: 'TP.HCM' }, { q: 'Hanoi', label: 'Hà Nội' }] },
    ID: { lat: -6.2088, lng: 106.8456, useMiles: false, primaryCity: 'Jakarta', deptStore: { name: 'Bazaar Dept — Jakarta Thamrin Hub', address: 'Jl. M.H. Thamrin No.1, Jakarta 10310', hours: 'Mon–Sun 10:00 AM – 10:00 PM' }, cities: [{ q: 'Jakarta', label: 'Jakarta' }, { q: 'Bali', label: 'Bali' }] },
    TH: { lat: 13.7563, lng: 100.5018, useMiles: false, primaryCity: 'Bangkok', deptStore: { name: 'Bazaar Dept — Bangkok Siam Hub', address: '991 Rama I Rd, Bangkok 10330', hours: 'Mon–Sun 10:00 AM – 10:00 PM' }, cities: [{ q: 'Bangkok', label: 'Bangkok' }, { q: 'Chiang Mai', label: 'Chiang Mai' }] },
    PH: { lat: 14.5995, lng: 120.9842, useMiles: false, primaryCity: 'Manila', deptStore: { name: 'Bazaar Dept — Manila BGC Hub', address: '5th Ave, BGC, Taguig 1634, Manila', hours: 'Mon–Sun 10:00 AM – 10:00 PM' }, cities: [{ q: 'Manila', label: 'Manila / BGC' }, { q: 'Cebu', label: 'Cebu' }] },
    SG: { lat: 1.3521, lng: 103.8198, useMiles: false, primaryCity: 'Singapore', deptStore: { name: 'Bazaar Dept — Singapore Orchard Road Hub', address: '290 Orchard Rd, Singapore 238859', hours: 'Mon–Sun 10:00 AM – 10:00 PM' }, cities: [{ q: 'Orchard Singapore', label: 'Orchard' }, { q: 'Marina Bay Singapore', label: 'Marina Bay' }] },
    AU: { lat: -33.8688, lng: 151.2093, useMiles: false, primaryCity: 'Sydney', deptStore: { name: 'Bazaar Dept — Sydney Pitt Street Hub', address: '188 Pitt St, Sydney NSW 2000', hours: 'Mon–Sun 9:30 AM – 7:00 PM' }, cities: [{ q: 'Sydney', label: 'Sydney' }, { q: 'Melbourne', label: 'Melbourne' }, { q: 'Brisbane', label: 'Brisbane' }] },
    BR: { lat: -23.5505, lng: -46.6333, useMiles: false, primaryCity: 'São Paulo', deptStore: { name: 'Bazaar Dept — São Paulo Paulista Hub', address: 'Av. Paulista 1230, São Paulo - SP', hours: 'Mon–Sun 10:00 AM – 10:00 PM' }, cities: [{ q: 'Sao Paulo', label: 'São Paulo' }, { q: 'Rio de Janeiro', label: 'Rio de Janeiro' }, { q: 'Belo Horizonte', label: 'Belo Horizonte' }] },
    CO: { lat: 4.7110, lng: -74.0721, useMiles: false, primaryCity: 'Bogotá', deptStore: { name: 'Bazaar Dept — Bogotá Zona T Hub', address: 'Cra. 13 #82-71, Bogotá', hours: 'Mon–Sun 10:00 AM – 9:00 PM' }, cities: [{ q: 'Bogota', label: 'Bogotá' }, { q: 'Medellin', label: 'Medellín' }, { q: 'Cali', label: 'Cali' }] },
    AR: { lat: -34.6037, lng: -58.3816, useMiles: false, primaryCity: 'Buenos Aires', deptStore: { name: 'Bazaar Dept — Buenos Aires Palermo Hub', address: 'Av. Santa Fe 3253, Buenos Aires', hours: 'Mon–Sun 10:00 AM – 10:00 PM' }, cities: [{ q: 'Buenos Aires', label: 'Buenos Aires' }, { q: 'Cordoba', label: 'Córdoba' }] }
  };

  COUNTRIES.forEach(function (co) {
    const g = CITY_GEO_MAP[co.code] || CITY_GEO_MAP.US;
    co.lat = g.lat;
    co.lng = g.lng;
    co.useMiles = Boolean(g.useMiles);
    co.primaryCity = g.primaryCity;
    co.deptStore = g.deptStore;
    co.cities = g.cities;
  });

  function getQuickCities(code) {
    const co = COUNTRY_BY_CODE[String(code || state.country).toUpperCase()] || getCountry();
    return co.cities || CITY_GEO_MAP.US.cities;
  }

  function getDeptStore(code) {
    const co = COUNTRY_BY_CODE[String(code || state.country).toUpperCase()] || getCountry();
    return co.deptStore || CITY_GEO_MAP.US.deptStore;
  }

  function formatDistance(miles, code) {
    if (miles == null || isNaN(Number(miles))) return '';
    const co = COUNTRY_BY_CODE[String(code || state.country).toUpperCase()] || getCountry();
    if (co.useMiles) return Number(miles).toFixed(1) + ' mi';
    return (Number(miles) * 1.609344).toFixed(1) + ' km';
  }

  resolveInitialLocale();
  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', applyDomLocale);
  }

  global.BZR_GLOBAL = {
    REGIONS,
    COUNTRIES,
    LANGUAGES,
    WORLD_PRODUCTS,
    t,
    formatPrice,
    formatDistance,
    getQuickCities,
    getDeptStore,
    getCountry,
    getLang,
    setLocale,
    applyDomLocale,
    openModal,
    closeModal,
    renderModalContent,
    setModalRegion: function (r) {
      state.modalRegion = r || 'ALL';
      const q = document.getElementById('bzrGlobalSearch');
      renderModalContent(q ? q.value : '');
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
