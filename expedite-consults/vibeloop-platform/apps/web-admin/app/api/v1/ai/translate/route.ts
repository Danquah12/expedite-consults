import { NextRequest, NextResponse } from 'next/server';
import { generateTimedCaptions } from '@vibeloop/shared';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/server-db';
import { TRANSLATION_LANGUAGES } from '@/lib/video-effects';

const PHRASE_GLOSSARY: Record<string, Record<string, string>> = {
  es: {
    hello: 'hola',
    welcome: 'bienvenido',
    watch: 'mira',
    creator: 'creador',
    creators: 'creadores',
    video: 'video',
    today: 'hoy',
    tips: 'consejos',
    tip: 'consejo',
    design: 'diseño',
    studio: 'estudio',
    live: 'en vivo',
    new: 'nuevo',
    how: 'cómo',
    make: 'hacer',
    build: 'construir',
    fast: 'rápido',
    step: 'paso',
    steps: 'pasos',
    thank: 'gracias',
    thanks: 'gracias',
    follow: 'sigue',
    share: 'comparte',
    shot: 'grabado',
    on: 'en',
  },
  fr: {
    hello: 'bonjour',
    welcome: 'bienvenue',
    watch: 'regardez',
    creator: 'créateur',
    creators: 'créateurs',
    video: 'vidéo',
    today: "aujourd'hui",
    tips: 'astuces',
    tip: 'astuce',
    design: 'design',
    studio: 'studio',
    live: 'en direct',
    new: 'nouveau',
    how: 'comment',
    make: 'créer',
    build: 'construire',
    fast: 'rapide',
    step: 'étape',
    steps: 'étapes',
    thank: 'merci',
    thanks: 'merci',
    follow: 'suivez',
    share: 'partagez',
    shot: 'filmé',
    on: 'sur',
  },
  pt: {
    hello: 'olá',
    welcome: 'bem-vindo',
    watch: 'assista',
    creator: 'criador',
    creators: 'criadores',
    video: 'vídeo',
    today: 'hoje',
    tips: 'dicas',
    design: 'design',
    live: 'ao vivo',
    new: 'novo',
    how: 'como',
    build: 'construir',
    step: 'passo',
    thanks: 'obrigado',
    follow: 'siga',
    share: 'compartilhe',
    shot: 'gravado',
    on: 'no',
  },
  de: {
    hello: 'hallo',
    welcome: 'willkommen',
    watch: 'schau',
    creator: 'Creator',
    video: 'Video',
    today: 'heute',
    tips: 'Tipps',
    live: 'live',
    new: 'neu',
    how: 'wie',
    build: 'bauen',
    step: 'Schritt',
    thanks: 'danke',
    follow: 'folgen',
    shot: 'aufgenommen',
    on: 'auf',
  },
  sw: {
    hello: 'habari',
    welcome: 'karibu',
    watch: 'tazama',
    creator: 'mbunifu',
    video: 'video',
    today: 'leo',
    tips: 'vidokezo',
    new: 'mpya',
    how: 'jinsi',
    step: 'hatua',
    thanks: 'asante',
    follow: 'fuata',
    shot: 'imerekodiwa',
    on: 'kwenye',
  },
  ak: {
    hello: 'akwaaba',
    welcome: 'akwaaba',
    watch: 'hwɛ',
    today: 'ɛnnɛ',
    new: 'foforɔ',
    thanks: 'medaase',
    thank: 'medaase',
    good: 'ɛyɛ',
  },
  ar: {
    hello: 'مرحباً',
    welcome: 'أهلاً',
    watch: 'شاهد',
    video: 'فيديو',
    today: 'اليوم',
    new: 'جديد',
    thanks: 'شكراً',
    live: 'مباشر',
  },
  ja: {
    hello: 'こんにちは',
    welcome: 'ようこそ',
    watch: '見て',
    video: '動画',
    today: '今日',
    new: '新しい',
    thanks: 'ありがとう',
    live: 'ライブ',
  },
};

const LANG_PREFIX: Record<string, string> = {
  es: 'ES',
  fr: 'FR',
  pt: 'PT',
  de: 'DE',
  sw: 'SW',
  ak: 'AK',
  ar: 'AR',
  ja: 'JA',
};

function fallbackTranslateLine(line: string, lang: string): string {
  const dict = PHRASE_GLOSSARY[lang] || {};
  let changed = 0;
  const converted = line.replace(/\b([A-Za-z']+)\b/g, (word) => {
    const low = word.toLowerCase();
    const mapped = dict[low];
    if (!mapped) return word;
    changed++;
    return word[0] === word[0].toUpperCase()
      ? mapped.charAt(0).toUpperCase() + mapped.slice(1)
      : mapped;
  });
  if (changed > 0) return converted;
  return `[${LANG_PREFIX[lang] || lang.toUpperCase()}] ${line}`;
}

export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const targetLang = String(body.targetLang || 'es').toLowerCase();
  const langInfo = TRANSLATION_LANGUAGES.find((l) => l.code === targetLang) || TRANSLATION_LANGUAGES[0];
  const durationSec = Math.max(1, Math.min(14400, Number(body.durationSec || 15)));
  const rawTranscript = String(body.transcript || body.caption || 'Watch on VibeLoop').trim().slice(0, 1200);

  const sourceCues: Array<{ startSec: number; endSec: number; text: string }> =
    Array.isArray(body.captions) && body.captions.length > 0
      ? body.captions
          .filter((c: any) => c && String(c.text || '').trim())
          .slice(0, 80)
          .map((c: any) => ({
            startSec: Math.max(0, Number(c.startSec || 0)),
            endSec: Math.max(0.5, Number(c.endSec || durationSec)),
            text: String(c.text).trim().slice(0, 140),
          }))
      : generateTimedCaptions(rawTranscript, durationSec);

  const apiKey = process.env.OPENAI_API_KEY;
  if (apiKey) {
    try {
      const promptLines = sourceCues.map((c, idx) => `${idx + 1}. ${c.text}`).join('\n');
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content: `Translate numbered video subtitle lines naturally into ${langInfo.label}. Return JSON: {"lines": ["..."]} with exact same array length.`,
            },
            { role: 'user', content: promptLines },
          ],
        }),
      });
      if (r.ok) {
        const j = await r.json();
        const parsed = JSON.parse(j.choices?.[0]?.message?.content || '{}');
        if (Array.isArray(parsed.lines) && parsed.lines.length === sourceCues.length) {
          const translatedCaptions = sourceCues.map((c, idx) => ({
            startSec: c.startSec,
            endSec: c.endSec,
            text: String(parsed.lines[idx] || c.text).slice(0, 160),
          }));
          return NextResponse.json({
            language: langInfo.code,
            languageLabel: langInfo.label,
            speechLang: langInfo.speechLang,
            provider: 'llm',
            translatedCaptions,
            fullText: translatedCaptions.map((c) => c.text).join(' '),
          });
        }
      }
    } catch {}
  }

  const translatedCaptions = sourceCues.map((c) => ({
    startSec: c.startSec,
    endSec: c.endSec,
    text: fallbackTranslateLine(c.text, langInfo.code),
  }));

  return NextResponse.json({
    language: langInfo.code,
    languageLabel: langInfo.label,
    speechLang: langInfo.speechLang,
    provider: 'glossary_fallback',
    translatedCaptions,
    fullText: translatedCaptions.map((c) => c.text).join(' '),
  });
}
