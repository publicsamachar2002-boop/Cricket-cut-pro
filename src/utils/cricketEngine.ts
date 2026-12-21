import {
  BallEvent,
  BallInput,
  BattingEntry,
  BowlingEntry,
  CelebrateEvent,
  DismissalType,
  InningsState,
  MatchRules,
  MatchSnapshot,
  MatchState,
  Player,
  Team,
} from '../types/cricket';

export function formatOvers(legalBalls: number): string {
  const completed = Math.floor(legalBalls / 6);
  const rem = legalBalls % 6;
  return `${completed}.${rem}`;
}

export function calcRunRate(runs: number, legalBalls: number): string {
  if (legalBalls <= 0) return '0.00';
  return (runs / (legalBalls / 6)).toFixed(2);
}

export function calcStrikeRate(runs: number, balls: number): string {
  if (balls <= 0) return '0.0';
  return ((runs / balls) * 100).toFixed(1);
}

export function calcEconomy(runs: number, legalBalls: number): string {
  if (legalBalls <= 0) return '0.00';
  return (runs / (legalBalls / 6)).toFixed(2);
}

export function getTeamById(match: MatchState, id: string): Team {
  return match.teamA.id === id ? match.teamA : match.teamB;
}

export function getPlayerName(team: Team, playerId: string | null): string {
  if (!playerId) return 'Unknown';
  return team.players.find((p) => p.id === playerId)?.name ?? 'Player';
}

export function getMaxWickets(rules: MatchRules, battingTeam?: Team): number {
  const rosterCount = battingTeam ? Math.max(rules.playersPerSide, battingTeam.players.length) : rules.playersPerSide;
  const maxPlayers = Math.min(11, Math.max(2, rosterCount));
  return rules.lastManStanding ? maxPlayers : Math.max(1, maxPlayers - 1);
}

export function getActiveInnings(match: MatchState): InningsState {
  return match.innings[match.currentInningsIndex];
}

export function ensureBattingEntry(inn: InningsState, player: Player): BattingEntry {
  if (!inn.battingStats[player.id]) {
    inn.battingStats[player.id] = {
      playerId: player.id,
      name: player.name,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      isOut: false,
      isRetiredHurt: false,
      dismissalText: 'not out',
      orderIndex: inn.battingOrder.length,
    };
    inn.battingOrder.push(player.id);
  }
  return inn.battingStats[player.id];
}

export function ensureBowlingEntry(inn: InningsState, player: Player): BowlingEntry {
  if (!inn.bowlingStats[player.id]) {
    inn.bowlingStats[player.id] = {
      playerId: player.id,
      name: player.name,
      legalBalls: 0,
      maidens: 0,
      runs: 0,
      wickets: 0,
      dots: 0,
      fours: 0,
      sixes: 0,
      wides: 0,
      noBalls: 0,
    };
    inn.bowlingOrder.push(player.id);
  }
  return inn.bowlingStats[player.id];
}

export function createInnings(params: {
  inningsNumber: number;
  battingTeam: Team;
  bowlingTeam: Team;
  strikerId: string;
  nonStrikerId: string | null;
  bowlerId: string;
  target: number | null;
  rules: MatchRules;
  isSuperOver?: boolean;
}): InningsState {
  const {
    inningsNumber,
    battingTeam,
    bowlingTeam,
    strikerId,
    nonStrikerId,
    bowlerId,
    target,
    rules,
    isSuperOver = false,
  } = params;

  const inn: InningsState = {
    inningsNumber,
    isSuperOver,
    battingTeamId: battingTeam.id,
    bowlingTeamId: bowlingTeam.id,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalties: 0, total: 0 },
    target,
    strikerId,
    nonStrikerId,
    currentBowlerId: bowlerId,
    lastBowlerId: null,
    nextFreeHit: false,
    isDeclared: false,
    isCompleted: false,
    events: [],
    battingOrder: [],
    battingStats: {},
    bowlingOrder: [],
    bowlingStats: {},
    fallOfWickets: [],
    partnerships: [],
    battingReviewsLeft: isSuperOver ? 0 : rules.drsReviewsPerTeam,
    bowlingReviewsLeft: isSuperOver ? 0 : rules.drsReviewsPerTeam,
    needsNewBatter: false,
    needsNewBowler: false,
  };

  const sPlayer = battingTeam.players.find((p) => p.id === strikerId);
  if (sPlayer) ensureBattingEntry(inn, sPlayer);
  if (nonStrikerId) {
    const nsPlayer = battingTeam.players.find((p) => p.id === nonStrikerId);
    if (nsPlayer) ensureBattingEntry(inn, nsPlayer);
  }
  const bPlayer = bowlingTeam.players.find((p) => p.id === bowlerId);
  if (bPlayer) ensureBowlingEntry(inn, bPlayer);

  if (sPlayer && nonStrikerId) {
    const nsName = getPlayerName(battingTeam, nonStrikerId);
    inn.partnerships.push({
      batter1Id: sPlayer.id,
      batter1Name: sPlayer.name,
      batter1Runs: 0,
      batter1Balls: 0,
      batter2Id: nonStrikerId,
      batter2Name: nsName,
      batter2Runs: 0,
      batter2Balls: 0,
      totalRuns: 0,
      totalBalls: 0,
      wicketNumber: 0,
      isCurrent: true,
    });
  }

  return inn;
}

