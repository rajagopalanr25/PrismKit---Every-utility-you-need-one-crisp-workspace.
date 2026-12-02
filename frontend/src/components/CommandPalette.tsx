import React, { useEffect, useState } from 'react';
import { Search, ArrowRight, X } from 'lucide-react';
import type { ToolMeta } from '../types';

interface Props {
  open: boolean;
  tools: ToolMeta[];
  onClose: () => void;
  onSelect: (slug: string) => void;
}

export const CommandPalette: React.FC<Props> = ({ open, tools, onClose, onSelect }) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  if (!open) return null;

  const q = query.toLowerCase().trim();
  const filtered = q
    ? tools.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.includes(q))
      )
    : tools.slice(0, 10);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-start justify-center pt-[12vh] p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200">
          <Search className="w-5 h-5 text-slate-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to any tool (e.g. pdf, json, compress, qr, regex)..."
            className="flex-1 text-sm outline-none text-slate-900 placeholder:text-slate-400"
          />
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No matching tools found.</div>
          ) : (
            filtered.map((tool) => (
              <button
                key={tool.slug}
                onClick={() => {
                  onSelect(tool.slug);
                  onClose();
                }}
                className="w-full text-left px-4 py-3 hover:bg-indigo-50/70 flex items-center justify-between gap-3 transition"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900">{tool.name}</div>
                  <div className="text-xs text-slate-500 line-clamp-1">{tool.description}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-medium uppercase px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                    {tool.category}
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
