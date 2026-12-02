import React from 'react';
import { ArrowLeft, Star, ShieldCheck } from 'lucide-react';
import type { ToolMeta } from '../types';
import {
  ImageCompressorTool,
  ImageFiltersTool,
  ImageColorPickerTool,
  SvgToPngTool,
  SocialResizerTool,
} from './ImageTools';
import { PdfMergerTool, PdfSplitterTool, PdfRotatorWatermarkTool } from './PdfTools';
import {
  JsonFormatterTool,
  RegexTesterTool,
  JwtDecoderTool,
  HashGeneratorTool,
  Base64CodecTool,
  UuidEpochTool,
} from './DeveloperTools';
import {
  WordCounterTool,
  MarkdownStudioTool,
  TextDiffTool,
  CsvJsonStudioTool,
} from './TextDataTools';
import {
  ColorContrastTool,
  CssGradientShadowTool,
  InvoiceBuilderTool,
  UnitAspectCalcTool,
  QrGeneratorTool,
  ZipStudioTool,
  PasswordGeneratorTool,
} from './DesignBusinessFilesTools';

interface Props {
  tool: ToolMeta;
  initialFile: File | null;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onBack: () => void;
  onTrack: (summary: string) => void;
}

export const ToolWorkspace: React.FC<Props> = ({
  tool,
  initialFile,
  isFavorite,
  onToggleFavorite,
  onBack,
  onTrack,
}) => {
  const renderTool = () => {
    switch (tool.slug) {
      case 'image-compressor':
        return <ImageCompressorTool initialFile={initialFile} onTrack={onTrack} />;
      case 'image-filters':
        return <ImageFiltersTool initialFile={initialFile} onTrack={onTrack} />;
      case 'image-color-picker':
        return <ImageColorPickerTool initialFile={initialFile} onTrack={onTrack} />;
      case 'svg-to-png':
        return <SvgToPngTool initialFile={initialFile} onTrack={onTrack} />;
      case 'social-resizer':
        return <SocialResizerTool initialFile={initialFile} onTrack={onTrack} />;
      case 'pdf-merger':
        return <PdfMergerTool initialFile={initialFile} onTrack={onTrack} />;
      case 'pdf-splitter':
        return <PdfSplitterTool initialFile={initialFile} onTrack={onTrack} />;
      case 'pdf-rotator-watermark':
        return <PdfRotatorWatermarkTool initialFile={initialFile} onTrack={onTrack} />;
      case 'json-formatter':
        return <JsonFormatterTool initialFile={initialFile} onTrack={onTrack} />;
      case 'regex-tester':
        return <RegexTesterTool initialFile={initialFile} onTrack={onTrack} />;
      case 'jwt-decoder':
        return <JwtDecoderTool initialFile={initialFile} onTrack={onTrack} />;
      case 'hash-generator':
        return <HashGeneratorTool initialFile={initialFile} onTrack={onTrack} />;
      case 'base64-codec':
        return <Base64CodecTool initialFile={initialFile} onTrack={onTrack} />;
      case 'uuid-epoch':
        return <UuidEpochTool onTrack={onTrack} />;
      case 'word-counter':
        return <WordCounterTool initialFile={initialFile} onTrack={onTrack} />;
      case 'markdown-studio':
        return <MarkdownStudioTool initialFile={initialFile} onTrack={onTrack} />;
      case 'text-diff':
        return <TextDiffTool onTrack={onTrack} />;
      case 'csv-json-studio':
        return <CsvJsonStudioTool initialFile={initialFile} onTrack={onTrack} />;
      case 'color-contrast':
        return <ColorContrastTool onTrack={onTrack} />;
      case 'css-gradient-shadow':
        return <CssGradientShadowTool onTrack={onTrack} />;
      case 'invoice-builder':
        return <InvoiceBuilderTool onTrack={onTrack} />;
      case 'unit-aspect-calc':
        return <UnitAspectCalcTool onTrack={onTrack} />;
      case 'qr-generator':
        return <QrGeneratorTool onTrack={onTrack} />;
      case 'zip-studio':
        return <ZipStudioTool initialFile={initialFile} onTrack={onTrack} />;
      case 'password-generator':
        return <PasswordGeneratorTool onTrack={onTrack} />;
      default:
        return <div className="text-sm text-slate-500">Tool not found.</div>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" /> All Tools
        </button>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5" /> Local Browser Processing
          </span>
          <button
            type="button"
            onClick={onToggleFavorite}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
              isFavorite
                ? 'bg-amber-50 border-amber-300 text-amber-700'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${isFavorite ? 'fill-amber-400 text-amber-500' : ''}`} />
            {isFavorite ? 'Favorited' : 'Favorite'}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-8 space-y-6">
        <div className="no-print border-b border-slate-100 pb-4">
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">{tool.category}</div>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">{tool.name}</h1>
          <p className="text-sm text-slate-500 mt-1">{tool.description}</p>
        </div>

        {renderTool()}
      </div>
    </div>
  );
};
