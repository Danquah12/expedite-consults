import { NextResponse } from 'next/server';
import {
  PLAYBACK_SPEED_OPTIONS,
  serializeEffectsCatalog,
  STICKER_CATALOG,
  TRANSLATION_LANGUAGES,
} from '@/lib/video-effects';

export async function GET() {
  return NextResponse.json({
    catalogVersion: '1.0.0',
    effects: serializeEffectsCatalog(),
    stickers: STICKER_CATALOG,
    playbackSpeeds: PLAYBACK_SPEED_OPTIONS,
    translationLanguages: TRANSLATION_LANGUAGES,
  });
}
