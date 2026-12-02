import React, { useEffect, useState } from 'react';
import { ThumbsUp, Plus, X, MessageSquarePlus } from 'lucide-react';
import { api } from '../api';
import type { Category, ToolRequestItem } from '../types';

interface Props {
  open: boolean;
  categories: Category[];
  onClose: () => void;
}

export const RequestsModal: React.FC<Props> = ({ open, categories, onClose }) => {
  const [requests, setRequests] = useState<ToolRequestItem[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Developer');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      api.getRequests().then((res) => setRequests(res.requests)).catch(() => {});
    }
  }, [open]);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    setSubmitting(true);
    try {
      const res = await api.createRequest(title.trim(), category, description.trim());
      setRequests((prev) => [res.request, ...prev]);
      setTitle('');
      setDescription('');
    } finally {
      setSubmitting(false);
    }
  };

  const upvote = async (id: number) => {
    const res = await api.upvoteRequest(id);
    setRequests((prev) => prev.map((r) => (r.id === id ? res.request : r)));
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">Community Tool Requests</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          <form onSubmit={submit} className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Suggest a new browser-first tool
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Tool name (e.g. Cron Parser)"
                required
                className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe what it should do..."
              rows={2}
              required
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" /> Submit Request
            </button>
          </form>

          <div className="space-y-3">
            {requests.map((req) => (
              <div
                key={req.id}
                className="flex items-start justify-between gap-4 p-4 rounded-xl border border-slate-200 hover:border-slate-300 transition"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-semibold text-slate-900 text-sm">{req.title}</h4>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                      {req.category}
                    </span>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                        req.status === 'Shipped'
                          ? 'bg-emerald-50 text-emerald-700'
                          : req.status === 'In Progress'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-indigo-50 text-indigo-700'
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{req.description}</p>
                </div>
                <button
                  onClick={() => upvote(req.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 text-xs font-semibold text-slate-700 shrink-0"
                >
                  <ThumbsUp className="w-3.5 h-3.5 text-indigo-600" />
                  {req.upvotes}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
