import {
  ALARM_LEAD_MS,
  AlarmAction,
  alarmDisplayText,
  alarmEntryParts,
  alarmReducer,
  AlarmState,
  fireAt,
  initialAlarmState,
  isValidAlarmEntry,
  nextAlarmAt,
} from './alarm';

const run = (actions: AlarmAction[], start: AlarmState = initialAlarmState) =>
  actions.reduce(alarmReducer, start);
const digits = (s: string): AlarmAction[] => s.split('').map((digit) => ({ type: 'digit', digit }));

/** A local time today (2026-12-13). */
const at = (h: number, m: number, s = 0) => new Date(2026, 11, 13, h, m, s);

const SET: AlarmState = { kind: 'set', id: 'n1', alarmAt: at(7, 30).getTime() };

describe('alarm time entry', () => {
  it('typing 7, 3, 0 shows 07:30', () => {
    expect(alarmDisplayText(run(digits('730')))).toBe('07:30');
    expect(alarmEntryParts('730')).toEqual({ hours: 7, minutes: 30 });
  });

  it('accepts a leading zero, so 0 shows 00:00 with one digit', () => {
    const s = run(digits('0'));
    expect(s).toEqual({ kind: 'idle', entry: '0' });
    expect(alarmDisplayText(s)).toBe('00:00');
  });

  it('ignores a fifth digit', () => {
    expect(run(digits('07305'))).toEqual({ kind: 'idle', entry: '0730' });
  });

  it('delete removes the last digit', () => {
    const s = run([...digits('730'), { type: 'delete' }]);
    expect(s).toEqual({ kind: 'idle', entry: '73' });
    expect(alarmDisplayText(s)).toBe('00:73');
  });

  it('confirm alone does not change the entry', () => {
    expect(run([...digits('730'), { type: 'confirm' }])).toEqual({ kind: 'idle', entry: '730' });
  });
});

describe('validating the alarm time', () => {
  it.each(['730', '0', '2359', '1200'])('accepts %s', (e) => {
    expect(isValidAlarmEntry(e)).toBe(true);
  });

  it.each(['', '2500', '775', '2360'])('refuses %p', (e) => {
    expect(isValidAlarmEntry(e)).toBe(false);
  });
});

describe('next alarm time', () => {
  it('is later today when the time is still ahead', () => {
    expect(nextAlarmAt('730', at(6, 0))).toBe(at(7, 30).getTime());
  });

  it('is tomorrow when the time has passed', () => {
    expect(nextAlarmAt('730', at(8, 0))).toBe(new Date(2026, 11, 14, 7, 30).getTime());
  });

  it('is tomorrow at midnight for 00:00', () => {
    expect(nextAlarmAt('0', at(23, 0))).toBe(new Date(2026, 11, 14, 0, 0).getTime());
  });

  it('moves to tomorrow when less than 10 s are left before the set time', () => {
    expect(nextAlarmAt('730', at(7, 29, 55))).toBe(new Date(2026, 11, 14, 7, 30).getTime());
  });

  it('stays today when more than 10 s are left', () => {
    expect(nextAlarmAt('730', at(7, 29, 45))).toBe(at(7, 30).getTime());
  });

  it('fires 10 s before the set time', () => {
    expect(ALARM_LEAD_MS).toBe(10_000);
    expect(fireAt(at(7, 30).getTime())).toBe(at(7, 29, 50).getTime());
  });
});

describe('set alarm', () => {
  it('shows its time once set', () => {
    const s = run([...digits('730'), { type: 'set', alarm: { id: 'n1', alarmAt: at(7, 30).getTime() } }]);
    expect(s).toEqual(SET);
    expect(alarmDisplayText(s)).toBe('07:30');
  });

  it('ignores digits, confirm and a short delete', () => {
    expect(run([...digits('12'), { type: 'confirm' }, { type: 'delete' }], SET)).toEqual(SET);
  });

  it('returns to an empty entry when cleared', () => {
    const s = run([{ type: 'cleared' }], SET);
    expect(s).toEqual(initialAlarmState);
    expect(alarmDisplayText(s)).toBe('00:00');
  });
});

describe('syncing with the system', () => {
  it('shows the scheduled alarm after reopening', () => {
    expect(run([{ type: 'sync', alarm: { id: 'n1', alarmAt: at(7, 30).getTime() } }])).toEqual(SET);
  });

  it('drops a shown alarm the system no longer has', () => {
    expect(run([{ type: 'sync', alarm: null }], SET)).toEqual(initialAlarmState);
  });

  it('keeps a typed entry when nothing is scheduled', () => {
    expect(run([...digits('73'), { type: 'sync', alarm: null }])).toEqual({ kind: 'idle', entry: '73' });
  });

  it('keeps the exploded screen when nothing is scheduled', () => {
    expect(run([{ type: 'sync', alarm: null }], { kind: 'exploded' })).toEqual({ kind: 'exploded' });
  });
});

describe('alarm going off', () => {
  it('explodes', () => {
    expect(run([{ type: 'explode' }], SET)).toEqual({ kind: 'exploded' });
  });

  it.each<AlarmAction>([{ type: 'digit', digit: '5' }, { type: 'delete' }, { type: 'confirm' }])(
    'any key resets to an empty entry (%p)',
    (key) => {
      const s = run([key], { kind: 'exploded' });
      expect(s).toEqual(initialAlarmState);
      expect(alarmDisplayText(s)).toBe('00:00');
    },
  );
});
