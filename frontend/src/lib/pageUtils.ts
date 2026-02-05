import type { Page, PageCanvas, PageSizeKey, Orientation } from '@/types';
import { createDefaultCanvas } from '@/types';

export function createPage(
  overrides?: Partial<Pick<Page, 'canvas'>> & { pageSize?: PageSizeKey; orientation?: Orientation }
): Page {
  const canvas: PageCanvas =
    overrides?.canvas ??
    createDefaultCanvas(overrides?.pageSize ?? 'A4', overrides?.orientation ?? 'portrait');
  return {
    id: crypto.randomUUID(),
    canvas,
    elements: [],
  };
}
