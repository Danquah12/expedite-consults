'use client';

import React, { useEffect, useState } from 'react';
import {
  PLATFORM_BACKGROUND_PRESETS,
  resolveActiveBackgroundUrl,
  usePlatformBackground,
  type BackgroundPresetId,
} from '@/lib/platform-backgrounds';
import { uploadMediaFile } from '@/lib/upload-media-client';

export function ActivityBackgroundBar({
  title = '🖼️ Activity & Studio Background',
  subtitle,
  showVirtualCamToggle = false,
  compact = false,
  onSelectImageUrl,
}: {
  title?: string;
  subtitle?: string;
  showVirtualCamToggle?: boolean;
  compact?: boolean;
  onSelectImageUrl?: (imageUrl: string | null, presetId: BackgroundPresetId) => void;
}) {
  const { bgState, activeImageUrl, updateBackground } = usePlatformBackground();
  const [uploading, setUploading] = useState(false);

  const handleChoosePreset = (presetId: Exclude<BackgroundPresetId, 'custom'>) => {
    const next = updateBackground({
      presetId,
      ...(presetId !== 'none' ? { virtualCamEnabled: true } : {}),
    });
    const url = resolveActiveBackgroundUrl(next);
    onSelectImageUrl?.(url, presetId);
  };

  const handleUploadCustom = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setUploading(true);
    try {
      const uploaded = await uploadMediaFile(f, { filename: f.name });
      const next = updateBackground({
        presetId: 'custom',
        customUrl: uploaded.videoUrl,
        virtualCamEnabled: true,
      });
      onSelectImageUrl?.(resolveActiveBackgroundUrl(next), 'custom');
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          const next = updateBackground({
            presetId: 'custom',
            customUrl: reader.result,
            virtualCamEnabled: true,
          });
          onSelectImageUrl?.(resolveActiveBackgroundUrl(next), 'custom');
        }
      };
      reader.readAsDataURL(f);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      style={{
        padding: compact ? '10px 12px' : '12px 14px',
        borderRadius: 14,
        background: 'rgba(18, 22, 36, 0.9)',
        border: '1px solid #303854',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <div>
          <div style={{ fontSize: 12, fontWeight: 900, color: '#E2E8F0' }}>{title}</div>
          {subtitle && (
            <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 1 }}>{subtitle}</div>
          )}
        </div>

        {showVirtualCamToggle && activeImageUrl && (
          <button
            type="button"
            onClick={() =>
              updateBackground({
                virtualCamEnabled: !bgState.virtualCamEnabled,
                virtualCamExplicit: true,
              })
            }
            style={{
              padding: '5px 10px',
              borderRadius: 999,
              border: bgState.virtualCamEnabled
                ? '1px solid #21C9B7'
                : '1px solid #3B435E',
              background: bgState.virtualCamEnabled
                ? 'rgba(33, 201, 183, 0.2)'
                : '#1B2032',
              color: bgState.virtualCamEnabled ? '#5EEAD4' : '#CBD5E1',
              fontSize: 11,
              fontWeight: 800,
              cursor: 'pointer',
            }}
            title="Replaces your physical room behind you on camera with the selected Expedite Consults backdrop"
          >
            🎥 Virtual Cam BG: {bgState.virtualCamEnabled ? 'ON ✓' : 'OFF'}
          </button>
        )}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        {PLATFORM_BACKGROUND_PRESETS.map((preset) => {
          const selected = bgState.presetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleChoosePreset(preset.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 10px 6px 7px',
                borderRadius: 10,
                border: selected ? '1.5px solid #38BDF8' : '1px solid #343C56',
                background: selected ? 'rgba(56, 189, 248, 0.16)' : '#151929',
                color: selected ? '#F8FAFC' : '#CBD5E1',
                fontSize: 11.5,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              <span
                style={{
                  width: 38,
                  height: 22,
                  borderRadius: 5,
                  overflow: 'hidden',
                  background: preset.bgColor,
                  border: '1px solid rgba(255,255,255,0.18)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {preset.imageUrl ? (
                  <img
                    src={preset.imageUrl}
                    alt={preset.shortLabel}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <span style={{ fontSize: 9, color: '#94A3B8' }}>●</span>
                )}
              </span>
              <span>{preset.shortLabel}</span>
            </button>
          );
        })}

        {bgState.customUrl && (
          <button
            type="button"
            onClick={() => {
              const next = updateBackground({ presetId: 'custom', virtualCamEnabled: true });
              onSelectImageUrl?.(resolveActiveBackgroundUrl(next), 'custom');
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 10px 6px 7px',
              borderRadius: 10,
              border:
                bgState.presetId === 'custom'
                  ? '1.5px solid #38BDF8'
                  : '1px solid #343C56',
              background:
                bgState.presetId === 'custom'
                  ? 'rgba(56, 189, 248, 0.16)'
                  : '#151929',
              color: '#F8FAFC',
              fontSize: 11.5,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            <img
              src={bgState.customUrl}
              alt="Custom background"
              style={{
                width: 38,
                height: 22,
                borderRadius: 5,
                objectFit: 'cover',
                border: '1px solid rgba(255,255,255,0.18)',
              }}
            />
            <span>Custom</span>
          </button>
        )}

        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '7px 11px',
            borderRadius: 10,
            border: '1px dashed #475569',
            background: '#151929',
            color: '#94A3B8',
            fontSize: 11,
            fontWeight: 800,
            cursor: uploading ? 'wait' : 'pointer',
          }}
        >
          <span>{uploading ? 'Uploading...' : '+ Upload Image'}</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleUploadCustom}
            style={{ display: 'none' }}
          />
        </label>
      </div>
    </div>
  );
}

