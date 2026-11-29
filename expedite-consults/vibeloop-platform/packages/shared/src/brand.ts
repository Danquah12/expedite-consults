/**
 * Centralized Brand, Audience & Media Configuration (SRS Section 1, 2, 3 & 13)
 * Rebrand the entire mobile, web, and API suite by editing this single file.
 */
export const BRAND_CONFIG = {
  appName: 'VibeLoop',
  slug: 'vibeloop',
  tagline: 'Create, learn, and connect in 60 seconds.',
  supportEmail: 'safety@vibeloop.app',
  minimumAgeYears: 13,
  mediaLimits: {
    maxDurationSeconds: 60,
    maxUploadSizeBytes: 150 * 1024 * 1024, // 150 MB (VID-01)
    preferredAspectRatio: '9:16',
    targetResolution: '720p',
    acceptedMimeTypes: ['video/mp4', 'video/quicktime'] as const,
  },
  colors: {
    background: '#10131D',      // Midnight navy (spec bg/base)
    surface: '#1C2030',         // Elevated sheet / card surface (spec bg/surface)
    border: '#34394C',          // Subtle divider (spec border/default)
    primary: '#7466F5',         // Nova violet (spec brand/primary)
    primaryText: '#FFFFFF',
    studioAccent: '#21C9B7',    // Teal accent (spec brand/accent)
    danger: '#F43F5E',          // Likes heart & safety actions
    textPrimary: '#FAFAFA',
    textMuted: '#A8AEC2',
  },
} as const;

/**
 * Onboarding & Discovery Pillars tailored to the approved Section 13 Audience:
 * Combination of Entertainment, Education/Skills, and Creator Communities.
 */
export const AUDIENCE_PILLARS = [
  {
    id: 'entertainment',
    label: 'Entertainment & Culture',
    tags: ['comedy', 'music', 'storytime', 'cinematic', 'dailyvibes'],
  },
  {
    id: 'education',
    label: 'Education, Learning & Skills',
    tags: ['microlearning', 'coding', 'design', 'culinary', 'languages', 'career'],
  },
  {
    id: 'communities',
    label: 'Creators & Communities',
    tags: ['behindthescenes', 'filmmaking', 'indiebuilders', 'fitness', 'bookclub'],
  },
] as const;
