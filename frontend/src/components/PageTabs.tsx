import { useDesignerStore } from '@/store/designerStore';

export function PageTabs() {
  const { pages, currentPageIndex, setCurrentPageIndex, addPage, removePage } = useDesignerStore();
  const canRemove = pages.length > 1;

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {pages.map((page, i) => (
        <button
          key={page.id}
          type="button"
          onClick={() => setCurrentPageIndex(i)}
          className={`rounded-lg px-4 py-2 text-sm font-medium border transition-colors ${
            i === currentPageIndex
              ? 'bg-accent-500 text-white border-accent-500 shadow-sm'
              : 'bg-white text-slate-600 border-slate-200 hover:border-accent-200 hover:bg-accent-50/50'
          }`}
        >
          Page {i + 1}
        </button>
      ))}
      <button
        type="button"
        onClick={() => addPage(currentPageIndex)}
        className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 border border-slate-200 transition-colors"
        title="Add page"
      >
        + Add page
      </button>
      {canRemove && (
        <button
          type="button"
          onClick={() => removePage(currentPageIndex)}
          className="rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 border border-red-200 transition-colors"
          title="Remove page"
        >
          Remove page
        </button>
      )}
    </div>
  );
}
