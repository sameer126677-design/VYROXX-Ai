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


// 2. UPLOAD ASSET MODAL
interface UploadAssetModalProps {
  isOpen: boolean;
  uid: string;
  onClose: () => void;
  onUploadComplete?: () => void;
}

export const UploadAssetModal: React.FC<UploadAssetModalProps> = ({
  isOpen,
  uid,
  onClose,
  onUploadComplete,
}) => {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [categoryOverride, setCategoryOverride] = useState<AssetCategory | 'Auto'>('Auto');
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'failed'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedFiles([]);
      setUploadStatus('idle');
      setProgress(0);
      setErrorMsg(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    setSelectedFiles(Array.from(e.target.files));
    setUploadStatus('idle');
    setErrorMsg(null);
  };

  const detectCategory = (file: File): AssetCategory => {
    if (categoryOverride !== 'Auto') return categoryOverride;
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(ext)) return 'Images';
    if (['mp4', 'webm', 'mov'].includes(ext)) return 'Videos';
    if (['mp3', 'wav', 'ogg'].includes(ext)) return 'Audio';
    return 'Other Files';
  };

  const handleStartUpload = async () => {
    if (selectedFiles.length === 0) return;
    setUploadStatus('uploading');
    setErrorMsg(null);
    setProgress(5);

    try {
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        if (file.size > MAX_UPLOAD_BYTES) {
          throw new Error(`"${file.name}" exceeds the 20 MB file upload limit.`);
        }
        const bytes = new Uint8Array(await file.arrayBuffer());
        const validation = validateUploadBytes(
          file.name,
          file.type || 'application/octet-stream',
          bytes
        );
        if (!validation.ok) {
          throw new Error(`"${file.name}" rejected: ${validation.error}`);
        }

        const cat = detectCategory(file);
        const ext = (file.name.split('.').pop() || 'FILE').toUpperCase().slice(0, 20);
        const sizeKB = Math.max(1, Math.round(file.size / 1024));
        const sizeLabel =
          sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;

        let textPreview: string | null = null;
        if (
          file.type.includes('json') ||
          file.type.startsWith('text/') ||
          ext === 'JSON' ||
          ext === 'TXT'
        ) {
          try {
            const rawText = await file.text();
            textPreview = rawText.slice(0, 18000);
          } catch {
            textPreview = null;
          }
        }

        const uploaded = await uploadAssetBinary(file);

        await createAssetRecord(uid, {
          name: file.name.replace(/\.[^/.]+$/, '').slice(0, 160) || file.name,
          category: cat,
          mimeType: file.type || 'application/octet-stream',
          fileFormat: ext,
          fileSizeBytes: uploaded.fileSizeBytes,
          fileSizeLabel: sizeLabel,
          source: 'Uploaded',
          storagePath: uploaded.storagePath,
          associatedProjectId: null,
          favorited: false,
          textPreview,
        });

        setProgress(Math.round(((i + 1) / selectedFiles.length) * 100));
      }

      onUploadComplete?.();
      onClose();
    } catch (err) {
      setErrorMsg(getReadableErrorMessage(err, 'Asset upload failed.'));
      setUploadStatus('failed');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="relative w-full max-w-md rounded-2xl vyroxx-glass p-6 border border-cyan-300/35">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold text-white">Upload Assets</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".png,.jpg,.jpeg,.webp,.svg,.mp4,.webm,.mov,.mp3,.wav,.ogg,.json,.txt,.pdf,.glb,.gltf"
          onChange={handleFilesSelected}
          className="hidden"
        />

        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-cyan-400/35 hover:border-cyan-400/70 rounded-2xl p-7 text-center bg-slate-900/50 cursor-pointer transition-colors mb-4"
        >
          <Upload className="w-8 h-8 text-cyan-400 mx-auto mb-2" />
          <div className="text-sm font-medium text-white">
            Click to select files from your device
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Supports PNG, JPG, WebP, SVG, MP4, WebM, MOV, MP3, WAV, JSON, TXT, PDF, GLB, GLTF (max 20 MB)
          </div>
        </div>

        {selectedFiles.length > 0 && (
          <div className="mb-4 max-h-32 overflow-y-auto space-y-1.5 pr-1">
            {selectedFiles.map((f, i) => (
              <div
                key={i}
                className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-900/80 border border-white/10 text-xs text-slate-200"
              >
                <span className="truncate max-w-[240px]">{f.name}</span>
                <span className="text-slate-400 font-mono-tabular">
                  {Math.max(1, Math.round(f.size / 1024))} KB
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between gap-3 mb-4">
          <label className="text-xs text-slate-300">Category Assignment</label>
          <select
            value={categoryOverride}
            disabled={uploadStatus === 'uploading'}
            onChange={(e) => setCategoryOverride(e.target.value as AssetCategory | 'Auto')}
            className="px-3 py-1.5 rounded-xl vyroxx-input text-xs text-white"
          >
            <option value="Auto" className="bg-slate-900">
              Auto-detect by file type
            </option>
            <option value="Characters" className="bg-slate-900">
              Characters
            </option>
            <option value="Backgrounds" className="bg-slate-900">
              Backgrounds
            </option>
            <option value="Props" className="bg-slate-900">
              Props
            </option>
            <option value="Images" className="bg-slate-900">
              Images
            </option>
            <option value="Videos" className="bg-slate-900">
              Videos
            </option>
            <option value="Audio" className="bg-slate-900">
              Audio
            </option>
            <option value="Other Files" className="bg-slate-900">
              Other Files
            </option>
          </select>
        </div>

        {uploadStatus === 'uploading' && (
          <div className="mb-4 space-y-1.5">
            <div className="flex justify-between text-xs text-cyan-300 font-mono-tabular">
              <span>Uploading {selectedFiles.length} file(s)...</span>
              <span>{progress}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-cyan-400 transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {uploadStatus === 'failed' && errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-rose-950/70 border border-rose-500/45 flex items-center justify-between gap-2 text-xs text-rose-200">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="truncate">{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={handleStartUpload}
              className="px-2.5 py-1 rounded bg-rose-500/30 text-white font-medium cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={selectedFiles.length === 0 || uploadStatus === 'uploading'}
            onClick={handleStartUpload}
            className="px-5 py-2 rounded-xl vyroxx-btn-primary text-xs font-semibold disabled:opacity-45 cursor-pointer inline-flex items-center gap-2"
          >
            {uploadStatus === 'uploading' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Upload to Library</span>
          </button>
        </div>
      </div>
    </div>
  );
};