export function buildDismissalText(
  type: DismissalType,
  bowlerName: string,
  fielderName?: string
): string {
  switch (type) {
    case 'BOWLED':
      return `b ${bowlerName}`;
    case 'CAUGHT':
      return fielderName ? `c ${fielderName} b ${bowlerName}` : `c sub b ${bowlerName}`;
    case 'CAUGHT_AND_BOWLED':
      return `c & b ${bowlerName}`;
    case 'LBW':
      return `lbw b ${bowlerName}`;
    case 'STUMPED':
      return fielderName ? `st †${fielderName} b ${bowlerName}` : `st b ${bowlerName}`;
    case 'HIT_WICKET':
      return `hit wkt b ${bowlerName}`;
    case 'RUN_OUT':
      return fielderName ? `run out (${fielderName})` : 'run out';
    case 'MANKAD':
      return `run out (${bowlerName})`;
    case 'RETIRED_HURT':
      return 'retired hurt';
    case 'RETIRED_OUT':
      return 'retired out';
    case 'OBSTRUCTING_FIELD':
      return 'obstructing field';
    case 'HIT_BALL_TWICE':
      return 'hit ball twice';
    case 'TIMED_OUT':
      return 'timed out';
    default:
      return 'out';
  }
}

export function isBowlerCreditWicket(type: DismissalType): boolean {
  return (
    type === 'BOWLED' ||
    type === 'CAUGHT' ||
    type === 'CAUGHT_AND_BOWLED' ||
    type === 'LBW' ||
    type === 'STUMPED' ||
    type === 'HIT_WICKET'
  );
}

function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

export function snapshotMatch(match: MatchState): MatchSnapshot {
  return {
    status: match.status,
    resultText: match.resultText,
    innings: deepClone(match.innings),
    currentInningsIndex: match.currentInningsIndex,
  };
}

export function undoLastBall(match: MatchState): MatchState {
  if (match.history.length === 0) return match;
  const last = match.history[match.history.length - 1];
  return {
    ...match,
    status: last.status,
    resultText: last.resultText,
    innings: last.innings,
    currentInningsIndex: last.currentInningsIndex,
    history: match.history.slice(0, -1),
    updatedAt: Date.now(),
  };
}

export function getTestTeamTotal(match: MatchState, teamId: string): number {
  return match.innings
    .filter((i) => !i.isSuperOver && i.battingTeamId === teamId)
    .reduce((sum, i) => sum + i.runs, 0);
}

export function computePowerplayActive(match: MatchState, inn: InningsState): boolean {
  if (inn.isSuperOver || match.rules.powerplayOvers <= 0) return false;
  return inn.legalBalls < match.rules.powerplayOvers * 6;
}

export function computeBallLabel(ev: BallEvent): string {
  if (ev.isWicket) {
    if (ev.extraType === 'WIDE') return ev.totalRuns > 1 ? `W+${ev.totalRuns - 1}wd` : 'W·wd';
    if (ev.extraType === 'NO_BALL') return 'W·nb';
    const r = ev.runsBeforeRunOut ?? ev.runsOffBat;
    return r > 0 ? `W+${r}` : 'W';
  }
  if (ev.extraType === 'WIDE') {
    return ev.totalRuns > 1 ? `${ev.totalRuns}wd` : 'wd';
  }
  if (ev.extraType === 'NO_BALL') {
    if (ev.additionalRuns > 0) {
      const suffix = ev.nbSecondaryExtra === 'BYE' ? 'b' : ev.nbSecondaryExtra === 'LEG_BYE' ? 'lb' : '';
      return `${ev.additionalRuns}${suffix}+nb`;
    }
    return 'nb';
  }
  if (ev.extraType === 'BYE') return `${ev.extraRuns}b`;
  if (ev.extraType === 'LEG_BYE') return `${ev.extraRuns}lb`;
  if (ev.extraType === 'PENALTY') return `+${ev.extraRuns}P`;
  if (ev.runsOffBat === 0) return '•';
  return `${ev.runsOffBat}`;
}

export function getCurrentOverEvents(inn: InningsState): BallEvent[] {
  if (inn.events.length === 0) return [];
  const targetOver = Math.floor(inn.legalBalls / 6);
  // If we just completed an over and haven't started the next ball yet, show the completed over when needsNewBowler
  const showOver = inn.needsNewBowler && inn.legalBalls > 0 && inn.legalBalls % 6 === 0
    ? targetOver - 1
    : targetOver;
  return inn.events.filter((e) => e.overNumber === showOver);
}

