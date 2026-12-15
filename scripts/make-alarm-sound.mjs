// Builds assets/sounds/alarm.wav: about 10 s of beeps that speed up like the
// armed timer, then the explosion. Android plays it as the alarm notification
// sound. Run with: node scripts/make-alarm-sound.mjs
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import ffmpeg from 'ffmpeg-static';
import { beepGapMs } from '../src/timer.ts';
// The notification fires this long before the set time, so the explosion
// starts on the set time.
import { ALARM_LEAD_MS as LEAD_MS } from '../src/alarm.ts';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const sounds = path.join(root, 'assets', 'sounds');

// Beep start times, using the same gaps as the in-app countdown.
const beepTimes = [];
for (let t = 0; t < LEAD_MS; t += beepGapMs(LEAD_MS - t)) beepTimes.push(t);

const n = beepTimes.length;
const filter = [
  `[0:a]asplit=${n}${beepTimes.map((_, i) => `[s${i}]`).join('')}`,
  ...beepTimes.map((t, i) => `[s${i}]adelay=${t}:all=1[b${i}]`),
  `[1:a]adelay=${LEAD_MS}:all=1[boom]`,
  `${beepTimes.map((_, i) => `[b${i}]`).join('')}[boom]amix=inputs=${n + 1}:normalize=0:duration=longest[out]`,
].join(';');

execFileSync(
  ffmpeg,
  [
    '-y',
    '-i', path.join(sounds, 'beep.mp3'),
    '-i', path.join(sounds, 'boom.mp3'),
    '-filter_complex', filter,
    '-map', '[out]',
    '-ac', '1',
    '-ar', '44100',
    '-c:a', 'pcm_s16le',
    path.join(sounds, 'alarm.wav'),
  ],
  { stdio: ['ignore', 'ignore', 'inherit'] },
);

console.log(`alarm.wav: ${n} beeps, explosion at ${LEAD_MS / 1000} s`);
