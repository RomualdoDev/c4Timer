# Design

## Context

The repository is empty apart from `openspec/`. The machine has Node.js and JDK 21 but no Android SDK, Android Studio or `adb`. The app must be very simple (see proposal.md) and the behavior is defined in `specs/bomb-timer/spec.md`.

## Goals / Non-Goals

**Goals:**
- One screen, one small state machine, as little code as possible.
- Runnable on an Android phone without installing the Android SDK.
- Countdown that stays accurate even if JS timers drift or the app is paused.

**Non-Goals:**
- Beeping while the app is in the background or the screen is locked.
- Automated UI tests: the timer logic gets unit tests, the screen is checked by hand on a phone.
- Custom fonts or image assets.

## Decisions

### Expo (React Native, TypeScript) over native Kotlin or a PWA
- **Expo**: runs on the phone right away through the Expo Go app (scan a QR code); no Android SDK needed. An APK can be built later in the cloud with `eas build -p android --profile preview`.
- Native Kotlin + Compose was rejected: needs the Android SDK/Android Studio installed, and more boilerplate for a one-screen app.
- A PWA was rejected: simplest to build, but the user asked for an Android app, and screen wake-lock and audio autoplay are less reliable in a browser.
- Create the project with `npx create-expo-app@latest . --template blank-typescript` and use whatever SDK version that installs.

### State: one reducer with three states
`idle` (holds the typed `entry` string of up to 4 digits, read right-aligned as `MMSS`: `"123"` is 1 min 23 s), `armed` (holds `endsAt` timestamp in ms), `exploded`. Actions: `digit`, `delete`, `confirm`, `cancel`, `tick(now)`, `reset`. The reducer lives in `src/timer.ts` as pure functions with no React or audio imports, so it can be unit tested with Jest.

### Time is derived from `endsAt`, not counted
On arm, `endsAt = Date.now() + min(minutes * 60 + seconds, 99 * 60 + 59) * 1000`; seconds over 59 roll over naturally through this sum. A `setInterval` of 100 ms dispatches `tick(Date.now())`; remaining = `max(0, endsAt - now)`. This keeps the display right after the app was paused (spec: Returning to the app) and avoids drift. When remaining hits 0 the reducer moves to `exploded`.

### Beep scheduling
A pure function `beepGapMs(remainingMs)` returns 1000 when remaining > 10 s, otherwise interpolates linearly from 1000 ms at 10 s down to 150 ms at 1 s. A loop with `setTimeout` plays a beep, flashes the LED, then waits `beepGapMs(remaining)` before the next one; below 1 s the gap stays at 150 ms, so the fast beeps run right up to the explosion. The loop is stopped on cancel and on explosion. `beepGapMs` is unit tested.

### CC0 sounds from Freesound, played with `expo-audio`
- `assets/sounds/` holds three MP3s (Freesound high-quality previews): `beep.mp3`, `key.mp3`, `boom.mp3`. A last-second warning tone was tried and removed at the user's request: the fast beeps lead straight into the explosion. Sources, authors and ratings are in `assets/sounds/CREDITS.md`.
- Selection: Freesound search filtered to CC0 and sorted by highest rating; for each role, the highest-rated result with roughly 10+ ratings and a length that fits the role (short single beep, short key beep, an explosion of a few seconds). Uploads that look like ripped game audio were skipped even when labeled CC0. The explosion was later re-picked at the user's request for a sound closer to a game C4 blast: a bomb-like explosion at medium distance with a long reverb tail, tagged c4/detonation.
- Each license was confirmed on the sound's own page before download.
- First version synthesized the sounds with a Node script; it was replaced because the user wanted sounds closer to the game, and real recorded/designed effects get closer than simple synthesis.
- Each sound gets one player via `useAudioPlayer(require(...))`; to replay, call `seekTo(0)` then `play()`. At startup call `setAudioModeAsync({ playsInSilentMode: true })`.
- Alternative rejected: the game's own sound files, which are copyrighted.

### Look drawn with plain React Native views
Dark olive casing, a green-on-black LCD-style display using a monospace font, a 3×4 grid of rubber-style keys (`1–9`, `⌫`, `0`, `✓`), a small red LED dot above the display that lights for ~80 ms on each beep, and a red/orange full-screen flash for the exploded state. No images. Generic look only, nothing traced from the game.

### Other platform bits
- `expo-keep-awake`: `useKeepAwake()` is mounted only while armed.
- Vibration on explosion: React Native's built-in `Vibration.vibrate(800)`, no extra package.
- Cancel: the delete key uses `onLongPress` with `delayLongPress={2000}` while armed.
- Portrait orientation locked in `app.json`.

## Risks / Trade-offs

- [JS timers pause when the app is in the background, so no beeps then] → Accepted and stated as a non-goal; the countdown still shows the right time on return, and if zero passed while away the app explodes as soon as it is opened.
- [Replaying the same player quickly may clip the beep at gaps of ~150 ms] → The beep is about 0.14 s, and two beep players alternate.
- [A Freesound sound could later turn out to be mislabeled] → Only CC0 sounds whose page confirms the license were used, and `CREDITS.md` records each source so a sound can be swapped quickly.
- [Expo Go only runs projects on its supported SDK version] → Use the SDK installed by `create-expo-app@latest`, which matches the current Expo Go.
- [Building an APK needs a free Expo account for EAS Build] → Not needed to try the app; documented as an optional last step.