export function checkMatchCompletion(match: MatchState, inn: InningsState): {
  completed: boolean;
  reason?: string;
  matchStatus?: MatchState['status'];
  resultText?: string;
} {
  const battingTeam = getTeamById(match, inn.battingTeamId);
  const bowlingTeam = getTeamById(match, inn.bowlingTeamId);
  const maxWkts = inn.isSuperOver ? 2 : getMaxWickets(match.rules, battingTeam);
  const maxBalls = inn.isSuperOver
    ? 6
    : match.rules.oversPerInnings
    ? match.rules.oversPerInnings * 6
    : null;

  const isTargetChased = inn.target !== null && inn.runs >= inn.target;
  const isAllOut = inn.wickets >= maxWkts;
  const isOversDone = maxBalls !== null && inn.legalBalls >= maxBalls;

  if (!isTargetChased && !isAllOut && !isOversDone && !inn.isDeclared) {
    return { completed: false };
  }

  let reason = 'Overs completed';
  if (isTargetChased) reason = 'Target chased';
  else if (isAllOut) reason = 'All out';
  else if (inn.isDeclared) reason = 'Innings declared';

  // Super over resolution
  if (inn.isSuperOver) {
    const soInnings = match.innings.filter((i) => i.isSuperOver);
    if (soInnings.length === 1) {
      return {
        completed: true,
        reason,
        matchStatus: 'INNINGS_BREAK',
      };
    }
    const prevSO = soInnings[soInnings.length - 2];
    if (inn.runs > prevSO.runs) {
      const wktsLeft = maxWkts - inn.wickets;
      return {
        completed: true,
        reason,
        matchStatus: 'COMPLETED',
        resultText: `${battingTeam.name} won the Super Over (${wktsLeft} wkts left)`,
      };
    }
    if (inn.runs < prevSO.runs) {
      return {
        completed: true,
        reason,
        matchStatus: 'COMPLETED',
        resultText: `${bowlingTeam.name} won the Super Over by ${prevSO.runs - inn.runs} run${prevSO.runs - inn.runs === 1 ? '' : 's'}`,
      };
    }
    return {
      completed: true,
      reason: 'Super Over tied',
      matchStatus: 'TIED_SUPER_OVER_READY',
      resultText: 'Super Over Tied! Start another Super Over.',
    };
  }

  // Test match logic (4 innings)
  if (match.rules.format === 'TEST') {
    const innNum = inn.inningsNumber;
    if (innNum === 1 || innNum === 2) {
      return { completed: true, reason, matchStatus: 'INNINGS_BREAK' };
    }
    if (innNum === 3) {
      // Check if batting team trailed after 3 innings (possible innings defeat if follow-on or bowled out below total)
      const batTotal = getTestTeamTotal(match, inn.battingTeamId);
      const bowlTotal = getTestTeamTotal(match, inn.bowlingTeamId);
      if (batTotal < bowlTotal) {
        const diff = bowlTotal - batTotal;
        return {
          completed: true,
          reason,
          matchStatus: 'COMPLETED',
          resultText: `${bowlingTeam.name} won by an innings and ${diff} run${diff === 1 ? '' : 's'}`,
        };
      }
      return { completed: true, reason, matchStatus: 'INNINGS_BREAK' };
    }
    // 4th innings
    if (isTargetChased) {
      const wktsLeft = maxWkts - inn.wickets;
      return {
        completed: true,
        reason,
        matchStatus: 'COMPLETED',
        resultText: `${battingTeam.name} won by ${wktsLeft} wicket${wktsLeft === 1 ? '' : 's'}`,
      };
    }
    const target = inn.target ?? 0;
    if (inn.runs === target - 1) {
      return {
        completed: true,
        reason,
        matchStatus: 'COMPLETED',
        resultText: 'Match Tied!',
      };
    }
    const runMargin = target - 1 - inn.runs;
    return {
      completed: true,
      reason,
      matchStatus: 'COMPLETED',
      resultText: `${bowlingTeam.name} won by ${runMargin} run${runMargin === 1 ? '' : 's'}`,
    };
  }

  // Limited overs (T20 / ODI / T10 / Custom)
  if (match.currentInningsIndex === 0) {
    return { completed: true, reason, matchStatus: 'INNINGS_BREAK' };
  }

  if (isTargetChased) {
    const wktsLeft = maxWkts - inn.wickets;
    const ballsLeft = maxBalls ? Math.max(0, maxBalls - inn.legalBalls) : 0;
    return {
      completed: true,
      reason,
      matchStatus: 'COMPLETED',
      resultText: `${battingTeam.name} won by ${wktsLeft} wicket${wktsLeft === 1 ? '' : 's'}${ballsLeft > 0 ? ` (${ballsLeft} balls left)` : ''}`,
    };
  }

  const firstInn = match.innings[0];
  if (inn.runs === firstInn.runs) {
    if (match.rules.superOverEnabled) {
      return {
        completed: true,
        reason: 'Scores level',
        matchStatus: 'TIED_SUPER_OVER_READY',
        resultText: 'Match Tied! Ready for Super Over.',
      };
    }
    return {
      completed: true,
      reason: 'Scores level',
      matchStatus: 'COMPLETED',
      resultText: 'Match Tied!',
    };
  }

  const margin = firstInn.runs - inn.runs;
  return {
    completed: true,
    reason,
    matchStatus: 'COMPLETED',
    resultText: `${bowlingTeam.name} won by ${margin} run${margin === 1 ? '' : 's'}`,
  };
}

function updateCurrentPartnership(
  inn: InningsState,
  strikerId: string,
  runsForBatter: number,
  legalBall: boolean,
  totalRuns: number
) {
  const current = inn.partnerships.find((p) => p.isCurrent);
  if (!current) return;
  current.totalRuns += totalRuns;
  if (legalBall) current.totalBalls += 1;
  if (current.batter1Id === strikerId) {
    current.batter1Runs += runsForBatter;
    if (legalBall) current.batter1Balls += 1;
  } else if (current.batter2Id === strikerId) {
    current.batter2Runs += runsForBatter;
    if (legalBall) current.batter2Balls += 1;
  }
}

