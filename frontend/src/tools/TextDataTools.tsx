import React, { useEffect, useState } from 'react';
import { Copy, Check, Download } from 'lucide-react';

interface ToolProps {
  initialFile?: File | null;
  onTrack?: (summary: string) => void;
}

// 1. Word Counter & Text Case Studio
export const WordCounterTool: React.FC<ToolProps> = ({ initialFile, onTrack }) => {
  const [text, setText] = useState('PrismKit runs 100% locally in your browser.\nNo servers, no waiting, just fast utilities.');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialFile) initialFile.text().then(setText);
  }, [initialFile]);

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const chars = text.length;
  const charsNoSpace = text.replace(/\s/g, '').length;
  const lines = text ? text.split(/\r?\n/).length : 0;
  const readMins = Math.max(1, Math.ceil(words / 200));

  const transform = (fn: (s: string) => string, label: string) => {
    setText(fn(text));
    onTrack?.(label);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Words', val: words },
          { label: 'Characters', val: chars },
          { label: 'No Spaces', val: charsNoSpace },
          { label: 'Lines', val: lines },
          { label: 'Read Time', val: `${readMins} min` },
        ].map((s) => (
          <div key={s.label} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
            <div className="text-xl font-bold text-slate-900">{s.val}</div>
            <div className="text-[11px] font-medium text-slate-500 uppercase">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => transform((s) => s.toUpperCase(), 'UPPERCASE')} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50">
          UPPERCASE
        </button>
        <button type="button" onClick={() => transform((s) => s.toLowerCase(), 'lowercase')} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50">
          lowercase
        </button>
        <button
          type="button"
          onClick={() => transform((s) => s.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase()), 'Title Case')}
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50"
        >
          Title Case
        </button>
        <button
          type="button"
          onClick={() => transform((s) => [...new Set(s.split(/\r?\n/))].join('\n'), 'Deduplicate lines')}
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50"
        >
          Deduplicate Lines
        </button>
        <button
          type="button"
          onClick={() => transform((s) => s.split(/\r?\n/).sort().join('\n'), 'Sort lines')}
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50"
        >
          Sort Lines A-Z
        </button>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1200);
          }}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={10}
        className="w-full p-4 rounded-xl border border-slate-300 text-sm"
      />
    </div>
  );
};

