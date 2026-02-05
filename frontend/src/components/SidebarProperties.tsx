import { useEffect, useRef, useCallback } from 'react';
import { useDesignerStore } from '@/store/designerStore';
import type { PageSizeKey, Orientation } from '@/types';
import { PAGE_DIMENSIONS } from '@/types';
import type { Element, ContentElement, ShapeKind } from '@/types/elements';
import { isContentElement, isRepeater, isConditional } from '@/types/elements';

const SHAPE_KINDS: { value: ShapeKind; label: string }[] = [
  { value: 'rectangle', label: 'Rectangle' },
  { value: 'square', label: 'Square' },
  { value: 'circle', label: 'Circle' },
  { value: 'triangle', label: 'Triangle' },
  { value: 'star', label: 'Star' },
  { value: 'hexagon', label: 'Hexagon' },
  { value: 'diamond', label: 'Diamond' },
  { value: 'arrow', label: 'Arrow' },
];
import { validateVariableName } from '@/lib/variableValidation';

const PAGE_SIZES: PageSizeKey[] = ['A4', 'Letter', 'Legal'];
const inputClassBase = 'w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm focus:ring-2 focus:ring-accent-200 focus:border-accent-400 outline-none';

function toHexColor(s: string): string {
  if (!s || s.startsWith('#')) return s || '#000000';
  const m = s.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
  if (m) return '#' + [m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, '0')).join('');
  return s;
}

function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (hex: string) => void;
}) {
  const hex = toHexColor(value || '#000000');
  return (
    <div className="flex items-center gap-2">
      <input
        type="color"
        value={hex}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-12 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
      />
      <input
        type="text"
        value={hex}
        onChange={(e) => onChange(e.target.value)}
        placeholder="#000000"
        className={inputClassBase}
      />
    </div>
  );
}

function ImageBrowseButton({ onSelect }: { onSelect: (dataUrl: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || !file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result;
        if (typeof dataUrl === 'string') onSelect(dataUrl);
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    },
    [onSelect]
  );
  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleChange}
        className="hidden"
        aria-hidden
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
      >
        Browse from computer
      </button>
    </>
  );
}

