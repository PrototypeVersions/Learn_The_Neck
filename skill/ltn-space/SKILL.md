---
name: ltn-space
description: Writes Learn the Neck (LTN) space codes to paste into the Learn the Neck guitar app, for a named song or for a sound or style ("a dark blues sound", "something funky in E"). Use whenever someone asks for an LTN space, a space code, or a Learn the Neck space.
---

# Learn the Neck space codes

The user practises guitar with Learn the Neck (LTN), a free web app at https://prototypeversions.github.io/Learn_The_Neck/. A space code is a short block of text that the app turns into a play-along space: a backing band, the chord shapes, a scale to solo with, and the song's sections as Nashville numbers. The user pastes it into the app under Spaces → Paste a space.

There are two kinds of request:

- **A song:** "make me an LTN space for Southside of Heaven". Write the song's real chords, key and tempo.
- **A sound:** "an LTN space for a dark blues sound", "something like 70s soul", "a slow sad one in E minor", "a funky jam I can practise triads over". Write an original progression that makes that sound (see "Spaces for a sound").

If it isn't clear which one they mean (a word that is both a song title and a style), take the likelier reading and say in your closing line which you took.

## Reply

- One fenced code block holding only the code, starting with `LTN space v1`.
- Then one short line: anything you're unsure of (a section, the tempo), and "Paste it into Learn the Neck: Spaces → Paste a space."
- If they ask for several spaces, give each its own code block with a different Title, then the one line.
- No lyrics anywhere, in the code or the reply.

## Format

```
LTN space v1
Title: <song title, or a short name for the sound>
Artist: <artist, or Original for a sound>
Key: <like G, B♭ or F♯ minor>
Tempo: <beats per minute>
Time: 3/4
Feel: <rock, shuffle, slow, swing, funk, two, ballad, waltz, latin or bossa>
Shapes: <open, barre, power, triadTop, triadMid, shell, compact, drop2 or boogie>
Scale: <majpent, minpent, blues, major, minor, dorian, mixolydian or harmminor>
Note: <one line of playing tips: strum, riff, bass walk, capo, what to try. No lyrics.>
Intro: <chords>
Verse: <chords>
Chorus: <chords>
```

- Leave out the `Time` line for 4/4. Use `Time: 3/4` with `Feel: waltz` for waltzes and 6/8.
- Section lines can have any name (Intro, Verse, Pre-chorus, Chorus, Bridge, Solo, Outro, A, B, Loop, 12-bar). Write each section once, in the order it's first played.
- Always give Title, Artist, Key, Tempo, Feel, Shapes and Scale. The app treats a code with the same Title and Artist as an update of the earlier one, so give every new space its own Title.

## Chords

- Nashville numbers counted from the key's 1, one number per bar. Repeat a number for each bar it lasts (`1 1 4 4`).
- Major keys: `1 2m 3m 4 5 6m`. 2, 3 and 6 are minor by default; write `M` for major chords on them (`2M`, `3M`).
- Minor keys: count from the minor root: `1m ♭3 4m 5m ♭6 ♭7`, and `5` or `5⁷` for a major 5.
- Other minor chords get `m` (`1m`, `4m`). Add `7`, `m7`, `maj7`, `9`, `m9`, `13`, `sus4`, `dim` or `m7b5` where the music has them (`5⁷` or `57` both mean a dominant 7 on 5). Borrowed chords take ♭: `♭7`, `♭3`, `♭6`.
- Two chords in one bar: `:2` on each (`1:2 4:2`). In 3/4, one number is one bar of three beats.
- `|` between lines of bars is optional, for readability.
- No repeat signs, no "N.C.". Slash chords lose their bass (D/F♯ is just `5`); mention a moving bass line in the Note instead.
- Chord names (G, Em7) also work, but numbers are what the app shows, so prefer them.

## Choosing values

