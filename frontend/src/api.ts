import type { Category, HistoryItem, Preset, ShareItem, ToolMeta, ToolRequestItem, User } from './types';

const CLIENT_KEY_STORAGE = 'prismkit_client_id';
const TOKEN_STORAGE = 'prismkit_token';

function getClientId(): string {
  let id = localStorage.getItem(CLIENT_KEY_STORAGE);
  if (!id) {
    id = crypto.randomUUID ? crypto.randomUUID() : `guest-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(CLIENT_KEY_STORAGE, id);
  }
  return id;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE);
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_STORAGE, token);
  else localStorage.removeItem(TOKEN_STORAGE);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-prismkit-client': getClientId(),
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getTools: (params?: { category?: string; q?: string; ext?: string }) => {
    const qs = new URLSearchParams();
    if (params?.category) qs.set('category', params.category);
    if (params?.q) qs.set('q', params.q);
    if (params?.ext) qs.set('ext', params.ext);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ categories: Category[]; tools: ToolMeta[] }>(`/api/tools${suffix}`);
  },
  getStats: () =>
    request<{ totalTools: number; totalCategories: number; totalRuns: number; totalUsers: number; totalShares: number }>(
      '/api/stats'
    ),
  trackTool: (slug: string, summary?: string) =>
    request<{ ok: boolean }>(`/api/tools/${slug}/track`, {
      method: 'POST',
      body: JSON.stringify({ summary }),
    }),
  register: (name: string, email: string, password: string) =>
    request<{ user: User; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }),
  login: (email: string, password: string) =>
    request<{ user: User; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => request<{ user: User }>('/api/auth/me'),
  getFavorites: () => request<{ favorites: string[] }>('/api/favorites'),
  addFavorite: (slug: string) => request<{ ok: boolean }>(`/api/favorites/${slug}`, { method: 'POST' }),
  removeFavorite: (slug: string) => request<{ ok: boolean }>(`/api/favorites/${slug}`, { method: 'DELETE' }),
  getPresets: (toolSlug?: string) =>
    request<{ presets: Preset[] }>(`/api/presets${toolSlug ? `?toolSlug=${encodeURIComponent(toolSlug)}` : ''}`),
  savePreset: (toolSlug: string, title: string, config: Record<string, unknown>) =>
    request<{ preset: Preset }>('/api/presets', {
      method: 'POST',
      body: JSON.stringify({ toolSlug, title, config }),
    }),
  deletePreset: (id: number) => request<{ ok: boolean }>(`/api/presets/${id}`, { method: 'DELETE' }),
  getHistory: () => request<{ history: HistoryItem[] }>('/api/history'),
  clearHistory: () => request<{ ok: boolean }>('/api/history', { method: 'DELETE' }),
  createShare: (toolSlug: string, title: string, content: string, language = 'text') =>
    request<{ id: string }>('/api/shares', {
      method: 'POST',
      body: JSON.stringify({ toolSlug, title, content, language }),
    }),
  getShare: (id: string) => request<{ share: ShareItem }>(`/api/shares/${id}`),
  getRequests: () => request<{ requests: ToolRequestItem[] }>('/api/requests'),
  createRequest: (title: string, category: string, description: string) =>
    request<{ request: ToolRequestItem }>('/api/requests', {
      method: 'POST',
      body: JSON.stringify({ title, category, description }),
    }),
  upvoteRequest: (id: number) =>
    request<{ request: ToolRequestItem }>(`/api/requests/${id}/upvote`, { method: 'POST' }),
};
