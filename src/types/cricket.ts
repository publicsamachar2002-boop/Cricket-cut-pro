export type MatchFormat = 'T20' | 'ODI' | 'TEST' | 'T10' | 'CUSTOM';

export type ExtraType = 'WIDE' | 'NO_BALL' | 'BYE' | 'LEG_BYE' | 'PENALTY';

export type DismissalType =
  | 'BOWLED'
  | 'CAUGHT'
  | 'CAUGHT_AND_BOWLED'
  | 'LBW'
  | 'RUN_OUT'
  | 'STUMPED'
  | 'HIT_WICKET'
  | 'RETIRED_HURT'
  | 'RETIRED_OUT'
  | 'OBSTRUCTING_FIELD'
  | 'HIT_BALL_TWICE'
  | 'TIMED_OUT'
  | 'MANKAD';

export type MatchStatus =
  | 'LIVE'
  | 'INNINGS_BREAK'
  | 'DRINKS'
  | 'RAIN_DELAY'
  | 'TIED_SUPER_OVER_READY'
  | 'COMPLETED';

export type AppSection = 'live' | 'scorecard' | 'matches' | 'cam';

export interface Player {
  id: string;
  name: string;
  role?: 'BAT' | 'BOWL' | 'AR' | 'WK';
  isCaptain?: boolean;
  isKeeper?: boolean;
}

export interface Team {
  id: string;
  name: string;
  shortName: string;
  color: string;
  players: Player[];
}

export interface MatchRules {
  format: MatchFormat;
  oversPerInnings: number | null; // null = unlimited (Test)
  maxOversPerBowler: number | null;
  playersPerSide: number; // 2..11 (local gully support!)
  lastManStanding: boolean; // allows batting until all players out instead of n-1
  wideRuns: number; // default 1
  noBallRuns: number; // default 1
  freeHitOnNoBall: boolean;
  rebowlWide: boolean;
  rebowlNoBall: boolean;
  drsEnabled: boolean;
  drsReviewsPerTeam: number;
  powerplayOvers: number;
  followOnLead: number; // Test default 200
  superOverEnabled: boolean;
}

export interface BallEvent {
  id: string;
  overNumber: number; // 0-based (e.g. 0 = 1st over)
  ballInOver: number; // 1..6 legal balls count at the time of delivery
  legalBall: boolean;
  strikerId: string;
  nonStrikerId: string;
  bowlerId: string;
  runsOffBat: number;
  extraType?: ExtraType;
  extraRuns: number; // penalty/extra runs (e.g. 1 for wide, 1 for NB, N for bye/lb/pen)
  additionalRuns: number; // runs run on wide/nb (or bye/lb on nb)
  nbSecondaryExtra?: 'BYE' | 'LEG_BYE';
  totalRuns: number;
  isBoundaryFour: boolean;
  isBoundarySix: boolean;
  isFreeHit: boolean;
  isWicket: boolean;
  dismissalType?: DismissalType;
  dismissedPlayerId?: string;
  fielderName?: string;
  runsBeforeRunOut?: number;
  drsSummary?: string;
  commentary: string;
  timestamp: number;
}

export interface BattingEntry {
  playerId: string;
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  isRetiredHurt: boolean;
  dismissalText: string;
  orderIndex: number;
}

export interface BowlingEntry {
  playerId: string;
  name: string;
  legalBalls: number;
  maidens: number;
  runs: number;
  wickets: number;
  dots: number;
  fours: number;
  sixes: number;
  wides: number;
  noBalls: number;
}

export interface FallOfWicket {
  wicketNumber: number;
  playerId: string;
  playerName: string;
  score: number;
  oversText: string;
  dismissalText: string;
}

export interface PartnershipEntry {
  batter1Id: string;
  batter1Name: string;
  batter1Runs: number;
  batter1Balls: number;
  batter2Id: string;
  batter2Name: string;
  batter2Runs: number;
  batter2Balls: number;
  totalRuns: number;
  totalBalls: number;
  wicketNumber: number; // 0 = ongoing / unbeaten
  isCurrent: boolean;
}

export interface ExtrasBreakdown {
  wides: number;
  noBalls: number;
  byes: number;
  legByes: number;
  penalties: number;
  total: number;
}

export interface InningsState {
  inningsNumber: number; // 1, 2, 3, 4 (or 5/6 for Super Over)
  isSuperOver: boolean;
  battingTeamId: string;
  bowlingTeamId: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  extras: ExtrasBreakdown;
  target: number | null;
  strikerId: string | null;
  nonStrikerId: string | null;
  currentBowlerId: string | null;
  lastBowlerId: string | null;
  nextFreeHit: boolean;
  isDeclared: boolean;
  isCompleted: boolean;
  completionReason?: string;
  events: BallEvent[];
  battingOrder: string[]; // player IDs who came to bat
  battingStats: Record<string, BattingEntry>;
  bowlingOrder: string[];
  bowlingStats: Record<string, BowlingEntry>;
  fallOfWickets: FallOfWicket[];
  partnerships: PartnershipEntry[];
  battingReviewsLeft: number;
  bowlingReviewsLeft: number;
  needsNewBatter: boolean;
  needsNewBowler: boolean;
}

