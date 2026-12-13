# bomb-timer Specification

## Purpose

Lets a user set a countdown in minutes and seconds on a bomb-style keypad and hear it beep faster and faster until it reaches zero and plays an explosion.

## Requirements

### Requirement: Time entry on the keypad
The app SHALL show a keypad with the digits 0–9, a delete key and a confirm key. Digits typed while the timer is not armed SHALL fill an `MM:SS` display from the right, up to 4 digits: the last two typed digits are the seconds and the ones before are the minutes.

#### Scenario: Typing minutes and seconds
- **WHEN** the timer is idle and the user presses 1, 2, then 3
- **THEN** the display shows `01:23`

#### Scenario: Typing only seconds
- **WHEN** the timer is idle and the user presses 5
- **THEN** the display shows `00:05`

#### Scenario: Typing whole minutes
- **WHEN** the timer is idle and the user presses 1, 5, 0, then 0
- **THEN** the display shows `15:00`

#### Scenario: Deleting a digit
- **WHEN** the entry is 1, 2, 3 and the user presses delete
- **THEN** the entry becomes 1, 2 and the display shows `00:12`

#### Scenario: Four-digit limit
- **WHEN** the entry already has four digits and the user presses another digit
- **THEN** the entry does not change

#### Scenario: Leading zero ignored
- **WHEN** the entry is empty and the user presses 0
- **THEN** the entry stays empty and the display shows `00:00`

#### Scenario: Each key press beeps
- **WHEN** the user presses any keypad key
- **THEN** the app plays a short keypad beep

### Requirement: Arming the timer
Pressing confirm SHALL arm the timer for the entered minutes × 60 + seconds, capped at 99:59. Seconds of 60 or more SHALL roll over into minutes. Confirm with an empty entry SHALL do nothing.

#### Scenario: Arm with a valid time
- **WHEN** the display shows `01:23` and the user presses confirm
- **THEN** the timer is armed and the display starts counting down from `01:23`

#### Scenario: Seconds roll over
- **WHEN** the display shows `01:75` and the user presses confirm
- **THEN** the timer is armed from `02:15`

#### Scenario: Maximum time
- **WHEN** the display shows `99:99` and the user presses confirm
- **THEN** the timer is armed from `99:59`

#### Scenario: Confirm with no time
- **WHEN** the entry is empty and the user presses confirm
- **THEN** the timer stays idle

### Requirement: Countdown display
While armed, the display SHALL show the remaining time as `MM:SS`, updated at least once per second, and digit keys SHALL be ignored. The remaining time SHALL be computed from the arming moment, so it stays correct after the app was paused or in the background.

#### Scenario: Time decreases
- **WHEN** the timer was armed at `01:00` and 10 seconds have passed
- **THEN** the display shows `00:50`

#### Scenario: Returning to the app
- **WHEN** the timer is armed at `05:00`, the user leaves the app for 2 minutes and comes back
- **THEN** the display shows about `03:00`, not `05:00`

#### Scenario: Digits ignored while armed
- **WHEN** the timer is armed and the user presses a digit
- **THEN** the countdown is unchanged

### Requirement: Beeping that speeds up
While armed and the app is in the foreground, the app SHALL play a short, sharp beep and flash a red light once per second. In the last 10 seconds the gap between beeps SHALL shrink steadily, reaching 0.2 seconds or less when 1 second is left, and the beeps SHALL continue at that speed until zero. No other sound plays between the beeps and the explosion.

#### Scenario: Normal beeping
- **WHEN** the timer is armed with more than 10 seconds left
- **THEN** a beep plays about once per second, each with a light flash

#### Scenario: Final seconds
- **WHEN** between 10 and 1 seconds are left
- **THEN** beeps come faster as zero approaches, reaching 0.2 seconds apart or less at 1 second left

#### Scenario: Last second
- **WHEN** less than 1 second is left
- **THEN** the fast beeps continue, each with a light flash, and the explosion sound follows directly at zero

### Requirement: Explosion at zero
When the remaining time reaches zero, the app SHALL stop beeping, play an explosion sound, vibrate the phone, and show an exploded state. Any key SHALL then return the app to idle with an empty entry.

#### Scenario: Countdown ends
- **WHEN** an armed timer reaches `00:00`
- **THEN** the explosion sound plays, the phone vibrates and the screen shows the exploded state

#### Scenario: Reset after explosion
- **WHEN** the app is in the exploded state and the user presses any key
- **THEN** the app is idle with an empty entry showing `00:00`

### Requirement: Cancelling an armed timer
While armed, holding the delete key for 2 seconds SHALL cancel the timer, stop beeping and return to idle with an empty entry. A short press of delete while armed SHALL do nothing.

#### Scenario: Hold to cancel
- **WHEN** the timer is armed and the user holds delete for 2 seconds
- **THEN** beeping stops and the app is idle showing `00:00`

#### Scenario: Short press does not cancel
- **WHEN** the timer is armed and the user taps delete
- **THEN** the countdown continues

### Requirement: Screen stays on while armed
The app SHALL keep the phone screen on while the timer is armed and SHALL let the screen sleep normally otherwise.

#### Scenario: Armed timer keeps screen on
- **WHEN** the timer is armed and the phone's screen timeout passes
- **THEN** the screen stays on

### Requirement: Freely licensed look and sounds
The app's visuals SHALL be drawn in code. Every bundled sound SHALL be public domain (CC0) with its source credited in the project. No images, sound files, logos or names SHALL be taken from Counter-Strike 2 or any other game.

#### Scenario: Asset check
- **WHEN** the app's bundled assets are reviewed
- **THEN** there are no image assets for the bomb, and every sound file is listed in the sound credits with a CC0 source

#### Scenario: Sound credits
- **WHEN** someone wants to know where a sound came from
- **THEN** the credits file names the source page, author and license of each sound
