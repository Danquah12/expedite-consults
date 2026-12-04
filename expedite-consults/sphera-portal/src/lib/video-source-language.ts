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

  // Strong Spanish natural-language text scoring (catches raw Spanish captions/titles/transcripts!)
  const lower = raw.toLowerCase()
  let esHits = 0
  if (/[¿¡ñ]/.test(lower)) esHits += 2
  const esMatches = lower.match(
    /\b(cómo|como|para|con|los|las|una|uno|del|que|por|pero|esta|este|esto|aquí|aqui|vamos|hacer|usar|escuadra|carpintería|electricidad|refrigeración|instalación|medida|corte|paso|siguiente|herramienta|circuito|voltaje|compresor|tubería|madera|taller|curso|aprende|tutorial|hola|amigos|bienvenidos)\b/g
  )
  if (esMatches) esHits += esMatches.length
  if (esHits >= 4) return "es"

  // Strong French text scoring
  const frMatches = lower.match(
    /\b(bonjour|avec|pour|dans|les|des|une|comment|faire|bois|menuiserie|plomberie|cuivre|assemblage|vous|nous|cette|sont|très|bien|étape|outil)\b/g
  )
  if (frMatches && frMatches.length >= 4) return "fr"

  // Strong Portuguese text scoring
  const ptMatches = lower.match(
    /\b(você|voce|para|como|fazer|com|uma|marcenaria|madeira|ferramentas|olá|ola|aqui|vamos|isso|também|tambem|muito|passo|corte)\b/g
  )
  if (ptMatches && ptMatches.length >= 4) return "pt"

  // Strong German text scoring
  const deMatches = lower.match(
    /\b(und|der|die|das|mit|für|wie|man|hier|wir|einen|einem|nicht|wird|werden|werkzeug|holz|winkel|schritt|willkommen)\b/g
  )
  if (deMatches && deMatches.length >= 5) return "de"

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