function ElementProperties({
  element,
  pageIndex: _pageIndex,
  allElements,
  onUpdate,
}: {
  element: Element;
  pageIndex: number;
  allElements: Element[];
  onUpdate: (patch: Partial<Element>) => void;
}) {
  const num = (v: number) => (Number.isNaN(v) ? 0 : v);
  const dynamicVarError =
    isContentElement(element) && element.dynamic
      ? validateVariableName(
          allElements,
          element.variableName ?? '',
          element.id
        )
      : null;
  const repeaterVarError = isRepeater(element)
    ? validateVariableName(allElements, element.listVariableName ?? '', element.id)
    : null;
  const conditionVarError = isConditional(element)
    ? validateVariableName(
        allElements,
        element.conditionVariableName ?? '',
        element.id
      )
    : null;

  const style = (element as ContentElement).style ?? {};
  const setStyle = (patch: Partial<ContentElement['style']>) =>
    onUpdate({ style: { ...style, ...patch } });
  const inputClass = inputClassBase;
  const inputErrorClass = inputClass + ' border-red-400';

  return (
    <section className="mb-6">
      <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
        Element
      </h3>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">X</label>
            <input
              type="number"
              value={element.position.x}
              onChange={(e) =>
                onUpdate({ position: { ...element.position, x: num(Number(e.target.value)) } })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Y</label>
            <input
              type="number"
              value={element.position.y}
              onChange={(e) =>
                onUpdate({ position: { ...element.position, y: num(Number(e.target.value)) } })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Width</label>
            <input
              type="number"
              min={1}
              value={element.size.width}
              onChange={(e) =>
                onUpdate({ size: { ...element.size, width: Math.max(1, num(Number(e.target.value))) } })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Height</label>
            <input
              type="number"
              min={1}
              value={element.size.height}
              onChange={(e) =>
                onUpdate({ size: { ...element.size, height: Math.max(1, num(Number(e.target.value))) } })
              }
              className={inputClass}
            />
          </div>
        </div>

        {/* Style: font, colors, border — show first so it's visible */}
        {isContentElement(element) && (
          <div className="pt-3 border-t border-slate-200">
            <h4 className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">Typography & colors</h4>
            <div className="space-y-2">
              {(element.type === 'heading' || element.type === 'text' || element.type === 'button') && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Font size</label>
                    <input
                      type="number"
                      min={8}
                      max={72}
                      value={style.fontSize ?? 14}
                      onChange={(e) => setStyle({ fontSize: num(Number(e.target.value)) || 14 })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Font family</label>
                    <select
                      value={style.fontFamily ?? ''}
                      onChange={(e) => setStyle({ fontFamily: e.target.value || undefined })}
                      className={inputClass}
                    >
                      <option value="">Default</option>
                      <option value="serif">Serif</option>
                      <option value="sans-serif">Sans-serif</option>
                      <option value="monospace">Monospace</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Text color</label>
                    <ColorPicker
                      value={style.color ?? '#000000'}
                      onChange={(v) => setStyle({ color: v })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Background color</label>
                    <ColorPicker
                      value={style.backgroundColor ?? ''}
                      onChange={(v) => setStyle({ backgroundColor: v || undefined })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Text align</label>
                    <select
                      value={style.textAlign ?? 'left'}
                      onChange={(e) => setStyle({ textAlign: e.target.value as 'left' | 'center' | 'right' })}
                      className={inputClass}
                    >
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                    </select>
                  </div>
                </>
              )}
              {(element.type === 'image' || element.type === 'spacer') && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Background color</label>
                  <ColorPicker
                    value={style.backgroundColor ?? ''}
                    onChange={(v) => setStyle({ backgroundColor: v || undefined })}
                  />
                </div>
              )}
              {element.type === 'shape' && (
                <>
                  <p className="text-xs text-slate-500 mb-1">Decorative shape (no text). Choose form and background color.</p>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Shape</label>
                    <select
                      value={element.shapeKind ?? 'rectangle'}
                      onChange={(e) => onUpdate({ shapeKind: e.target.value as ShapeKind })}
                      className={inputClass}
                    >
                      {SHAPE_KINDS.map(({ value, label }) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Background color</label>
                    <ColorPicker
                      value={style.backgroundColor ?? '#e2e8f0'}
                      onChange={(v) => setStyle({ backgroundColor: v || undefined })}
                    />
                  </div>
                </>
              )}
              {element.type === 'table' && (
                <>
                  <p className="text-xs text-slate-500 mb-1">Static table or bind rows to a variable (e.g. line items, contacts).</p>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Data variable (optional)</label>
                    <input
                      type="text"
                      value={element.tableVariableName ?? ''}
                      onChange={(e) => onUpdate({ tableVariableName: e.target.value.trim() || undefined })}
                      className={inputClass}
                      placeholder="e.g. items — leave empty for static table"
                    />
                    <p className="text-xs text-slate-500 mt-0.5">When set, each row = one item from this array. Set the variable in Preview variables as JSON array of objects.</p>
                  </div>
                  {element.tableVariableName && (
                    <div className="mt-2">
                      <label className="block text-xs font-medium text-slate-600 mb-1">Column keys (object properties)</label>
                      <input
                        type="text"
                        value={(element.tableColumnKeys ?? []).join(', ')}
                        onChange={(e) => onUpdate({ tableColumnKeys: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
                        className={inputClass}
                        placeholder="name, email, amount"
                      />
                    </div>
                  )}
                  {!element.tableVariableName && (
                    <>
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Rows</label>
                          <input
                            type="number"
                            min={1}
                            max={20}
                            value={element.tableRows ?? 2}
                            onChange={(e) => {
                              const rows = num(Number(e.target.value));
                              const cols = element.tableColumns ?? 2;
                              const prev = element.cellContents ?? [];
                              const next: string[][] = [];
                              for (let r = 0; r < rows; r++) {
                                next[r] = (prev[r] ?? []).slice(0, cols);
                                while (next[r].length < cols) next[r].push('');
                              }
                              onUpdate({ tableRows: rows, cellContents: next });
                            }}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Columns</label>
                          <input
                            type="number"
                            min={1}
                            max={10}
                            value={element.tableColumns ?? 2}
                            onChange={(e) => {
                              const cols = num(Number(e.target.value));
                              const rows = element.tableRows ?? 2;
                              const prev = element.cellContents ?? [];
                              const next: string[][] = [];
                              for (let r = 0; r < rows; r++) {
                                next[r] = (prev[r] ?? []).slice(0, cols);
                                while (next[r].length < cols) next[r].push('');
                              }
                              onUpdate({ tableColumns: cols, cellContents: next });
                            }}
                            className={inputClass}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="flex items-center gap-2 text-xs font-medium text-slate-600 mt-2">
                          <input
                            type="checkbox"
                            checked={element.tableHeaderRow ?? false}
                            onChange={(e) => onUpdate({ tableHeaderRow: e.target.checked })}
                            className="rounded border-slate-300"
                          />
                          Header row
                        </label>
                      </div>
                      <div className="mt-2">
                        <label className="block text-xs font-medium text-slate-600 mb-1">Cell contents (one line per row, comma-separated)</label>
                        <textarea
                          rows={4}
                          value={(element.cellContents ?? []).map((row) => row.join(', ')).join('\n')}
                          onChange={(e) => {
                            const lines = e.target.value.split('\n').map((s) => s.split(',').map((c) => c.trim()));
                            onUpdate({ cellContents: lines });
                          }}
                          className={inputClass}
                          placeholder="Header 1, Header 2&#10;Row2 A, Row2 B"
                        />
                      </div>
                    </>
                  )}
                </>
              )}
              {element.type === 'pageNumber' && (
                <>
                  <p className="text-xs text-slate-500 mb-1">Shows "Page X of Y". Pass <code className="text-xs bg-slate-100 px-1 rounded">page</code> and <code className="text-xs bg-slate-100 px-1 rounded">totalPages</code> when generating PDF.</p>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Current page variable</label>
                    <input
                      type="text"
                      value={element.pageNumberCurrentVar ?? 'page'}
                      onChange={(e) => onUpdate({ pageNumberCurrentVar: e.target.value.trim() || 'page' })}
                      className={inputClass}
                    />
                  </div>
                  <div className="mt-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">Total pages variable</label>
                    <input
                      type="text"
                      value={element.pageNumberTotalVar ?? 'totalPages'}
                      onChange={(e) => onUpdate({ pageNumberTotalVar: e.target.value.trim() || 'totalPages' })}
                      className={inputClass}
                    />
                  </div>
                </>
              )}
              {(element.type === 'divider' || element.type === 'image' || element.type === 'button' || element.type === 'heading' || element.type === 'shape' || element.type === 'table' || element.type === 'pageNumber') && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Border width</label>
                    <input
                      type="number"
                      min={0}
                      value={style.border?.width ?? 0}
                      onChange={(e) =>
                        setStyle({
                          border: {
                            width: num(Number(e.target.value)),
                            color: style.border?.color ?? '#e5e7eb',
                            radius: style.border?.radius ?? 0,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Border color</label>
                    <ColorPicker
                      value={style.border?.color ?? '#e5e7eb'}
                      onChange={(v) =>
                        setStyle({
                          border: {
                            width: style.border?.width ?? 0,
                            color: v,
                            radius: style.border?.radius ?? 0,
                          },
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Border radius</label>
                    <input
                      type="number"
                      min={0}
                      value={style.border?.radius ?? 0}
                      onChange={(e) =>
                        setStyle({
                          border: {
                            width: style.border?.width ?? 0,
                            color: style.border?.color ?? '#e5e7eb',
                            radius: num(Number(e.target.value)),
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                </>
              )}
              {element.type === 'divider' && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Line color</label>
                  <ColorPicker
                    value={style.color ?? '#e5e7eb'}
                    onChange={(v) => setStyle({ color: v })}
                  />
                </div>
              )}
              <div className="pt-2 border-t border-slate-100 mt-2">
                <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Modern CSS</span>
                <div className="space-y-2 mt-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Opacity (0–1)</label>
                    <input
                      type="number"
                      min={0}
                      max={1}
                      step={0.1}
                      value={style.opacity ?? 1}
                      onChange={(e) => setStyle({ opacity: num(Number(e.target.value)) })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Box shadow</label>
                    <input
                      type="text"
                      value={style.boxShadow ?? ''}
                      onChange={(e) => setStyle({ boxShadow: e.target.value || undefined })}
                      placeholder="e.g. 0 2px 8px rgba(0,0,0,0.15)"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Padding (px)</label>
                    <input
                      type="number"
                      min={0}
                      value={style.padding ?? 0}
                      onChange={(e) => setStyle({ padding: num(Number(e.target.value)) })}
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Content & variables: heading, text, button, image */}
        {isContentElement(element) && !['divider', 'spacer', 'shape'].includes(element.type) && (
          <div className="pt-3 border-t border-slate-200">
            <h4 className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">Content & variables</h4>
            <div className="space-y-2">
              {(element.type === 'heading' || element.type === 'text' || element.type === 'button') && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Text (static)</label>
                    <input
                      type="text"
                      value={element.content ?? ''}
                      onChange={(e) => onUpdate({ content: e.target.value })}
                      className={inputClass}
                      placeholder="e.g. Hello World"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="dynamic"
                      checked={element.dynamic ?? false}
                      onChange={(e) => onUpdate({ dynamic: e.target.checked })}
                      className="rounded border-slate-300 text-accent-500 focus:ring-accent-500"
                    />
                    <label htmlFor="dynamic" className="text-sm text-slate-600">
                      Use dynamic variable (from data)
                    </label>
                  </div>
                  {(element.dynamic ?? false) && (
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Variable name</label>
                      <input
                        type="text"
                        value={element.variableName ?? ''}
                        onChange={(e) => onUpdate({ variableName: e.target.value })}
                        placeholder="e.g. customer_name"
                        className={dynamicVarError ? inputErrorClass : inputClass}
                      />
                      {dynamicVarError && <p className="mt-1 text-xs text-red-600">{dynamicVarError}</p>}
                      <p className="mt-1 text-xs text-slate-500">Set preview value in the &quot;Preview variables&quot; panel on the right.</p>
                    </div>
                  )}
                </>
              )}
              {element.type === 'image' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Image (static)</label>
                    <input
                      type="text"
                      value={element.imageUrl ?? ''}
                      onChange={(e) => onUpdate({ imageUrl: e.target.value })}
                      placeholder="URL or upload below"
                      className={inputClass}
                    />
                    <div className="mt-2">
                      <ImageBrowseButton onSelect={(dataUrl) => onUpdate({ imageUrl: dataUrl })} />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="dynamic-img"
                      checked={element.dynamic ?? false}
                      onChange={(e) => onUpdate({ dynamic: e.target.checked })}
                      className="rounded border-slate-300 text-accent-500 focus:ring-accent-500"
                    />
                    <label htmlFor="dynamic-img" className="text-sm text-slate-600">
                      Use dynamic variable (URL from data)
                    </label>
                  </div>
                  {(element.dynamic ?? false) && (
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Variable name</label>
                      <input
                        type="text"
                        value={element.variableName ?? ''}
                        onChange={(e) => onUpdate({ variableName: e.target.value })}
                        placeholder="e.g. logo_url"
                        className={dynamicVarError ? inputErrorClass : inputClass}
                      />
                      {dynamicVarError && <p className="mt-1 text-xs text-red-600">{dynamicVarError}</p>}
                      <p className="mt-1 text-xs text-slate-500">Set the URL in &quot;Preview variables&quot; panel.</p>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {isRepeater(element) && (
          <>
            <p className="text-xs text-slate-500 mb-2">Repeats its contents for each item in an array. Set the array name below, then add elements inside. Tip: open &quot;How do loops & conditions work?&quot; in the left sidebar.</p>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">List variable</label>
              <input
                type="text"
                value={element.listVariableName}
                onChange={(e) => onUpdate({ listVariableName: e.target.value })}
                placeholder="items"
                className={repeaterVarError ? inputErrorClass : inputClass}
              />
              {repeaterVarError && (
                <p className="mt-1 text-xs text-red-600">{repeaterVarError}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Item variable</label>
              <input
                type="text"
                value={element.itemVariableName ?? 'item'}
                onChange={(e) => onUpdate({ itemVariableName: e.target.value })}
                placeholder="item"
                className={inputClass}
              />
            </div>
          </>
        )}

        {isConditional(element) && (
          <>
            <p className="text-xs text-slate-500 mb-2">Shows its contents only when the variable is truthy (e.g. true or non-empty). Set the variable name below. Tip: see &quot;How do loops & conditions work?&quot; in the left sidebar.</p>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Condition variable</label>
              <input
                type="text"
                value={element.conditionVariableName}
                onChange={(e) => onUpdate({ conditionVariableName: e.target.value })}
                placeholder="showSection"
                className={conditionVarError ? inputErrorClass : inputClass}
              />
              {conditionVarError && (
                <p className="mt-1 text-xs text-red-600">{conditionVarError}</p>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export function SidebarProperties() {
  const {
    pages,
    currentPageIndex,
    updatePageCanvas,
    setPageSizeAndOrientation,
    selectedElementId,
    updateElement,
  } = useDesignerStore();
  const page = pages[currentPageIndex];
  const allElements = pages.flatMap((p) => p.elements);
  const propertiesContentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (selectedElementId && propertiesContentRef.current) {
      propertiesContentRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedElementId]);

  if (!page) return null;

  const { canvas } = page;
  const { padding, pageSize, orientation } = canvas;
  const selectedElement = selectedElementId
    ? page.elements.find((el) => el.id === selectedElementId)
    : null;

  return (
    <div className="p-4" ref={propertiesContentRef}>
      <h2 className="text-sm font-semibold text-slate-800 mb-3 sticky top-0 bg-white py-1 z-10">Properties</h2>

      {selectedElement ? (
        <ElementProperties
          element={selectedElement}
          pageIndex={currentPageIndex}
          allElements={allElements}
          onUpdate={(patch) => updateElement(currentPageIndex, selectedElement.id, patch)}
        />
      ) : (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 mb-4 text-sm text-slate-600 space-y-2">
          <p className="font-medium text-slate-700">No element selected</p>
          <p>Click any element on the canvas to edit it here.</p>
          <p className="text-xs pt-2 border-t border-slate-200 mt-2">
            <strong>Dynamic data:</strong> Select a Heading or Text → turn on &quot;Use dynamic variable&quot; → enter a variable name → set the value in <strong>Preview variables</strong> (panel below).
          </p>
        </div>
      )}

      <section className="mb-6">
        <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
          Page
        </h3>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Size</label>
            <select
              value={pageSize}
              onChange={(e) =>
                setPageSizeAndOrientation(
                  currentPageIndex,
                  e.target.value as PageSizeKey,
                  orientation
                )
              }
              className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm focus:ring-2 focus:ring-accent-200 focus:border-accent-400 outline-none"
            >
              {PAGE_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s} ({PAGE_DIMENSIONS[s].width}×{PAGE_DIMENSIONS[s].height})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Orientation</label>
            <select
              value={orientation}
              onChange={(e) =>
                setPageSizeAndOrientation(
                  currentPageIndex,
                  pageSize,
                  e.target.value as Orientation
                )
              }
              className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm focus:ring-2 focus:ring-accent-200 focus:border-accent-400 outline-none"
            >
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(['top', 'right', 'bottom', 'left'] as const).map((side) => (
              <div key={side}>
                <label className="block text-xs font-medium text-slate-600 mb-1 capitalize">{side}</label>
                <input
                  type="number"
                  min={0}
                  value={padding[side]}
                  onChange={(e) =>
                    updatePageCanvas(currentPageIndex, {
                      padding: { ...padding, [side]: Number(e.target.value) || 0 },
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm focus:ring-2 focus:ring-accent-200 focus:border-accent-400 outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      </div>
  );
}