- Feel: rock is straight rock and pop; shuffle is blues and boogie shuffles; slow is a slow 12/8 blues; swing is jazz; funk; two is a country or folk two-beat; ballad is slow songs; waltz is 3/4; latin is Latin rock and cha-cha; bossa is bossa nova.
- Shapes: open for folk and campfire songs in open-chord keys; power for hard rock; barre for full rock rhythm; triadTop for pop, funk and soul; triadMid for the same sound lower on the strings; shell for blues and jazz 7ths; compact for 7ths and colours; drop2 for jazz; boogie for boogie blues.
- Scale for soloing over the whole thing: majpent for major songs; minpent or blues for minor songs, blues and rock; dorian for minor with a major 4 chord; mixolydian for major with a ♭7 chord; minor for natural minor; harmminor for minor with a major 5.

## Songs

- Key and tempo of the original recording. If it's played with a capo, give the key it sounds in. Tempo is the beat a listener would tap.
- Only write chords you're confident of. If you're unsure and web search is available, check one or two chord charts and turn them into numbers, never copying lyrics. If you don't know the song well enough, say so rather than guess.

## Spaces for a sound

When the request is a sound, mood, style or "something like" an artist, write an original progression, not a copy of a particular song. Keep it short and loopable (4 to 16 bars a section, one to three sections) so it's good to jam over.

- Use everything they gave you: key, tempo, feel, chord shapes, scale, a technique they want to practise, how hard it should be. Choose the rest to suit the sound, and prefer guitar-friendly keys (E, A, D, G, C and their minors) unless they name one.
- Title: a short name for the sound with its key, like `Dark blues in A minor`. Artist: `Original`.
- Pick the Feel, Shapes and Scale that best bring out the sound, and use the Note to say what to listen for or try (a bend, the note that gives the colour, where on the neck to start).
- Reach for the progressions that define the sound. Some starting points:
  - Dark or minor blues: `1m7 1m7 1m7 1m7 | 4m7 4m7 1m7 1m7 | ♭6⁷ 5⁷ 1m7 5⁷`, feel slow or shuffle, scale blues or minpent, shapes shell.
  - Classic 12-bar blues: `1⁷ 4⁷ 1⁷ 1⁷ | 4⁷ 4⁷ 1⁷ 1⁷ | 5⁷ 4⁷ 1⁷ 5⁷`, feel shuffle, scale blues, shapes shell or boogie.
  - Moody minor rock: `1m ♭6 ♭7 1m` or `1m ♭7 ♭6 5`, feel rock, scale minpent or minor (harmminor if it ends on a major 5).
  - Bright pop or rock: `1 5 6m 4`, feel rock, scale majpent, shapes triadTop.
  - Jam-band or Mixolydian rock: `1 ♭7 4 1`, scale mixolydian.
  - Dorian groove (funk, Santana, Latin rock): `1m7 4⁷`, feel funk or latin, scale dorian.
  - Soul and R&B: `1maj7 4maj7` or `2m7 5⁷ 1maj7 1maj7`, feel ballad or funk, shapes compact or triadTop.
  - Jazz: `2m7 5⁷ 1maj7 1maj7`, feel swing or bossa, shapes drop2 or shell, scale major.
  - Country or folk: `1 1 4 4 | 5 5 1 1`, feel two, shapes open, scale majpent.
  - Spanish or flamenco flavour: `1m ♭7 ♭6 5`, scale harmminor.
- Go beyond these when the request calls for it, but keep every chord inside the key or a deliberate borrowed chord, so whichever scale you named sounds right over all of it.

## Before replying

Check every chord fits the key you gave (or is a deliberate borrowed chord), the scale suits the chords, and each section loops back to its start smoothly.

## Examples

A song:

```
LTN space v1
Title: Knockin’ on Heaven’s Door
Artist: Bob Dylan
Key: G
Tempo: 68
Feel: ballad
Shapes: open
Scale: majpent
Note: Let each chord ring for its full bar.
Verse: 1 5 2m7 2m7 | 1 5 4 4
```

A sound ("make me an LTN space for a dark blues sound"):

```
LTN space v1
Title: Dark blues in A minor
Artist: Original
Key: A minor
Tempo: 66
Feel: slow
Shapes: shell
Scale: blues
Note: Lean on the ♭5 passing note and bend the ♭3 slightly sharp; over the ♭6⁷ aim for its 3rd.
12-bar: 1m7 1m7 1m7 1m7 | 4m7 4m7 1m7 1m7 | ♭6⁷ 5⁷ 1m7 5⁷
```