export interface MatchState {
  id: string;
  title: string;
  venue: string;
  umpire1: string;
  umpire2: string;
  dateIso: string;
  teamA: Team;
  teamB: Team;
  tossWinnerId: string;
  tossDecision: 'BAT' | 'BOWL';
  rules: MatchRules;
  status: MatchStatus;
  resultText: string;
  playerOfMatch: string;
  innings: InningsState[];
  currentInningsIndex: number;
  history: MatchSnapshot[];
  createdAt: number;
  updatedAt: number;
}

export interface MatchSnapshot {
  status: MatchStatus;
  resultText: string;
  innings: InningsState[];
  currentInningsIndex: number;
}

export interface SavedSquadTemplate {
  id: string;
  name: string;
  shortName: string;
  color: string;
  players: Player[];
}

export interface BallInput {
  runsOffBat?: number;
  extraType?: ExtraType;
  extraRuns?: number; // override default wide/nb penalty if desired
  additionalRuns?: number; // runs completed by running / boundary on wide/nb
  nbSecondaryExtra?: 'BYE' | 'LEG_BYE';
  isWicket?: boolean;
  dismissalType?: DismissalType;
  dismissedPlayerId?: string;
  fielderName?: string;
  runsBeforeRunOut?: number;
  drsSummary?: string;
  customCommentary?: string;
}

export interface CelebrateEvent {
  type: 'FOUR' | 'SIX' | 'WICKET' | 'FREE_HIT' | 'FIFTY' | 'CENTURY' | 'OVER' | 'INNINGS' | 'VICTORY';
  title: string;
  subtitle?: string;
  timestamp: number;
}

export const DISMISSAL_LABELS: Record<DismissalType, string> = {
  BOWLED: 'Bowled',
  CAUGHT: 'Caught',
  CAUGHT_AND_BOWLED: 'Caught & Bowled',
  LBW: 'LBW',
  RUN_OUT: 'Run Out',
  STUMPED: 'Stumped',
  HIT_WICKET: 'Hit Wicket',
  RETIRED_HURT: 'Retired Hurt',
  RETIRED_OUT: 'Retired Out',
  OBSTRUCTING_FIELD: 'Obstructing the Field',
  HIT_BALL_TWICE: 'Hit the Ball Twice',
  TIMED_OUT: 'Timed Out',
  MANKAD: 'Run Out (Non-Striker)',
};

export const FREE_HIT_ALLOWED_DISMISSALS: DismissalType[] = [
  'RUN_OUT',
  'OBSTRUCTING_FIELD',
  'HIT_BALL_TWICE',
  'MANKAD',
  'RETIRED_HURT',
];

export const FORMAT_DEFAULT_RULES: Record<MatchFormat, MatchRules> = {
  T20: {
    format: 'T20',
    oversPerInnings: 20,
    maxOversPerBowler: 4,
    playersPerSide: 11,
    lastManStanding: false,
    wideRuns: 1,
    noBallRuns: 1,
    freeHitOnNoBall: true,
    rebowlWide: true,
    rebowlNoBall: true,
    drsEnabled: true,
    drsReviewsPerTeam: 2,
    powerplayOvers: 6,
    followOnLead: 200,
    superOverEnabled: true,
  },
  ODI: {
    format: 'ODI',
    oversPerInnings: 50,
    maxOversPerBowler: 10,
    playersPerSide: 11,
    lastManStanding: false,
    wideRuns: 1,
    noBallRuns: 1,
    freeHitOnNoBall: true,
    rebowlWide: true,
    rebowlNoBall: true,
    drsEnabled: true,
    drsReviewsPerTeam: 2,
    powerplayOvers: 10,
    followOnLead: 200,
    superOverEnabled: true,
  },
  TEST: {
    format: 'TEST',
    oversPerInnings: null,
    maxOversPerBowler: null,
    playersPerSide: 11,
    lastManStanding: false,
    wideRuns: 1,
    noBallRuns: 1,
    freeHitOnNoBall: false,
    rebowlWide: true,
    rebowlNoBall: true,
    drsEnabled: true,
    drsReviewsPerTeam: 3,
    powerplayOvers: 0,
    followOnLead: 200,
    superOverEnabled: false,
  },
  T10: {
    format: 'T10',
    oversPerInnings: 10,
    maxOversPerBowler: 2,
    playersPerSide: 11,
    lastManStanding: false,
    wideRuns: 1,
    noBallRuns: 1,
    freeHitOnNoBall: true,
    rebowlWide: true,
    rebowlNoBall: true,
    drsEnabled: false,
    drsReviewsPerTeam: 1,
    powerplayOvers: 3,
    followOnLead: 200,
    superOverEnabled: true,
  },
  CUSTOM: {
    format: 'CUSTOM',
    oversPerInnings: 8,
    maxOversPerBowler: 2,
    playersPerSide: 8,
    lastManStanding: true,
    wideRuns: 1,
    noBallRuns: 1,
    freeHitOnNoBall: true,
    rebowlWide: true,
    rebowlNoBall: true,
    drsEnabled: false,
    drsReviewsPerTeam: 1,
    powerplayOvers: 2,
    followOnLead: 200,
    superOverEnabled: true,
  },
};