export function suggestPlayerOfMatch(match: MatchState): string {
  const scores: Record<string, { name: string; pts: number }> = {};
  for (const inn of match.innings) {
    for (const b of Object.values(inn.battingStats)) {
      if (!scores[b.playerId]) scores[b.playerId] = { name: b.name, pts: 0 };
      scores[b.playerId].pts += b.runs + b.fours * 1 + b.sixes * 2;
      if (b.runs >= 100) scores[b.playerId].pts += 25;
      else if (b.runs >= 50) scores[b.playerId].pts += 12;
    }
    for (const bw of Object.values(inn.bowlingStats)) {
      if (!scores[bw.playerId]) scores[bw.playerId] = { name: bw.name, pts: 0 };
      scores[bw.playerId].pts += bw.wickets * 22 + bw.maidens * 6;
      if (bw.wickets >= 5) scores[bw.playerId].pts += 25;
      else if (bw.wickets >= 3) scores[bw.playerId].pts += 10;
    }
  }
  const best = Object.values(scores).sort((a, b) => b.pts - a.pts)[0];
  return best?.name ?? '';
}

export function recordDelivery(
  prevMatch: MatchState,
  input: BallInput
): { match: MatchState; celebration: CelebrateEvent | null } {
  const active = getActiveInnings(prevMatch);
  if (!active || active.isCompleted || !active.strikerId || !active.currentBowlerId) {
    return { match: prevMatch, celebration: null };
  }

  const history = [...prevMatch.history.slice(-59), snapshotMatch(prevMatch)];
  const match: MatchState = {
    ...prevMatch,
    innings: deepClone(prevMatch.innings),
    history,
    updatedAt: Date.now(),
  };

  const inn = match.innings[match.currentInningsIndex];
  const battingTeam = getTeamById(match, inn.battingTeamId);
  const bowlingTeam = getTeamById(match, inn.bowlingTeamId);

  const strikerPlayer = battingTeam.players.find((p) => p.id === inn.strikerId) ?? {
    id: inn.strikerId!,
    name: 'Batter',
  };
  const bowlerPlayer = bowlingTeam.players.find((p) => p.id === inn.currentBowlerId) ?? {
    id: inn.currentBowlerId!,
    name: 'Bowler',
  };

  const strikerStat = ensureBattingEntry(inn, strikerPlayer);
  const bowlerStat = ensureBowlingEntry(inn, bowlerPlayer);

  const extraType = input.extraType;
  const isWide = extraType === 'WIDE';
  const isNoBall = extraType === 'NO_BALL';
  const isBye = extraType === 'BYE';
  const isLegBye = extraType === 'LEG_BYE';
  const isPenalty = extraType === 'PENALTY';

  const isFreeHitBall = inn.nextFreeHit;
  const runsOffBat =
    isWide || isBye || isLegBye || isPenalty ? 0 : Math.max(0, input.runsOffBat ?? input.runsBeforeRunOut ?? 0);

  let extraRuns = 0;
  let additionalRuns = 0;

  if (isWide) {
    extraRuns = input.extraRuns ?? match.rules.wideRuns;
    additionalRuns = input.additionalRuns ?? input.runsBeforeRunOut ?? 0;
  } else if (isNoBall) {
    extraRuns = input.extraRuns ?? match.rules.noBallRuns;
    additionalRuns = input.additionalRuns ?? runsOffBat;
  } else if (isBye || isLegBye) {
    extraRuns = input.extraRuns ?? input.runsBeforeRunOut ?? 0;
  } else if (isPenalty) {
    extraRuns = input.extraRuns ?? 5;
  }

  // Compute total runs added to team
  const totalRuns = isNoBall
    ? extraRuns + (input.nbSecondaryExtra ? additionalRuns : runsOffBat)
    : isWide
    ? extraRuns + additionalRuns
    : isBye || isLegBye || isPenalty
    ? extraRuns
    : runsOffBat;

  // Determine legal ball status
  let legalBall = true;
  if (isWide && match.rules.rebowlWide) legalBall = false;
  if (isNoBall && match.rules.rebowlNoBall) legalBall = false;
  if (isPenalty) legalBall = false;
  if (input.isWicket && (input.dismissalType === 'RETIRED_HURT' || input.dismissalType === 'TIMED_OUT' || input.dismissalType === 'MANKAD')) {
    legalBall = false;
  }

  const prevStrikerRuns = strikerStat.runs;
  const isBoundaryFour = !isBye && !isLegBye && !isPenalty && !isWide && runsOffBat === 4;
  const isBoundarySix = !isBye && !isLegBye && !isPenalty && !isWide && runsOffBat === 6;

  // Update team runs & extras
  inn.runs += totalRuns;
  if (isWide) {
    inn.extras.wides += extraRuns + additionalRuns;
    inn.extras.total += extraRuns + additionalRuns;
  } else if (isNoBall) {
    inn.extras.noBalls += extraRuns;
    if (input.nbSecondaryExtra === 'BYE') inn.extras.byes += additionalRuns;
    else if (input.nbSecondaryExtra === 'LEG_BYE') inn.extras.legByes += additionalRuns;
    inn.extras.total += extraRuns + (input.nbSecondaryExtra ? additionalRuns : 0);
  } else if (isBye) {
    inn.extras.byes += extraRuns;
    inn.extras.total += extraRuns;
  } else if (isLegBye) {
    inn.extras.legByes += extraRuns;
    inn.extras.total += extraRuns;
  } else if (isPenalty) {
    inn.extras.penalties += extraRuns;
    inn.extras.total += extraRuns;
  }

  // Update batter stats
  if (!isWide && !isPenalty && !(input.isWicket && (input.dismissalType === 'RETIRED_HURT' || input.dismissalType === 'TIMED_OUT' || input.dismissalType === 'MANKAD'))) {
    strikerStat.balls += 1;
  }
  const batRunsAwarded = isNoBall && input.nbSecondaryExtra ? 0 : runsOffBat;
  strikerStat.runs += batRunsAwarded;
  if (isBoundaryFour) strikerStat.fours += 1;
  if (isBoundarySix) strikerStat.sixes += 1;

  // Update bowler stats (byes, leg byes, penalties do NOT count against bowler)
  if (!isBye && !isLegBye && !isPenalty) {
    if (isWide) {
      bowlerStat.runs += extraRuns + additionalRuns;
      bowlerStat.wides += 1;
    } else if (isNoBall) {
      bowlerStat.runs += extraRuns + (input.nbSecondaryExtra ? 0 : runsOffBat);
      bowlerStat.noBalls += 1;
    } else {
      bowlerStat.runs += runsOffBat;
    }
  }
  if (isBoundaryFour) bowlerStat.fours += 1;
  if (isBoundarySix) bowlerStat.sixes += 1;
  if (legalBall) {
    bowlerStat.legalBalls += 1;
    if (totalRuns === 0 || isBye || isLegBye) {
      bowlerStat.dots += 1;
    }
  }

  // Track over index before incrementing legal balls
  const overNumber = Math.floor(inn.legalBalls / 6);
  const ballInOver = legalBall ? (inn.legalBalls % 6) + 1 : inn.legalBalls % 6;

  // Build commentary
  const baseText = `${formatOvers(legalBall ? inn.legalBalls + 1 : inn.legalBalls)} ${bowlerPlayer.name} to ${strikerPlayer.name}`;
  let commentary = input.customCommentary ?? '';
  if (!commentary) {
    if (input.isWicket && input.dismissalType) {
      const targetName = getPlayerName(battingTeam, input.dismissedPlayerId ?? inn.strikerId);
      const dTxt = buildDismissalText(input.dismissalType, bowlerPlayer.name, input.fielderName);
      commentary = `${baseText} — OUT! ${targetName} ${dTxt}${input.drsSummary ? ` (${input.drsSummary})` : ''}`;
    } else if (isWide) {
      commentary = `${baseText} — WIDE${additionalRuns > 0 ? ` + ${additionalRuns} run${additionalRuns > 1 ? 's' : ''}` : ''}`;
    } else if (isNoBall) {
      commentary = `${baseText} — NO BALL${batRunsAwarded > 0 ? `, ${batRunsAwarded} off bat` : input.nbSecondaryExtra ? `, ${additionalRuns} ${input.nbSecondaryExtra === 'BYE' ? 'bye' : 'leg bye'}` : ''}${match.rules.freeHitOnNoBall ? ' · FREE HIT NEXT!' : ''}`;
    } else if (isBye) {
      commentary = `${baseText} — ${extraRuns} bye${extraRuns > 1 ? 's' : ''}`;
    } else if (isLegBye) {
      commentary = `${baseText} — ${extraRuns} leg bye${extraRuns > 1 ? 's' : ''}`;
    } else if (isPenalty) {
      commentary = `Penalty runs awarded to ${battingTeam.name}: +${extraRuns} runs`;
    } else if (runsOffBat === 6) {
      commentary = `${baseText} — SIX! Massive hit over the boundary!`;
    } else if (runsOffBat === 4) {
      commentary = `${baseText} — FOUR! Cracking boundary.`;
    } else if (runsOffBat === 0) {
      commentary = `${baseText} — Dot ball.`;
    } else {
      commentary = `${baseText} — ${runsOffBat} run${runsOffBat > 1 ? 's' : ''}.`;
    }
  }

  // Update partnership before handling wicket
  if (!isPenalty) {
    updateCurrentPartnership(inn, strikerPlayer.id, batRunsAwarded, legalBall, totalRuns);
  }

  // Push event
  const ev: BallEvent = {
    id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    overNumber,
    ballInOver,
    legalBall,
    strikerId: strikerPlayer.id,
    nonStrikerId: inn.nonStrikerId ?? '',
    bowlerId: bowlerPlayer.id,
    runsOffBat: batRunsAwarded,
    extraType,
    extraRuns,
    additionalRuns,
    nbSecondaryExtra: input.nbSecondaryExtra,
    totalRuns,
    isBoundaryFour,
    isBoundarySix,
    isFreeHit: isFreeHitBall,
    isWicket: Boolean(input.isWicket),
    dismissalType: input.dismissalType,
    dismissedPlayerId: input.isWicket ? (input.dismissedPlayerId ?? inn.strikerId!) : undefined,
    fielderName: input.fielderName,
    runsBeforeRunOut: input.runsBeforeRunOut,
    drsSummary: input.drsSummary,
    commentary,
    timestamp: Date.now(),
  };
  inn.events.push(ev);

  // Advance legal ball counter & check maiden over
  let overJustEnded = false;
  if (legalBall) {
    inn.legalBalls += 1;
    if (inn.legalBalls % 6 === 0) {
      overJustEnded = true;
      const completedOverEvents = inn.events.filter((e) => e.overNumber === overNumber);
      const bowlerConcededInOver = completedOverEvents.reduce((sum, e) => {
        if (e.extraType === 'BYE' || e.extraType === 'LEG_BYE' || e.extraType === 'PENALTY') return sum;
        return sum + e.totalRuns;
      }, 0);
      if (bowlerConcededInOver === 0 && completedOverEvents.filter((e) => e.legalBall).length === 6) {
        bowlerStat.maidens += 1;
      }
    }
  }

  // Handle Free Hit state
  if (isNoBall && match.rules.freeHitOnNoBall) {
    inn.nextFreeHit = true;
  } else if (isFreeHitBall && legalBall) {
    inn.nextFreeHit = false;
  }

  // Strike rotation based on runs completed
  const runsForSwap = isWide
    ? additionalRuns
    : isNoBall
    ? additionalRuns
    : isBye || isLegBye
    ? extraRuns
    : isPenalty
    ? 0
    : runsOffBat;

  if (runsForSwap % 2 === 1 && inn.nonStrikerId) {
    const tmp = inn.strikerId;
    inn.strikerId = inn.nonStrikerId;
    inn.nonStrikerId = tmp;
  }

  // Handle wicket / retirement
  let celebration: CelebrateEvent | null = null;
  if (input.isWicket && input.dismissalType) {
    const dType = input.dismissalType;
    const outPlayerId = input.dismissedPlayerId ?? strikerPlayer.id;
    const outPlayer = battingTeam.players.find((p) => p.id === outPlayerId) ?? strikerPlayer;
    const outStat = ensureBattingEntry(inn, outPlayer);

    if (dType === 'RETIRED_HURT') {
      outStat.isRetiredHurt = true;
      outStat.dismissalText = 'retired hurt';
    } else {
      outStat.isOut = true;
      outStat.dismissalText = buildDismissalText(dType, bowlerPlayer.name, input.fielderName);
      inn.wickets += 1;
      if (isBowlerCreditWicket(dType)) {
        bowlerStat.wickets += 1;
      }
      inn.fallOfWickets.push({
        wicketNumber: inn.wickets,
        playerId: outPlayer.id,
        playerName: outPlayer.name,
        score: inn.runs,
        oversText: formatOvers(inn.legalBalls),
        dismissalText: outStat.dismissalText,
      });
    }

    // Close current partnership
    const currP = inn.partnerships.find((p) => p.isCurrent);
    if (currP) {
      currP.isCurrent = false;
      currP.wicketNumber = dType === 'RETIRED_HURT' ? 0 : inn.wickets;
    }

    if (inn.strikerId === outPlayerId) {
      inn.strikerId = null;
    } else if (inn.nonStrikerId === outPlayerId) {
      inn.nonStrikerId = null;
    }

    const maxWkts = inn.isSuperOver ? 2 : getMaxWickets(match.rules, battingTeam);
    if (inn.wickets < maxWkts || dType === 'RETIRED_HURT') {
      // Check if Last Man Standing leaves 1 batter solo
      if (match.rules.lastManStanding && inn.wickets === maxWkts - 1) {
        if (!inn.strikerId && inn.nonStrikerId) {
          inn.strikerId = inn.nonStrikerId;
          inn.nonStrikerId = null;
        }
        inn.needsNewBatter = false;
      } else {
        inn.needsNewBatter = true;
      }
    }

    celebration = {
      type: 'WICKET',
      title: dType === 'RETIRED_HURT' ? 'RETIRED HURT' : `OUT · ${dType.replace(/_/g, ' ')}`,
      subtitle: `${outPlayer.name} (${outStat.runs} off ${outStat.balls})`,
      timestamp: Date.now(),
    };
  } else if (isBoundarySix) {
    celebration = {
      type: 'SIX',
      title: 'SIX! CHHAKKA',
      subtitle: `${strikerPlayer.name} moves to ${strikerStat.runs}* (${strikerStat.balls})`,
      timestamp: Date.now(),
    };
  } else if (isBoundaryFour) {
    celebration = {
      type: 'FOUR',
      title: 'FOUR! CHAUKA',
      subtitle: `${strikerPlayer.name} moves to ${strikerStat.runs}* (${strikerStat.balls})`,
      timestamp: Date.now(),
    };
  } else if (isNoBall && match.rules.freeHitOnNoBall) {
    celebration = {
      type: 'FREE_HIT',
      title: 'NO BALL · FREE HIT',
      subtitle: 'Next delivery is a Free Hit',
      timestamp: Date.now(),
    };
  }

  // Batter milestone check (50 / 100)
  if (!input.isWicket) {
    if (prevStrikerRuns < 100 && strikerStat.runs >= 100) {
      celebration = {
        type: 'CENTURY',
        title: `CENTURY! ${strikerStat.runs}*`,
        subtitle: `${strikerPlayer.name} reaches 100 off ${strikerStat.balls} balls`,
        timestamp: Date.now(),
      };
    } else if (prevStrikerRuns < 50 && strikerStat.runs >= 50) {
      celebration = {
        type: 'FIFTY',
        title: `FIFTY! ${strikerStat.runs}*`,
        subtitle: `${strikerPlayer.name} reaches 50 off ${strikerStat.balls} balls`,
        timestamp: Date.now(),
      };
    }
  }

  // End-of-over strike swap & bowler prompt
  if (overJustEnded) {
    if (inn.nonStrikerId) {
      const tmp = inn.strikerId;
      inn.strikerId = inn.nonStrikerId;
      inn.nonStrikerId = tmp;
    }
    inn.lastBowlerId = inn.currentBowlerId;
    inn.needsNewBowler = true;
  }

  // Check if innings / match finished
  const comp = checkMatchCompletion(match, inn);
  if (comp.completed) {
    inn.isCompleted = true;
    inn.completionReason = comp.reason;
    inn.needsNewBatter = false;
    inn.needsNewBowler = false;
    match.status = comp.matchStatus ?? 'INNINGS_BREAK';
    if (comp.resultText) {
      match.resultText = comp.resultText;
    }
    if (comp.matchStatus === 'COMPLETED') {
      match.playerOfMatch = suggestPlayerOfMatch(match);
      celebration = {
        type: 'VICTORY',
        title: 'MATCH COMPLETE',
        subtitle: comp.resultText,
        timestamp: Date.now(),
      };
    } else if (comp.matchStatus === 'INNINGS_BREAK') {
      celebration = {
        type: 'INNINGS',
        title: 'INNINGS COMPLETE',
        subtitle: `${battingTeam.shortName} ${inn.runs}/${inn.wickets} (${formatOvers(inn.legalBalls)})`,
        timestamp: Date.now(),
      };
    }
  } else if (overJustEnded && !celebration) {
    celebration = {
      type: 'OVER',
      title: `END OF OVER ${overNumber + 1}`,
      subtitle: `${battingTeam.shortName} ${inn.runs}/${inn.wickets}`,
      timestamp: Date.now(),
    };
  }

  return { match, celebration };
}

