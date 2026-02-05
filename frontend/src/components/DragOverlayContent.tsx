import type { Element } from '@/types/elements';
import { isContentElement, isRepeater, isConditional } from '@/types/elements';
import type { Page } from '@/types';
import { SIDEBAR_ELEMENT_TYPE } from '@/constants/dnd';

const SIDEBAR_LABELS: Record<string, string> = {
  heading: 'Heading',
  text: 'Text',
  button: 'Button',
  image: 'Image',
  divider: 'Divider',
  spacer: 'Spacer',
  shape: 'Shape',
  table: 'Table',
  pageNumber: 'Page number',
  repeater: 'Repeater',
  conditional: 'Conditional',
};

function getLabel(element: Element): string {
  if (isContentElement(element)) {
    if (element.type === 'image') return element.imageUrl ? 'Image' : 'Image';
    if (element.type === 'divider') return '—';
    return (element.content ?? '').slice(0, 20) || element.type;
  }
  if (isRepeater(element)) return `{{#each ${element.listVariableName}}}`;
  if (isConditional(element)) return `{{#if ${element.conditionVariableName}}}`;
  return (element as Element).type;
}

interface DragOverlayContentProps {
  activeId: string;
  page: Page | undefined;
  scale: number;
}

export function DragOverlayContent({ activeId, page, scale }: DragOverlayContentProps) {
  if (activeId.startsWith('sidebar-')) {
    const type = activeId.replace('sidebar-', '');
    const label = SIDEBAR_LABELS[type] ?? type;
    return (
      <div
        className="rounded-lg border-2 border-accent-400 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-lg"
        style={{ cursor: 'grabbing' }}
      >
        + {label}
      </div>
    );
  }

  const element = page?.elements.find((e) => e.id === activeId);
  if (!element) return null;

  const { size } = element;
  const label = getLabel(element);
  const isShape = isContentElement(element) && element.type === 'shape';
  const shapeBg = isShape && element.style?.backgroundColor ? element.style.backgroundColor : '#e2e8f0';

  return (
    <div
      className="flex items-center justify-center overflow-hidden rounded-lg border-2 border-accent-400 bg-white shadow-xl"
      style={{
        width: size.width,
        height: size.height,
        minHeight: 8,
        cursor: 'grabbing',
        ...(isShape ? { backgroundColor: shapeBg } : {}),
      }}
    >
      {!isShape && <span className="truncate px-2 text-xs text-slate-600">{label}</span>}
    </div>
  );
}
