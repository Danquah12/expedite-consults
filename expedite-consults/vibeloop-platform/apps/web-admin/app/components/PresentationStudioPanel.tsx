'use client';

import React, { useEffect, useRef, useState } from 'react';
import type {
  AnnotationStroke,
  LiveRoomPresentationState,
  SlideItem,
  SlideThemeId,
  StoredEducationMaterial,
  StoredSlideDeck,
} from '@/lib/server-db';
import {
  type ComputedSlideDocRect,
  drawSlideWithAnnotations,
  ensureHighDpiPdfSlideCanvas,
  type LaserPointerState,
  parseImageFilesToSlides,
  parsePdfFileToSlides,
  parsePptxFileToSlides,
  STARTER_EDUCATION_TEMPLATES,
  uploadPresentationAsset,
} from '@/lib/presentation-engine';

export interface PresentationStudioPanelProps {
  roomId: string;
  role: 'host' | 'guest' | 'viewer';
  actorName: string;
  presentation: LiveRoomPresentationState;
  savedDecks: StoredSlideDeck[];
  materials: StoredEducationMaterial[];
  laser: LaserPointerState | null;
  onUpdatePresentation: (
    next: LiveRoomPresentationState,
    opts?: {
      persistServer?: boolean;
      switchRoomLayout?: 'slide_cinema' | 'slide_fullscreen' | 'screen_news_desk' | 'panel_grid';
    }
  ) => void;
  onLaserMove: (laser: LaserPointerState | null) => void;
  onDeckSaved: (deck: StoredSlideDeck, addedMaterial?: StoredEducationMaterial | null) => void;
  onMaterialsChange: (next: StoredEducationMaterial[]) => void;
  onNotify?: (msg: string) => void;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function PresentationStudioPanel({
  roomId,
  role,
  actorName,
  presentation,
  savedDecks,
  materials,
  laser,
  onUpdatePresentation,
  onLaserMove,
  onDeckSaved,
  onMaterialsChange,
  onNotify,
}: PresentationStudioPanelProps) {
  const canPresent =
    role === 'host' || (role === 'guest' && presentation.allowGuestPresent !== false);

  const [activeTab, setActiveTab] = useState<'slides' | 'materials'>(
    canPresent ? 'slides' : 'materials'
  );
  const [busyStatus, setBusyStatus] = useState<string | null>(null);
  const [shareDeckAsHandout, setShareDeckAsHandout] = useState(true);

  // Annotation Tool State
  const [drawTool, setDrawTool] = useState<'none' | 'laser' | 'pen' | 'highlighter'>('laser');
  const [inkColor, setInkColor] = useState('#FACC15');

  // Slide Builder / Inline Slide Editor Drawer
  const [showBuilder, setShowBuilder] = useState(false);
  const [builderDeckTitle, setBuilderDeckTitle] = useState('Course Lecture & Presentation');
  const [builderTheme, setBuilderTheme] = useState<SlideThemeId>('expedite_dark');
  const [editSlideTitle, setEditSlideTitle] = useState('');
  const [editSlideSubtitle, setEditSlideSubtitle] = useState('');
  const [editSlideBullets, setEditSlideBullets] = useState('');
  const [editSlideCode, setEditSlideCode] = useState('');
  const [editSlideNotes, setEditSlideNotes] = useState('');

  // Education Material Upload Form
  const [showAddMaterial, setShowAddMaterial] = useState(false);
  const [matTitle, setMatTitle] = useState('');
  const [matDesc, setMatDesc] = useState('');
  const [matCategory, setMatCategory] =
    useState<StoredEducationMaterial['category']>('study_guide');
  const [matExternalUrl, setMatExternalUrl] = useState('');

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const slideImagesCacheRef = useRef<Record<string, HTMLImageElement>>({});
  const lastPreviewDocRectRef = useRef<ComputedSlideDocRect | null>(null);
  const [hiDpiTick, setHiDpiTick] = useState(0);
  const activeStrokeRef = useRef<AnnotationStroke | null>(null);
  const lastLaserSentRef = useRef<number>(0);

  const activeDeck = presentation.activeDeck;
  const slides = activeDeck?.slides || [];
  const curIdx = Math.max(0, Math.min(Math.max(0, slides.length - 1), presentation.currentSlideIndex || 0));
  const curSlide: SlideItem | null = slides[curIdx] || null;
  const curStrokes = presentation.strokesBySlide?.[curIdx] || [];
  const curZoom = Math.max(1, Math.min(3.5, Number(presentation.zoom || 1) || 1));
  const curPanY = Math.max(0, Math.min(1, Number(presentation.panY ?? 0)));
  const curPanX = Math.max(0, Math.min(1, Number(presentation.panX ?? 0.5)));
  const curFitMode = presentation.viewFitMode || 'auto';

  useEffect(() => {
    if (!canPresent && activeTab === 'slides' && !activeDeck) {
      setActiveTab('materials');
    }
  }, [canPresent, activeTab, activeDeck]);

  // Preload current & adjacent slide images + High-DPI vector PDF pages so transitions are instant & razor-sharp
  useEffect(() => {
    if (!activeDeck) return;
    const indicesToPreload = [curIdx, curIdx + 1, curIdx - 1, curIdx + 2].filter(
      (i) => i >= 0 && i < activeDeck.slides.length
    );
    for (const idx of indicesToPreload) {
      const u = activeDeck.slides[idx]?.imageUrl;
      if (u && !slideImagesCacheRef.current[u]) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = u;
        slideImagesCacheRef.current[u] = img;
      }
      if (activeDeck.sourceKind === 'pdf' && activeDeck.sourceFileUrl && (idx === curIdx || idx === curIdx + 1)) {
        ensureHighDpiPdfSlideCanvas(activeDeck, idx, () => setHiDpiTick((v) => v + 1));
      }
    }
  }, [activeDeck, curIdx]);

