import { create } from 'zustand';
import type { Page, PageCanvas, PageSizeKey, Orientation } from '@/types';
import type { Element, Position } from '@/types/elements';
import { createPage } from '@/lib/pageUtils';
import { createDefaultCanvas } from '@/types';
import { ZOOM_MIN, ZOOM_MAX } from '@/constants';

/** Preview values for template variables (used in canvas/PDF preview) */
export type GlobalVariables = Record<string, string | unknown[]>;

interface DesignerState {
  pages: Page[];
  currentPageIndex: number;
  zoom: number;
  selectedElementId: string | null;
  globalVariables: GlobalVariables;
  setCurrentPageIndex: (index: number) => void;
  setZoom: (zoom: number) => void;
  setSelectedElementId: (id: string | null) => void;
  setPreviewValue: (variableName: string, value: string | unknown[]) => void;
  addPage: (afterIndex?: number) => void;
  removePage: (index: number) => void;
  updatePageCanvas: (pageIndex: number, canvas: Partial<PageCanvas>) => void;
  setPageSizeAndOrientation: (
    pageIndex: number,
    pageSize: PageSizeKey,
    orientation: Orientation
  ) => void;
  addElement: (pageIndex: number, element: Element, position?: Position) => void;
  updateElement: (pageIndex: number, elementId: string, patch: Partial<Element>) => void;
  removeElement: (pageIndex: number, elementId: string) => void;
  setPages: (pages: Page[]) => void;
  setGlobalVariables: (vars: GlobalVariables) => void;
  currentTemplateId: string | null;
  currentTemplateName: string | null;
  setCurrentTemplate: (id: string | null, name: string | null) => void;
  pushHistory: () => void;
  undo: () => void;
  redo: () => void;
  duplicateElement: (pageIndex: number, elementId: string) => void;
  canUndo: boolean;
  canRedo: boolean;
}

interface DesignerStateInternal extends DesignerState {
  _past: Page[][];
  _future: Page[][];
}

const MAX_HISTORY = 50;

function clonePages(pages: Page[]): Page[] {
  return JSON.parse(JSON.stringify(pages));
}

const initialPages: Page[] = [createPage()];

