import type {
  Element,
  ContentElement,
  RepeaterElement,
  ConditionalElement,
  ElementType,
} from '@/types/elements';

const DEFAULT_SIZE = { width: 200, height: 32 };
const DEFAULT_POSITION = { x: 0, y: 0 };

function newId(): string {
  return crypto.randomUUID();
}

function baseDefaults(type: ElementType) {
  return {
    id: newId(),
    type,
    position: { ...DEFAULT_POSITION },
    size: { ...DEFAULT_SIZE },
  };
}

export function createDefaultContentElement(type: ContentElement['type']): ContentElement {
  const base = baseDefaults(type);
  const sizes: Partial<Record<ContentElement['type'], { width: number; height: number }>> = {
    heading: { width: 300, height: 36 },
    text: { width: 200, height: 24 },
    button: { width: 120, height: 36 },
    image: { width: 150, height: 100 },
    divider: { width: 300, height: 2 },
    spacer: { width: 40, height: 40 },
    shape: { width: 80, height: 80 },
    table: { width: 280, height: 120 },
    pageNumber: { width: 120, height: 24 },
  };
  const size = sizes[type] ?? DEFAULT_SIZE;
  const content: Partial<Record<ContentElement['type'], string>> = {
    heading: 'Heading',
    text: 'Add your text here',
    button: 'Button',
    image: '',
    divider: '',
    spacer: '',
    shape: '',
    table: '',
    pageNumber: '',
  };
  const style: ContentElement['style'] | undefined =
    type === 'heading'
      ? { fontSize: 22, fontWeight: '700', color: '#1e293b' }
      : type === 'text'
        ? { fontSize: 14, color: '#475569' }
        : undefined;
  const out: ContentElement = {
    ...base,
    type,
    size: { ...base.size, ...size },
    content: content[type] ?? '',
    dynamic: false,
    imageSource: type === 'image' ? 'url' : undefined,
    ...(style ? { style } : {}),
  };
  if (type === 'shape') out.shapeKind = 'rectangle';
  if (type === 'table') {
    out.tableRows = 3;
    out.tableColumns = 3;
    out.tableHeaderRow = true;
    out.cellContents = [
      ['Header 1', 'Header 2', 'Header 3'],
      ['A1', 'A2', 'A3'],
      ['B1', 'B2', 'B3'],
    ];
  }
  if (type === 'pageNumber') {
    out.pageNumberCurrentVar = 'page';
    out.pageNumberTotalVar = 'totalPages';
  }
  return out;
}

export function createDefaultRepeater(): RepeaterElement {
  const base = baseDefaults('repeater');
  return {
    ...base,
    type: 'repeater',
    size: { width: 300, height: 120 },
    listVariableName: 'items',
    itemVariableName: 'item',
    children: [],
  };
}

export function createDefaultConditional(): ConditionalElement {
  const base = baseDefaults('conditional');
  return {
    ...base,
    type: 'conditional',
    size: { width: 300, height: 80 },
    conditionVariableName: 'showSection',
    children: [],
    elseChildren: [],
  };
}

export function createDefaultElement(type: ElementType): Element {
  if (type === 'repeater') return createDefaultRepeater();
  if (type === 'conditional') return createDefaultConditional();
  return createDefaultContentElement(type as ContentElement['type']);
}
