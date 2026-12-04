/**
 * Client-safe shared types, global language specs, source metadata, and Post builder
 * for the ConnectLn Global Multi-Source & Multi-Language Profession Video Engine.
 * (No Node.js / MongoDB / server-only imports so Client Components stay lightweight.)
 */

import type { Post } from "./connectln-data"
import type { LearnVideoSourceProvider } from "./skilled-trades-learn-by-doing-data"

export type GlobalVideoSourceProvider = Exclude<LearnVideoSourceProvider, "connectln_native">

export interface GlobalLanguageSpec {
  code: string
  name: string
  nativeName: string
  flag: string
  label: string
  region: string
  queriesByEnclave: Partial<Record<string, string>>
  defaultQuery: string
}

export interface GlobalProfessionVideo {
  id: string
  sourceProvider: GlobalVideoSourceProvider
  sourceLabel: string
  externalId: string
  title: string
  description: string
  creatorName: string
  creatorHeadline: string
  creatorDomain: string
  enclaveId: string
  professionId: string
  categoryLabel: string
  sourceLanguage: string
  sourceLanguageLabel: string
  countryOrRegion: string
  youtubeId?: string
  embedUrl?: string
  directVideoUrl?: string
  sourceVideoUrl: string
  thumbnailUrl: string
  duration: string
  licenseLabel: string
  publishedAtIso: string
  syncedAtMs: number
  viewsCount: number
  hashtags: string[]
}

export interface GlobalVideoSyncMeta {
  lastSyncIso: string
  nextSyncIso: string
  totalVideos: number
  lastAddedCount: number
  triggeredBy: string
  sourceBreakdown: Record<string, number>
  languageBreakdown: Record<string, number>
  enclaveBreakdown: Record<string, number>
}

export const GLOBAL_VIDEO_SOURCE_META: Record<
  GlobalVideoSourceProvider,
  { label: string; shortLabel: string; icon: string; licenseDefault: string }
> = {
  dailymotion: {
    label: "Dailymotion Global",
    shortLabel: "Dailymotion",
    icon: "🌐",
    licenseDefault: "Verified Dailymotion Public Embed · Creator Attributed",
  },
  peertube: {
    label: "PeerTube Federated",
    shortLabel: "PeerTube",
    icon: "📡",
    licenseDefault: "PeerTube Open Federated Network · Creator Attributed",
  },
  nasa: {
    label: "NASA Public Library",
    shortLabel: "NASA",
    icon: "🚀",
    licenseDefault: "NASA Public Domain (U.S. Gov Open Media)",
  },
  archive_org: {
    label: "Internet Archive",
    shortLabel: "Archive.org",
    icon: "🏛️",
    licenseDefault: "Internet Archive Open Educational License",
  },
  wikimedia: {
    label: "Wikimedia Commons",
    shortLabel: "Wikimedia",
    icon: "📚",
    licenseDefault: "Wikimedia Commons CC-BY / Public Domain",
  },
  vimeo: {
    label: "Vimeo Channels",
    shortLabel: "Vimeo",
    icon: "🎬",
    licenseDefault: "Verified Vimeo Public Embed · Creator Attributed",
  },
  youtube: {
    label: "YouTube Global RSS",
    shortLabel: "YouTube",
    icon: "▶️",
    licenseDefault: "Official YouTube Public Channel Feed",
  },
  ted: {
    label: "TED Talks",
    shortLabel: "TED",
    icon: "🎤",
    licenseDefault: "TED Open Educational Embed",
  },
}

