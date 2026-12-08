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


interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  description,
  confirmLabel,
  onClose,
  onConfirm,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="w-full max-w-sm rounded-2xl vyroxx-glass p-6 border border-rose-500/35">
        <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
        <p className="text-xs sm:text-sm text-slate-300 mb-6 leading-relaxed">{description}</p>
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
              onConfirm();
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
