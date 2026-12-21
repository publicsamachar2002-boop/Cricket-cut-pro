import React from 'react';
import {
  Eye,
  EyeOff,
  Flame,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
  Zap,
} from 'lucide-react';
import {
  AudioMixerState,
  BallArc,
  ColorGradeState,
  LowerThirdState,
  LutPreset,
  ScoreboardState,
  ScorebugTheme,
  StingerType,
  WorkspaceTab,
} from '../types/studio';

interface InspectorPanelProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  scoreboard: ScoreboardState;
  onUpdateScoreboard: (patch: Partial<ScoreboardState>) => void;
  onScoreBall: (outcome: '0' | '1' | '2' | '3' | '4' | '6' | 'W' | 'WD') => void;
  onUndoScore: () => void;
  onNewOver: () => void;
  colorGrade: ColorGradeState;
  onUpdateColorGrade: (patch: Partial<ColorGradeState>) => void;
  onApplyLut: (preset: LutPreset) => void;
  lowerThird: LowerThirdState;
  onUpdateLowerThird: (patch: Partial<LowerThirdState>) => void;
  onTriggerStinger: (type: StingerType) => void;
  ballArcs: BallArc[];
  arcDraftConfig: { speedKmh: string; shotType: string; color: string };
  onUpdateArcDraftConfig: (patch: Partial<{ speedKmh: string; shotType: string; color: string }>) => void;
  onClearBallArcs: () => void;
  showTrajectoryDemo: boolean;
  onToggleTrajectoryDemo: () => void;
  audioMixer: AudioMixerState;
  onUpdateAudioMixer: (patch: Partial<AudioMixerState>) => void;
  onToggleMic: () => void;
  onPlaySfx: (sfx: 'boundary' | 'wicket' | 'bat' | 'whoosh') => void;
  markerCount: number;
  onAutoBuildHighlights: () => void;
}

