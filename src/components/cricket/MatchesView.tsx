import React from 'react';
import { Download, Play, Plus, Smartphone, Trash2, Users } from 'lucide-react';
import { MatchState, SavedSquadTemplate } from '../../types/cricket';
import { formatOvers, getTeamById } from '../../utils/cricketEngine';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface MatchesViewProps {
  matches: MatchState[];
  activeMatchId: string;
  savedSquads: SavedSquadTemplate[];
  onSelectMatch: (id: string) => void;
  onDeleteMatch: (id: string) => void;
  onDeleteSquad: (id: string) => void;
  onOpenNewMatch: () => void;
}

export const MatchesView: React.FC<MatchesViewProps> = ({
  matches,
  activeMatchId,
  savedSquads,
  onSelectMatch,
  onDeleteMatch,
  onDeleteSquad,
  onOpenNewMatch,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 pt-3 pb-24 lg:pb-8 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-extrabold text-white leading-tight">
            Matches & Squads
          </h2>
          <p className="text-xs text-slate-400">
            All matches are saved offline on this device.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNewMatch}
          className="min-h-[46px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" /> New Match
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Saved Matches */}
        <section className="lg:col-span-7 space-y-3">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Saved Matches ({matches.length})
          </h3>
          <div className="space-y-2.5">
            {matches.map((m) => {
              const isActive = m.id === activeMatchId;
              const lastInn = m.innings[m.currentInningsIndex];
              const bt = getTeamById(m, lastInn.battingTeamId);
              return (
                <div
                  key={m.id}
                  className={`rounded-2xl border p-4 transition-colors ${
                    isActive
                      ? 'bg-[#141E30] border-amber-400/50'
                      : 'bg-[#111827] border-white/10 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-400 truncate">
                        {m.rules.format} · {m.dateIso}
                        {m.venue ? ` · ${m.venue}` : ''}
                      </p>
                      <h4 className="text-base font-bold text-white truncate mt-0.5">
                        {m.title || `${m.teamA.name} vs ${m.teamB.name}`}
                      </h4>
                    </div>
                    <span className="font-mono text-[11px] font-bold text-amber-300 shrink-0">
                      {m.status === 'LIVE' ? 'LIVE' : m.status === 'COMPLETED' ? 'FINAL' : 'PAUSED'}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="space-y-0.5 font-mono tabular-nums text-slate-200">
                      <div>
                        {bt.shortName} {lastInn.runs}/{lastInn.wickets} ({formatOvers(lastInn.legalBalls)} ov)
                        {m.innings.length > 1 && ` · ${m.innings.length} innings`}
                      </div>
                      {m.status === 'COMPLETED' && m.resultText && (
                        <div className="text-emerald-300 font-sans text-xs">{m.resultText}</div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectMatch(m.id)}
                        className="min-h-[40px] px-3.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" /> {isActive ? 'Open' : 'Resume'}
                      </button>
                      {matches.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteMatch(m.id)}
                          aria-label="Delete match"
                          className="min-h-[40px] min-w-[40px] rounded-lg bg-[#1A2438] hover:bg-red-500/20 text-slate-400 hover:text-red-300 inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Saved Squads & Android Install / APK Guide */}
        <aside className="lg:col-span-5 space-y-4">
          {/* Android Install & APK Build Info */}
          <section className="rounded-2xl bg-[#111827] border border-white/10 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-amber-400 shrink-0" />
              <h3 className="text-sm font-bold text-white">Android App & APK Setup</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              This app works offline on Android like a native app. Install it directly from Chrome, or compile a standalone <span className="font-mono text-amber-300">.apk</span> file using the included Capacitor + GitHub Actions workflow.
            </p>

            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                className="w-full min-h-[46px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" /> Install App on Android
              </button>
            )}

            {!isInstalled && !isInstallable && isIOS && (
              <p className="text-xs text-slate-400">
                iPhone / iPad: Safari <span className="text-white font-semibold">Share</span> → <span className="text-amber-300 font-semibold">Add to Home Screen</span>.
              </p>
            )}

            <div className="rounded-xl bg-[#0B0F17] border border-white/8 p-3 text-xs text-slate-300 space-y-1.5 leading-relaxed">
              <div className="font-semibold text-white">How to download .APK from GitHub:</div>
              <div>1. Push updated code to GitHub.</div>
              <div>2. Open <span className="font-mono text-amber-300">Actions → Build Android APK</span> (wait ~3–5 min for green tick).</div>
              <div>3. Open <span className="font-mono text-emerald-300">Releases → CreaseCut-Studio.apk</span> to download directly on Android (no zip!).</div>
              <div className="text-[11px] text-slate-500 pt-1">
                Also available inside Actions → Artifacts as a zip file.
              </div>
            </div>
          </section>

          {/* Saved Squad Templates */}
          <section className="rounded-2xl bg-[#111827] border border-white/10 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white">Saved Squads ({savedSquads.length})</h3>
            </div>
            <div className="space-y-2">
              {savedSquads.map((sq) => (
                <div
                  key={sq.id}
                  className="rounded-xl bg-[#0B0F17] border border-white/8 px-3 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: sq.color }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">{sq.name}</div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {sq.shortName} · {sq.players.length} players
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteSquad(sq.id)}
                    aria-label="Delete squad"
                    className="min-h-[34px] min-w-[34px] flex items-center justify-center text-slate-500 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
