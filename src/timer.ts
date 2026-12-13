// Pure timer logic: no React, no audio. See openspec bomb-timer spec.

export type TimerState =
  | { kind: 'idle'; entry: string }
  | { kind: 'armed'; endsAt: number; remainingMs: number }
  | { kind: 'exploded' };

export type TimerAction =
  | { type: 'digit'; digit: string }
  | { type: 'delete' }
  | { type: 'confirm'; now: number }
  | { type: 'cancel' }
  | { type: 'tick'; now: number }
  | { type: 'reset' };

export const initialState: TimerState = { kind: 'idle', entry: '' };

const MAX_DIGITS = 4;
const MAX_SECONDS = 99 * 60 + 59;
const FAST_BEEP_START_MS = 10_000;
/** At this much time left the beeps reach top speed, and stay there until zero. */
export const FASTEST_AT_MS = 1000;
const SLOW_GAP_MS = 1000;
const FASTEST_GAP_MS = 150;

/** Reads a right-aligned MMSS entry: "123" is 1 min 23 s. */
function entryParts(entry: string): { minutes: number; seconds: number } {
  const padded = entry.padStart(4, '0');
  return { minutes: Number(padded.slice(0, 2)), seconds: Number(padded.slice(2)) };
}

/** Total time of an entry in ms, with seconds rolled over and capped at 99:59. */
export function entryToMs(entry: string): number {
  const { minutes, seconds } = entryParts(entry);
  return Math.min(minutes * 60 + seconds, MAX_SECONDS) * 1000;
}

export function timerReducer(state: TimerState, action: TimerAction): TimerState {
  if (action.type === 'reset') return initialState;

  switch (state.kind) {
    case 'idle':
      switch (action.type) {
        case 'digit':
          if (state.entry.length >= MAX_DIGITS) return state;
          if (state.entry === '' && action.digit === '0') return state;
          return { kind: 'idle', entry: state.entry + action.digit };
        case 'delete':
          return { kind: 'idle', entry: state.entry.slice(0, -1) };
        case 'confirm': {
          const remainingMs = entryToMs(state.entry);
          if (remainingMs < 1000) return state;
          return { kind: 'armed', endsAt: action.now + remainingMs, remainingMs };
        }
        default:
          return state;
      }

    case 'armed':
      switch (action.type) {
        case 'tick': {
          const remainingMs = Math.max(0, state.endsAt - action.now);
          if (remainingMs === 0) return { kind: 'exploded' };
          return { ...state, remainingMs };
        }
        case 'cancel':
          return initialState;
        default:
          // Digits, short delete and confirm are ignored while armed.
          return state;
      }

    case 'exploded':
      // Any key press returns to idle.
      switch (action.type) {
        case 'digit':
        case 'delete':
        case 'confirm':
          return initialState;
        default:
          return state;
      }
  }
}

/** Formats milliseconds as MM:SS, rounding up so 00:00 only shows at zero. */
export function formatMMSS(ms: number): string {
  const totalSeconds = Math.ceil(Math.max(0, ms) / 1000);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** The text the LCD shows for the given state. */
export function displayText(state: TimerState): string {
  switch (state.kind) {
    case 'idle': {
      // Show the digits as typed, so 01:75 stays 01:75 until confirm.
      const { minutes, seconds } = entryParts(state.entry);
      return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
    case 'armed':
      return formatMMSS(state.remainingMs);
    case 'exploded':
      return '00:00';
  }
}

/** Gap until the next beep: 1 s normally, shrinking from 10 s left to 150 ms at 1 s left. */
export function beepGapMs(remainingMs: number): number {
  if (remainingMs > FAST_BEEP_START_MS) return SLOW_GAP_MS;
  const r = Math.max(0, remainingMs - FASTEST_AT_MS) / (FAST_BEEP_START_MS - FASTEST_AT_MS);
  return Math.round(FASTEST_GAP_MS + (SLOW_GAP_MS - FASTEST_GAP_MS) * r);
}