const LUT_PRESETS: { id: LutPreset; label: string }[] = [
  { id: 'raw', label: 'Broadcast Raw' },
  { id: 't20_floodlight', label: 'T20 Floodlight' },
  { id: 'daylight_test', label: 'Daylight Test' },
  { id: 'golden_odi', label: 'Golden ODI' },
];

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  activeTab,
  onSelectTab,
  scoreboard,
  onUpdateScoreboard,
  onScoreBall,
  onUndoScore,
  onNewOver,
  colorGrade,
  onUpdateColorGrade,
  onApplyLut,
  lowerThird,
  onUpdateLowerThird,
  onTriggerStinger,
  ballArcs,
  arcDraftConfig,
  onUpdateArcDraftConfig,
  onClearBallArcs,
  showTrajectoryDemo,
  onToggleTrajectoryDemo,
  audioMixer,
  onUpdateAudioMixer,
  onToggleMic,
  onPlaySfx,
  markerCount,
  onAutoBuildHighlights,
}) => {
  const effectivePanel =
    activeTab === 'editor' ? 'scoreboard' : activeTab;

  return (
    <aside className="w-full lg:w-[340px] shrink-0 border-t lg:border-t-0 lg:border-l border-white/10 bg-[#101622] flex flex-col overflow-hidden">
      {/* Segmented Inspector Tabs */}
      <div className="p-2 border-b border-white/10 bg-[#0E131E] grid grid-cols-3 gap-1">
        {[
          { id: 'scoreboard' as WorkspaceTab, label: 'Scoreboard' },
          { id: 'graphics' as WorkspaceTab, label: 'Graphics & LUT' },
          { id: 'audio' as WorkspaceTab, label: 'Audio & Reels' },
        ].map((item) => {
          const active = effectivePanel === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`py-1.5 px-2 rounded text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#1D273B] text-amber-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {effectivePanel === 'scoreboard' && (
          <>
            {/* Visibility + Theme Controls */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Live Scorebug
                </h3>
                <button
                  type="button"
                  onClick={() => onUpdateScoreboard({ showScorebug: !scoreboard.showScorebug })}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                    scoreboard.showScorebug
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {scoreboard.showScorebug ? (
                    <>
                      <Eye className="w-3.5 h-3.5" /> Visible
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5" /> Hidden
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(['champions', 't20', 'minimal'] as ScorebugTheme[]).map((theme) => (
                  <button
                    key={theme}
                    type="button"
                    onClick={() => onUpdateScoreboard({ theme })}
                    className={`py-1.5 px-2 rounded text-xs font-medium capitalize transition-colors cursor-pointer ${
                      scoreboard.theme === theme
                        ? 'bg-amber-400 text-slate-950 font-semibold'
                        : 'bg-[#161F30] text-slate-300 hover:bg-[#1D283D]'
                    }`}
                  >
                    {theme}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-400">Position</span>
                <div className="flex gap-1 bg-[#161F30] p-0.5 rounded">
                  {(['bottom', 'top'] as const).map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => onUpdateScoreboard({ position: pos })}
                      className={`px-2.5 py-1 rounded capitalize cursor-pointer ${
                        scoreboard.position === pos
                          ? 'bg-[#25324B] text-white font-medium'
                          : 'text-slate-400'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* One-Tap Live Ball Scoring Pad */}
            <div className="pt-4 border-t border-white/10 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Ball-by-Ball Scorer
                </h3>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onNewOver}
                    className="text-[11px] text-slate-400 hover:text-amber-300 px-1.5 py-0.5 rounded bg-[#161F30] cursor-pointer"
                  >
                    New Over
                  </button>
                  <button
                    type="button"
                    onClick={onUndoScore}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white px-1.5 py-0.5 rounded bg-[#161F30] cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Undo
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { key: '0', label: 'DOT', cls: 'bg-[#182235] text-slate-200 hover:bg-[#22304A]' },
                    { key: '1', label: '+1', cls: 'bg-[#182235] text-slate-200 hover:bg-[#22304A]' },
                    { key: '2', label: '+2', cls: 'bg-[#182235] text-slate-200 hover:bg-[#22304A]' },
                    { key: '3', label: '+3', cls: 'bg-[#182235] text-slate-200 hover:bg-[#22304A]' },
                    { key: '4', label: 'FOUR', cls: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/30' },
                    { key: '6', label: 'SIX', cls: 'bg-amber-400/20 text-amber-300 border border-amber-400/40 hover:bg-amber-400/30' },
                    { key: 'W', label: 'WICKET', cls: 'bg-red-500/25 text-red-300 border border-red-500/40 hover:bg-red-500/35' },
                    { key: 'WD', label: 'WIDE', cls: 'bg-[#182235] text-slate-300 hover:bg-[#22304A]' },
                  ] as const
                ).map((btn) => (
                  <button
                    key={btn.key}
                    type="button"
                    onClick={() => onScoreBall(btn.key)}
                    className={`py-2 rounded font-mono text-xs font-bold transition-colors cursor-pointer ${btn.cls}`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Editable Match & Player Telemetry */}
            <div className="pt-4 border-t border-white/10 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Match Telemetry
              </h3>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-[11px] text-slate-400">Batting Team</span>
                  <input
                    type="text"
                    maxLength={5}
                    value={scoreboard.battingTeam}
                    onChange={(e) =>
                      onUpdateScoreboard({ battingTeam: e.target.value.toUpperCase() })
                    }
                    className="mt-1 w-full bg-[#151D2C] border border-white/10 rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-slate-400">Bowling Team</span>
                  <input
                    type="text"
                    maxLength={5}
                    value={scoreboard.bowlingTeam}
                    onChange={(e) =>
                      onUpdateScoreboard({ bowlingTeam: e.target.value.toUpperCase() })
                    }
                    className="mt-1 w-full bg-[#151D2C] border border-white/10 rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-[11px] text-slate-400">Match Banner</span>
                <input
                  type="text"
                  value={scoreboard.matchTitle}
                  onChange={(e) => onUpdateScoreboard({ matchTitle: e.target.value })}
                  className="mt-1 w-full bg-[#151D2C] border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-[11px] text-slate-400">Striker *</span>
                  <input
                    type="text"
                    value={scoreboard.strikerName}
                    onChange={(e) => onUpdateScoreboard({ strikerName: e.target.value })}
                    className="mt-1 w-full bg-[#151D2C] border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-slate-400">Non-Striker</span>
                  <input
                    type="text"
                    value={scoreboard.nonStrikerName}
                    onChange={(e) => onUpdateScoreboard({ nonStrikerName: e.target.value })}
                    className="mt-1 w-full bg-[#151D2C] border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-[11px] text-slate-400">Bowler</span>
                  <input
                    type="text"
                    value={scoreboard.bowlerName}
                    onChange={(e) => onUpdateScoreboard({ bowlerName: e.target.value })}
                    className="mt-1 w-full bg-[#151D2C] border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-slate-400">Target (optional)</span>
                  <input
                    type="number"
                    value={scoreboard.target ?? ''}
                    placeholder="None"
                    onChange={(e) =>
                      onUpdateScoreboard({
                        target: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="mt-1 w-full bg-[#151D2C] border border-white/10 rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </label>
              </div>
            </div>
          </>
        )}

        {effectivePanel === 'graphics' && (
          <>
            {/* Live On-Air Event Stingers */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Broadcast Event Stingers
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onTriggerStinger('FOUR')}
                  className="py-2 px-3 rounded bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-bold cursor-pointer transition-colors"
                >
                  Trigger FOUR!
                </button>
                <button
                  type="button"
                  onClick={() => onTriggerStinger('SIX')}
                  className="py-2 px-3 rounded bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-amber-300 text-xs font-bold cursor-pointer transition-colors"
                >
                  Trigger SIX!
                </button>
                <button
                  type="button"
                  onClick={() => onTriggerStinger('WICKET')}
                  className="py-2 px-3 rounded bg-red-500/15 hover:bg-red-500/25 border border-red-500/35 text-red-300 text-xs font-bold cursor-pointer transition-colors"
                >
                  Trigger WICKET!
                </button>
                <button
                  type="button"
                  onClick={() => onTriggerStinger('DRS')}
                  className="py-2 px-3 rounded bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/35 text-blue-300 text-xs font-bold cursor-pointer transition-colors"
                >
                  DRS Review
                </button>
              </div>
            </div>

            {/* Player / Commentary Lower Third */}
            <div className="pt-4 border-t border-white/10 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Lower-Third Graphic
                </h3>
                <button
                  type="button"
                  onClick={() => onUpdateLowerThird({ visible: !lowerThird.visible })}
                  className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                    lowerThird.visible
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'bg-[#161F30] text-slate-300'
                  }`}
                >
                  {lowerThird.visible ? 'On Air' : 'Show Card'}
                </button>
              </div>

              <input
                type="text"
                value={lowerThird.kicker}
                onChange={(e) => onUpdateLowerThird({ kicker: e.target.value })}
                placeholder="Kicker (e.g. MATCH MILESTONE)"
                className="w-full bg-[#151D2C] border border-white/10 rounded px-2.5 py-1.5 text-xs font-mono text-amber-300 focus:outline-none focus:border-amber-400"
              />
              <input
                type="text"
                value={lowerThird.title}
                onChange={(e) => onUpdateLowerThird({ title: e.target.value })}
                placeholder="Headline (e.g. KOHLI 50* OFF 29 BALLS)"
                className="w-full bg-[#151D2C] border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
              />
              <input
                type="text"
                value={lowerThird.subtitle}
                onChange={(e) => onUpdateLowerThird({ subtitle: e.target.value })}
                placeholder="Subtext (e.g. Strike Rate 172.4 · 6x4 2x6)"
                className="w-full bg-[#151D2C] border border-white/10 rounded px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-amber-400"
              />
            </div>

            {/* Color Grading & Broadcast LUTs */}
            <div className="pt-4 border-t border-white/10 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Color Grade & Turf LUTs
              </h3>

              <div className="grid grid-cols-2 gap-1.5">
                {LUT_PRESETS.map((lut) => (
                  <button
                    key={lut.id}
                    type="button"
                    onClick={() => onApplyLut(lut.id)}
                    className={`py-1.5 px-2.5 rounded text-xs font-medium text-left transition-colors cursor-pointer ${
                      colorGrade.preset === lut.id
                        ? 'bg-amber-400 text-slate-950 font-semibold'
                        : 'bg-[#161F30] text-slate-300 hover:bg-[#1E2A3E]'
                    }`}
                  >
                    {lut.label}
                  </button>
                ))}
              </div>

              {[
                { label: 'Exposure', key: 'exposure' as const, min: 70, max: 130, val: colorGrade.exposure },
                { label: 'Contrast', key: 'contrast' as const, min: 70, max: 140, val: colorGrade.contrast },
                { label: 'Saturation', key: 'saturation' as const, min: 50, max: 160, val: colorGrade.saturation },
                { label: 'Pitch Turf Pop', key: 'turfBoost' as const, min: 0, max: 40, val: colorGrade.turfBoost },
                { label: 'Vignette', key: 'vignette' as const, min: 0, max: 70, val: colorGrade.vignette },
              ].map((s) => (
                <div key={s.key} className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">{s.label}</span>
                    <span className="font-mono tabular-nums text-slate-200">{s.val}%</span>
                  </div>
                  <input
                    type="range"
                    min={s.min}
                    max={s.max}
                    value={s.val}
                    onChange={(e) =>
                      onUpdateColorGrade({ [s.key]: Number(e.target.value) })
                    }
                    className="studio-slider w-full"
                  />
                </div>
              ))}
            </div>

            {/* Ball-Tracking Arc Settings */}
            <div className="pt-4 border-t border-white/10 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Ball-Tracking Overlays
                </h3>
                {ballArcs.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearBallArcs}
                    className="inline-flex items-center gap-1 text-[11px] text-red-400 hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Clear ({ballArcs.length})
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={arcDraftConfig.shotType}
                  onChange={(e) => onUpdateArcDraftConfig({ shotType: e.target.value })}
                  placeholder="YORKER / DRIVE"
                  className="bg-[#151D2C] border border-white/10 rounded px-2.5 py-1.5 text-xs font-mono text-white"
                />
                <input
                  type="text"
                  value={arcDraftConfig.speedKmh}
                  onChange={(e) => onUpdateArcDraftConfig({ speedKmh: e.target.value })}
                  placeholder="144.2"
                  className="bg-[#151D2C] border border-white/10 rounded px-2.5 py-1.5 text-xs font-mono text-amber-300"
                />
              </div>

              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer pt-1">
                <span>Animated Pitch Delivery Demo</span>
                <input
                  type="checkbox"
                  checked={showTrajectoryDemo}
                  onChange={onToggleTrajectoryDemo}
                  className="accent-amber-400 w-4 h-4"
                />
              </label>
            </div>
          </>
        )}

        {effectivePanel === 'audio' && (
          <>
            {/* Audio Mixer */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Broadcast Audio Mixer
              </h3>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">Match Clip Audio</span>
                  <span className="font-mono tabular-nums text-slate-200">
                    {Math.round(audioMixer.clipVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(audioMixer.clipVolume * 100)}
                  onChange={(e) =>
                    onUpdateAudioMixer({ clipVolume: Number(e.target.value) / 100 })
                  }
                  className="studio-slider w-full"
                />
              </div>

              <div className="p-3 rounded border border-white/8 bg-[#141C2B] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-200 flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                    Stadium Ambience Bed
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateAudioMixer({ crowdBedEnabled: !audioMixer.crowdBedEnabled })
                    }
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                      audioMixer.crowdBedEnabled
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {audioMixer.crowdBedEnabled ? 'Active' : 'Muted'}
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(audioMixer.crowdBedVolume * 100)}
                  onChange={(e) =>
                    onUpdateAudioMixer({ crowdBedVolume: Number(e.target.value) / 100 })
                  }
                  className="studio-slider w-full"
                />
              </div>

              <div className="p-3 rounded border border-white/8 bg-[#141C2B] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-200 flex items-center gap-1.5">
                    {audioMixer.micEnabled ? (
                      <Mic className="w-3.5 h-3.5 text-red-400" />
                    ) : (
                      <MicOff className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    Commentary Mic
                  </span>
                  <button
                    type="button"
                    onClick={onToggleMic}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                      audioMixer.micEnabled
                        ? 'bg-red-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {audioMixer.micEnabled ? 'Mic Live' : 'Enable Mic'}
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={150}
                  value={Math.round(audioMixer.micVolume * 100)}
                  onChange={(e) =>
                    onUpdateAudioMixer({ micVolume: Number(e.target.value) / 100 })
                  }
                  className="studio-slider w-full"
                />
              </div>
            </div>

            {/* Instant Crowd & Bat SFX */}
            <div className="pt-4 border-t border-white/10 space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Instant Broadcast SFX
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onPlaySfx('boundary')}
                  className="py-2 px-3 rounded bg-[#161F30] hover:bg-[#1E2A3E] border border-white/8 text-xs font-medium text-emerald-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <Flame className="w-3.5 h-3.5" /> Crowd Roar
                </button>
                <button
                  type="button"
                  onClick={() => onPlaySfx('wicket')}
                  className="py-2 px-3 rounded bg-[#161F30] hover:bg-[#1E2A3E] border border-white/8 text-xs font-medium text-red-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" /> Wicket Gasp
                </button>
                <button
                  type="button"
                  onClick={() => onPlaySfx('bat')}
                  className="py-2 px-3 rounded bg-[#161F30] hover:bg-[#1E2A3E] border border-white/8 text-xs font-medium text-amber-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Willow Crack
                </button>
                <button
                  type="button"
                  onClick={() => onPlaySfx('whoosh')}
                  className="py-2 px-3 rounded bg-[#161F30] hover:bg-[#1E2A3E] border border-white/8 text-xs font-medium text-slate-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Replay Swoop
                </button>
              </div>
            </div>

            {/* Auto-Highlight Reel Builder */}
            <div className="pt-4 border-t border-white/10 space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Match Highlights Builder
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Automatically trims your timeline into 3-second highlights around every marked boundary and wicket ({markerCount} events marked).
              </p>
              <button
                type="button"
                onClick={onAutoBuildHighlights}
                disabled={markerCount === 0}
                className="w-full py-2 px-3 rounded bg-amber-400 hover:bg-amber-300 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 text-xs font-bold transition-colors cursor-pointer"
              >
                Build Highlights Cut ({markerCount} Events)
              </button>
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
