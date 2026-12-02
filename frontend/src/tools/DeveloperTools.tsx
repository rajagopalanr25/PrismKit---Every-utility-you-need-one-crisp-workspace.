import React, { useEffect, useState } from 'react';
import { Copy, Check, Share2, Sparkles } from 'lucide-react';
import { api } from '../api';

interface ToolProps {
  initialFile?: File | null;
  onTrack?: (summary: string) => void;
}

function CopyBtn({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard.writeText(text);
        setOk(true);
        setTimeout(() => setOk(false), 1200);
      }}
      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
    >
      {ok ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
      {ok ? 'Copied' : label}
    </button>
  );
}

// 1. JSON Formatter & Validator
export const JsonFormatterTool: React.FC<ToolProps> = ({ initialFile, onTrack }) => {
  const [input, setInput] = useState('{\n  "app": "PrismKit",\n  "privacy": "100% local",\n  "tools": ["json", "pdf", "images"]\n}');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [shareUrl, setShareUrl] = useState('');

  useEffect(() => {
    if (initialFile) initialFile.text().then(setInput);
  }, [initialFile]);

  const format = (spaces: number | 0, sortKeys = false) => {
    try {
      let parsed = JSON.parse(input);
      if (sortKeys && typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        parsed = Object.fromEntries(Object.keys(parsed).sort().map((k) => [k, parsed[k]]));
      }
      setOutput(JSON.stringify(parsed, null, spaces));
      setError('');
      onTrack?.(spaces === 0 ? 'Minified JSON' : 'Formatted JSON');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid JSON');
    }
  };

  const share = async () => {
    const content = output || input;
    const res = await api.createShare('json-formatter', 'JSON Snippet', content, 'json');
    setShareUrl(`${window.location.origin}/?share=${res.id}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => format(2)} className="px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700">
          Format (2 spaces)
        </button>
        <button type="button" onClick={() => format(2, true)} className="px-3.5 py-2 rounded-lg bg-slate-800 text-white text-xs font-semibold hover:bg-slate-700">
          Format & Sort Keys
        </button>
        <button type="button" onClick={() => format(0)} className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50">
          Minify
        </button>
        <button type="button" onClick={share} className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100">
          <Share2 className="w-3.5 h-3.5" /> Share Link
        </button>
        {(output || input) && <CopyBtn text={output || input} />}
      </div>

      {shareUrl && (
        <div className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-2 rounded-lg flex items-center justify-between">
          <span>Shareable link created: <b className="font-mono">{shareUrl}</b></span>
          <CopyBtn text={shareUrl} label="Copy URL" />
        </div>
      )}

      {error && <div className="text-xs text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-lg font-mono">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={12}
          placeholder="Paste JSON here..."
          className="w-full p-3 rounded-xl border border-slate-300 font-mono text-xs bg-white"
        />
        <textarea
          readOnly
          value={output}
          rows={12}
          placeholder="Formatted output..."
          className="w-full p-3 rounded-xl border border-slate-200 font-mono text-xs bg-slate-50"
        />
      </div>
    </div>
  );
};

// 2. Regex Tester
export const RegexTesterTool: React.FC<ToolProps> = ({ initialFile, onTrack }) => {
  const [pattern, setPattern] = useState('\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Z|a-z]{2,}\\b');
  const [flags, setFlags] = useState('g');
  const [text, setText] = useState('Contact us at support@prismkit.app or hello@example.org for details.');

  useEffect(() => {
    if (initialFile) initialFile.text().then(setText);
  }, [initialFile]);

  let matches: RegExpMatchArray[] = [];
  let regexError = '';
  try {
    const safeFlags = flags.includes('g') ? flags : `${flags}g`;
    const re = new RegExp(pattern, safeFlags);
    matches = [...text.matchAll(re)];
  } catch (e) {
    regexError = e instanceof Error ? e.message : 'Invalid RegExp';
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="sm:col-span-3">
          <label className="block text-xs font-semibold text-slate-600 mb-1">Regular Expression</label>
          <input
            value={pattern}
            onChange={(e) => {
              setPattern(e.target.value);
              onTrack?.('Tested regex pattern');
            }}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Flags</label>
          <input
            value={flags}
            onChange={(e) => setFlags(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm"
          />
        </div>
      </div>

      {regexError && <div className="text-xs text-red-600 bg-red-50 p-2 rounded-lg font-mono">{regexError}</div>}

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={5}
        className="w-full p-3 rounded-xl border border-slate-300 font-mono text-xs"
      />

      <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
        <div className="text-xs font-semibold text-slate-600 mb-2">
          Matches Found: <span className="text-indigo-600">{matches.length}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {matches.map((m, i) => (
            <span key={i} className="px-2.5 py-1 rounded-md bg-indigo-100 text-indigo-800 font-mono text-xs">
              {m[0]} <span className="opacity-60">@{m.index}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

// 3. JWT Decoder
export const JwtDecoderTool: React.FC<ToolProps> = ({ onTrack }) => {
  const [token, setToken] = useState(
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IlByaXNtS2l0IFVzZXIiLCJpYXQiOjE3MzAwMDAwMDB9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
  );

  const decodePart = (part: string) => {
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(b64)
        .split('')
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join('')
    );
    return JSON.stringify(JSON.parse(json), null, 2);
  };

  let header = '';
  let payload = '';
  let error = '';
  try {
    const parts = token.trim().split('.');
    if (parts.length < 2) throw new Error('JWT must have at least 2 dot-separated segments.');
    header = decodePart(parts[0]);
    payload = decodePart(parts[1]);
  } catch (e) {
    error = e instanceof Error ? e.message : 'Invalid JWT';
  }

  return (
    <div className="space-y-4">
      <textarea
        value={token}
        onChange={(e) => {
          setToken(e.target.value);
          onTrack?.('Decoded JWT');
        }}
        rows={4}
        placeholder="Paste JWT token..."
        className="w-full p-3 rounded-xl border border-slate-300 font-mono text-xs"
      />
      {error ? (
        <div className="text-xs text-red-600 bg-red-50 p-3 rounded-lg">{error}</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-slate-600">HEADER</span>
              <CopyBtn text={header} />
            </div>
            <pre className="p-3 rounded-xl bg-slate-900 text-rose-300 font-mono text-xs overflow-auto">{header}</pre>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-slate-600">PAYLOAD</span>
              <CopyBtn text={payload} />
            </div>
            <pre className="p-3 rounded-xl bg-slate-900 text-indigo-300 font-mono text-xs overflow-auto">{payload}</pre>
          </div>
        </div>
      )}
    </div>
  );
};

// 4. Hash & Crypto Digest
export const HashGeneratorTool: React.FC<ToolProps> = ({ initialFile, onTrack }) => {
  const [text, setText] = useState('PrismKit local Web Crypto');
  const [hashes, setHashes] = useState<Record<string, string>>({});

  const compute = async (data: ArrayBuffer) => {
    const algos = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];
    const entries = await Promise.all(
      algos.map(async (alg) => {
        const buf = await crypto.subtle.digest(alg, data);
        const hex = Array.from(new Uint8Array(buf))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
        return [alg, hex] as const;
      })
    );
    setHashes(Object.fromEntries(entries));
  };

  useEffect(() => {
    if (initialFile) {
      initialFile.arrayBuffer().then((buf) => {
        compute(buf);
        onTrack?.(`Hashed file ${initialFile.name}`);
      });
    } else {
      compute(new TextEncoder().encode(text).buffer as ArrayBuffer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, initialFile]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-semibold text-slate-600">Type text or drop any file to hash locally:</span>
        <input
          type="file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) f.arrayBuffer().then((b) => compute(b));
          }}
          className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-semibold"
        />
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        className="w-full p-3 rounded-xl border border-slate-300 font-mono text-xs"
      />
      <div className="space-y-2">
        {Object.entries(hashes).map(([alg, hex]) => (
          <div key={alg} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-slate-500">{alg}</div>
              <div className="font-mono text-xs text-slate-800 break-all">{hex}</div>
            </div>
            <CopyBtn text={hex} />
          </div>
        ))}
      </div>
    </div>
  );
};

// 5. Base64 & URL Codec
export const Base64CodecTool: React.FC<ToolProps> = ({ initialFile, onTrack }) => {
  const [input, setInput] = useState('Hello PrismKit!');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialFile) {
      const reader = new FileReader();
      reader.onload = () => setOutput(String(reader.result || ''));
      reader.readAsDataURL(initialFile);
    }
  }, [initialFile]);

  const run = (fn: () => string, label: string) => {
    try {
      setOutput(fn());
      setError('');
      onTrack?.(label);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Conversion error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => run(() => btoa(unescape(encodeURIComponent(input))), 'Base64 Encode')} className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold">
          Base64 Encode
        </button>
        <button type="button" onClick={() => run(() => decodeURIComponent(escape(atob(input.trim()))), 'Base64 Decode')} className="px-3 py-2 rounded-lg bg-slate-800 text-white text-xs font-semibold">
          Base64 Decode
        </button>
        <button type="button" onClick={() => run(() => encodeURIComponent(input), 'URL Encode')} className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold">
          URL Encode
        </button>
        <button type="button" onClick={() => run(() => decodeURIComponent(input), 'URL Decode')} className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold">
          URL Decode
        </button>
        {output && <CopyBtn text={output} />}
      </div>
      {error && <div className="text-xs text-red-600 bg-red-50 p-2 rounded-lg">{error}</div>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={8} className="w-full p-3 rounded-xl border border-slate-300 font-mono text-xs" />
        <textarea readOnly value={output} rows={8} className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs" />
      </div>
    </div>
  );
};

// 6. UUID & Epoch Timestamp Studio
export const UuidEpochTool: React.FC<ToolProps> = ({ onTrack }) => {
  const [uuids, setUuids] = useState<string[]>(() => Array.from({ length: 5 }, () => crypto.randomUUID()));
  const [epoch, setEpoch] = useState(() => Math.floor(Date.now() / 1000).toString());

  const regen = () => {
    setUuids(Array.from({ length: 5 }, () => crypto.randomUUID()));
    onTrack?.('Generated 5 UUIDs');
  };

  const numEpoch = Number(epoch);
  const ms = epoch.length > 11 ? numEpoch : numEpoch * 1000;
  const dateValid = !Number.isNaN(ms) && epoch.trim() !== '';
  const dateObj = dateValid ? new Date(ms) : null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-slate-900">UUID v4 Generator</h4>
          <button type="button" onClick={regen} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" /> Generate 5
          </button>
        </div>
        <div className="space-y-2">
          {uuids.map((u) => (
            <div key={u} className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-slate-200">
              <span className="font-mono text-xs text-slate-800">{u}</span>
              <CopyBtn text={u} />
            </div>
          ))}
        </div>
      </div>

      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
        <h4 className="text-sm font-semibold text-slate-900">Unix Epoch Converter</h4>
        <div className="flex gap-2">
          <input
            value={epoch}
            onChange={(e) => setEpoch(e.target.value)}
            className="flex-1 px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm bg-white"
          />
          <button
            type="button"
            onClick={() => setEpoch(Math.floor(Date.now() / 1000).toString())}
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
          >
            Now
          </button>
        </div>
        {dateObj && !Number.isNaN(dateObj.getTime()) ? (
          <div className="space-y-2 text-xs bg-white p-3 rounded-lg border border-slate-200 font-mono">
            <div><span className="text-slate-400">ISO 8601:</span> {dateObj.toISOString()}</div>
            <div><span className="text-slate-400">Local:</span> {dateObj.toLocaleString()}</div>
            <div><span className="text-slate-400">UTC:</span> {dateObj.toUTCString()}</div>
          </div>
        ) : (
          <div className="text-xs text-red-600">Enter a valid Unix timestamp in seconds or milliseconds.</div>
        )}
      </div>
    </div>
  );
};
