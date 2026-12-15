# Tasks

## 1. Setup

- [x] 1.1 Install `expo-notifications` with `npx expo install expo-notifications` and verify it appears in `package.json` with an SDK 58 version and `npx expo-doctor` reports no version mismatch
- [x] 1.2 Add `eas.json` with a `preview` profile that builds an Android APK, and verify `npx eas-cli@latest build:inspect -p android --profile preview --stage pre-build` (or `eas config`) reads it without errors

## 2. Alarm sound

- [x] 2.1 Write `scripts/make-alarm-sound.mjs` that uses the dev-only `ffmpeg-static` package to mix `beep.mp3` at the `beepGapMs` gaps for about 10 s followed by `boom.mp3` into `assets/sounds/alarm.wav`; verify by running it and listening to the WAV (beeps speed up, boom starts at about 10 s)
- [x] 2.2 Add the alarm sound to `assets/sounds/CREDITS.md` as a mix of the credited `beep.mp3` and `boom.mp3`, and verify every file in `assets/sounds/` is listed

## 3. Alarm logic

- [x] 3.1 Create `src/alarm.ts` with `alarmEntryParts`, `isValidAlarmEntry`, `nextAlarmAt` and `fireAt` (10 s lead), and verify with Jest tests in `src/alarm.test.ts` covering `07:30` parsing, `00:00` midnight, `25:00` / `07:75` refusal, today vs tomorrow, and an alarm less than 10 s away moving to tomorrow
- [x] 3.2 Add the pure `alarmReducer` (`idle` entry with leading zeros allowed and 4-digit limit, `set`, `exploded`, digits and confirm ignored while set, any key resets after exploded) and verify with Jest tests for each scenario in `specs/bomb-alarm/spec.md` that the reducer owns
- [x] 3.3 Run `npm test` and `npx tsc --noEmit` and verify both pass, including the unchanged timer tests

## 4. Notification scheduling

- [x] 4.1 Configure `app.json`: `expo-notifications` plugin with `sounds: ["./assets/sounds/alarm.wav"]`, and Android permissions `USE_EXACT_ALARM` and `SCHEDULE_EXACT_ALARM`; verify with `npx expo config --type introspect` that the manifest lists both permissions
- [x] 4.2 Create `src/alarmNotifications.ts`: create the `bomb-alarm-v1` channel (sound `alarm.wav`, max importance, vibration), request notification and exact-alarm permissions, schedule a DATE trigger at `fireAt(alarmAt)` with `delivery: 'alarmClock'` and `data: { kind: 'bomb-alarm', alarmAt }`, cancel, and read the scheduled alarm back; verify `npx tsc --noEmit` passes and the functions match the design
- [ ] 4.3 Set the notification handler so the sound plays and the banner shows with the app in the foreground; verify in a dev or preview build that an alarm a minute ahead plays the sound with the app open

## 5. Screen

- [ ] 5.1 Add the `TIMER` / `ALARM` toggle above the LED row in `App.tsx`, disabled while the timer is armed or exploded, keeping each mode's state; verify on the phone that switching keeps the timer entry and that the toggle does nothing while armed
- [ ] 5.2 Wire alarm mode to the keypad and display: `HH:MM` entry, confirm validates and schedules (showing a hint if permission is denied), `ALARM SET` status, hold delete 2 s to cancel; verify on the phone each scenario under Alarm time entry, Setting the alarm, Notification permission and Cancelling the alarm
- [ ] 5.3 Read the scheduled alarm on launch and on return to the foreground, and switch alarm mode to exploded on reaching `alarmAt` while open and when opened from the notification (each response handled once); verify on the phone that reopening shows the set alarm and that tapping a fired notification opens the exploded alarm screen
- [x] 5.4 Update the hint texts and `README.md` (alarm mode, Android only, needs the APK, works with the app closed but not in silent/DND, plays once); verify the README describes how to build the preview APK
- [x] 5.5 Run `npx expo lint` and `npx tsc --noEmit` and verify both pass

## 6. Device check on the preview APK

- [ ] 6.1 Build with `npx eas-cli@latest build -p android --profile preview`, install, set an alarm 2 minutes ahead, close the app and turn the screen off; verify the notification and beeps start about 10 s early and the explosion lands on the set minute
- [ ] 6.2 Verify independence on the device: with an alarm set, arm and cancel a timer, and confirm the alarm still fires
- [ ] 6.3 Set an alarm, reboot the phone and wait for it; record in `design.md` Open Questions and in `README.md` whether it survived the reboot

## Workflow follow-up

- Archive the change after implementation and the device check are done.
