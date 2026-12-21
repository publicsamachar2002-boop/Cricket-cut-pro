export type WorkspaceTab = 'editor' | 'scoreboard' | 'graphics' | 'audio';

export type ClipSourceType = 'builtin' | 'video' | 'live';

export type TransitionType = 'cut' | 'crossfade' | 'wipe';

export type LutPreset = 'raw' | 't20_floodlight' | 'daylight_test' | 'golden_odi';

export type ScorebugTheme = 'champions' | 't20' | 'minimal';

export type MarkerType = 'FOUR' | 'SIX' | 'WICKET' | 'REPLAY' | 'MILESTONE';

export type StingerType = 'NONE' | 'FOUR' | 'SIX' | 'WICKET' | 'DRS' | 'REPLAY';

export interface MediaAsset {
  id: string;
  name: string;
  cameraLabel: string;
  sourceType: ClipSourceType;
  duration: number; // seconds
  imageUrl?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  zoomMode?: 'pitch' | 'cover' | 'aerial';
}

export interface TimelineClip {
  id: string;
  assetId: string;
  name: string;
  cameraLabel: string;
  sourceType: ClipSourceType;
  sourceDuration: number;
  trimStart: number;
  trimEnd: number;
  speed: number;
  transitionIn: TransitionType;
  volume: number;
  imageUrl?: string;
  videoUrl?: string;
  zoomMode?: 'pitch' | 'cover' | 'aerial';
}

export interface TimelineMarker {
  id: string;
  time: number;
  type: MarkerType;
  label: string;
}

export interface ScoreboardState {
  matchTitle: string;
  battingTeam: string;
  battingColor: string;
  bowlingTeam: string;
  bowlingColor: string;
  runs: number;
  wickets: number;
  overs: number;
  balls: number;
  target: number | null;
  strikerName: string;
  strikerRuns: number;
  strikerBalls: number;
  nonStrikerName: string;
  nonStrikerRuns: number;
  nonStrikerBalls: number;
  bowlerName: string;
  bowlerWickets: number;
  bowlerRuns: number;
  bowlerOvers: string;
  thisOver: string[];
  showScorebug: boolean;
  theme: ScorebugTheme;
  position: 'bottom' | 'top';
  showLiveTag: boolean;
}

export interface ColorGradeState {
  preset: LutPreset;
  exposure: number; // 70 - 130 (100 default)
  contrast: number; // 70 - 140 (100 default)
  saturation: number; // 50 - 160 (100 default)
  turfBoost: number; // 0 - 40 (10 default)
  vignette: number; // 0 - 70 (20 default)
}

export interface LowerThirdState {
  visible: boolean;
  kicker: string;
  title: string;
  subtitle: string;
  accentColor: string;
}

export interface BallArc {
  id: string;
  startX: number; // normalized 0..1
  startY: number;
  ctrlX: number;
  ctrlY: number;
  endX: number;
  endY: number;
  speedKmh: string;
  shotType: string;
  label: string;
  color: string;
}

export interface AudioMixerState {
  clipVolume: number; // 0..1
  micVolume: number; // 0..1
  crowdBedVolume: number; // 0..1
  crowdBedEnabled: boolean;
  micEnabled: boolean;
}