export const GLOBAL_MAJOR_LANGUAGES: GlobalLanguageSpec[] = [
  {
    code: "en",
    name: "English",
    nativeName: "English",
    flag: "🇺🇸",
    label: "🇺🇸 English",
    region: "Global",
    defaultQuery: "engineering carpentry medicine tutorial",
    queriesByEnclave: {
      trades_construction: "carpentry woodworking electrical plumbing tutorial",
      automotive_mechanics: "automotive engine repair diagnostics mechanic",
      healthcare_medicine: "clinical medicine nursing anatomy lecture",
      tech_software: "software engineering architecture programming lecture",
      tech_cybersecurity: "cybersecurity network defense tutorial",
      finance_accounting: "corporate finance accounting economics lecture",
      agriculture_natural_resources: "sustainable agriculture soil farming agronomy",
      manufacturing_industrial: "cnc machining welding metal fabrication",
      energy_utilities_environment: "solar power renewable energy engineering",
      science_laboratory_research: "chemistry physics laboratory experiment lecture",
      aviation_aerospace_maritime: "aerospace engineering aviation propulsion",
      culinary_hospitality_events: "culinary knife skills professional chef cooking",
      law_gov_defense: "constitutional law legal ethics lecture",
      education_workforce: "teaching pedagogy vocational training",
      creative_media_arts: "industrial design architecture filmmaking",
      telecom_digital_infrastructure: "fiber optics telecom electronics engineering",
      personal_services_wellness: "barbering tailoring fitness training",
      commerce_small_business: "small business logistics supply chain",
      community_civic_security: "emergency response firefighter safety training",
      campus_students: "university engineering mathematics lecture",
      veterans_military: "defense engineering aerospace logistics",
      franchise_networks: "operations management business scaling",
    },
  },
  {
    code: "es",
    name: "Spanish",
    nativeName: "Español",
    flag: "🇪🇸",
    label: "🇪🇸 Español",
    region: "Americas & Europe",
    defaultQuery: "carpinteria electricidad ingenieria curso",
    queriesByEnclave: {
      trades_construction: "carpinteria madera electricidad plomeria",
      automotive_mechanics: "mecanica automotriz motor diagnostico",
      healthcare_medicine: "medicina enfermeria anatomia clinica",
      tech_software: "programacion ingenieria software curso",
      tech_cybersecurity: "ciberseguridad redes informatica",
      finance_accounting: "finanzas contabilidad economia empresa",
      agriculture_natural_resources: "agricultura agronomia cultivo riego",
      manufacturing_industrial: "soldadura mecanizado cnc torno",
      energy_utilities_environment: "energia solar paneles fotovoltaicos",
      science_laboratory_research: "fisica quimica laboratorio ciencia",
      culinary_hospitality_events: "cocina profesional gastronomia chef",
      law_gov_defense: "derecho civil constitucional juridico",
      creative_media_arts: "arquitectura diseno grafico fotografia",
    },
  },
  {
    code: "fr",
    name: "French",
    nativeName: "Français",
    flag: "🇫🇷",
    label: "🇫🇷 Français",
    region: "Europe & Africa",
    defaultQuery: "menuiserie plomberie ingenierie formation",
    queriesByEnclave: {
      trades_construction: "menuiserie bois plomberie electricite chantier",
      automotive_mechanics: "mecanique automobile entretien moteur",
      healthcare_medicine: "medecine soins infirmiers anatomie",
      tech_software: "programmation developpement informatique cours",
      tech_cybersecurity: "cybersecurite reseaux systemes",
      finance_accounting: "finance comptabilite economie entreprise",
      agriculture_natural_resources: "agriculture agroecologie maraichage",
      manufacturing_industrial: "usinage soudure metallurgie industrie",
      energy_utilities_environment: "energie solaire photovoltaique reseau",
      science_laboratory_research: "physique chimie laboratoire recherche",
      culinary_hospitality_events: "cuisine francaise technique chef patisserie",
      law_gov_defense: "droit juridique gouvernance publique",
      creative_media_arts: "architecture design cinema montage",
    },
  },
  {
    code: "pt",
    name: "Portuguese",
    nativeName: "Português",
    flag: "🇧🇷",
    label: "🇧🇷 Português",
    region: "Americas, Europe & Africa",
    defaultQuery: "marcenaria eletrica engenharia aula",
    queriesByEnclave: {
      trades_construction: "marcenaria eletrica predial hidraulica obra",
      automotive_mechanics: "mecanica automotiva motor injecao",
      healthcare_medicine: "enfermagem medicina anatomia saude",
      tech_software: "programacao engenharia software tecnologia",
      finance_accounting: "financas contabilidade economia gestao",
      agriculture_natural_resources: "agricultura agronomia pecuaria solo",
      manufacturing_industrial: "soldagem usinagem torno mecanico",
      energy_utilities_environment: "energia solar fotovoltaica eletrica",
      culinary_hospitality_events: "gastronomia culinaria tecnica chef",
    },
  },
  {
    code: "de",
    name: "German",
    nativeName: "Deutsch",
    flag: "🇩🇪",
    label: "🇩🇪 Deutsch",
    region: "Europe",
    defaultQuery: "handwerk elektrotechnik maschinenbau",
    queriesByEnclave: {
      trades_construction: "tischlerei holzbearbeitung elektrotechnik handwerk",
      automotive_mechanics: "kfz mechatronik motor technik",
      healthcare_medicine: "medizin pflege anatomie klinik",
      tech_software: "informatik programmieren softwareentwicklung",
      tech_cybersecurity: "it sicherheit netzwerktechnik",
      manufacturing_industrial: "maschinenbau cnc fraesen schweisstechnik",
      energy_utilities_environment: "photovoltaik energietechnik stromnetz",
      science_laboratory_research: "physik chemie labor forschung",
      finance_accounting: "wirtschaft finanzen buchhaltung",
    },
  },
  {
    code: "it",
    name: "Italian",
    nativeName: "Italiano",
    flag: "🇮🇹",
    label: "🇮🇹 Italiano",
    region: "Europe",
    defaultQuery: "falegnameria ingegneria medicina corso",
    queriesByEnclave: {
      trades_construction: "falegnameria legno elettricista idraulica",
      automotive_mechanics: "meccanica auto motore officina",
      healthcare_medicine: "medicina infermieristica anatomia",
      tech_software: "programmazione informatica ingegneria",
      culinary_hospitality_events: "cucina italiana chef gastronomia",
      creative_media_arts: "architettura design restauro arte",
      agriculture_natural_resources: "agricoltura agronomia olivicoltura",
    },
  },
  {
    code: "nl",
    name: "Dutch",
    nativeName: "Nederlands",
    flag: "🇳🇱",
    label: "🇳🇱 Nederlands",
    region: "Europe",
    defaultQuery: "timmerwerk elektrotechniek techniek",
    queriesByEnclave: {
      trades_construction: "timmerwerk houtbewerking elektrotechniek bouw",
      energy_utilities_environment: "zonnepanelen energietransitie techniek",
      tech_software: "programmeren informatica techniek",
      healthcare_medicine: "geneeskunde verpleegkunde zorg",
    },
  },
  {
    code: "pl",
    name: "Polish",
    nativeName: "Polski",
    flag: "🇵🇱",
    label: "🇵🇱 Polski",
    region: "Europe",
    defaultQuery: "stolarstwo elektryka inzynieria poradnik",
    queriesByEnclave: {
      trades_construction: "stolarstwo elektryka hydraulika budowa",
      automotive_mechanics: "mechanika samochodowa diagnostyka",
      tech_software: "programowanie informatyka sieci",
      manufacturing_industrial: "spawanie obrobka cnc tokarstwo",
    },
  },
  {
    code: "ru",
    name: "Russian",
    nativeName: "Русский",
    flag: "🇷🇺",
    label: "🇷🇺 Русский",
    region: "Europe & Asia",
    defaultQuery: "столярное дело электромонтаж инженерия",
    queriesByEnclave: {
      trades_construction: "столярное дело электромонтаж ремонт строительство",
      automotive_mechanics: "автомеханика ремонт двигателя диагностика",
      tech_software: "программирование разработка алгоритмы",
      manufacturing_industrial: "сварка токарный станок металлообработка",
      science_laboratory_research: "физика химия лаборатория наука",
      healthcare_medicine: "медицина анатомия хирургия",
    },
  },
  {
    code: "tr",
    name: "Turkish",
    nativeName: "Türkçe",
    flag: "🇹🇷",
    label: "🇹🇷 Türkçe",
    region: "Europe & Asia",
    defaultQuery: "marangozluk elektrik muhendislik egitim",
    queriesByEnclave: {
      trades_construction: "marangozluk ahsap elektrik tesisat insaat",
      automotive_mechanics: "oto tamir motor mekanik",
      tech_software: "yazilim programlama bilgisayar muhendisligi",
      healthcare_medicine: "tip hemsirelik saglik anatomi",
      manufacturing_industrial: "kaynak cnc torna makine muhendisligi",
    },
  },
  {
    code: "ar",
    name: "Arabic",
    nativeName: "العربية",
    flag: "🇸🇦",
    label: "🇸🇦 العربية",
    region: "Middle East & North Africa",
    defaultQuery: "تعليم الهندسة الكهرباء البرمجة النجارة",
    queriesByEnclave: {
      trades_construction: "تعليم النجارة الكهرباء السباكة البناء",
      automotive_mechanics: "ميكانيكا السيارات صيانة المحرك",
      healthcare_medicine: "الطب التمريض التشريح السريري",
      tech_software: "تعليم البرمجة هندسة البرمجيات",
      tech_cybersecurity: "الامن السيبراني الشبكات",
      finance_accounting: "المحاسبة المالية الاقتصاد ادارة الاعمال",
      energy_utilities_environment: "الطاقة الشمسية الهندسة الكهربائية",
      agriculture_natural_resources: "الزراعة الحديثة الري التربة",
    },
  },
  {
    code: "hi",
    name: "Hindi",
    nativeName: "हिन्दी",
    flag: "🇮🇳",
    label: "🇮🇳 हिन्दी",
    region: "South Asia",
    defaultQuery: "electrical engineering woodworking medical hindi",
    queriesByEnclave: {
      trades_construction: "electrical wiring carpentry plumbing hindi training",
      automotive_mechanics: "car engine repair mechanic hindi",
      healthcare_medicine: "medical nursing anatomy clinical hindi",
      tech_software: "programming software engineering python hindi",
      agriculture_natural_resources: "modern farming agriculture hindi",
      energy_utilities_environment: "solar panel installation hindi",
      finance_accounting: "accounting finance gst business hindi",
    },
  },
  {
    code: "bn",
    name: "Bengali",
    nativeName: "বাংলা",
    flag: "🇧🇩",
    label: "🇧🇩 বাংলা",
    region: "South Asia",
    defaultQuery: "engineering electrical programming bangla",
    queriesByEnclave: {
      trades_construction: "electrical house wiring carpentry bangla",
      tech_software: "programming web development bangla",
      agriculture_natural_resources: "agriculture farming bangla",
      healthcare_medicine: "medical health nursing bangla",
    },
  },
  {
    code: "ur",
    name: "Urdu",
    nativeName: "اردو",
    flag: "🇵🇰",
    label: "🇵🇰 اردو",
    region: "South Asia",
    defaultQuery: "electrical engineering programming urdu",
    queriesByEnclave: {
      trades_construction: "electrical plumbing carpentry urdu tutorial",
      tech_software: "programming software engineering urdu",
      energy_utilities_environment: "solar system installation urdu",
      healthcare_medicine: "medical nursing lecture urdu",
    },
  },
  {
    code: "zh",
    name: "Chinese",
    nativeName: "简体中文",
    flag: "🇨🇳",
    label: "🇨🇳 中文",
    region: "East Asia",
    defaultQuery: "木工 工程 编程 医学 教学",
    queriesByEnclave: {
      trades_construction: "木工 榫卯 电工 建筑 装修",
      automotive_mechanics: "汽车维修 发动机 机械原理",
      healthcare_medicine: "医学 护理 解剖 临床",
      tech_software: "编程 软件工程 人工智能 教程",
      manufacturing_industrial: "数控加工 焊接 机械制造",
      science_laboratory_research: "物理 化学 实验 科学",
      culinary_hospitality_events: "厨师 刀工 烹饪 教学",
      energy_utilities_environment: "光伏 太阳能 电力工程",
    },
  },
  {
    code: "ja",
    name: "Japanese",
    nativeName: "日本語",
    flag: "🇯🇵",
    label: "🇯🇵 日本語",
    region: "East Asia",
    defaultQuery: "木工 大工 電気工事 プログラミング",
    queriesByEnclave: {
      trades_construction: "木工 継ぎ手 大工 電気工事 建築",
      automotive_mechanics: "自動車整備 エンジン メカニック",
      healthcare_medicine: "医学 看護 解剖学 医療",
      tech_software: "プログラミング ソフトウェア開発 エンジニア",
      manufacturing_industrial: "旋盤 溶接 金属加工 町工場",
      culinary_hospitality_events: "日本料理 包丁 技術 シェフ",
      science_laboratory_research: "物理 化学 実験 工学",
    },
  },
  {
    code: "ko",
    name: "Korean",
    nativeName: "한국어",
    flag: "🇰🇷",
    label: "🇰🇷 한국어",
    region: "East Asia",
    defaultQuery: "목공 전기공사 프로그래밍 공학",
    queriesByEnclave: {
      trades_construction: "목공 건축 전기공사 용접 타일",
      automotive_mechanics: "자동차 정비 엔진 진단",
      healthcare_medicine: "의학 간호학 해부학 임상",
      tech_software: "프로그래밍 소프트웨어 개발 코딩",
      manufacturing_industrial: "용접 cnc 가공 기계공학",
      culinary_hospitality_events: "요리 칼질 셰프 조리기술",
    },
  },
  {
    code: "vi",
    name: "Vietnamese",
    nativeName: "Tiếng Việt",
    flag: "🇻🇳",
    label: "🇻🇳 Tiếng Việt",
    region: "Southeast Asia",
    defaultQuery: "nghề mộc điện công nghiệp lập trình",
    queriesByEnclave: {
      trades_construction: "nghề mộc kỹ thuật điện xây dựng hàn",
      automotive_mechanics: "sửa chữa ô tô động cơ",
      tech_software: "lập trình công nghệ thông tin",
      agriculture_natural_resources: "nông nghiệp kỹ thuật trồng trọt",
    },
  },
  {
    code: "th",
    name: "Thai",
    nativeName: "ไทย",
    flag: "🇹🇭",
    label: "🇹🇭 ไทย",
    region: "Southeast Asia",
    defaultQuery: "งานไม้ ช่างไฟฟ้า วิศวกรรม สอน",
    queriesByEnclave: {
      trades_construction: "งานไม้ ช่างไฟฟ้า ช่างประปา ก่อสร้าง",
      automotive_mechanics: "ช่างยนต์ ซ่อมเครื่องยนต์",
      tech_software: "เขียนโปรแกรม วิศวกรรมซอฟต์แวร์",
      agriculture_natural_resources: "เกษตรกรรม ปลูกพืช",
    },
  },
  {
    code: "id",
    name: "Indonesian",
    nativeName: "Bahasa Indonesia",
    flag: "🇮🇩",
    label: "🇮🇩 Bahasa Indonesia",
    region: "Southeast Asia",
    defaultQuery: "pertukangan kayu teknik listrik pemrograman",
    queriesByEnclave: {
      trades_construction: "pertukangan kayu instalasi listrik bangunan las",
      automotive_mechanics: "mekanik mobil servis mesin otomotif",
      tech_software: "pemrograman teknik informatika coding",
      agriculture_natural_resources: "pertanian modern hidroponik agronomi",
      healthcare_medicine: "kedokteran keperawatan kesehatan",
    },
  },
  {
    code: "sw",
    name: "Swahili",
    nativeName: "Kiswahili",
    flag: "🇹🇿",
    label: "🇹🇿 Kiswahili",
    region: "East Africa",
    defaultQuery: "ufundi seremala umeme kilimo",
    queriesByEnclave: {
      trades_construction: "ufundi seremala umeme ujenzi mabomba",
      agriculture_natural_resources: "kilimo bora ufugaji udongo",
      healthcare_medicine: "afya uuguzi matibabu",
      commerce_small_business: "biashara ujasiriamali fedha",
    },
  },
]

