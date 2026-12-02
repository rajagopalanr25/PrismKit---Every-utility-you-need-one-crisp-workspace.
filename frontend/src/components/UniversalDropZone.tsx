import React, { useRef, useState } from 'react';
import { FileUp, Sparkles, X, ArrowRight, ShieldCheck } from 'lucide-react';
import type { ToolMeta } from '../types';

interface Props {
  tools: ToolMeta[];
  droppedFile: File | null;
  onFileSelected: (file: File | null) => void;
  onOpenTool: (slug: string, file?: File | null) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const UniversalDropZone: React.FC<Props> = ({
  tools,
  droppedFile,
  onFileSelected,
  onOpenTool,
}) => {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const ext = droppedFile?.name.split('.').pop()?.toLowerCase() || '';
  const matchingTools = droppedFile
    ? tools.filter((t) => t.accepts.includes(ext) || t.accepts.includes('*'))
    : [];

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`relative rounded-2xl border-2 border-dashed transition-all duration-200 p-5 md:p-6 ${
        dragging
          ? 'border-indigo-500 bg-indigo-50/80 scale-[1.01]'
          : 'border-slate-300 bg-white/80 hover:border-indigo-300'
      } shadow-sm backdrop-blur`}
    >
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFileSelected(f);
        }}
      />

      {!droppedFile ? (
        <div
          onClick={() => inputRef.current?.click()}
          className="flex flex-col sm:flex-row items-center justify-between gap-4 cursor-pointer"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-indigo-200">
              <FileUp className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-slate-900 text-base">Universal Drop Zone</h3>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <ShieldCheck className="w-3 h-3" /> 0 bytes uploaded
                </span>
              </div>
              <p className="text-sm text-slate-500 mt-0.5">
                Drop any <span className="font-medium text-slate-700">Image, PDF, JSON, CSV, Markdown, SVG, or ZIP</span> — PrismKit auto-detects the format and routes you to matching tools.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition shrink-0"
          >
            Choose File
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 bg-slate-50 rounded-xl px-4 py-3 border border-slate-200">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-indigo-100 text-indigo-700 font-mono text-xs font-bold flex items-center justify-center uppercase shrink-0">
                {ext || 'FILE'}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">{droppedFile.name}</p>
                <p className="text-xs text-slate-500">
                  {formatBytes(droppedFile.size)} · {droppedFile.type || 'application/octet-stream'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onFileSelected(null)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition"
              title="Clear file"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              {matchingTools.length} Recommended Tools for .{ext || 'file'}
            </div>
            <div className="flex flex-wrap gap-2">
              {matchingTools.map((tool) => (
                <button
                  key={tool.slug}
                  type="button"
                  onClick={() => onOpenTool(tool.slug, droppedFile)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 transition shadow-sm"
                >
                  {tool.name}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
