// Pure Native MP4 Mode: Third-party YouTube/Vimeo iframe embeds removed so 100% of VibeLoop movies play watermark-free in VibeLoop's native HTML5 player.
export interface CuratedTubeVideo {
  id: string;
  ytId: string;
  title: string;
  authorName: string;
  creatorSlot: 'maya' | 'nora' | 'alex' | 'kenji';
  videoUrl: string;
  coverUrl: string;
  category: string;
  duration: number;
  tags: string[];
}

export const VL_TUBE_CURATED_PACK: CuratedTubeVideo[] = [];