export const GLOBAL_ENCLAVE_META: Record<
  string,
  { categoryLabel: string; defaultProfessionId: string; colorHex: string }
> = {
  trades_construction: { categoryLabel: "Skilled Trades & Construction", defaultProfessionId: "carpenter", colorHex: "7c4225" },
  automotive_mechanics: { categoryLabel: "Automotive & Fleet Mechanics", defaultProfessionId: "mechanic", colorHex: "9a3412" },
  agriculture_natural_resources: { categoryLabel: "Agriculture & Natural Resources", defaultProfessionId: "farmer", colorHex: "3f6212" },
  personal_services_wellness: { categoryLabel: "Personal Services & Wellness", defaultProfessionId: "barber", colorHex: "9d174d" },
  culinary_hospitality_events: { categoryLabel: "Culinary & Hospitality", defaultProfessionId: "caterer", colorHex: "be123c" },
  commerce_small_business: { categoryLabel: "Commerce & Small Business", defaultProfessionId: "general_contractor", colorHex: "b45309" },
  creative_media_arts: { categoryLabel: "Creative Media, Architecture & Design", defaultProfessionId: "creative_director", colorHex: "a21caf" },
  healthcare_medicine: { categoryLabel: "Healthcare & Clinical Medicine", defaultProfessionId: "physician", colorHex: "0f766e" },
  education_workforce: { categoryLabel: "Education & Workforce Training", defaultProfessionId: "educator", colorHex: "0e7490" },
  community_civic_security: { categoryLabel: "Emergency Response & Civic Safety", defaultProfessionId: "safety_officer", colorHex: "1e3a8a" },
  tech_cybersecurity: { categoryLabel: "Cybersecurity & Cloud Defense", defaultProfessionId: "cybersecurity_architect", colorHex: "0f172a" },
  tech_software: { categoryLabel: "Software Engineering & AI", defaultProfessionId: "software_engineer", colorHex: "1d4ed8" },
  law_gov_defense: { categoryLabel: "Law, Governance & Policy", defaultProfessionId: "attorney", colorHex: "312e81" },
  finance_accounting: { categoryLabel: "Finance, Accounting & Economics", defaultProfessionId: "financial_analyst", colorHex: "166534" },
  campus_students: { categoryLabel: "University & STEM Foundations", defaultProfessionId: "student", colorHex: "4338ca" },
  manufacturing_industrial: { categoryLabel: "Manufacturing, CNC & Welding", defaultProfessionId: "cnc_machinist", colorHex: "334155" },
  energy_utilities_environment: { categoryLabel: "Energy, Solar & Power Grids", defaultProfessionId: "solar_installer", colorHex: "15803d" },
  science_laboratory_research: { categoryLabel: "Science & Laboratory Research", defaultProfessionId: "research_scientist", colorHex: "6d28d9" },
  aviation_aerospace_maritime: { categoryLabel: "Aviation, Aerospace & Maritime", defaultProfessionId: "aerospace_engineer", colorHex: "0369a1" },
  telecom_digital_infrastructure: { categoryLabel: "Telecom, Fiber & Electronics", defaultProfessionId: "telecom_engineer", colorHex: "0284c7" },
  veterans_military: { categoryLabel: "Defense & Mission Operations", defaultProfessionId: "veteran_ops", colorHex: "1e293b" },
  franchise_networks: { categoryLabel: "Operations & Business Scaling", defaultProfessionId: "operations_director", colorHex: "0f766e" },
}

