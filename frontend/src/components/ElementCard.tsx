import { useRef, useCallback, useState, useEffect } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { useDesignerStore } from '@/store/designerStore';
import type { Element, ContentElement, ShapeKind, ElementStyle } from '@/types/elements';
import { isContentElement, isRepeater, isConditional } from '@/types/elements';
import { CANVAS_ELEMENT_TYPE } from '@/constants/dnd';

type ResizeCorner = 'nw' | 'ne' | 'sw' | 'se';

const SHAPE_CLIP: Record<ShapeKind, string> = {
  rectangle: '',
  square: '',
  circle: '50%',
  triangle: 'polygon(50% 0%, 0% 100%, 100% 100%)',
  star: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)',
  hexagon: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)',
  diamond: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
  arrow: 'polygon(0% 20%, 60% 20%, 60% 0%, 100% 50%, 60% 100%, 60% 80%, 0% 80%)',
};

function ShapePreview({ kind, style }: { kind: ShapeKind; style?: ElementStyle }) {
  const isCircle = kind === 'circle';
  const border = style?.border;
  const radius = border?.radius ?? 0;
  const clip = SHAPE_CLIP[kind];
  return (
    <div
      className="w-full h-full pointer-events-none"
      style={{
        backgroundColor: style?.backgroundColor || '#e2e8f0',
        border: border ? `${border.width}px solid ${border.color}` : undefined,
        borderRadius: isCircle ? '50%' : radius ? `${radius}px` : undefined,
        clipPath: clip || undefined,
      }}
      title="Shape"
    />
  );
}

