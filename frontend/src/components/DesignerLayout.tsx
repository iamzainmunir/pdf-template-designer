import { useEffect, useRef, useState } from 'react';
import { DndContext, DragOverlay, PointerSensor, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from '@dnd-kit/core';
import { TopBar } from '@/components/TopBar';
import { SidebarElements } from '@/components/SidebarElements';
import { Canvas } from '@/components/Canvas';
import { SidebarProperties } from '@/components/SidebarProperties';
import { PageTabs } from '@/components/PageTabs';
import { CanvasToolbar } from '@/components/CanvasToolbar';
import { VariablesPanel } from '@/components/VariablesPanel';
import { useDesignerStore } from '@/store/designerStore';
import { createDefaultElement } from '@/lib/defaultElements';
import { SIDEBAR_ELEMENT_TYPE, CANVAS_ELEMENT_TYPE, CANVAS_DROP_ZONE_ID } from '@/constants/dnd';
import { ZOOM_MIN, ZOOM_MAX } from '@/constants';
import type { ElementType } from '@/types/elements';
import { DragOverlayContent } from '@/components/DragOverlayContent';

export function DesignerLayout() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [canvasAreaSize, setCanvasAreaSize] = useState<{ width: number; height: number } | null>(null);
  const canvasContentRef = useRef<HTMLDivElement | null>(null);
  const canvasAreaRef = useRef<HTMLDivElement | null>(null);
  const lastPointerRef = useRef({ clientX: 0, clientY: 0 });
  const {
    pages,
    currentPageIndex,
    addElement,
    updateElement,
    removeElement,
    pushHistory,
    undo,
    redo,
    duplicateElement,
    zoom,
    selectedElementId,
    setSelectedElementId,
    canUndo,
    canRedo,
  } = useDesignerStore();
  const page = pages[currentPageIndex];
  const scale = zoom / 100;

  // Click (no move) = select; move pointer a few px = drag. Same for sidebar and canvas.
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    })
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const inInput =
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA';
      if (!inInput && e.ctrlKey) {
        if (e.key === 'z') {
          e.preventDefault();
          if (e.shiftKey) redo();
          else undo();
        }
        if (e.key === 'y') {
          e.preventDefault();
          redo();
        }
      }
      if (e.key === 'Escape') {
        setSelectedElementId(null);
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedElementId && page) {
        if (!inInput) {
          e.preventDefault();
          pushHistory();
          removeElement(currentPageIndex, selectedElementId);
          setSelectedElementId(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    selectedElementId,
    currentPageIndex,
    removeElement,
    setSelectedElementId,
    pushHistory,
    undo,
    redo,
    page,
  ]);

  useEffect(() => {
    if (!activeId) return;
    const onMove = (e: PointerEvent) => {
      lastPointerRef.current = { clientX: e.clientX, clientY: e.clientY };
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, [activeId]);

  const hasAutoFitted = useRef(false);

  useEffect(() => {
    const el = canvasAreaRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setCanvasAreaSize({ width: el.clientWidth, height: el.clientHeight });
    });
    ro.observe(el);
    setCanvasAreaSize({ width: el.clientWidth, height: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  // Auto fit-to-view once on load so the full page is visible and nothing is cropped
  const setZoom = useDesignerStore((s) => s.setZoom);
  useEffect(() => {
    if (hasAutoFitted.current || !canvasAreaSize || !page) return;
    const w = canvasAreaSize.width;
    const h = canvasAreaSize.height;
    if (w < 100 || h < 100) return;
    const pageW = page.canvas.width;
    const pageH = page.canvas.height;
    const scaleByWidth = (w / pageW) * 100;
    const scaleByHeight = (h / pageH) * 100;
    const fitZoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.floor(Math.min(scaleByWidth, scaleByHeight))));
    setZoom(fitZoom);
    hasAutoFitted.current = true;
  }, [canvasAreaSize, page, setZoom]);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over, delta } = event;
    const data = active.data.current as
      | { type?: string; elementType?: ElementType; elementId?: string }
      | null;

    if (data?.type === CANVAS_ELEMENT_TYPE && data.elementId && over?.id === CANVAS_DROP_ZONE_ID) {
      const el = page?.elements.find((e) => e.id === data.elementId);
      if (el && page) {
        pushHistory();
        const logicalDx = delta.x / scale;
        const logicalDy = delta.y / scale;
        const pageW = page.canvas.width;
        const pageH = page.canvas.height;
        updateElement(currentPageIndex, el.id, {
          position: {
            x: Math.max(0, Math.min(pageW - el.size.width, el.position.x + logicalDx)),
            y: Math.max(0, Math.min(pageH - el.size.height, el.position.y + logicalDy)),
          },
        });
      }
      setActiveId(null);
      return;
    }

    if (!over || over.id !== CANVAS_DROP_ZONE_ID) {
      setActiveId(null);
      return;
    }
    if (!data || data.type !== SIDEBAR_ELEMENT_TYPE || !data.elementType) {
      setActiveId(null);
      return;
    }

    pushHistory();
    const element = createDefaultElement(data.elementType as ElementType);
    const pageEl = canvasContentRef.current;
    const pageWidth = page ? page.canvas.width : 595;
    const pageHeight = page ? page.canvas.height : 842;
    // Store page-relative coordinates so canvas and PDF match 1:1
    let x = 20;
    let y = 20;
    if (pageEl) {
      const rect = pageEl.getBoundingClientRect();
      const { clientX, clientY } = lastPointerRef.current;
      const logicalX = (clientX - rect.left) / scale;
      const logicalY = (clientY - rect.top) / scale;
      x = Math.max(0, Math.min(pageWidth - element.size.width, logicalX - element.size.width / 2));
      y = Math.max(0, Math.min(pageHeight - element.size.height, logicalY - element.size.height / 2));
    }
    addElement(currentPageIndex, element, { x, y });
    setActiveId(null);
  };

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="flex h-screen flex-col bg-slate-100/80">
        <DragOverlay dropAnimation={null}>
          {activeId ? (
            <DragOverlayContent
              activeId={activeId}
              page={page}
              scale={scale}
            />
          ) : null}
        </DragOverlay>
        <TopBar />
        <div className="flex flex-1 min-h-0">
          <aside className="w-64 shrink-0 border-r border-slate-200 bg-white overflow-y-auto shadow-panel">
            <SidebarElements />
          </aside>
          <main className="flex-1 min-w-0 flex flex-col p-6 overflow-auto bg-slate-100/60">
            <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
              <PageTabs />
              <CanvasToolbar canvasAreaSize={canvasAreaSize} />
            </div>
            <div
              ref={canvasAreaRef}
              className="flex-1 min-h-0 min-w-0 flex items-center justify-center overflow-auto"
              aria-label="Canvas area – full page is visible when zoomed to fit; use Fit to view to see entire page"
            >
              <Canvas canvasContentRef={canvasContentRef} />
            </div>
          </main>
          <aside className="w-80 shrink-0 border-l border-slate-200 bg-white overflow-y-auto flex flex-col shadow-panel">
            <SidebarProperties />
            <VariablesPanel />
          </aside>
        </div>
      </div>
    </DndContext>
  );
}
