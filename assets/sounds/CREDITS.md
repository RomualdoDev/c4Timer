# Sound credits

All sounds are from [Freesound](https://freesound.org) under **CC0 1.0** (public domain). Credit is not required but is given here. Files are Freesound's high-quality MP3 previews.

| File | Used for | Sound | Author | Rating when chosen |
|---|---|---|---|---|
| `beep.mp3` | Armed beep | [Simple beep sound](https://freesound.org/people/solernix/sounds/540902/) | solernix | 5.0 (14 ratings) |
| `key.mp3` | Keypad press | [Sci Fi button beep](https://freesound.org/people/peepholecircus/sounds/196979/) | peepholecircus | 4.8 (54 ratings) |
| `boom.mp3` | Explosion | [Explosion, Medium Blast](https://freesound.org/people/Kinoton/sounds/516914/) | Kinoton | 4.7 (35 ratings) |

`alarm.wav` (the alarm notification sound) is not a separate download: it is mixed from `beep.mp3` (solernix, CC0) and `boom.mp3` (Kinoton, CC0) above, as about 10 seconds of speeding-up beeps followed by the explosion. It is CC0 like its sources. Rebuild it with `node scripts/make-alarm-sound.mjs` after changing either file.

To use different sounds, replace a file with another MP3 of the same name.
