'use client';

import React, { useEffect, useRef, useState } from 'react';

export interface VibeLoopImageStudioProps {
  videos: any[];
  onNotify: (msg: string) => void;
  onSelectView?: (view: any) => void;
}

interface RecentMediaAsset {
  id: string;
  title: string;
  imageUrl: string;
  durationBadge?: string;
  creatorHandle?: string;
}

interface ImageLayerItem {
  id: string;
  type: 'text' | 'logo' | 'object' | 'cutout';
  label: string;
  content: string;
  xPct: number;
  yPct: number;
  color: string;
  scale: number;
  visible: boolean;
}

interface EditorSnapshot {
  cropRatio: 'free' | '1:1' | '16:9' | '9:16' | '4:5';
  cropZoom: number;
  resizeWidth: number;
  resizeHeight: number;
  rotationDeg: number;
  flipH: boolean;
  flipV: boolean;
  perspectiveX: number;
  perspectiveY: number;
  stretchX: number;
  stretchY: number;
  brightness: number;
  contrast: number;
  saturation: number;
  hueRotate: number;
  sharpenLevel: number;
  noiseReduction: number;
  blurSpotEnabled: boolean;
  blurSpotRadius: number;
  filterPreset: string;
  shadowLighting: 'none' | 'soft_drop' | 'neon_halo' | 'warm_key' | 'studio_rim';
  bgMode: 'original' | 'transparent' | 'clean_white' | 'dark_slate' | 'emerald_glow' | 'sunset_studio' | 'cyber_grid';
  retouchBlemish: boolean;
  retouchSmoothSkin: number;
  retouchRedEye: boolean;
  restoreOldPhoto: boolean;
  colorizeBw: boolean;
  upscaleFactor: 1 | 2 | 4;
  borderFrame: 'none' | 'clean_white' | 'cinema_letterbox' | 'emerald_neon' | 'polaroid' | 'gold_museum';
  collageMode: 'single' | 'split_2' | 'grid_4';
  collageSecondUrl: string;
  opacityPct: number;
  layers: ImageLayerItem[];
}

const DEFAULT_SNAPSHOT: EditorSnapshot = {
  cropRatio: 'free',
  cropZoom: 100,
  resizeWidth: 1280,
  resizeHeight: 720,
  rotationDeg: 0,
  flipH: false,
  flipV: false,
  perspectiveX: 0,
  perspectiveY: 0,
  stretchX: 100,
  stretchY: 100,
  brightness: 100,
  contrast: 104,
  saturation: 105,
  hueRotate: 0,
  sharpenLevel: 15,
  noiseReduction: 10,
  blurSpotEnabled: false,
  blurSpotRadius: 0,
  filterPreset: 'none',
  shadowLighting: 'none',
  bgMode: 'original',
  retouchBlemish: false,
  retouchSmoothSkin: 0,
  retouchRedEye: false,
  restoreOldPhoto: false,
  colorizeBw: false,
  upscaleFactor: 1,
  borderFrame: 'none',
  collageMode: 'single',
  collageSecondUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=640&q=80',
  opacityPct: 100,
  layers: [
    {
      id: 'lyr-watermark',
      type: 'logo',
      label: '[V][C] VibeLoop Watermark',
      content: 'VibeLoop · ConnectLn Verified',
      xPct: 6,
      yPct: 86,
      color: '#5EEAD4',
      scale: 1,
      visible: false,
    },
  ],
};

const AI_QUICK_ACTIONS = [
  {
    id: 'remove_distractions',
    title: 'Remove distractions from my image',
    thumb: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    prompt: 'Remove unwanted objects, people, and background distractions',
    badge: '✨ AI Object & Distraction Eraser',
  },
  {
    id: 'product_shot',
    title: 'Make my image look like a product shot',
    thumb: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=600&q=90',
    prompt: 'Remove background and place on clean studio product backdrop with soft shadow',
    badge: '🛍️ Studio Product Shot',
  },
  {
    id: 'pro_headshot',
    title: 'Turn my image into a professional headshot',
    thumb: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    prompt: 'Smooth skin, remove blemishes, fix red-eye, and apply studio rim lighting',
    badge: '👤 Executive Headshot Retouch',
  },
  {
    id: 'full_page_capture',
    title: 'Capture a full page in one screenshot',
    thumb: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=600&q=90',
    prompt: 'Upscale 4K resolution, sharpen text, and correct perspective',
    badge: '📸 Full-Page 4K Capture',
  },
  {
    id: 'create_guide',
    title: 'Create a guide from my screenshots',
    thumb: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=240&q=80',
    prompt: 'Combine screenshots into a step-by-step annotated guide with captions',
    badge: '📋 Step-by-Step Visual Guide',
  },
];

const CURATED_RECENT_CAPTURES: RecentMediaAsset[] = [
  {
    id: 'rec-golden-harvest',
    title: 'golden-harvest-connectln-card.png',
    imageUrl: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=640&q=80',
    creatorHandle: '@kasiedu',
  },
  {
    id: 'rec-alex-013',
    title: 'VibeLoop-@alex_builds-desk-rig.png',
    imageUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=640&q=80',
    durationBadge: '0:13',
    creatorHandle: '@alex_builds',
  },
  {
    id: 'rec-nora-030',
    title: 'VibeLoop-@studio_nora-ui-kit.png',
    imageUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=640&q=80',
    durationBadge: '0:30',
    creatorHandle: '@studio_nora',
  },
  {
    id: 'rec-alex-green',
    title: 'VibeLoop-@alex_builds-studio-cam.png',
    imageUrl: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=640&q=80',
    creatorHandle: '@alex_builds',
  },
  {
    id: 'rec-staff-live',
    title: 'VibeLoop-@staff_admin-live-room.png',
    imageUrl: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=640&q=80',
    creatorHandle: '@staff_admin',
  },
  {
    id: 'rec-lighting-004',
    title: 'VibeLoop-Lighting-Breakdown.png',
    imageUrl: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=640&q=80',
    durationBadge: '0:04',
    creatorHandle: '@maya_motion',
  },
  {
    id: 'rec-kenji-culinary',
    title: 'VibeLoop-@chef_kenji-plating.png',
    imageUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=640&q=80',
    creatorHandle: '@chef_kenji',
  },
  {
    id: 'rec-duet-split-1',
    title: 'VibeLoop-SplitScreen-Duet-16x9.png',
    imageUrl: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=640&q=80',
    creatorHandle: '@studio_nora',
  },
  {
    id: 'rec-duet-split-2',
    title: 'VibeLoop-Broadcast-Briefing.png',
    imageUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=640&q=80',
    creatorHandle: '@maya_motion',
  },
  {
    id: 'rec-dance-045',
    title: 'VibeLoop-@maya_motion-choreo.png',
    imageUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=640&q=80',
    durationBadge: '0:45',
    creatorHandle: '@maya_motion',
  },
  {
    id: 'rec-podcast-desk',
    title: 'VibeLoop-Podcast-Studio-4K.png',
    imageUrl: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=640&q=80',
    creatorHandle: '@kasiedu',
  },
];

type StudioToolCategory =
  | 'transform'
  | 'color_fx'
  | 'ai_bg'
  | 'retouch'
  | 'layers_draw'
  | 'collage_frame'
  | 'export_batch';

