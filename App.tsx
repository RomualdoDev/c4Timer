import { StatusBar } from 'expo-status-bar';
import { useEffect, useReducer, useRef, useState } from 'react';
import { Animated, AppState, Pressable, StyleSheet, Text, Vibration, View } from 'react-native';
import { AudioPlayer, setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useKeepAwake } from 'expo-keep-awake';
import { beepGapMs, displayText, initialState, timerReducer } from './src/timer';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'] as const;
type Key = (typeof KEYS)[number];
const KEY_LABEL: Record<string, string> = { del: '⌫', ok: '✓' };

const TICK_MS = 100;
const LED_FLASH_MS = 80;
const CANCEL_HOLD_MS = 2000;

function replay(player: AudioPlayer) {
  player.seekTo(0);
  player.play();
}

// Mounted only while armed, so the screen sleeps normally otherwise.
function KeepScreenOn() {
  useKeepAwake();
  return null;
}

export default function App() {
  const [state, dispatch] = useReducer(timerReducer, initialState);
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

  // Explosion.
  const exploded = state.kind === 'exploded';
  useEffect(() => {
    if (!exploded) return;
    replay(boomPlayer);
    Vibration.vibrate(800);
    flash.setValue(1);
    Animated.timing(flash, { toValue: 0, duration: 1500, useNativeDriver: true }).start();
  }, [exploded, boomPlayer, flash]);

  const onKey = (key: Key) => {
    replay(keyPlayer);
    if (key === 'del') dispatch({ type: 'delete' });
    else if (key === 'ok') dispatch({ type: 'confirm', now: Date.now() });
    else dispatch({ type: 'digit', digit: key });
  };

  const armed = state.kind === 'armed';
  const status = armed ? 'ARMED' : exploded ? 'DETONATED' : 'ENTER TIME';

  return (
    <View style={[styles.screen, exploded && styles.screenExploded]}>
      <StatusBar style="light" />
      {armed && <KeepScreenOn />}

      <View style={styles.casing}>
        <View style={styles.ledRow}>
          <View style={[styles.led, ledOn && styles.ledOn]} />
          <Text style={styles.status}>{status}</Text>
        </View>

        <View style={styles.display}>
          <Text style={[styles.displayText, exploded && styles.displayExploded]}>
            {displayText(state)}
          </Text>
        </View>

        <View style={styles.keypad}>
          {KEYS.map((key) => (
            <Pressable
              key={key}
              onPress={() => onKey(key)}
              onLongPress={key === 'del' && armed ? () => dispatch({ type: 'cancel' }) : undefined}
              delayLongPress={CANCEL_HOLD_MS}
              style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
            >
              <Text style={[styles.keyText, key === 'ok' && styles.okText]}>
                {KEY_LABEL[key] ?? key}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.hint}>
          {armed ? 'Hold ⌫ for 2 s to disarm' : exploded ? 'Press any key to reset' : 'Type MM:SS (e.g. 1 2 3 = 01:23), then ✓'}
        </Text>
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
