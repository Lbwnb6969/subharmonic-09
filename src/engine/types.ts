export type TemporalBand = 'PAST' | 'PRESENT' | 'PRE_ECHO';

export type SignalEncoding = 'CLEAN' | 'COMPRESSED_2X' | 'REVERSED' | 'DUAL_HARMONIC';

export type TapePlaybackMode = 'STOPPED' | 'NORMAL_1X' | 'HALF_05X' | 'REVERSE';

export type WaveformProfile =
  | 'ORGANIC_VOICE'
  | 'MORSE_BEACON'
  | 'PHASE_REFERENCE'
  | 'TIME_ECHO'
  | 'MIMIC_DEAD_SINE';

export interface SignalVariant {
  /** All flags in this array must be present in gameState.causalFlags */
  requiresFlags: string[];
  timestampLabel?: string;
  encoding?: SignalEncoding;
  rawTranscript: string;
  acousticSignatureNote?: string;
  /** Optional: marks this signal as resolved/rewritten for diegetic glow */
  rewrittenTag?: string;
}

export interface SignalDefinition {
  id: string;
  callsign: string;
  band: TemporalBand;
  /** Frequency in kHz (88.0 - 108.0) */
  frequencyKHz: number;
  /** Roof dish azimuth in degrees (0 - 359) */
  azimuthDeg: number;
  /** Bandpass filter sweet spot (0.0 - 1.0) */
  filterCenter: number;
  /** If true, requires High-Gain Amp breaker to achieve lock clarity */
  requiresHighGain?: boolean;
  encoding: SignalEncoding;
  waveformProfile: WaveformProfile;
  sectorId: string;
  timestampLabel: string;
  rawTranscript: string;
  acousticSignatureNote: string;
  /** Optional subtle Morse pattern for audio & visual pulse */
  morseHint?: string;
  /** Optional causal rewrite variants checked in order (last matching wins) */
  variants?: SignalVariant[];
}

export interface ResolvedSignal extends SignalDefinition {
  isRewritten: boolean;
  rewrittenTag?: string;
}

export interface TunerState {
  frequencyKHz: number;
  azimuthDeg: number;
  filterValue: number;
}

export interface BreakerState {
  mainPower: boolean;
  deskLamp: boolean;
  cabinHeater: boolean;
  highGainAmp: boolean;
}

export interface SignalReception {
  signal: ResolvedSignal;
  freqScore: number;
  azimuthScore: number;
  filterScore: number;
  gainCapped: boolean;
  clarity: number; // 0..1
  strengthDb: number; // -60..+6
  isLocked: boolean;
  heterodyneOffsetKHz: number;
}

export interface RecordedTape {
  id: string;
  label: string;
  shiftId: string;
  signalId: string;
  callsign: string;
  band: TemporalBand;
  frequencyKHz: number;
  azimuthDeg: number;
  encoding: SignalEncoding;
  waveformProfile: WaveformProfile;
  timestampLabel: string;
  rawTranscript: string;
  acousticSignatureNote: string;
  isRewrittenAtCapture: boolean;
  capturedAtClock: string;
  /** Set to true once player plays it in the matching decoding mode */
  decoded: boolean;
}

export interface RelayOption {
  id: string;
  label: string;
  sublabel: string;
}

export interface WindowFlare {
  id: string;
  color: 'green' | 'amber' | 'red';
  /** Normalized x (0.12 - 0.88) in Alpine Viewport */
  xNorm: number;
  /** Normalized y (0.35 - 0.72) */
  yNorm: number;
  label: string;
}

export type OutcomeTier = 'PERFECT' | 'PARTIAL' | 'TRAGIC' | 'BREACH';

export interface ShiftResolution {
  shiftId: string;
  tier: OutcomeTier;
  title: string;
  summary: string;
  futureRewriteHint: string;
  causalFlagsToAdd: string[];
  emfDelta: number;
  flare?: WindowFlare;
  allowsAdvance: boolean;
}

export interface RelaySubmission {
  frequencyKHz: number;
  azimuthDeg: number;
  directiveId: string;
  cipherId: string;
}

export interface ShiftDefinition {
  id: string;
  index: number;
  code: string;
  title: string;
  dateLabel: string;
  startClock: string;
  ambientTempC: number;
  initialEmf: number;
  briefingMemoTitle: string;
  briefingMemoBody: string[];
  /** Hint targets shown only as in-world scribbled notes on the handover memo */
  memoNotes: string[];
  signals: SignalDefinition[];
  relayDirectives: RelayOption[];
  relayCiphers: RelayOption[];
  evaluateRelay: (submission: RelaySubmission, causalFlags: string[], frame: ShiftFrame) => ShiftResolution;
}

export interface LogEntry {
  id: string;
  clock: string;
  tone: 'info' | 'signal' | 'warning' | 'causal' | 'danger';
  text: string;
}

export interface GameState extends ShiftFrame {
  checkpoints: Record<number, ShiftFrame>;
  history: ShiftResolution[];
}

export interface ShiftFrame {
  currentShiftIndex: number;
  clockMinutes: number; // minutes since 00:00 (can wrap past 1440)
  breakers: BreakerState;
  powerWatts: number;
  powerTrippedWarning: string | null;
  cabinTempC: number;
  frostLevel: number; // 0..1
  driftEmf: number; // 0..100
  tuner: TunerState;
  tapes: RecordedTape[];
  activeTapeId: string | null;
  tapeMode: TapePlaybackMode;
  tapePosition: number; // 0..1
  causalFlags: string[];
  discoveredSignalIds: string[];
  pinnedSectors: string[];
  selectedDirectiveId: string;
  selectedCipherId: string;
  shiftResolution: ShiftResolution | null;
  activeFlares: WindowFlare[];
  logs: LogEntry[];
  manualOpen: boolean;
  /** Used to trigger brief visual feedback on TX or breaker clack */
  lastTransmitAt: number;
  breachActive: boolean;
}

export type GameAction =
  | { type: 'TOGGLE_BREAKER'; breaker: keyof BreakerState }
  | { type: 'SET_FREQUENCY'; value: number }
  | { type: 'SET_AZIMUTH'; value: number }
  | { type: 'SET_FILTER'; value: number }
  | { type: 'RECORD_CURRENT_SIGNAL' }
  | { type: 'SELECT_TAPE'; tapeId: string | null }
  | { type: 'SET_TAPE_MODE'; mode: TapePlaybackMode }
  | { type: 'TOGGLE_MAP_PIN'; sectorId: string }
  | { type: 'SET_RELAY_DIRECTIVE'; directiveId: string }
  | { type: 'SET_RELAY_CIPHER'; cipherId: string }
  | { type: 'TRANSMIT_RELAY'; nowMs: number }
  | { type: 'TICK_SIMULATION'; dtSeconds: number }
  | { type: 'ADVANCE_SHIFT' }
  | { type: 'RETRY_SHIFT' }
  | { type: 'REWIND'; index: number }
  | { type: 'RESET_GAME' }
  | { type: 'SET_MANUAL_OPEN'; open: boolean }
  | { type: 'CLEAR_POWER_WARNING' };
