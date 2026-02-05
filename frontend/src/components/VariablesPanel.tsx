import { useDesignerStore } from '@/store/designerStore';
import { getUniqueVariableNames } from '@/lib/variableValidation';

export function VariablesPanel() {
  const { pages, globalVariables, setPreviewValue } = useDesignerStore();
  const allElements = pages.flatMap((p) => p.elements);
  const variableNames = getUniqueVariableNames(allElements);

  if (variableNames.length === 0) {
    return (
      <section className="p-4 border-t border-slate-200">
        <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
          Preview variables
        </h3>
        <p className="text-sm text-slate-500">Add <strong>dynamic</strong> content or blocks (Repeater / Conditional) to see variables here. Use these values when generating the PDF.</p>
      </section>
    );
  }

  return (
    <section className="p-4 border-t border-slate-200">
      <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
        Preview variables
      </h3>
      <p className="text-xs text-slate-500 mb-3">Set values for PDF preview. For repeaters, use a JSON array e.g. <code className="bg-slate-100 px-1 rounded text-[11px]">[{`[{"name":"A"}]`}</code></p>
      <div className="space-y-3">
        {variableNames.map((name) => {
          const value = globalVariables[name];
          const isArray = typeof value === 'object' && Array.isArray(value);
          const displayValue =
            typeof value === 'string'
              ? value
              : isArray
                ? JSON.stringify(value, null, 2)
                : '';

          return (
            <div key={name}>
              <label className="block text-xs font-medium text-slate-600 mb-1">{name}</label>
              <textarea
                rows={isArray ? 3 : 1}
                value={displayValue}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw.trim().startsWith('[')) {
                    try {
                      const parsed = JSON.parse(raw) as unknown[];
                      setPreviewValue(name, parsed);
                    } catch {
                      setPreviewValue(name, raw);
                    }
                  } else {
                    setPreviewValue(name, raw);
                  }
                }}
                placeholder={'Value or JSON array e.g. [{"name":"A"}]'}
                className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm font-mono focus:ring-2 focus:ring-accent-200 focus:border-accent-400 outline-none transition-shadow"
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}
