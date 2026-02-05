import { useState } from 'react';
import { useDesignerStore } from '@/store/designerStore';
import { pagesToHandlebars } from '@/lib/generators/handlebars';
import { checkVariableUniqueness } from '@/lib/variableValidation';

const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const RENDER_PDF_URL = API_BASE ? `${API_BASE}/render-pdf` : '/api/render-pdf';

interface PdfPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PdfPreviewModal({ isOpen, onClose }: PdfPreviewModalProps) {
  const { pages, globalVariables } = useDesignerStore();
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allElements = pages.flatMap((p) => p.elements);
  const { valid: variablesValid } = checkVariableUniqueness(allElements);

  const getPayload = (): { html: string; data: Record<string, unknown> } => {
    const html = pagesToHandlebars(pages);
    const data = { ...globalVariables } as Record<string, unknown>;
    const hasPageNumber = pages.some((p) => p.elements.some((el) => el.type === 'pageNumber'));
    if (hasPageNumber) {
      if (data.page === undefined) data.page = 1;
      if (data.totalPages === undefined) data.totalPages = 1;
    }
    return { html, data };
  };

  const savePayloadForDebug = () => {
    const payload = {
      ...getPayload(),
      pageWidth: pages[0]?.canvas?.width ?? 595,
      pageHeight: pages[0]?.canvas?.height ?? 842,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'render-pdf-payload.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const saveHtmlForDebug = () => {
    const { html } = getPayload();
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template-debug.html';
    a.click();
    URL.revokeObjectURL(url);
  };

  const loadPdf = async () => {
    if (!variablesValid) {
      setError('Fix duplicate or invalid variable names first.');
      return;
    }
    setLoading(true);
    setError(null);
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    setPdfUrl(null);
    try {
      const { html, data } = getPayload();
      const pageWidth = pages[0]?.canvas?.width ?? 595;
      const pageHeight = pages[0]?.canvas?.height ?? 842;
      const res = await fetch(RENDER_PDF_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html, data, pageWidth, pageHeight }),
      });
      if (!res.ok) {
        const text = await res.text();
        let errMsg = res.statusText;
        try {
          const body = JSON.parse(text) as { error?: string };
          if (body.error) errMsg = body.error;
        } catch {
          if (text.length < 300) errMsg = text;
          else errMsg = `${res.status}: ${text.slice(0, 200)}…`;
        }
        throw new Error(errMsg);
      }
      const arrayBuffer = await res.arrayBuffer();
      const pdfMagic = new Uint8Array(arrayBuffer, 0, 4);
      const isPdf =
        pdfMagic[0] === 0x25 && pdfMagic[1] === 0x50 && pdfMagic[2] === 0x44 && pdfMagic[3] === 0x46; // %PDF
      if (!isPdf || arrayBuffer.byteLength < 100) {
        const msg =
          !isPdf
            ? 'Response is not a valid PDF (often caused by the dev proxy corrupting binary). Use direct backend URL: in frontend .env set VITE_API_URL=http://localhost:3001 then restart the dev server.'
            : 'PDF response was too small. Is the backend running and Chrome installed?';
        throw new Error(msg);
      }
      const pdfBlob = new Blob([arrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(pdfBlob);
      setPdfUrl(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate PDF');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    setPdfUrl(null);
    setError(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="flex h-[90vh] w-full max-w-4xl flex-col rounded-lg bg-white shadow-xl">
        <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-4 py-2">
          <h2 className="text-lg font-semibold">PDF Preview</h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={loadPdf}
              disabled={loading || !variablesValid}
              className="rounded bg-neutral-800 px-3 py-1.5 text-sm text-white hover:bg-neutral-700 disabled:opacity-50"
            >
              {loading ? 'Generating…' : 'Generate PDF'}
            </button>
            {pdfUrl && (
              <a
                href={pdfUrl}
                download="preview.pdf"
                className="rounded border border-neutral-200 bg-white px-3 py-1.5 text-sm hover:bg-neutral-100"
              >
                Download PDF
              </a>
            )}
            <button
              type="button"
              onClick={saveHtmlForDebug}
              className="rounded border border-neutral-200 px-3 py-1.5 text-sm hover:bg-neutral-100"
              title="Download current template as .html"
            >
              Save HTML
            </button>
            <button
              type="button"
              onClick={savePayloadForDebug}
              className="rounded border border-neutral-200 px-3 py-1.5 text-sm hover:bg-neutral-100"
              title="Download payload (html + data) as JSON for curl/Postman"
            >
              Save payload (debug)
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="rounded border border-neutral-200 px-3 py-1.5 text-sm hover:bg-neutral-100"
            >
              Close
            </button>
          </div>
        </div>
        {error && (
          <div className="shrink-0 border-b border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <p className="font-medium">Could not load PDF</p>
            <p className="mt-1">{error}</p>
            <p className="mt-2 text-xs text-red-600">
              Check: (1) Backend running? <code className="bg-red-100 px-1 rounded">cd backend && npm run dev</code> — (2) Chrome for PDF? Run <code className="bg-red-100 px-1 rounded">npx puppeteer browsers install chrome</code> in backend, or set <code className="bg-red-100 px-1 rounded">PUPPETEER_EXECUTABLE_PATH</code> in backend .env. — (3) Backend saves last request to <code className="bg-red-100 px-1 rounded">backend/debug/</code>: debug-last-payload.html, debug-last-rendered.html, debug-last-preview.pdf (if PDF succeeded).
            </p>
            <button type="button" onClick={loadPdf} className="mt-2 rounded bg-red-600 px-3 py-1.5 text-xs text-white hover:bg-red-700">Try again</button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-hidden flex flex-col">
          {pdfUrl ? (
            <>
              <div className="flex-shrink-0 flex justify-end gap-2 px-2 py-1 bg-neutral-50 border-b border-neutral-200">
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-neutral-600 hover:text-neutral-800 underline"
                >
                  Open in new tab
                </a>
              </div>
              <embed
                src={pdfUrl}
                type="application/pdf"
                className="min-h-0 flex-1 w-full"
                title="PDF preview"
              />
            </>
          ) : (
            <div className="flex h-full items-center justify-center text-neutral-500">
              Click “Generate PDF” to preview
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
