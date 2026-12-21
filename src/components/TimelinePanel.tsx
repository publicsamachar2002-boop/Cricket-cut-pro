import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  Flag,
  Scissors,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MarkerType, TimelineClip, TimelineMarker } from '../types/studio';

interface TimelinePanelProps {
  clips: TimelineClip[];
  selectedClipId: string | null;
  markers: TimelineMarker[];
  currentTime: number;
  totalDuration: number;
  scoreboardVisible: boolean;
  crowdBedEnabled: boolean;
  onSelectClip: (id: string) => void;
  onSeek: (time: number) => void;
  onSplitAtPlayhead: () => void;
  onDuplicateSelected: () => void;
  onMoveSelected: (dir: -1 | 1) => void;
  onDeleteSelected: () => void;
  onUpdateClipSpeed: (id: string, speed: number) => void;
  onAddMarker: (type: MarkerType) => void;
  onRemoveMarker: (id: string) => void;
}

function getClipEffectiveDuration(clip: TimelineClip): number {
  return Math.max(0.5, (clip.trimEnd - clip.trimStart) / clip.speed);
}

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const TimelinePanel: React.FC<TimelinePanelProps> = ({
  clips,
  selectedClipId,
  markers,
  currentTime,
  totalDuration,
  scoreboardVisible,
  crowdBedEnabled,
  onSelectClip,
  onSeek,
  onSplitAtPlayhead,
  onDuplicateSelected,
  onMoveSelected,
  onDeleteSelected,
  onUpdateClipSpeed,
  onAddMarker,
  onRemoveMarker,
}) => {
  const [pxPerSec, setPxPerSec] = useState(28);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isScrubbingRef = useRef(false);

  const trackWidth = Math.max(820, Math.ceil(totalDuration * pxPerSec) + 120);

  const scrubFromClientX = (clientX: number) => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const offsetX = clientX - rect.left + container.scrollLeft;
    const time = Math.max(0, Math.min(totalDuration, offsetX / pxPerSec));
    onSeek(time);
  };

  // Build cumulative start offsets for clips
  let runningTime = 0;
  const clipLayouts = clips.map((clip) => {
    const dur = getClipEffectiveDuration(clip);
    const start = runningTime;
    runningTime += dur;
    return { clip, start, dur };
  });

  const selectedClip = clips.find((c) => c.id === selectedClipId) || null;

  // Generate ruler ticks every 5 seconds (or 2s when zoomed in)
  const tickInterval = pxPerSec >= 44 ? 2 : 5;
  const ticks: number[] = [];
  for (let t = 0; t <= Math.ceil(totalDuration) + 5; t += tickInterval) {
    ticks.push(t);
  }

  return (
    <section className="h-[246px] shrink-0 border-t border-white/10 bg-[#0D121B] flex flex-col select-none">
      {/* Timeline Action Toolbar */}
      <div className="px-4 py-2 border-b border-white/10 bg-[#101622] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onSplitAtPlayhead}
            title="Split clip at playhead"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#182234] hover:bg-[#22304A] text-slate-200 text-xs font-medium cursor-pointer transition-colors"
          >
            <Scissors className="w-3.5 h-3.5 text-amber-400" />
            Split
          </button>

          <button
            type="button"
            onClick={onDuplicateSelected}
            disabled={!selectedClip}
            title="Duplicate selected clip"
            className="p-1.5 rounded bg-[#182234] hover:bg-[#22304A] disabled:opacity-35 text-slate-200 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onMoveSelected(-1)}
            disabled={!selectedClip}
            title="Move clip left"
            className="p-1.5 rounded bg-[#182234] hover:bg-[#22304A] disabled:opacity-35 text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onMoveSelected(1)}
            disabled={!selectedClip}
            title="Move clip right"
            className="p-1.5 rounded bg-[#182234] hover:bg-[#22304A] disabled:opacity-35 text-slate-200 cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onDeleteSelected}
            disabled={!selectedClip || clips.length <= 1}
            title="Delete selected clip"
            className="p-1.5 rounded bg-[#182234] hover:bg-red-950/70 disabled:opacity-35 text-red-400 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          {selectedClip && (
            <div className="hidden sm:flex items-center gap-1.5 ml-2 pl-2.5 border-l border-white/10 text-xs">
              <span className="text-slate-400 truncate max-w-[130px]">
                {selectedClip.name}
              </span>
              <select
                aria-label="Clip Speed"
                value={selectedClip.speed}
                onChange={(e) =>
                  onUpdateClipSpeed(selectedClip.id, Number(e.target.value))
                }
                className="bg-[#182234] border border-white/10 rounded px-1.5 py-0.5 font-mono text-[11px] text-amber-300"
              >
                <option value={0.25}>0.25x</option>
                <option value={0.5}>0.5x</option>
                <option value={1}>1.0x</option>
                <option value={1.5}>1.5x</option>
                <option value={2}>2.0x</option>
              </select>
            </div>
          )}
        </div>

        {/* Cricket Ball Event Marker Buttons */}
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-slate-400 mr-1 hidden md:inline">
            Drop Event Marker:
          </span>
          <button
            type="button"
            onClick={() => onAddMarker('FOUR')}
            className="px-2 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 font-mono text-[11px] font-bold cursor-pointer"
          >
            + Mark 4
          </button>
          <button
            type="button"
            onClick={() => onAddMarker('SIX')}
            className="px-2 py-1 rounded bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-amber-300 font-mono text-[11px] font-bold cursor-pointer"
          >
            + Mark 6
          </button>
          <button
            type="button"
            onClick={() => onAddMarker('WICKET')}
            className="px-2 py-1 rounded bg-red-500/15 hover:bg-red-500/25 border border-red-500/35 text-red-300 font-mono text-[11px] font-bold cursor-pointer"
          >
            + Wicket
          </button>
          <button
            type="button"
            onClick={() => onAddMarker('REPLAY')}
            className="px-2 py-1 rounded bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/35 text-blue-300 font-mono text-[11px] font-bold cursor-pointer"
          >
            + Replay
          </button>

          <div className="h-4 w-px bg-white/10 mx-1" />

          <button
            type="button"
            onClick={() => setPxPerSec((z) => Math.max(14, z - 8))}
            title="Zoom out timeline"
            className="p-1 rounded bg-[#182234] hover:bg-[#22304A] text-slate-300 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setPxPerSec((z) => Math.min(72, z + 8))}
            title="Zoom in timeline"
            className="p-1 rounded bg-[#182234] hover:bg-[#22304A] text-slate-300 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Multi-Track Scrollable Timeline Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Track Labels Column */}
        <div className="w-24 shrink-0 border-r border-white/10 bg-[#0F1520] flex flex-col text-[11px] font-mono text-slate-400">
          <div className="h-7 border-b border-white/10 px-2.5 flex items-center text-slate-500">
            TIMECODE
          </div>
          <div className="h-6 border-b border-white/8 px-2.5 flex items-center text-amber-400/80">
            EVENTS
          </div>
          <div className="flex-1 border-b border-white/8 px-2.5 flex items-center font-semibold text-slate-200">
            V1 VIDEO
          </div>
          <div className="h-8 border-b border-white/8 px-2.5 flex items-center text-emerald-400/90">
            G1 SCORE
          </div>
          <div className="h-8 px-2.5 flex items-center text-sky-400/90">
            A1 AUDIO
          </div>
        </div>

        {/* Scrollable Tracks Canvas */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-x-auto overflow-y-hidden relative bg-[#0A0E16]"
          onMouseDown={(e) => {
            // Only scrub when clicking ruler or background track area
            const target = e.target as HTMLElement;
            if (target.dataset.scrub === 'true') {
              isScrubbingRef.current = true;
              scrubFromClientX(e.clientX);
            }
          }}
          onMouseMove={(e) => {
            if (isScrubbingRef.current) {
              scrubFromClientX(e.clientX);
            }
          }}
          onMouseUp={() => {
            isScrubbingRef.current = false;
          }}
          onMouseLeave={() => {
            isScrubbingRef.current = false;
          }}
        >
          <div style={{ width: trackWidth }} className="h-full flex flex-col relative">
            {/* Timecode Ruler */}
            <div
              data-scrub="true"
              className="h-7 border-b border-white/10 bg-[#111827] relative cursor-ew-resize"
            >
              {ticks.map((t) => (
                <div
                  key={t}
                  style={{ left: t * pxPerSec }}
                  className="absolute top-0 bottom-0 border-l border-white/15 pl-1 pt-1 font-mono text-[10px] tabular-nums text-slate-500 pointer-events-none"
                >
                  {formatSec(t)}
                </div>
              ))}
            </div>

            {/* Events / Markers Lane */}
            <div
              data-scrub="true"
              className="h-6 border-b border-white/8 bg-[#0D131E] relative"
            >
              {markers.map((m) => {
                const colorCls =
                  m.type === 'SIX'
                    ? 'bg-amber-400 text-slate-950'
                    : m.type === 'FOUR'
                    ? 'bg-emerald-500 text-slate-950'
                    : m.type === 'WICKET'
                    ? 'bg-red-500 text-white'
                    : 'bg-blue-500 text-white';

                return (
                  <div
                    key={m.id}
                    style={{ left: m.time * pxPerSec }}
                    className="absolute top-0.5 -translate-x-1/2 flex items-center group z-10"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSeek(m.time);
                      }}
                      title={`${m.label} at ${formatSec(m.time)} (click to jump)`}
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold cursor-pointer ${colorCls}`}
                    >
                      <Flag className="w-2.5 h-2.5" />
                      {m.type === 'WICKET' ? 'W' : m.type === 'REPLAY' ? 'R' : m.type === 'SIX' ? '6' : '4'}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveMarker(m.id);
                      }}
                      title="Remove marker"
                      className="hidden group-hover:inline-flex ml-0.5 w-4 h-4 items-center justify-center rounded bg-slate-900 text-slate-300 hover:text-red-400 text-[10px] cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>

            {/* V1 Video Track */}
            <div
              data-scrub="true"
              className="flex-1 border-b border-white/8 relative flex items-center px-0 py-1.5"
            >
              {clipLayouts.map(({ clip, start, dur }) => {
                const leftPx = start * pxPerSec;
                const widthPx = Math.max(46, dur * pxPerSec - 2);
                const isSelected = clip.id === selectedClipId;

                return (
                  <div
                    key={clip.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectClip(clip.id);
                      onSeek(start);
                    }}
                    style={{ left: leftPx, width: widthPx }}
                    className={`absolute top-1.5 bottom-1.5 rounded overflow-hidden cursor-pointer border transition-colors ${
                      isSelected
                        ? 'border-amber-400 ring-1 ring-amber-400/50 bg-[#1B263B]'
                        : 'border-white/12 bg-[#141D2E] hover:border-slate-500'
                    }`}
                  >
                    {clip.imageUrl && (
                      <img
                        src={clip.imageUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
                      />
                    )}
                    <div className="relative z-10 h-full px-2 py-1 flex flex-col justify-between bg-gradient-to-r from-black/75 via-black/45 to-black/60">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-semibold text-white truncate">
                          {clip.name}
                        </span>
                        {clip.speed !== 1 && (
                          <span className="font-mono text-[10px] font-bold text-amber-300 shrink-0">
                            {clip.speed}x
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
                        <span className="truncate">{clip.cameraLabel}</span>
                        <span className="tabular-nums shrink-0">{dur.toFixed(1)}s</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* G1 Graphics / Scorebug Overlay Track */}
            <div data-scrub="true" className="h-8 border-b border-white/8 relative flex items-center">
              <div
                style={{ width: Math.max(120, totalDuration * pxPerSec) }}
                className={`h-5 rounded-sm px-2 flex items-center text-[10px] font-mono pointer-events-none ${
                  scoreboardVisible
                    ? 'bg-emerald-500/20 border border-emerald-500/35 text-emerald-300'
                    : 'bg-slate-800/40 border border-white/10 text-slate-500'
                }`}
              >
                {scoreboardVisible ? 'LIVE SCOREBUG + OVERLAYS ACTIVE' : 'SCOREBUG HIDDEN'}
              </div>
            </div>

            {/* A1 Audio Track */}
            <div data-scrub="true" className="h-8 relative flex items-center">
              <div
                style={{ width: Math.max(120, totalDuration * pxPerSec) }}
                className="h-5 rounded-sm bg-sky-500/12 border border-sky-500/25 px-1.5 flex items-center gap-[3px] overflow-hidden pointer-events-none"
              >
                {Array.from({ length: Math.min(180, Math.floor(totalDuration * 3)) }).map(
                  (_, i) => {
                    const h = 25 + ((Math.sin(i * 1.7) + 1) * 0.5) * 65;
                    return (
                      <span
                        key={i}
                        style={{ height: `${h}%` }}
                        className={`w-[2px] shrink-0 rounded-full ${
                          crowdBedEnabled ? 'bg-sky-400/75' : 'bg-slate-500/45'
                        }`}
                      />
                    );
                  }
                )}
              </div>
            </div>

            {/* Playhead Needle */}
            <div
              style={{ left: currentTime * pxPerSec }}
              className="absolute top-0 bottom-0 w-[2px] bg-amber-400 pointer-events-none z-20"
            >
              <div className="w-3 h-3 -ml-[5px] bg-amber-400 rotate-45 -mt-1.5" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
