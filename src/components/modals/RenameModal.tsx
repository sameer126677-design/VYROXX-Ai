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


interface RenameModalProps {
  isOpen: boolean;
  title: string;
  initialValue: string;
  onClose: () => void;
  onSave: (newName: string) => void;
}

export const RenameModal: React.FC<RenameModalProps> = ({
  isOpen,
  title,
  initialValue,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(initialValue);

  useEffect(() => {
    setName(initialValue);
  }, [initialValue, isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="w-full max-w-sm rounded-2xl vyroxx-glass p-6 border border-cyan-300/35">
        <h3 className="text-lg font-semibold text-white mb-4">{title}</h3>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl vyroxx-input text-sm text-white mb-5"
          autoFocus
        />
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-medium text-slate-300 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (name.trim()) {
                onSave(name.trim());
                onClose();
              }
            }}
            className="px-5 py-2 rounded-xl vyroxx-btn-primary text-xs font-semibold cursor-pointer"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};