export const useDesignerStore = create<DesignerStateInternal>((set, get) => ({
  pages: initialPages,
  currentPageIndex: 0,
  zoom: 100,
  selectedElementId: null,
  globalVariables: {},
  _past: [],
  _future: [],
  canUndo: false,
  canRedo: false,

  setCurrentPageIndex: (index) =>
    set((s) => ({
      currentPageIndex: Math.max(0, Math.min(index, s.pages.length - 1)),
    })),

  setSelectedElementId: (id) => set({ selectedElementId: id }),

  setPreviewValue: (variableName, value) =>
    set((s) => ({
      globalVariables: { ...s.globalVariables, [variableName]: value },
    })),

  setZoom: (zoom) =>
    set(() => {
      const n = typeof zoom === 'number' ? zoom : 100;
      const clamped = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.round(n)));
      return { zoom: clamped };
    }),

  addPage: (afterIndex) => {
    const { pages } = get();
    const idx = afterIndex ?? pages.length - 1;
    const insertAt = idx + 1;
    const newPage = createPage();
    set({
      pages: [...pages.slice(0, insertAt), newPage, ...pages.slice(insertAt)],
      currentPageIndex: insertAt,
    });
  },

  removePage: (index) => {
    const { pages, currentPageIndex } = get();
    if (pages.length <= 1) return;
    const next = pages.filter((_, i) => i !== index);
    set({
      pages: next,
      currentPageIndex: Math.min(currentPageIndex, next.length - 1),
    });
  },

  updatePageCanvas: (pageIndex, canvasPartial) => {
    set((s) => {
      const pages = [...s.pages];
      const page = pages[pageIndex];
      if (!page) return s;
      pages[pageIndex] = {
        ...page,
        canvas: { ...page.canvas, ...canvasPartial },
      };
      return { pages };
    });
  },

  setPageSizeAndOrientation: (pageIndex, pageSize, orientation) => {
    const { pages } = get();
    const page = pages[pageIndex];
    const nextCanvas = createDefaultCanvas(pageSize, orientation);
    const canvas = page
      ? { ...nextCanvas, padding: { ...page.canvas.padding } }
      : nextCanvas;
    get().updatePageCanvas(pageIndex, canvas);
  },

  addElement: (pageIndex, element, position) => {
    const el = position
      ? { ...element, position: { ...element.position, ...position } }
      : element;
    set((s) => {
      const pages = [...s.pages];
      const page = pages[pageIndex];
      if (!page) return s;
      pages[pageIndex] = { ...page, elements: [...page.elements, el] };
      return { pages, selectedElementId: el.id };
    });
  },

  updateElement: (pageIndex, elementId, patch) => {
    set((s) => {
      const pages = s.pages.map((p, i) => {
        if (i !== pageIndex) return p;
        return {
          ...p,
          elements: p.elements.map((el) =>
            el.id === elementId ? ({ ...el, ...patch } as Element) : el
          ),
        };
      });
      return { pages };
    });
  },

  removeElement: (pageIndex, elementId) => {
    set((s) => {
      const pages = s.pages.map((p, i) => {
        if (i !== pageIndex) return p;
        return { ...p, elements: p.elements.filter((el) => el.id !== elementId) };
      });
      return {
        pages,
        selectedElementId: s.selectedElementId === elementId ? null : s.selectedElementId,
      };
    });
  },

  setPages: (pages) =>
    set({
      pages,
      currentPageIndex: 0,
      _past: [],
      _future: [],
      canUndo: false,
      canRedo: false,
    }),
  setGlobalVariables: (vars) => set({ globalVariables: vars }),
  currentTemplateId: null,
  currentTemplateName: null,
  setCurrentTemplate: (id, name) =>
    set({ currentTemplateId: id, currentTemplateName: name }),

  pushHistory: () => {
    const state = get();
    const nextPast = [...state._past, clonePages(state.pages)].slice(-MAX_HISTORY);
    set({ _past: nextPast, _future: [], canUndo: true, canRedo: false });
  },

  undo: () => {
    const state = get();
    if (state._past.length === 0) return;
    const prev = state._past[state._past.length - 1];
    const nextPast = state._past.slice(0, -1);
    const nextFuture = [clonePages(state.pages), ...state._future];
    set({
      pages: prev,
      _past: nextPast,
      _future: nextFuture,
      selectedElementId: null,
      canUndo: nextPast.length > 0,
      canRedo: true,
    });
  },

  redo: () => {
    const state = get();
    if (state._future.length === 0) return;
    const next = state._future[0];
    const nextFuture = state._future.slice(1);
    const nextPast = [...state._past, clonePages(state.pages)];
    set({
      pages: next,
      _past: nextPast,
      _future: nextFuture,
      canUndo: true,
      canRedo: nextFuture.length > 0,
    });
  },

  duplicateElement: (pageIndex, elementId) => {
    const state = get();
    const page = state.pages[pageIndex];
    if (!page) return;
    const el = page.elements.find((e) => e.id === elementId);
    if (!el) return;
    const clone = JSON.parse(JSON.stringify(el)) as Element;
    clone.id = crypto.randomUUID();
    clone.position = { x: el.position.x + 15, y: el.position.y + 15 };
    const allNames = new Set(
      state.pages.flatMap((p) =>
        p.elements.flatMap((e) => {
          const names: string[] = [];
          if ('variableName' in e && e.variableName) names.push(e.variableName);
          if ('listVariableName' in e && e.listVariableName) names.push(e.listVariableName);
          if ('conditionVariableName' in e && e.conditionVariableName)
            names.push(e.conditionVariableName);
          return names;
        })
      )
    );
    const ensureUnique = (name: string): string => {
      if (!allNames.has(name)) return name;
      let n = 1;
      while (allNames.has(`${name}_${n}`)) n++;
      return `${name}_${n}`;
    };
    if ('variableName' in clone && clone.variableName) {
      clone.variableName = ensureUnique(clone.variableName);
      allNames.add(clone.variableName);
    }
    if ('listVariableName' in clone && clone.listVariableName) {
      clone.listVariableName = ensureUnique(clone.listVariableName);
    }
    if ('conditionVariableName' in clone && clone.conditionVariableName) {
      clone.conditionVariableName = ensureUnique(clone.conditionVariableName);
    }
    const elements = [...page.elements, clone];
    const next = [...state.pages];
    next[pageIndex] = { ...page, elements };
    set({ pages: next, selectedElementId: clone.id });
  },
}));
