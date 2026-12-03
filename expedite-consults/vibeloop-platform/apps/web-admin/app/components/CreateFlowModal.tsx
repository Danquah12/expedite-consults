'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { PromptToVideoStudio } from './PromptToVideoStudio';
import { normalizeTakeawayCard, SOUND_LIBRARY } from '@vibeloop/shared';
import { uploadMediaFile } from '@/lib/upload-media-client';
import {
  DEFAULT_VIDEO_EFFECTS_CONFIG,
  normalizeFilterPreset,
  normalizeVideoEffectsConfig,
  normalizeVideoTextOverlay,
  renderCompositeFrameToCanvas,
  type VideoEffectsConfig,
  type VideoFilterPreset,
  type VideoTextOverlay,
} from '@/lib/video-effects';
import { processVoiceoverBlob } from '@/lib/audio-effects-client';
import VideoEffectsStudio from './VideoEffectsStudio';
import { ActivityBackgroundBar } from './PlatformBackgroundPicker';

function formatClock(rawSec: number): string {
  const s = Math.max(0, Math.floor(Number(rawSec) || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

type WizardStep = 'capture' | 'edit' | 'publish';
type BroadcastMode = 'short' | 'segment' | 'tv_broadcast';

export interface CreateFlowModalProps {
  open: boolean;
  initialDraftId?: string | null;
  replyToComment?: {
    commentId: string;
    authorUsername: string;
    excerpt: string;
  } | null;
  onClose: () => void;
  onPublished: (broadcastMode: BroadcastMode) => Promise<void> | void;
  onAuditionTrack?: (trackId: string) => void;
  notify: (msg: string) => void;
}

export default function CreateFlowModal({
  open,
  initialDraftId,
  replyToComment,
  onClose,
  onPublished,
  onAuditionTrack,
  notify,
}: CreateFlowModalProps) {
  const [step, setStep] = useState<WizardStep>('capture');
  const [sourceTab, setSourceTab] = useState<'file' | 'camera'>('file');
  const [broadcastMode, setBroadcastMode] = useState<BroadcastMode>('short');
  const [showMoreModes, setShowMoreModes] = useState(false);
  const [studioFit, setStudioFit] = useState<'cover' | 'contain'>('cover');
  const [error, setError] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  // Saved drafts list (shown on Capture step)
  const [drafts, setDrafts] = useState<any[]>([]);
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [loadingDraft, setLoadingDraft] = useState(false);

  // Media source state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadedVideoMeta, setUploadedVideoMeta] = useState<{
    videoUrl: string;
    mimeType: string;
    sizeBytes: number;
  } | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [streamFinalizing, setStreamFinalizing] = useState(false);

  // Camera state
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraConnecting, setCameraConnecting] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const liveCamRef = useRef<HTMLVideoElement | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);
  const camRecorderRef = useRef<MediaRecorder | null>(null);
  const camChunksRef = useRef<Blob[]>([]);
  const camTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const speechRecRef = useRef<any>(null);

  // Editor state
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const [clipDuration, setClipDuration] = useState<number>(15);
  const [trimStart, setTrimStart] = useState<number>(0);
  const [trimEnd, setTrimEnd] = useState<number>(15);

  // Cover state
  const [coverTimeSec, setCoverTimeSec] = useState<number>(0);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);
  const [coverBlob, setCoverBlob] = useState<Blob | null>(null);
  const [uploadedCoverUrl, setUploadedCoverUrl] = useState<string | null>(null);

  // Effects Studio catalog config + legacy filter/text overlay state
  const [effectsConfig, setEffectsConfig] = useState<VideoEffectsConfig>(DEFAULT_VIDEO_EFFECTS_CONFIG);
  const [filterPreset, setFilterPreset] = useState<VideoFilterPreset>('none');
  const [overlayText, setOverlayText] = useState('');
  const [overlayStyle, setOverlayStyle] = useState<VideoTextOverlay['style']>('pill');
  const [overlayPos, setOverlayPos] = useState<VideoTextOverlay['position']>('center');
  const [overlayColor, setOverlayColor] = useState<string>('#FFFFFF');

  // Voiceover state
  const [voRecording, setVoRecording] = useState(false);
  const [voSeconds, setVoSeconds] = useState(0);
  const [voProcessing, setVoProcessing] = useState(false);
  const [voBlob, setVoBlob] = useState<Blob | null>(null);
  const rawVoBlobRef = useRef<Blob | null>(null);
  const [voPreviewUrl, setVoPreviewUrl] = useState<string | null>(null);
  const [uploadedVoUrl, setUploadedVoUrl] = useState<string | null>(null);
  const [originalVolume, setOriginalVolume] = useState<number>(1);
  const [voiceoverVolume, setVoiceoverVolume] = useState<number>(1);
  const voAudioRef = useRef<HTMLAudioElement | null>(null);
  const voStreamRef = useRef<MediaStream | null>(null);
  const voRecorderRef = useRef<MediaRecorder | null>(null);
  const voTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Publish details state
  const [caption, setCaption] = useState('');
  const [spokenTranscript, setSpokenTranscript] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'followers_only' | 'private'>('public');
  const [vlbridgeSyndicate, setVlbridgeSyndicate] = useState(true);
  const [showMorePublish, setShowMorePublish] = useState(false);
  const [soundTrackId, setSoundTrackId] = useState('original');
  const [takeawayTitle, setTakeawayTitle] = useState('');
  const [takeawayBullets, setTakeawayBullets] = useState('');
  const [takeawayCtaLabel, setTakeawayCtaLabel] = useState('');
  const [takeawayCtaUrl, setTakeawayCtaUrl] = useState('');

  // AI suggestions state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<{
    titles: string[];
    captions: string[];
    hashtags: string[];
  } | null>(null);

  // Busy / upload progress state
  const [submitting, setSubmitting] = useState<'publish' | 'draft' | null>(null);
  const [uploadProgressPct, setUploadProgressPct] = useState(0);
  const [dirty, setDirty] = useState(false);

  const activeTextOverlay = useMemo<VideoTextOverlay | null>(
    () =>
      normalizeVideoTextOverlay({
        text: overlayText,
        style: overlayStyle,
        position: overlayPos,
        color: overlayColor,
      }),
    [overlayText, overlayStyle, overlayPos, overlayColor]
  );

  const stopCamera = useCallback(() => {
    if (camTimerRef.current) {
      clearInterval(camTimerRef.current);
      camTimerRef.current = null;
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {}
      speechRecRef.current = null;
    }
    if (camRecorderRef.current && camRecorderRef.current.state === 'recording') {
      try {
        camRecorderRef.current.stop();
      } catch {}
    }
    if (camStreamRef.current) {
      camStreamRef.current.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
    }
    setCameraReady(false);
    setCameraConnecting(false);
    setIsRecording(false);
  }, []);

  const stopVoiceoverCapture = useCallback(() => {
    if (voTimerRef.current) {
      clearInterval(voTimerRef.current);
      voTimerRef.current = null;
    }
    if (voRecorderRef.current && voRecorderRef.current.state === 'recording') {
      try {
        voRecorderRef.current.stop();
      } catch {}
    }
    if (voStreamRef.current) {
      voStreamRef.current.getTracks().forEach((t) => t.stop());
      voStreamRef.current = null;
    }
    setVoRecording(false);
  }, []);

  const resetAll = useCallback(() => {
    stopCamera();
    stopVoiceoverCapture();
    setStep('capture');
    setSourceTab('file');
    setBroadcastMode('short');
    setShowMoreModes(false);
    setError(null);
    setConfirmDiscard(false);
    setActiveDraftId(null);
    setSelectedFile(null);
    setUploadedVideoMeta(null);
    setStreamFinalizing(false);
    setPreviewUrl((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return null;
    });
    setClipDuration(15);
    setTrimStart(0);
    setTrimEnd(15);
    setCoverTimeSec(0);
    setCoverBlob(null);
    setUploadedCoverUrl(null);
    setCoverPreviewUrl((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return null;
    });
    setEffectsConfig(DEFAULT_VIDEO_EFFECTS_CONFIG);
    setFilterPreset('none');
    setOverlayText('');
    setOverlayStyle('pill');
    setOverlayPos('center');
    setOverlayColor('#FFFFFF');
    rawVoBlobRef.current = null;
    setVoProcessing(false);
    setVoBlob(null);
    setUploadedVoUrl(null);
    setVoPreviewUrl((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return null;
    });
    setOriginalVolume(1);
    setVoiceoverVolume(1);
    setCaption('');
    setSpokenTranscript('');
    setVisibility('public');
    setShowMorePublish(false);
    setSoundTrackId('original');
    setTakeawayTitle('');
    setTakeawayBullets('');
    setTakeawayCtaLabel('');
    setTakeawayCtaUrl('');
    setAiSuggestions(null);
    setSubmitting(null);
    setUploadProgressPct(0);
    setDirty(false);
  }, [stopCamera, stopVoiceoverCapture]);

  const hydrateDraft = useCallback((d: any) => {
    setActiveDraftId(d.id);
    setBroadcastMode(d.broadcastMode || 'short');
    setUploadedVideoMeta({
      videoUrl: d.videoUrl,
      mimeType: d.mimeType || 'video/mp4',
      sizeBytes: Number(d.sizeBytes || 0),
    });
    setSelectedFile(null);
    setPreviewUrl(d.videoUrl);
    const dur = Math.max(1, Number(d.duration || 15));
    setClipDuration(dur);
    setTrimStart(Math.max(0, Number(d.trimStart || 0)));
    setTrimEnd(Math.max(1, Number(d.trimEnd || dur)));
    setCoverTimeSec(Number(d.coverTimeSec || 0));
    setUploadedCoverUrl(d.coverUrl || null);
    setCoverPreviewUrl(d.coverUrl || null);
    setCoverBlob(null);
    setEffectsConfig(normalizeVideoEffectsConfig(d.effectsConfig) || DEFAULT_VIDEO_EFFECTS_CONFIG);
    setFilterPreset(normalizeFilterPreset(d.filterPreset));
    const ov = normalizeVideoTextOverlay(d.textOverlay);
    setOverlayText(ov?.text || '');
    setOverlayStyle(ov?.style || 'pill');
    setOverlayPos(ov?.position || 'center');
    setOverlayColor(ov?.color || '#FFFFFF');
    rawVoBlobRef.current = null;
    setVoProcessing(false);
    setUploadedVoUrl(d.voiceoverUrl || null);
    setVoPreviewUrl(d.voiceoverUrl || null);
    setVoBlob(null);
    setOriginalVolume(Number(d.originalVolume ?? 1));
    setVoiceoverVolume(Number(d.voiceoverVolume ?? 1));
    setCaption(d.caption || '');
    setSpokenTranscript(d.spokenTranscript || '');
    setVisibility(d.visibility || 'public');
    setSoundTrackId(d.soundTrackId || 'original');
    setTakeawayTitle(d.takeawayCard?.title || '');
    setTakeawayBullets((d.takeawayCard?.bullets || []).join('\n'));
    setTakeawayCtaLabel(d.takeawayCard?.ctaLabel || '');
    setTakeawayCtaUrl(d.takeawayCard?.ctaUrl || '');
    setDirty(false);
    setStep('edit');
  }, []);

  const fetchDrafts = useCallback(async () => {
    try {
      const r = await fetch('/api/v1/drafts', { cache: 'no-store' });
      if (r.ok) {
        const j = await r.json();
        setDrafts(Array.isArray(j.drafts) ? j.drafts : []);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!open) {
      resetAll();
      return;
    }
    fetchDrafts();
    if (initialDraftId) {
      setLoadingDraft(true);
      fetch(`/api/v1/drafts?id=${encodeURIComponent(initialDraftId)}`, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          if (j?.draft) hydrateDraft(j.draft);
        })
        .catch(() => {})
        .finally(() => setLoadingDraft(false));
    } else if (replyToComment) {
      setCaption(`Replying to @${replyToComment.authorUsername}: "${replyToComment.excerpt.slice(0, 48)}" #reply`);
      setOverlayText(`@${replyToComment.authorUsername}: ${replyToComment.excerpt.slice(0, 36)}`);
      setOverlayPos('top');
    }
  }, [open, initialDraftId, replyToComment, fetchDrafts, hydrateDraft, resetAll]);

  const startCameraPreview = useCallback(async (): Promise<MediaStream | null> => {
    setError(null);
    if (camStreamRef.current && camStreamRef.current.active) {
      setCameraReady(true);
      if (liveCamRef.current && liveCamRef.current.srcObject !== camStreamRef.current) {
        liveCamRef.current.srcObject = camStreamRef.current;
        liveCamRef.current.play().catch(() => {});
      }
      return camStreamRef.current;
    }
    setCameraConnecting(true);
    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
          audio: true,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
      }
      camStreamRef.current = stream;
      setCameraReady(true);
      setCameraConnecting(false);
      if (liveCamRef.current) {
        liveCamRef.current.srcObject = stream;
        liveCamRef.current.play().catch(() => {});
      }
      return stream;
    } catch {
      setCameraReady(false);
      setCameraConnecting(false);
      setError(
        'Camera access was blocked. Allow camera access in your browser address bar, or choose Upload Video.'
      );
      return null;
    }
  }, []);

  useEffect(() => {
    if (!open || step !== 'capture' || sourceTab !== 'camera') return;
    if (camStreamRef.current && camStreamRef.current.active && liveCamRef.current) {
      if (liveCamRef.current.srcObject !== camStreamRef.current) {
        liveCamRef.current.srcObject = camStreamRef.current;
        liveCamRef.current.play().catch(() => {});
      }
    }
  }, [open, step, sourceTab, cameraReady]);

  // Keep preview video volume & voiceover audio synced in Step 2
  useEffect(() => {
    const v = previewVideoRef.current;
    if (v) v.volume = Math.min(1, Math.max(0, originalVolume));
    const a = voAudioRef.current;
    if (a) a.volume = Math.min(1, Math.max(0, voiceoverVolume));
  }, [originalVolume, voiceoverVolume, previewUrl, voPreviewUrl, step]);

  const captureFrameFromVideo = useCallback(
    (vidEl: HTMLVideoElement, targetTime?: number): Promise<Blob | null> =>
      new Promise((resolve) => {
        const doDraw = () => {
          try {
            const vw = vidEl.videoWidth || 540;
            const vh = vidEl.videoHeight || 960;
            const cw = 540;
            const ch = Math.max(304, Math.round((vh / vw) * cw));
            const canvas = document.createElement('canvas');
            canvas.width = cw;
            canvas.height = ch;
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve(null);
            const curElapsed = Math.max(0, (targetTime ?? vidEl.currentTime) - trimStart);
            renderCompositeFrameToCanvas(
              ctx,
              vidEl,
              cw,
              ch,
              { elapsedSec: curElapsed, durationSec: Math.max(1, trimEnd - trimStart) },
              effectsConfig,
              filterPreset,
              activeTextOverlay,
              null
            );
            canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.86);
          } catch {
            resolve(null);
          }
        };
        if (targetTime !== undefined && Math.abs(vidEl.currentTime - targetTime) > 0.08) {
          const onSeeked = () => {
            vidEl.removeEventListener('seeked', onSeeked);
            doDraw();
          };
          vidEl.addEventListener('seeked', onSeeked, { once: true });
          try {
            vidEl.currentTime = targetTime;
          } catch {
            doDraw();
          }
        } else {
          doDraw();
        }
      }),
    [effectsConfig, filterPreset, activeTextOverlay, trimStart, trimEnd]
  );

  const handleCaptureCoverAt = async (sec: number) => {
    setCoverTimeSec(sec);
    setDirty(true);
    const v = previewVideoRef.current;
    if (!v) return;
    const blob = await captureFrameFromVideo(v, sec);
    if (blob) {
      setCoverBlob(blob);
      setUploadedCoverUrl(null);
      setCoverPreviewUrl((prev) => {
        if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return URL.createObjectURL(blob);
      });
    }
  };

  const handleCustomCoverFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose a JPG, PNG, or WebP image for the cover.');
      return;
    }
    setError(null);
    setCoverBlob(file);
    setUploadedCoverUrl(null);
    setDirty(true);
    setCoverPreviewUrl((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  };

  const handleFilePicked = (file: File | undefined) => {
    setError(null);
    setUploadedVideoMeta(null);
    if (!file) return;
    const maxBytes = broadcastMode === 'short' ? 150 * 1024 * 1024 : 2 * 1024 * 1024 * 1024;
    if (file.size > maxBytes) {
      setError(
        broadcastMode === 'short'
          ? 'File exceeds 150 MB for 60s Shorts. Open "More formats" to select 30m or 4h Broadcast (up to 2 GB).'
          : 'File exceeds the 2 GB maximum upload size.'
      );
      return;
    }
    const maxAllowedSec =
      broadcastMode === 'tv_broadcast' ? 14400 : broadcastMode === 'segment' ? 1800 : 60.5;
    const url = URL.createObjectURL(file);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.muted = true;
    probe.onloadedmetadata = () => {
      const dur = Number.isFinite(probe.duration) && probe.duration > 0 ? probe.duration : 15;
      if (dur > maxAllowedSec) {
        setError(
          broadcastMode === 'short'
            ? `Clip is ${formatClock(dur)} — open "More formats" and pick 30m Interview or 4h Broadcast for longer videos.`
            : `Clip exceeds maximum length (${formatClock(maxAllowedSec)}).`
        );
        URL.revokeObjectURL(url);
        return;
      }
      const rounded = Math.max(1, Math.min(Math.floor(maxAllowedSec), Math.round(dur)));
      setClipDuration(rounded);
      setTrimStart(0);
      setTrimEnd(rounded);
      setCoverTimeSec(0);
      setSelectedFile(file);
      setPreviewUrl((prev) => {
        if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return url;
      });
      setDirty(true);
      setStep('edit');

      // Grab an automatic initial cover frame
      probe.currentTime = Math.min(0.25, dur * 0.1);
      probe.onseeked = () => {
        captureFrameFromVideo(probe).then((b) => {
          if (b) {
            setCoverBlob(b);
            setCoverPreviewUrl(URL.createObjectURL(b));
          }
        });
      };
    };
    probe.onerror = () => {
      setError('Could not read video file. Please pick an MP4, MOV, or WebM video.');
      URL.revokeObjectURL(url);
    };
    probe.src = url;
  };

  const toggleRecording = async () => {
    if (isRecording && camRecorderRef.current) {
      if (camRecorderRef.current.state === 'recording') {
        camRecorderRef.current.stop();
      }
      setIsRecording(false);
      return;
    }

    let stream = camStreamRef.current;
    if (!stream || !stream.active) {
      stream = await startCameraPreview();
    }
    if (!stream) return;

    setError(null);
    setUploadedVideoMeta(null);
    camChunksRef.current = [];

    const maxRecordSec =
      broadcastMode === 'tv_broadcast' ? 14400 : broadcastMode === 'segment' ? 1800 : 60;

    let rec: MediaRecorder;
    let preferredMime: string | undefined;
    try {
      preferredMime = [
        'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
        'video/mp4;codecs=avc1,mp4a.40.2',
        'video/mp4;codecs=avc1',
        'video/mp4',
        'video/webm;codecs=vp8,opus',
        'video/webm;codecs=vp9,opus',
        'video/webm',
      ].find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m));
      rec = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime, videoBitsPerSecond: 1_650_000 })
        : new MediaRecorder(stream);
    } catch {
      rec = new MediaRecorder(stream);
    }

    const rawMime = (rec.mimeType || preferredMime || 'video/mp4').toLowerCase();
    const isMp4 = rawMime.includes('mp4');
    const cleanType = isMp4 ? 'video/mp4' : 'video/webm';
    const ext = isMp4 ? 'mp4' : 'webm';

    let streamFileName: string | null = null;
    let appendChain = Promise.resolve();
    if (broadcastMode !== 'short') {
      try {
        const initRes = await fetch(
          `/api/v1/videos/stream-chunk?phase=init&mime=${encodeURIComponent(cleanType)}`,
          { method: 'POST' }
        );
        const initJson = await initRes.json();
        if (initRes.ok && initJson.fileName) {
          streamFileName = initJson.fileName;
        }
      } catch {
        streamFileName = null;
      }
    }

    camRecorderRef.current = rec;
    setRecordSeconds(0);
    setIsRecording(true);

    try {
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SR) {
        const sr = new SR();
        sr.continuous = true;
        sr.interimResults = true;
        sr.lang = 'en-US';
        sr.onresult = (ev: any) => {
          const text = Array.from(ev.results || [])
            .map((r: any) => r[0]?.transcript || '')
            .join(' ')
            .trim();
          if (text) setSpokenTranscript(text);
        };
        sr.start();
        speechRecRef.current = sr;
      }
    } catch {}

    const startedAt = Date.now();
    if (camTimerRef.current) clearInterval(camTimerRef.current);
    camTimerRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      setRecordSeconds(elapsed);
      if (elapsed >= maxRecordSec && rec.state === 'recording') {
        rec.stop();
      }
    }, 400);

    rec.ondataavailable = (ev) => {
      if (!ev.data || ev.data.size <= 0) return;
      if (streamFileName) {
        const chunkBlob = ev.data;
        const targetFile = streamFileName;
        appendChain = appendChain
          .then(async () => {
            await fetch(
              `/api/v1/videos/stream-chunk?phase=append&file=${encodeURIComponent(targetFile)}`,
              { method: 'POST', body: chunkBlob }
            );
          })
          .catch(() => {});
      } else {
        camChunksRef.current.push(ev.data);
      }
    };

    rec.onstop = async () => {
      const dur = Math.max(1, Math.min(maxRecordSec, Math.round((Date.now() - startedAt) / 1000)));
      stopCamera();
      setClipDuration(dur);
      setTrimStart(0);
      setTrimEnd(dur);
      setDirty(true);

      if (streamFileName) {
        setStreamFinalizing(true);
        try {
          await appendChain;
          const finRes = await fetch(
            `/api/v1/videos/stream-chunk?phase=finalize&file=${encodeURIComponent(
              streamFileName
            )}&mime=${encodeURIComponent(cleanType)}`,
            { method: 'POST' }
          );
          const finJson = await finRes.json();
          if (finRes.ok && finJson.videoUrl) {
            setUploadedVideoMeta({
              videoUrl: finJson.videoUrl,
              mimeType: finJson.mimeType || cleanType,
              sizeBytes: Number(finJson.sizeBytes) || 0,
            });
            setSelectedFile(null);
            setPreviewUrl(finJson.videoUrl);
            setStreamFinalizing(false);
            setStep('edit');
            return;
          }
        } catch {}
        setStreamFinalizing(false);
      }

      const blob = new Blob(camChunksRef.current, { type: cleanType });
      const file = new File([blob], `vibeloop-camera-${Date.now()}.${ext}`, { type: cleanType });
      const url = URL.createObjectURL(blob);
      setSelectedFile(file);
      setPreviewUrl(url);
      setStep('edit');
    };

    rec.start(streamFileName ? 2500 : 250);
  };

  // Voiceover recording in Step 2
  const toggleVoiceoverRecording = async () => {
    if (voRecording) {
      stopVoiceoverCapture();
      return;
    }
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      voStreamRef.current = stream;
      const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(
        (m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)
      );
      const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };
      rec.onstop = async () => {
        stopVoiceoverCapture();
        if (!chunks.length) return;
        const cleanAudioMime = (rec.mimeType || mime || 'audio/webm').includes('mp4')
          ? 'audio/mp4'
          : 'audio/webm';
        const rawAudio = new Blob(chunks, { type: cleanAudioMime });
        rawVoBlobRef.current = rawAudio;
        let finalVoBlob: Blob = rawAudio;
        if (effectsConfig.voiceEffectId || effectsConfig.noiseCleanup) {
          setVoProcessing(true);
          try {
            finalVoBlob = await processVoiceoverBlob(rawAudio, {
              voiceEffectId: effectsConfig.voiceEffectId,
              noiseCleanup: effectsConfig.noiseCleanup,
            });
          } catch {}
          setVoProcessing(false);
        }
        setVoBlob(finalVoBlob);
        setUploadedVoUrl(null);
        setVoPreviewUrl((prev) => {
          if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
          return URL.createObjectURL(finalVoBlob);
        });
        // Duck original clip audio slightly so voiceover sits clearly on top
        setOriginalVolume((v) => (v > 0.5 ? 0.35 : v));
        setDirty(true);
        const vid = previewVideoRef.current;
        if (vid) {
          vid.muted = false;
          vid.currentTime = trimStart;
          vid.play().catch(() => {});
        }
      };

      // Mute preview video speaker while mic is live to prevent echo, restart from trimStart
      const vid = previewVideoRef.current;
      if (vid) {
        vid.muted = true;
        vid.currentTime = trimStart;
        vid.play().catch(() => {});
      }
      voRecorderRef.current = rec;
      setVoSeconds(0);
      setVoRecording(true);
      const started = Date.now();
      const maxVoSec = Math.max(1, trimEnd - trimStart);
      voTimerRef.current = setInterval(() => {
        const s = Math.floor((Date.now() - started) / 1000);
        setVoSeconds(s);
        if (s >= maxVoSec && rec.state === 'recording') {
          rec.stop();
        }
      }, 250);
      rec.start(200);
    } catch {
      setError('Microphone permission is needed to record a voiceover.');
    }
  };

  const handleApplyVoiceFx = async (patch: {
    voiceEffectId?: string | null;
    noiseCleanup?: boolean;
  }) => {
    let nextVoiceId: string | null = effectsConfig.voiceEffectId || null;
    let nextCleanup = Boolean(effectsConfig.noiseCleanup);
    setEffectsConfig((prev) => {
      nextVoiceId = patch.voiceEffectId !== undefined ? patch.voiceEffectId : prev.voiceEffectId || null;
      nextCleanup = patch.noiseCleanup !== undefined ? patch.noiseCleanup : Boolean(prev.noiseCleanup);
      return {
        ...prev,
        voiceEffectId: nextVoiceId,
        noiseCleanup: nextCleanup,
      };
    });
    setDirty(true);

    let rawSource = rawVoBlobRef.current;
    if (!rawSource && voPreviewUrl) {
      try {
        const r = await fetch(voPreviewUrl);
        if (r.ok) {
          rawSource = await r.blob();
          rawVoBlobRef.current = rawSource;
        }
      } catch {}
    }
    if (!rawSource) return;

    setVoProcessing(true);
    try {
      const processed = await processVoiceoverBlob(rawSource, {
        voiceEffectId: nextVoiceId,
        noiseCleanup: nextCleanup,
      });
      setVoBlob(processed);
      setUploadedVoUrl(null);
      setVoPreviewUrl((prev) => {
        if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return URL.createObjectURL(processed);
      });
    } catch {
      // Keep previous voiceover blob if offline audio graph fails
    } finally {
      setVoProcessing(false);
    }
  };

  const clearVoiceover = () => {
    rawVoBlobRef.current = null;
    setVoProcessing(false);
    setVoBlob(null);
    setUploadedVoUrl(null);
    setVoPreviewUrl((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return null;
    });
    setOriginalVolume(1);
    setDirty(true);
  };

  // Upload any pending local blobs (video, cover, voiceover) and return persistent URLs
  const ensureUploadedAssets = async (): Promise<{
    videoUrl: string;
    mimeType: string;
    sizeBytes: number;
    coverUrl: string | null;
    voiceoverUrl: string | null;
  } | null> => {
    let vidMeta = uploadedVideoMeta;
    if (!vidMeta && selectedFile) {
      vidMeta = await uploadMediaFile(selectedFile, {
        onProgress: (pct) => setUploadProgressPct(pct),
      });
      setUploadedVideoMeta(vidMeta);
    }
    if (!vidMeta) {
      setError('Please record or upload a video clip first.');
      return null;
    }

    let finalCoverUrl = uploadedCoverUrl;
    if (!finalCoverUrl && coverBlob) {
      const ext = coverBlob.type === 'image/png' ? 'png' : coverBlob.type === 'image/webp' ? 'webp' : 'jpg';
      const up = await uploadMediaFile(coverBlob, { filename: `cover-${Date.now()}.${ext}` });
      finalCoverUrl = up.videoUrl;
      setUploadedCoverUrl(finalCoverUrl);
    }

    let finalVoUrl = uploadedVoUrl;
    if (!finalVoUrl && voBlob) {
      const ext = voBlob.type.includes('wav')
        ? 'wav'
        : voBlob.type.includes('mp4')
        ? 'm4a'
        : 'webm';
      const up = await uploadMediaFile(voBlob, { filename: `voiceover-${Date.now()}.${ext}` });
      finalVoUrl = up.videoUrl;
      setUploadedVoUrl(finalVoUrl);
    }

    return {
      videoUrl: vidMeta.videoUrl,
      mimeType: vidMeta.mimeType,
      sizeBytes: vidMeta.sizeBytes,
      coverUrl: finalCoverUrl,
      voiceoverUrl: finalVoUrl,
    };
  };

  const handleSaveDraft = async () => {
    setSubmitting('draft');
    setUploadProgressPct(0);
    setError(null);
    try {
      const assets = await ensureUploadedAssets();
      if (!assets) {
        setSubmitting(null);
        return;
      }
      const takeawayCard = normalizeTakeawayCard({
        title: takeawayTitle,
        bulletsText: takeawayBullets,
        ctaLabel: takeawayCtaLabel,
        ctaUrl: takeawayCtaUrl,
      });
      const res = await fetch('/api/v1/drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: activeDraftId || undefined,
          caption,
          spokenTranscript,
          visibility,
          broadcastMode,
          duration: clipDuration,
          videoUrl: assets.videoUrl,
          mimeType: assets.mimeType,
          sizeBytes: assets.sizeBytes,
          trimStart,
          trimEnd,
          coverUrl: assets.coverUrl,
          coverTimeSec,
          filterPreset,
          effectsConfig,
          textOverlay: activeTextOverlay,
          voiceoverUrl: assets.voiceoverUrl,
          voiceoverVolume,
          originalVolume,
          soundTrackId,
          takeawayCard,
        }),
      });
      const out = await res.json();
      if (!res.ok) {
        setError(out.error || 'Could not save draft.');
        setSubmitting(null);
        return;
      }
      setActiveDraftId(out.draft.id);
      setDirty(false);
      notify('Saved to Drafts — resume anytime from Create or Profile.');
      onClose();
    } catch (e: any) {
      setError(e?.message || 'Could not save draft.');
    } finally {
      setSubmitting(null);
      setUploadProgressPct(0);
    }
  };

  const handlePublish = async () => {
    setSubmitting('publish');
    setUploadProgressPct(0);
    setError(null);
    try {
      const assets = await ensureUploadedAssets();
      if (!assets) {
        setSubmitting(null);
        return;
      }
      const takeawayCard = normalizeTakeawayCard({
        title: takeawayTitle,
        bulletsText: takeawayBullets,
        ctaLabel: takeawayCtaLabel,
        ctaUrl: takeawayCtaUrl,
      });
      const res = await fetch('/api/v1/feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'publish_video',
          draftId: activeDraftId || undefined,
          caption:
            caption.trim() ||
            (broadcastMode === 'tv_broadcast'
              ? '📺 Live TV Broadcast #VibeLoopTV #broadcast'
              : activeTextOverlay?.text
              ? `${activeTextOverlay.text} #creators`
              : 'Shot on VibeLoop #creators'),
          spokenTranscript: spokenTranscript.trim(),
          soundTrackId,
          visibility,
          broadcastMode,
          duration: Math.max(1, trimEnd - trimStart),
          trimStart,
          trimEnd,
          videoUrl: assets.videoUrl,
          mimeType: assets.mimeType,
          sizeBytes: assets.sizeBytes,
          coverUrl: assets.coverUrl,
          coverTimeSec,
          filterPreset,
          effectsConfig,
          textOverlay: activeTextOverlay,
          voiceoverUrl: assets.voiceoverUrl,
          voiceoverVolume,
          originalVolume,
          takeawayCard,
          replyToComment: replyToComment || undefined,
          hue1: Math.floor(Math.random() * 320),
        }),
      });
      const out = await res.json();
      if (!res.ok) {
        setError(out.error || 'Could not publish video.');
        setSubmitting(null);
        return;
      }
      if (vlbridgeSyndicate && visibility === 'public') {
        fetch('/api/v1/social/publish', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'publish_video',
            platform: 'connectln',
            videoId: out?.video?.id || '',
            caption: caption.trim(),
            mediaUrl: assets.videoUrl,
          }),
        }).catch(() => {});
      }
      setDirty(false);
      await onPublished(broadcastMode);
      onClose();
    } catch (e: any) {
      setError(e?.message || 'Network error while publishing.');
    } finally {
      setSubmitting(null);
      setUploadProgressPct(0);
    }
  };

  const handleAiAssist = async () => {
    setAiLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/ai/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draftCaption: caption,
          transcript: spokenTranscript,
          textOverlay: overlayText,
          filename: selectedFile?.name || '',
          durationSec: Math.max(1, trimEnd - trimStart),
        }),
      });
      const out = await res.json();
      if (!res.ok) {
        setError(out.error || 'AI suggestions unavailable right now.');
      } else {
        setAiSuggestions({
          titles: out.titles || [],
          captions: out.captions || [],
          hashtags: out.hashtags || [],
        });
      }
    } catch {
      setError('Could not reach AI assistant.');
    } finally {
      setAiLoading(false);
    }
  };

  const appendHashtag = (tag: string) => {
    const clean = tag.replace(/^#/, '');
    const regex = new RegExp(`(^|\\s)#${clean}(\\b|$)`, 'i');
    if (regex.test(caption)) return;
    setCaption((prev) => `${prev.trim()}${prev.trim() ? ' ' : ''}#${clean}`);
    setDirty(true);
  };

  const handleDeleteDraftItem = async (id: string) => {
    await fetch(`/api/v1/drafts?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  };

  const requestClose = () => {
    if (submitting || isRecording || voRecording) return;
    const hasClip = Boolean(selectedFile || uploadedVideoMeta);
    if (hasClip && dirty) {
      setConfirmDiscard(true);
      return;
    }
    onClose();
  };

  if (!open) return null;

  const trimmedLen = Math.max(1, Math.round(trimEnd - trimStart));
  const activeFxCount = (effectsConfig.appliedEffects || []).filter((e) => e.enabled).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create video"
      style={backdropStyle}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div style={sheetStyle}>
        {/* Header + 3-Step Progress */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'nowrap', minWidth: 0 }}>
            {(
              [
                { id: 'capture' as const, num: '1', label: 'Capture' },
                { id: 'edit' as const, num: '2', label: 'Edit' },
                { id: 'publish' as const, num: '3', label: 'Publish' },
              ] as const
            ).map((s, idx) => {
              const active = step === s.id;
              const reachable = s.id === 'capture' || Boolean(selectedFile || uploadedVideoMeta);
              return (
                <React.Fragment key={s.id}>
                  {idx > 0 && <span style={{ color: '#34394C', fontSize: 11, flexShrink: 0 }}>→</span>}
                  <button
                    type="button"
                    disabled={!reachable || Boolean(submitting)}
                    onClick={() => {
                      if (!reachable) return;
                      if (s.id !== 'capture') stopCamera();
                      setStep(s.id);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '5px 9px',
                      minHeight: 36,
                      borderRadius: 999,
                      border: active ? '1.5px solid #7466F5' : '1px solid #34394C',
                      background: active ? 'rgba(116, 102, 245, 0.16)' : 'transparent',
                      color: active ? '#FAFAFA' : reachable ? '#A8AEC2' : '#586075',
                      fontWeight: active ? 800 : 600,
                      fontSize: 12,
                      whiteSpace: 'nowrap',
                      cursor: reachable ? 'pointer' : 'default',
                    }}
                  >
                    <span
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: 9,
                        background: active ? '#7466F5' : '#282D40',
                        color: '#FFF',
                        fontSize: 10,
                        fontWeight: 800,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {s.num}
                    </span>
                    {s.label}
                  </button>
                </React.Fragment>
              );
            })}
          </div>
          <button type="button" onClick={requestClose} style={closeBtnStyle} aria-label="Close creator">
            ✕
          </button>
        </div>

        {/* Video Reply Context Banner */}
        {replyToComment && (
          <div
            style={{
              marginTop: 10,
              padding: '9px 12px',
              borderRadius: 12,
              background: 'rgba(116, 102, 245, 0.14)',
              border: '1px solid rgba(116, 102, 245, 0.45)',
              fontSize: 12,
              color: '#FAFAFA',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <span style={{ fontWeight: 800, color: '#9D95FF' }}>
              📹 Replying to @{replyToComment.authorUsername}:
            </span>
            <span style={{ color: '#D4D4D8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              “{replyToComment.excerpt}”
            </span>
          </div>
        )}

        {/* Unsaved Draft Confirmation Bar */}
        {confirmDiscard && (
          <div
            style={{
              marginTop: 12,
              padding: '12px 14px',
              borderRadius: 14,
              background: '#282D40',
              border: '1px solid #7466F5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 700, color: '#FAFAFA' }}>
              Save your clip to Drafts before closing?
            </span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" onClick={handleSaveDraft} style={primaryBtnSmall}>
                💾 Save Draft
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDiscard(false);
                  onClose();
                }}
                style={{ ...ghostBtnSmall, color: '#FB7185', borderColor: 'rgba(251,113,133,0.45)' }}
              >
                Discard
              </button>
              <button type="button" onClick={() => setConfirmDiscard(false)} style={ghostBtnSmall}>
                Keep Editing
              </button>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            style={{
              marginTop: 12,
              padding: '10px 12px',
              borderRadius: 12,
              background: 'rgba(251, 113, 133, 0.14)',
              border: '1px solid #FB7185',
              color: '#FECDD3',
              fontSize: 13,
            }}
          >
            {error}
          </div>
        )}

        {loadingDraft ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#A8AEC2', fontSize: 14 }}>
            Loading saved draft…
          </div>
        ) : step === 'capture' ? (
          /* ================= STEP 1: CAPTURE ================= */
          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Zero-Clutter Collapsible AI Text-to-Video Studio (Gemini Omni 1.2 Flash With Sound) */}
            <details
              style={{
                borderRadius: 14,
                border: '1px solid rgba(33, 201, 183, 0.45)',
                background: 'rgba(13, 148, 136, 0.08)',
                padding: '10px 12px',
              }}
            >
              <summary
                style={{
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: 900,
                  color: '#5EEAD4',
                  listStyle: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span>✨ Generate Real AI Video From Words (1080p + Stereo Sound)</span>
                <span style={{ fontSize: 11, color: '#94A3B8', fontWeight: 700 }}>Tap to open ▾</span>
              </summary>
              <div style={{ marginTop: 10 }}>
                <PromptToVideoStudio
                  theme="dark"
                  onNotify={notify}
                  onPublishedToFeed={async () => {
                    await onPublished('tv_broadcast');
                    onClose();
                  }}
                />
              </div>
            </details>

            {/* Saved Drafts Quick Resume */}
            {drafts.length > 0 && (
              <div
                style={{
                  padding: 12,
                  borderRadius: 14,
                  background: '#10131D',
                  border: '1px solid #2C3144',
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 800, color: '#A8AEC2', marginBottom: 8 }}>
                  📝 Saved Drafts ({drafts.length}) — tap to resume
                </div>
                <div className="vl-no-scrollbar" style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>
                  {drafts.map((d) => (
                    <div
                      key={d.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 10px',
                        borderRadius: 12,
                        background: '#1C2030',
                        border: '1px solid #34394C',
                        flexShrink: 0,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => hydrateDraft(d)}
                        style={{
                          background: 'none',
                          border: 0,
                          color: '#FAFAFA',
                          cursor: 'pointer',
                          textAlign: 'left',
                          padding: 0,
                        }}
                      >
                        <div style={{ fontSize: 12, fontWeight: 700, maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {d.caption || d.textOverlay?.text || `Draft (${Math.round(d.trimEnd - d.trimStart)}s)`}
                        </div>
                        <div style={{ fontSize: 11, color: '#A8AEC2' }}>
                          {Math.max(1, Math.round((d.trimEnd || d.duration) - (d.trimStart || 0)))}s
                          {d.filterPreset && d.filterPreset !== 'none' ? ` · ${d.filterPreset}` : ''}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDraftItem(d.id)}
                        aria-label="Delete draft"
                        style={{
                          background: 'none',
                          border: 0,
                          color: '#A8AEC2',
                          cursor: 'pointer',
                          fontSize: 13,
                          padding: '2px 4px',
                        }}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Primary Two-Button Choice: Upload or Record */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  setSourceTab('file');
                }}
                style={{
                  ...sourceCardBtn,
                  border: sourceTab === 'file' ? '2px solid #7466F5' : '1px solid #34394C',
                  background: sourceTab === 'file' ? 'rgba(116, 102, 245, 0.14)' : '#10131D',
                }}
              >
                <span style={{ fontSize: 20 }}>📁</span>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#FAFAFA' }}>Upload Video</div>
                  <div style={{ fontSize: 11, color: '#A8AEC2' }}>MP4, MOV, or WebM</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSourceTab('camera');
                  startCameraPreview();
                }}
                style={{
                  ...sourceCardBtn,
                  border: sourceTab === 'camera' ? '2px solid #7466F5' : '1px solid #34394C',
                  background: sourceTab === 'camera' ? 'rgba(116, 102, 245, 0.14)' : '#10131D',
                }}
              >
                <span style={{ fontSize: 20 }}>📹</span>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#FAFAFA' }}>Record Camera</div>
                  <div style={{ fontSize: 11, color: '#A8AEC2' }}>Shoot live with mic</div>
                </div>
              </button>
            </div>

            {/* Capture Viewport */}
            <div
              style={{
                height: 340,
                borderRadius: 20,
                border: '1px solid #34394C',
                background: '#10131D',
                position: 'relative',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {sourceTab === 'camera' ? (
                <>
                  <video
                    ref={liveCamRef}
                    autoPlay
                    muted
                    playsInline
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: studioFit,
                      transform: 'scaleX(-1)',
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: 12,
                      left: 12,
                      padding: '5px 10px',
                      borderRadius: 999,
                      background: isRecording ? 'rgba(244,63,94,0.92)' : 'rgba(16,19,29,0.78)',
                      color: '#FFF',
                      fontSize: 12,
                      fontWeight: 800,
                    }}
                  >
                    {isRecording
                      ? `● REC ${formatClock(recordSeconds)} / ${
                          broadcastMode === 'tv_broadcast'
                            ? '04:00:00'
                            : broadcastMode === 'segment'
                            ? '30:00'
                            : '01:00'
                        }`
                      : streamFinalizing
                      ? 'Saving recording…'
                      : cameraReady
                      ? '● Camera ready'
                      : 'Allow camera when prompted'}
                  </div>
                  <button
                    type="button"
                    onClick={() => setStudioFit((f) => (f === 'cover' ? 'contain' : 'cover'))}
                    style={{
                      position: 'absolute',
                      top: 12,
                      right: 12,
                      padding: '5px 10px',
                      borderRadius: 999,
                      border: '1px solid rgba(255,255,255,0.2)',
                      background: 'rgba(16,19,29,0.75)',
                      color: '#FAFAFA',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {studioFit === 'cover' ? 'Fit' : 'Fill'}
                  </button>
                  <button
                    type="button"
                    disabled={cameraConnecting || streamFinalizing}
                    onClick={toggleRecording}
                    style={{
                      position: 'absolute',
                      bottom: 16,
                      padding: '12px 24px',
                      minHeight: 44,
                      borderRadius: 999,
                      border: 'none',
                      background: isRecording ? '#F43F5E' : '#7466F5',
                      color: '#FFFFFF',
                      fontWeight: 800,
                      fontSize: 14,
                      cursor: cameraConnecting ? 'wait' : 'pointer',
                      boxShadow: '0 10px 28px rgba(0,0,0,0.45)',
                    }}
                  >
                    {cameraConnecting
                      ? 'Waiting for camera permission…'
                      : isRecording
                      ? `■ Stop Recording (${formatClock(recordSeconds)})`
                      : cameraReady
                      ? '● Start Recording'
                      : 'Connect Camera & Record'}
                  </button>
                </>
              ) : (
                <label
                  style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    cursor: 'pointer',
                    padding: 24,
                    textAlign: 'center',
                  }}
                >
                  <div
                    style={{
                      width: 60,
                      height: 60,
                      borderRadius: 30,
                      background: 'rgba(116, 102, 245, 0.14)',
                      border: '1.5px dashed #7466F5',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 26,
                      color: '#9D95FF',
                    }}
                  >
                    ↑
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: '#FAFAFA' }}>
                    Tap to choose a video
                  </div>
                  <div style={{ fontSize: 13, color: '#A8AEC2', maxWidth: 300 }}>
                    MP4, MOV, or WebM · Up to{' '}
                    {broadcastMode === 'short' ? '60s (150 MB)' : '2 GB extended broadcast'}
                  </div>
                  <span
                    style={{
                      marginTop: 4,
                      padding: '10px 20px',
                      borderRadius: 12,
                      background: '#7466F5',
                      color: '#FFF',
                      fontWeight: 800,
                      fontSize: 13,
                    }}
                  >
                    Browse Device
                  </span>
                  <input
                    type="file"
                    accept="video/mp4,video/quicktime,video/webm"
                    onChange={(e) => handleFilePicked(e.target.files?.[0])}
                    style={{ display: 'none' }}
                  />
                </label>
              )}
            </div>

            {/* Subtle Fold for Extended Broadcast Modes + Mobile-First Hint */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                onClick={() => setShowMoreModes((v) => !v)}
                style={{
                  background: 'none',
                  border: 0,
                  color: '#A8AEC2',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  padding: '6px 0',
                }}
              >
                Format:{' '}
                <strong style={{ color: '#21C9B7' }}>
                  {broadcastMode === 'tv_broadcast'
                    ? '4h TV Broadcast'
                    : broadcastMode === 'segment'
                    ? '30m Interview'
                    : '60s Short'}
                </strong>{' '}
                {showMoreModes ? '▴' : '▾ More formats'}
              </button>
              <span className="vl-hide-sm" style={{ fontSize: 12, color: '#8B91A8' }}>
                📱 Open on your phone anytime for mobile camera capture
              </span>
            </div>

            {showMoreModes && (
              <div
                style={{
                  padding: 12,
                  borderRadius: 14,
                  background: '#10131D',
                  border: '1px solid #2C3144',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {(
                    [
                      { id: 'short' as const, title: '⚡ 60s Short', sub: 'Vertical feed' },
                      { id: 'segment' as const, title: '🎙 30m Segment', sub: 'Talk / tutorial' },
                      { id: 'tv_broadcast' as const, title: '📺 4h Broadcast', sub: 'Widescreen show' },
                    ] as const
                  ).map((m) => {
                    const on = broadcastMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        disabled={isRecording}
                        onClick={() => setBroadcastMode(m.id)}
                        style={{
                          padding: '9px 10px',
                          borderRadius: 10,
                          border: on ? '1.5px solid #21C9B7' : '1px solid #34394C',
                          background: on ? 'rgba(33, 201, 183, 0.14)' : '#1C2030',
                          color: '#FAFAFA',
                          textAlign: 'left',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ fontSize: 12, fontWeight: 800 }}>{m.title}</div>
                        <div style={{ fontSize: 11, color: '#A8AEC2' }}>{m.sub}</div>
                      </button>
                    );
                  })}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 12, color: '#A8AEC2' }}>
                    Hosting remote guests with live Q&amp;A?
                  </span>
                  <Link
                    href="/live"
                    style={{
                      padding: '7px 12px',
                      borderRadius: 999,
                      background: '#282D40',
                      border: '1px solid #34394C',
                      color: '#FAFAFA',
                      fontSize: 12,
                      fontWeight: 700,
                      textDecoration: 'none',
                    }}
                  >
                    Open Live TV Studio →
                  </Link>
                </div>
              </div>
            )}
          </div>
        ) : step === 'edit' ? (
          /* ================= STEP 2: VIDEO EFFECTS STUDIO ================= */
          <VideoEffectsStudio
            previewUrl={previewUrl}
            previewVideoRef={previewVideoRef}
            voAudioRef={voAudioRef}
            studioFit={studioFit}
            onToggleStudioFit={() => setStudioFit((f) => (f === 'cover' ? 'contain' : 'cover'))}
            clipDuration={clipDuration}
            trimStart={trimStart}
            trimEnd={trimEnd}
            onChangeTrim={(nextStart, nextEnd) => {
              setTrimStart(nextStart);
              setTrimEnd(nextEnd);
              setDirty(true);
              if (previewVideoRef.current && Math.abs(previewVideoRef.current.currentTime - nextStart) > 0.25) {
                previewVideoRef.current.currentTime = nextStart;
              }
            }}
            coverTimeSec={coverTimeSec}
            coverPreviewUrl={coverPreviewUrl}
            onCaptureCoverAt={handleCaptureCoverAt}
            onCustomCoverFile={handleCustomCoverFile}
            effectsConfig={effectsConfig}
            onChangeEffectsConfig={(updater) => {
              setEffectsConfig(updater);
              setDirty(true);
            }}
            filterPreset={filterPreset}
            onChangeFilterPreset={(preset) => {
              setFilterPreset(preset);
              setDirty(true);
            }}
            overlayText={overlayText}
            overlayStyle={overlayStyle}
            overlayPos={overlayPos}
            overlayColor={overlayColor}
            activeTextOverlay={activeTextOverlay}
            onChangeOverlay={(patch) => {
              if (patch.text !== undefined) setOverlayText(patch.text);
              if (patch.style !== undefined) setOverlayStyle(patch.style);
              if (patch.position !== undefined) setOverlayPos(patch.position);
              if (patch.color !== undefined) setOverlayColor(patch.color);
              setDirty(true);
            }}
            voRecording={voRecording}
            voSeconds={voSeconds}
            voProcessing={voProcessing}
            voPreviewUrl={voPreviewUrl}
            originalVolume={originalVolume}
            voiceoverVolume={voiceoverVolume}
            onToggleVoRecording={toggleVoiceoverRecording}
            onClearVoiceover={clearVoiceover}
            onChangeVolumes={(origVol, voVol) => {
              setOriginalVolume(origVol);
              setVoiceoverVolume(voVol);
              setDirty(true);
            }}
            onApplyVoiceFx={handleApplyVoiceFx}
            spokenTranscript={spokenTranscript}
            caption={caption}
            onChangeTranscript={(txt) => {
              setSpokenTranscript(txt);
              setDirty(true);
            }}
            onBakedClipReady={(bakedFile, bakedUrl, newDur) => {
              setSelectedFile(bakedFile);
              setUploadedVideoMeta(null);
              setPreviewUrl((prev) => {
                if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
                return bakedUrl;
              });
              setClipDuration(newDur);
              setTrimStart(0);
              setTrimEnd(newDur);
              setFilterPreset('none');
              setOverlayText('');
              setEffectsConfig((prev) => ({
                ...prev,
                playbackRate: 1,
                crop: { aspect: 'original', zoom: 1, panY: 0 },
                appliedEffects: [],
                stickers: [],
              }));
              setDirty(true);
            }}
            onBackToCapture={() => {
              stopVoiceoverCapture();
              setStep('capture');
            }}
            onNextToPublish={() => {
              stopVoiceoverCapture();
              setStep('publish');
            }}
            notify={notify}
          />
        ) : (
          /* ================= STEP 3: PUBLISH ================= */
          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Compact Clip Summary Strip */}
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 14,
                background: '#10131D',
                border: '1px solid #2C3144',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {coverPreviewUrl ? (
                  <img
                    src={coverPreviewUrl}
                    alt="Cover"
                    style={{ width: 42, height: 64, objectFit: 'cover', borderRadius: 8, border: '1px solid #34394C' }}
                  />
                ) : (
                  <div
                    style={{
                      width: 42,
                      height: 64,
                      borderRadius: 8,
                      background: '#282D40',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 16,
                    }}
                  >
                    🎬
                  </div>
                )}
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#FAFAFA' }}>
                    {trimmedLen}s clip ready
                    {effectsConfig.playbackRate !== 1 ? ` · ${effectsConfig.playbackRate}x` : ''}
                    {activeFxCount > 0
                      ? ` · ✨ ${activeFxCount} effect${activeFxCount > 1 ? 's' : ''}`
                      : filterPreset !== 'none'
                      ? ` · ${filterPreset}`
                      : ''}
                    {effectsConfig.stickers.length > 0 ? ` · ${effectsConfig.stickers.length} sticker` : ''}
                    {activeTextOverlay ? ' · Aa text' : ''}
                    {voPreviewUrl ? ' · 🎙 voiceover' : ''}
                    {effectsConfig.translatedLanguage
                      ? ` · 🌐 ${effectsConfig.translatedLanguage.toUpperCase()}`
                      : ''}
                  </div>
                  <div style={{ fontSize: 12, color: '#A8AEC2' }}>
                    {selectedFile ? selectedFile.name : activeDraftId ? 'Resumed from Drafts' : 'Recorded clip'}
                  </div>
                </div>
              </div>
              <button type="button" onClick={() => setStep('edit')} style={ghostBtnSmall}>
                ← Studio Effects
              </button>
            </div>

            <ActivityBackgroundBar
              title="🖼️ Video Cover & Platform Backdrop"
              subtitle="Click Expedite Consults LLC to set it as your clip cover & platform backdrop"
              compact={true}
              onSelectImageUrl={(url) => {
                if (url) {
                  setUploadedCoverUrl(url);
                  setCoverPreviewUrl(url);
                  setCoverBlob(null);
                }
              }}
            />

            {/* Caption + AI Assist */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 700, color: '#FAFAFA' }}>
                  Caption &amp; #hashtags
                </label>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleAiAssist}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: '1px solid rgba(116, 102, 245, 0.55)',
                    background: 'rgba(116, 102, 245, 0.14)',
                    color: '#C4B5FD',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {aiLoading ? '✨ Thinking…' : '✨ AI Suggest'}
                </button>
              </div>
              <textarea
                rows={3}
                value={caption}
                onChange={(e) => {
                  setCaption(e.target.value);
                  setDirty(true);
                }}
                placeholder="Write a short caption and #hashtags…"
                style={{ ...inputStyle, resize: 'vertical' }}
              />

              {/* AI Suggestions Tray */}
              {aiSuggestions && (
                <div
                  style={{
                    marginTop: 10,
                    padding: 12,
                    borderRadius: 14,
                    background: '#10131D',
                    border: '1px solid rgba(116, 102, 245, 0.4)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, fontWeight: 800, color: '#9D95FF' }}>
                      ✨ Tap any suggestion to use it
                    </span>
                    <button
                      type="button"
                      onClick={() => setAiSuggestions(null)}
                      style={{ background: 'none', border: 0, color: '#A8AEC2', fontSize: 12, cursor: 'pointer' }}
                    >
                      Hide
                    </button>
                  </div>
                  {aiSuggestions.titles.length > 0 && (
                    <div>
                      <div style={{ fontSize: 11, color: '#A8AEC2', marginBottom: 4 }}>Overlay / Title hooks</div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {aiSuggestions.titles.map((t, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => {
                              setOverlayText(t.slice(0, 90));
                              if (!caption.trim()) setCaption(t);
                              setDirty(true);
                              notify('Applied title hook');
                            }}
                            style={suggestionPill}
                          >
                            Aa {t}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {aiSuggestions.captions.length > 0 && (
                    <div>
                      <div style={{ fontSize: 11, color: '#A8AEC2', marginBottom: 4 }}>Captions</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {aiSuggestions.captions.map((c, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => {
                              setCaption(c);
                              setDirty(true);
                            }}
                            style={{ ...suggestionPill, textAlign: 'left', borderRadius: 10 }}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {aiSuggestions.hashtags.length > 0 && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {aiSuggestions.hashtags.map((h) => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => appendHashtag(h)}
                          style={{
                            padding: '5px 10px',
                            borderRadius: 999,
                            border: '1px solid rgba(33, 201, 183, 0.45)',
                            background: 'rgba(33, 201, 183, 0.1)',
                            color: '#21C9B7',
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          +#{h}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Clean Visibility Selector */}
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#A8AEC2', display: 'block', marginBottom: 6 }}>
                Who can watch
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {(
                  [
                    { id: 'public' as const, label: '🌐 Public' },
                    { id: 'followers_only' as const, label: '👥 Followers' },
                    { id: 'private' as const, label: '🔒 Only me' },
                  ] as const
                ).map((v) => {
                  const on = visibility === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setVisibility(v.id);
                        setDirty(true);
                      }}
                      style={{
                        padding: '10px 8px',
                        minHeight: 42,
                        borderRadius: 12,
                        border: on ? '1.5px solid #7466F5' : '1px solid #34394C',
                        background: on ? 'rgba(116,102,245,0.16)' : '#10131D',
                        color: on ? '#FAFAFA' : '#A8AEC2',
                        fontWeight: 700,
                        fontSize: 13,
                        cursor: 'pointer',
                      }}
                    >
                      {v.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* "More options" Fold — keeps Sound, CC & Takeaway Card 1 tap away without clutter */}
            <div>
              <button
                type="button"
                onClick={() => setShowMorePublish((v) => !v)}
                style={{
                  background: 'none',
                  border: 0,
                  color: '#A8AEC2',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                  padding: '4px 0',
                }}
              >
                {showMorePublish ? '▴ Hide extra options' : '▾ More options (Soundtrack & Takeaway card)'}
              </button>

              {showMorePublish && (
                <div
                  style={{
                    marginTop: 10,
                    padding: 14,
                    borderRadius: 14,
                    background: '#10131D',
                    border: '1px solid #2C3144',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                      <label style={smallLabelStyle}>♫ Backing Audio Track</label>
                      {soundTrackId !== 'original' && onAuditionTrack && (
                        <button
                          type="button"
                          onClick={() => onAuditionTrack(soundTrackId)}
                          style={{ background: 'none', border: 0, color: '#9D95FF', fontSize: 11, fontWeight: 800, cursor: 'pointer' }}
                        >
                          ▶ Preview
                        </button>
                      )}
                    </div>
                    <select
                      value={soundTrackId}
                      onChange={(e) => {
                        setSoundTrackId(e.target.value);
                        setDirty(true);
                        if (e.target.value !== 'original' && onAuditionTrack) onAuditionTrack(e.target.value);
                      }}
                      style={inputStyle}
                    >
                      {SOUND_LIBRARY.map((trk) => (
                        <option key={trk.id} value={trk.id}>
                          {trk.title} — {trk.artist} {trk.bpm ? `(${trk.bpm} BPM)` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      padding: '8px 10px',
                      borderRadius: 10,
                      background: '#1C2030',
                      border: '1px solid #34394C',
                      fontSize: 12,
                      color: '#A8AEC2',
                    }}
                  >
                    <span>
                      💬 Subtitles &amp; AI Dubbing:{' '}
                      <strong style={{ color: '#FAFAFA' }}>
                        {spokenTranscript.trim()
                          ? `${spokenTranscript.trim().split(/\s+/).length} words synced`
                          : 'Auto-synced from caption'}
                        {effectsConfig.translatedLanguage
                          ? ` + 🌐 ${effectsConfig.translatedLanguage.toUpperCase()}`
                          : ''}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep('edit')}
                      style={{
                        background: 'none',
                        border: 0,
                        color: '#21C9B7',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      Studio AI →
                    </button>
                  </div>

                  <div>
                    <label style={{ ...smallLabelStyle, color: '#21C9B7', display: 'block', marginBottom: 6 }}>
                      📌 Interactive Takeaway Card (Optional)
                    </label>
                    <input
                      value={takeawayTitle}
                      onChange={(e) => setTakeawayTitle(e.target.value)}
                      placeholder="Checklist title (e.g. 3 Lighting Tips)"
                      style={{ ...inputStyle, marginBottom: 6 }}
                    />
                    <textarea
                      rows={2}
                      value={takeawayBullets}
                      onChange={(e) => setTakeawayBullets(e.target.value)}
                      placeholder={'One step per line…'}
                      style={{ ...inputStyle, marginBottom: 6 }}
                    />
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: 6 }}>
                      <input
                        value={takeawayCtaLabel}
                        onChange={(e) => setTakeawayCtaLabel(e.target.value)}
                        placeholder="Link label (optional)"
                        style={inputStyle}
                      />
                      <input
                        value={takeawayCtaUrl}
                        onChange={(e) => setTakeawayCtaUrl(e.target.value)}
                        placeholder="https://…"
                        style={inputStyle}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Actions: Save Draft + Publish */}
            <label
              data-vlbridge-toggle="true"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                padding: '9px 12px',
                borderRadius: 12,
                background: vlbridgeSyndicate ? 'rgba(33, 201, 183, 0.12)' : '#141824',
                border: vlbridgeSyndicate ? '1px solid rgba(33, 201, 183, 0.5)' : '1px solid #34394C',
                fontSize: 12,
                fontWeight: 800,
                color: vlbridgeSyndicate ? '#5EEAD4' : '#A8AEC2',
                cursor: 'pointer',
              }}
            >
              <span>🌐 VLBRIDGE · Auto-Syndicate to ConnectLn 360 Feed (with ConnectLn mark)</span>
              <input
                type="checkbox"
                checked={vlbridgeSyndicate}
                onChange={(e) => setVlbridgeSyndicate(e.target.checked)}
                style={{ accentColor: '#21C9B7', width: 16, height: 16 }}
              />
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: 10, marginTop: 4 }}>
              <button
                type="button"
                disabled={Boolean(submitting) || streamFinalizing}
                onClick={handleSaveDraft}
                style={{
                  ...ghostBtnLarge,
                  opacity: submitting ? 0.6 : 1,
                }}
              >
                {submitting === 'draft'
                  ? uploadProgressPct > 0
                    ? `Saving (${uploadProgressPct}%)…`
                    : 'Saving Draft…'
                  : '💾 Save Draft'}
              </button>
              <button
                type="button"
                disabled={Boolean(submitting) || streamFinalizing}
                onClick={handlePublish}
                style={{
                  ...primaryBtnLarge,
                  opacity: submitting ? 0.6 : 1,
                }}
              >
                {submitting === 'publish'
                  ? uploadProgressPct > 0
                    ? `Uploading (${uploadProgressPct}%)…`
                    : 'Publishing…'
                  : '🚀 Publish Video'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const backdropStyle: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 70,
  background: 'rgba(8, 10, 16, 0.84)',
  backdropFilter: 'blur(8px)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 16,
};

const sheetStyle: React.CSSProperties = {
  width: '100%',
  maxWidth: 760,
  maxHeight: '92vh',
  overflowY: 'auto',
  borderRadius: 24,
  background: '#1C2030',
  border: '1px solid #34394C',
  padding: 20,
  color: '#FAFAFA',
  boxShadow: '0 24px 64px rgba(0,0,0,0.65)',
  boxSizing: 'border-box',
};

const closeBtnStyle: React.CSSProperties = {
  width: 40,
  height: 40,
  borderRadius: 20,
  border: '1px solid #34394C',
  background: '#282D40',
  color: '#FAFAFA',
  fontSize: 15,
  fontWeight: 700,
  cursor: 'pointer',
};

const sourceCardBtn: React.CSSProperties = {
  padding: '12px 14px',
  minHeight: 58,
  borderRadius: 14,
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  textAlign: 'left',
  cursor: 'pointer',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 12,
  border: '1px solid #34394C',
  background: '#1C2030',
  color: '#FAFAFA',
  fontSize: 14,
  boxSizing: 'border-box',
};

const smallLabelStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 700,
  color: '#A8AEC2',
};

const chipBtn: React.CSSProperties = {
  padding: '6px 11px',
  minHeight: 34,
  borderRadius: 10,
  border: '1px solid #34394C',
  color: '#FAFAFA',
  fontSize: 12,
  fontWeight: 700,
  cursor: 'pointer',
};

const suggestionPill: React.CSSProperties = {
  padding: '7px 11px',
  borderRadius: 999,
  border: '1px solid #34394C',
  background: '#1C2030',
  color: '#E4E4E7',
  fontSize: 12,
  fontWeight: 600,
  cursor: 'pointer',
};

const primaryBtnLarge: React.CSSProperties = {
  padding: '12px 18px',
  minHeight: 46,
  borderRadius: 12,
  border: 'none',
  background: '#7466F5',
  color: '#FFFFFF',
  fontWeight: 800,
  fontSize: 14,
  cursor: 'pointer',
};

const ghostBtnLarge: React.CSSProperties = {
  padding: '12px 16px',
  minHeight: 46,
  borderRadius: 12,
  border: '1px solid #34394C',
  background: '#282D40',
  color: '#FAFAFA',
  fontWeight: 700,
  fontSize: 14,
  cursor: 'pointer',
};

const primaryBtnSmall: React.CSSProperties = {
  padding: '8px 14px',
  minHeight: 38,
  borderRadius: 10,
  border: 'none',
  background: '#7466F5',
  color: '#FFFFFF',
  fontWeight: 800,
  fontSize: 12,
  cursor: 'pointer',
};

const ghostBtnSmall: React.CSSProperties = {
  padding: '8px 12px',
  minHeight: 38,
  borderRadius: 10,
  border: '1px solid #34394C',
  background: '#1C2030',
  color: '#FAFAFA',
  fontWeight: 700,
  fontSize: 12,
  cursor: 'pointer',
};
