import { StatusBar } from 'expo-status-bar';
import { useEffect, useReducer, useRef, useState } from 'react';
import { Animated, AppState, Pressable, StyleSheet, Text, Vibration, View } from 'react-native';
import { AudioPlayer, setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useKeepAwake } from 'expo-keep-awake';
import * as Notifications from 'expo-notifications';
import { beepGapMs, displayText, initialState, timerReducer } from './src/timer';
import {
  alarmDisplayText,
  alarmReducer,
  formatHHMM,
  initialAlarmState,
  isValidAlarmEntry,
  nextAlarmAt,
} from './src/alarm';
import {
  cancelAlarm,
  configureAlarmNotifications,
  ensureAlarmPermissions,
  isAlarmResponse,
  readScheduledAlarm,
  scheduleAlarm,
} from './src/alarmNotifications';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'] as const;
type Key = (typeof KEYS)[number];
const KEY_LABEL: Record<string, string> = { del: '⌫', ok: '✓' };

type Mode = 'timer' | 'alarm';
type AlarmProblem = 'permission' | 'invalid' | 'failed' | null;

const TICK_MS = 100;
const LED_FLASH_MS = 80;
const CANCEL_HOLD_MS = 2000;
/** How often an open app checks whether the set alarm time has come. */
const ALARM_CHECK_MS = 1000;
/** If the app only notices the alarm time later than this (it was in the
 *  background), the alarm already went off without it: show it as gone. */
const ALARM_LATE_MS = 5000;

configureAlarmNotifications();

function replay(player: AudioPlayer) {
  player.seekTo(0);
  player.play();
}

/** Flash and vibration shown when the bomb goes off. */
function explosionEffect(flash: Animated.Value) {
  Vibration.vibrate(800);
  flash.setValue(1);
  Animated.timing(flash, { toValue: 0, duration: 1500, useNativeDriver: true }).start();
}

// Mounted only while armed, so the screen sleeps normally otherwise.
function KeepScreenOn() {
  useKeepAwake();
  return null;
}

