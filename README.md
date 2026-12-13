# C4 Timer

A very simple Android bomb-prop timer. Type a time on the keypad as `MM:SS` (digits fill in from the right: `1 2 3` is `01:23`, up to `99:59`), press ✓, and it counts down with beeps that speed up in the last 10 seconds and explodes at 00:00.

- **⌫** deletes a digit. While armed, **hold ⌫ for 2 seconds** to disarm.
- After the explosion, press any key to reset.
- The screen stays on while the timer is armed. Beeps only play while the app is open, but the time stays correct if you leave and come back.

All visuals are drawn in code. The sounds are free CC0 (public domain) sound effects from Freesound; see `assets/sounds/CREDITS.md`. To change a sound, replace the MP3 with another of the same name.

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
npm test          # unit tests for the timer logic (src/timer.test.ts)
npm run typecheck # TypeScript check
```

## Build an installable APK (optional)

Needs a free Expo account. Add an `eas.json` with a `preview` profile that builds an APK (`"android": { "buildType": "apk" }`), then:

```bash
npx eas-cli@latest build -p android --profile preview
```

The build runs in the cloud and gives you a download link for the APK.
