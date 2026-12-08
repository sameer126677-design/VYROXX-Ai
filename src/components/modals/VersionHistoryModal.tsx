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


// 5. VERSION HISTORY MODAL
interface VersionHistoryModalProps {
  isOpen: boolean;
  project: ProjectRecord;
  chatThread: ChatThreadRecord | null;
  onClose: () => void;
  onRestoreVersion: (index: number, version: ProjectVersion) => void;
}

export const VersionHistoryModal: React.FC<VersionHistoryModalProps> = ({
  isOpen,
  project,
  chatThread,
  onClose,
  onRestoreVersion,
}) => {
  if (!isOpen) return null;

  const versions = chatThread?.versions || [];
  const historyIndex = chatThread?.historyIndex ?? -1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="relative w-full max-w-lg rounded-2xl vyroxx-glass p-6 border border-cyan-300/35">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 min-w-0 pr-3">
            <History className="w-5 h-5 text-cyan-400 shrink-0" />
            <h3 className="text-lg font-semibold text-white truncate">
              Version History — {project.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {versions.length === 0 ? (
          <p className="text-xs text-slate-400 py-8 text-center">
            No saved versions yet for this project.
          </p>
        ) : (
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {versions.map((ver, idx) => {
              const isCurrent = idx === historyIndex;
              return (
                <div
                  key={idx}
                  className={`p-3.5 rounded-xl border flex items-center justify-between gap-4 ${
                    isCurrent
                      ? 'bg-cyan-500/15 border-cyan-400/50'
                      : 'bg-slate-900/75 border-white/10'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                      <span>Version {ver.version}</span>
                      <span>·</span>
                      <span className="text-slate-400 font-normal">{ver.timestamp}</span>
                      {isCurrent && (
                        <span className="text-emerald-300 font-medium">(Active)</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-200 mt-1 line-clamp-2">{ver.prompt}</p>
                  </div>

                  {!isCurrent && (
                    <button
                      type="button"
                      onClick={() => {
                        onRestoreVersion(idx, ver);
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-cyan-500/25 border border-cyan-400/30 text-xs font-medium text-cyan-200 shrink-0 cursor-pointer"
                    >
                      Restore
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
