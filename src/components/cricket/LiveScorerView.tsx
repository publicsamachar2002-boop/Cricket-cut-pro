import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Flag,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Share2,
  ShieldAlert,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import {
  BallInput,
  CelebrateEvent,
  DISMISSAL_LABELS,
  DismissalType,
  ExtraType,
  FREE_HIT_ALLOWED_DISMISSALS,
  MatchState,
} from '../../types/cricket';
import {
  calcEconomy,
  calcRunRate,
  calcStrikeRate,
  computeBallLabel,
  computePowerplayActive,
  formatOvers,
  getActiveInnings,
  getCurrentOverEvents,
  getMaxWickets,
  getPlayerName,
  getTeamById,
  getTestTeamTotal,
} from '../../utils/cricketEngine';

interface LiveScorerViewProps {
  match: MatchState;
  celebration: CelebrateEvent | null;
  onScoreBall: (input: BallInput) => void;
  onUndo: () => void;
  onSwapStrike: () => void;
  onAssignNewBatter: (playerId: string) => void;
  onAssignBowler: (bowlerId: string) => void;
  onDeclareOrEndInnings: (declared: boolean) => void;
  onConsumeDrs: (side: 'BATTING' | 'BOWLING', retained: boolean) => void;
  onSetMatchStatus: (status: MatchState['status']) => void;
  onStartNextInnings: (params: {
    strikerId: string;
    nonStrikerId: string | null;
    bowlerId: string;
    enforceFollowOn?: boolean;
    isSuperOver?: boolean;
  }) => void;
  onOpenNewMatch: () => void;
  onOpenScorecard: () => void;
  onShareWhatsapp: () => void;
}

const ALL_DISMISSALS: DismissalType[] = [
  'BOWLED',
  'CAUGHT',
  'LBW',
  'RUN_OUT',
  'STUMPED',
  'CAUGHT_AND_BOWLED',
  'HIT_WICKET',
  'RETIRED_HURT',
  'RETIRED_OUT',
  'MANKAD',
  'OBSTRUCTING_FIELD',
  'HIT_BALL_TWICE',
  'TIMED_OUT',
];

type ExtraSheetMode = 'WIDE' | 'NO_BALL' | 'BYE' | 'LEG_BYE' | 'CUSTOM';

