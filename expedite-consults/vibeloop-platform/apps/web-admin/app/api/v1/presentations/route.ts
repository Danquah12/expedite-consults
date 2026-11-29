import { NextRequest, NextResponse } from 'next/server';
import {
  AnnotationStroke,
  deleteEducationDeck,
  deleteEducationMaterial,
  ensureSessionAccount,
  getEducationDeckById,
  getLiveRoomPresentation,
  listEducationDecks,
  listEducationMaterials,
  LiveRoomPresentationState,
  randomUUID,
  readDbAsync,
  saveEducationDeck,
  saveEducationMaterial,
  saveLiveRoomPresentation,
  SESSION_COOKIE_NAME,
  SlideItem,
  SlideThemeId,
  StoredEducationMaterial,
  StoredSlideDeck,
  verifySessionToken,
} from '@/lib/server-db';

export const dynamic = 'force-dynamic';

const VALID_THEMES: SlideThemeId[] = [
  'expedite_dark',
  'academic_slate',
  'clean_white',
  'chalkboard',
];

function sanitizeSlides(rawSlides: any[]): SlideItem[] {
  if (!Array.isArray(rawSlides)) return [];
  return rawSlides.slice(0, 160).map((s, idx) => ({
    id: String(s?.id || `slide-${idx + 1}`),
    index: idx,
    kind:
      s?.kind === 'image' || s?.kind === 'whiteboard' || s?.kind === 'composed'
        ? s.kind
        : s?.imageUrl
        ? 'image'
        : 'composed',
    title: String(s?.title || `Slide ${idx + 1}`).slice(0, 140),
    subtitle: s?.subtitle ? String(s.subtitle).slice(0, 220) : undefined,
    badge: s?.badge ? String(s.badge).slice(0, 48) : undefined,
    bullets: Array.isArray(s?.bullets)
      ? s.bullets.map((b: any) => String(b || '').trim().slice(0, 280)).filter(Boolean).slice(0, 10)
      : [],
    notes: s?.notes ? String(s.notes).slice(0, 2000) : '',
    imageUrl: s?.imageUrl ? String(s.imageUrl) : null,
    codeOrFormula: s?.codeOrFormula ? String(s.codeOrFormula).slice(0, 1200) : undefined,
  }));
}

