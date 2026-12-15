# Proposal

## Why

The bomb timer only counts down while the app is open. The user wants to also use it as an alarm clock: set a time of day on the bomb keypad and have the bomb go off at that time, even when the app is closed, like the phone's own alarm app.

## What Changes

- A `TIMER` / `ALARM` toggle above the display switches what the keypad sets. Timer mode works exactly as today.
- In alarm mode the keypad fills an `HH:MM` display (24-hour) from the right, the same way the timer fills `MM:SS`. Confirm sets the alarm for the next time that clock time comes around (today, or tomorrow if it has already passed). Invalid times are refused.
- The alarm is handed to Android as a scheduled notification, so it fires with the app closed or the phone asleep. Its sound is a single clip made from the existing CC0 sounds: about 10 seconds of beeps that speed up, then the explosion. The notification fires 10 seconds early so the explosion lands on the set time.
- Tapping the alarm notification opens the app in the exploded state; any key then resets it, as today.
- One alarm at a time, fires once. While an alarm is set, the screen shows it, and holding delete for 2 seconds in alarm mode cancels it. The app reads the scheduled alarm from the system when it opens, so it always shows the true state.
- The timer and the alarm are independent: a countdown can run while an alarm is set.

Out of scope: a looping alarm sound, ringing in silent or Do Not Disturb mode, a full-screen alarm over the lock screen, iOS, more than one alarm, repeating alarms, snooze. These need native Android code (or iOS AlarmKit) and are left for later.

## Capabilities

### New Capabilities
- `bomb-alarm`: setting an alarm time of day on the keypad, scheduling it with the system so it fires with the app closed, the alarm sound and notification, showing and cancelling the set alarm, and what happens when the notification is opened.

### Modified Capabilities
- `bomb-timer`: the keypad time entry now applies in timer mode only, selected by the new mode toggle; the licensing requirement also covers sound files mixed from the credited CC0 sounds.

## Impact

- `App.tsx`: mode toggle, alarm display and status, notification handling on launch and on tap.
- `src/`: new pure alarm logic (entry parsing, validation, next-occurrence calculation, fire time) with unit tests; the timer reducer is unchanged.
- New dependency: `expo-notifications` (installed with `npx expo install`), with its config plugin in `app.json` for the alarm sound, plus the Android exact-alarm permission.
- New sound file `assets/sounds/alarm.wav` built from `beep.mp3` and `boom.mp3`, credited in `assets/sounds/CREDITS.md`.
- The alarm can only be fully tested on an installed build (EAS `preview` APK): Expo Go may not use the custom notification sound or the exact-alarm permission.
