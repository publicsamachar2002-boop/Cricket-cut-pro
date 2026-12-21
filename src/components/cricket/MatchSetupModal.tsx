import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Plus, Trash2, Users, X } from 'lucide-react';
import {
  FORMAT_DEFAULT_RULES,
  MatchFormat,
  MatchRules,
  MatchState,
  Player,
  SavedSquadTemplate,
  Team,
} from '../../types/cricket';
import { createInnings } from '../../utils/cricketEngine';

interface MatchSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedSquads: SavedSquadTemplate[];
  onSaveSquadTemplate: (squad: SavedSquadTemplate) => void;
  onCreateMatch: (match: MatchState) => void;
}

const TEAM_COLORS = [
  '#2563EB',
  '#DC2626',
  '#059669',
  '#D97706',
  '#7C3AED',
  '#0891B2',
  '#DB2777',
  '#475569',
];

function buildQuickRoster(prefix: string, count: number, existing: Player[]): Player[] {
  const next = existing.slice(0, count).map((p, idx) => ({
    ...p,
    id: p.id || `${prefix}-p${idx + 1}`,
  }));
  while (next.length < count) {
    const num = next.length + 1;
    next.push({
      id: `${prefix}-p${num}-${Date.now()}`,
      name: `Player ${num}`,
      role: num === 1 ? 'BAT' : num >= count - 2 ? 'BOWL' : 'AR',
      isCaptain: num === 1,
      isKeeper: num === Math.min(2, count),
    });
  }
  return next;
}