export function assignNewBatter(match: MatchState, newPlayerId: string): MatchState {
  const next: MatchState = { ...match, innings: deepClone(match.innings), updatedAt: Date.now() };
  const inn = next.innings[next.currentInningsIndex];
  const battingTeam = getTeamById(next, inn.battingTeamId);
  const player = battingTeam.players.find((p) => p.id === newPlayerId);
  if (!player) return match;

  const entry = ensureBattingEntry(inn, player);
  if (entry.isRetiredHurt) {
    entry.isRetiredHurt = false;
    entry.dismissalText = 'not out';
  }

  if (!inn.strikerId) inn.strikerId = player.id;
  else inn.nonStrikerId = player.id;
  inn.needsNewBatter = false;

  if (inn.strikerId && inn.nonStrikerId) {
    inn.partnerships.push({
      batter1Id: inn.strikerId,
      batter1Name: getPlayerName(battingTeam, inn.strikerId),
      batter1Runs: 0,
      batter1Balls: 0,
      batter2Id: inn.nonStrikerId,
      batter2Name: getPlayerName(battingTeam, inn.nonStrikerId),
      batter2Runs: 0,
      batter2Balls: 0,
      totalRuns: 0,
      totalBalls: 0,
      wicketNumber: 0,
      isCurrent: true,
    });
  }
  return next;
}

