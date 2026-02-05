import { useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import type { ElementType } from '@/types/elements';
import { CONTENT_ELEMENT_TYPES, BLOCK_ELEMENT_TYPES } from '@/types/elements';
import { SIDEBAR_ELEMENT_TYPE } from '@/constants/dnd';

const LABELS: Record<ElementType, string> = {
  heading: 'Heading',
  text: 'Text',
  button: 'Button',
  image: 'Image',
  divider: 'Divider',
  spacer: 'Spacer',
  shape: 'Shape',
  table: 'Table',
  pageNumber: 'Page number',
  repeater: 'Repeater ({{#each}})',
  conditional: 'Conditional ({{#if}})',
};

function DraggablePaletteItem({ type }: { type: ElementType }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `sidebar-${type}`,
    data: { type: SIDEBAR_ELEMENT_TYPE, elementType: type },
  });

  return (
    <button
      ref={setNodeRef}
      type="button"
      {...listeners}
      {...attributes}
      className={`w-full rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition-all ${
        isDragging
          ? 'border-accent-300 bg-accent-50 opacity-90 shadow-md'
          : 'border-slate-200 bg-white hover:border-accent-200 hover:bg-accent-50/50 text-slate-700'
      }`}
    >
      {LABELS[type]}
    </button>
  );
}

export function SidebarElements() {
  return (
    <div className="p-4">
      <h2 className="text-sm font-semibold text-slate-800 mb-1">Elements</h2>
      <p className="text-xs text-slate-500 mb-4">Drag onto the canvas to add</p>

      <section className="mb-5">
        <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
          Content
        </h3>
        <div className="space-y-2">
          {CONTENT_ELEMENT_TYPES.map((type) => (
            <DraggablePaletteItem key={type} type={type} />
          ))}
        </div>
        <p className="text-xs text-slate-500 mt-2">Shape = rectangle, circle, triangle, star, etc. (no text, bg color only).</p>
      </section>

      <section>
        <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
          Blocks (loops & conditions)
        </h3>
        <div className="space-y-2">
          {BLOCK_ELEMENT_TYPES.map((type) => (
            <DraggablePaletteItem key={type} type={type} />
          ))}
        </div>
        <LoopsConditionsHelp />
      </section>
    </div>
  );
}

function LoopsConditionsHelp() {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-3 py-2 text-left text-xs font-medium text-slate-600 hover:bg-slate-100 flex items-center justify-between"
      >
        How do loops & conditions work?
        <span className="text-slate-400">{open ? '▼' : '▶'}</span>
      </button>
      {open && (
        <div className="px-3 pb-3 pt-0 text-xs text-slate-600 space-y-3 border-t border-slate-200">
          <div>
            <p className="font-medium text-slate-700 mb-1">Repeater (loop)</p>
            <ol className="list-decimal list-inside space-y-0.5">
              <li>Drop a Repeater on the canvas.</li>
              <li>Set <strong>List variable</strong> to your data array name (e.g. <code>items</code>).</li>
              <li>Drag elements <em>inside</em> the repeater (they repeat for each item).</li>
              <li>In those elements, use <strong>Use dynamic variable</strong> with names like <code>item.name</code>.</li>
              <li>In Preview variables, set <code>items</code> to a JSON array, e.g. <code>[{`{"name":"A"}, {"name":"B"}`}]</code>.</li>
            </ol>
          </div>
          <div>
            <p className="font-medium text-slate-700 mb-1">Conditional (show/hide)</p>
            <ol className="list-decimal list-inside space-y-0.5">
              <li>Drop a Conditional on the canvas.</li>
              <li>Set <strong>Condition variable</strong> to a name (e.g. <code>showNote</code>).</li>
              <li>Drag elements inside; they only show when your data has <code>showNote</code> truthy.</li>
              <li>In Preview variables, set <code>showNote</code> to <code>true</code> or <code>false</code> to test.</li>
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
