# Design

## Context

The app is one screen (`App.tsx`) driven by a pure reducer in `src/timer.ts` with `idle -> armed -> exploded` states. All sound comes from `expo-audio` players and JS timers, so nothing runs once the app is closed. It runs in Expo Go today (Expo SDK 58), with no `eas.json` yet. See proposal.md for why the alarm is wanted and specs/bomb-alarm/spec.md for the behavior.

During exploration the user chose the simplest route on purpose: Android only, using a scheduled system notification (option A), accepting that the sound plays once, doesn't ring in silent or Do Not Disturb mode, and appears as a notification rather than a full-screen alarm.

## Goals / Non-Goals

**Goals:**
- The alarm fires on time with the app closed and the phone in Doze, with no native code of our own.
- The bomb feel survives with the app closed: the notification sound itself carries the accelerating beeps and the explosion.
- The phone's scheduled notifications are the only record of the alarm, so the app never shows a stale alarm.
- Alarm logic stays pure and unit tested, like the timer.

**Non-Goals:**
- Looping sound, full-screen intent, foreground service, alarm audio stream (would need a native module).
- Surviving every OEM battery killer: we rely on what Android's `setAlarmClock` guarantees.
- Keeping the beeping in sync on screen while the app is open before the alarm (the app only switches to exploded at the set time).

## Decisions

### `expo-notifications` with a DATE trigger and `delivery: 'alarmClock'`
Install with `npx expo install expo-notifications`. Schedule with `scheduleNotificationAsync` using a `date` trigger at `alarmAt - 10 s` and `delivery: 'alarmClock'`, which makes Android use `AlarmManager.setAlarmClock`: exact, allowed in Doze, and shown as the phone's next alarm. The default `bestEffort` delivery can be delayed in Doze, so it is not used.
- Permission: add `android.permission.USE_EXACT_ALARM` in `app.json` (`android.permissions`). It is granted at install on Android 13+ and fits an alarm clock app. Also add `SCHEDULE_EXACT_ALARM` for Android 12, and check `getExactAlarmPermissionsAsync` before scheduling; if it is not granted, call `requestExactAlarmPermissionsAsync` (opens the system setting).
- Notification permission: `requestPermissionsAsync` the first time an alarm is set (Android 13+ prompt).
- Alternative rejected: a DAILY trigger. The alarm fires once (spec), and a DATE trigger needs no cancel-after-fire step.
- Alternative rejected: a native AlarmManager module (option B), out of scope for this change.

### The alarm sound is one pre-mixed file
`assets/sounds/alarm.wav`: about 10 s of `beep.mp3` repeated with gaps that follow the same curve as `beepGapMs` (1 s, shrinking to 150 ms), then `boom.mp3`. Android plays a notification sound once and in full, so this one file plays the whole countdown and explosion with the app closed.
- Built once by a small Node script `scripts/make-alarm-sound.mjs` that calls ffmpeg from the dev-only `ffmpeg-static` package (ffmpeg is not installed on this machine). The output WAV is committed; the script is kept so the sound can be rebuilt. WAV is used because the Expo docs recommend it for notification sounds.
- Credited in `assets/sounds/CREDITS.md` as a mix of the two CC0 sounds (spec: Mixed alarm sound credited).
- Alternative rejected: setting the notification to just `boom.mp3`, which loses the countdown (user chose the beeps-then-boom option).

### A dedicated notification channel
Android 8+ takes the sound from the notification channel, and a channel's sound cannot change after it is created. Create channel `bomb-alarm-v1` at startup with `setNotificationChannelAsync`: sound `alarm.wav`, importance MAX, vibration on, lockscreen visibility public. The sound file is registered through the `expo-notifications` config plugin `sounds` option in `app.json`. If the sound is ever changed, bump the channel id to `-v2`.

### The 10-second lead
The trigger is `alarmAt - 10_000 ms` so the explosion lands on the set minute. If that moment is already past when confirming (alarm less than 10 s away), the alarm moves to tomorrow by the same next-occurrence rule, as the set time has effectively passed.