// 2. Markdown Live Editor & HTML Export
function simpleMarkdownToHtml(md: string): string {
  return md
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/^### (.*$)/gim, '<h3 class="text-base font-bold mt-3 mb-1">$1</h3>')
    .replace(/^## (.*$)/gim, '<h2 class="text-lg font-bold mt-4 mb-1.5">$1</h2>')
    .replace(/^# (.*$)/gim, '<h1 class="text-2xl font-extrabold mt-4 mb-2">$1</h1>')
    .replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/gim, '<em>$1</em>')
    .replace(/`([^`]+)`/gim, '<code class="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-xs">$1</code>')
    .replace(/^\- (.*$)/gim, '<li class="ml-5 list-disc">$1</li>')
    .replace(/\n/g, '<br />');
}

export const MarkdownStudioTool: React.FC<ToolProps> = ({ initialFile, onTrack }) => {
  const [md, setMd] = useState('# PrismKit Markdown Studio\n\nWrite **bold**, *italic*, or `inline code` with instant preview.\n\n- Zero server round-trips\n- Export clean HTML');

  useEffect(() => {
    if (initialFile) initialFile.text().then(setMd);
  }, [initialFile]);

  const html = simpleMarkdownToHtml(md);

  const exportHtml = () => {
    const doc = `<!doctype html><html><body style="font-family:system-ui;max-width:720px;margin:40px auto;line-height:1.6">${html}</body></html>`;
    const blob = new Blob([doc], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'prismkit-document.html';
    a.click();
    URL.revokeObjectURL(url);
    onTrack?.('Exported Markdown as HTML');
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button type="button" onClick={exportHtml} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold">
          <Download className="w-3.5 h-3.5" /> Export HTML
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea value={md} onChange={(e) => setMd(e.target.value)} rows={12} className="w-full p-4 rounded-xl border border-slate-300 font-mono text-xs" />
        <div className="p-4 rounded-xl border border-slate-200 bg-white prose-sm overflow-auto" dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </div>
  );
};

// 3. Text & Code Diff Checker
export const TextDiffTool: React.FC<ToolProps> = () => {
  const [left, setLeft] = useState('name: PrismKit\nversion: 1.0\nmode: local');
  const [right, setRight] = useState('name: PrismKit\nversion: 2.0\nmode: local\nprivacy: strict');

  const leftLines = left.split(/\r?\n/);
  const rightLines = right.split(/\r?\n/);
  const max = Math.max(leftLines.length, rightLines.length);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea value={left} onChange={(e) => setLeft(e.target.value)} rows={7} className="w-full p-3 rounded-xl border border-slate-300 font-mono text-xs" placeholder="Original text..." />
        <textarea value={right} onChange={(e) => setRight(e.target.value)} rows={7} className="w-full p-3 rounded-xl border border-slate-300 font-mono text-xs" placeholder="Modified text..." />
      </div>
      <div className="rounded-xl border border-slate-200 overflow-hidden font-mono text-xs bg-white">
        {Array.from({ length: max }).map((_, i) => {
          const a = leftLines[i];
          const b = rightLines[i];
          if (a === b) {
            return (
              <div key={i} className="px-3 py-1 text-slate-600 border-b border-slate-100">
                <span className="text-slate-300 mr-3">{i + 1}</span>
                {a}
              </div>
            );
          }
          return (
            <div key={i} className="border-b border-slate-100">
              {a !== undefined && (
                <div className="px-3 py-1 bg-rose-50 text-rose-800">
                  <span className="mr-3">-</span>
                  {a}
                </div>
              )}
              {b !== undefined && (
                <div className="px-3 py-1 bg-emerald-50 text-emerald-800">
                  <span className="mr-3">+</span>
                  {b}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// 4. CSV <-> JSON Studio & Data Profiler
export const CsvJsonStudioTool: React.FC<ToolProps> = ({ initialFile, onTrack }) => {
  const [input, setInput] = useState('name,category,runs\nImage Compressor,images,1420\nPDF Merger,pdf,1890\nJSON Formatter,developer,2340');
  const [output, setOutput] = useState('');
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialFile) initialFile.text().then(setInput);
  }, [initialFile]);

  const csvToJson = () => {
    try {
      const lines = input.trim().split(/\r?\n/);
      if (lines.length < 2) throw new Error('Need header row and at least 1 data row.');
      const headers = lines[0].split(',').map((h) => h.trim());
      const parsed = lines.slice(1).map((line) => {
        const vals = line.split(',');
        return Object.fromEntries(headers.map((h, i) => [h, (vals[i] ?? '').trim()]));
      });
      setRows(parsed);
      setOutput(JSON.stringify(parsed, null, 2));
      setError('');
      onTrack?.(`Converted ${parsed.length} CSV rows to JSON`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'CSV parse error');
    }
  };

  const jsonToCsv = () => {
    try {
      const parsed = JSON.parse(input);
      if (!Array.isArray(parsed) || parsed.length === 0) throw new Error('Input must be a non-empty JSON array.');
      const headers = Object.keys(parsed[0]);
      const csv = [
        headers.join(','),
        ...parsed.map((r) => headers.map((h) => String(r[h] ?? '')).join(',')),
      ].join('\n');
      setRows(parsed);
      setOutput(csv);
      setError('');
      onTrack?.(`Converted ${parsed.length} JSON objects to CSV`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'JSON parse error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={csvToJson} className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold">
          CSV → JSON
        </button>
        <button type="button" onClick={jsonToCsv} className="px-4 py-2 rounded-lg bg-slate-800 text-white text-xs font-semibold">
          JSON → CSV
        </button>
      </div>
      {error && <div className="text-xs text-red-600 bg-red-50 p-2 rounded-lg">{error}</div>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={8} className="w-full p-3 rounded-xl border border-slate-300 font-mono text-xs" />
        <textarea readOnly value={output} rows={8} className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs" />
      </div>
      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                {Object.keys(rows[0]).map((h) => (
                  <th key={h} className="px-3 py-2 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {rows.slice(0, 10).map((r, idx) => (
                <tr key={idx}>
                  {Object.keys(rows[0]).map((h) => (
                    <td key={h} className="px-3 py-2 text-slate-700">{String(r[h] ?? '')}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
