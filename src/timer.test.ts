import {
  beepGapMs,
  displayText,
  formatMMSS,
  initialState,
  timerReducer,
  TimerAction,
  TimerState,
  FASTEST_AT_MS,
} from './timer';

const run = (actions: TimerAction[], start: TimerState = initialState) =>
  actions.reduce(timerReducer, start);
const digits = (s: string): TimerAction[] => s.split('').map((digit) => ({ type: 'digit', digit }));

describe('time entry on the keypad', () => {
  it('typing 1, 2, 3 shows 01:23', () => {
    expect(displayText(run(digits('123')))).toBe('01:23');
  });

  it('typing 5 shows 00:05', () => {
    expect(displayText(run(digits('5')))).toBe('00:05');
  });

  it('typing 1, 5, 0, 0 shows 15:00', () => {
    expect(displayText(run(digits('1500')))).toBe('15:00');
  });

  it('delete removes the last digit', () => {
    const s = run([...digits('123'), { type: 'delete' }]);
    expect(s).toEqual({ kind: 'idle', entry: '12' });
    expect(displayText(s)).toBe('00:12');
  });

  it('ignores a fifth digit', () => {
    expect(run(digits('12345'))).toEqual({ kind: 'idle', entry: '1234' });
  });

  it('ignores a leading zero', () => {
    const s = run(digits('0'));
    expect(s).toEqual({ kind: 'idle', entry: '' });
    expect(displayText(s)).toBe('00:00');
  });

  it('shows seconds over 59 as typed until confirm', () => {
    expect(displayText(run(digits('175')))).toBe('01:75');
  });
});

describe('arming the timer', () => {
  it('confirm on 01:23 arms the timer at 01:23', () => {
    const s = run([...digits('123'), { type: 'confirm', now: 1000 }]);
    expect(s).toEqual({ kind: 'armed', endsAt: 1000 + 83_000, remainingMs: 83_000 });
    expect(displayText(s)).toBe('01:23');
  });

  it('rolls seconds over: 01:75 arms as 02:15', () => {
    expect(displayText(run([...digits('175'), { type: 'confirm', now: 0 }]))).toBe('02:15');
  });

  it('caps at 99:59', () => {
    expect(displayText(run([...digits('9999'), { type: 'confirm', now: 0 }]))).toBe('99:59');
  });

  it('arms with a single second', () => {
    expect(run([...digits('1'), { type: 'confirm', now: 0 }])).toMatchObject({ kind: 'armed', remainingMs: 1000 });
  });

  it('confirm with no entry stays idle', () => {
    expect(run([{ type: 'confirm', now: 0 }])).toEqual(initialState);
  });
});

describe('countdown', () => {
  const armed1 = run([...digits('100'), { type: 'confirm', now: 0 }]);

  it('shows 00:50 after 10 seconds', () => {
    expect(displayText(run([{ type: 'tick', now: 10_000 }], armed1))).toBe('00:50');
  });

  it('is computed from the arming time, so it is right after a pause', () => {
    const armed5 = run([...digits('500'), { type: 'confirm', now: 0 }]);
    expect(displayText(run([{ type: 'tick', now: 120_000 }], armed5))).toBe('03:00');
  });

  it('ignores digits, confirm and a short delete while armed', () => {
    const s = run([...digits('3'), { type: 'delete' }, { type: 'confirm', now: 5 }], armed1);
    expect(s).toBe(armed1);
  });
});

describe('explosion', () => {
  const armed1 = run([...digits('100'), { type: 'confirm', now: 0 }]);

  it('explodes when time reaches zero', () => {
    expect(run([{ type: 'tick', now: 60_000 }], armed1)).toEqual({ kind: 'exploded' });
  });

  it('explodes on return if zero passed while away', () => {
    expect(run([{ type: 'tick', now: 999_999 }], armed1)).toEqual({ kind: 'exploded' });
  });

  it.each<TimerAction>([{ type: 'digit', digit: '7' }, { type: 'delete' }, { type: 'confirm', now: 0 }])(
    'any key resets to idle (%o)',
    (action) => {
      const s = run([action], { kind: 'exploded' });
      expect(s).toEqual(initialState);
      expect(displayText(s)).toBe('00:00');
    },
  );
});

describe('cancelling', () => {
  it('cancel while armed returns to idle', () => {
    const armed = run([...digits('1'), { type: 'confirm', now: 0 }]);
    const s = run([{ type: 'cancel' }], armed);
    expect(s).toEqual(initialState);
    expect(displayText(s)).toBe('00:00');
  });
});

describe('formatMMSS', () => {
  it('rounds up partial seconds', () => {
    expect(formatMMSS(49_001)).toBe('00:50');
    expect(formatMMSS(1)).toBe('00:01');
    expect(formatMMSS(0)).toBe('00:00');
    expect(formatMMSS(99 * 60_000)).toBe('99:00');
  });
});

describe('beep speed', () => {
  it('beeps once per second with more than 10 s left', () => {
    expect(beepGapMs(60_000)).toBe(1000);
    expect(beepGapMs(10_001)).toBe(1000);
  });

  it('speeds up over the last 10 s, reaching 0.2 s or less at 1 s left', () => {
    expect(beepGapMs(10_000)).toBe(1000);
    expect(beepGapMs(5_000)).toBeLessThan(1000);
    expect(beepGapMs(2_000)).toBeLessThan(beepGapMs(5_000));
    expect(beepGapMs(FASTEST_AT_MS)).toBe(150);
    expect(beepGapMs(FASTEST_AT_MS)).toBeLessThanOrEqual(200);
  });

  it('keeps beeping at top speed in the last second', () => {
    expect(beepGapMs(500)).toBe(150);
    expect(beepGapMs(1)).toBe(150);
  });
});
