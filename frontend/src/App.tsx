import React, { useEffect, useState } from 'react';
import {
  Search,
  Star,
  Command,
  ShieldCheck,
  Sparkles,
  LogOut,
  User as UserIcon,
  MessageSquarePlus,
  History,
  WifiOff,
} from 'lucide-react';
import { api, getToken, setToken } from './api';
import type { Category, HistoryItem, ShareItem, ToolMeta, User } from './types';
import { UniversalDropZone } from './components/UniversalDropZone';
import { AuthModal } from './components/AuthModal';
import { CommandPalette } from './components/CommandPalette';
import { RequestsModal } from './components/RequestsModal';
import { ToolWorkspace } from './tools/ToolWorkspace';

export function App() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [tools, setTools] = useState<ToolMeta[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [activeToolSlug, setActiveToolSlug] = useState<string | null>(null);
  const [droppedFile, setDroppedFile] = useState<File | null>(null);
  const [toolFile, setToolFile] = useState<File | null>(null);

  const [favorites, setFavorites] = useState<string[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<{ totalTools: number; totalCategories: number; totalRuns: number } | null>(null);

  const [authOpen, setAuthOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [reqOpen, setReqOpen] = useState(false);
  const [sharedSnippet, setSharedSnippet] = useState<ShareItem | null>(null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  const refreshUserData = async () => {
    const [favRes, histRes, statsRes] = await Promise.all([
      api.getFavorites().catch(() => ({ favorites: [] })),
      api.getHistory().catch(() => ({ history: [] })),
      api.getStats().catch(() => null),
    ]);
    setFavorites(favRes.favorites);
    setHistory(histRes.history);
    if (statsRes) setStats(statsRes);
  };

  useEffect(() => {
    api.getTools().then((res) => {
      setCategories(res.categories);
      setTools(res.tools);
    });
    if (getToken()) {
      api.me().then((r) => setUser(r.user)).catch(() => setToken(null));
    }
    refreshUserData();

    const params = new URLSearchParams(window.location.search);
    const shareId = params.get('share');
    if (shareId) {
      api.getShare(shareId).then((r) => setSharedSnippet(r.share)).catch(() => {});
    }

    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);

    window.addEventListener('keydown', onKey);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const openTool = (slug: string, file: File | null = null) => {
    setActiveToolSlug(slug);
    setToolFile(file);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleFavorite = async (slug: string) => {
    const isFav = favorites.includes(slug);
    if (isFav) {
      setFavorites((prev) => prev.filter((s) => s !== slug));
      await api.removeFavorite(slug).catch(() => {});
    } else {
      setFavorites((prev) => [slug, ...prev]);
      await api.addFavorite(slug).catch(() => {});
    }
  };

  const trackRun = (slug: string, summary: string) => {
    api.trackTool(slug, summary).then(refreshUserData).catch(() => {});
  };

  const activeTool = tools.find((t) => t.slug === activeToolSlug) || null;

  const filteredTools = tools.filter((t) => {
    if (selectedCategory === 'favorites' && !favorites.includes(t.slug)) return false;
    if (selectedCategory !== 'all' && selectedCategory !== 'favorites' && t.category !== selectedCategory) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.includes(q))
      );
    }
    return true;
  });

  const catColor = (catId: string) => categories.find((c) => c.id === catId)?.color || '#6366f1';

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-slate-50 via-white to-slate-50">
      {/* Header */}
      <header className="no-print sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveToolSlug(null)}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-pink-500 flex items-center justify-center text-white font-black shadow-md shadow-indigo-200">
              P
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight text-slate-900">PrismKit</span>
              <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                Local-First Suite
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            {isOffline && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                <WifiOff className="w-3.5 h-3.5" /> Offline Mode
              </span>
            )}

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs text-slate-500 transition"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Quick Jump</span>
              <kbd className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono text-slate-500">
                <Command className="w-2.5 h-2.5" />K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setReqOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              <MessageSquarePlus className="w-3.5 h-3.5 text-indigo-600" />
              <span className="hidden sm:inline">Requests</span>
            </button>

            {user ? (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                <span className="text-xs font-semibold text-slate-700 hidden sm:inline">{user.name}</span>
                <button
                  type="button"
                  onClick={() => {
                    setToken(null);
                    setUser(null);
                    refreshUserData();
                  }}
                  title="Sign out"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition"
              >
                <UserIcon className="w-3.5 h-3.5" /> Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {sharedSnippet && !activeTool && (
          <div className="mb-8 p-5 rounded-2xl bg-indigo-50 border border-indigo-200 space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold text-indigo-950">Shared Snippet: {sharedSnippet.title}</div>
              <button
                type="button"
                onClick={() => {
                  setSharedSnippet(null);
                  window.history.replaceState({}, '', '/');
                }}
                className="text-xs font-semibold text-indigo-700 hover:underline"
              >
                Dismiss
              </button>
            </div>
            <pre className="p-3 rounded-xl bg-white border border-indigo-100 font-mono text-xs overflow-x-auto max-h-64">
              {sharedSnippet.content}
            </pre>
          </div>
        )}

        {activeTool ? (
          <ToolWorkspace
            tool={activeTool}
            initialFile={toolFile}
            isFavorite={favorites.includes(activeTool.slug)}
            onToggleFavorite={() => toggleFavorite(activeTool.slug)}
            onBack={() => setActiveToolSlug(null)}
            onTrack={(summary) => trackRun(activeTool.slug, summary)}
          />
        ) : (
          <div className="space-y-8">
            {/* Hero */}
            <section className="text-center max-w-3xl mx-auto space-y-4 pt-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                <ShieldCheck className="w-4 h-4" />
                100% Client-Side Processing · Zero Server File Uploads
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
                Every utility you need,{' '}
                <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-500 bg-clip-text text-transparent">
                  one crisp workspace.
                </span>
              </h1>
              <p className="text-slate-600 text-sm sm:text-base max-w-2xl mx-auto">
                Compress images, merge PDFs, format JSON, test regex, generate QR codes, build invoices, and inspect ZIPs right in your browser — with optional cloud sync for favorites & presets.
              </p>
              {stats && (
                <div className="flex items-center justify-center gap-6 text-xs text-slate-500 pt-1">
                  <span><b className="text-slate-900">{stats.totalTools}</b> Tools</span>
                  <span><b className="text-slate-900">{stats.totalCategories}</b> Categories</span>
                  <span><b className="text-slate-900">{stats.totalRuns.toLocaleString()}</b> Local Runs</span>
                </div>
              )}
            </section>

            {/* Universal Drop Zone */}
            <UniversalDropZone
              tools={tools}
              droppedFile={droppedFile}
              onFileSelected={setDroppedFile}
              onOpenTool={(slug, file) => openTool(slug, file)}
            />

            {/* Search + Category Pills */}
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search tools (e.g. PDF, JSON, resize, contrast)..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                  />
                </div>
                {history.length > 0 && (
                  <div className="flex items-center gap-2 text-xs text-slate-500 overflow-x-auto">
                    <History className="w-3.5 h-3.5 shrink-0" />
                    <span className="shrink-0 font-medium">Recent:</span>
                    {history.slice(0, 3).map((h) => {
                      const t = tools.find((x) => x.slug === h.tool_slug);
                      if (!t) return null;
                      return (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => openTool(t.slug)}
                          className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-indigo-300 text-slate-700 font-medium shrink-0"
                        >
                          {t.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                    selectedCategory === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  All Tools ({tools.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('favorites')}
                  className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                    selectedCategory === 'favorites'
                      ? 'bg-amber-500 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Star className="w-3 h-3" /> Favorites ({favorites.length})
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCategory(c.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                      selectedCategory === c.id
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </section>

            {/* Tool Grid */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTools.map((tool) => {
                const isFav = favorites.includes(tool.slug);
                return (
                  <div
                    key={tool.slug}
                    onClick={() => openTool(tool.slug)}
                    className="group cursor-pointer rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 hover:shadow-md transition-all p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full text-white"
                          style={{ backgroundColor: catColor(tool.category) }}
                        >
                          {tool.category}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(tool.slug);
                          }}
                          className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
                          title="Toggle favorite"
                        >
                          <Star className={`w-4 h-4 ${isFav ? 'fill-amber-400 text-amber-500' : ''}`} />
                        </button>
                      </div>
                      <h3 className="font-bold text-slate-900 group-hover:text-indigo-600 transition">
                        {tool.name}
                      </h3>
                      <p className="text-xs text-slate-500 leading-relaxed">{tool.description}</p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-indigo-400" />
                        {tool.runs.toLocaleString()} runs
                      </span>
                      <span className="font-semibold text-indigo-600 opacity-0 group-hover:opacity-100 transition">
                        Open Tool →
                      </span>
                    </div>
                  </div>
                );
              })}
            </section>
          </div>
        )}
      </main>

      <footer className="no-print border-t border-slate-200 bg-white py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>PrismKit — Privacy-first browser utilities with optional SQLite cloud sync.</span>
          <span>Press <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono">Ctrl+K</kbd> anytime to search tools.</span>
        </div>
      </footer>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onAuthenticated={(u) => { setUser(u); refreshUserData(); }} />
      <CommandPalette open={cmdOpen} tools={tools} onClose={() => setCmdOpen(false)} onSelect={(slug) => openTool(slug)} />
      <RequestsModal open={reqOpen} categories={categories} onClose={() => setReqOpen(false)} />
    </div>
  );
}

export default App;
