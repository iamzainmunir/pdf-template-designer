import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { assetsApi, type AssetDoc } from '@/api/client';
import { useAuthStore } from '@/store/authStore';

function AssetThumbnail({ asset }: { asset: AssetDoc }) {
  const [src, setSrc] = useState<string | null>(null);
  const token = localStorage.getItem('pdf_designer_token');

  useEffect(() => {
    if (asset.type !== 'image' || !token) return;
    let blobUrl: string | null = null;
    const url = assetsApi.url(asset.id);
    const headers: HeadersInit = { Authorization: `Bearer ${token}` };
    fetch(url.startsWith('http') ? url : `${window.location.origin}${url}`, { headers })
      .then((r) => r.blob())
      .then((blob) => {
        blobUrl = URL.createObjectURL(blob);
        setSrc(blobUrl);
      });
    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [asset.id, asset.type, token]);

  if (asset.type === 'font') {
    return (
      <div className="mb-2 flex h-24 items-center justify-center rounded bg-neutral-100 text-xs text-neutral-500">
        Font
      </div>
    );
  }
  return (
    <img
      src={src ?? ''}
      alt={asset.name}
      className="mb-2 h-24 w-full object-contain rounded bg-neutral-50"
    />
  );
}

export function AssetsPage() {
  const [assets, setAssets] = useState<AssetDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const { token } = useAuthStore();

  const load = () => {
    if (!token) {
      setLoading(false);
      return;
    }
    assetsApi
      .list()
      .then(setAssets)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [token]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploading(true);
    setError(null);
    try {
      await assetsApi.upload(file);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this asset?')) return;
    try {
      await assetsApi.delete(id);
      setAssets((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="min-h-screen bg-neutral-100 p-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center gap-4">
          <Link to="/" className="text-sm text-neutral-600 hover:text-neutral-800">
            ← Designer
          </Link>
          <h1 className="text-xl font-semibold">Assets</h1>
        </div>
        {!token ? (
          <p className="text-neutral-500">Log in to upload and manage images and fonts.</p>
        ) : (
          <>
            <div className="mb-4">
              <label className="inline-block rounded bg-neutral-800 px-3 py-2 text-sm text-white hover:bg-neutral-700 cursor-pointer">
                {uploading ? 'Uploading…' : 'Upload image or font'}
                <input
                  type="file"
                  accept="image/*,.woff2,.woff,.ttf,font/woff2,font/woff,font/ttf"
                  className="hidden"
                  onChange={handleUpload}
                  disabled={uploading}
                />
              </label>
            </div>
            {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
            {loading ? (
              <p className="text-neutral-500">Loading…</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {assets.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-lg border border-neutral-200 bg-white p-3 shadow-sm"
                  >
                    <AssetThumbnail asset={a} />
                    <p className="truncate text-sm font-medium">{a.name}</p>
                    <p className="text-xs text-neutral-500">{a.type}</p>
                    <button
                      type="button"
                      onClick={() => handleDelete(a.id)}
                      className="mt-2 text-xs text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                ))}
                {assets.length === 0 && (
                  <p className="col-span-full text-neutral-500">No assets yet.</p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
