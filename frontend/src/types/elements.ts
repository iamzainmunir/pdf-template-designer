/** Content element types */
export type ContentElementType =
  | 'heading'
  | 'text'
  | 'button'
  | 'image'
  | 'divider'
  | 'spacer'
  | 'shape'
  | 'table'
  | 'pageNumber';

/** Block element types (have children) */
export type BlockElementType = 'repeater' | 'conditional';

export type ElementType = ContentElementType | BlockElementType;

export const CONTENT_ELEMENT_TYPES: ContentElementType[] = [
  'heading',
  'text',
  'button',
  'image',
  'divider',
  'spacer',
  'shape',
  'table',
  'pageNumber',
];

export const BLOCK_ELEMENT_TYPES: BlockElementType[] = ['repeater', 'conditional'];

export function isBlockType(type: ElementType): type is BlockElementType {
  return BLOCK_ELEMENT_TYPES.includes(type as BlockElementType);
}

export interface Position {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface BorderStyle {
  width: number;
  color: string;
  radius: number;
}

/** Styling applied to text/box elements */
export interface ElementStyle {
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: string;
  color?: string;
  backgroundColor?: string;
  textAlign?: 'left' | 'center' | 'right';
  border?: BorderStyle;
  opacity?: number;
  boxShadow?: string;
  padding?: number;
}

/** Image source: URL or uploaded asset */
export type ImageSource = 'url' | 'asset';

export interface BaseElement {
  id: string;
  type: ElementType;
  position: Position;
  size: Size;
  style?: ElementStyle;
}

/** Shape visual variant (shape element only) */
export type ShapeKind =
  | 'rectangle'
  | 'square'
  | 'circle'
  | 'triangle'
  | 'star'
  | 'hexagon'
  | 'diamond'
  | 'arrow';

export interface ContentElement extends BaseElement {
  type: ContentElementType;
  content?: string;
  dynamic?: boolean;
  variableName?: string;
  /** Image only */
  imageSource?: ImageSource;
  imageUrl?: string;
  assetId?: string;
  /** Shape only */
  shapeKind?: ShapeKind;
  /** Table: dimensions and optional header */
  tableRows?: number;
  tableColumns?: number;
  tableHeaderRow?: boolean;
  /** Table: static cell text [row][col] */
  cellContents?: string[][];
  /** Table: when set, rows come from this variable (array of objects); use with tableColumnKeys */
  tableVariableName?: string;
  /** Table: property keys for each column when tableVariableName is set (e.g. ["name","email","amount"]) */
  tableColumnKeys?: string[];
  /** Page number element: variable names for current page and total (default page, totalPages) */
  pageNumberCurrentVar?: string;
  pageNumberTotalVar?: string;
}

export interface RepeaterElement extends BaseElement {
  type: 'repeater';
  listVariableName: string;
  itemVariableName?: string;
  children: Element[];
}

export interface ConditionalElement extends BaseElement {
  type: 'conditional';
  conditionVariableName: string;
  children: Element[];
  /** Optional else-branch child elements */
  elseChildren?: Element[];
}

export type Element = ContentElement | RepeaterElement | ConditionalElement;

export function isRepeater(el: Element): el is RepeaterElement {
  return el.type === 'repeater';
}

export function isConditional(el: Element): el is ConditionalElement {
  return el.type === 'conditional';
}

export function isContentElement(el: Element): el is ContentElement {
  return CONTENT_ELEMENT_TYPES.includes(el.type as ContentElementType);
}