export const MatchSetupModal: React.FC<MatchSetupModalProps> = ({
  isOpen,
  onClose,
  savedSquads,
  onSaveSquadTemplate,
  onCreateMatch,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [title, setTitle] = useState('Local Cricket Match');
  const [venue, setVenue] = useState('');
  const [umpire1, setUmpire1] = useState('');
  const [umpire2, setUmpire2] = useState('');
  const [rules, setRules] = useState<MatchRules>({ ...FORMAT_DEFAULT_RULES.T20 });

  const [teamA, setTeamA] = useState<Team>(() => ({
    id: `team-a-${Date.now()}`,
    name: savedSquads[0]?.name ?? 'Team Alpha',
    shortName: savedSquads[0]?.shortName ?? 'ALP',
    color: savedSquads[0]?.color ?? '#2563EB',
    players: savedSquads[0]?.players ?? buildQuickRoster('ta', 11, []),
  }));

  const [teamB, setTeamB] = useState<Team>(() => ({
    id: `team-b-${Date.now() + 1}`,
    name: savedSquads[1]?.name ?? 'Team Bravo',
    shortName: savedSquads[1]?.shortName ?? 'BRV',
    color: savedSquads[1]?.color ?? '#DC2626',
    players: savedSquads[1]?.players ?? buildQuickRoster('tb', 11, []),
  }));

  const [tossWinner, setTossWinner] = useState<'A' | 'B'>('A');
  const [tossDecision, setTossDecision] = useState<'BAT' | 'BOWL'>('BAT');

  const battingFirst = useMemo(() => {
    if (tossWinner === 'A') return tossDecision === 'BAT' ? teamA : teamB;
    return tossDecision === 'BAT' ? teamB : teamA;
  }, [tossWinner, tossDecision, teamA, teamB]);

  const bowlingFirst = battingFirst.id === teamA.id ? teamB : teamA;

  const [strikerId, setStrikerId] = useState<string>('');
  const [nonStrikerId, setNonStrikerId] = useState<string>('');
  const [bowlerId, setBowlerId] = useState<string>('');
  const [newPlayerNameA, setNewPlayerNameA] = useState('');
  const [newPlayerNameB, setNewPlayerNameB] = useState('');

  if (!isOpen) return null;

  const handleSelectFormat = (fmt: MatchFormat) => {
    const nextRules = { ...FORMAT_DEFAULT_RULES[fmt] };
    setRules(nextRules);
    setTeamA((t) => ({
      ...t,
      players: buildQuickRoster('ta', nextRules.playersPerSide, t.players),
    }));
    setTeamB((t) => ({
      ...t,
      players: buildQuickRoster('tb', nextRules.playersPerSide, t.players),
    }));
  };

  const handlePlayersPerSideChange = (count: number) => {
    const clamped = Math.max(2, Math.min(11, count));
    setRules((r) => ({ ...r, playersPerSide: clamped }));
    setTeamA((t) => ({ ...t, players: buildQuickRoster('ta', clamped, t.players) }));
    setTeamB((t) => ({ ...t, players: buildQuickRoster('tb', clamped, t.players) }));
  };

  const applySquad = (side: 'A' | 'B', squadId: string) => {
    const found = savedSquads.find((s) => s.id === squadId);
    if (!found) return;
    const updated: Team = {
      id: side === 'A' ? teamA.id : teamB.id,
      name: found.name,
      shortName: found.shortName,
      color: found.color,
      players: found.players.map((p, idx) => ({
        ...p,
        id: `${side.toLowerCase()}-${squadId}-${idx}-${Date.now()}`,
      })),
    };
    if (side === 'A') setTeamA(updated);
    else setTeamB(updated);
  };

  const updatePlayerName = (side: 'A' | 'B', playerId: string, name: string) => {
    const updater = (t: Team) => ({
      ...t,
      players: t.players.map((p) => (p.id === playerId ? { ...p, name } : p)),
    });
    if (side === 'A') setTeamA(updater);
    else setTeamB(updater);
  };

  const addPlayer = (side: 'A' | 'B') => {
    const raw = (side === 'A' ? newPlayerNameA : newPlayerNameB).trim();
    if (!raw) return;
    const newP: Player = {
      id: `${side.toLowerCase()}-p-${Date.now()}`,
      name: raw,
      role: 'AR',
    };
    if (side === 'A') {
      if (teamA.players.length >= 11) return;
      setTeamA((t) => ({ ...t, players: [...t.players, newP] }));
      setNewPlayerNameA('');
    } else {
      if (teamB.players.length >= 11) return;
      setTeamB((t) => ({ ...t, players: [...t.players, newP] }));
      setNewPlayerNameB('');
    }
  };

  const removePlayer = (side: 'A' | 'B', playerId: string) => {
    if (side === 'A') {
      if (teamA.players.length <= 2) return;
      setTeamA((t) => ({ ...t, players: t.players.filter((p) => p.id !== playerId) }));
    } else {
      if (teamB.players.length <= 2) return;
      setTeamB((t) => ({ ...t, players: t.players.filter((p) => p.id !== playerId) }));
    }
  };

  const saveTeamAsTemplate = (team: Team) => {
    onSaveSquadTemplate({
      id: `squad-${Date.now()}`,
      name: team.name,
      shortName: team.shortName,
      color: team.color,
      players: team.players,
    });
  };

  const effectiveStriker =
    battingFirst.players.find((p) => p.id === strikerId)?.id ?? battingFirst.players[0]?.id ?? '';
  const effectiveNonStriker =
    battingFirst.players.find((p) => p.id === nonStrikerId && p.id !== effectiveStriker)?.id ??
    battingFirst.players.find((p) => p.id !== effectiveStriker)?.id ??
    null;
  const effectiveBowler =
    bowlingFirst.players.find((p) => p.id === bowlerId)?.id ?? bowlingFirst.players[bowlingFirst.players.length - 1]?.id ?? bowlingFirst.players[0]?.id ?? '';

  const handleStart = () => {
    if (!effectiveStriker || !effectiveBowler) return;
    const syncedRules: MatchRules = {
      ...rules,
      playersPerSide: Math.max(teamA.players.length, teamB.players.length),
    };
    const inn1 = createInnings({
      inningsNumber: 1,
      battingTeam: battingFirst,
      bowlingTeam: bowlingFirst,
      strikerId: effectiveStriker,
      nonStrikerId: effectiveNonStriker,
      bowlerId: effectiveBowler,
      target: null,
      rules: syncedRules,
    });

    const newMatch: MatchState = {
      id: `match-${Date.now()}`,
      title: title.trim() || `${teamA.name} vs ${teamB.name}`,
      venue: venue.trim(),
      umpire1: umpire1.trim(),
      umpire2: umpire2.trim(),
      dateIso: new Date().toISOString().slice(0, 10),
      teamA,
      teamB,
      tossWinnerId: tossWinner === 'A' ? teamA.id : teamB.id,
      tossDecision,
      rules: syncedRules,
      status: 'LIVE',
      resultText: '',
      playerOfMatch: '',
      innings: [inn1],
      currentInningsIndex: 0,
      history: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    onCreateMatch(newMatch);
    setStep(1);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4">
      <div className="w-full max-w-2xl max-h-[92dvh] rounded-t-3xl sm:rounded-2xl border border-white/10 bg-[#101624] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-display text-2xl font-bold text-white leading-tight">
              New Match Setup
            </h2>
            <p className="text-xs text-slate-400">
              Step {step} of 3 · {step === 1 ? 'Format & Rules' : step === 2 ? 'Teams & Players' : 'Toss & Openers'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progress Line */}
        <div className="grid grid-cols-3 gap-1 px-5 pt-3 shrink-0">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`h-1 rounded-full transition-colors ${step >= n ? 'bg-amber-400' : 'bg-white/10'}`}
            />
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {step === 1 && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-2">
                  Match Format (T20, ODI, Test, T10, Local Custom)
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {(['T20', 'ODI', 'TEST', 'T10', 'CUSTOM'] as MatchFormat[]).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => handleSelectFormat(fmt)}
                      className={`min-h-[46px] rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        rules.format === fmt
                          ? 'bg-amber-400 border-amber-400 text-slate-950'
                          : 'bg-[#172033] border-white/10 text-slate-200 hover:border-slate-500'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs text-slate-400">Tournament / Match Name</span>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Colony Cup Semi-Final"
                    className="mt-1 w-full min-h-[44px] rounded-xl bg-[#0B0F17] border border-white/10 px-3 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-slate-400">Ground / Venue</span>
                  <input
                    type="text"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="e.g. Gandhi Maidan"
                    className="mt-1 w-full min-h-[44px] rounded-xl bg-[#0B0F17] border border-white/10 px-3 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {rules.format !== 'TEST' && (
                  <label className="block">
                    <span className="text-xs text-slate-400">Overs / Innings</span>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={rules.oversPerInnings ?? 20}
                      onChange={(e) =>
                        setRules((r) => ({ ...r, oversPerInnings: Math.max(1, Number(e.target.value) || 1) }))
                      }
                      className="mt-1 w-full min-h-[44px] rounded-xl bg-[#0B0F17] border border-white/10 px-3 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-amber-400"
                    />
                  </label>
                )}
                <label className="block">
                  <span className="text-xs text-slate-400">Players / Side</span>
                  <input
                    type="number"
                    min={2}
                    max={11}
                    value={rules.playersPerSide}
                    onChange={(e) => handlePlayersPerSideChange(Number(e.target.value) || 11)}
                    className="mt-1 w-full min-h-[44px] rounded-xl bg-[#0B0F17] border border-white/10 px-3 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-amber-400"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-slate-400">Wide Runs</span>
                  <input
                    type="number"
                    min={0}
                    max={4}
                    value={rules.wideRuns}
                    onChange={(e) => setRules((r) => ({ ...r, wideRuns: Math.max(0, Number(e.target.value) || 0) }))}
                    className="mt-1 w-full min-h-[44px] rounded-xl bg-[#0B0F17] border border-white/10 px-3 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-amber-400"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-slate-400">No Ball Runs</span>
                  <input
                    type="number"
                    min={0}
                    max={4}
                    value={rules.noBallRuns}
                    onChange={(e) => setRules((r) => ({ ...r, noBallRuns: Math.max(0, Number(e.target.value) || 0) }))}
                    className="mt-1 w-full min-h-[44px] rounded-xl bg-[#0B0F17] border border-white/10 px-3 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-amber-400"
                  />
                </label>
              </div>

              {rules.format !== 'TEST' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <label className="block">
                    <span className="text-xs text-slate-400">Powerplay Overs</span>
                    <input
                      type="number"
                      min={0}
                      max={rules.oversPerInnings ?? 20}
                      value={rules.powerplayOvers}
                      onChange={(e) =>
                        setRules((r) => ({ ...r, powerplayOvers: Math.max(0, Number(e.target.value) || 0) }))
                      }
                      className="mt-1 w-full min-h-[44px] rounded-xl bg-[#0B0F17] border border-white/10 px-3 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-amber-400"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-slate-400">Max Ov / Bowler</span>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={rules.maxOversPerBowler ?? ''}
                      placeholder="No limit"
                      onChange={(e) =>
                        setRules((r) => ({
                          ...r,
                          maxOversPerBowler: e.target.value ? Math.max(1, Number(e.target.value)) : null,
                        }))
                      }
                      className="mt-1 w-full min-h-[44px] rounded-xl bg-[#0B0F17] border border-white/10 px-3 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-amber-400"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-slate-400">DRS Reviews / Team</span>
                    <input
                      type="number"
                      min={0}
                      max={5}
                      value={rules.drsReviewsPerTeam}
                      onChange={(e) =>
                        setRules((r) => ({ ...r, drsReviewsPerTeam: Math.max(0, Number(e.target.value) || 0) }))
                      }
                      className="mt-1 w-full min-h-[44px] rounded-xl bg-[#0B0F17] border border-white/10 px-3 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-amber-400"
                    />
                  </label>
                </div>
              )}

              {/* Rules Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                {[
                  { key: 'freeHitOnNoBall' as const, label: 'Free Hit after No Ball' },
                  { key: 'rebowlWide' as const, label: 'Re-bowl Wide ball' },
                  { key: 'rebowlNoBall' as const, label: 'Re-bowl No Ball' },
                  { key: 'lastManStanding' as const, label: 'Last Man Batting (Local Rule)' },
                  { key: 'drsEnabled' as const, label: 'DRS / Umpire Review' },
                  { key: 'superOverEnabled' as const, label: 'Super Over on Tie' },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-3 px-3.5 min-h-[48px] rounded-xl bg-[#151D2F] border border-white/8 cursor-pointer"
                  >
                    <span className="text-xs font-medium text-slate-200">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(rules[item.key])}
                      onChange={(e) => setRules((r) => ({ ...r, [item.key]: e.target.checked }))}
                      className="w-5 h-5 accent-amber-400"
                    />
                  </label>
                ))}
              </div>
            </>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {(['A', 'B'] as const).map((side) => {
                const team = side === 'A' ? teamA : teamB;
                const setTeam = side === 'A' ? setTeamA : setTeamB;
                const draftName = side === 'A' ? newPlayerNameA : newPlayerNameB;
                const setDraftName = side === 'A' ? setNewPlayerNameA : setNewPlayerNameB;

                return (
                  <div key={side} className="space-y-3 bg-[#151D2F] p-4 rounded-2xl border border-white/8">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-amber-400" />
                        Team {side}
                      </span>
                      <button
                        type="button"
                        onClick={() => saveTeamAsTemplate(team)}
                        className="text-[11px] font-medium text-amber-300 hover:text-amber-200 cursor-pointer"
                      >
                        Save Squad
                      </button>
                    </div>

                    {savedSquads.length > 0 && (
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) applySquad(side, e.target.value);
                        }}
                        className="w-full min-h-[40px] rounded-lg bg-[#0B0F17] border border-white/10 px-2.5 text-xs text-slate-300"
                      >
                        <option value="">Load saved squad...</option>
                        {savedSquads.map((sq) => (
                          <option key={sq.id} value={sq.id}>
                            {sq.name} ({sq.players.length})
                          </option>
                        ))}
                      </select>
                    )}

                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={team.name}
                        onChange={(e) => setTeam((t) => ({ ...t, name: e.target.value }))}
                        placeholder="Team Name"
                        className="col-span-2 min-h-[42px] rounded-lg bg-[#0B0F17] border border-white/10 px-2.5 text-sm text-white"
                      />
                      <input
                        type="text"
                        maxLength={4}
                        value={team.shortName}
                        onChange={(e) =>
                          setTeam((t) => ({ ...t, shortName: e.target.value.toUpperCase() }))
                        }
                        placeholder="CODE"
                        className="min-h-[42px] rounded-lg bg-[#0B0F17] border border-white/10 px-2.5 text-xs font-mono font-bold text-white uppercase text-center"
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      {TEAM_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setTeam((t) => ({ ...t, color: hex }))}
                          aria-label={`Color ${hex}`}
                          className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                            team.color === hex ? 'scale-110 ring-2 ring-white' : 'opacity-70'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>

                    {/* Player list */}
                    <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                      {team.players.map((p, idx) => (
                        <div key={p.id} className="flex items-center gap-1.5">
                          <span className="w-5 text-[11px] font-mono tabular-nums text-slate-500">
                            {idx + 1}.
                          </span>
                          <input
                            type="text"
                            value={p.name}
                            onChange={(e) => updatePlayerName(side, p.id, e.target.value)}
                            className="flex-1 min-h-[38px] rounded-lg bg-[#0B0F17] border border-white/10 px-2.5 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={() => removePlayer(side, p.id)}
                            aria-label="Remove player"
                            className="min-h-[38px] min-w-[36px] flex items-center justify-center text-slate-500 hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>

                    {team.players.length < 11 && (
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={draftName}
                          onChange={(e) => setDraftName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addPlayer(side);
                            }
                          }}
                          placeholder="Add player name..."
                          className="flex-1 min-h-[40px] rounded-lg bg-[#0B0F17] border border-white/10 px-2.5 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => addPlayer(side)}
                          className="min-h-[40px] px-3 rounded-lg bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              {/* Toss */}
              <div className="p-4 rounded-2xl bg-[#151D2F] border border-white/8 space-y-3">
                <span className="text-xs font-bold text-slate-200">Toss Result</span>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { k: 'A' as const, label: teamA.name },
                    { k: 'B' as const, label: teamB.name },
                  ].map((opt) => (
                    <button
                      key={opt.k}
                      type="button"
                      onClick={() => setTossWinner(opt.k)}
                      className={`min-h-[46px] px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer truncate ${
                        tossWinner === opt.k
                          ? 'bg-amber-400 border-amber-400 text-slate-950'
                          : 'bg-[#0B0F17] border-white/10 text-slate-200'
                      }`}
                    >
                      {opt.label} won toss
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(['BAT', 'BOWL'] as const).map((dec) => (
                    <button
                      key={dec}
                      type="button"
                      onClick={() => setTossDecision(dec)}
                      className={`min-h-[44px] rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        tossDecision === dec
                          ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                          : 'bg-[#0B0F17] border-white/10 text-slate-200'
                      }`}
                    >
                      Elected to {dec === 'BAT' ? 'Bat First' : 'Bowl First'}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-400">
                  Batting first: <span className="text-white font-semibold">{battingFirst.name}</span> · Bowling: <span className="text-white font-semibold">{bowlingFirst.name}</span>
                </p>
              </div>

              {/* Openers & Bowler */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block">
                  <span className="text-xs text-slate-400">Striker * ({battingFirst.shortName})</span>
                  <select
                    value={effectiveStriker}
                    onChange={(e) => setStrikerId(e.target.value)}
                    className="mt-1 w-full min-h-[46px] rounded-xl bg-[#0B0F17] border border-white/10 px-3 text-sm text-white"
                  >
                    {battingFirst.players.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs text-slate-400">Non-Striker ({battingFirst.shortName})</span>
                  <select
                    value={effectiveNonStriker ?? ''}
                    onChange={(e) => setNonStrikerId(e.target.value)}
                    className="mt-1 w-full min-h-[46px] rounded-xl bg-[#0B0F17] border border-white/10 px-3 text-sm text-white"
                  >
                    {battingFirst.players
                      .filter((p) => p.id !== effectiveStriker)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs text-slate-400">Opening Bowler ({bowlingFirst.shortName})</span>
                  <select
                    value={effectiveBowler}
                    onChange={(e) => setBowlerId(e.target.value)}
                    className="mt-1 w-full min-h-[46px] rounded-xl bg-[#0B0F17] border border-white/10 px-3 text-sm text-white"
                  >
                    {bowlingFirst.players.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Optional Umpires */}
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs text-slate-400">Umpire 1 (Optional)</span>
                  <input
                    type="text"
                    value={umpire1}
                    onChange={(e) => setUmpire1(e.target.value)}
                    placeholder="Name"
                    className="mt-1 w-full min-h-[42px] rounded-xl bg-[#0B0F17] border border-white/10 px-3 text-xs text-white"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-slate-400">Umpire 2 (Optional)</span>
                  <input
                    type="text"
                    value={umpire2}
                    onChange={(e) => setUmpire2(e.target.value)}
                    placeholder="Name"
                    className="mt-1 w-full min-h-[42px] rounded-xl bg-[#0B0F17] border border-white/10 px-3 text-xs text-white"
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-white/10 bg-[#0D131F] flex items-center justify-between gap-3 shrink-0">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="min-h-[48px] px-4 rounded-xl bg-[#192338] hover:bg-[#22304B] text-slate-200 text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] px-4 rounded-xl bg-[#192338] hover:bg-[#22304B] text-slate-300 text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
              className="min-h-[48px] px-6 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStart}
              className="min-h-[48px] px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" /> Start Live Match
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
