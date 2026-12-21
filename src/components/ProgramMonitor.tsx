import React, { useRef, useState } from 'react';
import {
  Camera,
  Circle,
  Crosshair,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Square,
} from 'lucide-react';

interface ProgramMonitorProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  isPlaying: boolean;
  currentTime: number;
  totalDuration: number;
  playbackSpeed: number;
  replayActive: boolean;
  isRecording: boolean;
  recordingSeconds: number;
  drawArcMode: boolean;
  liveSourceMode: 'none' | 'camera' | 'screen';
  activeCameraLabel: string;
  onTogglePlay: () => void;
  onSeekRelative: (delta: number) => void;
  onSpeedChange: (speed: number) => void;
  onTriggerInstantReplay: () => void;
  onSnapshotPng: () => void;
  onToggleRecording: () => void;
  onToggleDrawArcMode: () => void;
  onAddBallArc: (startX: number, startY: number, endX: number, endY: number) => void;
}

const SPEED_OPTIONS = [0.25, 0.5, 1, 1.5, 2];

function formatTimecode(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const f = Math.floor((sec % 1) * 30);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(f).padStart(2, '0')}`;
}

export const ProgramMonitor: React.FC<ProgramMonitorProps> = ({
  canvasRef,
  isPlaying,
  currentTime,
  totalDuration,
  playbackSpeed,
  replayActive,
  isRecording,
  recordingSeconds,
  drawArcMode,
  liveSourceMode,
  activeCameraLabel,
  onTogglePlay,
  onSeekRelative,
  onSpeedChange,
  onTriggerInstantReplay,
  onSnapshotPng,
  onToggleRecording,
  onToggleDrawArcMode,
  onAddBallArc,
}) => {
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{ x: number; y: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const getNormalizedCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  return (
    <section className="flex-1 min-w-0 flex flex-col bg-[#0B0F17] overflow-hidden">
      {/* Monitor Context Header */}
      <div className="px-4 py-2 border-b border-white/10 bg-[#0E131E] flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-slate-400 truncate">
          <span className="font-semibold text-slate-200">Program Output</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-amber-400">
            {liveSourceMode !== 'none' ? `LIVE ${liveSourceMode.toUpperCase()}` : activeCameraLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span>1280×720 60fps</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isRecording && (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-red-400 tabular-nums">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              REC {formatTimecode(recordingSeconds)}
            </span>
          )}
          <button
            type="button"
            onClick={onToggleDrawArcMode}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              drawArcMode
                ? 'bg-emerald-500 text-slate-950 font-semibold'
                : 'bg-[#172030] hover:bg-[#1E2A3E] text-slate-300 border border-white/10'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            {drawArcMode ? 'Drag Pitch to Plot Arc' : 'Draw Ball Arc'}
          </button>
        </div>
      </div>

      {/* 16:9 Canvas Viewport */}
      <div className="flex-1 min-h-0 p-3 flex items-center justify-center bg-[#070A10]">
        <div
          ref={containerRef}
          className="relative w-full h-full max-h-full flex items-center justify-center"
        >
          <div className="relative aspect-video w-full max-w-[960px] max-h-full rounded border border-white/12 overflow-hidden bg-black shadow-2xl">
            <canvas
              ref={canvasRef}
              width={1280}
              height={720}
              onMouseDown={(e) => {
                if (!drawArcMode) return;
                const pt = getNormalizedCoords(e);
                setDragStart(pt);
                setDragCurrent(pt);
              }}
              onMouseMove={(e) => {
                if (!drawArcMode || !dragStart) return;
                setDragCurrent(getNormalizedCoords(e));
              }}
              onMouseUp={(e) => {
                if (!drawArcMode || !dragStart) return;
                const end = getNormalizedCoords(e);
                const dist = Math.hypot(end.x - dragStart.x, end.y - dragStart.y);
                if (dist > 0.03) {
                  onAddBallArc(dragStart.x, dragStart.y, end.x, end.y);
                }
                setDragStart(null);
                setDragCurrent(null);
              }}
              className={`w-full h-full object-contain block ${
                drawArcMode ? 'cursor-crosshair' : 'cursor-default'
              }`}
            />

            {/* Preview guide while dragging ball arc */}
            {drawArcMode && dragStart && dragCurrent && (
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
              >
                <line
                  x1={dragStart.x * 100}
                  y1={dragStart.y * 100}
                  x2={dragCurrent.x * 100}
                  y2={dragCurrent.y * 100}
                  stroke="#eab308"
                  strokeWidth="0.6"
                  strokeDasharray="2 1.5"
                />
              </svg>
            )}
          </div>
        </div>
      </div>

      {/* Broadcast Transport Controls */}
      <div className="px-4 py-2.5 border-t border-white/10 bg-[#0E131E] flex flex-wrap items-center justify-between gap-3">
        {/* Left: Timecode */}
        <div className="font-mono text-xs tabular-nums text-slate-300 shrink-0">
          <span className="text-amber-400 font-semibold">{formatTimecode(currentTime)}</span>
          <span className="text-slate-600 mx-1.5">/</span>
          <span className="text-slate-400">{formatTimecode(totalDuration)}</span>
        </div>

        {/* Center: Playback + Speed + Instant Replay */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSeekRelative(-2)}
            title="Step back 2 seconds"
            className="p-2 rounded bg-[#172030] hover:bg-[#1E2A3E] text-slate-200 transition-colors cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            className="px-3.5 py-2 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>

          <button
            type="button"
            onClick={() => onSeekRelative(2)}
            title="Step forward 2 seconds"
            className="p-2 rounded bg-[#172030] hover:bg-[#1E2A3E] text-slate-200 transition-colors cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          <div className="h-5 w-px bg-white/10 mx-1" />

          {/* Speed Segmented Control */}
          <div className="flex items-center bg-[#141B29] rounded p-0.5 border border-white/8">
            {SPEED_OPTIONS.map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => onSpeedChange(spd)}
                className={`px-2 py-1 rounded text-[11px] font-mono tabular-nums transition-colors cursor-pointer ${
                  playbackSpeed === spd
                    ? 'bg-amber-400 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onTriggerInstantReplay}
            className={`ml-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              replayActive
                ? 'bg-amber-500 text-slate-950'
                : 'bg-[#1A2436] hover:bg-[#233149] text-amber-300 border border-amber-400/30'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Instant Replay
          </button>
        </div>

        {/* Right: Record & Snapshot */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onSnapshotPng}
            title="Capture PNG broadcast frame"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#172030] hover:bg-[#1E2A3E] text-slate-200 text-xs font-medium border border-white/10 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-slate-300" />
            Snapshot
          </button>

          <button
            type="button"
            onClick={onToggleRecording}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              isRecording
                ? 'bg-red-600 hover:bg-red-500 text-white'
                : 'bg-[#172030] hover:bg-[#1E2A3E] text-red-400 border border-red-500/30'
            }`}
          >
            {isRecording ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                Stop Rec
              </>
            ) : (
              <>
                <Circle className="w-3.5 h-3.5 fill-current" />
                Record Live
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
};