export function assignBowler(match: MatchState, bowlerId: string): MatchState {
  const next: MatchState = { ...match, innings: deepClone(match.innings), updatedAt: Date.now() };
  const inn = next.innings[next.currentInningsIndex];
  const bowlingTeam = getTeamById(next, inn.bowlingTeamId);
  const bowler = bowlingTeam.players.find((p) => p.id === bowlerId);
  if (!bowler) return match;
  ensureBowlingEntry(inn, bowler);
  inn.currentBowlerId = bowler.id;
  inn.needsNewBowler = false;
  return next;
}

export function swapStrike(match: MatchState): MatchState {
  const next: MatchState = { ...match, innings: deepClone(match.innings), updatedAt: Date.now() };
  const inn = next.innings[next.currentInningsIndex];
  if (!inn.strikerId || !inn.nonStrikerId) return match;
  const tmp = inn.strikerId;
  inn.strikerId = inn.nonStrikerId;
  inn.nonStrikerId = tmp;
  return next;
}

export function declareOrEndInnings(match: MatchState, declared: boolean): MatchState {
  const history = [...match.history.slice(-59), snapshotMatch(match)];
  const next: MatchState = { ...match, innings: deepClone(match.innings), history, updatedAt: Date.now() };
  const inn = next.innings[next.currentInningsIndex];
  inn.isDeclared = declared;
  inn.isCompleted = true;
  inn.completionReason = declared ? 'Innings declared' : 'Innings ended';
  const comp = checkMatchCompletion(next, inn);
  next.status = comp.matchStatus ?? 'INNINGS_BREAK';
  if (comp.resultText) next.resultText = comp.resultText;
  if (comp.matchStatus === 'COMPLETED') {
    next.playerOfMatch = suggestPlayerOfMatch(next);
  }
  return next;
}