function TablePreview({ element }: { element: ContentElement }) {
  const dataVar = element.tableVariableName?.trim();
  const columnKeys = element.tableColumnKeys?.length ? element.tableColumnKeys : ['name', 'value'];
  const globalVariables = useDesignerStore((s) => s.globalVariables);

  if (dataVar) {
    const sample = globalVariables[dataVar];
    const rows = Array.isArray(sample) ? sample : [];
    return (
      <div className="w-full h-full overflow-auto pointer-events-none border border-slate-300 rounded" style={{ fontSize: 10 }}>
        <table className="w-full border-collapse" style={{ fontFamily: element.style?.fontFamily, color: element.style?.color }}>
          <thead>
            <tr className="bg-slate-200 font-semibold">
              {columnKeys.map((k, i) => (
                <td key={i} className="border border-slate-400 px-1 py-0.5 truncate max-w-[80px]">{k}</td>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 5).map((row: unknown, ri: number) => (
              <tr key={ri}>
                {columnKeys.map((k, ci) => (
                  <td key={ci} className="border border-slate-400 px-1 py-0.5 truncate max-w-[80px]">
                    {String((row as Record<string, unknown>)[k] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={columnKeys.length} className="border border-slate-400 px-1 py-0.5 text-slate-400">Set "{dataVar}" in Variables</td></tr>
            )}
          </tbody>
        </table>
      </div>
    );
  }

  const rows = element.tableRows ?? 2;
  const cols = element.tableColumns ?? 2;
  const header = element.tableHeaderRow ?? false;
  const cells = element.cellContents ?? [];
  const style = element.style;
  return (
    <div className="w-full h-full overflow-auto pointer-events-none border border-slate-300 rounded" style={{ fontSize: 10 }}>
      <table className="w-full h-full border-collapse" style={{ fontFamily: style?.fontFamily, color: style?.color }}>
        <tbody>
          {header && (
            <tr className="bg-slate-200 font-semibold">
              {Array.from({ length: cols }, (_, i) => (
                <td key={i} className="border border-slate-400 px-1 py-0.5 truncate max-w-[80px]">
                  {cells[0]?.[i] ?? `H${i + 1}`}
                </td>
              ))}
            </tr>
          )}
          {Array.from({ length: header ? rows - 1 : rows }, (_, ri) => (
            <tr key={ri}>
              {Array.from({ length: cols }, (_, ci) => (
                <td key={ci} className="border border-slate-400 px-1 py-0.5 truncate max-w-[80px]">
                  {cells[header ? ri + 1 : ri]?.[ci] ?? ''}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface ElementCardProps {
  element: Element;
  isSelected: boolean;
  onSelect: () => void;
  pageIndex: number;
  scale: number;
  contentRef: React.RefObject<HTMLDivElement | null>;
  onUpdateElement: (pageIndex: number, elementId: string, patch: Partial<Element>) => void;
  /** When false, only render hit area and selection UI; content comes from PDF-identical layer underneath */
  contentVisible?: boolean;
}

function contentPreview(
  el: ContentElement,
  globalVariables: Record<string, string | unknown[]>
): string {
  if (el.type === 'image') return 'Image';
  if (el.type === 'divider') return '—';
  if (el.type === 'spacer') return '';
  if (el.type === 'shape') return '';
  if (el.type === 'table') return el.tableVariableName ? `Table: {{${el.tableVariableName}}}` : 'Table';
  if (el.type === 'pageNumber') return 'Page 1 of 1';
  if (el.dynamic && el.variableName) {
    const v = globalVariables[el.variableName];
    if (typeof v === 'string' && v) return v.slice(0, 30);
    return `{{${el.variableName}}}`;
  }
  return (el.content ?? '').slice(0, 20) || el.type;
}

export function ElementCard({
  element,
  isSelected,
  onSelect,
  pageIndex,
  scale,
  contentRef,
  onUpdateElement,
  contentVisible = true,
}: ElementCardProps) {
  const { position, size } = element;
  const globalVariables = useDesignerStore((s) => s.globalVariables);
  const [imageError, setImageError] = useState(false);
  const imageUrl = isContentElement(element) && element.type === 'image'
    ? (element.dynamic && element.variableName
        ? (typeof globalVariables[element.variableName] === 'string'
            ? globalVariables[element.variableName] as string
            : element.imageUrl)
        : element.imageUrl)
    : '';
  useEffect(() => {
    setImageError(false);
  }, [imageUrl]);
  const resizeStart = useRef<{
    corner: ResizeCorner;
    startX: number;
    startY: number;
    startW: number;
    startH: number;
    startLeft: number;
    startTop: number;
  } | null>(null);

  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: element.id,
    data: { type: CANVAS_ELEMENT_TYPE, elementId: element.id },
  });

  const toLogical = useCallback(
    (clientX: number, clientY: number) => {
      const el = contentRef.current;
      if (!el) return { x: 0, y: 0 };
      const r = el.getBoundingClientRect();
      return {
        x: (clientX - r.left) / scale,
        y: (clientY - r.top) / scale,
      };
    },
    [contentRef, scale]
  );

  const pages = useDesignerStore((s) => s.pages);
  const page = pages[pageIndex];
  const pageW = page?.canvas.width ?? 595;
  const pageH = page?.canvas.height ?? 842;

  const handleResizePointerMove = useCallback(
    (e: PointerEvent) => {
      const start = resizeStart.current;
      if (!start) return;
      const { x, y } = toLogical(e.clientX, e.clientY);
      const minW = 20;
      const minH = 8;
      let newLeft = start.startLeft;
      let newTop = start.startTop;
      let newW = start.startW;
      let newH = start.startH;
      if (start.corner === 'se') {
        newW = Math.max(minW, x - start.startLeft);
        newH = Math.max(minH, y - start.startTop);
      } else if (start.corner === 'sw') {
        const right = start.startLeft + start.startW;
        newLeft = Math.min(x, right - minW);
        newW = right - newLeft;
        newH = Math.max(minH, y - start.startTop);
      } else if (start.corner === 'ne') {
        const bottom = start.startTop + start.startH;
        newTop = Math.min(y, bottom - minH);
        newH = bottom - newTop;
        newW = Math.max(minW, x - start.startLeft);
      } else if (start.corner === 'nw') {
        const right = start.startLeft + start.startW;
        const bottom = start.startTop + start.startH;
        newLeft = Math.min(x, right - minW);
        newTop = Math.min(y, bottom - minH);
        newW = right - newLeft;
        newH = bottom - newTop;
      }
      newLeft = Math.max(0, Math.min(pageW - newW, newLeft));
      newTop = Math.max(0, Math.min(pageH - newH, newTop));
      newW = Math.min(newW, pageW - newLeft);
      newH = Math.min(newH, pageH - newTop);
      onUpdateElement(pageIndex, element.id, {
        position: { x: newLeft, y: newTop },
        size: { width: newW, height: newH },
      });
    },
    [toLogical, element.id, pageIndex, onUpdateElement, pageW, pageH]
  );

  const handleResizePointerDown = useCallback(
    (e: React.PointerEvent, corner: ResizeCorner) => {
      e.stopPropagation();
      e.preventDefault();
      const { x, y } = toLogical(e.clientX, e.clientY);
      resizeStart.current = {
        corner,
        startX: x,
        startY: y,
        startW: size.width,
        startH: size.height,
        startLeft: position.x,
        startTop: position.y,
      };
      const move = (ev: PointerEvent) => handleResizePointerMove(ev);
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        resizeStart.current = null;
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    },
    [toLogical, size.width, size.height, position.x, position.y, handleResizePointerMove]
  );

  const label = isContentElement(element)
    ? contentPreview(element, globalVariables)
    : isRepeater(element)
      ? `{{#each ${element.listVariableName}}}`
      : isConditional(element)
        ? `{{#if ${element.conditionVariableName}}}`
        : (element as Element).type;

  const isHeading = isContentElement(element) && element.type === 'heading';
  const contentStyle: React.CSSProperties = isContentElement(element)
    ? {
        fontSize: element.style?.fontSize ? `${element.style.fontSize}px` : isHeading ? '22px' : '14px',
        fontFamily: element.style?.fontFamily || undefined,
        color: element.style?.color || undefined,
        backgroundColor: element.style?.backgroundColor || undefined,
        textAlign: element.style?.textAlign || undefined,
        fontWeight: (element.style?.fontWeight as React.CSSProperties['fontWeight']) ?? (isHeading ? '700' : '400'),
      }
    : {};

  const handleStyle: React.CSSProperties = {
    position: 'absolute',
    width: 8,
    height: 8,
    backgroundColor: 'rgb(59 130 246)',
    border: '1px solid white',
    borderRadius: 2,
    cursor: 'nwse-resize',
  };

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      role="button"
      tabIndex={0}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`absolute rounded border-2 ${
        contentVisible ? 'bg-white' : 'bg-transparent'
      } ${
        isSelected ? 'border-blue-500 z-10 overflow-visible' : 'overflow-hidden border-transparent hover:border-neutral-300'
      } ${isDragging ? 'opacity-0 pointer-events-none' : ''}`}
      style={{
        left: position.x,
        top: position.y,
        width: size.width,
        height: size.height,
        minHeight: 8,
        border: contentVisible && element.style?.border
          ? `${element.style.border.width}px solid ${element.style.border.color}`
          : undefined,
        borderRadius: contentVisible && element.style?.border?.radius ? `${element.style.border.radius}px` : undefined,
        opacity: element.style?.opacity ?? 1,
        boxShadow: contentVisible ? element.style?.boxShadow : undefined,
        padding: contentVisible && element.style?.padding != null ? element.style.padding : undefined,
      }}
    >
      {!contentVisible ? null : isContentElement(element) && element.type === 'image' ? (
        imageUrl ? (
          <div className="w-full h-full flex items-center justify-center bg-slate-50 overflow-hidden pointer-events-none">
            {!imageError ? (
              <img
                src={imageUrl}
                alt=""
                className="max-w-full max-h-full object-contain"
                onError={() => setImageError(true)}
              />
            ) : (
              <span className="text-xs text-slate-400">Invalid image URL</span>
            )}
          </div>
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-slate-50 overflow-hidden pointer-events-none text-xs text-slate-500 p-1 text-center">
            {element.dynamic && element.variableName
              ? `{{${element.variableName}}}`
              : 'Add image URL in properties'}
          </div>
        )
      ) : isContentElement(element) && element.type === 'spacer' ? (
        <div className="w-full h-full border border-dashed border-slate-300 rounded pointer-events-none" title="Spacer" />
      ) : isContentElement(element) && element.type === 'shape' ? (
        <ShapePreview kind={element.shapeKind ?? 'rectangle'} style={element.style} />
      ) : isContentElement(element) && element.type === 'table' ? (
        <TablePreview element={element} />
      ) : isContentElement(element) && element.type === 'pageNumber' ? (
        <div className="w-full h-full flex items-center justify-center p-1 text-xs text-slate-600 pointer-events-none">
          Page {String(globalVariables[element.pageNumberCurrentVar ?? 'page'] ?? 1)} of {String(globalVariables[element.pageNumberTotalVar ?? 'totalPages'] ?? 1)}
        </div>
      ) : (
        <div
          className="w-full h-full flex items-center justify-center p-1 text-xs text-slate-600 truncate pointer-events-none"
          style={contentStyle}
        >
          {label}
        </div>
      )}
      {isSelected && (
        <>
          <div
            style={{ ...handleStyle, left: -4, top: -4, cursor: 'nwse-resize' }}
            onPointerDown={(e) => handleResizePointerDown(e, 'nw')}
          />
          <div
            style={{ ...handleStyle, right: -4, top: -4, left: 'auto', cursor: 'nesw-resize' }}
            onPointerDown={(e) => handleResizePointerDown(e, 'ne')}
          />
          <div
            style={{ ...handleStyle, left: -4, bottom: -4, top: 'auto', cursor: 'nesw-resize' }}
            onPointerDown={(e) => handleResizePointerDown(e, 'sw')}
          />
          <div
            style={{
              ...handleStyle,
              right: -4,
              bottom: -4,
              top: 'auto',
              left: 'auto',
              cursor: 'nwse-resize',
            }}
            onPointerDown={(e) => handleResizePointerDown(e, 'se')}
          />
        </>
      )}
    </div>
  );
}
