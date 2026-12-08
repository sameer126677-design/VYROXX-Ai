import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  ChevronUp,
  ChevronDown,
  Upload,
  CheckCircle2,
  Download,
  RefreshCw,
  AlertTriangle,
  FolderOpen,
  History,
  FileText,
  Loader2,
  Info,
} from 'lucide-react';
import {
  AppSettings,
  AssetCategory,
  AssetRecord,
  ChatThreadRecord,
  ExportConfig,
  ProjectRecord,
  ProjectVersion,
} from '../../types';
import { AnimationScenePlan } from '../../shared/sceneSchema';
import { VyroxxVLogo } from '../BrandLogo';
import { exportRenderedAnimation, ExportResult } from '../../engine/videoExporter';
import { fetchAuthenticatedAssetBlobUrl, uploadAssetBinary } from '../../lib/apiClient';
import { createAssetRecord, getReadableErrorMessage } from '../../lib/firestoreService';
import { MAX_UPLOAD_BYTES, validateUploadBytes } from '../../shared/uploadValidation';


function sanitizeFileSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'vyroxx_animation'
  );
}

// 1. EXPORT DIALOG
interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultProjectName: string;
  scenePlan: AnimationScenePlan;
  settings: AppSettings;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  defaultProjectName,
  scenePlan,
  settings,
}) => {
  const [config, setConfig] = useState<ExportConfig>({
    fileName: sanitizeFileSlug(defaultProjectName),
    format: settings.defaultExportFormat || 'WebM',
    resolutionPreset: 'Custom',
    width: scenePlan.width || settings.defaultWidth || 1280,
    height: scenePlan.height || settings.defaultHeight || 720,
    fpsPreset:
      settings.defaultFps === 'custom'
        ? 'Custom'
        : ((settings.defaultFps as '24' | '30' | '60') || '30'),
    customFps: settings.customDefaultFps || 30,
    quality: settings.defaultExportQuality || 'High',
    includeAudio: false,
    background: settings.defaultBackground || 'Original',
  });

  const [showAdditional, setShowAdditional] = useState(true);
  const [exportState, setExportState] = useState<'idle' | 'rendering' | 'completed' | 'failed'>('idle');
  const [progress, setProgress] = useState(0);
  const [stageLabel, setStageLabel] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (isOpen) {
      setConfig((prev) => ({
        ...prev,
        fileName: sanitizeFileSlug(defaultProjectName),
        width: scenePlan.width || prev.width,
        height: scenePlan.height || prev.height,
        fpsPreset:
          scenePlan.fps === 24 || scenePlan.fps === 30 || scenePlan.fps === 60
            ? (String(scenePlan.fps) as '24' | '30' | '60')
            : 'Custom',
        customFps: scenePlan.fps || 30,
      }));
      setExportState('idle');
      setProgress(0);
      setStageLabel('');
      setErrorMsg(null);
      setExportResult(null);
    } else {
      abortControllerRef.current?.abort();
    }
  }, [isOpen, defaultProjectName, scenePlan]);

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  if (!isOpen) return null;

  const handleResolutionPreset = (preset: ExportConfig['resolutionPreset']) => {
    let width = config.width;
    let height = config.height;
    if (preset === '720p') {
      width = 1280;
      height = 720;
    } else if (preset === '1080p') {
      width = 1920;
      height = 1080;
    } else if (preset === '1440p') {
      width = 2560;
      height = 1440;
    } else if (preset === '4K') {
      width = 3840;
      height = 2160;
    }
    setConfig((p) => ({ ...p, resolutionPreset: preset, width, height }));
  };

  const handleStartExport = async () => {
    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(null);
    }
    setExportResult(null);
    setErrorMsg(null);
    setProgress(2);
    setStageLabel('Initializing canvas renderer...');
    setExportState('rendering');

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const result = await exportRenderedAnimation(
        scenePlan,
        config,
        (pct, label) => {
          setProgress(pct);
          setStageLabel(label);
        },
        controller.signal
      );
      const url = URL.createObjectURL(result.blob);
      setExportResult(result);
      setDownloadUrl(url);
      setExportState('completed');
    } catch (err) {
      if (controller.signal.aborted) {
        setExportState('idle');
        return;
      }
      setErrorMsg(err instanceof Error ? err.message : 'Animation export failed.');
      setExportState('failed');
    }
  };

  const handleCancelRender = () => {
    abortControllerRef.current?.abort();
    setExportState('idle');
  };

  const handleTriggerDownload = () => {
    if (!downloadUrl || !exportResult) return;
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `${sanitizeFileSlug(config.fileName)}.${exportResult.actualExtension}`;
    a.click();
  };

  const transparentSupported = config.format === 'WebM' || config.format === 'GIF';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto">
      <div className="relative w-full max-w-[440px] rounded-3xl vyroxx-glass p-7 border border-cyan-400/35 shadow-[0_0_60px_rgba(34,211,238,0.22)]">
        <button
          type="button"
          onClick={() => {
            abortControllerRef.current?.abort();
            onClose();
          }}
          className="absolute top-5 right-5 text-slate-400 hover:text-white cursor-pointer"
          title="Close Export Dialog"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center mb-5">
          <VyroxxVLogo size={46} className="mb-2" />
          <h2 className="text-2xl sm:text-3xl font-normal text-slate-100 tracking-wide">
            Export Settings
          </h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              File Name
            </label>
            <input
              type="text"
              value={config.fileName}
              disabled={exportState === 'rendering'}
              onChange={(e) => setConfig((p) => ({ ...p, fileName: e.target.value }))}
              className="w-full px-4 py-2.5 rounded-xl vyroxx-input border-cyan-400/75 text-sm text-white shadow-[0_0_14px_rgba(56,189,248,0.22)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Format
              </label>
              <div className="flex items-center p-1 rounded-xl bg-slate-900/85 border border-white/10">
                {(['WebM', 'MP4', 'GIF'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    disabled={exportState === 'rendering'}
                    onClick={() =>
                      setConfig((p) => ({
                        ...p,
                        format: fmt,
                        background: fmt === 'MP4' ? 'Original' : p.background,
                      }))
                    }
                    className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      config.format === fmt
                        ? 'bg-cyan-400 text-slate-950 font-semibold shadow-[0_0_12px_rgba(34,211,238,0.5)]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Resolution Preset
              </label>
              <select
                value={config.resolutionPreset}
                disabled={exportState === 'rendering'}
                onChange={(e) =>
                  handleResolutionPreset(e.target.value as ExportConfig['resolutionPreset'])
                }
                className="w-full px-3 py-2 rounded-xl vyroxx-input text-xs sm:text-sm text-white cursor-pointer"
              >
                <option value="720p" className="bg-slate-900">
                  720p (1280×720)
                </option>
                <option value="1080p" className="bg-slate-900">
                  1080p (1920×1080)
                </option>
                <option value="1440p" className="bg-slate-900">
                  1440p (2560×1440)
                </option>
                <option value="4K" className="bg-slate-900">
                  4K (3840×2160)
                </option>
                <option value="Custom" className="bg-slate-900">
                  Custom Width × Height
                </option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs sm:text-sm text-slate-300">Custom Dimensions</span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={128}
                max={3840}
                disabled={exportState === 'rendering'}
                value={config.width}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    resolutionPreset: 'Custom',
                    width: Math.max(128, Math.min(3840, Number(e.target.value) || 1280)),
                  }))
                }
                className="w-20 px-2.5 py-2 rounded-xl vyroxx-input text-xs sm:text-sm text-center font-mono-tabular"
              />
              <span className="text-xs text-slate-400">x</span>
              <input
                type="number"
                min={128}
                max={2160}
                disabled={exportState === 'rendering'}
                value={config.height}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    resolutionPreset: 'Custom',
                    height: Math.max(128, Math.min(2160, Number(e.target.value) || 720)),
                  }))
                }
                className="w-20 px-2.5 py-2 rounded-xl vyroxx-input text-xs sm:text-sm text-center font-mono-tabular"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-xs sm:text-sm text-slate-300">FPS</span>
            <div className="flex items-center gap-2 w-60">
              <select
                value={config.fpsPreset}
                disabled={exportState === 'rendering'}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    fpsPreset: e.target.value as ExportConfig['fpsPreset'],
                  }))
                }
                className="flex-1 px-3.5 py-2 rounded-xl vyroxx-input text-xs sm:text-sm text-white font-mono-tabular cursor-pointer"
              >
                <option value="24" className="bg-slate-900">
                  24
                </option>
                <option value="30" className="bg-slate-900">
                  30
                </option>
                <option value="60" className="bg-slate-900">
                  60
                </option>
                <option value="Custom" className="bg-slate-900">
                  Custom FPS
                </option>
              </select>
              {config.fpsPreset === 'Custom' && (
                <input
                  type="number"
                  min={12}
                  max={60}
                  disabled={exportState === 'rendering'}
                  value={config.customFps}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      customFps: Math.max(12, Math.min(60, Number(e.target.value) || 30)),
                    }))
                  }
                  className="w-16 px-2 py-2 rounded-xl vyroxx-input text-xs font-mono-tabular text-center"
                />
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-xs sm:text-sm text-slate-300">Quality</span>
            <div className="w-60 flex items-center p-1 rounded-xl bg-slate-900/90 border border-white/10">
              {(['Standard', 'High', 'Maximum'] as const).map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={exportState === 'rendering'}
                  onClick={() => setConfig((p) => ({ ...p, quality: q }))}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    config.quality === q
                      ? 'bg-cyan-400 text-slate-950 font-semibold shadow-[0_0_14px_rgba(34,211,238,0.55)]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900/65 border border-white/15 p-4 space-y-3.5">
            <button
              type="button"
              onClick={() => setShowAdditional((v) => !v)}
              className="w-full flex items-center justify-between text-xs sm:text-sm font-medium text-slate-200 cursor-pointer"
            >
              <span>Additional Settings</span>
              {showAdditional ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {showAdditional && (
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs sm:text-sm text-slate-300">Background</span>
                  <div className="flex items-center p-1 rounded-xl bg-slate-950/80 border border-white/10">
                    <button
                      type="button"
                      disabled={exportState === 'rendering'}
                      onClick={() => setConfig((p) => ({ ...p, background: 'Original' }))}
                      className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        config.background === 'Original'
                          ? 'bg-slate-700 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Original
                    </button>
                    <button
                      type="button"
                      disabled={!transparentSupported || exportState === 'rendering'}
                      onClick={() =>
                        setConfig((p) => ({ ...p, background: 'Transparent' }))
                      }
                      title={
                        transparentSupported
                          ? 'Transparent alpha channel'
                          : 'Switch to WebM or GIF for Transparent Background'
                      }
                      className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 ${
                        config.background === 'Transparent'
                          ? 'bg-slate-700 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Transparent
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {exportState === 'rendering' && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs text-slate-300 font-mono-tabular">
                <span className="truncate pr-2">{stageLabel || 'Rendering frames...'}</span>
                <span className="shrink-0">{progress}%</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-sky-300 rounded-full shadow-[0_0_12px_rgba(34,211,238,0.8)] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {exportState === 'failed' && errorMsg && (
            <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/45 flex items-start gap-2.5 text-xs text-rose-200">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {exportState === 'completed' && exportResult ? (
            <div className="space-y-3 pt-1">
              <div className="p-3.5 rounded-xl bg-emerald-950/65 border border-emerald-400/45 flex items-start gap-2.5 text-xs text-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white">
                    Render Complete ({sanitizeFileSlug(config.fileName)}.{exportResult.actualExtension})
                  </div>
                  <div className="text-emerald-200/80 mt-0.5">
                    {(exportResult.blob.size / 1024).toFixed(0)} KB · {config.width}×{config.height}
                  </div>
                </div>
              </div>

              {exportResult.note && (
                <div className="p-3 rounded-xl bg-slate-900/80 border border-cyan-400/25 flex items-start gap-2 text-[11px] text-slate-300 leading-relaxed">
                  <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  <span>{exportResult.note}</span>
                </div>
              )}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleTriggerDownload}
                  className="flex-1 py-3 rounded-xl vyroxx-btn-primary text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Save .{exportResult.actualExtension.toUpperCase()} File</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExportState('idle')}
                  className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
                >
                  Adjust
                </button>
              </div>
            </div>
          ) : exportState === 'rendering' ? (
            <button
              type="button"
              onClick={handleCancelRender}
              className="w-full py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-sm font-semibold text-slate-200 cursor-pointer"
            >
              Cancel Rendering
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStartExport}
              className="w-full py-3.5 rounded-xl vyroxx-btn-primary text-sm sm:text-base font-semibold cursor-pointer"
            >
              Export Animation
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
