import { useRef } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { useDesignerStore } from '@/store/designerStore';
import { ElementCard } from '@/components/ElementCard';
import { CANVAS_DROP_ZONE_ID } from '@/constants/dnd';
import { getStyleBlockForCanvas } from '@/lib/generators/handlebars';
import { isContentElement } from '@/types/elements';

interface CanvasProps {
  /** Optional ref from parent so drop position can be computed where user releases */
  canvasContentRef?: React.RefObject<HTMLDivElement | null>;
}

/** Same structure and CSS as PDF output – canvas and PDF use identical layout. */
export function Canvas({ canvasContentRef }: CanvasProps) {
  const contentRef = useRef<HTMLDivElement | null>(null);
  const {
    pages,
    currentPageIndex,
    zoom,
    selectedElementId,
    setSelectedElementId,
    updateElement,
    globalVariables,
  } = useDesignerStore();
  const page = pages[currentPageIndex];
  if (!page) return null;

  const { width, height, padding } = page.canvas;
  const contentWidth = width - padding.left - padding.right;
  const contentHeight = height - padding.top - padding.bottom;
  const hasPadding = padding.left > 0 || padding.top > 0 || padding.right > 0 || padding.bottom > 0;
  const scale = zoom / 100;
  const elements = page.elements;

  const { setNodeRef, isOver } = useDroppable({ id: CANVAS_DROP_ZONE_ID });

  const setPageRef = (el: HTMLDivElement | null) => {
    contentRef.current = el;
    if (canvasContentRef) (canvasContentRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
    setNodeRef(el);
  };

  const scaledW = width * scale;
  const scaledH = height * scale;

  const styleBlock = getStyleBlockForCanvas(pages);

  return (
    <div
      className="flex flex-col items-center gap-4 flex-shrink-0"
      style={{ minWidth: scaledW, minHeight: scaledH }}
      aria-label="Page canvas – same layout as PDF; scroll if zoomed in"
    >
      <div
        className="relative bg-white rounded-xl shadow-panel-hover border border-slate-200 overflow-hidden flex-shrink-0"
        style={{ width: scaledW, height: scaledH }}
      >
        <div
          className="absolute left-0 top-0"
          style={{
            width,
            height,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            position: 'relative',
          }}
        >
          {/* Same CSS as PDF – identical layout and typography */}
          <style dangerouslySetInnerHTML={{ __html: styleBlock }} />
          {/* Preview layer: exact same DOM structure and classes as PDF output */}
          <div
            className={`page-${currentPageIndex}`}
            style={{ pointerEvents: 'none', position: 'absolute', left: 0, top: 0 }}
            aria-hidden
          >
            {elements.map((el, i) => (
              <div key={el.id} className={`el-p${currentPageIndex}-${i}`}>
                {isContentElement(el) && (el.type === 'heading' || el.type === 'text' || el.type === 'button')
                  ? (el.dynamic && el.variableName
                      ? (globalVariables[el.variableName] as string) ?? `{{${el.variableName}}}`
                      : (el.content ?? ''))
                  : null}
              </div>
            ))}
          </div>
          {/* Interaction overlay: drop zone + draggable elements */}
          <div
            ref={setPageRef}
            className="absolute left-0 top-0 bg-transparent"
            style={{ width, height }}
            onClick={() => setSelectedElementId(null)}
            onKeyDown={(e) => e.key === 'Escape' && setSelectedElementId(null)}
            role="presentation"
          >
            {hasPadding && (
              <div
                className="absolute border-2 border-dashed border-slate-300 pointer-events-none z-0"
                style={{
                  left: padding.left,
                  top: padding.top,
                  width: contentWidth,
                  height: contentHeight,
                }}
                aria-hidden
              />
            )}
            {isOver && (
              <div className="absolute inset-0 border-2 border-dashed border-accent-400 bg-accent-50/60 rounded-lg pointer-events-none z-0" />
            )}
            {elements.length === 0 && !isOver && (
              <div className="absolute inset-0 flex flex-col items-center justify-center min-h-[120px] pointer-events-none gap-1">
                <p className="text-slate-400 text-sm font-medium">Drop elements here</p>
                <p className="text-slate-400/80 text-xs">Click to select · Drag to move</p>
              </div>
            )}
            {elements.map((el) => (
              <ElementCard
                key={el.id}
                element={el}
                isSelected={selectedElementId === el.id}
                onSelect={() => setSelectedElementId(el.id)}
                pageIndex={currentPageIndex}
                scale={scale}
                contentRef={contentRef}
                onUpdateElement={updateElement}
                contentVisible={!isContentElement(el) || !['heading', 'text', 'button'].includes(el.type)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