export function consumeDrsReview(
  match: MatchState,
  side: 'BATTING' | 'BOWLING',
  retained: boolean
): MatchState {
  if (retained) return match;
  const next: MatchState = { ...match, innings: deepClone(match.innings), updatedAt: Date.now() };
  const inn = next.innings[next.currentInningsIndex];
  if (side === 'BATTING') {
    inn.battingReviewsLeft = Math.max(0, inn.battingReviewsLeft - 1);
  } else {
    inn.bowlingReviewsLeft = Math.max(0, inn.bowlingReviewsLeft - 1);
  }
  return next;
}

export function startNextInnings(params: {
  match: MatchState;
  strikerId: string;
  nonStrikerId: string | null;
  bowlerId: string;
  enforceFollowOn?: boolean;
  isSuperOver?: boolean;
}): MatchState {
  const { match, strikerId, nonStrikerId, bowlerId, enforceFollowOn = false, isSuperOver = false } = params;
  const prevInn = match.innings[match.currentInningsIndex];

  let battingTeamId = prevInn.bowlingTeamId;
  let bowlingTeamId = prevInn.battingTeamId;

  if (match.rules.format === 'TEST' && prevInn.inningsNumber === 2 && enforceFollowOn) {
    battingTeamId = prevInn.battingTeamId;
    bowlingTeamId = prevInn.bowlingTeamId;
  }

  const battingTeam = getTeamById(match, battingTeamId);
  const bowlingTeam = getTeamById(match, bowlingTeamId);

  let target: number | null = null;
  if (isSuperOver) {
    const soCount = match.innings.filter((i) => i.isSuperOver).length;
    target = soCount % 2 === 1 ? prevInn.runs + 1 : null;
  } else if (match.rules.format === 'TEST') {
    if (prevInn.inningsNumber === 3) {
      const bowlTotal = getTestTeamTotal(match, bowlingTeamId);
      const batTotal = getTestTeamTotal(match, battingTeamId);
      target = Math.max(1, bowlTotal - batTotal + 1);
    }
  } else if (match.innings.length === 1) {
    target = prevInn.runs + 1;
  }

  const newInn = createInnings({
    inningsNumber: prevInn.inningsNumber + 1,
    battingTeam,
    bowlingTeam,
    strikerId,
    nonStrikerId,
    bowlerId,
    target,
    rules: match.rules,
    isSuperOver,
  });

  return {
    ...match,
    innings: [...match.innings, newInn],
    currentInningsIndex: match.innings.length,
    status: 'LIVE',
    resultText: '',
    updatedAt: Date.now(),
  };
}

