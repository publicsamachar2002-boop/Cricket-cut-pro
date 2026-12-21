import {
  FORMAT_DEFAULT_RULES,
  MatchState,
  Player,
  SavedSquadTemplate,
  Team,
} from '../types/cricket';
import { createInnings, recordDelivery } from './cricketEngine';

const MATCHES_KEY = 'creasecut_matches_v2';
const ACTIVE_MATCH_KEY = 'creasecut_active_match_v2';
const SQUADS_KEY = 'creasecut_saved_squads_v2';

export function makeDefaultPlayers(prefix: string, names: string[]): Player[] {
  return names.map((name, idx) => ({
    id: `${prefix}-p${idx + 1}`,
    name,
    role: idx === 0 ? 'BAT' : idx === 4 ? 'WK' : idx >= 7 ? 'BOWL' : 'AR',
    isCaptain: idx === 0,
    isKeeper: idx === 4,
  }));
}

export const DEFAULT_SQUAD_TEMPLATES: SavedSquadTemplate[] = [
  {
    id: 'squad-royal',
    name: 'Royal Challengers XI',
    shortName: 'RCL',
    color: '#2563EB',
    players: makeDefaultPlayers('rcl', [
      'Rohit Verma',
      'Aman Sharma',
      'Vikas Patel',
      'Karan Singh',
      'Rahul Yadav',
      'Arjun Tiwari',
      'Deepak Gupta',
      'Sandeep Kumar',
      'Manish Joshi',
      'Pankaj Mishra',
      'Ramesh Chauhan',
    ]),
  },
  {
    id: 'squad-mohalla',
    name: 'Mohalla Strikers',
    shortName: 'MST',
    color: '#DC2626',
    players: makeDefaultPlayers('mst', [
      'Imran Khan',
      'Sameer Ali',
      'Ajay Rawat',
      'Nitin Pandey',
      'Suresh Nair',
      'Harsh Dubey',
      'Vivek Maurya',
      'Ashish Thakur',
      'Ravi Chauhan',
      'Sonu Verma',
      'Gaurav Rai',
    ]),
  },
];

export function createStarterDemoMatch(): MatchState {
  const teamA: Team = {
    id: 'team-rcl',
    name: DEFAULT_SQUAD_TEMPLATES[0].name,
    shortName: DEFAULT_SQUAD_TEMPLATES[0].shortName,
    color: DEFAULT_SQUAD_TEMPLATES[0].color,
    players: DEFAULT_SQUAD_TEMPLATES[0].players,
  };
  const teamB: Team = {
    id: 'team-mst',
    name: DEFAULT_SQUAD_TEMPLATES[1].name,
    shortName: DEFAULT_SQUAD_TEMPLATES[1].shortName,
    color: DEFAULT_SQUAD_TEMPLATES[1].color,
    players: DEFAULT_SQUAD_TEMPLATES[1].players,
  };

  const rules = { ...FORMAT_DEFAULT_RULES.T20 };
  const inn1 = createInnings({
    inningsNumber: 1,
    battingTeam: teamA,
    bowlingTeam: teamB,
    strikerId: teamA.players[0].id,
    nonStrikerId: teamA.players[1].id,
    bowlerId: teamB.players[8].id,
    target: null,
    rules,
  });

  let match: MatchState = {
    id: `match-demo-local`,
    title: 'Local Premier Cup · Final',
    venue: 'Nehru Colony Ground',
    umpire1: 'R. K. Sharma',
    umpire2: 'M. Ansari',
    dateIso: new Date().toISOString().slice(0, 10),
    teamA,
    teamB,
    tossWinnerId: teamA.id,
    tossDecision: 'BAT',
    rules,
    status: 'LIVE',
    resultText: '',
    playerOfMatch: '',
    innings: [inn1],
    currentInningsIndex: 0,
    history: [],
    createdAt: Date.now() - 600_000,
    updatedAt: Date.now(),
  };

  // Seed 2 lively balls in the first over so the UI demonstrates live scorecard & balls immediately
  const sampleBalls = [
    { runsOffBat: 4 },
    { runsOffBat: 6 },
    { extraType: 'WIDE' as const, extraRuns: 1, additionalRuns: 0 },
    { runsOffBat: 1 },
  ];
  for (const ball of sampleBalls) {
    match = recordDelivery(match, ball).match;
  }

  return match;
}

export function loadMatches(): MatchState[] {
  try {
    const raw = localStorage.getItem(MATCHES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MatchState[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  const starter = createStarterDemoMatch();
  saveMatches([starter]);
  saveActiveMatchId(starter.id);
  return [starter];
}

export function saveMatches(matches: MatchState[]): void {
  try {
    // Keep undo history trimmed in localStorage to stay well inside quota
    const compact = matches.map((m) => ({
      ...m,
      history: m.history.slice(-15),
    }));
    localStorage.setItem(MATCHES_KEY, JSON.stringify(compact));
  } catch {
    // ignore quota errors
  }
}

export function loadActiveMatchId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_MATCH_KEY);
  } catch {
    return null;
  }
}

export function saveActiveMatchId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_MATCH_KEY, id);
  } catch {
    // ignore
  }
}

export function loadSquadTemplates(): SavedSquadTemplate[] {
  try {
    const raw = localStorage.getItem(SQUADS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedSquadTemplate[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_SQUAD_TEMPLATES;
}

export function saveSquadTemplates(templates: SavedSquadTemplate[]): void {
  try {
    localStorage.setItem(SQUADS_KEY, JSON.stringify(templates));
  } catch {
    // ignore
  }
}
