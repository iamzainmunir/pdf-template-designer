/** Page size preset key */
export type PageSizeKey = 'A4' | 'Letter' | 'Legal';

/** Portrait or landscape */
export type Orientation = 'portrait' | 'landscape';

export interface CanvasPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Canvas settings for one page (dimensions in logical px) */
export interface PageCanvas {
  width: number;
  height: number;
  padding: CanvasPadding;
  pageSize: PageSizeKey;
  orientation: Orientation;
}

import type { Element } from './elements';

/** One page: canvas + elements */
export interface Page {
  id: string;
  canvas: PageCanvas;
  elements: Element[];
}

/** Logical px dimensions for each page size (portrait) */
export const PAGE_DIMENSIONS: Record<PageSizeKey, { width: number; height: number }> = {
  A4: { width: 595, height: 842 },
  Letter: { width: 612, height: 792 },
  Legal: { width: 612, height: 1008 },
};

export const DEFAULT_PADDING: CanvasPadding = {
  top: 40,
  right: 40,
  bottom: 40,
  left: 40,
};

export function createDefaultCanvas(
  pageSize: PageSizeKey = 'A4',
  orientation: Orientation = 'portrait'
): PageCanvas {
  const { width: w, height: h } = PAGE_DIMENSIONS[pageSize];
  const width = orientation === 'portrait' ? w : h;
  const height = orientation === 'portrait' ? h : w;
  return {
    width,
    height,
    padding: { ...DEFAULT_PADDING },
    pageSize,
    orientation,
  };
}
