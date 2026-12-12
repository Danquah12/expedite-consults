// Native-only VL Tube Curated Pack (Legacy YouTube entries removed so 100% of VibeLoop videos play natively with VibeLoop branding only)
export interface CuratedTubeVideo {
  id: string;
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
