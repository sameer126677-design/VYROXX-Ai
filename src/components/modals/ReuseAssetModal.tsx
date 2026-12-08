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


// 4. REUSE ASSET IN PROJECT MODAL
interface ReuseAssetModalProps {
  asset: AssetRecord | null;
  projects: ProjectRecord[];
  onClose: () => void;
  onSelectProject: (projectId: string | 'new', asset: AssetRecord) => void;
}

export const ReuseAssetModal: React.FC<ReuseAssetModalProps> = ({
  asset,
  projects,
  onClose,
  onSelectProject,
}) => {
  if (!asset) return null;
  const activeProjects = projects.filter((p) => !p.deletedAt);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="relative w-full max-w-md rounded-2xl vyroxx-glass p-6 border border-cyan-300/35">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">Reuse Asset in Project</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-slate-300 mb-4">
          Select a project to attach{' '}
          <span className="text-cyan-300 font-semibold">{asset.name}</span> to its Creation
          Workspace:
        </p>

        <div className="space-y-2 max-h-60 overflow-y-auto mb-4 pr-1">
          <button
            type="button"
            onClick={() => onSelectProject('new', asset)}
            className="w-full p-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-left flex items-center justify-between text-xs font-medium text-cyan-200 cursor-pointer"
          >
            <span>+ Start a New Project with this Asset</span>
            <span>Create</span>
          </button>

          {activeProjects.map((proj) => (
            <button
              key={proj.id}
              type="button"
              onClick={() => onSelectProject(proj.id, asset)}
              className="w-full p-3 rounded-xl bg-slate-900/75 hover:bg-slate-800 border border-white/10 text-left flex items-center justify-between text-xs text-slate-200 cursor-pointer"
            >
              <div className="flex items-center gap-2.5 truncate">
                <FolderOpen className="w-4 h-4 text-cyan-400 shrink-0" />
                <span className="truncate font-medium">{proj.title}</span>
              </div>
              <span className="text-slate-400 shrink-0">{proj.lastModifiedLabel}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