export async function GET(req: NextRequest) {
  const roomId = String(req.nextUrl.searchParams.get('roomId') || '').trim();
  const deckId = String(req.nextUrl.searchParams.get('deckId') || '').trim();

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);

  if (deckId) {
    const deck = await getEducationDeckById(deckId);
    return NextResponse.json({ deck });
  }

  const [presentation, roomDecks, ownerDecks, materials] = await Promise.all([
    roomId ? getLiveRoomPresentation(roomId) : Promise.resolve(null),
    roomId ? listEducationDecks({ roomId, limit: 20 }) : Promise.resolve([]),
    session?.sub ? listEducationDecks({ ownerId: session.sub, limit: 20 }) : Promise.resolve([]),
    roomId ? listEducationMaterials(roomId) : Promise.resolve([]),
  ]);

  const seenIds = new Set<string>();
  const decks: StoredSlideDeck[] = [];
  for (const d of [...roomDecks, ...ownerDecks]) {
    if (d && !seenIds.has(d.id)) {
      seenIds.add(d.id);
      decks.push(d);
    }
  }

  return NextResponse.json({
    presentation,
    decks,
    materials,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || '');

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  let actorId: string | null = session?.sub || null;
  let actorName = String(body.actorName || session?.displayName || session?.username || '').trim();
  if (session && !actorName) {
    try {
      const db = await readDbAsync();
      const ensured = ensureSessionAccount(db, session);
      if (ensured) {
        actorId = ensured.user.id;
        actorName = ensured.profile.displayName || `@${ensured.profile.username}`;
      }
    } catch {}
  }
  if (!actorName) actorName = 'Presenter';

  if (action === 'save_deck') {
    const nowIso = new Date().toISOString();
    const slides = sanitizeSlides(body.slides);
    if (slides.length === 0) {
      return NextResponse.json(
        { error: 'Please include at least one slide in the presentation deck.' },
        { status: 400 }
      );
    }
    const roomId = body.roomId ? String(body.roomId).trim().slice(0, 64) : null;
    const theme: SlideThemeId = VALID_THEMES.includes(body.theme) ? body.theme : 'expedite_dark';
    const deckId = String(body.id || `deck-${randomUUID().slice(0, 10)}`);

    const deck: StoredSlideDeck = {
      id: deckId,
      roomId,
      ownerId: actorId,
      ownerName: actorName.slice(0, 64),
      title: String(body.title || 'Untitled Presentation Deck').trim().slice(0, 120),
      sourceKind: ['pdf', 'pptx', 'images', 'builder'].includes(body.sourceKind)
        ? body.sourceKind
        : 'builder',
      sourceFileUrl: body.sourceFileUrl ? String(body.sourceFileUrl) : null,
      sourceFileName: body.sourceFileName ? String(body.sourceFileName).slice(0, 140) : null,
      allowDownload: body.allowDownload !== false,
      theme,
      slides,
      createdAt: body.createdAt ? String(body.createdAt) : nowIso,
      updatedAt: nowIso,
    };

    await saveEducationDeck(deck);

    let addedMaterial: StoredEducationMaterial | null = null;
    if (roomId && body.shareAsHandout && deck.sourceFileUrl) {
      addedMaterial = {
        id: `mat-${randomUUID().slice(0, 10)}`,
        roomId,
        ownerId: actorId,
        uploadedBy: actorName.slice(0, 64),
        title: deck.title,
        description: `${slides.length}-slide presentation deck (${deck.sourceKind.toUpperCase()})`,
        category: 'slide_deck',
        fileUrl: deck.sourceFileUrl,
        fileName: deck.sourceFileName || `${deck.title}.${deck.sourceKind === 'pptx' ? 'pptx' : 'pdf'}`,
        mimeType:
          deck.sourceKind === 'pptx'
            ? 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
            : 'application/pdf',
        sizeBytes: Number(body.sourceFileSize || 0),
        createdAt: nowIso,
      };
      await saveEducationMaterial(addedMaterial);
    }

    let presentation: LiveRoomPresentationState | null = null;
    if (roomId && body.activateInRoom !== false) {
      const existing = await getLiveRoomPresentation(roomId);
      presentation = {
        roomId,
        presentingActive: Boolean(body.presentingActive ?? true),
        allowGuestPresent: existing?.allowGuestPresent ?? true,
        presenterRole: body.presenterRole === 'guest' ? 'guest' : 'host',
        presenterName: actorName.slice(0, 64),
        activeDeck: deck,
        currentSlideIndex: 0,
        slideLayoutMode:
          body.slideLayoutMode === 'slide_cinema'
            ? 'slide_cinema'
            : body.slideLayoutMode === 'slide_fullscreen'
            ? 'slide_fullscreen'
            : body.slideLayoutMode === 'screen_news_desk'
            ? 'screen_news_desk'
            : 'slide_cinema',
        viewFitMode:
          body.viewFitMode === 'fit_width' || body.viewFitMode === 'contain'
            ? body.viewFitMode
            : 'auto',
        zoom: 1,
        panX: 0.5,
        panY: 0,
        strokesBySlide: {},
        updatedAt: nowIso,
      };
      await saveLiveRoomPresentation(presentation);
    }

    return NextResponse.json({
      saved: true,
      deck,
      material: addedMaterial,
      presentation,
    });
  }

  if (action === 'attach_deck_to_room') {
    const roomId = String(body.roomId || '').trim().slice(0, 64);
    const deckId = String(body.deckId || '').trim();
    if (!roomId || !deckId) {
      return NextResponse.json({ error: 'Missing roomId or deckId.' }, { status: 400 });
    }
    const deck = await getEducationDeckById(deckId);
    if (!deck) {
      return NextResponse.json({ error: 'Deck not found.' }, { status: 404 });
    }
    const updatedDeck: StoredSlideDeck = {
      ...deck,
      roomId,
      updatedAt: new Date().toISOString(),
    };
    await saveEducationDeck(updatedDeck);

    if (updatedDeck.allowDownload && updatedDeck.sourceFileUrl) {
      const existingMats = await listEducationMaterials(roomId);
      if (!existingMats.some((m) => m.fileUrl === updatedDeck.sourceFileUrl)) {
        await saveEducationMaterial({
          id: `mat-${randomUUID().slice(0, 10)}`,
          roomId,
          ownerId: actorId,
          uploadedBy: updatedDeck.ownerName || actorName,
          title: updatedDeck.title,
          description: `${updatedDeck.slides.length}-slide deck handout`,
          category: 'slide_deck',
          fileUrl: updatedDeck.sourceFileUrl,
          fileName: updatedDeck.sourceFileName || `${updatedDeck.title}.pdf`,
          mimeType: 'application/octet-stream',
          sizeBytes: 0,
          createdAt: new Date().toISOString(),
        });
      }
    }

    const presentation: LiveRoomPresentationState = {
      roomId,
      presentingActive: body.presentingActive !== false,
      allowGuestPresent: true,
      presenterRole: 'host',
      presenterName: updatedDeck.ownerName || actorName,
      activeDeck: updatedDeck,
      currentSlideIndex: 0,
      slideLayoutMode:
        body.slideLayoutMode === 'slide_cinema'
          ? 'slide_cinema'
          : body.slideLayoutMode === 'slide_fullscreen'
          ? 'slide_fullscreen'
          : body.slideLayoutMode === 'screen_news_desk'
          ? 'screen_news_desk'
          : 'slide_cinema',
      viewFitMode: 'auto',
      zoom: 1,
      panX: 0.5,
      panY: 0,
      strokesBySlide: {},
      updatedAt: new Date().toISOString(),
    };
    await saveLiveRoomPresentation(presentation);

    return NextResponse.json({ ok: true, deck: updatedDeck, presentation });
  }

  if (action === 'sync_stage') {
    const roomId = String(body.roomId || '').trim().slice(0, 64);
    if (!roomId) {
      return NextResponse.json({ error: 'Missing roomId.' }, { status: 400 });
    }
    const existing = await getLiveRoomPresentation(roomId);
    const strokesBySlide: Record<number, AnnotationStroke[]> =
      body.strokesBySlide && typeof body.strokesBySlide === 'object'
        ? body.strokesBySlide
        : existing?.strokesBySlide || {};

    const nextState: LiveRoomPresentationState = {
      roomId,
      presentingActive:
        typeof body.presentingActive === 'boolean'
          ? body.presentingActive
          : existing?.presentingActive ?? false,
      allowGuestPresent:
        typeof body.allowGuestPresent === 'boolean'
          ? body.allowGuestPresent
          : existing?.allowGuestPresent ?? true,
      presenterRole:
        body.presenterRole === 'guest'
          ? 'guest'
          : body.presenterRole === 'host'
          ? 'host'
          : existing?.presenterRole || 'host',
      presenterName: String(body.presenterName || existing?.presenterName || actorName).slice(0, 64),
      activeDeck:
        body.activeDeck !== undefined ? body.activeDeck : existing?.activeDeck || null,
      currentSlideIndex: Math.max(0, Number(body.currentSlideIndex ?? existing?.currentSlideIndex ?? 0)),
      slideLayoutMode:
        body.slideLayoutMode === 'slide_cinema'
          ? 'slide_cinema'
          : body.slideLayoutMode === 'slide_fullscreen'
          ? 'slide_fullscreen'
          : body.slideLayoutMode === 'screen_news_desk'
          ? 'screen_news_desk'
          : existing?.slideLayoutMode || 'slide_cinema',
      viewFitMode:
        body.viewFitMode === 'fit_width' ||
        body.viewFitMode === 'contain' ||
        body.viewFitMode === 'auto'
          ? body.viewFitMode
          : existing?.viewFitMode || 'auto',
      zoom: Math.max(1, Math.min(3.5, Number(body.zoom ?? existing?.zoom ?? 1) || 1)),
      panX: Math.max(0, Math.min(1, Number(body.panX ?? existing?.panX ?? 0.5))),
      panY: Math.max(0, Math.min(1, Number(body.panY ?? existing?.panY ?? 0))),
      strokesBySlide,
      updatedAt: new Date().toISOString(),
    };

    await saveLiveRoomPresentation(nextState);
    return NextResponse.json({ ok: true, presentation: nextState });
  }

  if (action === 'add_material') {
    const roomId = String(body.roomId || '').trim().slice(0, 64);
    const fileUrl = String(body.fileUrl || '').trim();
    if (!roomId || !fileUrl) {
      return NextResponse.json(
        { error: 'Please provide a roomId and file or resource URL.' },
        { status: 400 }
      );
    }
    const mat: StoredEducationMaterial = {
      id: `mat-${randomUUID().slice(0, 10)}`,
      roomId,
      ownerId: actorId,
      uploadedBy: actorName.slice(0, 64),
      title: String(body.title || body.fileName || 'Course Material').trim().slice(0, 120),
      description: body.description ? String(body.description).trim().slice(0, 240) : '',
      category: [
        'slide_deck',
        'study_guide',
        'worksheet',
        'dataset',
        'reference_link',
      ].includes(body.category)
        ? body.category
        : 'study_guide',
      fileUrl,
      fileName: String(body.fileName || 'material').slice(0, 140),
      mimeType: String(body.mimeType || 'application/octet-stream').slice(0, 100),
      sizeBytes: Math.max(0, Number(body.sizeBytes || 0)),
      createdAt: new Date().toISOString(),
    };
    await saveEducationMaterial(mat);
    const materials = await listEducationMaterials(roomId);
    return NextResponse.json({ added: true, material: mat, materials });
  }

  if (action === 'delete_material') {
    const roomId = String(body.roomId || '').trim().slice(0, 64);
    const materialId = String(body.materialId || '').trim();
    await deleteEducationMaterial(materialId);
    const materials = roomId ? await listEducationMaterials(roomId) : [];
    return NextResponse.json({ deleted: true, materials });
  }

  if (action === 'delete_deck') {
    const deckId = String(body.deckId || '').trim();
    await deleteEducationDeck(deckId);
    return NextResponse.json({ deleted: true });
  }

  return NextResponse.json({ error: `Unknown presentation action: ${action}` }, { status: 400 });
}
