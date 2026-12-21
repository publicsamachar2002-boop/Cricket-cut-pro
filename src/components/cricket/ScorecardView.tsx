import React, { useMemo, useState } from 'react';
import { Download, Monitor, Share2 } from 'lucide-react';
import { MatchState } from '../../types/cricket';
import {
  calcEconomy,
  calcRunRate,
  calcStrikeRate,
  computeBallLabel,
  formatOvers,
  getOverSummaries,
  getTeamById,
} from '../../utils/cricketEngine';
import { exportScorecardAsPng } from '../../utils/scorecardPng';

interface ScorecardViewProps {
  match: MatchState;
  onShareWhatsapp: () => void;
}

type SubView = 'card' | 'overs' | 'charts' | 'tv';
type BallFilter = 'ALL' | 'FOUR' | 'SIX' | 'WICKET' | 'EXTRAS';

export const ScorecardView: React.FC<ScorecardViewProps> = ({ match, onShareWhatsapp }) => {
  const [selectedInningsIdx, setSelectedInningsIdx] = useState(match.currentInningsIndex);
  const [subView, setSubView] = useState<SubView>('card');
  const [ballFilter, setBallFilter] = useState<BallFilter>('ALL');

  const safeIdx = Math.min(selectedInningsIdx, match.innings.length - 1);
  const inn = match.innings[safeIdx];
  const battingTeam = getTeamById(match, inn.battingTeamId);
  const bowlingTeam = getTeamById(match, inn.bowlingTeamId);

  const batters = inn.battingOrder.map((id) => inn.battingStats[id]).filter(Boolean);
  const bowlers = inn.bowlingOrder.map((id) => inn.bowlingStats[id]).filter(Boolean);
  const didNotBat = battingTeam.players.filter((p) => !inn.battingStats[p.id]);
  const overSummaries = useMemo(() => getOverSummaries(inn), [inn]);

  const filteredEvents = useMemo(() => {
    const rev = [...inn.events].reverse();
    if (ballFilter === 'FOUR') return rev.filter((e) => e.isBoundaryFour);
    if (ballFilter === 'SIX') return rev.filter((e) => e.isBoundarySix);
    if (ballFilter === 'WICKET') return rev.filter((e) => e.isWicket);
    if (ballFilter === 'EXTRAS') return rev.filter((e) => Boolean(e.extraType));
    return rev;
  }, [inn.events, ballFilter]);

  const chartStats = useMemo(() => {
    const series = match.innings.map((inningsItem) => {
      const team = getTeamById(match, inningsItem.battingTeamId);
      return {
        id: inningsItem.inningsNumber,
        label: `${team.shortName} ${inningsItem.isSuperOver ? 'SO' : `I${inningsItem.inningsNumber}`}`,
        color: team.color,
        overs: getOverSummaries(inningsItem),
      };
    });
    const maxOver = Math.max(1, ...series.map((s) => s.overs.length));
    const maxCum = Math.max(10, ...series.flatMap((s) => s.overs.map((o) => o.cumulativeRuns)));
    const maxOverRuns = Math.max(6, ...overSummaries.map((o) => o.runs));
    return { series, maxOver, maxCum, maxOverRuns };
  }, [match, overSummaries]);

  // Full-Screen Spectator TV Board Mode
  if (subView === 'tv') {
    const striker = inn.strikerId ? inn.battingStats[inn.strikerId] : null;
    const nonStriker = inn.nonStrikerId ? inn.battingStats[inn.nonStrikerId] : null;
    const bowler = inn.currentBowlerId ? inn.bowlingStats[inn.currentBowlerId] : null;
    const recent = inn.events.slice(-6);

    return (
      <div className="min-h-[calc(100dvh-64px)] bg-[#070B12] text-white px-4 py-6 flex flex-col justify-between max-w-6xl mx-auto">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs sm:text-sm text-slate-400">
            {match.title} · {match.rules.format}
            {match.venue ? ` · ${match.venue}` : ''}
          </div>
          <button
            type="button"
            onClick={() => setSubView('card')}
            className="min-h-[40px] px-4 rounded-lg bg-[#1A2438] text-xs font-semibold text-white cursor-pointer"
          >
            Exit TV Mode
          </button>
        </div>

        <div className="my-auto py-8 text-center space-y-6">
          <div className="text-lg sm:text-2xl font-bold tracking-wide text-slate-300">
            {battingTeam.name} vs {bowlingTeam.name}
          </div>
          <div className="flex items-baseline justify-center gap-4 flex-wrap">
            <span className="font-display text-5xl sm:text-7xl font-bold" style={{ color: battingTeam.color }}>
              {battingTeam.shortName}
            </span>
            <span className="font-display text-7xl sm:text-9xl font-extrabold tabular-nums leading-none">
              {inn.runs}/{inn.wickets}
            </span>
          </div>
          <div className="font-mono text-xl sm:text-3xl tabular-nums text-amber-300">
            Overs {formatOvers(inn.legalBalls)} · CRR {calcRunRate(inn.runs, inn.legalBalls)}
            {inn.target !== null && ` · Target ${inn.target}`}
          </div>

          {match.status === 'COMPLETED' && match.resultText ? (
            <p className="text-lg sm:text-2xl font-bold text-emerald-300">{match.resultText}</p>
          ) : inn.target !== null ? (
            <p className="text-lg sm:text-2xl font-semibold text-emerald-300">
              Need {Math.max(0, inn.target - inn.runs)} runs to win
            </p>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl mx-auto pt-4">
            <div className="rounded-2xl bg-[#111827] border border-white/10 p-4">
              <div className="text-xs text-slate-400">Striker *</div>
              <div className="text-lg font-bold mt-1">{striker?.name ?? '—'}</div>
              <div className="font-mono text-2xl font-bold text-amber-300 tabular-nums mt-1">
                {striker ? `${striker.runs} (${striker.balls})` : '—'}
              </div>
            </div>
            <div className="rounded-2xl bg-[#111827] border border-white/10 p-4">
              <div className="text-xs text-slate-400">Non-Striker</div>
              <div className="text-lg font-bold mt-1">{nonStriker?.name ?? '—'}</div>
              <div className="font-mono text-2xl font-bold text-white tabular-nums mt-1">
                {nonStriker ? `${nonStriker.runs} (${nonStriker.balls})` : '—'}
              </div>
            </div>
            <div className="rounded-2xl bg-[#111827] border border-white/10 p-4">
              <div className="text-xs text-slate-400">Bowler</div>
              <div className="text-lg font-bold mt-1">{bowler?.name ?? '—'}</div>
              <div className="font-mono text-2xl font-bold text-emerald-300 tabular-nums mt-1">
                {bowler ? `${bowler.wickets}/${bowler.runs} (${formatOvers(bowler.legalBalls)})` : '—'}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 pt-2">
            {recent.map((ev) => {
              const lbl = computeBallLabel(ev);
              return (
                <span
                  key={ev.id}
                  className={`min-w-[44px] h-11 px-2 rounded-xl border text-base font-mono font-bold inline-flex items-center justify-center ${
                    lbl.startsWith('W')
                      ? 'bg-red-500/25 border-red-400 text-red-200'
                      : lbl === '6'
                      ? 'bg-amber-400/25 border-amber-400 text-amber-200'
                      : lbl === '4'
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                      : 'bg-white/10 border-white/15 text-white'
                  }`}
                >
                  {lbl}
                </span>
              );
            })}
          </div>
        </div>
        <div className="pb-16" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 pt-3 pb-24 lg:pb-8 space-y-4">
      {/* Header Summary + Share Actions */}
      <div className="rounded-2xl bg-[#111827] border border-white/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-400">
            {match.title} · {match.rules.format}
            {match.venue ? ` · ${match.venue}` : ''}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white mt-0.5 tabular-nums">
            {battingTeam.name} · {inn.runs}/{inn.wickets}{' '}
            <span className="font-mono text-lg text-slate-300 font-medium">
              ({formatOvers(inn.legalBalls)} ov, RR {calcRunRate(inn.runs, inn.legalBalls)})
            </span>
          </h2>
          {match.status === 'COMPLETED' && match.resultText && (
            <p className="text-sm font-semibold text-emerald-300 mt-1">{match.resultText}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSubView('tv')}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#192438] hover:bg-[#23314D] text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Monitor className="w-4 h-4 text-amber-400" /> TV Board
          </button>
          <button
            type="button"
            onClick={() => exportScorecardAsPng(match)}
            className="min-h-[42px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-xs font-bold text-slate-950 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" /> PNG Card
          </button>
          <button
            type="button"
            onClick={onShareWhatsapp}
            className="min-h-[42px] px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-slate-950 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Share2 className="w-4 h-4" /> Share
          </button>
        </div>
      </div>

      {/* Innings Switcher */}
      {match.innings.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {match.innings.map((item, idx) => {
            const bt = getTeamById(match, item.battingTeamId);
            const active = safeIdx === idx;
            return (
              <button
                key={item.inningsNumber}
                type="button"
                onClick={() => setSelectedInningsIdx(idx)}
                className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer border transition-colors ${
                  active
                    ? 'bg-amber-400 border-amber-400 text-slate-950'
                    : 'bg-[#111827] border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                {bt.shortName} {item.isSuperOver ? 'Super Over' : `Inn ${item.inningsNumber}`} · {item.runs}/{item.wickets}
              </button>
            );
          })}
        </div>
      )}

      {/* Sub-view Segmented Control */}
      <div className="inline-flex bg-[#111827] border border-white/10 p-1 rounded-xl gap-1">
        {(
          [
            { id: 'card' as SubView, label: 'Scorecard' },
            { id: 'overs' as SubView, label: 'Commentary' },
            { id: 'charts' as SubView, label: 'Charts' },
          ]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubView(tab.id)}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subView === tab.id ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subView === 'card' && (
        <div className="space-y-4">
          {/* Batting Table */}
          <section className="rounded-2xl bg-[#111827] border border-white/10 overflow-hidden">
            <div className="px-4 py-3 border-b border-white/8 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Batting · {battingTeam.name}</h3>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {inn.runs}/{inn.wickets} ({formatOvers(inn.legalBalls)})
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[520px]">
                <thead>
                  <tr className="border-b border-white/8 text-[11px] text-slate-400 font-mono">
                    <th className="py-2.5 px-4 font-medium">Batter</th>
                    <th className="py-2.5 px-2 text-right font-medium">R</th>
                    <th className="py-2.5 px-2 text-right font-medium">B</th>
                    <th className="py-2.5 px-2 text-right font-medium">4s</th>
                    <th className="py-2.5 px-2 text-right font-medium">6s</th>
                    <th className="py-2.5 px-4 text-right font-medium">SR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6 text-xs sm:text-sm">
                  {batters.map((b) => (
                    <tr key={b.playerId}>
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-white">
                          {b.name}
                          {!b.isOut && !b.isRetiredHurt && (b.playerId === inn.strikerId || b.playerId === inn.nonStrikerId)
                            ? ' *'
                            : ''}
                        </div>
                        <div className="text-[11px] text-slate-400">{b.dismissalText}</div>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono font-bold tabular-nums text-white">{b.runs}</td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-300">{b.balls}</td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-emerald-300">{b.fours}</td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-amber-300">{b.sixes}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-300">
                        {calcStrikeRate(b.runs, b.balls)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-3 border-t border-white/8 text-xs text-slate-300 flex flex-wrap justify-between gap-2 bg-[#0E1420]">
              <span>
                Extras <span className="font-mono font-bold text-white">{inn.extras.total}</span>{' '}
                (w {inn.extras.wides}, nb {inn.extras.noBalls}, b {inn.extras.byes}, lb {inn.extras.legByes}
                {inn.extras.penalties ? `, p ${inn.extras.penalties}` : ''})
              </span>
              {didNotBat.length > 0 && (
                <span className="text-slate-400">
                  Yet to bat: {didNotBat.map((p) => p.name).join(', ')}
                </span>
              )}
            </div>
          </section>

          {/* Bowling Table */}
          <section className="rounded-2xl bg-[#111827] border border-white/10 overflow-hidden">
            <div className="px-4 py-3 border-b border-white/8">
              <h3 className="text-sm font-bold text-white">Bowling · {bowlingTeam.name}</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[560px]">
                <thead>
                  <tr className="border-b border-white/8 text-[11px] text-slate-400 font-mono">
                    <th className="py-2.5 px-4 font-medium">Bowler</th>
                    <th className="py-2.5 px-2 text-right font-medium">O</th>
                    <th className="py-2.5 px-2 text-right font-medium">M</th>
                    <th className="py-2.5 px-2 text-right font-medium">R</th>
                    <th className="py-2.5 px-2 text-right font-medium">W</th>
                    <th className="py-2.5 px-2 text-right font-medium">ECON</th>
                    <th className="py-2.5 px-2 text-right font-medium">0s</th>
                    <th className="py-2.5 px-2 text-right font-medium">WD</th>
                    <th className="py-2.5 px-4 text-right font-medium">NB</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6 text-xs sm:text-sm">
                  {bowlers.map((bw) => (
                    <tr key={bw.playerId}>
                      <td className="py-2.5 px-4 font-semibold text-white">{bw.name}</td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-200">
                        {formatOvers(bw.legalBalls)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-300">{bw.maidens}</td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-200">{bw.runs}</td>
                      <td className="py-2.5 px-2 text-right font-mono font-bold tabular-nums text-red-300">
                        {bw.wickets}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-amber-300">
                        {calcEconomy(bw.runs, bw.legalBalls)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-400">{bw.dots}</td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-400">{bw.wides}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-400">{bw.noBalls}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Fall of Wickets & Partnerships */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section className="rounded-2xl bg-[#111827] border border-white/10 p-4 space-y-2.5">
              <h3 className="text-sm font-bold text-white">Fall of Wickets</h3>
              {inn.fallOfWickets.length === 0 ? (
                <p className="text-xs text-slate-400">No wickets fallen in this innings yet.</p>
              ) : (
                <div className="space-y-2">
                  {inn.fallOfWickets.map((fow) => (
                    <div
                      key={fow.wicketNumber}
                      className="flex items-center justify-between gap-2 text-xs border-b border-white/6 pb-2 last:border-0 last:pb-0"
                    >
                      <span className="text-white font-medium">
                        {fow.wicketNumber}-{fow.score} · {fow.playerName}
                      </span>
                      <span className="font-mono text-slate-400 tabular-nums">{fow.oversText} ov</span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl bg-[#111827] border border-white/10 p-4 space-y-3">
              <h3 className="text-sm font-bold text-white">Partnerships</h3>
              {inn.partnerships.length === 0 ? (
                <p className="text-xs text-slate-400">No partnership data yet.</p>
              ) : (
                inn.partnerships.map((p, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-slate-300">
                      <span className="truncate">{p.batter1Name} ({p.batter1Runs})</span>
                      <span className="font-mono font-bold tabular-nums text-white px-2">
                        {p.totalRuns} ({p.totalBalls})
                      </span>
                      <span className="truncate">{p.batter2Name} ({p.batter2Runs})</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden flex">
                      <div
                        className="h-full bg-amber-400"
                        style={{
                          width: `${p.totalRuns > 0 ? (p.batter1Runs / p.totalRuns) * 100 : 50}%`,
                        }}
                      />
                      <div className="h-full bg-emerald-400 flex-1" />
                    </div>
                  </div>
                ))
              )}
            </section>
          </div>
        </div>
      )}

      {subView === 'overs' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(['ALL', 'FOUR', 'SIX', 'WICKET', 'EXTRAS'] as BallFilter[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setBallFilter(f)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  ballFilter === f
                    ? 'bg-amber-400 border-amber-400 text-slate-950'
                    : 'bg-[#111827] border-white/10 text-slate-300'
                }`}
              >
                {f === 'ALL' ? 'All Balls' : f === 'FOUR' ? '4s' : f === 'SIX' ? '6s' : f === 'WICKET' ? 'Wickets' : 'Extras'}
              </button>
            ))}
          </div>

          <section className="rounded-2xl bg-[#111827] border border-white/10 divide-y divide-white/8 overflow-hidden">
            {filteredEvents.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-400">No deliveries match this filter.</p>
            ) : (
              filteredEvents.map((ev) => {
                const lbl = computeBallLabel(ev);
                return (
                  <div key={ev.id} className="px-4 py-3 flex items-start gap-3">
                    <span
                      className={`min-w-[38px] h-7 px-1.5 rounded-md border text-[11px] font-mono font-bold inline-flex items-center justify-center shrink-0 ${
                        lbl.startsWith('W')
                          ? 'bg-red-500/20 border-red-500/40 text-red-300'
                          : lbl === '6'
                          ? 'bg-amber-400/20 border-amber-400/45 text-amber-300'
                          : lbl === '4'
                          ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                          : 'bg-[#1A2438] border-white/10 text-white'
                      }`}
                    >
                      {lbl}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">{ev.commentary}</p>
                      <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                        Over {ev.overNumber + 1}.{ev.ballInOver} · {ev.totalRuns} run{ev.totalRuns === 1 ? '' : 's'}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </section>
        </div>
      )}

      {subView === 'charts' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Manhattan Chart */}
          <section className="rounded-2xl bg-[#111827] border border-white/10 p-4 space-y-3">
            <h3 className="text-sm font-bold text-white">Runs per Over (Manhattan)</h3>
            {overSummaries.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">Score a few balls to view the chart.</p>
            ) : (
              <div className="w-full overflow-x-auto">
                <svg viewBox="0 0 420 200" className="w-full h-52">
                  <line x1="32" y1="168" x2="404" y2="168" stroke="rgba(255,255,255,0.18)" />
                  {overSummaries.map((ov, idx) => {
                    const barSlot = 368 / Math.max(overSummaries.length, 6);
                    const barW = Math.max(10, barSlot - 8);
                    const h = (ov.runs / chartStats.maxOverRuns) * 132;
                    const x = 36 + idx * barSlot;
                    const y = 168 - h;
                    return (
                      <g key={ov.overNumber}>
                        <rect
                          x={x}
                          y={y}
                          width={barW}
                          height={Math.max(2, h)}
                          rx={3}
                          fill={battingTeam.color}
                        />
                        <text
                          x={x + barW / 2}
                          y={y - 5}
                          textAnchor="middle"
                          fontSize="10"
                          fill="#E2E8F0"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {ov.runs}
                        </text>
                        {ov.wickets > 0 && (
                          <circle cx={x + barW / 2} cy={Math.max(10, y - 16)} r={4.5} fill="#EF4444" />
                        )}
                        <text
                          x={x + barW / 2}
                          y={184}
                          textAnchor="middle"
                          fontSize="10"
                          fill="#94A3B8"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {ov.overNumber + 1}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            )}
          </section>

          {/* Worm Chart */}
          <section className="rounded-2xl bg-[#111827] border border-white/10 p-4 space-y-3">
            <h3 className="text-sm font-bold text-white">Cumulative Score (Worm)</h3>
            {chartStats.series.every((s) => s.overs.length === 0) ? (
              <p className="text-xs text-slate-400 py-8 text-center">Score a few balls to view progression.</p>
            ) : (
              <div>
                <svg viewBox="0 0 420 200" className="w-full h-52">
                  <line x1="36" y1="168" x2="404" y2="168" stroke="rgba(255,255,255,0.18)" />
                  <line x1="36" y1="20" x2="36" y2="168" stroke="rgba(255,255,255,0.18)" />
                  {chartStats.series.map((s) => {
                    if (s.overs.length === 0) return null;
                    const pts = [
                      '36,168',
                      ...s.overs.map((o, i) => {
                        const x = 36 + ((i + 1) / Math.max(chartStats.maxOver, 1)) * 364;
                        const y = 168 - (o.cumulativeRuns / chartStats.maxCum) * 140;
                        return `${x.toFixed(1)},${y.toFixed(1)}`;
                      }),
                    ].join(' ');
                    return (
                      <polyline
                        key={s.id}
                        fill="none"
                        stroke={s.color}
                        strokeWidth={3}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={pts}
                      />
                    );
                  })}
                </svg>
                <div className="flex flex-wrap gap-4 text-xs text-slate-300 mt-1">
                  {chartStats.series.map((s) => (
                    <span key={s.id} className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-1 rounded" style={{ backgroundColor: s.color }} />
                      {s.label}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