### Pure alarm logic in `src/alarm.ts`
Separate from the timer reducer so the timer stays unchanged (spec: independent):
- `alarmEntryParts(entry)` -> `{ hours, minutes }` read right-aligned like the timer.
- `isValidAlarmEntry(entry)`: non-empty, hours <= 23, minutes <= 59.
- `nextAlarmAt(entry, now: Date)`: next local `Date` at that `HH:MM` whose fire moment (`- 10 s`) is still in the future.
- `fireAt(alarmAt)`: `alarmAt - 10_000`.
- An `alarmReducer` with states `{ kind: 'idle', entry }`, `{ kind: 'set', alarmAt, id }`, `{ kind: 'exploded' }`. Side effects (scheduling, cancelling) happen in `App.tsx` and dispatch the result, so the reducer stays pure.
- All of these get Jest tests, including the today/tomorrow edge and the 10 s lead edge.

### The system is the source of truth
On launch and whenever `AppState` becomes `active`, call `getAllScheduledNotificationsAsync`, find ours by `content.data.kind === 'bomb-alarm'`, and dispatch `set` (with `alarmAt` stored in `content.data`) or reset to idle. Setting a new alarm first cancels any existing one (`cancelAllScheduledNotificationsAsync` is fine: the app schedules nothing else). Cancel uses `cancelScheduledNotificationAsync(id)`.

### Firing with the app open, and tapping the notification
- `setNotificationHandler` returns `shouldPlaySound: true`, `shouldShowBanner: true` so the system plays the alarm sound when the app is in the foreground too.
- While an alarm is set and the app is open, a timeout to `alarmAt` dispatches `exploded` for alarm mode and switches the toggle to `ALARM`. The in-app explosion effect (flash, vibration) runs; the boom is not played by `expo-audio` again, since the notification sound already contains it.
- `useLastNotificationResponse` (or `getLastNotificationResponseAsync` on launch) with `data.kind === 'bomb-alarm'` opens the app in alarm mode, exploded. Each response is handled once (track its identifier).

### UI
A segmented toggle above the LED row, drawn with `View`/`Pressable` in the casing's colors, disabled (dimmed) while the timer is armed or exploded. Alarm mode reuses the LCD and keypad; status text is `SET ALARM` / `ALARM SET` / `DETONATED`; the hint explains `HH:MM` entry and hold-delete to cancel. The delete long-press cancels the alarm when in alarm mode with an alarm set.

## Risks / Trade-offs

- [Expo Go may ignore the custom channel sound and exact-alarm permission] -> Develop UI in Expo Go; test the alarm itself on an EAS `preview` APK (add `eas.json` with a `preview` APK profile).
- [Reboot clears AlarmManager alarms; not confirmed whether `expo-notifications` reschedules after boot] -> Test on device: set an alarm, reboot, wait. If it is lost, document it as a known limitation for now (fixing it needs a boot receiver, i.e. option B), and the app will show no alarm set after reboot since it reads the system state.
- [Notification sound does not play in silent or DND mode, and plays only once] -> Accepted by the user in exploration; listed as out of scope.
- [Some OEMs (aggressive battery savers) delay or block alarms] -> `setAlarmClock` is the most protected mechanism available without native code; no further mitigation.
- [User changes the phone's time zone after setting] -> The DATE trigger is an absolute moment; the alarm fires at the original instant. Accepted for a one-shot alarm.
- [Channel sound frozen at creation] -> Versioned channel id.

## Migration Plan

No data to migrate. Users of the Expo Go build keep the timer as before; the alarm needs the new APK. Rollback: remove the toggle and `expo-notifications`. An alarm already scheduled on a phone cannot be cancelled by the old version, so it would still fire once (harmless).

## Open Questions

- Whether `expo-notifications` restores DATE-trigger alarms after a reboot (answered by the device test above; either result fits this design).