  // Render Interactive Presenter Slide Surface (1280x720 crisp 16:9 HD)
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !activeDeck || !curSlide) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const paint = () => {
      const img = curSlide.imageUrl ? slideImagesCacheRef.current[curSlide.imageUrl] || null : null;
      const strokesToDraw = activeStrokeRef.current
        ? [...curStrokes, activeStrokeRef.current]
        : curStrokes;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      lastPreviewDocRectRef.current = drawSlideWithAnnotations(
        ctx,
        { x: 0, y: 0, width: canvas.width, height: canvas.height },
        activeDeck,
        curIdx,
        img,
        strokesToDraw,
        laser,
        {
          viewFitMode: curFitMode,
          zoom: curZoom,
          panX: curPanX,
          panY: curPanY,
        }
      );
    };

    paint();
    const imgEl = curSlide.imageUrl ? slideImagesCacheRef.current[curSlide.imageUrl] : null;
    if (imgEl && !imgEl.complete) {
      imgEl.onload = () => paint();
    }
    if (laser?.active) {
      raf = requestAnimationFrame(paint);
    }
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [activeDeck, curSlide, curIdx, curStrokes, laser, curFitMode, curZoom, curPanX, curPanY, hiDpiTick]);

  const persistAndPublishDeck = async (params: {
    title: string;
    sourceKind: StoredSlideDeck['sourceKind'];
    slides: SlideItem[];
    theme?: SlideThemeId;
    sourceFileUrl?: string | null;
    sourceFileName?: string | null;
    sourceFileSize?: number;
  }) => {
    setBusyStatus('Activating slide deck on live studio stage...');
    try {
      const res = await fetch('/api/v1/presentations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_deck',
          roomId,
          actorName,
          presenterRole: role === 'guest' ? 'guest' : 'host',
          title: params.title,
          sourceKind: params.sourceKind,
          slides: params.slides,
          theme: params.theme || builderTheme,
          sourceFileUrl: params.sourceFileUrl || null,
          sourceFileName: params.sourceFileName || null,
          sourceFileSize: params.sourceFileSize || 0,
          allowDownload: shareDeckAsHandout,
          shareAsHandout: shareDeckAsHandout && Boolean(params.sourceFileUrl),
          activateInRoom: true,
          presentingActive: true,
          slideLayoutMode: presentation.slideLayoutMode || 'slide_cinema',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.deck) {
        throw new Error(data?.error || 'Could not save slide deck.');
      }
      onDeckSaved(data.deck, data.material || null);
      const nextState: LiveRoomPresentationState = data.presentation || {
        ...presentation,
        presentingActive: true,
        presenterRole: role === 'guest' ? 'guest' : 'host',
        presenterName: actorName,
        activeDeck: data.deck,
        currentSlideIndex: 0,
        slideLayoutMode: presentation.slideLayoutMode || 'slide_cinema',
        viewFitMode: 'auto',
        zoom: 1,
        panX: 0.5,
        panY: 0,
        strokesBySlide: {},
        updatedAt: new Date().toISOString(),
      };
      onUpdatePresentation(nextState, {
        persistServer: false,
        switchRoomLayout: nextState.slideLayoutMode || 'slide_cinema',
      });
      onNotify?.(`📊 Live on stage: "${data.deck.title}" (${data.deck.slides.length} slides)!`);
    } finally {
      setBusyStatus(null);
    }
  };

  const handleUploadDeckFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length === 0) return;

    const first = files[0];
    const ext = (first.name.split('.').pop() || '').toLowerCase();

    try {
      if (ext === 'pdf') {
        const parsed = await parsePdfFileToSlides(first, roomId, setBusyStatus);
        await persistAndPublishDeck({
          title: parsed.title,
          sourceKind: 'pdf',
          slides: parsed.slides,
          sourceFileUrl: parsed.sourceAsset?.url || null,
          sourceFileName: first.name,
          sourceFileSize: first.size,
        });
        return;
      }

      if (ext === 'pptx') {
        const parsed = await parsePptxFileToSlides(first, roomId, builderTheme, setBusyStatus);
        await persistAndPublishDeck({
          title: parsed.title,
          sourceKind: 'pptx',
          slides: parsed.slides,
          theme: builderTheme,
          sourceFileUrl: parsed.sourceAsset?.url || null,
          sourceFileName: first.name,
          sourceFileSize: first.size,
        });
        return;
      }

      if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
        const parsed = await parseImageFilesToSlides(files, roomId, setBusyStatus);
        await persistAndPublishDeck({
          title: parsed.title,
          sourceKind: 'images',
          slides: parsed.slides,
        });
        return;
      }

      onNotify?.(
        'For live on-screen slides, upload .pdf, .pptx, or .png/.jpg images — or use the "Handouts" tab for .docx / .xlsx / .zip materials!'
      );
    } catch (err: any) {
      setBusyStatus(null);
      onNotify?.(err?.message || 'Could not process presentation file.');
    }
  };

  const handleLoadStarterTemplate = async (tplId: string) => {
    const tpl = STARTER_EDUCATION_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    const slidesBuilt: SlideItem[] = tpl.slides.map((s, idx) => ({
      ...s,
      id: `slide-${idx + 1}-${Date.now().toString(36)}`,
      index: idx,
    }));
    await persistAndPublishDeck({
      title: tpl.title,
      sourceKind: 'builder',
      slides: slidesBuilt,
      theme: tpl.theme,
    });
  };

  const handleAddCustomOrWhiteboardSlide = async (kind: 'composed' | 'whiteboard') => {
    const newSlide: SlideItem =
      kind === 'whiteboard'
        ? {
            id: `wb-${Date.now().toString(36)}`,
            index: slides.length,
            kind: 'whiteboard',
            title: editSlideTitle.trim() || `Whiteboard ${slides.length + 1}`,
            notes: editSlideNotes.trim(),
          }
        : {
            id: `sl-${Date.now().toString(36)}`,
            index: slides.length,
            kind: 'composed',
            title: editSlideTitle.trim() || `Lesson Topic ${slides.length + 1}`,
            subtitle: editSlideSubtitle.trim() || undefined,
            bullets: editSlideBullets
              .split(/\r?\n/)
              .map((l) => l.replace(/^[•*-]\s*/, '').trim())
              .filter(Boolean),
            codeOrFormula: editSlideCode.trim() || undefined,
            notes: editSlideNotes.trim(),
          };

    if (activeDeck) {
      const updatedSlides = [...activeDeck.slides, newSlide].map((s, i) => ({
        ...s,
        index: i,
      }));
      const updatedDeck: StoredSlideDeck = {
        ...activeDeck,
        theme: builderTheme || activeDeck.theme,
        slides: updatedSlides,
        updatedAt: new Date().toISOString(),
      };
      fetch('/api/v1/presentations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_deck',
          ...updatedDeck,
          roomId,
          actorName,
          activateInRoom: false,
        }),
      }).catch(() => {});

      const nextState: LiveRoomPresentationState = {
        ...presentation,
        presentingActive: true,
        presenterRole: role === 'guest' ? 'guest' : 'host',
        presenterName: actorName,
        activeDeck: updatedDeck,
        currentSlideIndex: updatedSlides.length - 1,
        updatedAt: new Date().toISOString(),
      };
      onUpdatePresentation(nextState, {
        persistServer: true,
        switchRoomLayout: nextState.slideLayoutMode || 'screen_news_desk',
      });
    } else {
      await persistAndPublishDeck({
        title: builderDeckTitle.trim() || 'Live Lesson Slides',
        sourceKind: 'builder',
        slides: [newSlide],
        theme: builderTheme,
      });
    }

    setEditSlideTitle('');
    setEditSlideSubtitle('');
    setEditSlideBullets('');
    setEditSlideCode('');
    setEditSlideNotes('');
    setShowBuilder(false);
    if (kind === 'whiteboard') {
      setDrawTool('pen');
    }
  };

  const goToSlide = (nextIdx: number) => {
    if (!activeDeck) return;
    const bounded = Math.max(0, Math.min(activeDeck.slides.length - 1, nextIdx));
    onUpdatePresentation(
      {
        ...presentation,
        presentingActive: true,
        presenterRole: role === 'guest' ? 'guest' : 'host',
        presenterName: actorName,
        currentSlideIndex: bounded,
        panY: 0,
        updatedAt: new Date().toISOString(),
      },
      { persistServer: true }
    );
  };

  const toggleStagePresentation = () => {
    if (!activeDeck) return;
    const nextActive = !presentation.presentingActive;
    onUpdatePresentation(
      {
        ...presentation,
        presentingActive: nextActive,
        presenterRole: role === 'guest' ? 'guest' : 'host',
        presenterName: actorName,
        updatedAt: new Date().toISOString(),
      },
      {
        persistServer: true,
        switchRoomLayout: nextActive
          ? presentation.slideLayoutMode || 'slide_cinema'
          : 'panel_grid',
      }
    );
  };

  const getNormalizedCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width;
    const cy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height;
    const doc = lastPreviewDocRectRef.current;
    if (doc && doc.width > 1 && doc.height > 1) {
      return {
        x: Math.max(0, Math.min(1, (cx - doc.x) / doc.width)),
        y: Math.max(0, Math.min(1, (cy - doc.y) / doc.height)),
      };
    }
    return {
      x: Math.max(0, Math.min(1, cx / Math.max(1, canvas.width))),
      y: Math.max(0, Math.min(1, cy / Math.max(1, canvas.height))),
    };
  };

  const handlePreviewWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (!canPresent || !activeDeck) return;
    const doc = lastPreviewDocRectRef.current;
    if (!doc?.canScrollY) return;
    e.preventDefault();
    const step = e.deltaY > 0 ? 0.08 : -0.08;
    const nextPanY = Math.max(0, Math.min(1, curPanY + step));
    if (Math.abs(nextPanY - curPanY) < 0.002) return;
    onUpdatePresentation(
      {
        ...presentation,
        presentingActive: true,
        panY: nextPanY,
        updatedAt: new Date().toISOString(),
      },
      { persistServer: false }
    );
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canPresent || !activeDeck || drawTool === 'none') return;
    const pt = getNormalizedCoords(e);
    if (drawTool === 'laser') {
      onLaserMove({ x: pt.x, y: pt.y, active: true, presenterName: actorName, updatedAt: Date.now() });
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    activeStrokeRef.current = {
      id: `st-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      tool: drawTool,
      color: inkColor,
      width: drawTool === 'highlighter' ? 18 : 4.5,
      points: [pt],
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canPresent || !activeDeck) return;
    const pt = getNormalizedCoords(e);
    if (drawTool === 'laser') {
      const now = Date.now();
      if (now - lastLaserSentRef.current > 35) {
        lastLaserSentRef.current = now;
        onLaserMove({ x: pt.x, y: pt.y, active: true, presenterName: actorName, updatedAt: now });
      }
      return;
    }
    if (!activeStrokeRef.current) return;
    activeStrokeRef.current.points.push(pt);
    // Repaint local presenter surface immediately
    const canvas = previewCanvasRef.current;
    if (canvas && curSlide) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const img = curSlide.imageUrl ? slideImagesCacheRef.current[curSlide.imageUrl] || null : null;
        lastPreviewDocRectRef.current = drawSlideWithAnnotations(
          ctx,
          { x: 0, y: 0, width: canvas.width, height: canvas.height },
          activeDeck,
          curIdx,
          img,
          [...curStrokes, activeStrokeRef.current],
          laser,
          {
            viewFitMode: curFitMode,
            zoom: curZoom,
            panX: curPanX,
            panY: curPanY,
          }
        );
      }
    }
  };

  const handleCanvasPointerUp = () => {
    if (!canPresent || !activeDeck) return;
    if (activeStrokeRef.current) {
      const finished = activeStrokeRef.current;
      activeStrokeRef.current = null;
      const nextStrokesForSlide = [...curStrokes, finished];
      onUpdatePresentation(
        {
          ...presentation,
          presentingActive: true,
          strokesBySlide: {
            ...(presentation.strokesBySlide || {}),
            [curIdx]: nextStrokesForSlide,
          },
          updatedAt: new Date().toISOString(),
        },
        { persistServer: true }
      );
    }
  };

  const handleUndoStroke = () => {
    if (curStrokes.length === 0) return;
    onUpdatePresentation(
      {
        ...presentation,
        strokesBySlide: {
          ...(presentation.strokesBySlide || {}),
          [curIdx]: curStrokes.slice(0, -1),
        },
        updatedAt: new Date().toISOString(),
      },
      { persistServer: true }
    );
  };

  const handleClearStrokes = () => {
    onUpdatePresentation(
      {
        ...presentation,
        strokesBySlide: {
          ...(presentation.strokesBySlide || {}),
          [curIdx]: [],
        },
        updatedAt: new Date().toISOString(),
      },
      { persistServer: true }
    );
  };

  const handleUploadHandoutFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setBusyStatus(`Uploading course handout "${f.name}"...`);
    try {
      const uploaded = await uploadPresentationAsset(f, roomId, f.name);
      const res = await fetch('/api/v1/presentations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_material',
          roomId,
          actorName,
          title: matTitle.trim() || f.name.replace(/\.[^.]+$/, ''),
          description: matDesc.trim(),
          category: matCategory,
          fileUrl: uploaded.url,
          fileName: f.name,
          mimeType: uploaded.mimeType,
          sizeBytes: uploaded.sizeBytes,
        }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.materials)) {
        onMaterialsChange(data.materials);
        setMatTitle('');
        setMatDesc('');
        setShowAddMaterial(false);
        onNotify?.(`📚 Shared handout "${f.name}" with all participants!`);
      }
    } catch (err: any) {
      onNotify?.(err?.message || 'Failed to upload education material.');
    } finally {
      setBusyStatus(null);
    }
  };

  const handleAddExternalResourceLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = matExternalUrl.trim();
    if (!url.startsWith('http')) {
      onNotify?.('Please enter a full https:// link (e.g. Google Slides, Docs, Canva, or Syllabus URL).');
      return;
    }
    setBusyStatus('Sharing external education link...');
    try {
      const res = await fetch('/api/v1/presentations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_material',
          roomId,
          actorName,
          title: matTitle.trim() || 'Course Reference Link',
          description: matDesc.trim(),
          category: 'reference_link',
          fileUrl: url,
          fileName: url,
          mimeType: 'text/uri-list',
          sizeBytes: 0,
        }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.materials)) {
        onMaterialsChange(data.materials);
        setMatTitle('');
        setMatDesc('');
        setMatExternalUrl('');
        setShowAddMaterial(false);
        onNotify?.('🔗 External learning resource shared with the room!');
      }
    } finally {
      setBusyStatus(null);
    }
  };

  const handleDeleteMaterial = async (materialId: string) => {
    const res = await fetch('/api/v1/presentations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_material', roomId, materialId }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && Array.isArray(data.materials)) {
      onMaterialsChange(data.materials);
    }
  };

  return (
    <div
      style={{
        padding: 16,
        borderRadius: 16,
        background: '#1C2030',
        border: presentation.presentingActive
          ? '1.5px solid rgba(56, 189, 248, 0.7)'
          : '1px solid #34394C',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      {/* Top Header & Mode Switcher */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 900, color: '#38BDF8' }}>
            🎓 SLIDE DECKS, WHITEBOARD &amp; EDUCATION MATERIALS
          </span>
          {presentation.presentingActive && activeDeck && (
            <span
              style={{
                padding: '2px 8px',
                borderRadius: 999,
                background: 'rgba(33, 201, 183, 0.2)',
                border: '1px solid #21C9B7',
                color: '#5EEAD4',
                fontSize: 10,
                fontWeight: 900,
              }}
            >
              ● LIVE SLIDE {curIdx + 1}/{slides.length}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {role === 'host' && (
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 11,
                color: '#CBD5E1',
                cursor: 'pointer',
                marginRight: 4,
              }}
            >
              <input
                type="checkbox"
                checked={presentation.allowGuestPresent !== false}
                onChange={(e) =>
                  onUpdatePresentation(
                    {
                      ...presentation,
                      allowGuestPresent: e.target.checked,
                      updatedAt: new Date().toISOString(),
                    },
                    { persistServer: true }
                  )
                }
              />
              Allow Guests to Present
            </label>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('slides')}
            style={{
              padding: '5px 11px',
              borderRadius: 999,
              border: activeTab === 'slides' ? '1px solid #38BDF8' : '1px solid #34394C',
              background: activeTab === 'slides' ? 'rgba(56, 189, 248, 0.18)' : '#121624',
              color: activeTab === 'slides' ? '#7DD3FC' : '#A8AEC2',
              fontSize: 11,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            📊 Slide Deck &amp; Whiteboard
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('materials')}
            style={{
              padding: '5px 11px',
              borderRadius: 999,
              border: activeTab === 'materials' ? '1px solid #21C9B7' : '1px solid #34394C',
              background: activeTab === 'materials' ? 'rgba(33, 201, 183, 0.18)' : '#121624',
              color: activeTab === 'materials' ? '#5EEAD4' : '#A8AEC2',
              fontSize: 11,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            📚 Handouts &amp; Materials ({materials.length})
          </button>
        </div>
      </div>

      {busyStatus && (
        <div
          style={{
            padding: '9px 12px',
            borderRadius: 10,
            background: 'rgba(56, 189, 248, 0.14)',
            border: '1px solid rgba(56, 189, 248, 0.45)',
            color: '#BAE6FD',
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          ⏳ {busyStatus}
        </div>
      )}

      {/* ==================== TAB 1: SLIDE DECK & WHITEBOARD ==================== */}
      {activeTab === 'slides' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0, maxWidth: '100%' }}>
          {canPresent ? (
            <>
              {/* Upload / Template / Whiteboard Quick Bar */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  <label
                    style={{
                      padding: '7px 12px',
                      borderRadius: 9,
                      background: 'linear-gradient(135deg, #2563EB 0%, #4F46E5 100%)',
                      color: '#FFFFFF',
                      fontSize: 11,
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    📤 Upload PDF / PPTX / Images
                    <input
                      type="file"
                      accept=".pdf,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation,image/png,image/jpeg,image/webp"
                      multiple
                      onChange={handleUploadDeckFile}
                      style={{ display: 'none' }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => handleAddCustomOrWhiteboardSlide('whiteboard')}
                    style={{
                      padding: '7px 11px',
                      borderRadius: 9,
                      border: '1px solid rgba(33, 201, 183, 0.5)',
                      background: 'rgba(33, 201, 183, 0.14)',
                      color: '#5EEAD4',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    📝 + Whiteboard
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowBuilder((s) => !s)}
                    style={{
                      padding: '7px 11px',
                      borderRadius: 9,
                      border: '1px solid #343C56',
                      background: '#282D40',
                      color: '#E2E8F0',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    ✏️ {showBuilder ? 'Close Slide Builder' : 'Build / Add Lesson Slide'}
                  </button>

                  <select
                    value=""
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) return;
                      if (val.startsWith('tpl:')) {
                        handleLoadStarterTemplate(val.slice(4));
                      } else if (val.startsWith('deck:')) {
                        const found = savedDecks.find((d) => d.id === val.slice(5));
                        if (found) {
                          onUpdatePresentation(
                            {
                              ...presentation,
                              presentingActive: true,
                              presenterRole: role === 'guest' ? 'guest' : 'host',
                              presenterName: actorName,
                              activeDeck: found,
                              currentSlideIndex: 0,
                              strokesBySlide: {},
                              updatedAt: new Date().toISOString(),
                            },
                            {
                              persistServer: true,
                              switchRoomLayout:
                                presentation.slideLayoutMode || 'screen_news_desk',
                            }
                          );
                        }
                      }
                    }}
                    style={{
                      padding: '6px 10px',
                      borderRadius: 9,
                      border: '1px solid #343C56',
                      background: '#121624',
                      color: '#CBD5E1',
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    <option value="">⚡ Quick Starter Decks &amp; Saved Library...</option>
                    <optgroup label="Built-In Teaching & Briefing Templates">
                      {STARTER_EDUCATION_TEMPLATES.map((t) => (
                        <option key={t.id} value={`tpl:${t.id}`}>
                          {t.label}
                        </option>
                      ))}
                    </optgroup>
                    {savedDecks.length > 0 && (
                      <optgroup label="Your Saved / Pre-Staged Slide Decks">
                        {savedDecks.map((d) => (
                          <option key={d.id} value={`deck:${d.id}`}>
                            📊 {d.title} ({d.slides.length} slides)
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </div>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 11,
                    color: '#94A3B8',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={shareDeckAsHandout}
                    onChange={(e) => setShareDeckAsHandout(e.target.checked)}
                  />
                  Auto-share uploaded PDF/PPTX in Handouts
                </label>
              </div>

              {/* Inline Lesson Slide Builder Drawer */}
              {showBuilder && (
                <div
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    background: '#121624',
                    border: '1px solid #343C56',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 180px', gap: 8 }}>
                    <input
                      value={activeDeck ? activeDeck.title : builderDeckTitle}
                      onChange={(e) => setBuilderDeckTitle(e.target.value)}
                      disabled={Boolean(activeDeck)}
                      placeholder="Course / Presentation Deck Title..."
                      style={inputStyle}
                    />
                    <select
                      value={builderTheme}
                      onChange={(e) => setBuilderTheme(e.target.value as SlideThemeId)}
                      style={inputStyle}
                    >
                      <option value="expedite_dark">Theme: Expedite Dark</option>
                      <option value="academic_slate">Theme: Academic Slate</option>
                      <option value="chalkboard">Theme: Classroom Chalkboard</option>
                      <option value="clean_white">Theme: Executive Daylight</option>
                    </select>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <input
                      value={editSlideTitle}
                      onChange={(e) => setEditSlideTitle(e.target.value)}
                      placeholder="Slide Title (e.g. Lesson 1: System Architecture)"
                      style={inputStyle}
                    />
                    <input
                      value={editSlideSubtitle}
                      onChange={(e) => setEditSlideSubtitle(e.target.value)}
                      placeholder="Optional Subtitle..."
                      style={inputStyle}
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={editSlideBullets}
                    onChange={(e) => setEditSlideBullets(e.target.value)}
                    placeholder="Key teaching points (one bullet per line)..."
                    style={{ ...inputStyle, fontFamily: 'inherit' }}
                  />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <textarea
                      rows={2}
                      value={editSlideCode}
                      onChange={(e) => setEditSlideCode(e.target.value)}
                      placeholder="Optional formula, definition, or code snippet..."
                      style={inputStyle}
                    />
                    <textarea
                      rows={2}
                      value={editSlideNotes}
                      onChange={(e) => setEditSlideNotes(e.target.value)}
                      placeholder="Private Speaker Notes (only visible to presenter)..."
                      style={{ ...inputStyle, fontFamily: 'inherit' }}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => handleAddCustomOrWhiteboardSlide('composed')}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 8,
                        border: 'none',
                        background: '#7466F5',
                        color: '#FFFFFF',
                        fontSize: 12,
                        fontWeight: 900,
                        cursor: 'pointer',
                      }}
                    >
                      + Add Slide &amp; Present Live
                    </button>
                  </div>
                </div>
              )}

              {/* Active Slide Deck Controller + Interactive Annotation Canvas */}
              {activeDeck && curSlide ? (
                <div
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    background: '#121624',
                    border: '1px solid #2C344E',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    minWidth: 0,
                    maxWidth: '100%',
                    overflow: 'hidden',
                  }}
                >
                  {/* Deck Navigation + On-Air Stage Toggle + Layout Mode */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <button
                        type="button"
                        disabled={curIdx <= 0}
                        onClick={() => goToSlide(curIdx - 1)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 8,
                          border: '1px solid #343C56',
                          background: curIdx <= 0 ? '#181C2A' : '#282D40',
                          color: curIdx <= 0 ? '#64748B' : '#FAFAFA',
                          fontSize: 12,
                          fontWeight: 800,
                          cursor: curIdx <= 0 ? 'not-allowed' : 'pointer',
                        }}
                      >
                        ◀ Prev
                      </button>
                      <span
                        style={{
                          padding: '5px 10px',
                          borderRadius: 8,
                          background: '#1C2236',
                          color: '#E2E8F0',
                          fontSize: 12,
                          fontWeight: 900,
                        }}
                      >
                        Slide {curIdx + 1} / {slides.length}
                      </span>
                      <button
                        type="button"
                        disabled={curIdx >= slides.length - 1}
                        onClick={() => goToSlide(curIdx + 1)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 8,
                          border: '1px solid #343C56',
                          background: curIdx >= slides.length - 1 ? '#181C2A' : '#282D40',
                          color: curIdx >= slides.length - 1 ? '#64748B' : '#FAFAFA',
                          fontSize: 12,
                          fontWeight: 800,
                          cursor: curIdx >= slides.length - 1 ? 'not-allowed' : 'pointer',
                        }}
                      >
                        Next ▶
                      </button>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      {(
                        [
                          { id: 'slide_cinema', label: '📖 Centered Full Slide' },
                          { id: 'slide_fullscreen', label: '🎓 Slide + PiP' },
                          { id: 'screen_news_desk', label: '📊 Split + Speakers' },
                        ] as const
                      ).map((m) => {
                        const activeMode =
                          (presentation.slideLayoutMode || 'slide_cinema') === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() =>
                              onUpdatePresentation(
                                {
                                  ...presentation,
                                  presentingActive: true,
                                  slideLayoutMode: m.id,
                                  updatedAt: new Date().toISOString(),
                                },
                                { persistServer: true, switchRoomLayout: m.id }
                              )
                            }
                            style={{
                              padding: '6px 10px',
                              borderRadius: 8,
                              border: activeMode ? '1.5px solid #38BDF8' : '1px solid #343C56',
                              background: activeMode ? 'rgba(56, 189, 248, 0.2)' : '#181E30',
                              color: activeMode ? '#FFFFFF' : '#CBD5E1',
                              fontSize: 11,
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            {m.label}
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        onClick={toggleStagePresentation}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 8,
                          border: 'none',
                          background: presentation.presentingActive ? '#EF4444' : '#21C9B7',
                          color: presentation.presentingActive ? '#FFFFFF' : '#08121E',
                          fontSize: 11,
                          fontWeight: 900,
                          cursor: 'pointer',
                        }}
                      >
                        {presentation.presentingActive
                          ? '⏹ Hide Slides'
                          : '🔴 Show Slides on Stage'}
                      </button>
                    </div>
                  </div>

                  {/* Document Clarity, Fit-Width, Zoom & Page Scroll Bar */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 8,
                      padding: '7px 10px',
                      borderRadius: 9,
                      background: 'rgba(56, 189, 248, 0.08)',
                      border: '1px solid rgba(56, 189, 248, 0.28)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 11, fontWeight: 900, color: '#7DD3FC' }}>
                        🔍 Text Size &amp; Centering:
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdatePresentation(
                            {
                              ...presentation,
                              presentingActive: true,
                              viewFitMode: 'fit_width',
                              zoom: 1,
                              panX: 0.5,
                              panY: 0,
                              updatedAt: new Date().toISOString(),
                            },
                            { persistServer: true }
                          )
                        }
                        style={{
                          padding: '4px 10px',
                          borderRadius: 6,
                          border:
                            curFitMode === 'fit_width' ||
                            (curFitMode === 'auto' && lastPreviewDocRectRef.current?.isPortraitDoc)
                              ? '1.5px solid #21C9B7'
                              : '1px solid #343C56',
                          background:
                            curFitMode === 'fit_width' ||
                            (curFitMode === 'auto' && lastPreviewDocRectRef.current?.isPortraitDoc)
                              ? 'rgba(33, 201, 183, 0.22)'
                              : '#101422',
                          color: '#FFFFFF',
                          fontSize: 11,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        📖 Fit Width (Large Readable Text)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdatePresentation(
                            {
                              ...presentation,
                              presentingActive: true,
                              viewFitMode: 'contain',
                              zoom: 1,
                              panX: 0.5,
                              panY: 0,
                              updatedAt: new Date().toISOString(),
                            },
                            { persistServer: true }
                          )
                        }
                        style={{
                          padding: '4px 10px',
                          borderRadius: 6,
                          border:
                            curFitMode === 'contain' ||
                            (curFitMode === 'auto' && !lastPreviewDocRectRef.current?.isPortraitDoc)
                              ? '1.5px solid #38BDF8'
                              : '1px solid #343C56',
                          background:
                            curFitMode === 'contain' ||
                            (curFitMode === 'auto' && !lastPreviewDocRectRef.current?.isPortraitDoc)
                              ? 'rgba(56, 189, 248, 0.2)'
                              : '#101422',
                          color: '#FFFFFF',
                          fontSize: 11,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        🖼️ Fit Full Page
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdatePresentation(
                            {
                              ...presentation,
                              presentingActive: true,
                              zoom: Math.max(1, Number((curZoom - 0.25).toFixed(2))),
                              updatedAt: new Date().toISOString(),
                            },
                            { persistServer: true }
                          )
                        }
                        disabled={curZoom <= 1}
                        style={{
                          padding: '4px 9px',
                          borderRadius: 6,
                          border: '1px solid #343C56',
                          background: '#101422',
                          color: curZoom <= 1 ? '#64748B' : '#FAFAFA',
                          fontSize: 11,
                          fontWeight: 900,
                          cursor: curZoom <= 1 ? 'not-allowed' : 'pointer',
                        }}
                      >
                        − Zoom
                      </button>
                      <span style={{ fontSize: 11, fontWeight: 900, color: '#E2E8F0', minWidth: 38, textAlign: 'center' }}>
                        {Math.round(curZoom * 100)}%
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdatePresentation(
                            {
                              ...presentation,
                              presentingActive: true,
                              zoom: Math.min(3, Number((curZoom + 0.25).toFixed(2))),
                              updatedAt: new Date().toISOString(),
                            },
                            { persistServer: true }
                          )
                        }
                        style={{
                          padding: '4px 9px',
                          borderRadius: 6,
                          border: '1px solid #343C56',
                          background: '#101422',
                          color: '#FAFAFA',
                          fontSize: 11,
                          fontWeight: 900,
                          cursor: 'pointer',
                        }}
                      >
                        + Zoom
                      </button>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 11, color: '#94A3B8', fontWeight: 700 }}>Scroll Page:</span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdatePresentation(
                            {
                              ...presentation,
                              presentingActive: true,
                              panY: Math.max(0, Number((curPanY - 0.18).toFixed(2))),
                              updatedAt: new Date().toISOString(),
                            },
                            { persistServer: true }
                          )
                        }
                        style={{
                          padding: '4px 9px',
                          borderRadius: 6,
                          border: '1px solid #343C56',
                          background: '#101422',
                          color: '#FAFAFA',
                          fontSize: 11,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        ▲ Up
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(curPanY * 100)}
                        onChange={(e) =>
                          onUpdatePresentation(
                            {
                              ...presentation,
                              presentingActive: true,
                              panY: Number(e.target.value) / 100,
                              updatedAt: new Date().toISOString(),
                            },
                            { persistServer: false }
                          )
                        }
                        style={{ width: 84, accentColor: '#38BDF8', cursor: 'pointer' }}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onUpdatePresentation(
                            {
                              ...presentation,
                              presentingActive: true,
                              panY: Math.min(1, Number((curPanY + 0.18).toFixed(2))),
                              updatedAt: new Date().toISOString(),
                            },
                            { persistServer: true }
                          )
                        }
                        style={{
                          padding: '4px 9px',
                          borderRadius: 6,
                          border: '1px solid #343C56',
                          background: '#101422',
                          color: '#FAFAFA',
                          fontSize: 11,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        ▼ Down
                      </button>
                    </div>
                  </div>

                  {/* Annotation & Laser Toolbar */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 6,
                      padding: '6px 10px',
                      borderRadius: 9,
                      background: '#181E30',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                      {(
                        [
                          { id: 'laser', label: '🔴 Laser Pointer' },
                          { id: 'pen', label: '🖊️ Pen' },
                          { id: 'highlighter', label: '🖍️ Highlighter' },
                          { id: 'none', label: '👆 Off' },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setDrawTool(t.id);
                            if (t.id !== 'laser') onLaserMove(null);
                          }}
                          style={{
                            padding: '4px 9px',
                            borderRadius: 6,
                            border: drawTool === t.id ? '1px solid #7466F5' : '1px solid #2E3650',
                            background: drawTool === t.id ? '#7466F5' : '#101422',
                            color: '#FFFFFF',
                            fontSize: 11,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          {t.label}
                        </button>
                      ))}

                      {(drawTool === 'pen' || drawTool === 'highlighter') &&
                        ['#FACC15', '#38BDF8', '#EF4444', '#4ADE80', '#FFFFFF'].map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setInkColor(c)}
                            aria-label={`Ink color ${c}`}
                            style={{
                              width: 18,
                              height: 18,
                              borderRadius: 9,
                              background: c,
                              border:
                                inkColor === c ? '2.5px solid #FFFFFF' : '1px solid #475569',
                              cursor: 'pointer',
                            }}
                          />
                        ))}
                    </div>

                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        onClick={handleUndoStroke}
                        disabled={curStrokes.length === 0}
                        style={{
                          padding: '4px 9px',
                          borderRadius: 6,
                          border: '1px solid #343C56',
                          background: '#101422',
                          color: curStrokes.length === 0 ? '#64748B' : '#CBD5E1',
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: curStrokes.length === 0 ? 'not-allowed' : 'pointer',
                        }}
                      >
                        ↩ Undo
                      </button>
                      <button
                        type="button"
                        onClick={handleClearStrokes}
                        disabled={curStrokes.length === 0}
                        style={{
                          padding: '4px 9px',
                          borderRadius: 6,
                          border: '1px solid rgba(248, 113, 113, 0.4)',
                          background: 'rgba(220, 38, 38, 0.12)',
                          color: curStrokes.length === 0 ? '#64748B' : '#FCA5A5',
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: curStrokes.length === 0 ? 'not-allowed' : 'pointer',
                        }}
                      >
                        🧹 Clear Ink
                      </button>
                    </div>
                  </div>

                  {/* Interactive Presenter Canvas + Speaker Notes Split */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(0, 1.35fr) minmax(0, 1fr)',
                      gap: 10,
                      alignItems: 'stretch',
                      minWidth: 0,
                      maxWidth: '100%',
                    }}
                  >
                    <div
                      style={{
                        position: 'relative',
                        aspectRatio: '16 / 9',
                        borderRadius: 10,
                        overflow: 'hidden',
                        border: '1px solid #38BDF8',
                        background: '#070B14',
                        minWidth: 0,
                        touchAction: drawTool === 'none' ? 'auto' : 'none',
                        cursor:
                          drawTool === 'laser' || drawTool === 'pen' || drawTool === 'highlighter'
                            ? 'crosshair'
                            : 'default',
                      }}
                    >
                      <canvas
                        ref={previewCanvasRef}
                        width={1280}
                        height={720}
                        onWheel={handlePreviewWheel}
                        onPointerDown={handleCanvasPointerDown}
                        onPointerMove={handleCanvasPointerMove}
                        onPointerUp={handleCanvasPointerUp}
                        onPointerLeave={() => {
                          if (drawTool === 'laser') onLaserMove(null);
                        }}
                        style={{ width: '100%', height: '100%', display: 'block' }}
                      />
                    </div>

                    <div
                      style={{
                        padding: 10,
                        borderRadius: 10,
                        background: '#181E30',
                        border: '1px solid #2A324B',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 6,
                        minWidth: 0,
                        overflow: 'hidden',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 10, fontWeight: 900, color: '#A5B4FC' }}>
                          🔒 PRESENTER SPEAKER NOTES (PRIVATE TO YOU)
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 800,
                            color: '#FFFFFF',
                            marginTop: 4,
                          }}
                        >
                          {curSlide.title}
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            color: '#CBD5E1',
                            marginTop: 5,
                            lineHeight: 1.45,
                            maxHeight: 120,
                            overflowY: 'auto',
                            whiteSpace: 'pre-wrap',
                          }}
                        >
                          {curSlide.notes ||
                            'Move your cursor over the slide preview on the left to point with the 🔴 Red Laser or draw live with the 🖊️ Pen!'}
                        </div>
                      </div>
                      <div style={{ fontSize: 10, color: '#94A3B8' }}>
                        Deck: <strong>{activeDeck.title}</strong> · Presented by{' '}
                        <strong>{presentation.presenterName || actorName}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Clickable Slide Filmstrip */}
                  {slides.length > 1 && (
                    <div
                      style={{
                        display: 'flex',
                        gap: 6,
                        width: '100%',
                        maxWidth: '100%',
                        minWidth: 0,
                        overflowX: 'auto',
                        paddingBottom: 4,
                      }}
                    >
                      {slides.map((s, idx) => {
                        const selected = idx === curIdx;
                        return (
                          <button
                            key={s.id || idx}
                            type="button"
                            onClick={() => goToSlide(idx)}
                            style={{
                              flex: '0 0 auto',
                              maxWidth: 150,
                              padding: '5px 9px',
                              borderRadius: 7,
                              border: selected ? '1.5px solid #38BDF8' : '1px solid #2E3650',
                              background: selected ? 'rgba(56, 189, 248, 0.18)' : '#181E30',
                              color: selected ? '#FFFFFF' : '#94A3B8',
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {idx + 1}. {s.title || `Slide ${idx + 1}`}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: 12,
                    background: '#121624',
                    border: '1px dashed #343C56',
                    color: '#94A3B8',
                    fontSize: 12,
                    lineHeight: 1.5,
                  }}
                >
                  Upload a <strong style={{ color: '#E2E8F0' }}>PDF (.pdf)</strong>,{' '}
                  <strong style={{ color: '#E2E8F0' }}>PowerPoint (.pptx)</strong>, or{' '}
                  <strong style={{ color: '#E2E8F0' }}>Slide Images</strong> above — or choose a{' '}
                  <strong style={{ color: '#7DD3FC' }}>Quick Starter Deck / + Whiteboard</strong> to
                  teach and present live on screen (no screen-sharing window juggling needed!).
                </div>
              )}
            </>
          ) : (
            <div
              style={{
                padding: 14,
                borderRadius: 12,
                background: '#121624',
                border: '1px solid #2A324B',
                fontSize: 12,
                color: '#CBD5E1',
              }}
            >
              {activeDeck && presentation.presentingActive ? (
                <>
                  📊 Currently presenting: <strong>{activeDeck.title}</strong> (Slide {curIdx + 1}{' '}
                  of {slides.length}). Switch to the{' '}
                  <strong>📚 Handouts &amp; Materials ({materials.length})</strong> tab to download
                  course resources!
                </>
              ) : (
                <>
                  Slide presentation controls are currently managed by the Host. Check the{' '}
                  <strong>📚 Handouts &amp; Materials ({materials.length})</strong> tab for
                  downloadable course materials!
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: COURSE HANDOUTS & EDUCATION MATERIALS ==================== */}
      {activeTab === 'materials' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {canPresent && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontSize: 12, color: '#94A3B8' }}>
                Share downloadable PDFs, PowerPoints, Word study guides, worksheets, CSV datasets, or reference links with all attendees:
              </span>
              <button
                type="button"
                onClick={() => setShowAddMaterial((s) => !s)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: 'none',
                  background: '#21C9B7',
                  color: '#06131F',
                  fontSize: 11,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                {showAddMaterial ? '✕ Close' : '+ Add Handout / Course Material'}
              </button>
            </div>
          )}

          {canPresent && showAddMaterial && (
            <div
              style={{
                padding: 12,
                borderRadius: 12,
                background: '#121624',
                border: '1px solid #343C56',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 170px', gap: 8 }}>
                <input
                  value={matTitle}
                  onChange={(e) => setMatTitle(e.target.value)}
                  placeholder="Material Title (e.g. Week 3 Study Guide & Worksheet)"
                  style={inputStyle}
                />
                <select
                  value={matCategory}
                  onChange={(e) => setMatCategory(e.target.value as any)}
                  style={inputStyle}
                >
                  <option value="study_guide">📘 Study Guide / PDF</option>
                  <option value="slide_deck">📊 Slide Deck</option>
                  <option value="worksheet">📝 Lab / Worksheet</option>
                  <option value="dataset">📈 Dataset / Excel / CSV</option>
                  <option value="reference_link">🔗 External Link</option>
                </select>
              </div>
              <input
                value={matDesc}
                onChange={(e) => setMatDesc(e.target.value)}
                placeholder="Optional note or instructions for students / attendees..."
                style={inputStyle}
              />

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <label
                  style={{
                    padding: '8px 14px',
                    borderRadius: 8,
                    background: '#7466F5',
                    color: '#FFFFFF',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  📎 Upload File (.pdf, .pptx, .docx, .xlsx, .csv, .zip)
                  <input
                    type="file"
                    accept=".pdf,.pptx,.ppt,.docx,.doc,.xlsx,.xls,.csv,.txt,.md,.zip,.png,.jpg"
                    onChange={handleUploadHandoutFile}
                    style={{ display: 'none' }}
                  />
                </label>

                <form
                  onSubmit={handleAddExternalResourceLink}
                  style={{ display: 'flex', flex: 1, gap: 6, minWidth: 240 }}
                >
                  <input
                    value={matExternalUrl}
                    onChange={(e) => setMatExternalUrl(e.target.value)}
                    placeholder="Or paste Google Slides / Docs / Syllabus https:// URL..."
                    style={{ ...inputStyle, flex: 1 }}
                  />
                  <button
                    type="submit"
                    style={{
                      padding: '8px 12px',
                      borderRadius: 8,
                      border: '1px solid #38BDF8',
                      background: 'rgba(56, 189, 248, 0.16)',
                      color: '#7DD3FC',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    Share Link
                  </button>
                </form>
              </div>
            </div>
          )}

          {materials.length === 0 ? (
            <div
              style={{
                padding: 16,
                borderRadius: 12,
                background: '#121624',
                border: '1px dashed #343C56',
                color: '#94A3B8',
                fontSize: 12,
                textAlign: 'center',
              }}
            >
              No downloadable handouts shared in this session yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {materials.map((m) => {
                const isLink = m.category === 'reference_link';
                return (
                  <div
                    key={m.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: '#121624',
                      border: '1px solid #2B334D',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ minWidth: 180 }}>
                      <div style={{ fontSize: 13, fontWeight: 800, color: '#FAFAFA' }}>
                        {isLink ? '🔗' : '📄'} {m.title}{' '}
                        {m.sizeBytes > 0 && (
                          <span style={{ fontSize: 11, color: '#94A3B8', fontWeight: 600 }}>
                            ({formatBytes(m.sizeBytes)})
                          </span>
                        )}
                      </div>
                      {m.description && (
                        <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>
                          {m.description}
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <a
                        href={m.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        download={isLink ? undefined : m.fileName}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 8,
                          background: '#21C9B7',
                          color: '#06131F',
                          fontSize: 11,
                          fontWeight: 900,
                          textDecoration: 'none',
                        }}
                      >
                        {isLink ? '↗ Open Resource' : '⬇ Download'}
                      </a>
                      {role === 'host' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteMaterial(m.id)}
                          style={{
                            padding: '5px 8px',
                            borderRadius: 8,
                            border: '1px solid rgba(248, 113, 113, 0.35)',
                            background: 'transparent',
                            color: '#FDA4AF',
                            fontSize: 11,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '8px 10px',
  borderRadius: 8,
  border: '1px solid #343C56',
  background: '#181E30',
  color: '#FAFAFA',
  fontSize: 12,
};