export function buildFeedPostFromGlobalVideo(video: GlobalProfessionVideo, idx = 0): Post {
  const encMeta = GLOBAL_ENCLAVE_META[video.enclaveId] || GLOBAL_ENCLAVE_META.trades_construction
  const provMeta = GLOBAL_VIDEO_SOURCE_META[video.sourceProvider] || GLOBAL_VIDEO_SOURCE_META.dailymotion

  return {
    id: `global_vid_post_${video.id}`,
    isUserCreated: false,
    feedCategory: "for_you",
    feedSubCategory: video.categoryLabel,
    professionId: video.professionId,
    professionEnclave: video.enclaveId,
    isProfessionTiered: true,
    contentProvenance: video.sourceProvider === "youtube" ? "authorized_rss" : "public_api",
    sourceLabel: `${provMeta.icon} ${provMeta.shortLabel} · ${video.sourceLanguageLabel}`,
    author: {
      id: `global_creator_${video.sourceProvider}_${idx}`,
      name: video.creatorName,
      headline: video.creatorHeadline,
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
        video.creatorName
      )}&backgroundColor=${encMeta.colorHex}`,
      connectionDegree: "2nd",
    },
    timestamp: `${Math.max(1, (idx % 11) + 1)}h ago`,
    visibility: "Public",
    postType: "standard",
    content: `${provMeta.icon} ${video.title}\n\n${video.description}`,
    hashtags: video.hashtags,
    media: {
      type: "video",
      url: video.directVideoUrl || video.embedUrl || video.sourceVideoUrl,
      youtubeId: video.youtubeId,
      sourceProvider: video.sourceProvider,
      embedUrl: video.embedUrl,
      directVideoUrl: video.directVideoUrl,
      sourceVideoUrl: video.sourceVideoUrl,
      licenseLabel: video.licenseLabel,
      countryOrRegion: video.countryOrRegion,
      thumbnailUrl: video.thumbnailUrl,
      title: video.title,
      description: `${video.categoryLabel} · ${provMeta.label} (${video.sourceLanguageLabel})`,
      duration: video.duration,
      serialPlate: `CLN-${provMeta.shortLabel.slice(0, 4).toUpperCase()}-${video.sourceLanguage.toUpperCase()}`,
      brandName: provMeta.label,
      sourceLanguage: video.sourceLanguage,
      sourceLanguageLabel: video.sourceLanguageLabel,
      takeaways: [
        `Source: ${provMeta.label} (${video.creatorDomain})`,
        `Language & Region: ${video.sourceLanguageLabel} · ${video.countryOrRegion}`,
        `License: ${video.licenseLabel}`,
      ],
    },
    stats: {
      likesCount: 92 + ((idx * 19) % 340),
      commentsCount: 6 + ((idx * 5) % 28),
      repostsCount: 14 + ((idx * 7) % 52),
      reactionsBreakdown: {
        like: 55 + ((idx * 13) % 190),
        celebrate: 18 + ((idx * 3) % 45),
        support: 10 + ((idx * 2) % 30),
        love: 6 + ((idx * 2) % 25),
        insightful: 14 + ((idx * 4) % 40),
        funny: 0,
      },
    },
    userReaction: null,
    isSaved: false,
    comments: [],
  }
}
