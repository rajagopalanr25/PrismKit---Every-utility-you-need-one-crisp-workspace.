import React, { useEffect, useRef, useState } from 'react';
import { Download, Upload, Copy, Check, RefreshCw } from 'lucide-react';

interface ToolProps {
  initialFile?: File | null;
  onTrack?: (summary: string) => void;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// 1. Image Compressor & Converter
export const ImageCompressorTool: React.FC<ToolProps> = ({ initialFile, onTrack }) => {
  const [file, setFile] = useState<File | null>(initialFile || null);
  const [format, setFormat] = useState<'image/webp' | 'image/jpeg' | 'image/png'>('image/webp');
  const [quality, setQuality] = useState(0.82);
  const [maxWidth, setMaxWidth] = useState<number>(1920);
  const [outputUrl, setOutputUrl] = useState<string>('');
  const [outputSize, setOutputSize] = useState<number>(0);
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    if (initialFile) setFile(initialFile);
  }, [initialFile]);

  const processImage = () => {
    if (!file) return;
    const img = new Image();
    const srcUrl = URL.createObjectURL(file);
    img.onload = () => {
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      setDims({ w, h });
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob(
        (blob) => {
          if (!blob) return;
          if (outputUrl) URL.revokeObjectURL(outputUrl);
          setOutputUrl(URL.createObjectURL(blob));
          setOutputSize(blob.size);
          onTrack?.(`Compressed ${file.name} to ${(blob.size / 1024).toFixed(1)} KB`);
        },
        format,
        quality
      );
      URL.revokeObjectURL(srcUrl);
    };
    img.src = srcUrl;
  };

  useEffect(() => {
    if (file) processImage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, format, quality, maxWidth]);

  const ext = format.split('/')[1];

  return (
    <div className="space-y-6">
      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-xl p-6 cursor-pointer hover:border-indigo-400 bg-slate-50/70">
        <Upload className="w-6 h-6 text-indigo-600 mb-2" />
        <span className="text-sm font-medium text-slate-700">
          {file ? file.name : 'Drop or select an image (PNG, JPG, WebP)'}
        </span>
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
        />
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Output Format</label>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as typeof format)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value="image/webp">WebP (Smallest)</option>
            <option value="image/jpeg">JPEG</option>
            <option value="image/png">PNG (Lossless)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Quality ({Math.round(quality * 100)}%)
          </label>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={quality}
            onChange={(e) => setQuality(Number(e.target.value))}
            className="w-full accent-indigo-600"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Max Width (px)</label>
          <input
            type="number"
            min={100}
            max={8000}
            value={maxWidth}
            onChange={(e) => setMaxWidth(Number(e.target.value) || 1920)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
      </div>

      {outputUrl && file && (
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-slate-700">
              Original: <b>{(file.size / 1024).toFixed(1)} KB</b> → Output:{' '}
              <b className="text-emerald-700">{(outputSize / 1024).toFixed(1)} KB</b>{' '}
              ({Math.max(0, Math.round((1 - outputSize / file.size) * 100))}% smaller)
              {dims && <span className="ml-2 text-xs text-slate-500">({dims.w}×{dims.h}px)</span>}
            </div>
            <a
              href={outputUrl}
              download={`prismkit-${file.name.replace(/\.[^.]+$/, '')}.${ext}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
            >
              <Download className="w-4 h-4" /> Download .{ext}
            </a>
          </div>
          <img src={outputUrl} alt="Compressed preview" className="max-h-72 rounded-lg mx-auto border border-slate-200" />
        </div>
      )}
    </div>
  );
};

// 2. Image Filter & Cropper/Rotator
export const ImageFiltersTool: React.FC<ToolProps> = ({ initialFile, onTrack }) => {
  const [file, setFile] = useState<File | null>(initialFile || null);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [grayscale, setGrayscale] = useState(0);
  const [blur, setBlur] = useState(0);
  const [rotate, setRotate] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (initialFile) setFile(initialFile);
  }, [initialFile]);

  useEffect(() => {
    if (!file || !canvasRef.current) return;
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = canvasRef.current!;
      const rad = (rotate * Math.PI) / 180;
      const swap = rotate % 180 !== 0;
      canvas.width = swap ? img.height : img.width;
      canvas.height = swap ? img.width : img.height;
      const ctx = canvas.getContext('2d')!;
      ctx.save();
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) grayscale(${grayscale}%) blur(${blur}px)`;
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(rad);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
      ctx.restore();
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }, [file, brightness, contrast, saturate, grayscale, blur, rotate]);

  const exportImg = () => {
    canvasRef.current?.toBlob((blob) => {
      if (!blob) return;
      downloadBlob(blob, `edited-${file?.name || 'image.png'}`);
      onTrack?.('Exported filtered image');
    }, 'image/png');
  };

  return (
    <div className="space-y-5">
      <input
        type="file"
        accept="image/*"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
        className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-semibold hover:file:bg-indigo-100"
      />
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {[
          { label: `Brightness (${brightness}%)`, val: brightness, set: setBrightness, min: 30, max: 200 },
          { label: `Contrast (${contrast}%)`, val: contrast, set: setContrast, min: 30, max: 200 },
          { label: `Saturation (${saturate}%)`, val: saturate, set: setSaturate, min: 0, max: 200 },
          { label: `Grayscale (${grayscale}%)`, val: grayscale, set: setGrayscale, min: 0, max: 100 },
          { label: `Blur (${blur}px)`, val: blur, set: setBlur, min: 0, max: 20 },
        ].map((c) => (
          <div key={c.label}>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{c.label}</label>
            <input
              type="range"
              min={c.min}
              max={c.max}
              value={c.val}
              onChange={(e) => c.set(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>
        ))}
        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => setRotate((r) => (r + 90) % 360)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50 flex items-center gap-1"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Rotate 90° ({rotate}°)
          </button>
          <button
            type="button"
            onClick={() => {
              setBrightness(100);
              setContrast(100);
              setSaturate(100);
              setGrayscale(0);
              setBlur(0);
              setRotate(0);
            }}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50"
          >
            Reset
          </button>
        </div>
      </div>

      {file && (
        <div className="space-y-3">
          <canvas ref={canvasRef} className="max-h-80 max-w-full rounded-xl border border-slate-200 mx-auto bg-slate-100" />
          <button
            type="button"
            onClick={exportImg}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
          >
            <Download className="w-4 h-4" /> Export PNG
          </button>
        </div>
      )}
    </div>
  );
};

// 3. Image Color Picker & Palette Extractor
export const ImageColorPickerTool: React.FC<ToolProps> = ({ initialFile, onTrack }) => {
  const [file, setFile] = useState<File | null>(initialFile || null);
  const [picked, setPicked] = useState<string>('#6366f1');
  const [palette, setPalette] = useState<string[]>([]);
  const [copied, setCopied] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (initialFile) setFile(initialFile);
  }, [initialFile]);

  useEffect(() => {
    if (!file || !canvasRef.current) return;
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = canvasRef.current!;
      const scale = Math.min(1, 560 / img.width);
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      // Extract quantized palette
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const counts = new Map<string, number>();
      for (let i = 0; i < data.length; i += 4 * 12) {
        if (data[i + 3] < 128) continue;
        const r = Math.round(data[i] / 24) * 24;
        const g = Math.round(data[i + 1] / 24) * 24;
        const b = Math.round(data[i + 2] / 24) * 24;
        const hex = `#${[r, g, b].map((v) => Math.min(255, v).toString(16).padStart(2, '0')).join('')}`;
        counts.set(hex, (counts.get(hex) || 0) + 1);
      }
      const top = [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map((e) => e[0]);
      setPalette(top);
      onTrack?.('Extracted image color palette');
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }, [file, onTrack]);

  const pickPixel = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * canvas.width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * canvas.height);
    const p = canvas.getContext('2d')!.getImageData(x, y, 1, 1).data;
    const hex = `#${[p[0], p[1], p[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    setPicked(hex);
  };

  const copyHex = (hex: string) => {
    navigator.clipboard.writeText(hex);
    setCopied(hex);
    setTimeout(() => setCopied(null), 1200);
  };

  return (
    <div className="space-y-5">
      <input
        type="file"
        accept="image/*"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
        className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-semibold"
      />
      {file && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <p className="text-xs text-slate-500 mb-2">Click anywhere on the image to sample a pixel color:</p>
            <canvas
              ref={canvasRef}
              onClick={pickPixel}
              className="max-w-full rounded-xl border border-slate-200 cursor-crosshair"
            />
          </div>
          <div className="space-y-4">
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
              <div className="text-xs font-semibold text-slate-500 mb-2">Picked Color</div>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl border border-slate-300 shadow-inner" style={{ background: picked }} />
                <button
                  type="button"
                  onClick={() => copyHex(picked)}
                  className="font-mono text-sm font-bold text-slate-900 flex items-center gap-1.5"
                >
                  {picked} {copied === picked ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-400" />}
                </button>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-500 mb-2">Dominant Palette</div>
              <div className="grid grid-cols-2 gap-2">
                {palette.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => copyHex(hex)}
                    className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-left"
                  >
                    <span className="w-6 h-6 rounded-md border border-slate-200 shrink-0" style={{ background: hex }} />
                    <span className="font-mono text-xs text-slate-700">{copied === hex ? 'Copied!' : hex}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// 4. SVG to PNG/WebP Rasterizer
export const SvgToPngTool: React.FC<ToolProps> = ({ initialFile, onTrack }) => {
  const [svgCode, setSvgCode] = useState(
    '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 24 24" fill="none" stroke="#4f46e5" stroke-width="2"><polygon points="12 2 2 22 22 22 12 2"/></svg>'
  );
  const [scale, setScale] = useState(4);

  useEffect(() => {
    if (initialFile && initialFile.name.toLowerCase().endsWith('.svg')) {
      initialFile.text().then(setSvgCode);
    }
  }, [initialFile]);

  const exportPng = () => {
    const blob = new Blob([svgCode], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const w = (img.width || 128) * scale;
      const h = (img.height || 128) * scale;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob((pngBlob) => {
        if (pngBlob) downloadBlob(pngBlob, `prismkit-svg-${w}x${h}.png`);
        onTrack?.(`Rasterized SVG at ${scale}x`);
      }, 'image/png');
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="file"
          accept=".svg,image/svg+xml"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) f.text().then(setSvgCode);
          }}
          className="text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-semibold"
        />
        <div className="flex items-center gap-3">
          <label className="text-xs font-semibold text-slate-600">Scale:</label>
          <select
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
          >
            <option value={1}>1x</option>
            <option value={2}>2x</option>
            <option value={4}>4x</option>
            <option value={8}>8x</option>
          </select>
          <button
            type="button"
            onClick={exportPng}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
          >
            <Download className="w-4 h-4" /> Export PNG
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea
          value={svgCode}
          onChange={(e) => setSvgCode(e.target.value)}
          rows={10}
          className="w-full p-3 rounded-xl border border-slate-300 font-mono text-xs bg-slate-50"
        />
        <div
          className="rounded-xl border border-slate-200 bg-white flex items-center justify-center p-6 min-h-[220px]"
          dangerouslySetInnerHTML={{ __html: svgCode }}
        />
      </div>
    </div>
  );
};

// 5. Social Media Image & Caption Formatter
const SOCIAL_PRESETS = [
  { id: 'ig-square', label: 'Instagram Post (1080×1080)', w: 1080, h: 1080 },
  { id: 'ig-story', label: 'Instagram Story / Reels (1080×1920)', w: 1080, h: 1920 },
  { id: 'yt-thumb', label: 'YouTube Thumbnail (1280×720)', w: 1280, h: 720 },
  { id: 'x-post', label: 'X / Twitter Post (1200×675)', w: 1200, h: 675 },
  { id: 'li-banner', label: 'LinkedIn Banner (1584×396)', w: 1584, h: 396 },
];

export const SocialResizerTool: React.FC<ToolProps> = ({ initialFile, onTrack }) => {
  const [file, setFile] = useState<File | null>(initialFile || null);
  const [presetId, setPresetId] = useState('yt-thumb');
  const [caption, setCaption] = useState('Line 1\n\nLine 2 with clean spacing\n#prismkit #creator');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialFile) setFile(initialFile);
  }, [initialFile]);

  const preset = SOCIAL_PRESETS.find((p) => p.id === presetId) || SOCIAL_PRESETS[0];

  const exportPreset = () => {
    if (!file) return;
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = preset.w;
      canvas.height = preset.h;
      const ctx = canvas.getContext('2d')!;
      // Cover crop
      const ratio = Math.max(preset.w / img.width, preset.h / img.height);
      const nw = img.width * ratio;
      const nh = img.height * ratio;
      ctx.drawImage(img, (preset.w - nw) / 2, (preset.h - nh) / 2, nw, nh);
      canvas.toBlob((blob) => {
        if (blob) downloadBlob(blob, `${preset.id}-${file.name.replace(/\.[^.]+$/, '')}.jpg`);
        onTrack?.(`Resized image for ${preset.label}`);
      }, 'image/jpeg', 0.9);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const formattedCaption = caption.replace(/\n{2,}/g, '\n\u200B\n');

  return (
    <div className="space-y-6">
      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
        <h4 className="text-sm font-semibold text-slate-900">1. Social Image Smart Cropper</h4>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="text-sm text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-indigo-100 file:text-indigo-700 file:font-semibold"
          />
          <select
            value={presetId}
            onChange={(e) => setPresetId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            {SOCIAL_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!file}
            onClick={exportPreset}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium disabled:opacity-40"
          >
            <Download className="w-4 h-4" /> Export {preset.w}×{preset.h}
          </button>
        </div>
      </div>

      <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-slate-900">2. Instagram / LinkedIn Line-Break Formatter</h4>
          <span className="text-xs text-slate-500">{caption.length} characters</span>
        </div>
        <textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          rows={4}
          className="w-full p-3 rounded-xl border border-slate-300 text-sm"
        />
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(formattedCaption);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied with invisible line breaks!' : 'Copy Formatted Caption'}
        </button>
      </div>
    </div>
  );
};
