/** Zoom options for canvas (visual only; coordinates stay in logical px) */
export const ZOOM_OPTIONS = [50, 75, 100] as const;

export type ZoomLevel = (typeof ZOOM_OPTIONS)[number];

/** Page size used for fit-to-view calculation (A4 logical px) */
export const PAGE_WIDTH = 595;
export const PAGE_HEIGHT = 842;

export const ZOOM_MIN = 25;
export const ZOOM_MAX = 150;
