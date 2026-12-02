import React, { useEffect, useState } from 'react';
import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';
import { Download, Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react';

interface ToolProps {
  initialFile?: File | null;
  onTrack?: (summary: string) => void;
}

function downloadPdf(bytes: Uint8Array, filename: string) {
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// 1. PDF Merger
export const PdfMergerTool: React.FC<ToolProps> = ({ initialFile, onTrack }) => {
  const [files, setFiles] = useState<File[]>(initialFile ? [initialFile] : []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialFile && initialFile.name.toLowerCase().endsWith('.pdf')) {
      setFiles((prev) => (prev.some((f) => f.name === initialFile.name) ? prev : [initialFile, ...prev]));
    }
  }, [initialFile]);

  const move = (idx: number, dir: -1 | 1) => {
    const next = [...files];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setFiles(next);
  };

  const merge = async () => {
    if (files.length < 2) return;
    setBusy(true);
    setError('');
    try {
      const merged = await PDFDocument.create();
      for (const f of files) {
        const buf = await f.arrayBuffer();
        const doc = await PDFDocument.load(buf);
        const pages = await merged.copyPages(doc, doc.getPageIndices());
        pages.forEach((p) => merged.addPage(p));
      }
      const bytes = await merged.save();
      downloadPdf(bytes, 'prismkit-merged.pdf');
      onTrack?.(`Merged ${files.length} PDFs`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to merge PDFs');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-sm font-semibold cursor-pointer hover:bg-indigo-100">
        <Plus className="w-4 h-4" /> Add PDF Files
        <input
          type="file"
          accept=".pdf,application/pdf"
          multiple
          className="hidden"
          onChange={(e) => {
            const added = Array.from(e.target.files || []);
            setFiles((prev) => [...prev, ...added]);
          }}
        />
      </label>

      {files.length > 0 && (
        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden bg-white">
          {files.map((f, i) => (
            <div key={`${f.name}-${i}`} className="flex items-center justify-between px-4 py-3 text-sm">
              <div className="truncate">
                <span className="font-mono text-xs text-slate-400 mr-2">#{i + 1}</span>
                <span className="font-medium text-slate-800">{f.name}</span>
                <span className="text-xs text-slate-400 ml-2">({(f.size / 1024).toFixed(1)} KB)</span>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => move(i, -1)} className="p-1.5 text-slate-400 hover:text-slate-700">
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => move(i, 1)} className="p-1.5 text-slate-400 hover:text-slate-700">
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                  className="p-1.5 text-red-400 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {error && <div className="text-xs text-red-600 bg-red-50 p-3 rounded-lg">{error}</div>}

      <button
        type="button"
        disabled={files.length < 2 || busy}
        onClick={merge}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-40"
      >
        <Download className="w-4 h-4" />
        {busy ? 'Merging locally...' : `Merge ${files.length} PDFs`}
      </button>
    </div>
  );
};

// 2. PDF Splitter
export const PdfSplitterTool: React.FC<ToolProps> = ({ initialFile, onTrack }) => {
  const [file, setFile] = useState<File | null>(initialFile || null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [range, setRange] = useState('1-2');
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialFile && initialFile.name.toLowerCase().endsWith('.pdf')) setFile(initialFile);
  }, [initialFile]);

  useEffect(() => {
    if (!file) return;
    file.arrayBuffer().then(async (buf) => {
      try {
        const doc = await PDFDocument.load(buf);
        setPageCount(doc.getPageCount());
        setRange(`1-${Math.min(2, doc.getPageCount())}`);
        setError('');
      } catch {
        setError('Could not read PDF.');
      }
    });
  }, [file]);

  const extractRange = async () => {
    if (!file) return;
    setError('');
    try {
      const buf = await file.arrayBuffer();
      const src = await PDFDocument.load(buf);
      const indices: number[] = [];
      range.split(',').forEach((part) => {
        const trimmed = part.trim();
        if (trimmed.includes('-')) {
          const [a, b] = trimmed.split('-').map(Number);
          for (let p = a; p <= b; p++) if (p >= 1 && p <= src.getPageCount()) indices.push(p - 1);
        } else {
          const p = Number(trimmed);
          if (p >= 1 && p <= src.getPageCount()) indices.push(p - 1);
        }
      });
      if (indices.length === 0) throw new Error('No valid pages in range.');
      const out = await PDFDocument.create();
      const copied = await out.copyPages(src, indices);
      copied.forEach((p) => out.addPage(p));
      downloadPdf(await out.save(), `extracted-${file.name}`);
      onTrack?.(`Extracted ${indices.length} pages from ${file.name}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Split failed');
    }
  };

  return (
    <div className="space-y-4">
      <input
        type="file"
        accept=".pdf,application/pdf"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
        className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-semibold"
      />
      {pageCount > 0 && (
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <p className="text-sm text-slate-700">
            Loaded <b>{file?.name}</b> ({pageCount} pages)
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-semibold text-slate-600">Pages (e.g. 1-3, 5):</label>
            <input
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono bg-white"
            />
            <button
              type="button"
              onClick={extractRange}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
            >
              <Download className="w-4 h-4" /> Extract Pages
            </button>
          </div>
        </div>
      )}
      {error && <div className="text-xs text-red-600">{error}</div>}
    </div>
  );
};

// 3. PDF Rotator & Watermark
export const PdfRotatorWatermarkTool: React.FC<ToolProps> = ({ initialFile, onTrack }) => {
  const [file, setFile] = useState<File | null>(initialFile || null);
  const [rotation, setRotation] = useState(0);
  const [watermark, setWatermark] = useState('CONFIDENTIAL');

  useEffect(() => {
    if (initialFile && initialFile.name.toLowerCase().endsWith('.pdf')) setFile(initialFile);
  }, [initialFile]);

  const apply = async () => {
    if (!file) return;
    const buf = await file.arrayBuffer();
    const doc = await PDFDocument.load(buf);
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    for (const page of doc.getPages()) {
      if (rotation !== 0) {
        page.setRotation(degrees((page.getRotation().angle + rotation) % 360));
      }
      if (watermark.trim()) {
        const { width, height } = page.getSize();
        page.drawText(watermark.trim(), {
          x: width * 0.2,
          y: height * 0.45,
          size: 42,
          font,
          color: rgb(0.75, 0.15, 0.15),
          opacity: 0.25,
          rotate: degrees(35),
        });
      }
    }
    downloadPdf(await doc.save(), `stamped-${file.name}`);
    onTrack?.(`Stamped & rotated ${file.name}`);
  };

  return (
    <div className="space-y-4">
      <input
        type="file"
        accept=".pdf,application/pdf"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
        className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-semibold"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Rotate All Pages</label>
          <select
            value={rotation}
            onChange={(e) => setRotation(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value={0}>0° (No rotation)</option>
            <option value={90}>90° Clockwise</option>
            <option value={180}>180°</option>
            <option value={270}>270° Clockwise</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Diagonal Watermark Text</label>
          <input
            value={watermark}
            onChange={(e) => setWatermark(e.target.value)}
            placeholder="Optional watermark..."
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
      </div>
      <button
        type="button"
        disabled={!file}
        onClick={apply}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-40"
      >
        <Download className="w-4 h-4" /> Apply & Download PDF
      </button>
    </div>
  );
};
