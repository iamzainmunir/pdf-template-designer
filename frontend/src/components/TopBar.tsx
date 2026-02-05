import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDesignerStore } from '@/store/designerStore';
import { useAuthStore } from '@/store/authStore';
import { pagesToHandlebars } from '@/lib/generators/handlebars';
import { checkVariableUniqueness } from '@/lib/variableValidation';
import { PdfPreviewModal } from '@/components/PdfPreviewModal';
import { AuthModal } from '@/components/AuthModal';
import { SaveTemplateModal } from '@/components/SaveTemplateModal';

export function TopBar() {
  const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const { pages } = useDesignerStore();
  const { token, user, logout } = useAuthStore();
  const allElements = pages.flatMap((p) => p.elements);
  const { valid: variablesValid } = checkVariableUniqueness(allElements);

  const handleExportHbs = () => {
    if (!variablesValid) {
      alert('Fix duplicate or invalid variable names before exporting.');
      return;
    }
    const html = pagesToHandlebars(pages);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template.hbs';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <header className="h-14 shrink-0 border-b border-slate-200 bg-white px-5 flex items-center gap-6 shadow-panel">
      <span className="font-semibold text-slate-800 text-lg tracking-tight">PDF Template Designer</span>
      <nav className="flex gap-1">
        <Link to="/" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors">
          New
        </Link>
        <Link to="/templates" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors">
          My Templates
        </Link>
        <Link to="/public" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors">
          Public
        </Link>
        <Link to="/assets" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors">
          Assets
        </Link>
      </nav>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setSaveOpen(true)}
          disabled={!variablesValid}
          className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50 transition-colors"
        >
          Save
        </button>
        <button
          type="button"
          onClick={() => setPdfPreviewOpen(true)}
          disabled={!variablesValid}
          className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50 transition-colors"
          title={!variablesValid ? 'Fix variable names first' : 'Open PDF preview'}
        >
          PDF preview
        </button>
        <button
          type="button"
          onClick={handleExportHbs}
          disabled={!variablesValid}
          className="rounded-lg px-3 py-2 text-sm font-medium bg-accent-500 text-white hover:bg-accent-600 disabled:opacity-50 transition-colors"
          title={!variablesValid ? 'Fix variable names first' : 'Download as .hbs'}
        >
          Export .hbs
        </button>
      </div>
      <PdfPreviewModal
        isOpen={pdfPreviewOpen}
        onClose={() => setPdfPreviewOpen(false)}
      />
      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
      <SaveTemplateModal isOpen={saveOpen} onClose={() => setSaveOpen(false)} />
      <div className="ml-auto flex items-center gap-3">
        {token && user ? (
          <>
            <span className="text-sm text-slate-500 truncate max-w-[160px]">{user.email}</span>
            <button
              type="button"
              onClick={logout}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Logout
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="rounded-lg px-3 py-2 text-sm font-medium text-accent-600 hover:bg-accent-50 transition-colors"
          >
            Login
          </button>
        )}
      </div>
    </header>
  );
}
