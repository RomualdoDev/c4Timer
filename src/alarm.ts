// Pure alarm logic: no React, no notifications. See openspec bomb-alarm spec.
// Scheduling with the system happens in App.tsx / alarmNotifications.ts, which
// dispatch the outcome ('set', 'cleared', 'explode') to this reducer.

/** The notification fires this long before the set time, so the explosion
 *  at the end of alarm.wav starts on the set time. Changing it means
 *  rebuilding alarm.wav with scripts/make-alarm-sound.mjs. */
export const ALARM_LEAD_MS = 10_000;

const MAX_DIGITS = 4;

export type ScheduledAlarm = { id: string; alarmAt: number };

export type AlarmState =
  | { kind: 'idle'; entry: string }
  | ({ kind: 'set' } & ScheduledAlarm)
  | { kind: 'exploded' };

export type AlarmAction =
  | { type: 'digit'; digit: string }
  | { type: 'delete' }
  | { type: 'confirm' }
  /** The alarm was scheduled with the system. */
  | { type: 'set'; alarm: ScheduledAlarm }
  /** The alarm was cancelled. */
  | { type: 'cleared' }
  /** The set time was reached, or the user opened the alarm notification. */
  | { type: 'explode' }
  /** What the system says is scheduled, read on launch and on return to the app. */
  | { type: 'sync'; alarm: ScheduledAlarm | null };

export const initialAlarmState: AlarmState = { kind: 'idle', entry: '' };

/** Reads a right-aligned HHMM entry: "730" is 07:30. */
export function alarmEntryParts(entry: string): { hours: number; minutes: number } {
  const padded = entry.padStart(4, '0');
  return { hours: Number(padded.slice(0, 2)), minutes: Number(padded.slice(2)) };
}

export function isValidAlarmEntry(entry: string): boolean {
  if (entry === '') return false;
  const { hours, minutes } = alarmEntryParts(entry);
  return hours <= 23 && minutes <= 59;
}

/** When the notification must fire for an alarm at `alarmAt` (ms). */
export function fireAt(alarmAt: number): number {
  return alarmAt - ALARM_LEAD_MS;
}

/**
 * The next moment (ms) the local clock shows the entry's HH:MM and whose fire
 * moment is still ahead of `now`: today, otherwise tomorrow.
 */
export function nextAlarmAt(entry: string, now: Date): number {
  const { hours, minutes } = alarmEntryParts(entry);
  const at = new Date(now);
  at.setHours(hours, minutes, 0, 0);
  if (fireAt(at.getTime()) <= now.getTime()) at.setDate(at.getDate() + 1);
  return at.getTime();
}

const pad2 = (n: number) => String(n).padStart(2, '0');

export function formatHHMM(ms: number): string {
  const d = new Date(ms);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** The text the LCD shows in alarm mode. */
export function alarmDisplayText(state: AlarmState): string {
  switch (state.kind) {
    case 'idle': {
      const { hours, minutes } = alarmEntryParts(state.entry);
      return `${pad2(hours)}:${pad2(minutes)}`;
    }
    case 'set':
      return formatHHMM(state.alarmAt);
    case 'exploded':
      return '00:00';
  }
}

export function alarmReducer(state: AlarmState, action: AlarmAction): AlarmState {
  switch (action.type) {
    case 'set':
      return { kind: 'set', ...action.alarm };
    case 'cleared':
      return initialAlarmState;
    case 'explode':
      return { kind: 'exploded' };
    case 'sync':
      if (action.alarm) return { kind: 'set', ...action.alarm };
      // Nothing scheduled: a shown alarm is gone (it fired or was removed).
      return state.kind === 'set' ? initialAlarmState : state;
  }

  switch (state.kind) {
    case 'idle':
      switch (action.type) {
        case 'digit':
          // Leading zeros are kept, so 0 then confirm sets midnight.
          if (state.entry.length >= MAX_DIGITS) return state;
          return { kind: 'idle', entry: state.entry + action.digit };
        case 'delete':
          return { kind: 'idle', entry: state.entry.slice(0, -1) };
        default:
          // Confirm is handled by the caller: it schedules, then dispatches 'set'.
          return state;
      }
    case 'set':
      // Digits, confirm and a short delete are ignored while an alarm is set.
      return state;
    case 'exploded':
      // Any key press returns to idle.
      return initialAlarmState;
  }
}