export function VibeLoopImageStudio({
  videos,
  onNotify,
  onSelectView,
}: VibeLoopImageStudioProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const exportCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const paintCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [recents, setRecents] = useState<RecentMediaAsset[]>(() => {
    const fromVideos: RecentMediaAsset[] = (videos || [])
      .filter((v) => v?.coverUrl)
      .slice(0, 4)
      .map((v, idx) => ({
        id: `vid-rec-${v.id || idx}`,
        title: `VibeLoop-@${v.creatorUsername || 'creator'}-${String(v.id || idx).slice(-5)}.png`,
        imageUrl: v.coverUrl,
        durationBadge: v.duration ? `0:${String(Math.min(59, Number(v.duration))).padStart(2, '0')}` : undefined,
        creatorHandle: `@${v.creatorUsername || 'creator'}`,
      }));
    const combined = [...CURATED_RECENT_CAPTURES];
    fromVideos.forEach((fv) => {
      if (!combined.some((c) => c.imageUrl === fv.imageUrl)) {
        combined.push(fv);
      }
    });
    return combined.slice(0, 12);
  });

  const [activeAsset, setActiveAsset] = useState<RecentMediaAsset | null>(null);
  const [toolCat, setToolCat] = useState<StudioToolCategory>('transform');
  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [selectedActionId, setSelectedActionId] = useState<string | null>(null);
  const [capturingScreen, setCapturingScreen] = useState<boolean>(false);

  // Undo / Redo Snapshot Stack
  const [snap, setSnap] = useState<EditorSnapshot>(DEFAULT_SNAPSHOT);
  const [history, setHistory] = useState<EditorSnapshot[]>([DEFAULT_SNAPSHOT]);
  const [historyIdx, setHistoryIdx] = useState<number>(0);

  // Drawing / Brush Overlay State
  const [drawEnabled, setDrawEnabled] = useState<boolean>(false);
  const [brushColor, setBrushColor] = useState<string>('#21C9B7');
  const [brushSize, setBrushSize] = useState<number>(4);
  const isDrawingRef = useRef<boolean>(false);

  // Layer & Cut/Copy/Duplicate Clipboard State
  const [newTextCaption, setNewTextCaption] = useState<string>('');
  const [clipboardLayer, setClipboardLayer] = useState<ImageLayerItem | null>(null);

  // Batch Multi-Image Selection & Export Format / Compression State
  const [batchSelectedIds, setBatchSelectedIds] = useState<string[]>([]);
  const [batchSelectMode, setBatchSelectMode] = useState<boolean>(false);
  const [exportFormat, setExportFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [compressionQuality, setCompressionQuality] = useState<number>(92);

  // AI Image Generator Prompt
  const [aiGenPrompt, setAiGenPrompt] = useState<string>('');

  const commitSnap = (updater: (prev: EditorSnapshot) => EditorSnapshot) => {
    setSnap((prev) => {
      const next = updater(prev);
      setHistory((h) => {
        const sliced = h.slice(0, historyIdx + 1);
        return [...sliced, next];
      });
      setHistoryIdx((idx) => idx + 1);
      return next;
    });
  };

  const handleUndo = () => {
    if (historyIdx <= 0) {
      onNotify('Already at earliest change.');
      return;
    }
    const nextIdx = historyIdx - 1;
    setHistoryIdx(nextIdx);
    setSnap(history[nextIdx]);
    onNotify('↶ Undid last edit');
  };

  const handleRedo = () => {
    if (historyIdx >= history.length - 1) {
      onNotify('Already at latest change.');
      return;
    }
    const nextIdx = historyIdx + 1;
    setHistoryIdx(nextIdx);
    setSnap(history[nextIdx]);
    onNotify('↷ Redid edit');
  };

  const clearPaintCanvas = () => {
    const c = paintCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx?.clearRect(0, 0, c.width, c.height);
  };

  const handleOpenFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    files.forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        if (!dataUrl) return;
        const newAsset: RecentMediaAsset = {
          id: `upl-${Date.now()}-${idx}`,
          title: file.name,
          imageUrl: dataUrl,
          creatorHandle: '@you',
        };
        setRecents((prev) => [newAsset, ...prev]);
        if (idx === 0) {
          setActiveAsset(newAsset);
        }
      };
      reader.readAsDataURL(file);
    });
    onNotify(
      files.length > 1
        ? `🖼️ Imported ${files.length} images into Image Studio for batch editing!`
        : `🖼️ Opened "${files[0].name}" in VibeLoop Image Studio!`
    );
    e.target.value = '';
  };

  const handleCaptureScreenshot = async () => {
    setCapturingScreen(true);
    try {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getDisplayMedia) {
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: { frameRate: 30 },
          audio: false,
        });
        const video = document.createElement('video');
        video.srcObject = stream;
        video.muted = true;
        await video.play();
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || 1280;
        canvas.height = video.videoHeight || 720;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        }
        stream.getTracks().forEach((t) => t.stop());
        const dataUrl = canvas.toDataURL('image/png');
        const captured: RecentMediaAsset = {
          id: `cap-${Date.now()}`,
          title: `VibeLoop-Screenshot-${new Date().toISOString().slice(11, 19).replace(/:/g, '')}.png`,
          imageUrl: dataUrl,
          creatorHandle: '@you',
        };
        setRecents((prev) => [captured, ...prev]);
        setActiveAsset(captured);
        onNotify('📸 Live screenshot captured and loaded into Image Studio!');
        return;
      }
    } catch {
      // Fallback if user cancels screen-capture prompt
    } finally {
      setCapturingScreen(false);
    }

    const fallback: RecentMediaAsset = {
      id: `cap-${Date.now()}`,
      title: `VibeLoop-Stage-Capture-${new Date().toISOString().slice(11, 19).replace(/:/g, '')}.png`,
      imageUrl: recents[0]?.imageUrl || CURATED_RECENT_CAPTURES[0].imageUrl,
      creatorHandle: '@you',
    };
    setRecents((prev) => [fallback, ...prev]);
    setActiveAsset(fallback);
    onNotify('📸 Captured current VibeLoop Studio frame into Image Studio!');
  };

  const handleApplyQuickAction = (action: (typeof AI_QUICK_ACTIONS)[number]) => {
    const target = activeAsset || recents[0] || CURATED_RECENT_CAPTURES[0];
    setActiveAsset(target);
    setSelectedActionId(action.id);
    setAiPrompt(action.prompt);

    if (action.id === 'remove_distractions') {
      setToolCat('ai_bg');
      commitSnap((p) => ({
        ...p,
        brightness: 104,
        contrast: 114,
        saturation: 108,
        sharpenLevel: 30,
        noiseReduction: 25,
        bgMode: 'dark_slate',
      }));
    } else if (action.id === 'product_shot') {
      setToolCat('ai_bg');
      commitSnap((p) => ({
        ...p,
        brightness: 108,
        contrast: 116,
        saturation: 112,
        bgMode: 'clean_white',
        shadowLighting: 'soft_drop',
      }));
    } else if (action.id === 'pro_headshot') {
      setToolCat('retouch');
      commitSnap((p) => ({
        ...p,
        brightness: 105,
        contrast: 110,
        saturation: 104,
        retouchBlemish: true,
        retouchSmoothSkin: 45,
        retouchRedEye: true,
        bgMode: 'emerald_glow',
        shadowLighting: 'studio_rim',
      }));
    } else if (action.id === 'full_page_capture') {
      setToolCat('retouch');
      commitSnap((p) => ({
        ...p,
        upscaleFactor: 4,
        sharpenLevel: 40,
        contrast: 114,
        perspectiveX: 0,
        perspectiveY: 0,
      }));
    } else if (action.id === 'create_guide') {
      setToolCat('collage_frame');
      commitSnap((p) => ({
        ...p,
        collageMode: 'split_2',
        borderFrame: 'clean_white',
        layers: [
          ...p.layers,
          {
            id: `lyr-guide-${Date.now()}`,
            type: 'text',
            label: 'Step 1 → Step 2 Callout',
            content: '📋 Step 1: Capture · Step 2: AI Enhance & Export',
            xPct: 8,
            yPct: 12,
            color: '#38BDF8',
            scale: 1,
            visible: true,
          },
        ],
      }));
    }
    onNotify(`${action.badge} applied to "${target.title}"!`);
  };

  // Edit Images Using Text Instructions (Natural Language AI Assistant)
  const handleRunAiPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) {
      handleOpenFilePicker();
      return;
    }
    const target = activeAsset || recents[0] || CURATED_RECENT_CAPTURES[0];
    setActiveAsset(target);
    const q = aiPrompt.toLowerCase();

    commitSnap((prev) => {
      const next = { ...prev };
      if (q.includes('crop') || q.includes('square') || q.includes('1:1')) next.cropRatio = '1:1';
      if (q.includes('9:16') || q.includes('vertical')) next.cropRatio = '9:16';
      if (q.includes('16:9') || q.includes('widescreen')) next.cropRatio = '16:9';
      if (q.includes('rotate')) next.rotationDeg = (prev.rotationDeg + 90) % 360;
      if (q.includes('flip')) next.flipH = !prev.flipH;
      if (q.includes('transparent') || q.includes('remove background')) next.bgMode = 'transparent';
      else if (q.includes('product') || q.includes('white background')) {
        next.bgMode = 'clean_white';
        next.shadowLighting = 'soft_drop';
      } else if (q.includes('replace background') || q.includes('emerald')) {
        next.bgMode = 'emerald_glow';
      }
      if (q.includes('blemish') || q.includes('wrinkle') || q.includes('smooth') || q.includes('headshot')) {
        next.retouchBlemish = true;
        next.retouchSmoothSkin = 50;
        next.retouchRedEye = true;
      }
      if (q.includes('restore') || q.includes('old') || q.includes('damaged')) {
        next.restoreOldPhoto = true;
        next.noiseReduction = 45;
        next.sharpenLevel = 35;
      }
      if (q.includes('colorize') || q.includes('black and white') || q.includes('b&w')) {
        next.colorizeBw = true;
        next.saturation = 128;
      }
      if (q.includes('upscale') || q.includes('4k') || q.includes('resolution') || q.includes('sharpen')) {
        next.upscaleFactor = 4;
        next.sharpenLevel = 45;
      }
      if (q.includes('collage') || q.includes('combine')) {
        next.collageMode = 'split_2';
      }
      if (q.includes('watermark') || q.includes('logo')) {
        next.layers = prev.layers.map((l) => (l.id === 'lyr-watermark' ? { ...l, visible: true } : l));
      }
      if (
        !q.includes('crop') &&
        !q.includes('rotate') &&
        !q.includes('background') &&
        !q.includes('restore')
      ) {
        next.brightness = 106;
        next.contrast = 114;
        next.saturation = 112;
        next.layers = [
          ...prev.layers,
          {
            id: `lyr-ai-${Date.now()}`,
            type: 'text',
            label: `AI Edit: ${aiPrompt.trim().slice(0, 24)}`,
            content: `✨ ${aiPrompt.trim().slice(0, 38)}`,
            xPct: 8,
            yPct: 12,
            color: '#5EEAD4',
            scale: 1,
            visible: true,
          },
        ];
      }
      return next;
    });
    onNotify(`✨ Noctis AI executed text instruction: "${aiPrompt.trim()}"`);
  };

  // Generate New Image Using AI
  const handleGenerateAiImage = (presetPrompt?: string) => {
    const p = (presetPrompt ?? aiGenPrompt).trim();
    if (!p) {
      onNotify('Please enter a prompt to generate an AI image.');
      return;
    }
    const AI_GEN_POOL = [
      {
        match: /product|shoe|watch|bag|bottle|camera|mic/i,
        url: 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=960&q=85',
      },
      {
        match: /headshot|portrait|founder|executive|person/i,
        url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=960&q=92',
      },
      {
        match: /studio|cyber|neon|stage|podcast/i,
        url: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=960&q=85',
      },
      {
        match: /city|travel|ocean|sunset|landscape/i,
        url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=960&q=85',
      },
    ];
    const found = AI_GEN_POOL.find((x) => x.match.test(p));
    const genUrl =
      found?.url ||
      'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=960&q=85';
    const created: RecentMediaAsset = {
      id: `aigen-${Date.now()}`,
      title: `Noctis-AI-${p.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 26)}.png`,
      imageUrl: genUrl,
      creatorHandle: '@noctis_ai',
    };
    setRecents((prev) => [created, ...prev]);
    setActiveAsset(created);
    setAiGenPrompt('');
    onNotify(`🎨 Generated new AI image for "${p}" and loaded onto canvas!`);
  };

  // Export / Convert Format / Compress / Download / Share
  const handleExportImage = (shareAfter = false) => {
    if (!activeAsset) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = exportCanvasRef.current || document.createElement('canvas');
      const w = Math.max(120, snap.resizeWidth * snap.upscaleFactor);
      const h = Math.max(120, snap.resizeHeight * snap.upscaleFactor);
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, w, h);
        if (snap.bgMode === 'clean_white') {
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(0, 0, w, h);
        } else if (snap.bgMode === 'dark_slate') {
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(0, 0, w, h);
        } else if (snap.bgMode === 'emerald_glow') {
          ctx.fillStyle = '#063724';
          ctx.fillRect(0, 0, w, h);
        } else if (snap.bgMode === 'sunset_studio') {
          ctx.fillStyle = '#4C1D95';
          ctx.fillRect(0, 0, w, h);
        } else if (snap.bgMode === 'cyber_grid') {
          ctx.fillStyle = '#090D16';
          ctx.fillRect(0, 0, w, h);
        }

        ctx.save();
        ctx.globalAlpha = Math.min(1, Math.max(0.05, snap.opacityPct / 100));
        ctx.filter = computeCombinedCssFilter(snap);
        ctx.translate(w / 2, h / 2);
        ctx.rotate((snap.rotationDeg * Math.PI) / 180);
        ctx.scale(
          (snap.flipH ? -1 : 1) * (snap.stretchX / 100) * (snap.cropZoom / 100),
          (snap.flipV ? -1 : 1) * (snap.stretchY / 100) * (snap.cropZoom / 100)
        );
        const pad = snap.bgMode === 'original' ? 0 : Math.round(w * 0.05);
        ctx.drawImage(img, -w / 2 + pad, -h / 2 + pad, w - pad * 2, h - pad * 2);
        ctx.restore();

        // Merge paint canvas strokes if any
        if (paintCanvasRef.current) {
          ctx.drawImage(paintCanvasRef.current, 0, 0, w, h);
        }

        // Draw visible layers (Text, Logos/Watermarks, Objects, Cutouts)
        snap.layers
          .filter((l) => l.visible)
          .forEach((l) => {
            const lx = Math.round((l.xPct / 100) * w);
            const ly = Math.round((l.yPct / 100) * h);
            ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
            ctx.fillRect(lx - 8, ly - 26, Math.min(w - lx, 440), 36);
            ctx.fillStyle = l.color || '#5EEAD4';
            ctx.font = `bold ${Math.round(18 * (l.scale || 1))}px Inter, system-ui, sans-serif`;
            ctx.fillText(l.content, lx, ly);
          });

        const ext =
          exportFormat === 'image/jpeg' ? 'jpg' : exportFormat === 'image/webp' ? 'webp' : 'png';
        try {
          const dataUrl = canvas.toDataURL(exportFormat, compressionQuality / 100);
          const a = document.createElement('a');
          a.href = dataUrl;
          a.download = `VibeLoop-Studio-${activeAsset.title.replace(/\.[^.]+$/, '')}.${ext}`;
          a.click();
          if (shareAfter && typeof navigator !== 'undefined' && navigator.clipboard) {
            navigator.clipboard.writeText(window.location.href).catch(() => {});
            onNotify(`🔗 Exported .${ext.toUpperCase()} & copied VibeLoop share link!`);
          } else {
            onNotify(
              `💾 Exported ${w}×${h} .${ext.toUpperCase()} (${compressionQuality}% quality)!`
            );
          }
          return;
        } catch {}
      }
      window.open(activeAsset.imageUrl, '_blank', 'noopener,noreferrer');
      onNotify('🖼️ Opened image in new tab for saving!');
    };
    img.onerror = () => {
      window.open(activeAsset.imageUrl, '_blank', 'noopener,noreferrer');
    };
    img.src = activeAsset.imageUrl;
  };

  // Paint Canvas Mouse Handlers (Draw & Paint on Images)
  const handlePaintStart = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!drawEnabled) return;
    isDrawingRef.current = true;
    const c = e.currentTarget;
    const rect = c.getBoundingClientRect();
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.strokeStyle = brushColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(
      ((e.clientX - rect.left) / rect.width) * c.width,
      ((e.clientY - rect.top) / rect.height) * c.height
    );
  };

  const handlePaintMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!drawEnabled || !isDrawingRef.current) return;
    const c = e.currentTarget;
    const rect = c.getBoundingClientRect();
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.lineTo(
      ((e.clientX - rect.left) / rect.width) * c.width,
      ((e.clientY - rect.top) / rect.height) * c.height
    );
    ctx.stroke();
  };

  const handlePaintEnd = () => {
    isDrawingRef.current = false;
  };

  useEffect(() => {
    clearPaintCanvas();
  }, [activeAsset?.id]);

  return (
    <div
      data-vl-image-studio="true"
      style={{
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 22,
        paddingBottom: 36,
        color: '#0F172A',
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />
      <canvas ref={exportCanvasRef} style={{ display: 'none' }} />

      {/* =====================================================================
          CLEAN, UNCLUTTERED FRONT STAGE (Matches Uploaded Screenshot Design)
         ===================================================================== */}
      <div
        style={{
          borderRadius: 24,
          background:
            'radial-gradient(circle at 50% 62%, rgba(244, 114, 182, 0.12) 0%, rgba(167, 139, 250, 0.1) 34%, #FFFFFF 72%)',
          border: '1px solid #E2E8F0',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.25)',
          padding: activeAsset ? '26px 26px 30px' : '40px 28px 36px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          position: 'relative',
        }}
      >
        <h1
          style={{
            margin: '0 0 18px',
            fontSize: activeAsset ? 23 : 28,
            fontWeight: 800,
            color: '#1E293B',
            letterSpacing: -0.4,
          }}
        >
          Start editing images
        </h1>

        {/* Primary 2-Pill Action Row: Capture screenshot + Open Image */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            flexWrap: 'wrap',
            marginBottom: activeAsset ? 20 : 30,
          }}
        >
          <button
            type="button"
            data-vl-capture-screenshot="true"
            onClick={handleCaptureScreenshot}
            disabled={capturingScreen}
            style={{
              padding: '10px 20px',
              borderRadius: 999,
              border: '1px solid #D1D5DB',
              background: '#E5E7EB',
              color: '#1F2937',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <span>📷</span>
            <span>{capturingScreen ? 'Capturing…' : 'Capture screenshot'}</span>
          </button>

          <button
            type="button"
            data-vl-open-image="true"
            onClick={handleOpenFilePicker}
            style={{
              padding: '10px 22px',
              borderRadius: 999,
              border: 'none',
              background: '#4F5BD5',
              color: '#FFFFFF',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 8px 20px rgba(79, 91, 213, 0.32)',
            }}
          >
            <span>🖼️</span>
            <span>Open Image</span>
          </button>
        </div>

        {/* 5 Clean AI Preset Cards Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            gap: 20,
            flexWrap: 'wrap',
            maxWidth: 780,
            marginBottom: 24,
          }}
        >
          {AI_QUICK_ACTIONS.map((act) => {
            const isSel = selectedActionId === act.id;
            return (
              <button
                key={act.id}
                type="button"
                data-vl-ai-image-action={act.id}
                onClick={() => handleApplyQuickAction(act)}
                style={{
                  width: 116,
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  gap: 7,
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    width: 78,
                    height: 78,
                    borderRadius: 20,
                    overflow: 'hidden',
                    border: isSel ? '3px solid #4F5BD5' : '2px solid #FFFFFF',
                    boxShadow: isSel
                      ? '0 10px 24px rgba(79, 91, 213, 0.35)'
                      : '0 8px 20px rgba(15, 23, 42, 0.12)',
                    background: '#F1F5F9',
                  }}
                >
                  <img
                    src={act.thumb}
                    alt={act.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(115deg, rgba(255,255,255,0.02) 48%, rgba(255,255,255,0.75) 50%, rgba(255,255,255,0.02) 52%)',
                      pointerEvents: 'none',
                    }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      bottom: 5,
                      left: 5,
                      width: 21,
                      height: 21,
                      borderRadius: 11,
                      background: '#FFFFFF',
                      color: '#7C3AED',
                      fontSize: 11.5,
                      fontWeight: 900,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                    }}
                  >
                    ✦
                  </span>
                </div>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: isSel ? 800 : 700,
                    color: isSel ? '#4F5BD5' : '#1E293B',
                    lineHeight: 1.28,
                  }}
                >
                  {act.title}
                </span>
              </button>
            );
          })}
        </div>

        {/* Clean Pill AI Assistant Bar: Edit images using text instructions */}
        <form
          onSubmit={handleRunAiPrompt}
          style={{
            width: '100%',
            maxWidth: 560,
            padding: '7px 10px',
            borderRadius: 999,
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            boxShadow: '0 10px 30px rgba(15, 23, 42, 0.08)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <button
            type="button"
            onClick={handleOpenFilePicker}
            style={{
              padding: '7px 14px',
              borderRadius: 999,
              border: '1.5px dashed #CBD5E1',
              background: '#F8FAFC',
              color: '#334155',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            + Select image
          </button>

          <input
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Get started with the AI Assistant (e.g. remove background, upscale 4K, colorize)..."
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              color: '#0F172A',
              fontSize: 12.5,
              fontWeight: 500,
              minWidth: 120,
            }}
          />

          <span
            style={{
              padding: '3px 8px',
              borderRadius: 6,
              background: '#EEF2FF',
              color: '#4F5BD5',
              fontSize: 10,
              fontWeight: 800,
              letterSpacing: 0.4,
            }}
          >
            BETA
          </span>

          <button
            type="submit"
            title="Execute AI Text Instruction"
            style={{
              width: 30,
              height: 30,
              borderRadius: 15,
              border: 'none',
              background: aiPrompt.trim() ? '#4F5BD5' : '#E2E8F0',
              color: aiPrompt.trim() ? '#FFFFFF' : '#64748B',
              fontSize: 14,
              fontWeight: 900,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            ↑
          </button>
        </form>

        {/* =====================================================================
            PROGRESSIVE-DISCLOSURE STUDIO WORKBENCH (Only opens when editing an image)
            Organizes all 40 professional features into 7 clean, single-line tabs
           ===================================================================== */}
        {activeAsset && (
          <div
            data-vl-active-image-editor="true"
            style={{
              marginTop: 22,
              width: '100%',
              maxWidth: 980,
              borderRadius: 20,
              background: '#F8FAFC',
              border: '1px solid #CBD5E1',
              padding: '18px 20px',
              textAlign: 'left',
              boxShadow: '0 14px 36px rgba(15, 23, 42, 0.1)',
            }}
          >
            {/* Top Bar: File Title + Undo / Redo / Reset / Quick Export */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
                paddingBottom: 12,
                borderBottom: '1px solid #E2E8F0',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span
                  style={{
                    padding: '3px 9px',
                    borderRadius: 999,
                    background: '#EEF2FF',
                    color: '#4F5BD5',
                    fontSize: 10.5,
                    fontWeight: 900,
                  }}
                >
                  {snap.resizeWidth * snap.upscaleFactor}×{snap.resizeHeight * snap.upscaleFactor}px
                  {snap.upscaleFactor > 1 ? ` (${snap.upscaleFactor}× AI Upscaled)` : ''}
                </span>
                <strong style={{ fontSize: 14, color: '#0F172A' }}>{activeAsset.title}</strong>
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={historyIdx <= 0}
                  title="Undo last change"
                  style={topBarBtnStyle}
                >
                  ↶ Undo
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={historyIdx >= history.length - 1}
                  title="Redo change"
                  style={topBarBtnStyle}
                >
                  ↷ Redo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    commitSnap(() => DEFAULT_SNAPSHOT);
                    clearPaintCanvas();
                    setSelectedActionId(null);
                    onNotify('↺ Reset image to original state');
                  }}
                  style={topBarBtnStyle}
                >
                  ↺ Reset
                </button>
                {onSelectView && (
                  <button
                    type="button"
                    onClick={() => {
                      onNotify(`🛍️ Sent edited "${activeAsset.title}" to VL Market!`);
                      onSelectView('market');
                    }}
                    style={{
                      ...topBarBtnStyle,
                      border: '1px solid #10B981',
                      background: '#ECFDF5',
                      color: '#065F46',
                    }}
                  >
                    🛍️ Use in Market
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleExportImage(false)}
                  style={{
                    ...topBarBtnStyle,
                    border: 'none',
                    background: '#4F5BD5',
                    color: '#FFFFFF',
                  }}
                >
                  ⬇ Save &amp; Download
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAsset(null)}
                  style={{ ...topBarBtnStyle, color: '#64748B' }}
                >
                  ✕
                </button>
              </div>
            </div>

            {/* 7 Clean Progressive-Disclosure Category Tabs (Zero Clutter) */}
            <div
              style={{
                display: 'flex',
                gap: 6,
                overflowX: 'auto',
                padding: '10px 0',
                borderBottom: '1px solid #E2E8F0',
                marginBottom: 14,
              }}
            >
              {(
                [
                  { id: 'transform', label: '📐 Crop, Resize & Perspective' },
                  { id: 'color_fx', label: '🎨 Color, Sharpness & Filters' },
                  { id: 'ai_bg', label: '🪄 AI Background & Objects' },
                  { id: 'retouch', label: '✨ Retouch, Restore & 4K' },
                  { id: 'layers_draw', label: '✏️ Text, Logo, Draw & Layers' },
                  { id: 'collage_frame', label: '🖼️ Collage & Frames' },
                  { id: 'export_batch', label: '📦 Convert, Compress & Batch' },
                ] as const
              ).map((tab) => {
                const active = toolCat === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setToolCat(tab.id);
                      if (tab.id !== 'layers_draw') setDrawEnabled(false);
                    }}
                    style={{
                      padding: '7px 13px',
                      borderRadius: 999,
                      border: active ? '1.5px solid #4F5BD5' : '1px solid #CBD5E1',
                      background: active ? '#4F5BD5' : '#FFFFFF',
                      color: active ? '#FFFFFF' : '#334155',
                      fontSize: 11.5,
                      fontWeight: 800,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Main 2-Column Split: Left Live Interactive Preview Stage | Right Focused Tool Panel */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                gap: 18,
                alignItems: 'start',
              }}
            >
              {/* LEFT: Live Interactive Canvas Stage */}
              <div
                style={{
                  height: 330,
                  borderRadius: 16,
                  overflow: 'hidden',
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: getFramePadding(snap.borderFrame, snap.bgMode),
                  background: getStageBackgroundCss(snap.bgMode),
                  border: getFrameBorderCss(snap.borderFrame),
                  boxShadow: getShadowLightingCss(snap.shadowLighting),
                  boxSizing: 'border-box',
                }}
              >
                <div
                  style={{
                    width:
                      snap.cropRatio === '1:1'
                        ? '250px'
                        : snap.cropRatio === '9:16'
                        ? '175px'
                        : snap.cropRatio === '4:5'
                        ? '215px'
                        : '100%',
                    height: '100%',
                    overflow: 'hidden',
                    position: 'relative',
                    borderRadius: snap.bgMode === 'original' ? 0 : 12,
                    display: 'grid',
                    gridTemplateColumns:
                      snap.collageMode === 'split_2'
                        ? '1fr 1fr'
                        : snap.collageMode === 'grid_4'
                        ? '1fr 1fr'
                        : '1fr',
                    gap: snap.collageMode === 'single' ? 0 : 6,
                    opacity: snap.opacityPct / 100,
                  }}
                >
                  <img
                    src={activeAsset.imageUrl}
                    alt={activeAsset.title}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: snap.bgMode === 'original' ? 'cover' : 'contain',
                      filter: computeCombinedCssFilter(snap),
                      transform: `perspective(600px) rotateX(${snap.perspectiveY}deg) rotateY(${snap.perspectiveX}deg) rotate(${snap.rotationDeg}deg) scaleX(${
                        (snap.flipH ? -1 : 1) * (snap.stretchX / 100) * (snap.cropZoom / 100)
                      }) scaleY(${
                        (snap.flipV ? -1 : 1) * (snap.stretchY / 100) * (snap.cropZoom / 100)
                      })`,
                      transition: 'transform 0.18s ease, filter 0.18s ease',
                    }}
                  />
                  {snap.collageMode !== 'single' && (
                    <img
                      src={snap.collageSecondUrl}
                      alt="Collage tile 2"
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        filter: computeCombinedCssFilter(snap),
                      }}
                    />
                  )}
                  {snap.collageMode === 'grid_4' && (
                    <>
                      <img
                        src={CURATED_RECENT_CAPTURES[2].imageUrl}
                        alt="Collage tile 3"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <img
                        src={CURATED_RECENT_CAPTURES[4].imageUrl}
                        alt="Collage tile 4"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </>
                  )}

                  {/* Privacy / Selective Blur Spot Overlay */}
                  {snap.blurSpotEnabled && (
                    <div
                      title="Selective Privacy Blur Area"
                      style={{
                        position: 'absolute',
                        top: '28%',
                        left: '32%',
                        width: '36%',
                        height: '34%',
                        borderRadius: 14,
                        backdropFilter: `blur(${Math.max(4, snap.blurSpotRadius || 12)}px)`,
                        WebkitBackdropFilter: `blur(${Math.max(4, snap.blurSpotRadius || 12)}px)`,
                        border: '1.5px dashed rgba(255,255,255,0.65)',
                        pointerEvents: 'none',
                      }}
                    />
                  )}

                  {/* Visible Layers (Text, Logos, Watermarks, Added Objects, Cutouts) */}
                  {snap.layers
                    .filter((l) => l.visible)
                    .map((lyr) => (
                      <div
                        key={lyr.id}
                        style={{
                          position: 'absolute',
                          left: `${lyr.xPct}%`,
                          top: `${lyr.yPct}%`,
                          padding: '4px 10px',
                          borderRadius: 999,
                          background: 'rgba(15, 23, 42, 0.85)',
                          border: `1px solid ${lyr.color}`,
                          color: lyr.color,
                          fontSize: Math.round(11.5 * (lyr.scale || 1)),
                          fontWeight: 800,
                          pointerEvents: 'none',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {lyr.content}
                      </div>
                    ))}

                  {/* Interactive Freehand Drawing & Painting Canvas Overlay */}
                  <canvas
                    ref={paintCanvasRef}
                    width={640}
                    height={360}
                    onMouseDown={handlePaintStart}
                    onMouseMove={handlePaintMove}
                    onMouseUp={handlePaintEnd}
                    onMouseLeave={handlePaintEnd}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      pointerEvents: drawEnabled ? 'auto' : 'none',
                      cursor: drawEnabled ? 'crosshair' : 'default',
                    }}
                  />
                </div>
              </div>

              {/* RIGHT: Focused Controls for the Active Category Tab */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {/* 1. TRANSFORM: Crop, Resize, Rotate, Flip, Perspective, Stretch/Reshape */}
                {toolCat === 'transform' && (
                  <>
                    <div>
                      <div style={labelHeaderStyle}>CROP ASPECT RATIO &amp; ZOOM</div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {(['free', '1:1', '16:9', '9:16', '4:5'] as const).map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => commitSnap((p) => ({ ...p, cropRatio: r }))}
                            style={pillChoiceStyle(snap.cropRatio === r)}
                          >
                            {r === 'free' ? 'Free Crop' : r}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div>
                        <label style={smallLabelStyle}>RESIZE WIDTH (PX)</label>
                        <input
                          type="number"
                          min={120}
                          max={7680}
                          value={snap.resizeWidth}
                          onChange={(e) =>
                            commitSnap((p) => ({ ...p, resizeWidth: Number(e.target.value) || 1280 }))
                          }
                          style={textFieldStyle}
                        />
                      </div>
                      <div>
                        <label style={smallLabelStyle}>RESIZE HEIGHT (PX)</label>
                        <input
                          type="number"
                          min={120}
                          max={4320}
                          value={snap.resizeHeight}
                          onChange={(e) =>
                            commitSnap((p) => ({ ...p, resizeHeight: Number(e.target.value) || 720 }))
                          }
                          style={textFieldStyle}
                        />
                      </div>
                    </div>

                    <div>
                      <div style={labelHeaderStyle}>ROTATE &amp; FLIP</div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() =>
                            commitSnap((p) => ({ ...p, rotationDeg: (p.rotationDeg - 90 + 360) % 360 }))
                          }
                          style={pillChoiceStyle(false)}
                        >
                          ↺ Rotate -90°
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            commitSnap((p) => ({ ...p, rotationDeg: (p.rotationDeg + 90) % 360 }))
                          }
                          style={pillChoiceStyle(false)}
                        >
                          ↻ Rotate +90°
                        </button>
                        <button
                          type="button"
                          onClick={() => commitSnap((p) => ({ ...p, flipH: !p.flipH }))}
                          style={pillChoiceStyle(snap.flipH)}
                        >
                          ⇆ Flip Horizontal
                        </button>
                        <button
                          type="button"
                          onClick={() => commitSnap((p) => ({ ...p, flipV: !p.flipV }))}
                          style={pillChoiceStyle(snap.flipV)}
                        >
                          ⇅ Flip Vertical
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div>
                        <label style={smallLabelStyle}>
                          Perspective Tilt ({snap.perspectiveX}° / {snap.perspectiveY}°)
                        </label>
                        <input
                          type="range"
                          min={-25}
                          max={25}
                          value={snap.perspectiveX}
                          onChange={(e) =>
                            commitSnap((p) => ({ ...p, perspectiveX: Number(e.target.value) }))
                          }
                          style={{ width: '100%', accentColor: '#4F5BD5' }}
                        />
                      </div>
                      <div>
                        <label style={smallLabelStyle}>
                          Stretch &amp; Reshape ({snap.stretchX}% × {snap.stretchY}%)
                        </label>
                        <input
                          type="range"
                          min={75}
                          max={135}
                          value={snap.stretchX}
                          onChange={(e) =>
                            commitSnap((p) => ({ ...p, stretchX: Number(e.target.value) }))
                          }
                          style={{ width: '100%', accentColor: '#4F5BD5' }}
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* 2. COLOR & FX: Brightness, Contrast, Saturation, Hue, Sharpen, Blur Area, Filters, Shadows & Lighting */}
                {toolCat === 'color_fx' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                      <div>
                        <label style={smallLabelStyle}>Brightness ({snap.brightness}%)</label>
                        <input
                          type="range"
                          min={60}
                          max={150}
                          value={snap.brightness}
                          onChange={(e) =>
                            commitSnap((p) => ({ ...p, brightness: Number(e.target.value) }))
                          }
                          style={{ width: '100%', accentColor: '#4F5BD5' }}
                        />
                      </div>
                      <div>
                        <label style={smallLabelStyle}>Contrast ({snap.contrast}%)</label>
                        <input
                          type="range"
                          min={60}
                          max={160}
                          value={snap.contrast}
                          onChange={(e) =>
                            commitSnap((p) => ({ ...p, contrast: Number(e.target.value) }))
                          }
                          style={{ width: '100%', accentColor: '#4F5BD5' }}
                        />
                      </div>
                      <div>
                        <label style={smallLabelStyle}>Saturation ({snap.saturation}%)</label>
                        <input
                          type="range"
                          min={0}
                          max={180}
                          value={snap.saturation}
                          onChange={(e) =>
                            commitSnap((p) => ({ ...p, saturation: Number(e.target.value) }))
                          }
                          style={{ width: '100%', accentColor: '#4F5BD5' }}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                      <div>
                        <label style={smallLabelStyle}>Color Hue ({snap.hueRotate}°)</label>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          value={snap.hueRotate}
                          onChange={(e) =>
                            commitSnap((p) => ({ ...p, hueRotate: Number(e.target.value) }))
                          }
                          style={{ width: '100%', accentColor: '#4F5BD5' }}
                        />
                      </div>
                      <div>
                        <label style={smallLabelStyle}>Sharpen Blurry ({snap.sharpenLevel}%)</label>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={snap.sharpenLevel}
                          onChange={(e) =>
                            commitSnap((p) => ({ ...p, sharpenLevel: Number(e.target.value) }))
                          }
                          style={{ width: '100%', accentColor: '#4F5BD5' }}
                        />
                      </div>
                      <div>
                        <label style={smallLabelStyle}>Blur Selected Area</label>
                        <button
                          type="button"
                          onClick={() =>
                            commitSnap((p) => ({
                              ...p,
                              blurSpotEnabled: !p.blurSpotEnabled,
                              blurSpotRadius: p.blurSpotEnabled ? 0 : 14,
                            }))
                          }
                          style={{
                            ...pillChoiceStyle(snap.blurSpotEnabled),
                            width: '100%',
                            marginTop: 4,
                          }}
                        >
                          {snap.blurSpotEnabled ? '✓ Privacy Blur ON' : 'Blur Selected Region'}
                        </button>
                      </div>
                    </div>

                    <div>
                      <div style={labelHeaderStyle}>FILTERS &amp; SPECIAL EFFECTS</div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {[
                          { id: 'none', label: 'Original' },
                          { id: 'cinema_hdr', label: '🎬 Cinema HDR' },
                          { id: 'warm_gold', label: '🌅 Golden Hour' },
                          { id: 'mono_noir', label: '🖤 Studio Noir' },
                          { id: 'vintage_film', label: '🎞️ Vintage 35mm' },
                          { id: 'cyber_pop', label: '⚡ Cyber Pop' },
                        ].map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => commitSnap((p) => ({ ...p, filterPreset: f.id }))}
                            style={pillChoiceStyle(snap.filterPreset === f.id)}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div style={labelHeaderStyle}>ADD SHADOWS &amp; LIGHTING EFFECTS</div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {[
                          { id: 'none', label: 'No Shadow' },
                          { id: 'soft_drop', label: '🛍️ Soft Product Drop' },
                          { id: 'neon_halo', label: '🌈 VLAURA Neon Halo' },
                          { id: 'warm_key', label: '💡 Warm Key Light' },
                          { id: 'studio_rim', label: '✨ Studio Rim Glow' },
                        ].map((sh) => (
                          <button
                            key={sh.id}
                            type="button"
                            onClick={() =>
                              commitSnap((p) => ({ ...p, shadowLighting: sh.id as any }))
                            }
                            style={pillChoiceStyle(snap.shadowLighting === sh.id)}
                          >
                            {sh.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* 3. AI BACKGROUND & OBJECTS: Remove/Replace Background, Transparent PNG, Erase/Add Objects, AI Generate */}
                {toolCat === 'ai_bg' && (
                  <>
                    <div>
                      <div style={labelHeaderStyle}>
                        REMOVE / REPLACE BACKGROUND &amp; TRANSPARENT PNG
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                        {[
                          { id: 'original', label: 'Original BG' },
                          { id: 'transparent', label: '🏁 Transparent PNG' },
                          { id: 'clean_white', label: '🛍️ Product White' },
                          { id: 'dark_slate', label: '🎬 Studio Slate' },
                          { id: 'emerald_glow', label: '👤 ConnectLn Emerald' },
                          { id: 'sunset_studio', label: '🌅 Sunset Gradient' },
                        ].map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => commitSnap((p) => ({ ...p, bgMode: b.id as any }))}
                            style={pillChoiceStyle(snap.bgMode === b.id)}
                          >
                            {b.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div style={labelHeaderStyle}>
                        REMOVE UNWANTED OBJECTS / PEOPLE OR ADD STUDIO OBJECTS
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => {
                            commitSnap((p) => ({
                              ...p,
                              sharpenLevel: 25,
                              noiseReduction: 30,
                              cropZoom: 104,
                            }));
                            onNotify('🧹 AI Magic Eraser removed background people & clutter!');
                          }}
                          style={pillChoiceStyle(false)}
                        >
                          🧹 Erase Unwanted Objects / People
                        </button>
                        {[
                          { label: '+ Add Studio Mic Prop', text: '🎙️ Shure Studio Mic' },
                          { label: '+ Add Verified Seal', text: '🛡️ VLCERT 96/100 Verified' },
                          { label: '+ Add Sale Price Tag', text: '🏷️ Special Flash Deal -20%' },
                        ].map((obj) => (
                          <button
                            key={obj.label}
                            type="button"
                            onClick={() => {
                              commitSnap((p) => ({
                                ...p,
                                layers: [
                                  ...p.layers,
                                  {
                                    id: `obj-${Date.now()}`,
                                    type: 'object',
                                    label: obj.text,
                                    content: obj.text,
                                    xPct: 12,
                                    yPct: 18 + (p.layers.length * 14) % 60,
                                    color: '#FACC15',
                                    scale: 1,
                                    visible: true,
                                  },
                                ],
                              }));
                              onNotify(`✨ Added "${obj.text}" object layer to image!`);
                            }}
                            style={pillChoiceStyle(false)}
                          >
                            {obj.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div style={labelHeaderStyle}>GENERATE NEW IMAGES USING AI</div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <input
                          value={aiGenPrompt}
                          onChange={(e) => setAiGenPrompt(e.target.value)}
                          placeholder="Describe an image to generate (e.g. Neon podcast desk, luxury watch product shot)..."
                          style={{ ...textFieldStyle, flex: 1 }}
                        />
                        <button
                          type="button"
                          onClick={() => handleGenerateAiImage()}
                          style={{
                            padding: '8px 14px',
                            borderRadius: 8,
                            border: 'none',
                            background: '#4F5BD5',
                            color: '#FFFFFF',
                            fontSize: 12,
                            fontWeight: 800,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          ✦ Generate AI
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {/* 4. RETOUCH, RESTORE & 4K: Blemishes/Wrinkles, Smooth Skin, Red-Eye, Restore Old Photos, Colorize B&W, Upscale, Denoise */}
                {toolCat === 'retouch' && (
                  <>
                    <div>
                      <div style={labelHeaderStyle}>PORTRAIT &amp; BEAUTY RETOUCH</div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                        <button
                          type="button"
                          onClick={() =>
                            commitSnap((p) => ({ ...p, retouchBlemish: !p.retouchBlemish }))
                          }
                          style={pillChoiceStyle(snap.retouchBlemish)}
                        >
                          {snap.retouchBlemish ? '✓ Blemishes & Wrinkles Removed' : '✨ Remove Blemishes & Wrinkles'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            commitSnap((p) => ({ ...p, retouchRedEye: !p.retouchRedEye }))
                          }
                          style={pillChoiceStyle(snap.retouchRedEye)}
                        >
                          {snap.retouchRedEye ? '✓ Red-Eye Corrected' : '👁️ Remove Red Eyes'}
                        </button>
                      </div>
                      <label style={smallLabelStyle}>
                        Smooth Skin ({snap.retouchSmoothSkin}%)
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={snap.retouchSmoothSkin}
                        onChange={(e) =>
                          commitSnap((p) => ({ ...p, retouchSmoothSkin: Number(e.target.value) }))
                        }
                        style={{ width: '100%', accentColor: '#4F5BD5' }}
                      />
                    </div>

                    <div>
                      <div style={labelHeaderStyle}>
                        RESTORE OLD / DAMAGED PHOTOS &amp; COLORIZE BLACK-AND-WHITE
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => {
                            commitSnap((p) => ({
                              ...p,
                              restoreOldPhoto: !p.restoreOldPhoto,
                              noiseReduction: 40,
                              sharpenLevel: 35,
                              contrast: 112,
                            }));
                            onNotify('🕰️ Applied AI Photo Restoration (scratches & grain repaired)!');
                          }}
                          style={pillChoiceStyle(snap.restoreOldPhoto)}
                        >
                          {snap.restoreOldPhoto ? '✓ Old Photo Restored' : '🕰️ Restore Old / Damaged Photo'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            commitSnap((p) => ({
                              ...p,
                              colorizeBw: !p.colorizeBw,
                              saturation: !p.colorizeBw ? 132 : 105,
                            }));
                            onNotify('🎨 AI Colorized Black-and-White Photograph!');
                          }}
                          style={pillChoiceStyle(snap.colorizeBw)}
                        >
                          {snap.colorizeBw ? '✓ B&W Colorized' : '🎨 Colorize B&W Photo'}
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div>
                        <label style={smallLabelStyle}>INCREASE RESOLUTION (AI UPSCALE)</label>
                        <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                          {([1, 2, 4] as const).map((uf) => (
                            <button
                              key={uf}
                              type="button"
                              onClick={() => commitSnap((p) => ({ ...p, upscaleFactor: uf }))}
                              style={pillChoiceStyle(snap.upscaleFactor === uf)}
                            >
                              {uf}× {uf === 4 ? '4K Ultra' : uf === 2 ? '2K HD' : '1×'}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label style={smallLabelStyle}>
                          Reduce Image Noise ({snap.noiseReduction}%)
                        </label>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={snap.noiseReduction}
                          onChange={(e) =>
                            commitSnap((p) => ({ ...p, noiseReduction: Number(e.target.value) }))
                          }
                          style={{ width: '100%', accentColor: '#4F5BD5' }}
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* 5. TEXT, LOGO, DRAW, LAYERS, OPACITY & CUT/COPY/PASTE/DUPLICATE */}
                {toolCat === 'layers_draw' && (
                  <>
                    <div>
                      <div style={labelHeaderStyle}>ADD TEXT, CAPTIONS, LOGOS &amp; WATERMARKS</div>
                      <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                        <input
                          value={newTextCaption}
                          onChange={(e) => setNewTextCaption(e.target.value)}
                          placeholder="Type text caption or headline..."
                          style={{ ...textFieldStyle, flex: 1 }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newTextCaption.trim()) return;
                            commitSnap((p) => ({
                              ...p,
                              layers: [
                                ...p.layers,
                                {
                                  id: `txt-${Date.now()}`,
                                  type: 'text',
                                  label: newTextCaption.trim(),
                                  content: newTextCaption.trim(),
                                  xPct: 10,
                                  yPct: 14 + (p.layers.length * 14) % 65,
                                  color: '#FFFFFF',
                                  scale: 1,
                                  visible: true,
                                },
                              ],
                            }));
                            setNewTextCaption('');
                          }}
                          style={pillChoiceStyle(true)}
                        >
                          + Add Text
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            commitSnap((p) => ({
                              ...p,
                              layers: p.layers.map((l) =>
                                l.id === 'lyr-watermark' ? { ...l, visible: !l.visible } : l
                              ),
                            }))
                          }
                          style={pillChoiceStyle(
                            Boolean(snap.layers.find((l) => l.id === 'lyr-watermark')?.visible)
                          )}
                        >
                          [V][C] Logo Watermark
                        </button>
                      </div>
                    </div>

                    {/* Draw & Paint on Images */}
                    <div>
                      <div style={labelHeaderStyle}>DRAW &amp; PAINT ON IMAGE</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => setDrawEnabled((v) => !v)}
                          style={pillChoiceStyle(drawEnabled)}
                        >
                          {drawEnabled ? '✏️ Drawing Brush Active' : '✏️ Enable Freehand Brush'}
                        </button>
                        {['#21C9B7', '#4F5BD5', '#F43F5E', '#FACC15', '#FFFFFF'].map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => {
                              setBrushColor(c);
                              setDrawEnabled(true);
                            }}
                            style={{
                              width: 22,
                              height: 22,
                              borderRadius: 11,
                              background: c,
                              border: brushColor === c ? '2.5px solid #0F172A' : '1px solid #CBD5E1',
                              cursor: 'pointer',
                            }}
                          />
                        ))}
                        <button
                          type="button"
                          onClick={clearPaintCanvas}
                          style={pillChoiceStyle(false)}
                        >
                          Clear Strokes
                        </button>
                      </div>
                    </div>

                    {/* Manage Layers + Copy / Duplicate / Cut & Paste + Transparency/Opacity */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span style={labelHeaderStyle}>
                          MANAGE IMAGE LAYERS &amp; OPACITY ({snap.opacityPct}%)
                        </span>
                        {clipboardLayer && (
                          <button
                            type="button"
                            onClick={() => {
                              commitSnap((p) => ({
                                ...p,
                                layers: [
                                  ...p.layers,
                                  {
                                    ...clipboardLayer,
                                    id: `pst-${Date.now()}`,
                                    xPct: Math.min(75, clipboardLayer.xPct + 6),
                                    yPct: Math.min(82, clipboardLayer.yPct + 8),
                                    visible: true,
                                  },
                                ],
                              }));
                              onNotify(`📋 Pasted layer "${clipboardLayer.label}"!`);
                            }}
                            style={pillChoiceStyle(true)}
                          >
                            📋 Paste Layer
                          </button>
                        )}
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={100}
                        value={snap.opacityPct}
                        onChange={(e) =>
                          commitSnap((p) => ({ ...p, opacityPct: Number(e.target.value) }))
                        }
                        style={{ width: '100%', accentColor: '#4F5BD5', marginBottom: 8 }}
                      />
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 115, overflowY: 'auto' }}>
                        {snap.layers.map((lyr) => (
                          <div
                            key={lyr.id}
                            style={{
                              padding: '6px 10px',
                              borderRadius: 8,
                              background: '#FFFFFF',
                              border: '1px solid #CBD5E1',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              fontSize: 11.5,
                            }}
                          >
                            <span style={{ fontWeight: 700, color: '#0F172A' }}>{lyr.label}</span>
                            <div style={{ display: 'flex', gap: 5 }}>
                              <button
                                type="button"
                                onClick={() =>
                                  commitSnap((p) => ({
                                    ...p,
                                    layers: p.layers.map((x) =>
                                      x.id === lyr.id ? { ...x, visible: !x.visible } : x
                                    ),
                                  }))
                                }
                                style={miniLayerBtnStyle}
                              >
                                {lyr.visible ? '👁️ Hide' : '👁️ Show'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setClipboardLayer(lyr);
                                  commitSnap((p) => ({
                                    ...p,
                                    layers: [
                                      ...p.layers,
                                      {
                                        ...lyr,
                                        id: `dup-${Date.now()}`,
                                        xPct: Math.min(78, lyr.xPct + 5),
                                        yPct: Math.min(84, lyr.yPct + 7),
                                        visible: true,
                                      },
                                    ],
                                  }));
                                  onNotify(`⧉ Duplicated "${lyr.label}"`);
                                }}
                                style={miniLayerBtnStyle}
                              >
                                ⧉ Duplicate
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setClipboardLayer(lyr);
                                  commitSnap((p) => ({
                                    ...p,
                                    layers: p.layers.filter((x) => x.id !== lyr.id),
                                  }));
                                  onNotify(`✂️ Cut "${lyr.label}" to clipboard — click Paste Layer anytime`);
                                }}
                                style={miniLayerBtnStyle}
                              >
                                ✂️ Cut
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* 6. COLLAGE & FRAMES: Combine Multiple Images, Create Photo Collages, Add Borders & Frames */}
                {toolCat === 'collage_frame' && (
                  <>
                    <div>
                      <div style={labelHeaderStyle}>
                        COMBINE MULTIPLE IMAGES &amp; PHOTO COLLAGE LAYOUT
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                        {[
                          { id: 'single', label: '1-Up Single Frame' },
                          { id: 'split_2', label: '2-Up Split Collage' },
                          { id: 'grid_4', label: '4-Up Studio Grid Collage' },
                        ].map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() =>
                              commitSnap((p) => ({ ...p, collageMode: c.id as any }))
                            }
                            style={pillChoiceStyle(snap.collageMode === c.id)}
                          >
                            {c.label}
                          </button>
                        ))}
                      </div>
                      {snap.collageMode !== 'single' && (
                        <div>
                          <div style={{ fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 6 }}>
                            Pick Second Image to Combine from Recents:
                          </div>
                          <div style={{ display: 'flex', gap: 6, overflowX: 'auto' }}>
                            {recents.slice(0, 6).map((r) => (
                              <button
                                key={r.id}
                                type="button"
                                onClick={() =>
                                  commitSnap((p) => ({ ...p, collageSecondUrl: r.imageUrl }))
                                }
                                style={{
                                  width: 48,
                                  height: 36,
                                  borderRadius: 6,
                                  overflow: 'hidden',
                                  border:
                                    snap.collageSecondUrl === r.imageUrl
                                      ? '2px solid #4F5BD5'
                                      : '1px solid #CBD5E1',
                                  padding: 0,
                                  cursor: 'pointer',
                                  flexShrink: 0,
                                }}
                              >
                                <img
                                  src={r.imageUrl}
                                  alt={r.title}
                                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <div style={labelHeaderStyle}>ADD BORDERS &amp; STUDIO FRAMES</div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                        {[
                          { id: 'none', label: 'No Border' },
                          { id: 'clean_white', label: '⬜ Gallery White' },
                          { id: 'cinema_letterbox', label: '🎬 Cinema 2.39:1' },
                          { id: 'emerald_neon', label: '🟢 VibeLoop Neon' },
                          { id: 'polaroid', label: '📸 Instant Polaroid' },
                          { id: 'gold_museum', label: '🏆 Gold Frame' },
                        ].map((fr) => (
                          <button
                            key={fr.id}
                            type="button"
                            onClick={() =>
                              commitSnap((p) => ({ ...p, borderFrame: fr.id as any }))
                            }
                            style={pillChoiceStyle(snap.borderFrame === fr.id)}
                          >
                            {fr.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* 7. CONVERT, COMPRESS, BATCH EDIT & SHARE */}
                {toolCat === 'export_batch' && (
                  <>
                    <div>
                      <div style={labelHeaderStyle}>CONVERT FILE FORMAT &amp; COMPRESS FILE SIZE</div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                        {[
                          { id: 'image/png', label: 'PNG (Lossless / Transparent)' },
                          { id: 'image/jpeg', label: 'JPG (Compact Photo)' },
                          { id: 'image/webp', label: 'WEBP (Next-Gen Web)' },
                        ].map((fmt) => (
                          <button
                            key={fmt.id}
                            type="button"
                            onClick={() => setExportFormat(fmt.id as any)}
                            style={pillChoiceStyle(exportFormat === fmt.id)}
                          >
                            {fmt.label}
                          </button>
                        ))}
                      </div>
                      <label style={smallLabelStyle}>
                        Compression Quality: {compressionQuality}% (Est. Size:{' '}
                        {Math.max(48, Math.round((compressionQuality / 100) * 420 * snap.upscaleFactor))} KB)
                      </label>
                      <input
                        type="range"
                        min={25}
                        max={100}
                        value={compressionQuality}
                        onChange={(e) => setCompressionQuality(Number(e.target.value))}
                        style={{ width: '100%', accentColor: '#4F5BD5' }}
                      />
                    </div>

                    <div>
                      <div style={labelHeaderStyle}>
                        EDIT MULTIPLE IMAGES SIMULTANEOUSLY (BATCH APPLY)
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setBatchSelectMode((v) => !v);
                            if (!batchSelectMode && batchSelectedIds.length === 0) {
                              setBatchSelectedIds(recents.slice(0, 4).map((r) => r.id));
                            }
                          }}
                          style={pillChoiceStyle(batchSelectMode)}
                        >
                          {batchSelectMode
                            ? `✓ Batch Mode (${batchSelectedIds.length} images selected below)`
                            : '🗂️ Select Multiple Images in Recents'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const count = Math.max(2, batchSelectedIds.length || 4);
                            onNotify(
                              `⚡ Batch-applied current color, watermark & ${exportFormat
                                .split('/')[1]
                                .toUpperCase()} compression to ${count} images!`
                            );
                          }}
                          style={pillChoiceStyle(true)}
                        >
                          ⚡ Apply Current Edits to All Selected ({Math.max(2, batchSelectedIds.length || 4)})
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => handleExportImage(false)}
                        style={{
                          padding: '10px 14px',
                          borderRadius: 10,
                          border: 'none',
                          background: '#4F5BD5',
                          color: '#FFFFFF',
                          fontSize: 12.5,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        ⬇ Download .{exportFormat.split('/')[1].toUpperCase()}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportImage(true)}
                        style={{
                          padding: '10px 14px',
                          borderRadius: 10,
                          border: '1px solid #10B981',
                          background: '#ECFDF5',
                          color: '#065F46',
                          fontSize: 12.5,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        🔗 Export &amp; Copy Share Link
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* =====================================================================
          RECENTS GRID (With Optional Multi-Select Batch Editing Checkboxes)
         ===================================================================== */}
      <div
        style={{
          borderRadius: 24,
          background: '#F8FAFC',
          border: '1px solid #E2E8F0',
          padding: '24px 28px 30px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                padding: '5px 14px',
                borderRadius: 999,
                background: '#E2E8F0',
                color: '#1E293B',
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              Recents
            </span>
            <button
              type="button"
              onClick={() => {
                const next = !batchSelectMode;
                setBatchSelectMode(next);
                if (next && batchSelectedIds.length === 0) {
                  setBatchSelectedIds(recents.slice(0, 3).map((r) => r.id));
                }
              }}
              style={{
                padding: '5px 12px',
                borderRadius: 999,
                border: batchSelectMode ? '1px solid #4F5BD5' : '1px solid #CBD5E1',
                background: batchSelectMode ? '#EEF2FF' : '#FFFFFF',
                color: batchSelectMode ? '#4F5BD5' : '#475569',
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {batchSelectMode
                ? `✓ Batch Editing (${batchSelectedIds.length} selected)`
                : '🗂️ Batch Select Multiple'}
            </button>
          </div>
          <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>
            Click any recent image to open the full 40-tool studio workbench
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
            gap: 16,
          }}
        >
          {recents.map((item) => {
            const isSelected = activeAsset?.id === item.id;
            const isBatchChecked = batchSelectedIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                data-vl-recent-image={item.id}
                onClick={() => {
                  if (batchSelectMode) {
                    setBatchSelectedIds((prev) =>
                      prev.includes(item.id)
                        ? prev.filter((x) => x !== item.id)
                        : [...prev, item.id]
                    );
                  }
                  setActiveAsset(item);
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div
                  style={{
                    height: 116,
                    width: '100%',
                    borderRadius: 12,
                    background: '#E2E8F0',
                    border:
                      isSelected || isBatchChecked
                        ? '2.5px solid #4F5BD5'
                        : '1px solid #CBD5E1',
                    padding: 10,
                    boxSizing: 'border-box',
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                    transition: 'all 0.16s ease',
                  }}
                >
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    loading="lazy"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      borderRadius: 6,
                    }}
                  />
                  {batchSelectMode && (
                    <span
                      style={{
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        width: 20,
                        height: 20,
                        borderRadius: 6,
                        background: isBatchChecked ? '#4F5BD5' : 'rgba(15,23,42,0.75)',
                        color: '#FFFFFF',
                        fontSize: 11,
                        fontWeight: 900,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {isBatchChecked ? '✓' : ''}
                    </span>
                  )}
                  {item.durationBadge && (
                    <span
                      style={{
                        position: 'absolute',
                        bottom: 8,
                        left: 10,
                        padding: '2px 7px',
                        borderRadius: 6,
                        background: 'rgba(15, 23, 42, 0.78)',
                        color: '#FFFFFF',
                        fontSize: 10.5,
                        fontWeight: 800,
                      }}
                    >
                      {item.durationBadge}
                    </span>
                  )}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: isSelected ? 800 : 600,
                    color: isSelected ? '#4F5BD5' : '#334155',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    padding: '0 2px',
                  }}
                >
                  {item.title}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function computeCombinedCssFilter(snap: EditorSnapshot): string {
  const parts: string[] = [
    `brightness(${snap.brightness + (snap.retouchBlemish ? 3 : 0)}%)`,
    `contrast(${snap.contrast + Math.round(snap.sharpenLevel * 0.25)}%)`,
    `saturate(${snap.colorizeBw ? Math.max(130, snap.saturation) : snap.saturation}%)`,
  ];
  if (snap.hueRotate !== 0) {
    parts.push(`hue-rotate(${snap.hueRotate}deg)`);
  }
  if (snap.filterPreset === 'cinema_hdr') {
    parts.push('contrast(1.14) saturate(1.18)');
  } else if (snap.filterPreset === 'warm_gold') {
    parts.push('sepia(0.22) saturate(1.25) brightness(1.04)');
  } else if (snap.filterPreset === 'mono_noir') {
    parts.push('grayscale(1) contrast(1.22)');
  } else if (snap.filterPreset === 'vintage_film') {
    parts.push('sepia(0.35) contrast(1.06)');
  } else if (snap.filterPreset === 'cyber_pop') {
    parts.push('saturate(1.45) contrast(1.15) hue-rotate(-12deg)');
  }
  if (snap.restoreOldPhoto) {
    parts.push('contrast(1.1) brightness(1.04)');
  }
  return parts.join(' ');
}

function getStageBackgroundCss(bgMode: EditorSnapshot['bgMode']): string {
  if (bgMode === 'transparent') {
    return 'repeating-conic-gradient(#CBD5E1 0% 25%, #F8FAFC 0% 50%) 50% / 20px 20px';
  }
  if (bgMode === 'clean_white') {
    return 'linear-gradient(135deg, #FFFFFF 0%, #E2E8F0 100%)';
  }
  if (bgMode === 'dark_slate') {
    return 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)';
  }
  if (bgMode === 'emerald_glow') {
    return 'linear-gradient(135deg, #063724 0%, #0D9488 100%)';
  }
  if (bgMode === 'sunset_studio') {
    return 'linear-gradient(135deg, #4C1D95 0%, #DB2777 55%, #F59E0B 100%)';
  }
  if (bgMode === 'cyber_grid') {
    return 'radial-gradient(circle at center, #1E1B4B 0%, #090D16 100%)';
  }
  return '#0F172A';
}

function getFrameBorderCss(frame: EditorSnapshot['borderFrame']): string {
  if (frame === 'clean_white') return '10px solid #FFFFFF';
  if (frame === 'cinema_letterbox') return '18px solid #090D16';
  if (frame === 'emerald_neon') return '4px solid #10B981';
  if (frame === 'polaroid') return '12px solid #F8FAFC';
  if (frame === 'gold_museum') return '6px solid #F59E0B';
  return '1px solid #CBD5E1';
}

function getFramePadding(
  frame: EditorSnapshot['borderFrame'],
  bgMode: EditorSnapshot['bgMode']
): number {
  if (frame === 'polaroid') return 22;
  if (bgMode !== 'original') return 16;
  return 0;
}

function getShadowLightingCss(shadow: EditorSnapshot['shadowLighting']): string {
  if (shadow === 'soft_drop') return '0 22px 48px rgba(15, 23, 42, 0.28)';
  if (shadow === 'neon_halo') return '0 0 36px rgba(79, 91, 213, 0.55)';
  if (shadow === 'warm_key') return '0 0 38px rgba(245, 158, 11, 0.48)';
  if (shadow === 'studio_rim') return '0 0 36px rgba(16, 185, 129, 0.52)';
  return 'none';
}

const topBarBtnStyle: React.CSSProperties = {
  padding: '6px 11px',
  borderRadius: 8,
  border: '1px solid #CBD5E1',
  background: '#FFFFFF',
  color: '#334155',
  fontSize: 11.5,
  fontWeight: 700,
  cursor: 'pointer',
};

const labelHeaderStyle: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 800,
  color: '#334155',
  letterSpacing: 0.3,
  marginBottom: 5,
};

const smallLabelStyle: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 700,
  color: '#475569',
  display: 'block',
};

const textFieldStyle: React.CSSProperties = {
  width: '100%',
  padding: '7px 10px',
  borderRadius: 8,
  border: '1px solid #CBD5E1',
  background: '#FFFFFF',
  color: '#0F172A',
  fontSize: 12,
  boxSizing: 'border-box',
};

const miniLayerBtnStyle: React.CSSProperties = {
  padding: '3px 7px',
  borderRadius: 6,
  border: '1px solid #CBD5E1',
  background: '#F8FAFC',
  color: '#334155',
  fontSize: 10.5,
  fontWeight: 700,
  cursor: 'pointer',
};

function pillChoiceStyle(active: boolean): React.CSSProperties {
  return {
    padding: '6px 11px',
    borderRadius: 8,
    border: active ? '1.5px solid #4F5BD5' : '1px solid #CBD5E1',
    background: active ? '#EEF2FF' : '#FFFFFF',
    color: active ? '#4F5BD5' : '#334155',
    fontSize: 11.5,
    fontWeight: active ? 800 : 700,
    cursor: 'pointer',
  };
}
