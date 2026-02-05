import type { Page } from '@/types';
import type {
  Element,
  ContentElement,
  RepeaterElement,
  ConditionalElement,
} from '@/types/elements';
import { isContentElement, isRepeater, isConditional } from '@/types/elements';

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Turn semicolon-separated style string into readable CSS block (one property per line). */
function styleStringToCssLines(styleStr: string): string {
  return styleStr
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((decl) => `  ${decl};`)
    .join('\n');
}

/** Format a single CSS rule with optional comment. */
function formatCssRule(selector: string, styleStr: string, comment?: string): string {
  const lines = styleStringToCssLines(styleStr);
  const commentLine = comment ? `  /* ${comment} */\n` : '';
  return `${commentLine}.${selector} {\n${lines}\n}\n`;
}

function buildStyleString(
  position: { x: number; y: number },
  size: { width: number; height: number },
  style?: ContentElement['style']
): string {
  const parts: string[] = [
    `position:absolute`,
    `left:${position.x}px`,
    `top:${position.y}px`,
    `width:${size.width}px`,
    `height:${size.height}px`,
  ];
  if (style?.fontFamily) parts.push(`font-family:${escapeHtml(style.fontFamily)}`);
  if (style?.fontSize != null) parts.push(`font-size:${style.fontSize}px`);
  if (style?.fontWeight) parts.push(`font-weight:${style.fontWeight}`);
  if (style?.color) parts.push(`color:${style.color}`);
  if (style?.backgroundColor) parts.push(`background-color:${style.backgroundColor}`);
  if (style?.textAlign) parts.push(`text-align:${style.textAlign}`);
  if (style?.border) {
    const b = style.border;
    parts.push(`border:${b.width}px solid ${b.color}`);
    if (b.radius) parts.push(`border-radius:${b.radius}px`);
  }
  if (style?.opacity != null) parts.push(`opacity:${style.opacity}`);
  if (style?.boxShadow) parts.push(`box-shadow:${escapeHtml(style.boxShadow)}`);
  if (style?.padding != null) parts.push(`padding:${style.padding}px`);
  return parts.join(';');
}

/** Full style string for an element (position, size, style, and shape-specific props). */
function getElementStyleString(
  el: Element,
  /** When set, output position in page coordinates (position + offset) for PDF export. */
  positionOffset?: { left: number; top: number }
): string {
  const { position, size, style } = el;
  const pos = positionOffset
    ? { x: position.x + positionOffset.left, y: position.y + positionOffset.top }
    : position;
  let styleStr = buildStyleString(pos, size, isContentElement(el) ? el.style : undefined);
  if (isContentElement(el) && el.type === 'shape') {
    const kind = el.shapeKind ?? 'rectangle';
    if (kind === 'circle') styleStr += ';border-radius:50%';
    else if (kind === 'triangle') styleStr += ';clip-path:polygon(50% 0%,0% 100%,100% 100%)';
    else if (kind === 'star') styleStr += ';clip-path:polygon(50% 0%,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)';
    else if (kind === 'hexagon') styleStr += ';clip-path:polygon(50% 0%,100% 25%,100% 75%,50% 100%,0% 75%,0% 25%)';
    else if (kind === 'diamond') styleStr += ';clip-path:polygon(50% 0%,100% 50%,50% 100%,0% 50%)';
    else if (kind === 'arrow') styleStr += ';clip-path:polygon(0% 20%,60% 20%,60% 0%,100% 50%,60% 100%,60% 80%,0% 80%)';
  }
  return styleStr;
}

function attrClassOrStyle(className: string | undefined, styleStr: string): string {
  if (className) return `class="${className}"`;
  return `style="${styleStr}"`;
}

