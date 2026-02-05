import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { templatesApi, type TemplateDoc } from '@/api/client';
import { useAuthStore } from '@/store/authStore';

export function ViewTemplatePage() {
  const { id } = useParams<{ id: string }>();
  const [template, setTemplate] = useState<TemplateDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cloning, setCloning] = useState(false);
  const { token, user } = useAuthStore();

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    templatesApi
      .get(id)
      .then(setTemplate)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleClone = async () => {
    if (!template || !token) return;
    setCloning(true);
    try {
      const cloned = await templatesApi.clone(template._id);
      window.location.href = `/?clone=${cloned._id}`;
    } catch {
      setCloning(false);
    }
  };

  if (loading) return <div className="min-h-screen bg-neutral-100 p-6">Loading…</div>;
  if (error || !template) {
    return (
      <div className="min-h-screen bg-neutral-100 p-6">
        <div className="mx-auto max-w-md rounded-lg bg-white p-6 shadow">
          <p className="text-red-600">{error ?? 'Template not found.'}</p>
          <Link to="/public" className="mt-4 inline-block text-sm text-neutral-600 hover:underline">
            ← Browse public templates
          </Link>
        </div>
      </div>
    );
  }

  const isOwner = !!token && user?.id === template.userId;

  return (
    <div className="min-h-screen bg-neutral-100 p-6">
      <div className="mx-auto max-w-2xl rounded-lg bg-white p-6 shadow">
        <h1 className="text-xl font-semibold">{template.name}</h1>
        {template.description && (
          <p className="mt-2 text-neutral-600">{template.description}</p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            to={isOwner ? `/?edit=${template._id}` : `/?clone=${template._id}`}
            className="rounded bg-neutral-800 px-3 py-2 text-sm text-white hover:bg-neutral-700"
          >
            {isOwner ? 'Open in designer' : 'Clone to edit'}
          </Link>
          {!isOwner && token && (
            <button
              type="button"
              onClick={handleClone}
              disabled={cloning}
              className="rounded border border-neutral-200 px-3 py-2 text-sm hover:bg-neutral-100 disabled:opacity-50"
            >
              {cloning ? '…' : 'Clone to my templates'}
            </button>
          )}
          {!token && (
            <Link
              to="/"
              className="rounded border border-neutral-200 px-3 py-2 text-sm hover:bg-neutral-100"
            >
              Log in to clone
            </Link>
          )}
          <Link
            to="/public"
            className="rounded border border-neutral-200 px-3 py-2 text-sm hover:bg-neutral-100"
          >
            ← Public templates
          </Link>
        </div>
      </div>
    </div>
  );
}
