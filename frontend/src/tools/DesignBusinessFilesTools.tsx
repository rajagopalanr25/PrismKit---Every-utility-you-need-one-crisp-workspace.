import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import JSZip from 'jszip';
import { Copy, Check, Download, Plus, Trash2, Printer, RefreshCw } from 'lucide-react';

interface ToolProps {
  initialFile?: File | null;
  onTrack?: (summary: string) => void;
}

// 1. WCAG Color Contrast & Palette
function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function luminance({ r, g, b }: { r: number; g: number; b: number }) {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

export const ColorContrastTool: React.FC<ToolProps> = () => {
  const [fg, setFg] = useState('#1e1b4b');
  const [bg, setBg] = useState('#eef2ff');

  const l1 = luminance(hexToRgb(fg));
  const l2 = luminance(hexToRgb(bg));
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500">Foreground Text</div>
            <input value={fg} onChange={(e) => setFg(e.target.value)} className="font-mono text-sm font-bold bg-transparent outline-none mt-1" />
          </div>
          <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="w-12 h-10 rounded-lg cursor-pointer" />
        </div>
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500">Background</div>
            <input value={bg} onChange={(e) => setBg(e.target.value)} className="font-mono text-sm font-bold bg-transparent outline-none mt-1" />
          </div>
          <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="w-12 h-10 rounded-lg cursor-pointer" />
        </div>
      </div>

      <div className="rounded-2xl p-8 border border-slate-200 text-center space-y-2" style={{ background: bg, color: fg }}>
        <div className="text-3xl font-extrabold">{ratio.toFixed(2)} : 1</div>
        <div className="text-sm font-medium">Sample UI Heading — The quick brown fox jumps over the lazy dog.</div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'AA Normal (4.5:1)', pass: ratio >= 4.5 },
          { label: 'AA Large (3:1)', pass: ratio >= 3 },
          { label: 'AAA Normal (7:1)', pass: ratio >= 7 },
          { label: 'AAA Large (4.5:1)', pass: ratio >= 4.5 },
        ].map((b) => (
          <div key={b.label} className={`p-3 rounded-xl border text-center text-xs font-bold ${b.pass ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
            {b.label}: {b.pass ? 'PASS' : 'FAIL'}
          </div>
        ))}
      </div>
    </div>
  );
};

// 2. CSS Gradient & Shadow Studio
export const CssGradientShadowTool: React.FC<ToolProps> = () => {
  const [c1, setC1] = useState('#6366f1');
  const [c2, setC2] = useState('#ec4899');
  const [angle, setAngle] = useState(135);
  const [blur, setBlur] = useState(32);
  const [copied, setCopied] = useState(false);

  const css = `background: linear-gradient(${angle}deg, ${c1}, ${c2});\nbox-shadow: 0 18px ${blur}px -8px rgba(79, 70, 229, 0.35);`;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Start Color</label>
          <input type="color" value={c1} onChange={(e) => setC1(e.target.value)} className="w-full h-10 rounded-lg cursor-pointer" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">End Color</label>
          <input type="color" value={c2} onChange={(e) => setC2(e.target.value)} className="w-full h-10 rounded-lg cursor-pointer" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Angle ({angle}°)</label>
          <input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full accent-indigo-600" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Shadow Blur ({blur}px)</label>
          <input type="range" min={0} max={64} value={blur} onChange={(e) => setBlur(Number(e.target.value))} className="w-full accent-indigo-600" />
        </div>
      </div>

      <div
        className="h-44 rounded-2xl flex items-center justify-center text-white font-bold text-lg"
        style={{
          background: `linear-gradient(${angle}deg, ${c1}, ${c2})`,
          boxShadow: `0 18px ${blur}px -8px rgba(79, 70, 229, 0.35)`,
        }}
      >
        PrismKit Gradient Preview
      </div>

      <div className="relative">
        <pre className="p-4 rounded-xl bg-slate-900 text-indigo-200 font-mono text-xs">{css}</pre>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(css);
            setCopied(true);
            setTimeout(() => setCopied(false), 1200);
          }}
          className="absolute top-3 right-3 px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Copy CSS'}
        </button>
      </div>
    </div>
  );
};

// 3. Invoice & Receipt Builder
export const InvoiceBuilderTool: React.FC<ToolProps> = ({ onTrack }) => {
  const [from, setFrom] = useState('PrismKit Studio LLC');
  const [to, setTo] = useState('Acme Corp');
  const [invoiceNo, setInvoiceNo] = useState('INV-2026-001');
  const [taxRate, setTaxRate] = useState(10);
  const [items, setItems] = useState([
    { desc: 'Product Design Sprint', qty: 1, price: 1200 },
    { desc: 'Frontend Architecture', qty: 2, price: 650 },
  ]);

  const subtotal = items.reduce((s, it) => s + it.qty * it.price, 0);
  const tax = subtotal * (taxRate / 100);
  const total = subtotal + tax;

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap justify-between items-center gap-3">
        <span className="text-xs text-slate-500">Edit fields below and click Print / Save PDF:</span>
        <button
          type="button"
          onClick={() => {
            onTrack?.(`Printed invoice ${invoiceNo}`);
            window.print();
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
        >
          <Printer className="w-4 h-4" /> Print / Save PDF
        </button>
      </div>

      <div className="print-only bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-wrap justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="text-xs font-bold uppercase text-slate-400">From</div>
            <input value={from} onChange={(e) => setFrom(e.target.value)} className="text-lg font-bold text-slate-900 outline-none border-b border-transparent focus:border-indigo-400" />
          </div>
          <div className="text-right">
            <div className="text-xs font-bold uppercase text-slate-400">Invoice #</div>
            <input value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} className="text-right font-mono font-bold text-slate-900 outline-none" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="text-xs font-bold uppercase text-slate-400">Bill To</div>
            <input value={to} onChange={(e) => setTo(e.target.value)} className="text-sm font-semibold text-slate-800 outline-none border-b border-slate-200 py-1 w-full" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase text-slate-400">Tax Rate (%)</div>
            <input type="number" value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value) || 0)} className="text-sm font-semibold text-slate-800 outline-none border-b border-slate-200 py-1 w-24" />
          </div>
        </div>

        <div className="space-y-2">
          {items.map((it, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-center">
              <input
                value={it.desc}
                onChange={(e) => setItems(items.map((x, i) => (i === idx ? { ...x, desc: e.target.value } : x)))}
                className="col-span-6 px-2.5 py-1.5 rounded-lg border border-slate-200 text-sm"
              />
              <input
                type="number"
                value={it.qty}
                onChange={(e) => setItems(items.map((x, i) => (i === idx ? { ...x, qty: Number(e.target.value) || 0 } : x)))}
                className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-200 text-sm"
              />
              <input
                type="number"
                value={it.price}
                onChange={(e) => setItems(items.map((x, i) => (i === idx ? { ...x, price: Number(e.target.value) || 0 } : x)))}
                className="col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-200 text-sm"
              />
              <button
                type="button"
                onClick={() => setItems(items.filter((_, i) => i !== idx))}
                className="no-print col-span-1 text-rose-500 flex justify-center"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setItems([...items, { desc: 'New Line Item', qty: 1, price: 100 }])}
            className="no-print inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 mt-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Line Item
          </button>
        </div>

        <div className="border-t border-slate-200 pt-4 flex flex-col items-end text-sm space-y-1">
          <div>Subtotal: <b>${subtotal.toFixed(2)}</b></div>
          <div>Tax ({taxRate}%): <b>${tax.toFixed(2)}</b></div>
          <div className="text-lg font-extrabold text-indigo-700">Total: ${total.toFixed(2)}</div>
        </div>
      </div>
    </div>
  );
};

// 4. Unit & Aspect Ratio Calculator
export const UnitAspectCalcTool: React.FC<ToolProps> = () => {
  const [px, setPx] = useState(16);
  const [bytes, setBytes] = useState(1048576);
  const [w, setW] = useState(1920);
  const [h, setH] = useState(1080);

  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const d = w > 0 && h > 0 ? gcd(w, h) : 1;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
        <h4 className="text-sm font-bold text-slate-900">PX ↔ REM (16px base)</h4>
        <input type="number" value={px} onChange={(e) => setPx(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm" />
        <div className="text-xs font-mono text-indigo-700">{(px / 16).toFixed(4)} rem</div>
      </div>
      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
        <h4 className="text-sm font-bold text-slate-900">Bytes Converter</h4>
        <input type="number" value={bytes} onChange={(e) => setBytes(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm" />
        <div className="text-xs font-mono text-indigo-700">
          {(bytes / 1024).toFixed(2)} KB · {(bytes / (1024 * 1024)).toFixed(3)} MB
        </div>
      </div>
      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
        <h4 className="text-sm font-bold text-slate-900">Aspect Ratio</h4>
        <div className="flex gap-2">
          <input type="number" value={w} onChange={(e) => setW(Number(e.target.value) || 1)} className="w-1/2 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm" />
          <input type="number" value={h} onChange={(e) => setH(Number(e.target.value) || 1)} className="w-1/2 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm" />
        </div>
        <div className="text-xs font-mono text-indigo-700">Ratio: {w / d}:{h / d}</div>
      </div>
    </div>
  );
};

// 5. QR Code Studio
export const QrGeneratorTool: React.FC<ToolProps> = ({ onTrack }) => {
  const [text, setText] = useState('https://prismkit.app');
  const [dark, setDark] = useState('#1e1b4b');
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    if (!text.trim()) return;
    QRCode.toDataURL(text, { width: 320, margin: 2, color: { dark, light: '#ffffff' } })
      .then(setDataUrl)
      .catch(() => {});
  }, [text, dark]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">URL or Text</label>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} className="w-full p-3 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">QR Foreground Color</label>
          <input type="color" value={dark} onChange={(e) => setDark(e.target.value)} className="w-20 h-10 rounded-lg cursor-pointer" />
        </div>
        {dataUrl && (
          <a
            href={dataUrl}
            download="prismkit-qr.png"
            onClick={() => onTrack?.('Downloaded QR code')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold"
          >
            <Download className="w-4 h-4" /> Download PNG
          </a>
        )}
      </div>
      <div className="flex justify-center p-6 rounded-2xl bg-slate-50 border border-slate-200">
        {dataUrl && <img src={dataUrl} alt="QR Code" className="w-56 h-56 rounded-xl shadow-sm" />}
      </div>
    </div>
  );
};

// 6. ZIP Archiver & Extractor
export const ZipStudioTool: React.FC<ToolProps> = ({ initialFile, onTrack }) => {
  const [filesToZip, setFilesToZip] = useState<File[]>([]);
  const [zipEntries, setZipEntries] = useState<{ name: string; dir: boolean }[]>([]);

  useEffect(() => {
    if (initialFile) {
      if (initialFile.name.toLowerCase().endsWith('.zip')) {
        JSZip.loadAsync(initialFile).then((z) => {
          setZipEntries(Object.values(z.files).map((f) => ({ name: f.name, dir: f.dir })));
        });
      } else {
        setFilesToZip([initialFile]);
      }
    }
  }, [initialFile]);

  const createZip = async () => {
    if (filesToZip.length === 0) return;
    const zip = new JSZip();
    filesToZip.forEach((f) => zip.file(f.name, f));
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'prismkit-archive.zip';
    a.click();
    URL.revokeObjectURL(url);
    onTrack?.(`Created ZIP with ${filesToZip.length} files`);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
        <h4 className="text-sm font-bold text-slate-900">Create ZIP Archive</h4>
        <input
          type="file"
          multiple
          onChange={(e) => setFilesToZip(Array.from(e.target.files || []))}
          className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-indigo-100 file:text-indigo-700 file:font-semibold"
        />
        <div className="text-xs text-slate-600">{filesToZip.length} file(s) selected</div>
        <button
          type="button"
          disabled={filesToZip.length === 0}
          onClick={createZip}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold disabled:opacity-40"
        >
          <Download className="w-4 h-4" /> Download .zip
        </button>
      </div>

      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
        <h4 className="text-sm font-bold text-slate-900">Inspect ZIP Contents</h4>
        <input
          type="file"
          accept=".zip,application/zip"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              JSZip.loadAsync(f).then((z) => {
                setZipEntries(Object.values(z.files).map((entry) => ({ name: entry.name, dir: entry.dir })));
                onTrack?.(`Inspected ${f.name}`);
              });
            }
          }}
          className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-indigo-100 file:text-indigo-700 file:font-semibold"
        />
        {zipEntries.length > 0 && (
          <ul className="max-h-40 overflow-y-auto text-xs font-mono bg-white p-3 rounded-lg border border-slate-200 space-y-1">
            {zipEntries.map((e) => (
              <li key={e.name}>{e.dir ? '📁 ' : '📄 '}{e.name}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

// 7. Password & Passphrase Generator
export const PasswordGeneratorTool: React.FC<ToolProps> = ({ onTrack }) => {
  const [length, setLength] = useState(18);
  const [symbols, setSymbols] = useState(true);
  const [pw, setPw] = useState('');
  const [copied, setCopied] = useState(false);

  const generate = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789' + (symbols ? '!@#$%^&*_-+=' : '');
    const arr = new Uint32Array(length);
    crypto.getRandomValues(arr);
    const out = Array.from(arr, (n) => chars[n % chars.length]).join('');
    setPw(out);
    onTrack?.(`Generated ${length}-char password`);
  };

  useEffect(() => {
    generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [length, symbols]);

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-slate-900 text-emerald-300 font-mono text-lg flex items-center justify-between gap-3">
        <span className="break-all">{pw}</span>
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={generate} className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(pw);
              setCopied(true);
              setTimeout(() => setCopied(false), 1200);
            }}
            className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-sans font-semibold flex items-center gap-1"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-6">
        <label className="text-xs font-semibold text-slate-700 flex items-center gap-3">
          Length ({length}):
          <input type="range" min={8} max={48} value={length} onChange={(e) => setLength(Number(e.target.value))} className="accent-indigo-600" />
        </label>
        <label className="text-xs font-semibold text-slate-700 flex items-center gap-2">
          <input type="checkbox" checked={symbols} onChange={(e) => setSymbols(e.target.checked)} className="accent-indigo-600" />
          Include Symbols
        </label>
      </div>
    </div>
  );
};