export default function App() {
  const [mode, setMode] = useState<Mode>('timer');
  const [state, dispatch] = useReducer(timerReducer, initialState);
  const [alarm, alarmDispatch] = useReducer(alarmReducer, initialAlarmState);
  const [alarmProblem, setAlarmProblem] = useState<AlarmProblem>(null);
  const [ledOn, setLedOn] = useState(false);
  const flash = useRef(new Animated.Value(0)).current;

  const keyPlayer = useAudioPlayer(require('./assets/sounds/key.mp3'));
  const beepA = useAudioPlayer(require('./assets/sounds/beep.mp3'));
  const beepB = useAudioPlayer(require('./assets/sounds/beep.mp3'));
  const boomPlayer = useAudioPlayer(require('./assets/sounds/boom.mp3'));

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true });
  }, []);

  const endsAt = state.kind === 'armed' ? state.endsAt : null;
  const armed = state.kind === 'armed';
  const timerExploded = state.kind === 'exploded';
  const alarmExploded = alarm.kind === 'exploded';

  // Countdown: remaining time is always derived from endsAt.
  useEffect(() => {
    if (endsAt === null) return;
    const id = setInterval(() => dispatch({ type: 'tick', now: Date.now() }), TICK_MS);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') dispatch({ type: 'tick', now: Date.now() });
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [endsAt]);

  // Beep loop: gap shrinks in the last 10 seconds and the beeps keep going
  // until the explosion. Two beep players alternate so fast beeps never cut
  // each other off.
  useEffect(() => {
    if (endsAt === null) return;
    let timeout: ReturnType<typeof setTimeout>;
    let ledTimeout: ReturnType<typeof setTimeout>;
    let useA = true;
    const beep = () => {
      const remaining = endsAt - Date.now();
      if (remaining <= 0) return;
      replay(useA ? beepA : beepB);
      useA = !useA;
      setLedOn(true);
      ledTimeout = setTimeout(() => setLedOn(false), LED_FLASH_MS);
      timeout = setTimeout(beep, beepGapMs(remaining));
    };
    beep();
    return () => {
      clearTimeout(timeout);
      clearTimeout(ledTimeout);
      setLedOn(false);
    };
  }, [endsAt, beepA, beepB]);

  // Timer explosion.
  useEffect(() => {
    if (!timerExploded) return;
    replay(boomPlayer);
    explosionEffect(flash);
  }, [timerExploded, boomPlayer, flash]);

  // Alarm explosion: the boom comes from the notification sound, so only the
  // flash and vibration run here.
  useEffect(() => {
    if (alarmExploded) explosionEffect(flash);
  }, [alarmExploded, flash]);

  // The system is the source of truth for the alarm: read it on launch and
  // whenever the app comes back to the foreground.
  useEffect(() => {
    const sync = () =>
      readScheduledAlarm()
        .then((a) => alarmDispatch({ type: 'sync', alarm: a }))
        .catch(() => {});
    sync();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') sync();
    });
    return () => sub.remove();
  }, []);

  // With the app open, go off at the set time.
  const alarmAt = alarm.kind === 'set' ? alarm.alarmAt : null;
  useEffect(() => {
    if (alarmAt === null) return;
    const id = setInterval(() => {
      const late = Date.now() - alarmAt;
      if (late < 0) return;
      if (late <= ALARM_LATE_MS) {
        alarmDispatch({ type: 'explode' });
        setMode((m) => (armed ? m : 'alarm'));
      } else {
        alarmDispatch({ type: 'cleared' });
      }
    }, ALARM_CHECK_MS);
    return () => clearInterval(id);
  }, [alarmAt, armed]);

  // Opened by tapping the alarm notification: show the explosion.
  const response = Notifications.useLastNotificationResponse();
  const handledResponse = useRef<string | null>(null);
  useEffect(() => {
    if (!isAlarmResponse(response)) return;
    const id = response!.notification.request.identifier + response!.notification.date;
    if (handledResponse.current === id) return;
    handledResponse.current = id;
    Notifications.clearLastNotificationResponse();
    alarmDispatch({ type: 'explode' });
    if (!armed) setMode('alarm');
  }, [response, armed]);

  const confirmAlarm = async () => {
    if (alarm.kind !== 'idle' || alarm.entry === '') return;
    if (!isValidAlarmEntry(alarm.entry)) {
      setAlarmProblem('invalid');
      return;
    }
    const entry = alarm.entry;
    try {
      if (!(await ensureAlarmPermissions())) {
        setAlarmProblem('permission');
        return;
      }
      const scheduled = await scheduleAlarm(nextAlarmAt(entry, new Date()));
      setAlarmProblem(null);
      alarmDispatch({ type: 'set', alarm: scheduled });
    } catch {
      setAlarmProblem('failed');
    }
  };

  const defuseAlarm = async () => {
    if (alarm.kind !== 'set') return;
    try {
      await cancelAlarm(alarm.id);
      alarmDispatch({ type: 'cleared' });
    } catch {
      setAlarmProblem('failed');
    }
  };

  const onKey = (key: Key) => {
    replay(keyPlayer);
    if (mode === 'timer') {
      if (key === 'del') dispatch({ type: 'delete' });
      else if (key === 'ok') dispatch({ type: 'confirm', now: Date.now() });
      else dispatch({ type: 'digit', digit: key });
      return;
    }
    if (alarm.kind === 'idle' && key !== 'ok') setAlarmProblem(null);
    if (key === 'del') alarmDispatch({ type: 'delete' });
    else if (key === 'ok') {
      if (alarm.kind === 'idle') confirmAlarm();
      else alarmDispatch({ type: 'confirm' });
    } else alarmDispatch({ type: 'digit', digit: key });
  };

  const onDeleteHold = () => {
    if (mode === 'timer' && armed) dispatch({ type: 'cancel' });
    else if (mode === 'alarm') defuseAlarm();
  };

  const exploded = mode === 'timer' ? timerExploded : alarmExploded;
  // Locked while armed or while the shown mode is exploded (a key resets it).
  const toggleLocked = armed || exploded;

  let status: string;
  let hint: string;
  if (mode === 'timer') {
    status = armed ? 'ARMED' : timerExploded ? 'DETONATED' : 'ENTER TIME';
    hint = armed
      ? 'Hold ⌫ for 2 s to disarm'
      : timerExploded
        ? 'Press any key to reset'
        : 'Type MM:SS (e.g. 1 2 3 = 01:23), then ✓';
  } else if (alarm.kind === 'set') {
    status = 'ALARM SET';
    hint = `Goes off at ${formatHHMM(alarm.alarmAt)}. Hold ⌫ for 2 s to defuse`;
  } else if (alarm.kind === 'exploded') {
    status = 'DETONATED';
    hint = 'Press any key to reset';
  } else {
    status = 'SET ALARM';
    hint =
      alarmProblem === 'permission'
        ? 'Allow notifications to use the alarm'
        : alarmProblem === 'invalid'
          ? 'Enter a time from 00:00 to 23:59'
          : alarmProblem === 'failed'
            ? 'Could not set the alarm, try again'
            : 'Type HH:MM (e.g. 7 3 0 = 07:30), then ✓';
  }

  return (
    <View style={[styles.screen, exploded && styles.screenExploded]}>
      <StatusBar style="light" />
      {armed && <KeepScreenOn />}

      <View style={styles.casing}>
        <View style={[styles.toggle, toggleLocked && styles.toggleLocked]}>
          {(['timer', 'alarm'] as const).map((m) => (
            <Pressable
              key={m}
              disabled={toggleLocked}
              onPress={() => {
                replay(keyPlayer);
                setMode(m);
              }}
              style={[styles.toggleOption, mode === m && styles.toggleOptionOn]}
            >
              <Text style={[styles.toggleText, mode === m && styles.toggleTextOn]}>
                {m === 'timer' ? 'TIMER' : 'ALARM'}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.ledRow}>
          <View style={[styles.led, ledOn && styles.ledOn]} />
          <Text style={styles.status}>{status}</Text>
        </View>

        <View style={styles.display}>
          <Text style={[styles.displayText, exploded && styles.displayExploded]}>
            {mode === 'timer' ? displayText(state) : alarmDisplayText(alarm)}
          </Text>
        </View>

        <View style={styles.keypad}>
          {KEYS.map((key) => (
            <Pressable
              key={key}
              onPress={() => onKey(key)}
              onLongPress={key === 'del' ? onDeleteHold : undefined}
              delayLongPress={CANCEL_HOLD_MS}
              style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
            >
              <Text style={[styles.keyText, key === 'ok' && styles.okText]}>
                {KEY_LABEL[key] ?? key}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.hint}>{hint}</Text>
      </View>

      <Animated.View pointerEvents="none" style={[styles.flash, { opacity: flash }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#14160f',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  screenExploded: { backgroundColor: '#5a0e08' },
  casing: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#4b4f2c',
    borderRadius: 14,
    padding: 18,
    borderWidth: 3,
    borderColor: '#33361d',
  },
  toggle: {
    flexDirection: 'row',
    backgroundColor: '#1c1d14',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#202418',
    padding: 3,
    marginBottom: 12,
  },
  toggleLocked: { opacity: 0.45 },
  toggleOption: { flex: 1, paddingVertical: 8, borderRadius: 5, alignItems: 'center' },
  toggleOptionOn: { backgroundColor: '#2a2a26', borderBottomWidth: 3, borderBottomColor: '#161613' },
  toggleText: { color: '#8a8a70', fontFamily: 'monospace', fontSize: 14, fontWeight: 'bold', letterSpacing: 3 },
  toggleTextOn: { color: '#7dff5a' },
  ledRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  led: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#3a0d0d',
    borderWidth: 2,
    borderColor: '#1c1c1c',
    marginRight: 10,
  },
  ledOn: { backgroundColor: '#ff2b2b', shadowColor: '#ff2b2b', shadowRadius: 8, shadowOpacity: 1, elevation: 6 },
  status: { color: '#d9d9b8', fontFamily: 'monospace', fontSize: 14, letterSpacing: 2 },
  display: {
    backgroundColor: '#0b1408',
    borderRadius: 6,
    borderWidth: 3,
    borderColor: '#202418',
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 18,
  },
  displayText: { color: '#7dff5a', fontFamily: 'monospace', fontSize: 64, fontWeight: 'bold', letterSpacing: 4 },
  displayExploded: { color: '#ff4a2b' },
  keypad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  key: {
    width: '31%',
    aspectRatio: 1.4,
    backgroundColor: '#2a2a26',
    borderRadius: 10,
    marginBottom: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 4,
    borderBottomColor: '#161613',
  },
  keyPressed: { backgroundColor: '#3a3a34', borderBottomWidth: 1, marginTop: 3 },
  keyText: { color: '#e6e6d6', fontSize: 30, fontWeight: 'bold' },
  okText: { color: '#7dff5a' },
  hint: { color: '#c9c9a8', textAlign: 'center', marginTop: 6, fontSize: 13 },
  flash: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#ffb347' },
});
