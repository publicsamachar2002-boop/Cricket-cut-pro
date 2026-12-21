import React, { useEffect, useMemo, useState } from 'react';
import {
  ClipboardList,
  Download,
  History,
  Plus,
  Radio,
  Video,
} from 'lucide-react';
import { InstallAppButton } from './components/InstallAppButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { LiveCamStudio } from './components/cricket/LiveCamStudio';
import { LiveScorerView } from './components/cricket/LiveScorerView';
import { MatchesView } from './components/cricket/MatchesView';
import { MatchSetupModal } from './components/cricket/MatchSetupModal';
import { ScorecardView } from './components/cricket/ScorecardView';
import {
  AppSection,
  BallInput,
  CelebrateEvent,
  MatchState,
  SavedSquadTemplate,
} from './types/cricket';
import { ScoreboardState } from './types/studio';
import { audioEngine } from './utils/cricketAudio';
import {
  assignBowler,
  assignNewBatter,
  computeBallLabel,
  consumeDrsReview,
  declareOrEndInnings,
  formatOvers,
  generateWhatsappSummary,
  getActiveInnings,
  getCurrentOverEvents,
  getTeamById,
  recordDelivery,
  startNextInnings,
  swapStrike,
  undoLastBall,
} from './utils/cricketEngine';
import {
  loadActiveMatchId,
  loadMatches,
  loadSquadTemplates,
  saveActiveMatchId,
  saveMatches,
  saveSquadTemplates,
} from './utils/cricketStorage';

const NAV_ITEMS: { id: AppSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'live', label: 'Live', icon: Radio },
  { id: 'scorecard', label: 'Scorecard', icon: ClipboardList },
  { id: 'matches', label: 'Matches', icon: History },
  { id: 'cam', label: 'Live Cam', icon: Video },
];