export const LiveScorerView: React.FC<LiveScorerViewProps> = ({
  match,
  celebration,
  onScoreBall,
  onUndo,
  onSwapStrike,
  onAssignNewBatter,
  onAssignBowler,
  onDeclareOrEndInnings,
  onConsumeDrs,
  onSetMatchStatus,
  onStartNextInnings,
  onOpenNewMatch,
  onOpenScorecard,
  onShareWhatsapp,
}) => {
  const inn = getActiveInnings(match);
  const battingTeam = getTeamById(match, inn.battingTeamId);
  const bowlingTeam = getTeamById(match, inn.bowlingTeamId);

  const [wicketSheetOpen, setWicketSheetOpen] = useState(false);
  const [extraSheet, setExtraSheet] = useState<ExtraSheetMode | null>(null);
  const [drsSheetOpen, setDrsSheetOpen] = useState(false);
  const [bowlerPickerOpen, setBowlerPickerOpen] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);

  // Wicket form state
  const [dismissalType, setDismissalType] = useState<DismissalType>(
    inn.nextFreeHit ? 'RUN_OUT' : 'BOWLED'
  );
  const [dismissedSide, setDismissedSide] = useState<'STRIKER' | 'NON_STRIKER'>('STRIKER');
  const [fielderName, setFielderName] = useState('');
  const [runsBeforeOut, setRunsBeforeOut] = useState(0);
  const [wicketExtra, setWicketExtra] = useState<'NONE' | 'WIDE' | 'NO_BALL'>('NONE');

  // No-Ball sheet state
  const [nbKind, setNbKind] = useState<'BAT' | 'BYE' | 'LEG_BYE'>('BAT');

  // DRS sheet state
  const [drsSide, setDrsSide] = useState<'BATTING' | 'BOWLING'>('BOWLING');
  const [drsOriginal, setDrsOriginal] = useState<'OUT' | 'NOT_OUT'>('NOT_OUT');
  const [drsOutcome, setDrsOutcome] = useState<'OUT' | 'NOT_OUT' | 'UMPIRES_CALL'>('OUT');
  const [drsReason, setDrsReason] = useState<'LBW' | 'CAUGHT_BEHIND' | 'STUMPING' | 'RUN_OUT'>('LBW');

  // Next innings opener state
  const [nextStriker, setNextStriker] = useState('');
  const [nextNonStriker, setNextNonStriker] = useState('');
  const [nextBowler, setNextBowler] = useState('');
  const [enforceFollowOn, setEnforceFollowOn] = useState(false);

  const striker = inn.strikerId ? inn.battingStats[inn.strikerId] : null;
  const nonStriker = inn.nonStrikerId ? inn.battingStats[inn.nonStrikerId] : null;
  const bowler = inn.currentBowlerId ? inn.bowlingStats[inn.currentBowlerId] : null;
  const overEvents = getCurrentOverEvents(inn);
  const isPowerplay = computePowerplayActive(match, inn);
  const currentPartnership = inn.partnerships.find((p) => p.isCurrent);

  const maxBalls = inn.isSuperOver
    ? 6
    : match.rules.oversPerInnings
    ? match.rules.oversPerInnings * 6
    : null;
  const ballsRemaining = maxBalls !== null ? Math.max(0, maxBalls - inn.legalBalls) : null;
  const runsNeeded = inn.target !== null ? Math.max(0, inn.target - inn.runs) : null;
  const requiredRR =
    runsNeeded !== null && ballsRemaining !== null && ballsRemaining > 0
      ? (runsNeeded / (ballsRemaining / 6)).toFixed(2)
      : null;

  const availableBatters = useMemo(() => {
    return battingTeam.players.filter((p) => {
      if (p.id === inn.strikerId || p.id === inn.nonStrikerId) return false;
      const st = inn.battingStats[p.id];
      if (!st) return true;
      return st.isRetiredHurt && !st.isOut;
    });
  }, [battingTeam.players, inn.strikerId, inn.nonStrikerId, inn.battingStats]);

  const showBowlerModal = bowlerPickerOpen || (inn.needsNewBowler && match.status === 'LIVE' && !inn.needsNewBatter);
  const showBatterModal = inn.needsNewBatter && match.status === 'LIVE' && availableBatters.length > 0;
  const canScore =
    match.status === 'LIVE' &&
    !inn.isCompleted &&
    Boolean(inn.strikerId) &&
    Boolean(inn.currentBowlerId) &&
    !inn.needsNewBatter &&
    !inn.needsNewBowler;

  const openWicketSheet = () => {
    setDismissalType(inn.nextFreeHit ? 'RUN_OUT' : 'BOWLED');
    setDismissedSide('STRIKER');
    setFielderName('');
    setRunsBeforeOut(0);
    setWicketExtra('NONE');
    setWicketSheetOpen(true);
  };

  const handleConfirmWicket = () => {
    const outId =
      dismissalType === 'MANKAD'
        ? inn.nonStrikerId ?? inn.strikerId ?? undefined
        : dismissalType === 'RUN_OUT' || dismissalType === 'RETIRED_HURT' || dismissalType === 'RETIRED_OUT'
        ? dismissedSide === 'NON_STRIKER' && inn.nonStrikerId
          ? inn.nonStrikerId
          : inn.strikerId ?? undefined
        : inn.strikerId ?? undefined;

    onScoreBall({
      isWicket: true,
      dismissalType,
      dismissedPlayerId: outId,
      fielderName: fielderName.trim() || undefined,
      runsBeforeRunOut: runsBeforeOut,
      runsOffBat: wicketExtra === 'NONE' && dismissalType === 'RUN_OUT' ? runsBeforeOut : 0,
      extraType: wicketExtra === 'NONE' ? undefined : (wicketExtra as ExtraType),
      additionalRuns: wicketExtra !== 'NONE' ? runsBeforeOut : 0,
    });
    setWicketSheetOpen(false);
  };

  const handleConfirmDrs = () => {
    const retained =
      drsOutcome === 'UMPIRES_CALL' ||
      (drsSide === 'BOWLING' && drsOutcome === 'OUT') ||
      (drsSide === 'BATTING' && drsOutcome === 'NOT_OUT');
    onConsumeDrs(drsSide, retained);

    if (drsOutcome === 'OUT' && drsOriginal === 'NOT_OUT') {
      const mappedDismissal: DismissalType =
        drsReason === 'LBW' ? 'LBW' : drsReason === 'STUMPING' ? 'STUMPED' : drsReason === 'RUN_OUT' ? 'RUN_OUT' : 'CAUGHT';
      onScoreBall({
        isWicket: true,
        dismissalType: mappedDismissal,
        dismissedPlayerId: inn.strikerId ?? undefined,
        drsSummary: `DRS Overturned · ${drsReason.replace('_', ' ')}`,
      });
    }
    setDrsSheetOpen(false);
  };

  // Next innings candidates
  const isFollowOnEligible = useMemo(() => {
    if (match.rules.format !== 'TEST' || inn.inningsNumber !== 2) return false;
    const team1Total = getTestTeamTotal(match, match.innings[0].battingTeamId);
    const team2Total = getTestTeamTotal(match, inn.battingTeamId);
    return team1Total - team2Total >= match.rules.followOnLead;
  }, [match, inn]);

  const upcomingBatTeam = useMemo(() => {
    if (match.rules.format === 'TEST' && inn.inningsNumber === 2 && enforceFollowOn) {
      return getTeamById(match, inn.battingTeamId);
    }
    return getTeamById(match, inn.bowlingTeamId);
  }, [match, inn, enforceFollowOn]);

  const upcomingBowlTeam = upcomingBatTeam.id === match.teamA.id ? match.teamB : match.teamA;

  const recentFeed = useMemo(() => [...inn.events].reverse().slice(0, 10), [inn.events]);

  const getBallChipStyle = (label: string) => {
    if (label.startsWith('W')) return 'bg-red-500/20 text-red-300 border-red-500/40';
    if (label === '6') return 'bg-amber-400/20 text-amber-300 border-amber-400/45';
    if (label === '4') return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/45';
    if (label.includes('wd') || label.includes('nb') || label.includes('b') || label.includes('P')) {
      return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
    }
    if (label === '•') return 'bg-white/5 text-slate-400 border-white/10';
    return 'bg-[#1B253A] text-white border-white/12';
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 pt-3 pb-24 lg:pb-8">
      {/* Live Celebration Toast */}
      {celebration && (
        <div
          role="status"
          className={`mb-3 rounded-xl px-4 py-2.5 flex items-center justify-between border transition-all ${
            celebration.type === 'WICKET'
              ? 'bg-red-500/15 border-red-500/40 text-red-200'
              : celebration.type === 'SIX' || celebration.type === 'CENTURY' || celebration.type === 'FIFTY'
              ? 'bg-amber-400/15 border-amber-400/45 text-amber-200'
              : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
          }`}
        >
          <div>
            <p className="font-display text-lg font-bold tracking-wide leading-tight">
              {celebration.title}
            </p>
            {celebration.subtitle && (
              <p className="text-xs opacity-90">{celebration.subtitle}</p>
            )}
          </div>
          <span className="font-mono text-xs opacity-80">{match.rules.format}</span>
        </div>
      )}

      {/* Main 2-column responsive layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Scoreboard Hero + Batters + Bowler + Big Scoring Keypad */}
        <div className="lg:col-span-7 space-y-3">
          {/* Scoreboard Hero Card */}
          <section className="rounded-2xl bg-[#111827] border border-white/10 overflow-hidden">
            <div className="h-1" style={{ backgroundColor: battingTeam.color }} />
            <div className="p-4 sm:p-5">
              {/* Quiet unboxed metadata line */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 mb-2">
                <span className="truncate">
                  {match.title} · {match.rules.format}
                  {match.rules.oversPerInnings ? ` (${match.rules.oversPerInnings} ov)` : ''}
                  {' · '}
                  {inn.isSuperOver ? 'Super Over' : `Innings ${inn.inningsNumber}`}
                  {isPowerplay ? ' · Powerplay' : ''}
                </span>
                <span className="font-mono tabular-nums text-slate-300">
                  {match.status === 'LIVE' ? 'LIVE' : match.status.replace(/_/g, ' ')}
                </span>
              </div>

              {/* Team Score Row */}
              <div className="flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2.5 flex-wrap">
                    <span className="font-display text-2xl sm:text-3xl font-bold text-white truncate">
                      {battingTeam.shortName}
                    </span>
                    <span className="font-display text-5xl sm:text-6xl font-extrabold tabular-nums text-white leading-none">
                      {inn.runs}/{inn.wickets}
                    </span>
                    <span className="font-mono text-base sm:text-lg tabular-nums text-slate-300">
                      ({formatOvers(inn.legalBalls)} ov)
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5">
                    vs {bowlingTeam.name}
                    {inn.target !== null && match.status === 'LIVE' && (
                      <>
                        {' · '}
                        <span className="text-emerald-300 font-semibold">
                          Target {inn.target} · Need {runsNeeded}
                          {ballsRemaining !== null ? ` off ${ballsRemaining} balls` : ''}
                        </span>
                      </>
                    )}
                    {match.status === 'COMPLETED' && match.resultText && (
                      <>
                        {' · '}
                        <span className="text-amber-300 font-semibold">{match.resultText}</span>
                      </>
                    )}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-mono text-sm sm:text-base font-bold tabular-nums text-amber-300">
                    CRR {calcRunRate(inn.runs, inn.legalBalls)}
                  </div>
                  {requiredRR && match.status === 'LIVE' ? (
                    <div className="font-mono text-xs tabular-nums text-emerald-300">
                      RRR {requiredRR}
                    </div>
                  ) : (
                    inn.legalBalls > 0 && maxBalls && (
                      <div className="font-mono text-xs tabular-nums text-slate-400">
                        Proj {Math.round((inn.runs / inn.legalBalls) * maxBalls)}
                      </div>
                    )
                  )}
                </div>
              </div>

              {/* Free Hit Alert Strip */}
              {inn.nextFreeHit && match.status === 'LIVE' && (
                <div className="mt-3 rounded-lg bg-amber-400/15 border border-amber-400/45 px-3 py-2 flex items-center justify-between text-xs font-bold text-amber-200">
                  <span>FREE HIT ACTIVE</span>
                  <span className="font-normal text-amber-100/90">
                    Only Run Out / Obstructing allowed
                  </span>
                </div>
              )}

              {/* Extras & DRS quick line */}
              <div className="mt-3 pt-3 border-t border-white/8 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span className="font-mono tabular-nums">
                  Extras {inn.extras.total} (w{inn.extras.wides} nb{inn.extras.noBalls} b{inn.extras.byes} lb{inn.extras.legByes}
                  {inn.extras.penalties ? ` p${inn.extras.penalties}` : ''})
                </span>
                {match.rules.drsEnabled && (
                  <span className="font-mono tabular-nums">
                    DRS {battingTeam.shortName}:{inn.battingReviewsLeft} · {bowlingTeam.shortName}:{inn.bowlingReviewsLeft}
                  </span>
                )}
              </div>
            </div>
          </section>

          {/* Batters & Bowler Strip */}
          <section className="rounded-2xl bg-[#111827] border border-white/10 divide-y divide-white/8 overflow-hidden">
            {/* Striker & Non-Striker */}
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-white/8">
              {[
                { entry: striker, isStriker: true, label: 'Striker' },
                { entry: nonStriker, isStriker: false, label: 'Non-Striker' },
              ].map(({ entry, isStriker, label }) => (
                <button
                  key={label}
                  type="button"
                  onClick={onSwapStrike}
                  disabled={!inn.nonStrikerId}
                  className="px-4 py-3 text-left flex items-center justify-between gap-2 hover:bg-white/[0.03] transition-colors cursor-pointer disabled:cursor-default min-h-[60px]"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                      <span>{label}</span>
                      {isStriker && (
                        <span className="text-amber-400 font-bold">· On Strike</span>
                      )}
                    </div>
                    <div className="text-sm font-semibold text-white truncate">
                      {entry ? `${entry.name}${isStriker ? ' *' : ''}` : 'Select Batter'}
                    </div>
                  </div>
                  {entry && (
                    <div className="text-right shrink-0 font-mono tabular-nums">
                      <div className="text-base font-bold text-white leading-tight">
                        {entry.runs}
                        <span className="text-xs font-normal text-slate-400 ml-1">
                          ({entry.balls})
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        4s:{entry.fours} 6s:{entry.sixes} SR:{calcStrikeRate(entry.runs, entry.balls)}
                      </div>
                    </div>
                  )}
                </button>
              ))}
            </div>

            {/* Active Bowler */}
            <div className="px-4 py-3 flex items-center justify-between gap-2 min-h-[58px]">
              <div className="min-w-0">
                <div className="text-[11px] text-slate-400">
                  Bowler · {bowlingTeam.shortName}
                </div>
                <div className="text-sm font-semibold text-white truncate">
                  {bowler?.name ?? 'Select Bowler'}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {bowler && (
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-sm font-bold text-white">
                      {bowler.wickets}/{bowler.runs}
                      <span className="text-xs font-normal text-slate-400 ml-1">
                        ({formatOvers(bowler.legalBalls)})
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Econ {calcEconomy(bowler.runs, bowler.legalBalls)} · M:{bowler.maidens}
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setBowlerPickerOpen(true)}
                  className="min-h-[40px] px-3 rounded-lg bg-[#1A2438] hover:bg-[#24324E] text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
                >
                  Change
                </button>
              </div>
            </div>

            {/* Current Over Balls */}
            <div className="px-4 py-3 flex items-center justify-between gap-2 bg-[#0E1420]">
              <span className="text-xs text-slate-400 shrink-0 font-mono">
                Over {Math.floor((inn.needsNewBowler && inn.legalBalls > 0 ? inn.legalBalls - 1 : inn.legalBalls) / 6) + 1}
              </span>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {overEvents.length === 0 ? (
                  <span className="text-xs text-slate-500">Tap a run below to score first ball</span>
                ) : (
                  overEvents.map((ev) => {
                    const lbl = computeBallLabel(ev);
                    return (
                      <span
                        key={ev.id}
                        className={`min-w-[32px] h-8 px-1.5 rounded-lg border text-xs font-mono font-bold inline-flex items-center justify-center shrink-0 ${getBallChipStyle(lbl)}`}
                      >
                        {lbl}
                      </span>
                    );
                  })
                )}
              </div>
            </div>
          </section>

          {/* Status Banner if Break / Complete / Tied */}
          {match.status !== 'LIVE' && (
            <section className="rounded-2xl bg-[#141E30] border border-amber-400/35 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
                  <div>
                    <h3 className="font-display text-xl font-bold text-white leading-tight">
                      {match.status === 'INNINGS_BREAK'
                        ? 'Innings Complete'
                        : match.status === 'TIED_SUPER_OVER_READY'
                        ? 'Match Tied — Super Over Ready'
                        : match.status === 'COMPLETED'
                        ? match.resultText || 'Match Finished'
                        : match.status.replace(/_/g, ' ')}
                    </h3>
                    {match.status === 'COMPLETED' && match.playerOfMatch && (
                      <p className="text-xs text-slate-300">
                        Player of the Match: <span className="text-amber-300 font-semibold">{match.playerOfMatch}</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {(match.status === 'DRINKS' || match.status === 'RAIN_DELAY') && (
                <button
                  type="button"
                  onClick={() => onSetMatchStatus('LIVE')}
                  className="w-full min-h-[48px] rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm cursor-pointer"
                >
                  Resume Match
                </button>
              )}

              {(match.status === 'INNINGS_BREAK' || match.status === 'TIED_SUPER_OVER_READY') && (
                <div className="space-y-3 pt-1">
                  {isFollowOnEligible && (
                    <label className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#0B0F17] border border-white/10 text-xs text-slate-200 cursor-pointer">
                      <span>Enforce Follow-On ({battingTeam.name} bats again)</span>
                      <input
                        type="checkbox"
                        checked={enforceFollowOn}
                        onChange={(e) => setEnforceFollowOn(e.target.checked)}
                        className="w-4 h-4 accent-amber-400"
                      />
                    </label>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select
                      value={nextStriker || upcomingBatTeam.players[0]?.id || ''}
                      onChange={(e) => setNextStriker(e.target.value)}
                      className="min-h-[44px] rounded-xl bg-[#0B0F17] border border-white/10 px-2.5 text-xs text-white"
                    >
                      {upcomingBatTeam.players.map((p) => (
                        <option key={p.id} value={p.id}>
                          Striker: {p.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={
                        nextNonStriker ||
                        upcomingBatTeam.players.find(
                          (p) => p.id !== (nextStriker || upcomingBatTeam.players[0]?.id)
                        )?.id ||
                        ''
                      }
                      onChange={(e) => setNextNonStriker(e.target.value)}
                      className="min-h-[44px] rounded-xl bg-[#0B0F17] border border-white/10 px-2.5 text-xs text-white"
                    >
                      {upcomingBatTeam.players
                        .filter((p) => p.id !== (nextStriker || upcomingBatTeam.players[0]?.id))
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            Non-Striker: {p.name}
                          </option>
                        ))}
                    </select>
                    <select
                      value={nextBowler || upcomingBowlTeam.players[0]?.id || ''}
                      onChange={(e) => setNextBowler(e.target.value)}
                      className="min-h-[44px] rounded-xl bg-[#0B0F17] border border-white/10 px-2.5 text-xs text-white"
                    >
                      {upcomingBowlTeam.players.map((p) => (
                        <option key={p.id} value={p.id}>
                          Bowler: {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const sId = nextStriker || upcomingBatTeam.players[0]?.id;
                      const nsId =
                        nextNonStriker ||
                        upcomingBatTeam.players.find((p) => p.id !== sId)?.id ||
                        null;
                      const bId = nextBowler || upcomingBowlTeam.players[0]?.id;
                      if (!sId || !bId) return;
                      onStartNextInnings({
                        strikerId: sId,
                        nonStrikerId: nsId,
                        bowlerId: bId,
                        enforceFollowOn,
                        isSuperOver:
                          match.status === 'TIED_SUPER_OVER_READY' ||
                          (inn.isSuperOver && match.innings.filter((i) => i.isSuperOver).length % 2 === 1),
                      });
                    }}
                    className="w-full min-h-[48px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm cursor-pointer"
                  >
                    {match.status === 'TIED_SUPER_OVER_READY'
                      ? 'Start Super Over'
                      : `Start ${upcomingBatTeam.shortName} Innings`}
                  </button>
                </div>
              )}

              {match.status === 'COMPLETED' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={onOpenScorecard}
                    className="min-h-[46px] rounded-xl bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Full Scorecard
                  </button>
                  <button
                    type="button"
                    onClick={onShareWhatsapp}
                    className="min-h-[46px] rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" /> Share
                  </button>
                  <button
                    type="button"
                    onClick={onOpenNewMatch}
                    className="col-span-2 sm:col-span-1 min-h-[46px] rounded-xl bg-[#1E2A40] text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> New Match
                  </button>
                </div>
              )}
            </section>
          )}

          {/* ONE-TAP ANDROID THUMB SCORING KEYPAD */}
          <section className="rounded-2xl bg-[#111827] border border-white/10 p-3 sm:p-4 space-y-2.5">
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: '0', sub: 'Dot', val: 0, cls: 'bg-[#182235] hover:bg-[#22304A] text-white' },
                { label: '1', sub: 'Single', val: 1, cls: 'bg-[#182235] hover:bg-[#22304A] text-white' },
                { label: '2', sub: 'Double', val: 2, cls: 'bg-[#182235] hover:bg-[#22304A] text-white' },
                { label: '3', sub: 'Triple', val: 3, cls: 'bg-[#182235] hover:bg-[#22304A] text-white' },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  disabled={!canScore}
                  onClick={() => onScoreBall({ runsOffBat: btn.val })}
                  className={`min-h-[60px] sm:min-h-[66px] rounded-xl border border-white/10 flex flex-col items-center justify-center transition-transform active:scale-95 disabled:opacity-40 cursor-pointer ${btn.cls}`}
                >
                  <span className="font-display text-3xl font-extrabold leading-none tabular-nums">
                    {btn.label}
                  </span>
                  <span className="text-[11px] text-slate-400 mt-0.5">{btn.sub}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                disabled={!canScore}
                onClick={() => onScoreBall({ runsOffBat: 4 })}
                className="min-h-[64px] sm:min-h-[70px] rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/45 text-emerald-200 flex flex-col items-center justify-center transition-transform active:scale-95 disabled:opacity-40 cursor-pointer"
              >
                <span className="font-display text-3xl font-extrabold leading-none">4</span>
                <span className="text-[11px] font-medium">Chauka</span>
              </button>
              <button
                type="button"
                disabled={!canScore}
                onClick={() => onScoreBall({ runsOffBat: 6 })}
                className="min-h-[64px] sm:min-h-[70px] rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/50 text-amber-200 flex flex-col items-center justify-center transition-transform active:scale-95 disabled:opacity-40 cursor-pointer"
              >
                <span className="font-display text-3xl font-extrabold leading-none">6</span>
                <span className="text-[11px] font-medium">Chhakka</span>
              </button>
              <button
                type="button"
                disabled={!canScore}
                onClick={() => setExtraSheet('CUSTOM')}
                className="min-h-[64px] sm:min-h-[70px] rounded-xl bg-[#182235] hover:bg-[#22304A] border border-white/10 text-slate-100 flex flex-col items-center justify-center transition-transform active:scale-95 disabled:opacity-40 cursor-pointer"
              >
                <span className="font-display text-2xl font-bold leading-none">5+</span>
                <span className="text-[11px] text-slate-400 mt-0.5">Runs</span>
              </button>
              <button
                type="button"
                disabled={!canScore}
                onClick={openWicketSheet}
                className="min-h-[64px] sm:min-h-[70px] rounded-xl bg-red-500/25 hover:bg-red-500/35 border border-red-500/50 text-red-200 flex flex-col items-center justify-center transition-transform active:scale-95 disabled:opacity-40 cursor-pointer"
              >
                <span className="font-display text-2xl font-extrabold leading-none">OUT</span>
                <span className="text-[11px] font-medium mt-0.5">Wicket</span>
              </button>
            </div>

            {/* Extras Row */}
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: 'WIDE' as ExtraSheetMode, label: 'WD', sub: 'Wide' },
                { id: 'NO_BALL' as ExtraSheetMode, label: 'NB', sub: 'No Ball' },
                { id: 'BYE' as ExtraSheetMode, label: 'B', sub: 'Bye' },
                { id: 'LEG_BYE' as ExtraSheetMode, label: 'LB', sub: 'Leg Bye' },
              ].map((ext) => (
                <button
                  key={ext.id}
                  type="button"
                  disabled={!canScore}
                  onClick={() => {
                    setNbKind('BAT');
                    setExtraSheet(ext.id);
                  }}
                  className="min-h-[50px] rounded-xl bg-[#141E30] hover:bg-[#1D2B44] border border-sky-400/25 text-sky-200 flex flex-col items-center justify-center transition-transform active:scale-95 disabled:opacity-40 cursor-pointer"
                >
                  <span className="font-mono text-sm font-bold leading-none">{ext.label}</span>
                  <span className="text-[10px] text-slate-400 mt-0.5">{ext.sub}</span>
                </button>
              ))}
            </div>

            {/* Utility Row */}
            <div className="grid grid-cols-4 gap-2 pt-1">
              <button
                type="button"
                disabled={match.history.length === 0}
                onClick={onUndo}
                className="min-h-[46px] rounded-xl bg-[#172033] hover:bg-[#212D46] text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-35 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Undo
              </button>
              <button
                type="button"
                disabled={!inn.nonStrikerId}
                onClick={onSwapStrike}
                className="min-h-[46px] rounded-xl bg-[#172033] hover:bg-[#212D46] text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-35 cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" /> Swap
              </button>
              <button
                type="button"
                disabled={!match.rules.drsEnabled || match.status !== 'LIVE'}
                onClick={() => setDrsSheetOpen(true)}
                className="min-h-[46px] rounded-xl bg-[#172033] hover:bg-[#212D46] text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-35 cursor-pointer"
              >
                <ShieldAlert className="w-3.5 h-3.5" /> DRS
              </button>
              <button
                type="button"
                onClick={() => setMoreSheetOpen(true)}
                className="min-h-[46px] rounded-xl bg-[#172033] hover:bg-[#212D46] text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <MoreHorizontal className="w-4 h-4" /> More
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: Live Partnership + Quick Commentary Feed (visible below on mobile, side-by-side on desktop) */}
        <aside className="lg:col-span-5 space-y-3">
          {/* Partnership Card */}
          {currentPartnership && (
            <div className="rounded-2xl bg-[#111827] border border-white/10 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Current Partnership</span>
                <span className="font-mono font-bold tabular-nums text-white">
                  {currentPartnership.totalRuns} ({currentPartnership.totalBalls})
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-200">
                <span className="truncate">{currentPartnership.batter1Name}</span>
                <span className="font-mono tabular-nums text-slate-300">
                  {currentPartnership.batter1Runs} ({currentPartnership.batter1Balls}) · {currentPartnership.batter2Runs} ({currentPartnership.batter2Balls})
                </span>
                <span className="truncate">{currentPartnership.batter2Name}</span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden flex">
                <div
                  className="h-full bg-amber-400"
                  style={{
                    width: `${
                      currentPartnership.totalRuns > 0
                        ? (currentPartnership.batter1Runs / currentPartnership.totalRuns) * 100
                        : 50
                    }%`,
                  }}
                />
                <div className="h-full bg-emerald-400 flex-1" />
              </div>
            </div>
          )}

          {/* Ball-by-Ball Commentary Feed */}
          <div className="rounded-2xl bg-[#111827] border border-white/10 overflow-hidden">
            <div className="px-4 py-3 border-b border-white/8 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Live Commentary</h3>
              <button
                type="button"
                onClick={onOpenScorecard}
                className="text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                Full Scorecard
              </button>
            </div>
            <div className="divide-y divide-white/8 max-h-[380px] overflow-y-auto">
              {recentFeed.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No balls bowled yet. Start scoring using the keypad.
                </div>
              ) : (
                recentFeed.map((ev) => {
                  const lbl = computeBallLabel(ev);
                  return (
                    <div key={ev.id} className="px-4 py-3 flex items-start gap-3">
                      <span
                        className={`min-w-[36px] h-7 px-1.5 rounded-md border text-[11px] font-mono font-bold inline-flex items-center justify-center shrink-0 mt-0.5 ${getBallChipStyle(lbl)}`}
                      >
                        {lbl}
                      </span>
                      <p className="text-xs text-slate-200 leading-relaxed">{ev.commentary}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Quick Share Bar */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onShareWhatsapp}
              className="min-h-[46px] rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-4 h-4" /> WhatsApp Share
            </button>
            <button
              type="button"
              onClick={onOpenNewMatch}
              className="min-h-[46px] rounded-xl bg-[#182235] hover:bg-[#22304A] border border-white/10 text-slate-100 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> New Match
            </button>
          </div>
        </aside>
      </div>

      {/* WICKET / OUT SHEET (All 13 Dismissals + Free Hit Protection) */}
      {wicketSheetOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4">
          <div className="w-full max-w-lg max-h-[90dvh] rounded-t-3xl sm:rounded-2xl bg-[#111827] border border-white/10 flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-display text-2xl font-bold text-white leading-tight">
                  Record Wicket / Dismissal
                </h3>
                {inn.nextFreeHit && (
                  <p className="text-xs text-amber-300">
                    Free Hit active — only Run Out / Obstructing allowed
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setWicketSheetOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {ALL_DISMISSALS.map((type) => {
                  const blocked = inn.nextFreeHit && !FREE_HIT_ALLOWED_DISMISSALS.includes(type);
                  return (
                    <button
                      key={type}
                      type="button"
                      disabled={blocked}
                      onClick={() => setDismissalType(type)}
                      className={`min-h-[44px] px-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed ${
                        dismissalType === type
                          ? 'bg-red-500 border-red-400 text-white'
                          : 'bg-[#182235] border-white/10 text-slate-200 hover:border-red-400/50'
                      }`}
                    >
                      {DISMISSAL_LABELS[type]}
                    </button>
                  );
                })}
              </div>

              {(dismissalType === 'RUN_OUT' || dismissalType === 'RETIRED_HURT' || dismissalType === 'RETIRED_OUT') && (
                <div className="space-y-2">
                  <span className="text-xs text-slate-400">Which batter?</span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDismissedSide('STRIKER')}
                      className={`min-h-[44px] rounded-xl text-xs font-semibold border cursor-pointer truncate px-2 ${
                        dismissedSide === 'STRIKER'
                          ? 'bg-amber-400 border-amber-400 text-slate-950'
                          : 'bg-[#0B0F17] border-white/10 text-slate-200'
                      }`}
                    >
                      {striker?.name ?? 'Striker'} *
                    </button>
                    <button
                      type="button"
                      disabled={!nonStriker}
                      onClick={() => setDismissedSide('NON_STRIKER')}
                      className={`min-h-[44px] rounded-xl text-xs font-semibold border cursor-pointer truncate px-2 disabled:opacity-35 ${
                        dismissedSide === 'NON_STRIKER'
                          ? 'bg-amber-400 border-amber-400 text-slate-950'
                          : 'bg-[#0B0F17] border-white/10 text-slate-200'
                      }`}
                    >
                      {nonStriker?.name ?? 'Non-Striker'}
                    </button>
                  </div>
                </div>
              )}

              {(dismissalType === 'CAUGHT' || dismissalType === 'STUMPED' || dismissalType === 'RUN_OUT') && (
                <div className="space-y-1.5">
                  <span className="text-xs text-slate-400">
                    {dismissalType === 'STUMPED' ? 'Wicket-keeper' : 'Fielder'} ({bowlingTeam.shortName})
                  </span>
                  <select
                    value={fielderName}
                    onChange={(e) => setFielderName(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl bg-[#0B0F17] border border-white/10 px-3 text-sm text-white"
                  >
                    <option value="">Select fielder...</option>
                    {bowlingTeam.players.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {(dismissalType === 'RUN_OUT' || dismissalType === 'STUMPED') && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-xs text-slate-400">Runs completed</span>
                    <div className="grid grid-cols-4 gap-1 mt-1">
                      {[0, 1, 2, 3].map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setRunsBeforeOut(r)}
                          className={`min-h-[40px] rounded-lg text-xs font-mono font-bold border cursor-pointer ${
                            runsBeforeOut === r
                              ? 'bg-amber-400 border-amber-400 text-slate-950'
                              : 'bg-[#0B0F17] border-white/10 text-slate-200'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400">Extra on ball</span>
                    <select
                      value={wicketExtra}
                      onChange={(e) => setWicketExtra(e.target.value as 'NONE' | 'WIDE' | 'NO_BALL')}
                      className="mt-1 w-full min-h-[40px] rounded-lg bg-[#0B0F17] border border-white/10 px-2 text-xs text-white"
                    >
                      <option value="NONE">Legal ball</option>
                      <option value="WIDE">Wide ball</option>
                      <option value="NO_BALL">No ball</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-white/10 shrink-0">
              <button
                type="button"
                onClick={handleConfirmWicket}
                className="w-full min-h-[50px] rounded-xl bg-red-500 hover:bg-red-400 text-white font-bold text-sm cursor-pointer"
              >
                Confirm {DISMISSAL_LABELS[dismissalType]}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EXTRAS & CUSTOM RUNS SHEET */}
      {extraSheet && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => setExtraSheet(null)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-[#111827] border border-white/10 p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-white">
                {extraSheet === 'WIDE' && 'Wide Ball (+ Extra Runs)'}
                {extraSheet === 'NO_BALL' && 'No Ball (Triggers Free Hit)'}
                {extraSheet === 'BYE' && 'Bye Runs'}
                {extraSheet === 'LEG_BYE' && 'Leg Bye Runs'}
                {extraSheet === 'CUSTOM' && 'Custom Runs (5+)'}
              </h3>
              <button
                type="button"
                onClick={() => setExtraSheet(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {extraSheet === 'NO_BALL' && (
              <div className="grid grid-cols-3 gap-1.5 bg-[#0B0F17] p-1 rounded-xl">
                {[
                  { k: 'BAT' as const, label: 'Off Bat' },
                  { k: 'BYE' as const, label: 'Bye' },
                  { k: 'LEG_BYE' as const, label: 'Leg Bye' },
                ].map((opt) => (
                  <button
                    key={opt.k}
                    type="button"
                    onClick={() => setNbKind(opt.k)}
                    className={`min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer ${
                      nbKind === opt.k ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              {extraSheet === 'WIDE' &&
                [0, 1, 2, 3, 4].map((add) => (
                  <button
                    key={add}
                    type="button"
                    onClick={() => {
                      onScoreBall({ extraType: 'WIDE', extraRuns: match.rules.wideRuns, additionalRuns: add });
                      setExtraSheet(null);
                    }}
                    className="min-h-[54px] rounded-xl bg-[#182235] hover:bg-sky-500/25 border border-sky-400/30 text-white font-mono font-bold text-sm cursor-pointer"
                  >
                    WD{add > 0 ? ` + ${add}` : ''}
                  </button>
                ))}

              {extraSheet === 'NO_BALL' &&
                [0, 1, 2, 3, 4, 6].map((add) => (
                  <button
                    key={add}
                    type="button"
                    onClick={() => {
                      onScoreBall({
                        extraType: 'NO_BALL',
                        extraRuns: match.rules.noBallRuns,
                        runsOffBat: nbKind === 'BAT' ? add : 0,
                        additionalRuns: add,
                        nbSecondaryExtra: nbKind === 'BAT' ? undefined : nbKind,
                      });
                      setExtraSheet(null);
                    }}
                    className="min-h-[54px] rounded-xl bg-[#182235] hover:bg-amber-400/25 border border-amber-400/35 text-white font-mono font-bold text-sm cursor-pointer"
                  >
                    NB{add > 0 ? ` + ${add}` : ''}
                  </button>
                ))}

              {(extraSheet === 'BYE' || extraSheet === 'LEG_BYE') &&
                [1, 2, 3, 4, 5].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      onScoreBall({ extraType: extraSheet, extraRuns: r });
                      setExtraSheet(null);
                    }}
                    className="min-h-[54px] rounded-xl bg-[#182235] hover:bg-emerald-500/25 border border-white/12 text-white font-mono font-bold text-sm cursor-pointer"
                  >
                    {r} {extraSheet === 'BYE' ? 'Bye' : 'LB'}
                  </button>
                ))}

              {extraSheet === 'CUSTOM' &&
                [5, 7, 8, 9, 10, 12].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      onScoreBall({ runsOffBat: r });
                      setExtraSheet(null);
                    }}
                    className="min-h-[54px] rounded-xl bg-[#182235] hover:bg-amber-400/25 border border-white/12 text-white font-mono font-bold text-base cursor-pointer"
                  >
                    +{r}
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* NEW BATTER PICKER */}
      {showBatterModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4">
          <div className="w-full max-w-md max-h-[80dvh] rounded-t-3xl sm:rounded-2xl bg-[#111827] border border-white/10 flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10">
              <h3 className="font-display text-2xl font-bold text-white flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-amber-400" />
                Select Next Batter
              </h3>
              <p className="text-xs text-slate-400">{battingTeam.name}</p>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {availableBatters.map((p) => {
                const prev = inn.battingStats[p.id];
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onAssignNewBatter(p.id)}
                    className="w-full min-h-[50px] px-4 rounded-xl bg-[#182235] hover:bg-[#23314D] border border-white/8 flex items-center justify-between text-sm font-medium text-white cursor-pointer"
                  >
                    <span>{p.name}</span>
                    <span className="text-xs text-slate-400 font-mono">
                      {prev?.isRetiredHurt ? `Ret. Hurt (${prev.runs}*)` : p.role ?? 'BAT'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* NEW BOWLER PICKER */}
      {showBowlerModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4">
          <div className="w-full max-w-md max-h-[80dvh] rounded-t-3xl sm:rounded-2xl bg-[#111827] border border-white/10 flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <div>
                <h3 className="font-display text-2xl font-bold text-white">
                  {inn.needsNewBowler ? 'Over Complete — Select Bowler' : 'Change Bowler'}
                </h3>
                <p className="text-xs text-slate-400">{bowlingTeam.name}</p>
              </div>
              {!inn.needsNewBowler && (
                <button
                  type="button"
                  onClick={() => setBowlerPickerOpen(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {bowlingTeam.players.map((p) => {
                const st = inn.bowlingStats[p.id];
                const isLastOverBowler =
                  inn.needsNewBowler && p.id === inn.lastBowlerId && bowlingTeam.players.length > 2;
                const quotaFull =
                  match.rules.maxOversPerBowler !== null &&
                  st &&
                  Math.floor(st.legalBalls / 6) >= match.rules.maxOversPerBowler;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={isLastOverBowler || Boolean(quotaFull)}
                    onClick={() => {
                      onAssignBowler(p.id);
                      setBowlerPickerOpen(false);
                    }}
                    className="w-full min-h-[52px] px-4 rounded-xl bg-[#182235] hover:bg-[#23314D] border border-white/8 flex items-center justify-between text-left disabled:opacity-35 cursor-pointer"
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">{p.name}</div>
                      {isLastOverBowler && (
                        <div className="text-[11px] text-amber-300">Bowled last over</div>
                      )}
                      {quotaFull && (
                        <div className="text-[11px] text-red-300">Max overs reached</div>
                      )}
                    </div>
                    <span className="font-mono text-xs tabular-nums text-slate-300">
                      {st ? `${st.wickets}/${st.runs} (${formatOvers(st.legalBalls)})` : '0/0 (0.0)'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* DRS REVIEW SHEET */}
      {drsSheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => setDrsSheetOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-[#111827] border border-white/10 p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-white">DRS Review</h3>
              <button
                type="button"
                onClick={() => setDrsSheetOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setDrsSide('BATTING')}
                className={`min-h-[44px] rounded-xl border font-semibold cursor-pointer ${
                  drsSide === 'BATTING' ? 'bg-amber-400 text-slate-950 border-amber-400' : 'bg-[#0B0F17] border-white/10 text-slate-200'
                }`}
              >
                {battingTeam.shortName} Review ({inn.battingReviewsLeft})
              </button>
              <button
                type="button"
                onClick={() => setDrsSide('BOWLING')}
                className={`min-h-[44px] rounded-xl border font-semibold cursor-pointer ${
                  drsSide === 'BOWLING' ? 'bg-amber-400 text-slate-950 border-amber-400' : 'bg-[#0B0F17] border-white/10 text-slate-200'
                }`}
              >
                {bowlingTeam.shortName} Review ({inn.bowlingReviewsLeft})
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-xs text-slate-400">On-field call</span>
                <select
                  value={drsOriginal}
                  onChange={(e) => setDrsOriginal(e.target.value as 'OUT' | 'NOT_OUT')}
                  className="mt-1 w-full min-h-[42px] rounded-xl bg-[#0B0F17] border border-white/10 px-2.5 text-xs text-white"
                >
                  <option value="NOT_OUT">Not Out</option>
                  <option value="OUT">Out</option>
                </select>
              </label>
              <label className="block">
                <span className="text-xs text-slate-400">Check type</span>
                <select
                  value={drsReason}
                  onChange={(e) => setDrsReason(e.target.value as typeof drsReason)}
                  className="mt-1 w-full min-h-[42px] rounded-xl bg-[#0B0F17] border border-white/10 px-2.5 text-xs text-white"
                >
                  <option value="LBW">LBW Ball Tracking</option>
                  <option value="CAUGHT_BEHIND">UltraEdge / Caught</option>
                  <option value="STUMPING">Stumping</option>
                  <option value="RUN_OUT">Run Out</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(['OUT', 'NOT_OUT', 'UMPIRES_CALL'] as const).map((out) => (
                <button
                  key={out}
                  type="button"
                  onClick={() => setDrsOutcome(out)}
                  className={`min-h-[44px] rounded-xl border text-xs font-bold cursor-pointer ${
                    drsOutcome === out
                      ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                      : 'bg-[#182235] border-white/10 text-slate-200'
                  }`}
                >
                  {out.replace('_', ' ')}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleConfirmDrs}
              className="w-full min-h-[48px] rounded-xl bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
            >
              Record DRS Decision
            </button>
          </div>
        </div>
      )}

      {/* MORE ACTIONS SHEET */}
      {moreSheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => setMoreSheetOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#111827] border border-white/10 p-5 space-y-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-1">
              <h3 className="font-display text-2xl font-bold text-white">Match Actions</h3>
              <button
                type="button"
                onClick={() => setMoreSheetOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                onScoreBall({ extraType: 'PENALTY', extraRuns: 5 });
                setMoreSheetOpen(false);
              }}
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#182235] hover:bg-[#22304A] text-left text-sm font-medium text-white cursor-pointer"
            >
              Penalty Runs (+5 to {battingTeam.shortName})
            </button>
            <button
              type="button"
              onClick={() => {
                onSetMatchStatus('DRINKS');
                setMoreSheetOpen(false);
              }}
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#182235] hover:bg-[#22304A] text-left text-sm font-medium text-white cursor-pointer"
            >
              Drinks Break
            </button>
            <button
              type="button"
              onClick={() => {
                onSetMatchStatus('RAIN_DELAY');
                setMoreSheetOpen(false);
              }}
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#182235] hover:bg-[#22304A] text-left text-sm font-medium text-white cursor-pointer"
            >
              Rain / Bad Light Delay
            </button>
            <button
              type="button"
              onClick={() => {
                onDeclareOrEndInnings(match.rules.format === 'TEST');
                setMoreSheetOpen(false);
              }}
              className="w-full min-h-[48px] px-4 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-left text-sm font-semibold text-amber-200 flex items-center gap-2 cursor-pointer"
            >
              <Flag className="w-4 h-4" />
              {match.rules.format === 'TEST' ? 'Declare Innings' : 'End Innings Now'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMoreSheetOpen(false);
                onOpenNewMatch();
              }}
              className="w-full min-h-[48px] px-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-left text-sm font-semibold text-emerald-200 flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Start New Match
            </button>
            <p className="text-[11px] text-slate-500 pt-1">
              Remaining wickets: {Math.max(0, getMaxWickets(match.rules, battingTeam) - inn.wickets)} ·{' '}
              {getPlayerName(bowlingTeam, inn.currentBowlerId)} bowling
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
