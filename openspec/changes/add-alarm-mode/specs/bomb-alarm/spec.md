# Spec Delta

## Purpose

Lets a user set a time of day on the bomb keypad and have the bomb count down and explode at that time on an Android phone, even when the app is closed.

## ADDED Requirements

### Requirement: Timer and alarm mode toggle
The app SHALL show a two-position `TIMER` / `ALARM` toggle above the display. The selected mode decides what the display and keypad show and set. The app SHALL start in timer mode. The toggle SHALL be disabled while the timer is armed or the screen shows the exploded state.

#### Scenario: Switching to alarm mode
- **WHEN** the timer is idle and the user taps `ALARM`
- **THEN** the toggle shows `ALARM` selected and the display shows the alarm entry or the set alarm

#### Scenario: Switching back keeps the timer entry
- **WHEN** the user typed 1, 2, 3 in timer mode, switches to alarm mode, then back to timer mode
- **THEN** the display shows `01:23`

#### Scenario: Toggle locked while armed
- **WHEN** the timer is armed and the user taps `ALARM`
- **THEN** the mode stays `TIMER` and the countdown continues

### Requirement: Alarm time entry
In alarm mode, while no alarm is set, digits SHALL fill an `HH:MM` display from the right, up to 4 digits: the last two typed digits are the minutes and the ones before are the hours. Leading zeros SHALL be accepted. Delete SHALL remove the last digit. Each key press SHALL play the keypad beep.

#### Scenario: Typing an alarm time
- **WHEN** alarm mode is idle and the user presses 7, 3, then 0
- **THEN** the display shows `07:30`

#### Scenario: Typing midnight
- **WHEN** alarm mode is idle and the user presses 0
- **THEN** the display shows `00:00` and the entry holds one digit

#### Scenario: Four-digit limit
- **WHEN** the alarm entry already has four digits and the user presses another digit
- **THEN** the entry does not change

#### Scenario: Deleting a digit
- **WHEN** the alarm entry is 7, 3, 0 and the user presses delete
- **THEN** the display shows `00:73`

### Requirement: Setting the alarm
Pressing confirm in alarm mode with a valid entry SHALL set one alarm for the next time the clock shows that `HH:MM` (24-hour): today if that time is still ahead, otherwise tomorrow. An entry with hours over 23 or minutes over 59 SHALL be refused, leaving the entry unchanged and no alarm set. Confirm with an empty entry SHALL do nothing.

#### Scenario: Alarm later today
- **WHEN** it is 06:00 and the user enters `07:30` and presses confirm
- **THEN** an alarm is set for 07:30 today

#### Scenario: Alarm tomorrow
- **WHEN** it is 08:00 and the user enters `07:30` and presses confirm
- **THEN** an alarm is set for 07:30 tomorrow

#### Scenario: Invalid time refused
- **WHEN** the user enters `25:00` or `07:75` and presses confirm
- **THEN** no alarm is set and the display still shows the entry

#### Scenario: Confirm with no time
- **WHEN** the alarm entry is empty and the user presses confirm
- **THEN** no alarm is set

### Requirement: Notification permission
Setting an alarm SHALL ask for permission to show notifications when it has not been granted yet. If the user denies it, the alarm SHALL NOT be set and the screen SHALL say that notifications are needed for the alarm.

#### Scenario: Permission denied
- **WHEN** the user presses confirm on a valid alarm time and denies the notification permission
- **THEN** no alarm is set and the hint says notifications must be allowed

### Requirement: Showing the set alarm
While an alarm is set, alarm mode SHALL show its time on the display and an `ALARM SET` status, and digits and confirm SHALL be ignored. The app SHALL take the set alarm from the phone's scheduled notifications each time it opens or returns to the foreground, so the shown state matches what will actually fire.

#### Scenario: Alarm shown after reopening
- **WHEN** an alarm is set for 07:30, the app is closed, and the user opens it again
- **THEN** alarm mode shows `07:30` with the `ALARM SET` status

#### Scenario: Alarm gone after it fired
- **WHEN** a set alarm has already fired and the user opens the app normally
- **THEN** alarm mode shows no set alarm and an empty entry

#### Scenario: Digits ignored while set
- **WHEN** an alarm is set and the user presses a digit in alarm mode
- **THEN** the set alarm and the display are unchanged

### Requirement: Cancelling the alarm
In alarm mode, holding delete for 2 seconds while an alarm is set SHALL cancel it so it no longer fires, and return alarm mode to an empty entry. A short press of delete SHALL do nothing.

#### Scenario: Hold to cancel
- **WHEN** an alarm is set and the user holds delete for 2 seconds in alarm mode
- **THEN** the alarm will not fire and the display shows `00:00` with no alarm set

#### Scenario: Short press does not cancel
- **WHEN** an alarm is set and the user taps delete
- **THEN** the alarm stays set

### Requirement: Alarm fires with the app closed
The alarm SHALL fire on Android at the set time whether the app is open, in the background or closed, and while the phone is asleep. It SHALL show a notification and play an alarm sound of about 10 seconds of beeps that come faster and faster, followed by the explosion, timed so the explosion starts at the set time. The alarm SHALL fire once.

#### Scenario: App closed
- **WHEN** an alarm is set for 07:30 and the app is closed with the screen off
- **THEN** at about 07:29:50 a notification appears and the accelerating beeps play, and the explosion starts at about 07:30:00

#### Scenario: App in the foreground
- **WHEN** an alarm is set for 07:30 and the app is open at that time
- **THEN** the alarm sound still plays and the app shows the exploded state at 07:30

#### Scenario: Fires only once
- **WHEN** a set alarm has fired
- **THEN** it does not fire again the next day

### Requirement: Opening the app from the alarm
Tapping the alarm notification SHALL open the app in alarm mode in the exploded state. Any key SHALL then return alarm mode to an empty entry.

#### Scenario: Tap the notification
- **WHEN** the alarm has fired and the user taps its notification
- **THEN** the app opens in alarm mode showing the exploded state

#### Scenario: Reset after the alarm
- **WHEN** the app shows the exploded state after the alarm and the user presses any key
- **THEN** alarm mode is idle with an empty entry showing `00:00`

### Requirement: Timer and alarm are independent
Setting, firing or cancelling the alarm SHALL NOT change the timer, and arming, cancelling or exploding the timer SHALL NOT change the set alarm.

#### Scenario: Countdown while an alarm is set
- **WHEN** an alarm is set and the user switches to timer mode and arms a 1-minute countdown
- **THEN** the countdown runs normally and the alarm stays set
