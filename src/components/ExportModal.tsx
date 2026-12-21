import React from 'react';
import { Camera, Download, Film, X } from 'lucide-react';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  totalDuration: number;
  isRenderingExport: boolean;
  exportProgress: number; // 0..100
  exportedVideoUrl: string | null;
  exportResolution: '720p' | '1080p';
  onChangeResolution: (res: '720p' | '1080p') => void;
  onStartTimelineExport: () => void;
  onCancelTimelineExport: () => void;
  onSnapshotPng: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  totalDuration,
  isRenderingExport,
  exportProgress,
  exportedVideoUrl,
  exportResolution,
  onChangeResolution,
  onStartTimelineExport,
  onCancelTimelineExport,
  onSnapshotPng,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-lg border border-white/12 bg-[#111724] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-white tracking-wide">
            Export Broadcast Package
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Resolution Selector */}
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Output Resolution
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(['720p', '1080p'] as const).map((res) => (
                <button
                  key={res}
                  type="button"
                  disabled={isRenderingExport}
                  onClick={() => onChangeResolution(res)}
                  className={`py-2 px-3 rounded text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                    exportResolution === res
                      ? 'bg-amber-400/15 border-amber-400 text-amber-300'
                      : 'bg-[#172030] border-white/8 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {res === '720p' ? '1280×720 HD' : '1920×1080 Full HD'}
                </button>
              ))}
            </div>
          </div>

          {/* Export Summary */}
          <div className="rounded bg-[#0B0F17] border border-white/8 p-3.5 text-xs text-slate-300 space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-400">Timeline Length</span>
              <span className="font-mono tabular-nums text-white">
                {totalDuration.toFixed(1)} seconds
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Baked Overlays</span>
              <span className="text-emerald-300">Scorebug, LUTs, Ball Arcs, SFX</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Format</span>
              <span className="font-mono text-slate-200">WebM (VP9 / VP8 + Opus)</span>
            </div>
          </div>

          {/* Rendering Progress */}
          {isRenderingExport && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-amber-300 font-medium">
                  Rendering Broadcast Feed...
                </span>
                <span className="font-mono tabular-nums text-white">
                  {Math.round(exportProgress)}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  style={{ width: `${exportProgress}%` }}
                  className="h-full bg-amber-400 transition-all duration-150"
                />
              </div>
            </div>
          )}

          {/* Download Ready Box */}
          {exportedVideoUrl && !isRenderingExport && (
            <div className="rounded border border-emerald-500/35 bg-emerald-950/30 p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-emerald-300">
                  Broadcast Video Ready
                </p>
                <p className="text-[11px] text-slate-400">
                  Includes live scorebug, grading & audio mix.
                </p>
              </div>
              <a
                href={exportedVideoUrl}
                download={`CreaseCut_Broadcast_${Date.now()}.webm`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Save File
              </a>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col gap-2">
            {isRenderingExport ? (
              <button
                type="button"
                onClick={onCancelTimelineExport}
                className="w-full py-2.5 px-4 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
              >
                Cancel Export
              </button>
            ) : (
              <button
                type="button"
                onClick={onStartTimelineExport}
                className="w-full py-2.5 px-4 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Film className="w-4 h-4" />
                Render & Export Full Video
              </button>
            )}

            <button
              type="button"
              onClick={onSnapshotPng}
              className="w-full py-2 px-4 rounded bg-[#182234] hover:bg-[#22304A] border border-white/10 text-slate-200 text-xs font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              Download Current Frame (PNG)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
