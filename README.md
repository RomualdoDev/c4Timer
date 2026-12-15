# C4 Timer

A very simple Android bomb-prop timer. Type a time on the keypad as `MM:SS` (digits fill in from the right: `1 2 3` is `01:23`, up to `99:59`), press ✓, and it counts down with beeps that speed up in the last 10 seconds and explodes at 00:00.

- **⌫** deletes a digit. While armed, **hold ⌫ for 2 seconds** to disarm.
- After the explosion, press any key to reset.
- The screen stays on while the timer is armed. Beeps only play while the app is open, but the time stays correct if you leave and come back.

## Alarm mode (Android)

Switch the toggle at the top to **ALARM** to use the bomb as an alarm clock. Type a time of day as `HH:MM` (24-hour, digits fill in from the right: `7 3 0` is `07:30`, `0` alone is midnight) and press ✓. The alarm goes off at the next time the clock shows that time: today, or tomorrow if it has passed.

- It works with the app closed and the phone asleep: about 10 seconds before the set time a notification appears and its sound plays the speeding-up beeps, and the explosion lands on the set time.
- Tap the notification to open the exploded bomb; press any key to reset.
- One alarm at a time, and it goes off once. While it is set, **hold ⌫ for 2 seconds** in alarm mode to defuse (cancel) it.
- The app asks for permission to show notifications the first time; without it the alarm can't be set. It may also open the system setting to allow exact alarms, so the alarm isn't delayed.
- Limits: the sound plays once (it does not loop until you stop it), Do Not Disturb can silence it, and it shows as a notification rather than a full-screen alarm.
- The timer and the alarm are independent: you can run a countdown while an alarm is set.
- **Needs the installed APK** (see below). In Expo Go the alarm notification may use the default sound and arrive late.

All visuals are drawn in code. The sounds are free CC0 (public domain) sound effects from Freesound; see `assets/sounds/CREDITS.md`. To change a sound, replace the MP3 with another of the same name. The alarm sound `alarm.wav` is mixed from `beep.mp3` and `boom.mp3`: rebuild it with `node scripts/make-alarm-sound.mjs`.

## Run it on your phone (no Android SDK needed)

1. Install **Node.js 22 LTS or newer** on the PC.
2. Install **Expo Go** from the Play Store on the phone.
3. In this folder:
   ```bash
   npm install
   npx expo start
   ```
4. Scan the QR code shown in the terminal with Expo Go. The phone and PC must be on the same Wi-Fi network (if they can't connect, try `npx expo start --tunnel`).

## Development

```bash
npm test          # unit tests for the timer and alarm logic (src/*.test.ts)
npm run typecheck # TypeScript check
```

## Build an installable APK

Needed for alarm mode; the timer alone runs fine in Expo Go. Needs a free Expo account (`npx eas-cli@latest login`). The `preview` profile in `eas.json` builds an APK:

```bash
npx eas-cli@latest build -p android --profile preview
```

The build runs in the cloud and gives you a download link for the APK.
