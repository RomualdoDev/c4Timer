# Proposal

## Why

We want a fun, very simple Android app that works like a C4-style bomb prop timer, inspired by the one in Counter-Strike 2: type a time on a keypad, arm it, hear it beep faster and faster, and hear an explosion when it reaches zero. Nothing exists yet; this is the first version of the app.

## What Changes

- New Android app built with Expo (React Native), a single screen, no navigation, no settings, no accounts, no network.
- A bomb-style keypad (digits 0–9, delete, confirm) to enter a time in minutes and seconds (`MM:SS`, digits fill in from the right like a microwave).
- An armed countdown shown as `MM:SS` that beeps while it counts down, with beeps getting faster near the end.
- An explosion sound and an "exploded" screen when the countdown reaches 0, with a way to reset and start again.
- A way to cancel an armed timer.
- Free-licensed visuals and sounds: the look is a generic bomb prop (dark casing, LCD-style display, rubber keypad) drawn in code, and the sounds (armed beep, keypad beep, a big explosion) are top-rated CC0 sound effects from Freesound, credited in the project. No art, sound files, logos or names are taken from Counter-Strike 2.

Out of scope: running the countdown with the app in the background, notifications, a defuse mini-game, settings, multiple languages, iOS polish, Play Store publishing.

## Capabilities

### New Capabilities
- `bomb-timer`: entering a time on the keypad, arming, the countdown with its beeping, cancelling, and the explosion at zero.

### Modified Capabilities
- None.

## Impact

- New Expo project at the repository root (`package.json`, `app.json`, `App.tsx`, `src/`, `assets/sounds/`).
- New dependencies: `expo`, `react-native`, `expo-audio` (sound playback), `expo-keep-awake` (screen stays on while armed).
- Three CC0 MP3 sound files in `assets/sounds/` with a `CREDITS.md`.
- No Android SDK is needed to try it: it runs in the Expo Go app on the phone. An installable APK can be built later with EAS Build.