export default function App() {
  const [section, setSection] = useState<AppSection>('live');
  const [matches, setMatches] = useState<MatchState[]>(() => loadMatches());
  const [activeMatchId, setActiveMatchId] = useState<string>(() => {
    const savedId = loadActiveMatchId();
    const loaded = loadMatches();
    if (savedId && loaded.some((m) => m.id === savedId)) return savedId;
    return loaded[0].id;
  });
  const [savedSquads, setSavedSquads] = useState<SavedSquadTemplate[]>(() => loadSquadTemplates());

  const [setupOpen, setSetupOpen] = useState(false);
  const [camExportOpen, setCamExportOpen] = useState(false);
  const [celebration, setCelebration] = useState<CelebrateEvent | null>(null);
  const [shareToast, setShareToast] = useState<string | null>(null);

  const [scorebugPrefs, setScorebugPrefs] = useState<
    Pick<ScoreboardState, 'showScorebug' | 'theme' | 'position' | 'showLiveTag'>
  >({
    showScorebug: true,
    theme: 'champions',
    position: 'bottom',
    showLiveTag: true,
  });

  const activeMatch = useMemo(
    () => matches.find((m) => m.id === activeMatchId) ?? matches[0],
    [matches, activeMatchId]
  );

  useEffect(() => {
    saveMatches(matches);
  }, [matches]);

  useEffect(() => {
    saveActiveMatchId(activeMatchId);
  }, [activeMatchId]);

  useEffect(() => {
    saveSquadTemplates(savedSquads);
  }, [savedSquads]);

  useEffect(() => {
    if (!celebration) return;
    const id = window.setTimeout(() => setCelebration(null), 2800);
    return () => window.clearTimeout(id);
  }, [celebration]);

  useEffect(() => {
    if (!shareToast) return;
    const id = window.setTimeout(() => setShareToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [shareToast]);

  const updateActiveMatch = (updater: (m: MatchState) => MatchState) => {
    setMatches((prev) =>
      prev.map((m) => (m.id === activeMatch.id ? updater(m) : m))
    );
  };

  const handleScoreBall = (input: BallInput) => {
    setMatches((prev) =>
      prev.map((m) => {
        if (m.id !== activeMatch.id) return m;
        const { match: updated, celebration: cel } = recordDelivery(m, input);
        if (cel) {
          setCelebration(cel);
          if (cel.type === 'FOUR' || cel.type === 'SIX' || cel.type === 'CENTURY' || cel.type === 'FIFTY') {
            audioEngine.playBatCrack();
            audioEngine.playCrowdRoar('boundary');
          } else if (cel.type === 'WICKET') {
            audioEngine.playCrowdRoar('wicket');
          }
        }
        return updated;
      })
    );
  };

  const handleQuickOutcome = (outcome: '0' | '1' | '2' | '3' | '4' | '6' | 'W' | 'WD') => {
    if (outcome === 'WD') handleScoreBall({ extraType: 'WIDE', extraRuns: activeMatch.rules.wideRuns, additionalRuns: 0 });
    else if (outcome === 'W') handleScoreBall({ isWicket: true, dismissalType: 'BOWLED' });
    else handleScoreBall({ runsOffBat: Number(outcome) });
  };

  const handleShareWhatsapp = async () => {
    const text = generateWhatsappSummary(activeMatch);
    try {
      if (navigator.share) {
        await navigator.share({ title: activeMatch.title, text });
        return;
      }
    } catch {
      // Fallback to clipboard copy
    }
    try {
      await navigator.clipboard.writeText(text);
      setShareToast('Scorecard copied — paste in WhatsApp!');
    } catch {
      setShareToast('Unable to copy automatically.');
    }
  };

  // Sync live match state straight into CreaseCut Studio's TV broadcast scorebug
  const syncedScoreboard: ScoreboardState = useMemo(() => {
    const inn = getActiveInnings(activeMatch);
    const bt = getTeamById(activeMatch, inn.battingTeamId);
    const bw = getTeamById(activeMatch, inn.bowlingTeamId);
    const striker = inn.strikerId ? inn.battingStats[inn.strikerId] : null;
    const nonStriker = inn.nonStrikerId ? inn.battingStats[inn.nonStrikerId] : null;
    const bowler = inn.currentBowlerId ? inn.bowlingStats[inn.currentBowlerId] : null;
    const thisOver = getCurrentOverEvents(inn).slice(-6).map(computeBallLabel);

    return {
      matchTitle: `${activeMatch.rules.format} · ${activeMatch.title}`.slice(0, 32),
      battingTeam: bt.shortName,
      battingColor: bt.color,
      bowlingTeam: bw.shortName,
      bowlingColor: bw.color,
      runs: inn.runs,
      wickets: inn.wickets,
      overs: Math.floor(inn.legalBalls / 6),
      balls: inn.legalBalls % 6,
      target: inn.target,
      strikerName: striker?.name ?? 'BATTER 1',
      strikerRuns: striker?.runs ?? 0,
      strikerBalls: striker?.balls ?? 0,
      nonStrikerName: nonStriker?.name ?? 'BATTER 2',
      nonStrikerRuns: nonStriker?.runs ?? 0,
      nonStrikerBalls: nonStriker?.balls ?? 0,
      bowlerName: bowler?.name ?? 'BOWLER',
      bowlerWickets: bowler?.wickets ?? 0,
      bowlerRuns: bowler?.runs ?? 0,
      bowlerOvers: bowler ? formatOvers(bowler.legalBalls) : '0.0',
      thisOver,
      ...scorebugPrefs,
    };
  }, [activeMatch, scorebugPrefs]);

  return (
    <div className="min-h-dvh bg-[#0B0F17] text-[#F1F5F9] flex flex-col">
      {/* Compact Top App Bar (3-zone contract, <=52px) */}
      <header className="sticky top-0 z-30 h-[52px] shrink-0 border-b border-white/10 bg-[#0E131D]/95 backdrop-blur-md px-3 sm:px-5 flex items-center justify-between gap-4 sm:gap-8">
        <a
          href="#live"
          onClick={(e) => {
            e.preventDefault();
            setSection('live');
          }}
          className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          CreaseCut Studio
        </a>

        <nav className="hidden lg:flex items-center gap-6" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-amber-400' : 'text-slate-400 hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-[12px] h-[2px] bg-amber-400" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <InstallAppButton />
          {section === 'cam' ? (
            <button
              type="button"
              onClick={() => setCamExportOpen(true)}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSetupOpen(true)}
              className="min-h-[36px] inline-flex items-center gap-1 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Match</span>
              <span className="sm:hidden">New</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-h-0">
        {section === 'live' && (
          <LiveScorerView
            match={activeMatch}
            celebration={celebration}
            onScoreBall={handleScoreBall}
            onUndo={() => updateActiveMatch(undoLastBall)}
            onSwapStrike={() => updateActiveMatch(swapStrike)}
            onAssignNewBatter={(id) => updateActiveMatch((m) => assignNewBatter(m, id))}
            onAssignBowler={(id) => updateActiveMatch((m) => assignBowler(m, id))}
            onDeclareOrEndInnings={(declared) =>
              updateActiveMatch((m) => declareOrEndInnings(m, declared))
            }
            onConsumeDrs={(side, retained) =>
              updateActiveMatch((m) => consumeDrsReview(m, side, retained))
            }
            onSetMatchStatus={(status) =>
              updateActiveMatch((m) => ({ ...m, status, updatedAt: Date.now() }))
            }
            onStartNextInnings={(params) =>
              updateActiveMatch((m) => startNextInnings({ match: m, ...params }))
            }
            onOpenNewMatch={() => setSetupOpen(true)}
            onOpenScorecard={() => setSection('scorecard')}
            onShareWhatsapp={handleShareWhatsapp}
          />
        )}

        {section === 'scorecard' && (
          <ScorecardView
            match={activeMatch}
            onShareWhatsapp={handleShareWhatsapp}
          />
        )}

        {section === 'matches' && (
          <MatchesView
            matches={matches}
            activeMatchId={activeMatch.id}
            savedSquads={savedSquads}
            onSelectMatch={(id) => {
              setActiveMatchId(id);
              setSection('live');
            }}
            onDeleteMatch={(id) => {
              if (matches.length <= 1) return;
              const next = matches.filter((m) => m.id !== id);
              setMatches(next);
              if (activeMatchId === id) setActiveMatchId(next[0].id);
            }}
            onDeleteSquad={(id) =>
              setSavedSquads((prev) => prev.filter((s) => s.id !== id))
            }
            onOpenNewMatch={() => setSetupOpen(true)}
          />
        )}

        {section === 'cam' && (
          <LiveCamStudio
            syncedScoreboard={syncedScoreboard}
            onUpdateSyncedScoreboard={(patch) => {
              setScorebugPrefs((prev) => ({
                showScorebug: patch.showScorebug ?? prev.showScorebug,
                theme: patch.theme ?? prev.theme,
                position: patch.position ?? prev.position,
                showLiveTag: patch.showLiveTag ?? prev.showLiveTag,
              }));
            }}
            onQuickScoreBall={handleQuickOutcome}
            onUndoScore={() => updateActiveMatch(undoLastBall)}
            exportModalOpen={camExportOpen}
            onCloseExportModal={() => setCamExportOpen(false)}
          />
        )}
      </main>

      {/* Fixed Android Bottom Tab Bar (Mobile / Tablet only) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#0E131D]/95 backdrop-blur-md border-t border-white/10 grid grid-cols-4 items-center"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`h-full flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                active ? 'text-amber-400' : 'text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Match Setup Wizard */}
      <MatchSetupModal
        isOpen={setupOpen}
        onClose={() => setSetupOpen(false)}
        savedSquads={savedSquads}
        onSaveSquadTemplate={(sq) => setSavedSquads((prev) => [sq, ...prev])}
        onCreateMatch={(newMatch) => {
          setMatches((prev) => [newMatch, ...prev]);
          setActiveMatchId(newMatch.id);
          setSection('live');
        }}
      />

      {/* Share Copy Toast */}
      {shareToast && (
        <div
          role="status"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-emerald-500 text-slate-950 px-4 py-2 text-xs font-bold shadow-lg"
        >
          {shareToast}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
