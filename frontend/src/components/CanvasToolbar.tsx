import { useDesignerStore } from '@/store/designerStore';
import { ZOOM_OPTIONS, PAGE_WIDTH, PAGE_HEIGHT, ZOOM_MIN, ZOOM_MAX } from '@/constants';

interface CanvasToolbarProps {
  /** Size of the canvas area (for Fit to view); measured by parent via ResizeObserver */
  canvasAreaSize?: { width: number; height: number } | null;
}

export function CanvasToolbar({ canvasAreaSize }: CanvasToolbarProps) {
  const {
    zoom,
    setZoom,
    undo,
    redo,
    canUndo,
    canRedo,
    selectedElementId,
    currentPageIndex,
    duplicateElement,
    pushHistory,
  } = useDesignerStore();

  const zoomOptions = [...ZOOM_OPTIONS];
  if (zoom !== undefined && !zoomOptions.includes(zoom as 50 | 75 | 100)) {
    zoomOptions.push(zoom as number);
    zoomOptions.sort((a, b) => a - b);
  }

  const handleFitToView = () => {
    if (!canvasAreaSize || canvasAreaSize.width <= 0 || canvasAreaSize.height <= 0) return;
    const scaleByWidth = (canvasAreaSize.width / PAGE_WIDTH) * 100;
    const scaleByHeight = (canvasAreaSize.height / PAGE_HEIGHT) * 100;
    const fitZoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.floor(Math.min(scaleByWidth, scaleByHeight))));
    setZoom(fitZoom);
  };

  const canFitToView =
    canvasAreaSize &&
    canvasAreaSize.width > 0 &&
    canvasAreaSize.height > 0;

  return (
    <div className="flex items-center gap-3">
      <div className="flex gap-1 rounded-lg border border-slate-200 p-0.5 bg-white">
        <button
          type="button"
          onClick={undo}
          disabled={!canUndo}
          className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50 transition-colors"
          title="Undo (Ctrl+Z)"
        >
          Undo
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={!canRedo}
          className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50 transition-colors"
          title="Redo (Ctrl+Shift+Z)"
        >
          Redo
        </button>
      </div>
      {selectedElementId && (
        <button
          type="button"
          onClick={() => {
            pushHistory();
            duplicateElement(currentPageIndex, selectedElementId);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
          title="Duplicate element"
        >
          Duplicate
        </button>
      )}
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-slate-600">Zoom</span>
        <select
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 transition-colors"
        >
          {zoomOptions.map((z) => (
            <option key={z} value={z}>
              {z}%
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handleFitToView}
          disabled={!canFitToView}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50 transition-colors"
          title="Fit entire page in view so nothing is cropped; bottom-right on canvas will match PDF"
        >
          Fit to view
        </button>
      </div>
    </div>
  );
}
