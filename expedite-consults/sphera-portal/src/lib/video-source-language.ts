import { SKILLED_TRADES_LEARN_BY_DOING_LESSONS } from "./skilled-trades-learn-by-doing-data"
import { PROFESSION_LEARN_BY_DOING_LESSONS } from "./profession-learn-by-doing-lessons"

export interface VideoSourceLanguageInfo {
  sourceLanguage: string
  sourceLanguageLabel?: string
}

let cachedCatalogLangByYoutubeId: Map<string, VideoSourceLanguageInfo> | null = null

function getCatalogLangMap(): Map<string, VideoSourceLanguageInfo> {
  if (cachedCatalogLangByYoutubeId) return cachedCatalogLangByYoutubeId
  const map = new Map<string, VideoSourceLanguageInfo>()
  const addAll = (list: Array<{ youtubeId?: string; sourceLanguage?: string; sourceLanguageLabel?: string }>) => {
    for (const item of list) {
      const yt = String(item?.youtubeId || "").trim()
      const lang = String(item?.sourceLanguage || "").trim().toLowerCase()
      if (yt && lang && lang !== "en") {
        map.set(yt, {
          sourceLanguage: lang,
          sourceLanguageLabel: item.sourceLanguageLabel,
        })
      }
    }
  }
  addAll(SKILLED_TRADES_LEARN_BY_DOING_LESSONS)
  addAll(PROFESSION_LEARN_BY_DOING_LESSONS)
  cachedCatalogLangByYoutubeId = map
  return map
}

const LANG_LABEL_MAP: Record<string, string> = {
  en: "🇺🇸 English",
  es: "🇪🇸 Español",
  fr: "🇫🇷 Français",
  pt: "🇧🇷 Português",
  de: "🇩🇪 Deutsch",
  it: "🇮🇹 Italiano",
  ja: "🇯🇵 日本語",
  zh: "🇨🇳 中文",
  ko: "🇰🇷 한국어",
  ar: "🇸🇦 العربية",
  hi: "🇮🇳 हिन्दी",
  bn: "🇧🇩 বাংলা",
  ur: "🇵🇰 اردو",
  vi: "🇻🇳 Tiếng Việt",
  th: "🇹🇭 ไทย",
  id: "🇮🇩 Bahasa Indonesia",
  pl: "🇵🇱 Polski",
  sw: "🇹🇿 Kiswahili",
  ru: "🇷🇺 Русский",
  uk: "🇺🇦 Українська",
  tr: "🇹🇷 Türkçe",
  nl: "🇳🇱 Nederlands",
}

/**
 * Lightweight deterministic spoken-language detector for titles, descriptions, or transcript lines.
 * Returns a 2-letter ISO-639-1 code when strongly non-English, or null if English/ambiguous.
 */