export function getOverSummaries(inn: InningsState): {
  overNumber: number;
  runs: number;
  wickets: number;
  events: BallEvent[];
  cumulativeRuns: number;
}[] {
  const byOver = new Map<number, BallEvent[]>();
  for (const e of inn.events) {
    const list = byOver.get(e.overNumber) ?? [];
    list.push(e);
    byOver.set(e.overNumber, list);
  }
  const sortedKeys = Array.from(byOver.keys()).sort((a, b) => a - b);
  let cumulative = 0;
  return sortedKeys.map((overNum) => {
    const evs = byOver.get(overNum) ?? [];
    const runs = evs.reduce((s, e) => s + e.totalRuns, 0);
    const wickets = evs.filter((e) => e.isWicket && e.dismissalType !== 'RETIRED_HURT').length;
    cumulative += runs;
    return { overNumber: overNum, runs, wickets, events: evs, cumulativeRuns: cumulative };
  });
}

export function generateWhatsappSummary(match: MatchState): string {
  const lines: string[] = [];
  lines.push(`*${match.title || `${match.teamA.name} vs ${match.teamB.name}`}*`);
  lines.push(`${match.rules.format}${match.rules.oversPerInnings ? ` · ${match.rules.oversPerInnings} Overs` : ''}${match.venue ? ` · ${match.venue}` : ''}`);
  lines.push('');

  for (const inn of match.innings) {
    const bt = getTeamById(match, inn.battingTeamId);
    const label = inn.isSuperOver ? 'Super Over' : `Innings ${inn.inningsNumber}`;
    lines.push(`*${bt.name} (${label}): ${inn.runs}/${inn.wickets} (${formatOvers(inn.legalBalls)} ov)*  RR: ${calcRunRate(inn.runs, inn.legalBalls)}`);

    const topBat = inn.battingOrder
      .map((id) => inn.battingStats[id])
      .filter(Boolean)
      .sort((a, b) => b.runs - a.runs)
      .slice(0, 3);
    if (topBat.length > 0) {
      lines.push(`Bat: ${topBat.map((b) => `${b.name} ${b.runs}${b.isOut ? '' : '*'}(${b.balls})`).join(', ')}`);
    }

    const topBowl = inn.bowlingOrder
      .map((id) => inn.bowlingStats[id])
      .filter(Boolean)
      .sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)
      .slice(0, 3);
    if (topBowl.length > 0) {
      lines.push(`Bowl: ${topBowl.map((bw) => `${bw.name} ${bw.wickets}/${bw.runs}(${formatOvers(bw.legalBalls)})`).join(', ')}`);
    }
    lines.push(`Extras: ${inn.extras.total} (w ${inn.extras.wides}, nb ${inn.extras.noBalls}, b ${inn.extras.byes}, lb ${inn.extras.legByes}${inn.extras.penalties ? `, p ${inn.extras.penalties}` : ''})`);
    lines.push('');
  }

  if (match.status === 'COMPLETED' && match.resultText) {
    lines.push(`*Result:* ${match.resultText}`);
    if (match.playerOfMatch) lines.push(`*Player of the Match:* ${match.playerOfMatch}`);
  } else {
    const inn = getActiveInnings(match);
    if (inn.target !== null) {
      const need = Math.max(0, inn.target - inn.runs);
      const maxBalls = match.rules.oversPerInnings ? match.rules.oversPerInnings * 6 : null;
      const ballsLeft = maxBalls ? Math.max(0, maxBalls - inn.legalBalls) : null;
      lines.push(`*LIVE:* Need ${need} runs${ballsLeft !== null ? ` in ${ballsLeft} balls` : ''}`);
    } else {
      lines.push(`*LIVE*`);
    }
  }
  return lines.join('\n');
}
