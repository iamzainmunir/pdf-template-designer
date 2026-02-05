import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { templatesApi, type TemplateDoc } from '@/api/client';
import { useAuthStore } from '@/store/authStore';
import { STARTER_TEMPLATES, STARTER_LOAD_KEY } from '@/lib/starterTemplates';

type Tab = 'mine' | 'public';

interface TemplateListPageProps {
  defaultTab?: Tab;
}

export function TemplateListPage({ defaultTab = 'mine' }: TemplateListPageProps) {
  const [tab, setTab] = useState<Tab>(defaultTab);
  const [templates, setTemplates] = useState<TemplateDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const { token } = useAuthStore();

  useEffect(() => {
    setLoading(true);
    setError(null);
    const mine = tab === 'mine';
    templatesApi
      .list(mine)
      .then(setTemplates)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [tab]);

  const filtered = search.trim()
    ? templates.filter(
        (t) =>
          t.name.toLowerCase().includes(search.toLowerCase()) ||
          (t.description ?? '').toLowerCase().includes(search.toLowerCase())
      )
    : templates;

  return (
    <div className="min-h-screen bg-neutral-100 p-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center gap-4">
          <Link
            to="/"
            className="text-sm text-neutral-600 hover:text-neutral-800"
          >
            ← Designer
          </Link>
          <h1 className="text-xl font-semibold">Templates</h1>
        </div>
        <div className="mb-4 flex gap-2">
          <button
            type="button"
            onClick={() => setTab('mine')}
            className={`rounded px-3 py-1.5 text-sm ${
              tab === 'mine'
                ? 'bg-neutral-800 text-white'
                : 'bg-white text-neutral-600 hover:bg-neutral-100'
            }`}
          >
            My templates
          </button>
          <button
            type="button"
            onClick={() => setTab('public')}
            className={`rounded px-3 py-1.5 text-sm ${
              tab === 'public'
                ? 'bg-neutral-800 text-white'
                : 'bg-white text-neutral-600 hover:bg-neutral-100'
            }`}
          >
            Public
          </button>
        </div>
        {tab === 'public' && (
          <section className="mb-6">
            <h2 className="mb-2 text-sm font-medium text-neutral-600">Starter templates</h2>
            <p className="mb-3 text-xs text-neutral-500">
              Use a starter to begin designing. No account needed.
            </p>
            <div className="flex flex-wrap gap-3">
              {Object.entries(STARTER_TEMPLATES).map(([key, t]) => (
                <div
                  key={key}
                  className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm"
                >
                  <h3 className="font-medium">{t.name}</h3>
                  <p className="mt-1 text-sm text-neutral-500">{t.description}</p>
                  <button
                    type="button"
                    onClick={() => {
                      sessionStorage.setItem(STARTER_LOAD_KEY, key);
                      window.location.href = '/';
                    }}
                    className="mt-3 rounded bg-neutral-800 px-2 py-1.5 text-sm text-white hover:bg-neutral-700"
                  >
                    Use this template
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
        <div className="mb-4">
          <input
            type="search"
            placeholder="Search by name or description…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-sm rounded border border-neutral-200 px-3 py-2 text-sm"
          />
        </div>
        {error && (
          <p className="mb-4 text-sm text-red-600">{error}</p>
        )}
        {loading ? (
          <p className="text-neutral-500">Loading…</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((t) => (
              <TemplateCard key={t._id} template={t} tab={tab} />
            ))}
            {filtered.length === 0 && (
              <p className="col-span-full text-neutral-500">
                {search.trim()
                  ? 'No templates match your search.'
                  : tab === 'mine'
                    ? token
                      ? 'No templates yet. Create one in the designer.'
                      : 'Log in to see your templates.'
                    : 'No public templates.'}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function TemplateCard({
  template,
  tab,
}: {
  template: TemplateDoc;
  tab: Tab;
}) {
  const [deleting, setDeleting] = useState(false);
  const [cloning, setCloning] = useState(false);

  const handleDelete = async () => {
    if (!confirm('Delete this template?')) return;
    setDeleting(true);
    try {
      await templatesApi.delete(template._id);
      window.location.reload();
    } catch {
      setDeleting(false);
    }
  };

  const handleClone = async () => {
    setCloning(true);
    try {
      const cloned = await templatesApi.clone(template._id);
      window.location.href = `/?clone=${cloned._id}`;
    } catch {
      setCloning(false);
    }
  };

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-medium">{template.name}</h3>
        <span
          className={`rounded px-1.5 py-0.5 text-xs ${
            template.visibility === 'public'
              ? 'bg-green-100 text-green-800'
              : 'bg-neutral-100 text-neutral-600'
          }`}
        >
          {template.visibility}
        </span>
      </div>
      {template.description && (
        <p className="mb-3 text-sm text-neutral-500 line-clamp-2">
          {template.description}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Link
          to={`/?edit=${template._id}`}
          className="rounded border border-neutral-200 px-2 py-1 text-sm hover:bg-neutral-100"
        >
          Open
        </Link>
        {template.visibility === 'public' && (
          <button
            type="button"
            onClick={() => {
              const url = `${window.location.origin}/view/${template._id}`;
              void navigator.clipboard.writeText(url);
              alert('Link copied to clipboard');
            }}
            className="rounded border border-neutral-200 px-2 py-1 text-sm hover:bg-neutral-100"
          >
            Share
          </button>
        )}
        {tab === 'public' && (
          <button
            type="button"
            onClick={handleClone}
            disabled={cloning}
            className="rounded border border-neutral-200 px-2 py-1 text-sm hover:bg-neutral-100 disabled:opacity-50"
          >
            {cloning ? '…' : 'Clone'}
          </button>
        )}
        {tab === 'mine' && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="rounded border border-red-200 px-2 py-1 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            {deleting ? '…' : 'Delete'}
          </button>
        )}
      </div>
    </div>
  );
}
