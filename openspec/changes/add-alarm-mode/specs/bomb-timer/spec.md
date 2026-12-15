# Spec Delta

## MODIFIED Requirements

### Requirement: Time entry on the keypad
The app SHALL show a keypad with the digits 0–9, a delete key and a confirm key. In timer mode, digits typed while the timer is not armed SHALL fill an `MM:SS` display from the right, up to 4 digits: the last two typed digits are the seconds and the ones before are the minutes.

#### Scenario: Typing minutes and seconds
- **WHEN** the timer is idle in timer mode and the user presses 1, 2, then 3
- **THEN** the display shows `01:23`

#### Scenario: Typing only seconds
- **WHEN** the timer is idle in timer mode and the user presses 5
- **THEN** the display shows `00:05`

#### Scenario: Typing whole minutes
- **WHEN** the timer is idle in timer mode and the user presses 1, 5, 0, then 0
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

### Requirement: Freely licensed look and sounds
The app's visuals SHALL be drawn in code. Every bundled sound SHALL be public domain (CC0) with its source credited in the project; a sound mixed only from credited CC0 sounds SHALL be credited with the sounds it was made from. No images, sound files, logos or names SHALL be taken from Counter-Strike 2 or any other game.

#### Scenario: Asset check
- **WHEN** the app's bundled assets are reviewed
- **THEN** there are no image assets for the bomb, and every sound file is listed in the sound credits with a CC0 source

#### Scenario: Sound credits
- **WHEN** someone wants to know where a sound came from
- **THEN** the credits file names the source page, author and license of each sound

#### Scenario: Mixed alarm sound credited
- **WHEN** someone looks up the alarm sound in the credits
- **THEN** the credits say which CC0 sounds it was mixed from
