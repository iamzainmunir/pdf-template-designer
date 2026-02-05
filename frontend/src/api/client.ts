const BASE = import.meta.env.VITE_API_URL ?? '';

function getToken(): string | null {
  return localStorage.getItem('pdf_designer_token');
}

export async function api<T>(
  path: string,
  options: RequestInit & { body?: unknown } = {}
): Promise<T> {
  const { body, ...rest } = options;
  const headers: HeadersInit = {
    ...(options.headers as Record<string, string>),
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const url = path.startsWith('http') ? path : `${BASE}${path}`;
  const res = await fetch(url, {
    ...rest,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? 'Request failed');
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const authApi = {
  register: (email: string, password: string) =>
    api<{ token: string; user: { id: string; email: string } }>('/api/auth/register', {
      method: 'POST',
      body: { email, password },
    }),
  login: (email: string, password: string) =>
    api<{ token: string; user: { id: string; email: string } }>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    }),
};

export interface TemplateDoc {
  _id: string;
  name: string;
  description?: string;
  userId: string;
  visibility: 'private' | 'public';
  pages: unknown[];
  globalVariables?: Record<string, unknown>;
  thumbnail?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export const templatesApi = {
  list: (mine: boolean) =>
    api<TemplateDoc[]>(`/api/templates?mine=${mine ? 'true' : 'false'}`),
  get: (id: string) => api<TemplateDoc>(`/api/templates/${id}`),
  create: (body: {
    name: string;
    description?: string;
    visibility: 'private' | 'public';
    pages: unknown[];
    globalVariables?: Record<string, unknown>;
  }) => api<TemplateDoc>('/api/templates', { method: 'POST', body }),
  update: (
    id: string,
    body: Partial<{
      name: string;
      description: string;
      visibility: 'private' | 'public';
      pages: unknown[];
      globalVariables: Record<string, unknown>;
    }>
  ) => api<TemplateDoc>(`/api/templates/${id}`, { method: 'PUT', body }),
  clone: (id: string) => api<TemplateDoc>(`/api/templates/${id}/clone`, { method: 'POST' }),
  delete: (id: string) => api<void>(`/api/templates/${id}`, { method: 'DELETE' }),
};

export interface AssetDoc {
  id: string;
  name: string;
  type: 'image' | 'font';
  mimeType: string;
  url: string;
}

export const assetsApi = {
  list: () => api<AssetDoc[]>('/api/assets'),
  upload: (file: File, name?: string) => {
    const form = new FormData();
    form.append('file', file);
    if (name) form.append('name', name);
    const token = getToken();
    const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};
    const url = BASE ? `${BASE}/api/assets/upload` : '/api/assets/upload';
    return fetch(url, { method: 'POST', body: form, headers }).then(async (res) => {
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? 'Upload failed');
      }
      return res.json() as Promise<AssetDoc & { url: string }>;
    });
  },
  delete: (id: string) => api<void>(`/api/assets/${id}`, { method: 'DELETE' }),
  url: (id: string) => `${BASE || ''}/api/assets/${id}`,
};