function elementToHbs(el: Element, assetBaseUrl?: string, className?: string): string {
  const styleStr = getElementStyleString(el);

  if (isContentElement(el)) {
    const attr = attrClassOrStyle(className, styleStr);
    if (el.type === 'heading') {
      const content = el.dynamic && el.variableName
        ? `{{${el.variableName}}}`
        : escapeHtml(el.content ?? '');
      return `<div ${attr}>${content}</div>`;
    }
    if (el.type === 'text') {
      const content = el.dynamic && el.variableName
        ? `{{${el.variableName}}}`
        : escapeHtml(el.content ?? '');
      return `<div ${attr}>${content}</div>`;
    }
    if (el.type === 'button') {
      const content = el.dynamic && el.variableName
        ? `{{${el.variableName}}}`
        : escapeHtml(el.content ?? '');
      return `<div ${attr}>${content}</div>`;
    }
    if (el.type === 'image') {
      const src =
        el.dynamic && el.variableName
          ? `{{${el.variableName}}}`
          : el.imageSource === 'asset' && el.assetId && assetBaseUrl
            ? `${assetBaseUrl}/${el.assetId}`
            : el.imageUrl
              ? escapeHtml(el.imageUrl)
              : '';
      return `<img src="${src}" ${attr} alt="" />`;
    }
    if (el.type === 'divider') {
      return `<hr ${attr} />`;
    }
    if (el.type === 'spacer') {
      return `<div ${attr}></div>`;
    }
    if (el.type === 'shape') {
      return `<div ${attr}></div>`;
    }
    if (el.type === 'table') {
      const dataVar = el.tableVariableName?.trim();
      const columnKeys = el.tableColumnKeys?.length ? el.tableColumnKeys : ['name', 'value'];

      if (dataVar) {
        const thCells = columnKeys
          .map((k) => `<th class="template-th">${escapeHtml(k)}</th>`)
          .join('');
        const tdCells = columnKeys
          .map((k) => `<td class="template-td">{{${k}}}</td>`)
          .join('');
        const tableHtml = `<table class="template-table"><thead><tr>${thCells}</tr></thead><tbody>{{#each ${dataVar}}}<tr>${tdCells}</tr>{{/each}}</tbody></table>`;
        return `<div ${attr}>${tableHtml}</div>`;
      }

      const rows = el.tableRows ?? 2;
      const cols = el.tableColumns ?? 2;
      const header = el.tableHeaderRow ?? false;
      const cells = el.cellContents ?? [];
      let tableHtml = '<table class="template-table"><thead><tr>';
      if (header && cells[0]) {
        for (let c = 0; c < cols; c++) {
          const text = cells[0][c] != null ? escapeHtml(String(cells[0][c])) : '';
          tableHtml += `<th class="template-th">${text}</th>`;
        }
        tableHtml += '</tr></thead>';
      }
      tableHtml += '<tbody>';
      const startRow = header ? 1 : 0;
      for (let r = startRow; r < rows; r++) {
        tableHtml += '<tr>';
        for (let c = 0; c < cols; c++) {
          const row = cells[r];
          const text = row?.[c] != null ? escapeHtml(String(row[c])) : '';
          tableHtml += `<td class="template-td">${text}</td>`;
        }
        tableHtml += '</tr>';
      }
      tableHtml += '</tbody></table>';
      return `<div ${attr}>${tableHtml}</div>`;
    }
    if (el.type === 'pageNumber') {
      const current = el.pageNumberCurrentVar ?? 'page';
      const total = el.pageNumberTotalVar ?? 'totalPages';
      return `<div ${attr}>Page {{${current}}} of {{${total}}}</div>`;
    }
  }

  if (isRepeater(el)) {
    const listVar = el.listVariableName || 'items';
    const childrenHbs = (el.children ?? []).map((c) => elementToHbs(c, assetBaseUrl)).join('\n');
    const block = `{{#each ${listVar}}}\n${childrenHbs}\n{{/each}}`;
    const wrapper = className ? `class="${className}"` : `style="${getElementStyleString(el)}"`;
    return `<div ${wrapper}>\n${block}\n</div>`;
  }

  if (isConditional(el)) {
    const condVar = el.conditionVariableName || 'condition';
    const ifChildren = (el.children ?? []).map((c) => elementToHbs(c, assetBaseUrl)).join('\n');
    const elseChildren = (el.elseChildren ?? []).map((c) => elementToHbs(c, assetBaseUrl)).join('\n');
    const block = elseChildren
      ? `{{#if ${condVar}}}\n${ifChildren}\n{{else}}\n${elseChildren}\n{{/if}}`
      : `{{#if ${condVar}}}\n${ifChildren}\n{{/if}}`;
    const wrapper = className ? `class="${className}"` : `style="${getElementStyleString(el)}"`;
    return `<div ${wrapper}>\n${block}\n</div>`;
  }

  return '';
}

interface CssRule {
  selector: string;
  style: string;
  comment?: string;
}

