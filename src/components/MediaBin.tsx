import React, { useRef } from 'react';
import { Camera, Film, Monitor, Plus, Radio, RefreshCw, Upload } from 'lucide-react';
import { MediaAsset } from '../types/studio';

interface MediaBinProps {
  assets: MediaAsset[];
  liveSourceMode: 'none' | 'camera' | 'screen';
  cameraFacing: 'environment' | 'user';
  liveError: string | null;
  onUploadFiles: (files: FileList) => void;
  onAddClipToTimeline: (asset: MediaAsset) => void;
  onToggleLiveCamera: () => void;
  onSwitchCameraFacing: () => void;
  onToggleScreenCapture: () => void;
  onSwitchLiveToAsset: (asset: MediaAsset) => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MediaBin: React.FC<MediaBinProps> = ({
  assets,
  liveSourceMode,
  cameraFacing,
  liveError,
  onUploadFiles,
  onAddClipToTimeline,
  onToggleLiveCamera,
  onSwitchCameraFacing,
  onToggleScreenCapture,
  onSwitchLiveToAsset,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUploadFiles(e.dataTransfer.files);
    }
  };

  return (
    <aside className="w-full lg:w-[272px] shrink-0 border-b lg:border-b-0 lg:border-r border-white/10 bg-[#101622] flex flex-col overflow-hidden">
      <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
        <h2 className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
          Media & Cameras
        </h2>
        <span className="font-mono text-[11px] tabular-nums text-slate-500">
          {assets.length} sources
        </span>
      </div>

      {/* Upload & Live Input Controls */}
      <div className="p-3 space-y-2.5 border-b border-white/10">
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
          }}
          className="border border-dashed border-slate-700 hover:border-amber-400/70 bg-[#141C2B] hover:bg-[#182234] rounded-md px-3 py-3 text-center cursor-pointer transition-colors"
        >
          <Upload className="w-4 h-4 text-amber-400 mx-auto mb-1" />
          <p className="text-xs font-medium text-slate-200">Import Match Video</p>
          <p className="text-[11px] text-slate-500 mt-0.5">MP4, WebM, MOV or drop file</p>
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onUploadFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggleLiveCamera}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              liveSourceMode === 'camera'
                ? 'bg-red-600 text-white'
                : 'bg-[#172030] hover:bg-[#1E2A3E] text-slate-200 border border-white/8'
            }`}
          >
            <Camera className="w-3.5 h-3.5 shrink-0" />
            {liveSourceMode === 'camera' ? 'Stop Cam' : 'Live Cam'}
          </button>

          <button
            type="button"
            onClick={onToggleScreenCapture}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              liveSourceMode === 'screen'
                ? 'bg-red-600 text-white'
                : 'bg-[#172030] hover:bg-[#1E2A3E] text-slate-200 border border-white/8'
            }`}
          >
            <Monitor className="w-3.5 h-3.5 shrink-0" />
            {liveSourceMode === 'screen' ? 'Stop Feed' : 'Stream Feed'}
          </button>
        </div>

        {liveSourceMode === 'camera' && (
          <button
            type="button"
            onClick={onSwitchCameraFacing}
            className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium bg-[#172030] hover:bg-[#1E2A3E] text-amber-300 border border-amber-400/25 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 shrink-0" />
            Switch to {cameraFacing === 'environment' ? 'Front' : 'Back'} Camera
          </button>
        )}

        {liveError && (
          <p className="text-[11px] leading-relaxed text-red-300 bg-red-950/50 border border-red-800/60 rounded px-2.5 py-2">
            {liveError}
          </p>
        )}
      </div>

      {/* Camera Feeds & Uploaded Clips */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {assets.map((asset) => {
          const thumb = asset.thumbnailUrl || asset.imageUrl;
          return (
            <div
              key={asset.id}
              className="group rounded-md border border-white/8 bg-[#141B29] hover:border-slate-600 transition-colors overflow-hidden"
            >
              <div className="relative h-24 w-full bg-[#0A0E16] overflow-hidden">
                {thumb ? (
                  <img
                    src={thumb}
                    alt={asset.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-emerald-950/60 text-slate-400">
                    <Film className="w-5 h-5 mb-1 text-emerald-400" />
                    <span className="text-[11px] font-medium">{asset.cameraLabel}</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between text-[11px]">
                  <span className="font-mono font-semibold text-amber-300 truncate">
                    {asset.cameraLabel}
                  </span>
                  <span className="font-mono tabular-nums text-slate-200">
                    {formatDuration(asset.duration)}
                  </span>
                </div>
              </div>

              <div className="px-2.5 py-2 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-200 truncate">
                  {asset.name}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    title="Cut live to this camera"
                    onClick={() => onSwitchLiveToAsset(asset)}
                    className="p-1.5 rounded bg-[#1B2537] hover:bg-emerald-600/80 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <Radio className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Append to timeline"
                    onClick={() => onAddClipToTimeline(asset)}
                    className="p-1.5 rounded bg-amber-400/15 hover:bg-amber-400 text-amber-300 hover:text-slate-950 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
};
