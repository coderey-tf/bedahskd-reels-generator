export const REELS_SAFE_AREA = {
  top: 150,
  right: 72,
  bottom: 260,
  left: 72,
} as const;

export const CONTENT_WIDTH = 1080 - REELS_SAFE_AREA.left - REELS_SAFE_AREA.right;
export const CONTENT_HEIGHT = 1920 - REELS_SAFE_AREA.top - REELS_SAFE_AREA.bottom;
