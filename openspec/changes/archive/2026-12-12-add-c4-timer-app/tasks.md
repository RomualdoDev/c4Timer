# Tasks

## 1. Project setup

- [x] 1.1 Create the Expo TypeScript project at the repo root with `npx create-expo-app@latest . --template blank-typescript` (keeping `openspec/`) and verify `npx expo start` prints a QR code
- [x] 1.2 Install `expo-audio` and `expo-keep-awake` with `npx expo install`, add Jest with `jest-expo`, set portrait orientation and the app name "C4 Timer" in `app.json`; verify `npx tsc --noEmit` and `npm test` (no tests yet, passes with `--passWithNoTests`) succeed

## 2. Sounds

- [x] 2.1 Write `scripts/make-sounds.js` (no dependencies) that generates `assets/sounds/beep.wav`, `key.wav` and `boom.wav` as described in design.md, add an `npm run sounds` script; verify the three files are created, are valid WAVs (play them on the PC) and sound like a beep, a click and an explosion

## 3. Timer logic

- [x] 3.1 Implement `src/timer.ts`: the idle/armed/exploded reducer (digit, delete, confirm, cancel, tick, reset), `formatMMSS(ms)` and `beepGapMs(remainingMs)`; verify with `src/timer.test.ts` covering every scenario in the spec's keypad, arming, countdown, explosion, cancel and beep-speed requirements (`npm test` passes)

## 4. Screen

- [x] 4.1 Build the bomb UI in `App.tsx` (casing, LED, LCD display, 3×4 keypad) wired to the reducer with the 100 ms tick and a key click on every press; verify in Expo Go that typing, delete, MM:SS entry with the 4-digit limit, and confirm behave as in the spec
- [x] 4.2 Add the beep loop (gap from `beepGapMs`, LED flash per beep), `useKeepAwake` while armed, and hold-delete-2s to cancel; verify in Expo Go with a 1-minute timer that beeps speed up in the last 10 s, the screen stays on, and holding delete cancels while a tap does not
- [x] 4.3 Add the exploded state: stop beeps, play `boom.wav`, vibrate, show the red flash screen, any key resets to idle; verify in Expo Go that a 1-minute timer explodes at `00:00` and a key press returns to `00:00` idle
- [x] 4.4 Verify on the phone that leaving the app for ~1 minute while armed and coming back shows the correct remaining time, and that coming back after zero shows the exploded state

## 5. Docs

- [x] 5.1 Write `README.md` with how to run it in Expo Go, how to regenerate sounds, and the optional APK build (`npx eas-cli build -p android --profile preview`); verify the run steps work as written from a fresh terminal

## 6. Seconds entry and game-style sounds

- [x] 6.1 Update `src/timer.ts` for 4-digit `MMSS` entry, seconds rollover and the 99:59 cap, and `beepGapMs` reaching 150 ms at 1 s; verify with updated tests in `src/timer.test.ts` covering the spec's time-entry, arming and beep-speed scenarios (`npm test` passes)
- [x] 6.2 Rework `scripts/make-sounds.js` with the new recipes in design.md and add `warning.wav`; verify `npm run sounds` writes all four files, they load as WAVs, and their levels show the intended shapes (beep/key steady, warning rising, boom loud then a long decay)
- [x] 6.3 In `App.tsx`, keep the fast beeps going through the last second with no warning tone; verify in Expo Go with a `00:15` timer that beeps speed up, continue to the end, and the explosion follows with no sound in between
- [x] 6.4 Replace the generated sounds with the top-rated CC0 Freesound effects (beep, key, warning, explosion) as MP3s, credit them in `assets/sounds/CREDITS.md`, and remove `scripts/make-sounds.js` and its WAVs; verify each license on its Freesound page, the files are valid MP3s, and `npx tsc --noEmit`, `npm test` and an Android bundle export pass