export function detectNonEnglishLanguageFromText(sample: string): string | null {
  const raw = String(sample || "").trim()
  if (!raw) return null

  // Explicit script checks
  if (/[\u3040-\u30FF]/.test(raw)) return "ja"
  if (/[\uAC00-\uD7AF]/.test(raw)) return "ko"
  if (/[\u4E00-\u9FFF]/.test(raw)) return "zh"
  if (/[\u0980-\u09FF]/.test(raw)) return "bn"
  if (/[\u0E00-\u0E7F]/.test(raw)) return "th"
  if (/[\u0600-\u06FF]/.test(raw)) return "ar"
  if (/[\u0900-\u097F]/.test(raw)) return "hi"
  if (/[\u0400-\u04FF]/.test(raw)) return "ru"
  if (/[ăâđêôơưĂÂĐÊÔƠƯ]|[àáạảãấầẩẫậắằẳẵặéèẹẻẽếềểễệóòọỏõốồổỗộớờởỡợúùụủũứừửữựíìịỉĩýỳỵỷỹ]/.test(raw) && /\b(cách|của|trong|với|không|một|nghề|điện|mộc)\b/i.test(raw)) {
    return "vi"
  }

  // Explicit metadata markers in ConnectLn catalog descriptions / creator roles
  if (/🇪🇸|🇵🇪|🇲🇽|\bespañol\b|\bspanish-language\b|\bspanish\s+(hvac|carpentry|electrical|plumbing|training|lesson|tutorial|course)\b/i.test(raw)) {
    return "es"
  }
  if (/🇫🇷|\bfrançais\b|\bfrench\s+(woodworking|plumbing|carpentry|electrical|training|lesson|tutorial)\b/i.test(raw)) {
    return "fr"
  }
  if (/🇧🇷|\bportuguês\b|\bbrazilian portuguese\b/i.test(raw)) {
    return "pt"
  }
  if (/🇵🇱|\bpolski\b|\bpolish\s+(electrical|carpentry|training|lesson)\b/i.test(raw)) {
    return "pl"
  }
  if (/🇮🇹|\bitaliano\b|\bitalian\s+(painting|training|lesson)\b/i.test(raw)) {
    return "it"
  }
  if (/🇹🇿|\bkiswahili\b|\bswahili\s+(carpentry|vocational|training|lesson)\b/i.test(raw)) {
    return "sw"
  }

  // Strong Spanish natural-language text scoring (catches short & long Spanish titles/captions/transcripts)
  const lower = raw.toLowerCase()
  let esHits = 0
  if (/[¿¡ñ]/.test(lower)) esHits += 2
  const esMatches = lower.match(
    /\b(cómo|como|para|con|los|las|una|uno|del|que|por|pero|esta|este|esto|aquí|aqui|vamos|hacer|usar|escuadra|carpintería|electricidad|eléctrico|electrico|refrigeración|instalación|medida|corte|paso|siguiente|herramienta|circuito|voltaje|compresor|tubería|madera|taller|curso|aprende|tutorial|hola|amigos|bienvenidos|mecánica|soldadura|salud|derecho|cocina|ingeniería|arquitectura)\b/g
  )
  if (esMatches) esHits += esMatches.length
  if (esHits >= 2 && (/[áéíóúñ¿¡]/.test(lower) || esHits >= 3)) return "es"

  // Strong French text scoring (catches short medical/tech/craft French titles like "Implant d'ostéosynthèse pour le traitement des fractures")
  let frHits = 0
  if (/\b(d'|l'|qu'|c'|n')[a-zàâçéèêëîïôûùüÿœ]/i.test(lower)) frHits += 2
  const frMatches = lower.match(
    /\b(bonjour|avec|pour|dans|les|des|une|comment|faire|bois|menuiserie|plomberie|cuivre|assemblage|vous|nous|cette|sont|très|bien|étape|outil|traitement|fractures|appliquer|ouvrir|télécharger|installer|fonctionnent|ressources|électricité|cours|formation|chantier|soudure|usinage|ingénierie|médecine|anatomie|cuisine|droit|architecture|moyen|humérus|ostéosynthèse|le|la|du)\b/g
  )
  if (frMatches) frHits += frMatches.length
  if (frHits >= 3 && (/[àâçéèêëîïôûùüœ]|(d'|l')/.test(lower) || frHits >= 4)) return "fr"

  // Strong German text scoring (catches short German titles like "Austausch Lenkstockschalter für die Hupe", "Was ich mit KI mache")
  let deHits = 0
  if (/ß/.test(lower)) deHits += 2
  const deMatches = lower.match(
    /\b(und|der|die|das|mit|für|wie|man|hier|wir|einen|einem|nicht|wird|werden|werkzeug|holz|winkel|schritt|willkommen|austausch|mache|ich|was|anleitung|elektrotechnik|tischlerei|handwerk|maschinenbau|schweißen|schweisstechnik|medizin|pflege|physik|chemie|hupe|lenkstockschalter|photovoltaik|energietechnik|informatik|programmieren)\b/g
  )
  if (deMatches) deHits += deMatches.length
  if (deHits >= 2 && (/[äöüß]/.test(lower) || deHits >= 3)) return "de"

  // Strong Portuguese text scoring
  let ptHits = 0
  if (/[ãõç]/.test(lower)) ptHits += 2
  const ptMatches = lower.match(
    /\b(você|voce|para|como|fazer|com|uma|marcenaria|madeira|ferramentas|olá|ola|aqui|vamos|isso|também|tambem|muito|passo|corte|elétrica|eletrica|soldagem|usinagem|mecânica|engenharia|aula|obra|hidráulica|enfermagem|saúde|gastronomia)\b/g
  )
  if (ptMatches) ptHits += ptMatches.length
  if (ptHits >= 2 && (/[ãõçáéíóú]/.test(lower) || ptHits >= 3)) return "pt"

  // Strong Polish text scoring
  let plHits = 0
  if (/[ąćęłńóśźż]/.test(lower)) plHits += 2
  const plMatches = lower.match(
    /\b(jak|podłączyć|rozdzielnię|elektryczną|elektryka|stolarstwo|hydraulika|spawanie|obróbka|poradnik|budowa|programowanie|mechanika|samochodowa|inżynieria|kurs|krok)\b/g
  )
  if (plMatches) plHits += plMatches.length
  if (plHits >= 2) return "pl"

  // Strong Italian text scoring
  const itMatches = lower.match(
    /\b(falegnameria|ingegneria|elettricista|idraulica|meccanica|infermieristica|cucina|italiana|architettura|restauro|agricoltura|corso|lezione|come|fare|degli|della|delle|nella|nel|sono|per|con)\b/g
  )
  if (itMatches && itMatches.length >= 3) return "it"

  // Strong Dutch text scoring
  const nlMatches = lower.match(
    /\b(timmerwerk|houtbewerking|elektrotechniek|zonnepanelen|energietransitie|geneeskunde|verpleegkunde|programmeren|techniek|bouw|hoe|voor|van|een|met|het|maken|uitleg)\b/g
  )
  if (nlMatches && nlMatches.length >= 3) return "nl"

  // Strong Turkish text scoring
  let trHits = 0
  if (/[ğşışçöü]/.test(lower) && /[ğşı]/.test(lower)) trHits += 2
  const trMatches = lower.match(
    /\b(marangozluk|ahşap|elektrik|tesisat|inşaat|mühendislik|eğitim|yazılım|programlama|kaynak|tamir|nasıl|yapılır|hemşirelik|sağlık)\b/g
  )
  if (trMatches) trHits += trMatches.length
  if (trHits >= 2) return "tr"

  return null
}

/**
 * Resolves the true spoken source language of any video by checking:
 * 1. Explicit non-English `sourceLanguage` prop
 * 2. Known ConnectLn video catalog metadata by `youtubeId`
 * 3. Deterministic text/metadata language detection on title, description, and speakerRole
 */
export function inferVideoSourceLanguage(params: {
  youtubeId?: string
  explicitSourceLanguage?: string
  explicitSourceLanguageLabel?: string
  title?: string
  description?: string
  speakerRole?: string
}): VideoSourceLanguageInfo {
  const explicit = String(params.explicitSourceLanguage || "").trim().toLowerCase().split("-")[0]
  if (explicit && explicit !== "en") {
    return {
      sourceLanguage: explicit,
      sourceLanguageLabel: params.explicitSourceLanguageLabel || LANG_LABEL_MAP[explicit],
    }
  }

  const yt = String(params.youtubeId || "").trim()
  if (yt) {
    const fromCatalog = getCatalogLangMap().get(yt)
    if (fromCatalog) {
      return fromCatalog
    }
  }

  const combinedText = [params.speakerRole || "", params.title || "", params.description || ""].join(" ")
  const inferred = detectNonEnglishLanguageFromText(combinedText)
  if (inferred && inferred !== "en") {
    return {
      sourceLanguage: inferred,
      sourceLanguageLabel: LANG_LABEL_MAP[inferred],
    }
  }

  return {
    sourceLanguage: "en",
    sourceLanguageLabel: params.explicitSourceLanguageLabel,
  }
}
