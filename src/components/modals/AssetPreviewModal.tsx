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


// 3. ASSET PREVIEW MODAL
interface AssetPreviewModalProps {
  asset: AssetRecord | null;
  onClose: () => void;
  onReuseInProject: (asset: AssetRecord) => void;
  onDownloadAsset: (asset: AssetRecord) => void;
}

export const AssetPreviewModal: React.FC<AssetPreviewModalProps> = ({
  asset,
  onClose,
  onReuseInProject,
  onDownloadAsset,
}) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!asset || !asset.storagePath) {
      setBlobUrl(null);
      return;
    }

    const needsBinary =
      asset.mimeType.startsWith('image/') ||
      asset.mimeType.startsWith('video/') ||
      asset.mimeType.startsWith('audio/');

    if (!needsBinary) {
      setBlobUrl(null);
      return;
    }

    let active = true;
    let createdUrl: string | null = null;
    setLoading(true);
    setLoadError(null);

    fetchAuthenticatedAssetBlobUrl(asset.storagePath)
      .then((url) => {
        createdUrl = url;
        if (active) setBlobUrl(url);
      })
      .catch((err) => {
        if (active) {
          setLoadError(err instanceof Error ? err.message : 'Unable to load asset file.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [asset]);

  if (!asset) return null;

  const isImage = asset.mimeType.startsWith('image/');
  const isVideo = asset.mimeType.startsWith('video/');
  const isAudio = asset.mimeType.startsWith('audio/');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="relative w-full max-w-2xl rounded-2xl vyroxx-glass p-6 border border-cyan-300/35">
        <div className="flex items-center justify-between mb-4">
          <div className="min-w-0 pr-4">
            <h3 className="text-xl font-semibold text-white truncate">{asset.name}</h3>
            <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
              <span>{asset.category}</span>
              <span>·</span>
              <span>{asset.source}</span>
              <span>·</span>
              <span className="font-mono-tabular">
                {asset.fileFormat} ({asset.fileSizeLabel})
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-xl overflow-hidden bg-slate-950 border border-white/10 mb-5 min-h-[220px] flex items-center justify-center">
          {loading ? (
            <div className="py-16 flex flex-col items-center gap-2 text-xs text-slate-400">
              <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
              <span>Loading encrypted user asset...</span>
            </div>
          ) : loadError ? (
            <div className="p-8 text-center text-xs text-rose-300 flex flex-col items-center gap-2">
              <AlertTriangle className="w-6 h-6 text-rose-400" />
              <span>{loadError}</span>
            </div>
          ) : isVideo && blobUrl ? (
            <video
              src={blobUrl}
              controls
              playsInline
              className="w-full max-h-[380px] object-contain bg-black"
            />
          ) : isAudio && blobUrl ? (
            <div className="w-full p-8 flex flex-col items-center gap-4">
              <div className="text-sm font-medium text-white">
                {asset.name}.{asset.fileFormat.toLowerCase()}
              </div>
              <audio src={blobUrl} controls className="w-full max-w-md" />
            </div>
          ) : isImage && blobUrl ? (
            <img
              src={blobUrl}
              alt={asset.name}
              referrerPolicy="no-referrer"
              className="w-full max-h-[380px] object-contain"
            />
          ) : asset.textPreview ? (
            <div className="w-full p-5 text-left font-mono text-xs text-cyan-200 bg-slate-950 max-h-72 overflow-y-auto">
              <pre className="whitespace-pre-wrap">{asset.textPreview}</pre>
            </div>
          ) : (
            <div className="p-10 flex flex-col items-center text-center gap-2 text-slate-400 text-xs">
              <FileText className="w-10 h-10 text-cyan-400/70" />
              <span>
                {asset.name}.{asset.fileFormat.toLowerCase()} ({asset.fileSizeLabel})
              </span>
              <span>Click Download Asset below to open this file locally.</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => onDownloadAsset(asset)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-xs font-medium text-slate-200 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Asset</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onReuseInProject(asset);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl vyroxx-btn-primary text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Reuse in Project</span>
          </button>
        </div>
      </div>
    </div>
  );
};