function pageToHbs(page: Page, pageIndex: number, assetBaseUrl?: string): { rules: CssRule[]; html: string } {
  const { width, height } = page.canvas;

  const rules: CssRule[] = [];
  const pageClass = `page-${pageIndex}`;

  rules.push({
    selector: pageClass,
    style: `width:${width}px;height:${height}px;position:relative;page-break-after:always;box-sizing:border-box;overflow:hidden`,
    comment: `Page ${pageIndex + 1}`,
  });

  const elementHtml: string[] = [];
  page.elements.forEach((el, elIndex) => {
    const elClass = `el-p${pageIndex}-${elIndex}`;
    const typeLabel = isContentElement(el) ? el.type : el.type;
    rules.push({
      selector: elClass,
      style: getElementStyleString(el),
      comment: String(typeLabel),
    });
    elementHtml.push(elementToHbs(el, assetBaseUrl, elClass));
  });

  const inner = elementHtml.join('\n');
  const html = `
<div class="${pageClass}">
${inner}
</div>`;

  return { rules, html };
}

/** Shared table styles (used by all templates). */
const SHARED_TABLE_CSS: CssRule[] = [
  { selector: 'template-table', style: 'width:100%;height:100%;border-collapse:collapse;font-size:inherit' },
  { selector: 'template-th', style: 'border:1px solid #94a3b8;padding:4px 6px;text-align:left;background:#e2e8f0;font-weight:600' },
  { selector: 'template-td', style: 'border:1px solid #94a3b8;padding:4px 6px' },
];

const indent = (s: string) => s.split('\n').map((l) => (l ? `  ${l}` : '')).join('\n');

/**
 * Returns the exact CSS used for PDF output. Inject this in the canvas so canvas and PDF use the same layout.
 */
export function getStyleBlockForCanvas(pages: Page[]): string {
  const allRules: CssRule[] = [];
  pages.forEach((page, i) => {
    const { rules } = pageToHbs(page, i);
    allRules.push(...rules);
  });
  const tableCss = indent(
    SHARED_TABLE_CSS.map((r) => formatCssRule(r.selector, r.style, undefined)).join('').trim()
  );
  const pageCss = indent(allRules.map((r) => formatCssRule(r.selector, r.style, r.comment)).join('').trim());
  return `  /* Base: prevent any centering or offset; pixel-perfect match to PDF */
  html, body { margin: 0; padding: 0; box-sizing: border-box; }
  *, *::before, *::after { box-sizing: border-box; }
  body { display: block; text-align: left; }
  .page { position: relative; left: 0; top: 0; overflow: hidden; }

  /* Table styles (reusable) */
${tableCss}

  /* Page and element layout */
${pageCss}
`;
}

/**
 * Generate Handlebars HTML string from template pages.
 * Uses a single <style> block with classes; HTML uses class names for readability.
 */
export function pagesToHandlebars(pages: Page[], assetBaseUrl?: string): string {
  const allRules: CssRule[] = [];
  const htmlParts: string[] = [];

  pages.forEach((page, i) => {
    const { rules, html } = pageToHbs(page, i, assetBaseUrl);
    allRules.push(...rules);
    htmlParts.push(html);
  });

  const tableCss = indent(
    SHARED_TABLE_CSS.map((r) => formatCssRule(r.selector, r.style, undefined)).join('').trim()
  );
  const pageCss = indent(allRules.map((r) => formatCssRule(r.selector, r.style, r.comment)).join('').trim());

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
  /* Base: prevent any centering or offset; pixel-perfect match to canvas */
  html, body { margin: 0; padding: 0; box-sizing: border-box; }
  *, *::before, *::after { box-sizing: border-box; }
  body { display: block; text-align: left; }
  .page { position: relative; left: 0; top: 0; overflow: hidden; }

  /* Table styles (reusable) */
${tableCss}

  /* Page and element layout */
${pageCss}
  </style>
</head>
<body>
${htmlParts.join('\n')}
</body>
</html>`;
}

export type TemplateEngine = 'handlebars';

export interface GenerateOutputOptions {
  engine: TemplateEngine;
  data?: Record<string, unknown>;
  assetBaseUrl?: string;
}

/**
 * Engine-agnostic entry: generate output from template (pages) and optional data.
 * MVP implements only handlebars (HTML string).
 */
export function generateOutput(
  pages: Page[],
  options: GenerateOutputOptions
): string {
  if (options.engine !== 'handlebars') {
    throw new Error(`Unsupported engine: ${options.engine}`);
  }
  return pagesToHandlebars(pages, options.assetBaseUrl);
}