/**
 * Mounted once in RootLayout (`app/layout.tsx`) so the selected Expedite Consults LLC
 * (or custom) background works across ALL platform pages & activities, with a 1-click
 * floating switcher accessible anywhere on VibeLoop.
 */
export function GlobalPlatformBackgroundShell() {
  const { bgState, hydrated, activeImageUrl, activeLabel, updateBackground } =
    usePlatformBackground();
  const [open, setOpen] = useState(false);

  const pageWallpaperActive = Boolean(hydrated && activeImageUrl && bgState.applyToPages);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (pageWallpaperActive) {
      document.documentElement.setAttribute('data-vl-bg-active', '1');
    } else {
      document.documentElement.removeAttribute('data-vl-bg-active');
    }
  }, [pageWallpaperActive]);

  useEffect(() => {
    const onOpenDrawer = () => setOpen((prev) => !prev);
    window.addEventListener('vibeloop-toggle-bg-picker', onOpenDrawer);
    return () => window.removeEventListener('vibeloop-toggle-bg-picker', onOpenDrawer);
  }, []);

  return (
    <>
      {pageWallpaperActive && activeImageUrl && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 0,
            pointerEvents: 'none',
            backgroundColor: '#030C1D',
            backgroundImage: `radial-gradient(circle at 50% 42%, rgba(3, 12, 29, 0.36) 0%, rgba(4, 10, 22, 0.76) 100%), url("${activeImageUrl}")`,
            backgroundSize: 'cover, contain',
            backgroundPosition: 'center, center',
            backgroundRepeat: 'no-repeat, no-repeat',
          }}
        />
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Select Platform & Studio Background"
          onClick={() => setOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 940,
            background: 'rgba(5, 8, 18, 0.62)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 420,
              maxWidth: 'calc(100vw - 32px)',
              padding: 16,
              borderRadius: 18,
              background: 'rgba(16, 20, 34, 0.98)',
              border: '1px solid #3B4466',
              boxShadow: '0 24px 60px rgba(0,0,0,0.75)',
              backdropFilter: 'blur(14px)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 900, color: '#F8FAFC' }}>
                🖼️ Platform &amp; Studio Background
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close background selector"
                style={{
                  border: '1px solid #334155',
                  borderRadius: 999,
                  width: 30,
                  height: 30,
                  background: '#151B2D',
                  color: '#CBD5E1',
                  fontSize: 14,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            </div>

            <ActivityBackgroundBar
              title="Choose Background for All Activities"
              subtitle="Applies across Live TV, Podcasts, Video Studio, Invites & Pages"
              showVirtualCamToggle={true}
              compact={true}
            />

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 11.5,
                fontWeight: 700,
                color: '#CBD5E1',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={bgState.applyToPages}
                onChange={(e) => updateBackground({ applyToPages: e.target.checked })}
              />
              <span>Show selected background behind all platform pages</span>
            </label>
          </div>
        </div>
      )}

      {/* Floating Platform-Wide Background Switcher Pill (shown on standalone pages; inside .vl-root it lives cleanly in Header & Sidebar!) */}
      <div
        className="vl-bg-fab-wrap"
        style={{
          position: 'fixed',
          left: 16,
          bottom: 16,
          zIndex: 38,
        }}
      >
        <button
          type="button"
          onClick={() => setOpen((s) => !s)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 13px',
            borderRadius: 999,
            border: activeImageUrl ? '1.5px solid #38BDF8' : '1px solid #343C56',
            background: 'rgba(18, 22, 36, 0.92)',
            color: '#F8FAFC',
            fontSize: 12,
            fontWeight: 800,
            cursor: 'pointer',
            boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
            backdropFilter: 'blur(10px)',
          }}
        >
          <span>🖼️</span>
          <span className="vl-bg-fab-label">BG: {hydrated ? activeLabel : 'Default Dark'}</span>
        </button>
      </div>
    </>
  );
}
