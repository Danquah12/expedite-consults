/* Bazaar Global Editions — All 195+ Countries x 110+ World Languages + Live Currency + RTL */
(function () {
  if (window.__BZR_GLOBAL_I18N_INIT__) return;
  window.__BZR_GLOBAL_I18N_INIT__ = true;

  var COUNTRY_ROWS = [
  // Featured & Major Global Markets first, followed by complete A-Z world coverage (all 195+ nations & territories)
  ['US', 'United States', 'United States', 'Americas', 'en', 'USD', '$', ['en', 'es']],
  ['GH', 'Ghana', 'Ghana', 'Africa', 'en', 'GHS', 'GH₵', ['en', 'ak', 'ee', 'ha']],
  ['NG', 'Nigeria', 'Nigeria', 'Africa', 'en', 'NGN', '₦', ['en', 'yo', 'ig', 'ha']],
  ['GB', 'United Kingdom', 'United Kingdom', 'Europe', 'en', 'GBP', '£', ['en', 'cy']],
  ['CA', 'Canada', 'Canada', 'Americas', 'en', 'CAD', 'CA$', ['en', 'fr']],
  ['FR', 'France', 'France', 'Europe', 'fr', 'EUR', '€', ['fr']],
  ['DE', 'Germany', 'Deutschland', 'Europe', 'de', 'EUR', '€', ['de']],
  ['ES', 'Spain', 'España', 'Europe', 'es', 'EUR', '€', ['es', 'ca', 'eu', 'gl']],
  ['IT', 'Italy', 'Italia', 'Europe', 'it', 'EUR', '€', ['it']],
  ['BR', 'Brazil', 'Brasil', 'Americas', 'pt', 'BRL', 'R$', ['pt']],
  ['MX', 'Mexico', 'México', 'Americas', 'es', 'MXN', 'MX$', ['es']],
  ['JP', 'Japan', '日本', 'Asia', 'ja', 'JPY', '¥', ['ja']],
  ['KR', 'South Korea', '대한민국', 'Asia', 'ko', 'KRW', '₩', ['ko']],
  ['CN', 'China', '中国', 'Asia', 'zh-CN', 'CNY', '¥', ['zh-CN']],
  ['IN', 'India', 'भारत', 'Asia', 'hi', 'INR', '₹', ['hi', 'en', 'bn', 'ta', 'te', 'mr', 'gu', 'pa', 'kn', 'ml']],
  ['AU', 'Australia', 'Australia', 'Oceania', 'en', 'AUD', 'A$', ['en']],
  ['ZA', 'South Africa', 'South Africa', 'Africa', 'en', 'ZAR', 'R', ['en', 'zu', 'xh', 'af']],
  ['KE', 'Kenya', 'Kenya', 'Africa', 'sw', 'KES', 'KSh', ['sw', 'en']],
  ['AE', 'United Arab Emirates', 'الإمارات', 'Middle East', 'ar', 'AED', 'د.إ', ['ar', 'en']],
  ['SA', 'Saudi Arabia', 'السعودية', 'Middle East', 'ar', 'SAR', 'ر.س', ['ar']],
  // Complete Worldwide Directory (Alphabetical)
  ['AF', 'Afghanistan', 'افغانستان', 'Asia', 'ps', 'AFN', '؋', ['ps', 'fa']],
  ['AL', 'Albania', 'Shqipëria', 'Europe', 'sq', 'ALL', 'L', ['sq']],
  ['DZ', 'Algeria', 'الجزائر', 'Africa', 'ar', 'DZD', 'د.ج', ['ar', 'fr']],
  ['AD', 'Andorra', 'Andorra', 'Europe', 'ca', 'EUR', '€', ['ca', 'es', 'fr']],
  ['AO', 'Angola', 'Angola', 'Africa', 'pt', 'AOA', 'Kz', ['pt']],
  ['AG', 'Antigua and Barbuda', 'Antigua and Barbuda', 'Caribbean', 'en', 'XCD', 'EC$', ['en']],
  ['AR', 'Argentina', 'Argentina', 'Americas', 'es', 'ARS', 'AR$', ['es']],
  ['AM', 'Armenia', 'Հայաստան', 'Asia', 'hy', 'AMD', '֏', ['hy']],
  ['AT', 'Austria', 'Österreich', 'Europe', 'de', 'EUR', '€', ['de']],
  ['AZ', 'Azerbaijan', 'Azərbaycan', 'Asia', 'az', 'AZN', '₼', ['az']],
  ['BS', 'Bahamas', 'Bahamas', 'Caribbean', 'en', 'BSD', 'B$', ['en']],
  ['BH', 'Bahrain', 'البحرين', 'Middle East', 'ar', 'BHD', '.د.ب', ['ar', 'en']],
  ['BD', 'Bangladesh', 'বাংলাদেশ', 'Asia', 'bn', 'BDT', '৳', ['bn']],
  ['BB', 'Barbados', 'Barbados', 'Caribbean', 'en', 'BBD', 'Bds$', ['en']],
  ['BY', 'Belarus', 'Беларусь', 'Europe', 'be', 'BYN', 'Br', ['be', 'ru']],
  ['BE', 'Belgium', 'België / Belgique', 'Europe', 'nl', 'EUR', '€', ['nl', 'fr', 'de']],
  ['BZ', 'Belize', 'Belize', 'Americas', 'en', 'BZD', 'BZ$', ['en', 'es']],
  ['BJ', 'Benin', 'Bénin', 'Africa', 'fr', 'XOF', 'CFA', ['fr', 'yo']],
  ['BT', 'Bhutan', 'འབྲུག་ཡུལ', 'Asia', 'en', 'BTN', 'Nu.', ['en']],
  ['BO', 'Bolivia', 'Bolivia', 'Americas', 'es', 'BOB', 'Bs.', ['es', 'qu']],
  ['BA', 'Bosnia and Herzegovina', 'Bosna i Hercegovina', 'Europe', 'bs', 'BAM', 'KM', ['bs', 'hr', 'sr']],
  ['BW', 'Botswana', 'Botswana', 'Africa', 'en', 'BWP', 'P', ['en']],
  ['BN', 'Brunei', 'Brunei Darussalam', 'Asia', 'ms', 'BND', 'B$', ['ms', 'en']],
  ['BG', 'Bulgaria', 'България', 'Europe', 'bg', 'BGN', 'лв', ['bg']],
  ['BF', 'Burkina Faso', 'Burkina Faso', 'Africa', 'fr', 'XOF', 'CFA', ['fr']],
  ['BI', 'Burundi', 'Burundi', 'Africa', 'fr', 'BIF', 'FBu', ['fr', 'sw']],
  ['CV', 'Cabo Verde', 'Cabo Verde', 'Africa', 'pt', 'CVE', 'Esc', ['pt']],
  ['KH', 'Cambodia', 'កម្ពុជា', 'Asia', 'km', 'KHR', '៛', ['km']],
  ['CM', 'Cameroon', 'Cameroun', 'Africa', 'fr', 'XAF', 'FCFA', ['fr', 'en']],
  ['CF', 'Central African Republic', 'République centrafricaine', 'Africa', 'fr', 'XAF', 'FCFA', ['fr']],
  ['TD', 'Chad', 'Tchad / تشاد', 'Africa', 'fr', 'XAF', 'FCFA', ['fr', 'ar']],
  ['CL', 'Chile', 'Chile', 'Americas', 'es', 'CLP', 'CL$', ['es']],
  ['CO', 'Colombia', 'Colombia', 'Americas', 'es', 'COP', 'CO$', ['es']],
  ['KM', 'Comoros', 'جزر القمر', 'Africa', 'ar', 'KMF', 'CF', ['ar', 'fr']],
  ['CG', 'Congo', 'République du Congo', 'Africa', 'fr', 'XAF', 'FCFA', ['fr', 'ln']],
  ['CD', 'DR Congo', 'RD Congo', 'Africa', 'fr', 'CDF', 'FC', ['fr', 'ln', 'sw']],
  ['CR', 'Costa Rica', 'Costa Rica', 'Americas', 'es', 'CRC', '₡', ['es']],
  ['CI', "Côte d'Ivoire", "Côte d'Ivoire", 'Africa', 'fr', 'XOF', 'CFA', ['fr']],
  ['HR', 'Croatia', 'Hrvatska', 'Europe', 'hr', 'EUR', '€', ['hr']],
  ['CU', 'Cuba', 'Cuba', 'Caribbean', 'es', 'CUP', '₱', ['es']],
  ['CY', 'Cyprus', 'Κύπρος', 'Europe', 'el', 'EUR', '€', ['el', 'tr']],
  ['CZ', 'Czechia', 'Česko', 'Europe', 'cs', 'CZK', 'Kč', ['cs']],
  ['DK', 'Denmark', 'Danmark', 'Europe', 'da', 'DKK', 'kr', ['da']],
  ['DJ', 'Djibouti', 'Djibouti / جيبوتي', 'Africa', 'fr', 'DJF', 'Fdj', ['fr', 'ar', 'so']],
  ['DM', 'Dominica', 'Dominica', 'Caribbean', 'en', 'XCD', 'EC$', ['en']],
  ['DO', 'Dominican Republic', 'República Dominicana', 'Caribbean', 'es', 'DOP', 'RD$', ['es']],
  ['EC', 'Ecuador', 'Ecuador', 'Americas', 'es', 'USD', '$', ['es']],
  ['EG', 'Egypt', 'مصر', 'Middle East', 'ar', 'EGP', 'E£', ['ar']],
  ['SV', 'El Salvador', 'El Salvador', 'Americas', 'es', 'USD', '$', ['es']],
  ['GQ', 'Equatorial Guinea', 'Guinea Ecuatorial', 'Africa', 'es', 'XAF', 'FCFA', ['es', 'fr', 'pt']],
  ['ER', 'Eritrea', 'ኤርትራ', 'Africa', 'ti', 'ERN', 'Nfk', ['ti', 'ar']],
  ['EE', 'Estonia', 'Eesti', 'Europe', 'et', 'EUR', '€', ['et']],
  ['SZ', 'Eswatini', 'Eswatini', 'Africa', 'en', 'SZL', 'E', ['en']],
  ['ET', 'Ethiopia', 'ኢትዮጵያ', 'Africa', 'am', 'ETB', 'Br', ['am', 'om', 'ti', 'so']],
  ['FJ', 'Fiji', 'Fiji', 'Oceania', 'en', 'FJD', 'FJ$', ['en', 'hi']],
  ['FI', 'Finland', 'Suomi', 'Europe', 'fi', 'EUR', '€', ['fi', 'sv']],
  ['GA', 'Gabon', 'Gabon', 'Africa', 'fr', 'XAF', 'FCFA', ['fr']],
  ['GM', 'Gambia', 'The Gambia', 'Africa', 'en', 'GMD', 'D', ['en']],
  ['GE', 'Georgia', 'საქართველო', 'Asia', 'ka', 'GEL', '₾', ['ka']],
  ['GR', 'Greece', 'Ελλάδα', 'Europe', 'el', 'EUR', '€', ['el']],
  ['GD', 'Grenada', 'Grenada', 'Caribbean', 'en', 'XCD', 'EC$', ['en']],
  ['GT', 'Guatemala', 'Guatemala', 'Americas', 'es', 'GTQ', 'Q', ['es']],
  ['GN', 'Guinea', 'Guinée', 'Africa', 'fr', 'GNF', 'FG', ['fr']],
  ['GW', 'Guinea-Bissau', 'Guiné-Bissau', 'Africa', 'pt', 'XOF', 'CFA', ['pt']],
  ['GY', 'Guyana', 'Guyana', 'Americas', 'en', 'GYD', 'G$', ['en']],
  ['HT', 'Haiti', 'Ayiti / Haïti', 'Caribbean', 'ht', 'HTG', 'G', ['ht', 'fr']],
  ['HN', 'Honduras', 'Honduras', 'Americas', 'es', 'HNL', 'L', ['es']],
  ['HK', 'Hong Kong', '香港', 'Asia', 'zh-TW', 'HKD', 'HK$', ['zh-TW', 'en']],
  ['HU', 'Hungary', 'Magyarország', 'Europe', 'hu', 'HUF', 'Ft', ['hu']],
  ['IS', 'Iceland', 'Ísland', 'Europe', 'is', 'ISK', 'kr', ['is']],
  ['ID', 'Indonesia', 'Indonesia', 'Asia', 'id', 'IDR', 'Rp', ['id', 'jw', 'su']],
  ['IR', 'Iran', 'ایران', 'Middle East', 'fa', 'IRR', '﷼', ['fa']],
  ['IQ', 'Iraq', 'العراق', 'Middle East', 'ar', 'IQD', 'ع.د', ['ar', 'ku']],
  ['IE', 'Ireland', 'Éire / Ireland', 'Europe', 'en', 'EUR', '€', ['en', 'ga']],
  ['IL', 'Israel', 'ישראל', 'Middle East', 'he', 'ILS', '₪', ['he', 'ar']],
  ['JM', 'Jamaica', 'Jamaica', 'Caribbean', 'en', 'JMD', 'J$', ['en']],
  ['JO', 'Jordan', 'الأردن', 'Middle East', 'ar', 'JOD', 'JD', ['ar']],
  ['KZ', 'Kazakhstan', 'Қазақстан', 'Asia', 'kk', 'KZT', '₸', ['kk', 'ru']],
  ['KI', 'Kiribati', 'Kiribati', 'Oceania', 'en', 'AUD', 'A$', ['en']],
  ['KP', 'North Korea', '조선', 'Asia', 'ko', 'KPW', '₩', ['ko']],
  ['KW', 'Kuwait', 'الكويت', 'Middle East', 'ar', 'KWD', 'KD', ['ar']],
  ['KG', 'Kyrgyzstan', 'Кыргызстан', 'Asia', 'ky', 'KGS', 'с', ['ky', 'ru']],
  ['LA', 'Laos', 'ລາວ', 'Asia', 'lo', 'LAK', '₭', ['lo']],
  ['LV', 'Latvia', 'Latvija', 'Europe', 'lv', 'EUR', '€', ['lv']],
  ['LB', 'Lebanon', 'لبنان', 'Middle East', 'ar', 'LBP', 'L£', ['ar', 'fr']],
  ['LS', 'Lesotho', 'Lesotho', 'Africa', 'st', 'LSL', 'L', ['st', 'en']],
  ['LR', 'Liberia', 'Liberia', 'Africa', 'en', 'LRD', 'L$', ['en']],
  ['LY', 'Libya', 'ليبيا', 'Africa', 'ar', 'LYD', 'LD', ['ar']],
  ['LI', 'Liechtenstein', 'Liechtenstein', 'Europe', 'de', 'CHF', 'CHF', ['de']],
  ['LT', 'Lithuania', 'Lietuva', 'Europe', 'lt', 'EUR', '€', ['lt']],
  ['LU', 'Luxembourg', 'Lëtzebuerg', 'Europe', 'lb', 'EUR', '€', ['lb', 'fr', 'de']],
  ['MO', 'Macao', '澳門', 'Asia', 'zh-TW', 'MOP', 'MOP$', ['zh-TW', 'pt']],
  ['MG', 'Madagascar', 'Madagasikara', 'Africa', 'mg', 'MGA', 'Ar', ['mg', 'fr']],
  ['MW', 'Malawi', 'Malawi', 'Africa', 'ny', 'MWK', 'MK', ['ny', 'en']],
  ['MY', 'Malaysia', 'Malaysia', 'Asia', 'ms', 'MYR', 'RM', ['ms', 'en', 'zh-CN', 'ta']],
  ['MV', 'Maldives', 'ދިވެހިރާއްޖެ', 'Asia', 'dv', 'MVR', 'Rf', ['dv', 'en']],
  ['ML', 'Mali', 'Mali', 'Africa', 'fr', 'XOF', 'CFA', ['fr', 'bm']],
  ['MT', 'Malta', 'Malta', 'Europe', 'mt', 'EUR', '€', ['mt', 'en']],
  ['MH', 'Marshall Islands', 'Marshall Islands', 'Oceania', 'en', 'USD', '$', ['en']],
  ['MR', 'Mauritania', 'موريتانيا', 'Africa', 'ar', 'MRU', 'UM', ['ar', 'fr']],
  ['MU', 'Mauritius', 'Maurice', 'Africa', 'en', 'MUR', '₨', ['en', 'fr']],
  ['FM', 'Micronesia', 'Micronesia', 'Oceania', 'en', 'USD', '$', ['en']],
  ['MD', 'Moldova', 'Moldova', 'Europe', 'ro', 'MDL', 'L', ['ro']],
  ['MC', 'Monaco', 'Monaco', 'Europe', 'fr', 'EUR', '€', ['fr']],
  ['MN', 'Mongolia', 'Монгол Улс', 'Asia', 'mn', 'MNT', '₮', ['mn']],
  ['ME', 'Montenegro', 'Crna Gora', 'Europe', 'sr', 'EUR', '€', ['sr']],
  ['MA', 'Morocco', 'المغرب', 'Africa', 'ar', 'MAD', 'DH', ['ar', 'fr']],
  ['MZ', 'Mozambique', 'Moçambique', 'Africa', 'pt', 'MZN', 'MT', ['pt']],
  ['MM', 'Myanmar', 'မြန်မာ', 'Asia', 'my', 'MMK', 'K', ['my']],
  ['NA', 'Namibia', 'Namibia', 'Africa', 'en', 'NAD', 'N$', ['en', 'af']],
  ['NR', 'Nauru', 'Nauru', 'Oceania', 'en', 'AUD', 'A$', ['en']],
  ['NP', 'Nepal', 'नेपाल', 'Asia', 'ne', 'NPR', '₨', ['ne']],
  ['NL', 'Netherlands', 'Nederland', 'Europe', 'nl', 'EUR', '€', ['nl']],
  ['NZ', 'New Zealand', 'Aotearoa / New Zealand', 'Oceania', 'en', 'NZD', 'NZ$', ['en', 'mi']],
  ['NI', 'Nicaragua', 'Nicaragua', 'Americas', 'es', 'NIO', 'C$', ['es']],
  ['NE', 'Niger', 'Niger', 'Africa', 'fr', 'XOF', 'CFA', ['fr', 'ha']],
  ['MK', 'North Macedonia', 'Северна Македонија', 'Europe', 'mk', 'MKD', 'ден', ['mk', 'sq']],
  ['NO', 'Norway', 'Norge', 'Europe', 'no', 'NOK', 'kr', ['no']],
  ['OM', 'Oman', 'عُمان', 'Middle East', 'ar', 'OMR', 'ر.ع.', ['ar']],
  ['PK', 'Pakistan', 'پاکستان', 'Asia', 'ur', 'PKR', '₨', ['ur', 'pa', 'sd', 'en']],
  ['PW', 'Palau', 'Palau', 'Oceania', 'en', 'USD', '$', ['en']],
  ['PS', 'Palestine', 'فلسطين', 'Middle East', 'ar', 'ILS', '₪', ['ar']],
  ['PA', 'Panama', 'Panamá', 'Americas', 'es', 'PAB', 'B/.', ['es']],
  ['PG', 'Papua New Guinea', 'Papua New Guinea', 'Oceania', 'en', 'PGK', 'K', ['en']],
  ['PY', 'Paraguay', 'Paraguay', 'Americas', 'es', 'PYG', '₲', ['es', 'gn']],
  ['PE', 'Peru', 'Perú', 'Americas', 'es', 'PEN', 'S/', ['es', 'qu']],
  ['PH', 'Philippines', 'Pilipinas', 'Asia', 'tl', 'PHP', '₱', ['tl', 'en', 'ceb']],
  ['PL', 'Poland', 'Polska', 'Europe', 'pl', 'PLN', 'zł', ['pl']],
  ['PT', 'Portugal', 'Portugal', 'Europe', 'pt', 'EUR', '€', ['pt']],
  ['PR', 'Puerto Rico', 'Puerto Rico', 'Caribbean', 'es', 'USD', '$', ['es', 'en']],
  ['QA', 'Qatar', 'قطر', 'Middle East', 'ar', 'QAR', 'ر.ق', ['ar', 'en']],
  ['RO', 'Romania', 'România', 'Europe', 'ro', 'RON', 'lei', ['ro']],
  ['RU', 'Russia', 'Россия', 'Europe', 'ru', 'RUB', '₽', ['ru']],
  ['RW', 'Rwanda', 'Rwanda', 'Africa', 'rw', 'RWF', 'RF', ['rw', 'en', 'fr', 'sw']],
  ['KN', 'Saint Kitts and Nevis', 'Saint Kitts and Nevis', 'Caribbean', 'en', 'XCD', 'EC$', ['en']],
  ['LC', 'Saint Lucia', 'Saint Lucia', 'Caribbean', 'en', 'XCD', 'EC$', ['en']],
  ['VC', 'Saint Vincent & Grenadines', 'Saint Vincent', 'Caribbean', 'en', 'XCD', 'EC$', ['en']],
  ['WS', 'Samoa', 'Sāmoa', 'Oceania', 'sm', 'WST', 'WS$', ['sm', 'en']],
  ['SM', 'San Marino', 'San Marino', 'Europe', 'it', 'EUR', '€', ['it']],
  ['ST', 'São Tomé and Príncipe', 'São Tomé e Príncipe', 'Africa', 'pt', 'STN', 'Db', ['pt']],
  ['SN', 'Senegal', 'Sénégal', 'Africa', 'fr', 'XOF', 'CFA', ['fr']],
  ['RS', 'Serbia', 'Србија', 'Europe', 'sr', 'RSD', 'дин', ['sr']],
  ['SC', 'Seychelles', 'Seychelles', 'Africa', 'en', 'SCR', '₨', ['en', 'fr']],
  ['SL', 'Sierra Leone', 'Sierra Leone', 'Africa', 'en', 'SLE', 'Le', ['en', 'kri']],
  ['SG', 'Singapore', 'Singapore / 新加坡', 'Asia', 'en', 'SGD', 'S$', ['en', 'zh-CN', 'ms', 'ta']],
  ['SK', 'Slovakia', 'Slovensko', 'Europe', 'sk', 'EUR', '€', ['sk']],
  ['SI', 'Slovenia', 'Slovenija', 'Europe', 'sl', 'EUR', '€', ['sl']],
  ['SB', 'Solomon Islands', 'Solomon Islands', 'Oceania', 'en', 'SBD', 'SI$', ['en']],
  ['SO', 'Somalia', 'Soomaaliya', 'Africa', 'so', 'SOS', 'Sh', ['so', 'ar']],
  ['SS', 'South Sudan', 'South Sudan', 'Africa', 'en', 'SSP', '£', ['en', 'ar']],
  ['LK', 'Sri Lanka', 'ශ්‍රී ලංකාව', 'Asia', 'si', 'LKR', 'Rs', ['si', 'ta', 'en']],
  ['SD', 'Sudan', 'السودان', 'Africa', 'ar', 'SDG', 'ج.س', ['ar']],
  ['SR', 'Suriname', 'Suriname', 'Americas', 'nl', 'SRD', 'SR$', ['nl']],
  ['SE', 'Sweden', 'Sverige', 'Europe', 'sv', 'SEK', 'kr', ['sv']],
  ['CH', 'Switzerland', 'Schweiz / Suisse', 'Europe', 'de', 'CHF', 'CHF', ['de', 'fr', 'it']],
  ['SY', 'Syria', 'سوريا', 'Middle East', 'ar', 'SYP', '£S', ['ar']],
  ['TW', 'Taiwan', '台灣', 'Asia', 'zh-TW', 'TWD', 'NT$', ['zh-TW']],
  ['TJ', 'Tajikistan', 'Тоҷикистон', 'Asia', 'tg', 'TJS', 'SM', ['tg', 'ru']],
  ['TZ', 'Tanzania', 'Tanzania', 'Africa', 'sw', 'TZS', 'TSh', ['sw', 'en']],
  ['TH', 'Thailand', 'ประเทศไทย', 'Asia', 'th', 'THB', '฿', ['th']],
  ['TL', 'Timor-Leste', 'Timor-Leste', 'Asia', 'pt', 'USD', '$', ['pt']],
  ['TG', 'Togo', 'Togo', 'Africa', 'fr', 'XOF', 'CFA', ['fr', 'ee']],
  ['TO', 'Tonga', 'Tonga', 'Oceania', 'en', 'TOP', 'T$', ['en']],
  ['TT', 'Trinidad and Tobago', 'Trinidad and Tobago', 'Caribbean', 'en', 'TTD', 'TT$', ['en']],
  ['TN', 'Tunisia', 'تونس', 'Africa', 'ar', 'TND', 'د.ت', ['ar', 'fr']],
  ['TR', 'Turkey', 'Türkiye', 'Middle East', 'tr', 'TRY', '₺', ['tr']],
  ['TM', 'Turkmenistan', 'Türkmenistan', 'Asia', 'tk', 'TMT', 'm', ['tk']],
  ['TV', 'Tuvalu', 'Tuvalu', 'Oceania', 'en', 'AUD', 'A$', ['en']],
  ['UG', 'Uganda', 'Uganda', 'Africa', 'en', 'UGX', 'USh', ['en', 'sw', 'lg']],
  ['UA', 'Ukraine', 'Україна', 'Europe', 'uk', 'UAH', '₴', ['uk']],
  ['UY', 'Uruguay', 'Uruguay', 'Americas', 'es', 'UYU', '$U', ['es']],
  ['UZ', 'Uzbekistan', "O'zbekiston", 'Asia', 'uz', 'UZS', 'soʻm', ['uz']],
  ['VU', 'Vanuatu', 'Vanuatu', 'Oceania', 'en', 'VUV', 'VT', ['en', 'fr']],
  ['VA', 'Vatican City', 'Città del Vaticano', 'Europe', 'it', 'EUR', '€', ['it', 'la']],
  ['VE', 'Venezuela', 'Venezuela', 'Americas', 'es', 'VES', 'Bs.S', ['es']],
  ['VN', 'Vietnam', 'Việt Nam', 'Asia', 'vi', 'VND', '₫', ['vi']],
  ['YE', 'Yemen', 'اليمن', 'Middle East', 'ar', 'YER', '﷼', ['ar']],
  ['ZM', 'Zambia', 'Zambia', 'Africa', 'en', 'ZMW', 'ZK', ['en']],
  ['ZW', 'Zimbabwe', 'Zimbabwe', 'Africa', 'en', 'USD', '$', ['en', 'sn']],
  ['XK', 'Kosovo', 'Kosova', 'Europe', 'sq', 'EUR', '€', ['sq', 'sr']],
];
  var WORLD_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'es', name: 'Spanish', nativeName: 'Español' },
  { code: 'fr', name: 'French', nativeName: 'Français' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', rtl: true },
  { code: 'zh-CN', name: 'Chinese (Simplified)', nativeName: '简体中文' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', nativeName: '繁體中文' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'de', name: 'German', nativeName: 'Deutsch' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語' },
  { code: 'ko', name: 'Korean', nativeName: '한국어' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands' },
  { code: 'ak', name: 'Twi / Akan', nativeName: 'Twi (Akan)' },
  { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili' },
  { code: 'yo', name: 'Yoruba', nativeName: 'Yorùbá' },
  { code: 'ig', name: 'Igbo', nativeName: 'Asụsụ Igbo' },
  { code: 'ha', name: 'Hausa', nativeName: 'Hausa' },
  { code: 'am', name: 'Amharic', nativeName: 'አማርኛ' },
  { code: 'so', name: 'Somali', nativeName: 'Soomaali' },
  { code: 'zu', name: 'Zulu', nativeName: 'isiZulu' },
  { code: 'xh', name: 'Xhosa', nativeName: 'isiXhosa' },
  { code: 'af', name: 'Afrikaans', nativeName: 'Afrikaans' },
  { code: 'ee', name: 'Ewe', nativeName: 'Eʋegbe' },
  { code: 'rw', name: 'Kinyarwanda', nativeName: 'Ikinyarwanda' },
  { code: 'sn', name: 'Shona', nativeName: 'chiShona' },
  { code: 'lg', name: 'Luganda', nativeName: 'Luganda' },
  { code: 'ln', name: 'Lingala', nativeName: 'Lingála' },
  { code: 'mg', name: 'Malagasy', nativeName: 'Malagasy' },
  { code: 'ny', name: 'Chichewa', nativeName: 'Chichewa' },
  { code: 'st', name: 'Sesotho', nativeName: 'Sesotho' },
  { code: 'om', name: 'Oromo', nativeName: 'Afaan Oromoo' },
  { code: 'ti', name: 'Tigrinya', nativeName: 'ትግርኛ' },
  { code: 'bm', name: 'Bambara', nativeName: 'Bamanankan' },
  { code: 'kri', name: 'Krio', nativeName: 'Krio' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', rtl: true },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം' },
  { code: 'si', name: 'Sinhala', nativeName: 'සිංහල' },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia' },
  { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย' },
  { code: 'tl', name: 'Filipino / Tagalog', nativeName: 'Filipino' },
  { code: 'ceb', name: 'Cebuano', nativeName: 'Cebuano' },
  { code: 'jw', name: 'Javanese', nativeName: 'Basa Jawa' },
  { code: 'su', name: 'Sundanese', nativeName: 'Basa Sunda' },
  { code: 'km', name: 'Khmer', nativeName: 'ខ្មែរ' },
  { code: 'my', name: 'Burmese', nativeName: 'မြန်မာဘာသာ' },
  { code: 'lo', name: 'Lao', nativeName: 'ລາວ' },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית', rtl: true },
  { code: 'fa', name: 'Persian / Farsi', nativeName: 'فارسی', rtl: true },
  { code: 'ps', name: 'Pashto', nativeName: 'پښتو', rtl: true },
  { code: 'sd', name: 'Sindhi', nativeName: 'سنڌي', rtl: true },
  { code: 'ku', name: 'Kurdish', nativeName: 'Kurdî', rtl: true },
  { code: 'dv', name: 'Dhivehi', nativeName: 'ދިވެހި', rtl: true },
  { code: 'pl', name: 'Polish', nativeName: 'Polski' },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська' },
  { code: 'ro', name: 'Romanian', nativeName: 'Română' },
  { code: 'el', name: 'Greek', nativeName: 'Ελληνικά' },
  { code: 'cs', name: 'Czech', nativeName: 'Čeština' },
  { code: 'hu', name: 'Hungarian', nativeName: 'Magyar' },
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska' },
  { code: 'no', name: 'Norwegian', nativeName: 'Norsk' },
  { code: 'da', name: 'Danish', nativeName: 'Dansk' },
  { code: 'fi', name: 'Finnish', nativeName: 'Suomi' },
  { code: 'bg', name: 'Bulgarian', nativeName: 'Български' },
  { code: 'hr', name: 'Croatian', nativeName: 'Hrvatski' },
  { code: 'sr', name: 'Serbian', nativeName: 'Српски' },
  { code: 'bs', name: 'Bosnian', nativeName: 'Bosanski' },
  { code: 'sk', name: 'Slovak', nativeName: 'Slovenčina' },
  { code: 'sl', name: 'Slovenian', nativeName: 'Slovenščina' },
  { code: 'lt', name: 'Lithuanian', nativeName: 'Lietuvių' },
  { code: 'lv', name: 'Latvian', nativeName: 'Latviešu' },
  { code: 'et', name: 'Estonian', nativeName: 'Eesti' },
  { code: 'sq', name: 'Albanian', nativeName: 'Shqip' },
  { code: 'mk', name: 'Macedonian', nativeName: 'Македонски' },
  { code: 'be', name: 'Belarusian', nativeName: 'Беларуская' },
  { code: 'is', name: 'Icelandic', nativeName: 'Íslenska' },
  { code: 'ga', name: 'Irish', nativeName: 'Gaeilge' },
  { code: 'cy', name: 'Welsh', nativeName: 'Cymraeg' },
  { code: 'mt', name: 'Maltese', nativeName: 'Malti' },
  { code: 'lb', name: 'Luxembourgish', nativeName: 'Lëtzebuergesch' },
  { code: 'ca', name: 'Catalan', nativeName: 'Català' },
  { code: 'eu', name: 'Basque', nativeName: 'Euskara' },
  { code: 'gl', name: 'Galician', nativeName: 'Galego' },
  { code: 'ka', name: 'Georgian', nativeName: 'ქართული' },
  { code: 'hy', name: 'Armenian', nativeName: 'Հայերեն' },
  { code: 'az', name: 'Azerbaijani', nativeName: 'Azərbaycan' },
  { code: 'kk', name: 'Kazakh', nativeName: 'Қазақша' },
  { code: 'uz', name: 'Uzbek', nativeName: "O'zbek" },
  { code: 'ky', name: 'Kyrgyz', nativeName: 'Кыргызча' },
  { code: 'tg', name: 'Tajik', nativeName: 'Тоҷикӣ' },
  { code: 'tk', name: 'Turkmen', nativeName: 'Türkmen' },
  { code: 'mn', name: 'Mongolian', nativeName: 'Монгол' },
  { code: 'ht', name: 'Haitian Creole', nativeName: 'Kreyòl Ayisyen' },
  { code: 'qu', name: 'Quechua', nativeName: 'Runasimi' },
  { code: 'gn', name: 'Guarani', nativeName: 'Avañeʼẽ' },
  { code: 'mi', name: 'Maori', nativeName: 'Te Reo Māori' },
  { code: 'sm', name: 'Samoan', nativeName: 'Gagana Sāmoa' },
  { code: 'la', name: 'Latin', nativeName: 'Latina' },
];
  var FALLBACK_RATES = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  GHS: 11.9,
  NGN: 1370,
  CAD: 1.38,
  AUD: 1.54,
  NZD: 1.68,
  JPY: 160,
  CNY: 7.25,
  HKD: 7.8,
  TWD: 32.5,
  KRW: 1390,
  INR: 84.5,
  PKR: 278,
  BDT: 119.5,
  LKR: 295,
  NPR: 135,
  BRL: 5.75,
  MXN: 20.1,
  ARS: 1010,
  COP: 4350,
  CLP: 970,
  PEN: 3.76,
  UYU: 42,
  ZAR: 18.1,
  KES: 129,
  TZS: 2650,
  UGX: 3680,
  RWF: 1370,
  ETB: 124,
  EGP: 49.5,
  MAD: 9.95,
  DZD: 134,
  TND: 3.12,
  XOF: 605,
  XAF: 605,
  AED: 3.67,
  SAR: 3.75,
  QAR: 3.64,
  KWD: 0.31,
  BHD: 0.38,
  OMR: 0.38,
  JOD: 0.71,
  ILS: 3.7,
  TRY: 34.5,
  CHF: 0.88,
  SEK: 10.7,
  NOK: 11.0,
  DKK: 6.88,
  PLN: 4.02,
  CZK: 23.4,
  HUF: 382,
  RON: 4.6,
  BGN: 1.8,
  UAH: 41.5,
  RUB: 98,
  SGD: 1.34,
  MYR: 4.45,
  IDR: 15850,
  THB: 34.6,
  VND: 25400,
  PHP: 58.6,
  JMD: 158,
  TTD: 6.78,
  DOP: 60.3,
  HTG: 131,
  XCD: 2.7,
  BBD: 2.0,
  BSD: 1.0,
  ZMW: 27.5,
  BWP: 13.5,
  NAD: 18.1,
  MUR: 46.2,
  MZN: 63.8,
  AOA: 912,
  CDF: 2850,
  GNF: 8600,
  SLE: 22.5,
  LRD: 192,
  GMD: 71,
  MGA: 4650,
  MWK: 1735,
  GEL: 2.74,
  AMD: 388,
  AZN: 1.7,
  KZT: 495,
  UZS: 12800,
  MNT: 3400,
  KHR: 4060,
  MMK: 2100,
  LAK: 21900,
  FJD: 2.26,
  PGK: 3.95,
  ISK: 138,
  ALL: 92,
  RSD: 108,
  BAM: 1.8,
  MKD: 56.7,
  MDL: 18.1,
  BYN: 3.28,
  CRC: 512,
  GTQ: 7.72,
  HNL: 25.2,
  NIO: 36.8,
  PYG: 7800,
  BOB: 6.91,
  GYD: 209,
  SRD: 35,
  PAB: 1,
  VES: 46,
  CUP: 24,
  BZD: 2,
};

  var RTL_CODES = new Set(['ar','he','iw','ur','fa','ps','sd','ku','ug','dv','yi']);
  var ZERO_DEC = new Set(['JPY','KRW','VND','IDR','CLP','PYG','UGX','RWF','TZS','XOF','XAF','GNF','KMF','BIF','DJF','VUV','MGA','IRR','IQD','LBP','LAK','KHR','MMK','MNT','UZS','COP','NGN','HUF','ISK','PKR']);
  var REGIONS = ['All','Africa','Americas','Asia','Europe','Middle East','Caribbean','Oceania'];

  var COUNTRIES = COUNTRY_ROWS.map(function (r) {
    return {
      code: r[0],
      name: r[1],
      nativeName: r[2],
      region: r[3],
      defaultLang: r[4],
      currency: r[5],
      currencySymbol: r[6],
      languages: r[7] || [r[4]],
    };
  });
  var COUNTRY_MAP = {};
  COUNTRIES.forEach(function (c) { COUNTRY_MAP[c.code] = c; });
  var LANG_MAP = {};
  WORLD_LANGUAGES.forEach(function (l) { LANG_MAP[l.code] = l; });

  function flagEmoji(code) {
    var cc = String(code || 'US').toUpperCase();
    if (!/^[A-Z]{2}$/.test(cc)) return '🌍';
    return String.fromCodePoint(0x1f1e6 + cc.charCodeAt(0) - 65, 0x1f1e6 + cc.charCodeAt(1) - 65);
  }
  function resolveCountry(code) {
    return COUNTRY_MAP[String(code || 'US').toUpperCase()] || COUNTRY_MAP.US;
  }
  function resolveLang(code) {
    var raw = String(code || 'en').trim();
    if (LANG_MAP[raw]) return LANG_MAP[raw];
    var low = raw.toLowerCase();
    if (low === 'zh' || low === 'zh-hans' || low === 'zh-cn') return LANG_MAP['zh-CN'];
    if (low === 'zh-hant' || low === 'zh-tw' || low === 'zh-hk') return LANG_MAP['zh-TW'];
    return LANG_MAP[low.split('-')[0]] || LANG_MAP.en;
  }
  function formatPrice(usd, country, rates) {
    if (!isFinite(usd)) return '$0.00';
    if (country.currency === 'USD') return '$' + usd.toFixed(2);
    var rate = (rates && rates[country.currency]) || FALLBACK_RATES[country.currency] || 1;
    var v = usd * rate;
    var zero = ZERO_DEC.has(country.currency) || v >= 1000;
    var fmt = zero
      ? Math.round(v).toLocaleString('en-US')
      : v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return country.currencySymbol + fmt;
  }
  function escHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  var state = {
    country: 'US',
    lang: 'en',
    convertFx: true,
    rates: Object.assign({}, FALLBACK_RATES),
    detectedCountry: 'US',
    tab: 'countries',
    region: 'All',
    query: '',
    open: false,
    translating: false,
  };

  var origText = new WeakMap();
  var lastText = new WeakMap();
  var origPh = new WeakMap();
  var knownTranslatedValues = new Set();
  var langCaches = {};
  var inFlight = new Set();
  var scanTimer = null;
  var USD_RE = /\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/g;

  var CLIENT_GLOSSARY = {
    pt: {
      Condition: 'Condição',
      condition: 'Condição',
      'Brand New': 'Novo em folha',
      'Open Box': 'Caixa aberta',
      'Certified Refurbished': 'Recondicionado Certificado',
      'Threads & Fits': 'Moda e Roupas',
      'The Icebox': 'Joias e Relógios',
      'The IceBox': 'Joias e Relógios',
      'The Garage': 'Automotivo e Garagem',
      'The Arena': 'Esportes e Lazer',
      'The Vault': 'Colecionáveis e Vault',
      'Home Base': 'Casa e Decoração',
      HomeBase: 'Casa e Decoração',
      'Glow Up': 'Beleza e Cuidados',
      'Sound & Motion': 'Áudio e Movimento',
      'Bazaar Finds': 'Achados Bazaar',
      'Bazaar Dept': 'Bazaar Departamentos',
      'Bazaar Live': 'Bazaar Ao Vivo',
      'Watch & Save': 'Assista e Economize',
      'Get it fast': 'Entrega rápida',
      'Shop All': 'Ver Tudo',
      'All Departments': 'Todos os Departamentos',
      'Best Match': 'Melhor correspondência',
      'On Sale': 'Em oferta',
      'For Sale': 'À venda',
      'Sold & Shipped By': 'Vendido e entregue por'
    },
    es: {
      Condition: 'Condición',
      'Brand New': 'Nuevo',
      'Open Box': 'Caja abierta',
      'Certified Refurbished': 'Reacondicionado Certificado',
      'Threads & Fits': 'Moda y Ropa',
      'The Icebox': 'Joyería y Relojes',
      'The IceBox': 'Joyería y Relojes',
      'The Garage': 'Garaje y Auto',
      'The Arena': 'Deportes y Arena',
      'Home Base': 'Hogar y Decoración',
      HomeBase: 'Hogar y Decoración',
      'Glow Up': 'Belleza y Cuidado',
      'Bazaar Finds': 'Hallazgos Bazaar',
      'Bazaar Dept': 'Bazaar Departamentos',
      'Watch & Save': 'Mira y Ahorra',
      'Get it fast': 'Recíbelo rápido',
      'Shop All': 'Ver Todo',
      'All Departments': 'Todos los Departamentos'
    },
    fr: {
      Condition: 'État',
      'Brand New': 'Neuf',
      'Threads & Fits': 'Mode et Vêtements',
      'The Icebox': 'Bijoux et Montres',
      'The IceBox': 'Bijoux et Montres',
      'Bazaar Finds': 'Trouvailles Bazaar',
      'Watch & Save': 'Regarder & Économiser',
      'Get it fast': 'Livraison rapide',
      'Shop All': 'Tout voir',
      'All Departments': 'Tous les Rayons'
    },
    de: {
      Condition: 'Zustand',
      'Threads & Fits': 'Mode & Bekleidung',
      'The Icebox': 'Schmuck & Uhren',
      'The IceBox': 'Schmuck & Uhren',
      'Bazaar Finds': 'Bazaar Fundstücke',
      'Watch & Save': 'Ansehen & Sparen',
      'Get it fast': 'Schnelle Lieferung'
    },
    it: {
      Condition: 'Condizione',
      'Threads & Fits': 'Moda e Abbigliamento',
      'The Icebox': 'Gioielli e Orologi',
      'The IceBox': 'Gioielli e Orologi',
      'Bazaar Finds': 'Scoperte Bazaar',
      'Watch & Save': 'Guarda e Risparmia',
      'Get it fast': 'Consegna rapida'
    }
  };

  function purgeOldCaches() {
    try {
      for (var i = localStorage.length - 1; i >= 0; i--) {
        var k = localStorage.key(i);
        if (k && k.indexOf('bzr_i18n_v1_') === 0) localStorage.removeItem(k);
      }
    } catch (e) {}
  }

  function loadCache(lang) {
    var obj = {};
    try { obj = JSON.parse(localStorage.getItem('bzr_i18n_v2_' + lang) || '{}') || {}; } catch (e) { obj = {}; }
    var base = String(lang || '').split('-')[0].toLowerCase();
    var gl = CLIENT_GLOSSARY[lang] || CLIENT_GLOSSARY[base];
    if (gl) {
      Object.keys(gl).forEach(function (k) { obj[k] = gl[k]; });
    }
    return obj;
  }
  function saveCache(lang, obj) {
    try {
      var ks = Object.keys(obj);
      if (ks.length > 2200) {
        var trim = {};
        ks.slice(-1800).forEach(function (k) { trim[k] = obj[k]; });
        localStorage.setItem('bzr_i18n_v2_' + lang, JSON.stringify(trim));
      } else {
        localStorage.setItem('bzr_i18n_v2_' + lang, JSON.stringify(obj));
      }
    } catch (e) {}
  }

  function hydrateInitial() {
    var segs = window.location.pathname.split('/').filter(Boolean);
    var sp = new URLSearchParams(window.location.search);
    var qC = sp.get('country');
    var qL = sp.get('lang');
    var pC = segs.length >= 1 && /^[a-zA-Z]{2}$/.test(segs[0]) && COUNTRY_MAP[segs[0].toUpperCase()] ? segs[0].toUpperCase() : null;
    var pL = pC && segs.length >= 2 && (LANG_MAP[segs[1]] || LANG_MAP[segs[1].toLowerCase()] || /^zh-(cn|tw)$/i.test(segs[1])) ? segs[1] : null;
    var sC = null, sL = null, sFx = null;
    try {
      sC = localStorage.getItem('bzr_global_country_v1');
      sL = localStorage.getItem('bzr_global_lang_v1');
      sFx = localStorage.getItem('bzr_global_fx_v1');
    } catch (e) {}
    if (sFx === '0') state.convertFx = false;
    if (pC) {
      state.country = pC;
      state.lang = resolveLang(pL || qL || resolveCountry(pC).defaultLang).code;
    } else if (qC && COUNTRY_MAP[qC.toUpperCase()]) {
      state.country = qC.toUpperCase();
      state.lang = resolveLang(qL || resolveCountry(state.country).defaultLang).code;
    } else if (sC && COUNTRY_MAP[sC.toUpperCase()]) {
      state.country = sC.toUpperCase();
      state.lang = resolveLang(sL || resolveCountry(state.country).defaultLang).code;
    } else if (qL) {
      state.lang = resolveLang(qL).code;
    }
  }

  function shouldSkip(el) {
    if (!el) return true;
    var t = el.tagName;
    if (t === 'SCRIPT' || t === 'STYLE' || t === 'NOSCRIPT' || t === 'CODE' || t === 'PRE' || t === 'TEXTAREA' || t === 'SVG') return true;
    return Boolean(el.closest && el.closest('[data-no-translate="true"]'));
  }
  function isTranslatable(s) {
    if (!s || s.length > 380) return false;
    if (!/[A-Za-z]{2,}/.test(s)) return false;
    if (/^@[A-Za-z0-9_.-]+$/.test(s) || /^https?:\/\//i.test(s)) return false;
    if (/^(Bazaar|VibeLoop|USD|EUR|GBP|GHS|NGN|JPY)$/i.test(s)) return false;
    return true;
  }
  function tokPrices(str, c) {
    var reps = [];
    if (!state.convertFx || c.currency === 'USD') return { tpl: str, reps: reps };
    var idx = 0;
    var tpl = str.replace(USD_RE, function (m, num) {
      var n = Number(String(num).replace(/,/g, ''));
      if (!isFinite(n) || n <= 0) return m;
      var tok = '8809' + String(idx++).padStart(2, '0');
      reps.push({ tok: tok, val: formatPrice(n, c, state.rates) });
      return tok;
    });
    return { tpl: tpl, reps: reps };
  }
  function untok(s, reps) {
    var out = s;
    for (var i = 0; i < reps.length; i++) out = out.split(reps[i].tok).join(reps[i].val);
    return out;
  }

  function syncMeta() {
    var c = resolveCountry(state.country);
    var l = resolveLang(state.lang);
    var rtl = Boolean(l.rtl || RTL_CODES.has(l.code));
    document.documentElement.lang = l.code;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    document.documentElement.setAttribute('data-bzr-country', c.code);
    document.documentElement.setAttribute('data-bzr-lang', l.code);
    document.title = c.code === 'US' && l.code === 'en'
      ? 'Bazaar — Global Marketplace & Eats'
      : flagEmoji(c.code) + ' Bazaar ' + c.name + ' (' + l.nativeName + ' · ' + c.currencySymbol + ')';

    try {
      var segs = window.location.pathname.split('/').filter(Boolean);
      var onRoot =
        segs.length === 0 ||
        (segs.length === 1 && Boolean(COUNTRY_MAP[segs[0].toUpperCase()])) ||
        (segs.length === 2 && Boolean(COUNTRY_MAP[segs[0].toUpperCase()]) && Boolean(LANG_MAP[segs[1]] || LANG_MAP[segs[1].toLowerCase()]));
      if (onRoot) {
        var target = (c.code === 'US' && l.code === 'en')
          ? '/'
          : (l.code === c.defaultLang ? '/' + c.code.toLowerCase() : '/' + c.code.toLowerCase() + '/' + l.code);
        var u = new URL(window.location.href);
        u.searchParams.delete('country');
        u.searchParams.delete('lang');
        var qs = u.searchParams.toString();
        var nextUrl = target + (qs ? '?' + qs : '') + (u.hash || '');
        if (window.location.pathname + window.location.search + window.location.hash !== nextUrl) {
          window.history.replaceState(null, '', nextUrl);
        }
      }
      document.querySelectorAll('a[href*="noctis.social"]').forEach(function (a) {
        try {
          var u2 = new URL(a.href);
          u2.searchParams.set('country', c.code);
          u2.searchParams.set('lang', l.code);
          a.href = u2.toString();
        } catch (e) {}
      });
    } catch (e) {}
  }

  function applyPass() {
    var c = resolveCountry(state.country);
    var l = resolveLang(state.lang);
    var needTr = l.code !== 'en';
    var needFx = state.convertFx && c.currency !== 'USD';
    if (!langCaches[l.code]) langCaches[l.code] = needTr ? loadCache(l.code) : {};
    var cache = langCaches[l.code];
    var pending = [];
    var pendingPh = [];
    var toFetch = new Set();

    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var node;
    while ((node = walker.nextNode())) {
      if (shouldSkip(node.parentElement)) continue;
      var cur = node.nodeValue || '';
      if (!cur.trim()) continue;
      var prev = lastText.get(node);
      if (!origText.has(node)) {
        if (state.lang !== 'en' && knownTranslatedValues.has(cur.trim())) continue;
        origText.set(node, cur);
      } else if (prev !== undefined && cur !== prev && !knownTranslatedValues.has(cur.trim())) {
        origText.set(node, cur);
      }
      var orig = origText.get(node) || cur;
      if (!needTr && !needFx) {
        if (cur !== orig) node.nodeValue = orig;
        lastText.set(node, orig);
        continue;
      }
      var lead = (orig.match(/^\s*/) || [''])[0];
      var trail = (orig.match(/\s*$/) || [''])[0];
      var tr = tokPrices(orig.trim(), c);
      if (!needTr || !isTranslatable(tr.tpl)) {
        var r0 = lead + untok(tr.tpl, tr.reps) + trail;
        if (cur !== r0) node.nodeValue = r0;
        lastText.set(node, r0);
        continue;
      }
      if (cache[tr.tpl]) {
        var r1 = lead + untok(cache[tr.tpl], tr.reps) + trail;
        knownTranslatedValues.add(r1.trim());
        if (cur !== r1) node.nodeValue = r1;
        lastText.set(node, r1);
      } else {
        if (tr.reps.length) {
          var fxOnly = lead + untok(tr.tpl, tr.reps) + trail;
          if (cur !== fxOnly) node.nodeValue = fxOnly;
          lastText.set(node, fxOnly);
        }
        pending.push({ node: node, lead: lead, trail: trail, tpl: tr.tpl, reps: tr.reps });
        if (!inFlight.has(l.code + '::' + tr.tpl)) toFetch.add(tr.tpl);
      }
    }

    document.querySelectorAll('input[placeholder],textarea[placeholder]').forEach(function (el) {
      if (shouldSkip(el)) return;
      if (!origPh.has(el)) origPh.set(el, el.placeholder);
      var o = origPh.get(el) || el.placeholder;
      if (!needTr && !needFx) { el.placeholder = o; return; }
      var tr = tokPrices(o, c);
      if (!needTr || !isTranslatable(tr.tpl)) { el.placeholder = untok(tr.tpl, tr.reps); return; }
      if (cache[tr.tpl]) el.placeholder = untok(cache[tr.tpl], tr.reps);
      else {
        pendingPh.push({ el: el, tpl: tr.tpl, reps: tr.reps });
        if (!inFlight.has(l.code + '::' + tr.tpl)) toFetch.add(tr.tpl);
      }
    });

    if (!toFetch.size) return;
    var list = Array.from(toFetch);
    var tl = l.code;
    state.translating = true;
    renderFab();
    var chunks = [];
    for (var i = 0; i < list.length; i += 60) chunks.push(list.slice(i, i + 60));
    list.forEach(function (s) { inFlight.add(tl + '::' + s); });

    Promise.all(chunks.map(function (ch) {
      return fetch('/api/i18n', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetLang: tl, texts: ch }),
      }).then(function (r) { return r.json(); }).catch(function () { return { translations: {} }; });
    })).then(function (results) {
      var changed = 0;
      results.forEach(function (res) {
        var map = (res && res.translations) || {};
        Object.keys(map).forEach(function (k) {
          if (map[k]) { cache[k] = map[k]; changed++; }
        });
      });
      if (changed) saveCache(tl, cache);
      if (state.lang === tl) {
        pending.forEach(function (p) {
          if (cache[p.tpl] && p.node.isConnected) {
            var val = p.lead + untok(cache[p.tpl], p.reps) + p.trail;
            knownTranslatedValues.add(val.trim());
            p.node.nodeValue = val;
            lastText.set(p.node, val);
          }
        });
        pendingPh.forEach(function (p) {
          if (cache[p.tpl] && p.el.isConnected) p.el.placeholder = untok(cache[p.tpl], p.reps);
        });
      }
    }).finally(function () {
      list.forEach(function (s) { inFlight.delete(tl + '::' + s); });
      state.translating = false;
      renderFab();
    });
  }

  var rootEl = null;
  function renderFab() {
    if (!rootEl) return;
    var fab = rootEl.querySelector('#bzrGlobalFabBtn');
    if (!fab) return;
    var c = resolveCountry(state.country);
    var l = resolveLang(state.lang);
    fab.innerHTML =
      '<span style="font-size:15px">' + flagEmoji(c.code) + '</span>' +
      '<span>' + escHtml(c.code + ' · ' + l.code.toUpperCase() + ' · ' + (state.convertFx ? c.currencySymbol : '$')) + '</span>' +
      (state.translating ? '<span style="width:7px;height:7px;border-radius:99px;background:#10b981;display:inline-block"></span>' : '');
  }

  function renderModal() {
    var modal = rootEl.querySelector('#bzrGlobalModal');
    if (!modal) return;
    if (!state.open) { modal.style.display = 'none'; return; }
    modal.style.display = 'flex';
    var c = resolveCountry(state.country);
    var l = resolveLang(state.lang);
    var regPath = l.code === c.defaultLang ? '/' + c.code.toLowerCase() : '/' + c.code.toLowerCase() + '/' + l.code;
    var regUrl = window.location.origin + regPath;
    var q = state.query.trim().toLowerCase();

    var itemsHtml = '';
    if (state.tab === 'countries') {
      COUNTRIES.filter(function (x) {
        if (state.region !== 'All' && x.region !== state.region) return false;
        if (!q) return true;
        return x.name.toLowerCase().includes(q) || x.nativeName.toLowerCase().includes(q) || x.code.toLowerCase().includes(q) || x.currency.toLowerCase().includes(q);
      }).forEach(function (x) {
        var act = x.code === c.code;
        itemsHtml += '<button type="button" data-pick-country="' + escHtml(x.code) + '" style="text-align:left;padding:10px 12px;border-radius:12px;border:' + (act ? '1.5px solid #10b981' : '1px solid #26314e') + ';background:' + (act ? 'rgba(16,185,129,.18)' : '#141a2c') + ';color:#f8fafc;cursor:pointer;display:flex;align-items:center;gap:10px"><span style="font-size:21px">' + flagEmoji(x.code) + '</span><span style="min-width:0;flex:1"><div style="font-size:12.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + escHtml(x.name) + '</div><div style="font-size:10.5px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + escHtml(x.nativeName + ' · ' + resolveLang(x.defaultLang).nativeName) + '</div><div style="font-size:10px;color:#5eead4;font-weight:700">/' + escHtml(x.code.toLowerCase() + ' · ' + x.currencySymbol + ' ' + x.currency) + '</div></span></button>';
      });
    } else {
      WORLD_LANGUAGES.filter(function (x) {
        if (!q) return true;
        return x.name.toLowerCase().includes(q) || x.nativeName.toLowerCase().includes(q) || x.code.toLowerCase().includes(q);
      }).forEach(function (x) {
        var act = x.code === l.code;
        itemsHtml += '<button type="button" data-pick-lang="' + escHtml(x.code) + '" style="text-align:left;padding:10px 12px;border-radius:12px;border:' + (act ? '1.5px solid #38bdf8' : '1px solid #26314e') + ';background:' + (act ? 'rgba(56,189,248,.18)' : '#141a2c') + ';color:#f8fafc;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px"><div><div style="font-size:13px;font-weight:800">' + escHtml(x.nativeName) + '</div><div style="font-size:11px;color:#94a3b8">' + escHtml(x.name + ' (' + x.code + ')') + '</div></div>' + (x.rtl ? '<span style="padding:2px 6px;border-radius:99px;background:rgba(245,158,11,.2);color:#fcd34d;font-size:9.5px;font-weight:900">RTL</span>' : '') + '</button>';
      });
    }

    var regionsHtml = state.tab === 'countries'
      ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' + REGIONS.map(function (r) {
          var sel = state.region === r;
          return '<button type="button" data-pick-region="' + escHtml(r) + '" style="padding:4px 10px;border-radius:99px;border:' + (sel ? '1px solid #34d399' : '1px solid #26314e') + ';background:' + (sel ? 'rgba(16,185,129,.2)' : '#141b2e') + ';color:' + (sel ? '#6ee7b7' : '#94a3b8') + ';font-size:11px;font-weight:800;cursor:pointer">' + escHtml(r) + '</button>';
        }).join('') + '</div>'
      : '';

    modal.innerHTML =
      '<div id="bzrGlobalCard" style="width:100%;max-width:820px;max-height:88vh;border-radius:20px;background:#0e1322;border:1px solid rgba(52,211,153,.35);box-shadow:0 24px 72px rgba(0,0,0,.78);color:#f8fafc;display:flex;flex-direction:column;overflow:hidden;font-family:system-ui,-apple-system,sans-serif">' +
      '<div style="padding:16px 18px;border-bottom:1px solid #1e263d;display:flex;align-items:center;justify-content:space-between;gap:12px;background:linear-gradient(135deg,rgba(16,185,129,.14),rgba(56,189,248,.08))">' +
      '<div><div style="font-size:16px;font-weight:900">🌍 Bazaar Global Editions — All Countries &amp; Languages</div><div style="font-size:12px;color:#94a3b8;margin-top:2px">Active: <strong style="color:#6ee7b7">' + flagEmoji(c.code) + ' ' + escHtml(c.name) + '</strong> · ' + escHtml(l.name + ' (' + l.nativeName + ') · ' + c.currencySymbol + ' ' + c.currency) + '</div></div>' +
      '<button type="button" id="bzrGlobalClose" style="width:34px;height:34px;border-radius:17px;border:1px solid #334155;background:#161d31;color:#e2e8f0;font-size:16px;font-weight:900;cursor:pointer">✕</button></div>' +
      '<div style="padding:10px 18px;border-bottom:1px solid #1e263d;background:#121829;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:12px">' +
      '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span style="color:#94a3b8;font-weight:700">Regional URL:</span><code style="padding:3px 8px;border-radius:6px;background:#090d18;border:1px solid #26314e;color:#5eead4;font-size:11.5px">' + escHtml(regUrl) + '</code><button type="button" id="bzrGlobalCopy" style="padding:4px 10px;border-radius:8px;border:1px solid rgba(52,211,153,.5);background:rgba(16,185,129,.14);color:#6ee7b7;font-size:11px;font-weight:800;cursor:pointer">📋 Copy Link</button></div>' +
      '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><button type="button" id="bzrGlobalDetect" style="padding:5px 10px;border-radius:8px;border:1px solid #334155;background:#1a233a;color:#e2e8f0;font-size:11.5px;font-weight:800;cursor:pointer">📍 Auto-Detect (' + flagEmoji(state.detectedCountry) + ' ' + escHtml(state.detectedCountry) + ')</button><label style="display:inline-flex;align-items:center;gap:6px;font-size:11.5px;cursor:pointer"><input type="checkbox" id="bzrGlobalFxToggle" ' + (state.convertFx ? 'checked' : '') + '> Local Prices (' + escHtml(c.currencySymbol) + ')</label></div></div>' +
      '<div style="padding:12px 18px;border-bottom:1px solid #1e263d"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<button type="button" data-pick-tab="countries" style="padding:8px 14px;border-radius:10px;border:' + (state.tab === 'countries' ? '1.5px solid #34d399' : '1px solid #2a3554') + ';background:' + (state.tab === 'countries' ? 'rgba(16,185,129,.2)' : '#161d31') + ';color:' + (state.tab === 'countries' ? '#6ee7b7' : '#cbd5e1') + ';font-size:12.5px;font-weight:900;cursor:pointer">🌎 Countries (' + COUNTRIES.length + ')</button>' +
      '<button type="button" data-pick-tab="languages" style="padding:8px 14px;border-radius:10px;border:' + (state.tab === 'languages' ? '1.5px solid #38bdf8' : '1px solid #2a3554') + ';background:' + (state.tab === 'languages' ? 'rgba(56,189,248,.18)' : '#161d31') + ';color:' + (state.tab === 'languages' ? '#7dd3fc' : '#cbd5e1') + ';font-size:12.5px;font-weight:900;cursor:pointer">🗣️ Languages (' + WORLD_LANGUAGES.length + ')</button>' +
      '<input id="bzrGlobalSearch" type="search" value="' + escHtml(state.query) + '" placeholder="Search country, currency, or language…" style="flex:1;min-width:200px;padding:8px 12px;border-radius:10px;border:1px solid #2e3a59;background:#090d18;color:#f8fafc;font-size:12.5px;outline:none"></div>' + regionsHtml + '</div>' +
      '<div style="flex:1;overflow-y:auto;padding:14px 18px;display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:8px;align-content:start">' + itemsHtml + '</div></div>';

    var inp = modal.querySelector('#bzrGlobalSearch');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
      inp.oninput = function (e) { state.query = e.target.value; renderModal(); };
    }
    var cl = modal.querySelector('#bzrGlobalClose');
    if (cl) cl.onclick = function () { state.open = false; renderModal(); };
    var cp = modal.querySelector('#bzrGlobalCopy');
    if (cp) cp.onclick = function () { navigator.clipboard && navigator.clipboard.writeText(regUrl).catch(function () {}); cp.textContent = '✓ Copied!'; };
    var dt = modal.querySelector('#bzrGlobalDetect');
    if (dt) dt.onclick = function () { pickCountry(state.detectedCountry); };
    var fx = modal.querySelector('#bzrGlobalFxToggle');
    if (fx) fx.onchange = function (e) {
      state.convertFx = Boolean(e.target.checked);
      try { localStorage.setItem('bzr_global_fx_v1', state.convertFx ? '1' : '0'); } catch (err) {}
      renderFab(); applyPass(); renderModal();
    };
    modal.querySelectorAll('[data-pick-tab]').forEach(function (b) {
      b.onclick = function () { state.tab = b.getAttribute('data-pick-tab'); state.query = ''; renderModal(); };
    });
    modal.querySelectorAll('[data-pick-region]').forEach(function (b) {
      b.onclick = function () { state.region = b.getAttribute('data-pick-region'); renderModal(); };
    });
    modal.querySelectorAll('[data-pick-country]').forEach(function (b) {
      b.onclick = function () { pickCountry(b.getAttribute('data-pick-country')); state.open = false; renderModal(); };
    });
    modal.querySelectorAll('[data-pick-lang]').forEach(function (b) {
      b.onclick = function () { pickLang(b.getAttribute('data-pick-lang')); state.open = false; renderModal(); };
    });
  }

  function mapForBrandGlobal(lc) {
    var low = String(lc || 'en').toLowerCase();
    if (low === 'zh-cn' || low === 'zh-tw' || low.indexOf('zh-') === 0) return 'zh';
    if (low === 'ak') return 'tw';
    return low.split('-')[0] || 'en';
  }

  function syncWithBrandGlobal(cc, lc) {
    try {
      localStorage.setItem('bzrGlobalLocale', JSON.stringify({ country: cc, lang: mapForBrandGlobal(lc) }));
    } catch (e) {}
    if (window.BZR_GLOBAL && typeof window.BZR_GLOBAL.setLocale === 'function') {
      window.BZR_GLOBAL.setLocale(cc, mapForBrandGlobal(lc), false, true);
    }
  }

  function pickCountry(cc) {
    var c = resolveCountry(cc);
    var l = resolveLang(c.defaultLang);
    state.country = c.code;
    state.lang = l.code;
    try {
      localStorage.setItem('bzr_global_country_v1', c.code);
      localStorage.setItem('bzr_global_lang_v1', l.code);
    } catch (e) {}
    syncMeta(); renderFab(); applyPass();
    syncWithBrandGlobal(c.code, l.code);
  }
  function pickLang(lc) {
    var l = resolveLang(lc);
    state.lang = l.code;
    try { localStorage.setItem('bzr_global_lang_v1', l.code); } catch (e) {}
    syncMeta(); renderFab(); applyPass();
    syncWithBrandGlobal(state.country, l.code);
  }

  function mount() {
    purgeOldCaches();
    hydrateInitial();
    rootEl = document.createElement('div');
    rootEl.setAttribute('data-no-translate', 'true');
    rootEl.innerHTML =
      '<button id="bzrGlobalFabBtn" type="button" title="Switch Country (195+) & Language (110+)" style="position:fixed;left:14px;bottom:16px;z-index:9990;display:inline-flex;align-items:center;gap:7px;padding:8px 13px;border-radius:999px;border:1.5px solid rgba(52,211,153,.72);background:rgba(16,20,34,.95);color:#f8fafc;font-size:12px;font-weight:800;cursor:pointer;box-shadow:0 10px 26px rgba(0,0,0,.45);backdrop-filter:blur(10px);font-family:system-ui,-apple-system,sans-serif"></button>' +
      '<div id="bzrGlobalModal" style="display:none;position:fixed;inset:0;z-index:9999;background:rgba(5,8,18,.78);backdrop-filter:blur(8px);align-items:center;justify-content:center;padding:14px"></div>';
    document.body.appendChild(rootEl);

    rootEl.querySelector('#bzrGlobalFabBtn').onclick = function () { state.open = true; renderModal(); };
    rootEl.querySelector('#bzrGlobalModal').onclick = function (e) { if (e.target === e.currentTarget) { state.open = false; renderModal(); } };

    syncMeta();
    renderFab();
    applyPass();
    syncWithBrandGlobal(state.country, state.lang);

    window.addEventListener('bzr:localechange', function (ev) {
      if (ev && ev.detail && ev.detail.fromFab) return;
      var detC = ev && ev.detail && ev.detail.country && ev.detail.country.code;
      var detL = ev && ev.detail && ev.detail.lang && ev.detail.lang.code;
      if (!detC) return;
      state.country = resolveCountry(detC).code;
      state.lang = resolveLang(detL === 'zh' ? 'zh-CN' : detL === 'tw' ? 'ak' : (detL || 'en')).code;
      try {
        localStorage.setItem('bzr_global_country_v1', state.country);
        localStorage.setItem('bzr_global_lang_v1', state.lang);
      } catch (e) {}
      syncMeta();
      renderFab();
      applyPass();
    });

    fetch('/api/i18n').then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.rates) { state.rates = Object.assign({}, FALLBACK_RATES, d.rates); }
      if (d && d.detectedCountry && COUNTRY_MAP[d.detectedCountry]) state.detectedCountry = d.detectedCountry;
      applyPass();
    }).catch(function () {});

    var obs = new MutationObserver(function () {
      if (state.lang === 'en' && (!state.convertFx || resolveCountry(state.country).currency === 'USD')) return;
      if (scanTimer) clearTimeout(scanTimer);
      scanTimer = setTimeout(applyPass, 150);
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
