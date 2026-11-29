import React from 'react';
import type { VideoTextOverlay } from '@/lib/video-effects';

export default function VideoTextOverlayBadge({
  overlay,
  compact = false,
}: {
  overlay?: VideoTextOverlay | null;
  compact?: boolean;
}) {
  if (!overlay?.text) return null;

  const posStyle: React.CSSProperties =
    overlay.position === 'top'
      ? { top: compact ? 14 : 62 }
      : overlay.position === 'bottom'
      ? { bottom: compact ? 18 : 138 }
      : { top: '46%', transform: 'translateY(-50%)' };

  const textColor = overlay.color || '#FFFFFF';
  const isLightFill = textColor === '#FFFFFF' || textColor === '#FACC15';

  const variantStyle: React.CSSProperties =
    overlay.style === 'neon'
      ? {
          padding: compact ? '4px 10px' : '7px 14px',
          borderRadius: 12,
          background: 'rgba(16, 19, 29, 0.72)',
          border: `1.5px solid ${textColor}`,
          color: textColor,
          boxShadow: `0 0 18px ${textColor}66`,
          textShadow: `0 0 10px ${textColor}99`,
        }
      : overlay.style === 'outline'
      ? {
          padding: compact ? '3px 8px' : '5px 10px',
          background: 'transparent',
          color: textColor,
          textShadow:
            '0 2px 10px rgba(0,0,0,0.95), 0 0 3px rgba(0,0,0,0.95), 1px 1px 0 rgba(0,0,0,0.85)',
        }
      : {
          padding: compact ? '5px 10px' : '8px 15px',
          borderRadius: 12,
          background: textColor === '#FFFFFF' ? 'rgba(16, 19, 29, 0.88)' : textColor,
          color: textColor === '#FFFFFF' ? '#FFFFFF' : isLightFill ? '#10131D' : '#FFFFFF',
          boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
        };

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: compact ? 10 : 18,
        right: compact ? 10 : 68,
        ...posStyle,
        zIndex: 18,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <span
        style={{
          maxWidth: '100%',
          fontSize: compact ? 12 : 16,
          fontWeight: 800,
          lineHeight: 1.3,
          textAlign: 'center',
          wordBreak: 'break-word',
          ...variantStyle,
        }}
      >
        {overlay.text}
      </span>
    </div>
  );
}
