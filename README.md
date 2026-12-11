# Learn the Neck

Play your way around the guitar neck: movable chord shapes, scales that fit, and solos over well-known songs in rock, blues, jazz, funk and soul.

**Open it:** https://prototypeversions.github.io/Learn_The_Neck/

**New to it?** The guide covers installing it, every feature, and adding the Learn the Neck skill to Claude: https://prototypeversions.github.io/Learn_The_Neck/#/guide

## What's in it

- **Spaces, not lessons.** 34 places to play in 12 stages up the neck. Each space sets up the same layout with a key, chords that belong together, a scale that fits them, a family of chord shapes and songs with the same sound, and adds one new thing. No scripts: play as long as you like. The home screen suggests the next new space or one you haven't played for a while, and you can tick the ones you already know.
- **One calm layout.** The current chord's card on top, the neck in the middle and the loop below. The scale box stays still; when the chord changes only the colours change: the chord's notes fill in, notes that rub against it fade (or hide), and blue notes get a ▲ bend mark.
- **You play solo, chords, or both in turns.** In chord mode the band drops to drums and bass and the next shape shows as an outline. Shapes and scale boxes step up and down the neck; the scale can follow each chord or change every time round.
- **Change the chord order.** Tap a bar, then a chord, to rebuild the loop, shuffle it, or get a new order each time round. In a space the pads hold that space's chords, so any order sounds right. For songs and Jam backings, *Chords that go together* lists every chord that works, in groups: the key's chords, the same with a 7th when the chosen shapes actually play the 7th (open, barre, shells), chords that fit what's already in the loop (a ♭7 brings in 5m), and chords songs often borrow; a dot marks chords already in the loop, and when a bar is picked the chords that usually follow the bar before it are outlined.
- **Scales that fit.** The scale menu is grouped by how well each scale fits the backing, with a line on its sound and where it rubs.
- **Jam:** 14 backing loops and 99 well-known songs (chords only) in any key, with Latin, bossa nova and waltz (3/4) grooves alongside rock, shuffle, swing and funk.
- **Listen to a song:** play any song near your phone (or pick a song file, or on a computer share another browser tab) and the app works out its key, tempo and chords, then opens them as a space with the shapes and scales that fit. It can mishear, so the key can be switched and any chord changed with a tap; save the result to your songs to find it in Jam.
- **Paste a space:** ask Claude in any chat for a space for a song ("make me an LTN space for The Times They Are a-Changin'") and paste the code it writes into Spaces → Paste a space. It becomes one of your song spaces, with its key, tempo, feel, chord shapes, scale and sections. Any song you've saved can be copied back out as a code. The format, and the instructions to give an assistant that doesn't know it, are in `js/spacecode.js`.
- **Tools:** Shapes (every place a chord can be played), Neck map, Riffs and licks (tab with playback in any key), Note finder (listens through the mic), Tuner, and your own charts written as numbers.
- **Styles:** switch styles on and off in Settings. Metal is off by default.
- Installs on phones, tablets and computers (Settings → Install has steps for iPhone, iPad, Android, Windows and Mac) and works offline once installed. Progress saves in the browser; a progress code or backup file moves it to another device.

## Practising

Press **Space** to play or stop. When stopped, the ‹ › arrows by the chord card (or the arrow keys) step through the loop one chord at a time, and Play starts from the chord you’re on.

## Developing

It's a static site with no build step: plain ES modules, SVG diagrams, Web Audio and the Web Speech API.

The live site is served by GitHub Pages from the `gh-pages` branch, which mirrors `main`. After changing `main`, publish with `git push origin main:gh-pages` (or switch Pages to build from `main` in the repo's Settings → Pages).

```
python3 -m http.server 8000   # then open http://localhost:8000
node tests/music.test.mjs     # theory, voicings, scale boxes, scale fits, tab parsing
node tests/spaces.test.mjs --report   # every space: chords, shapes, scales and songs fit
node tests/songs.test.mjs     # songs parse and voice; riffs fit their scales and transpose cleanly
node tests/pads.test.mjs       # the chords offered under the loop: grouped, each once, good-next outlines
node tests/spacecode.test.mjs  # space codes: read forgivingly, written back, every song survives the round trip
node tests/listen.test.mjs --report   # the listening engine on all 99 songs, played by a synthesized band through a "phone"
```

- `js/music.js`: keys, Nashville numbers, chord voicings (barre, open and movable grips), scale positions, tab parsing
- `js/spaces.js`: the spaces and their stages
- `js/playground.js`: the one layout for playing (used by spaces, Jam and your charts)
- `js/songs.js`: backing loops, song chords, original riffs and licks
- `js/engines.js`: the band, riffs, scale maps, the note finder and the chart editor
- `js/ideas.js`: the one-line ideas behind the Idea button
- `js/audio.js`: grooves, bass, comping, plucked-string synth, speech; `js/pitch.js`: microphone pitch detection
- `js/spacecode.js`: space codes, the pasteable text form of a song space
- `js/guide.js`: the guide page (`#/guide`)
- `skill/ltn-space/SKILL.md`: the Claude skill that writes space codes for songs and sounds; `assets/ltn-space.zip` is the same folder zipped for upload (rebuild it with `cd skill && zip -X -r ../assets/ltn-space.zip ltn-space` after editing)
- `js/listen.js`: hearing a song: tuning, beats, chords (a hidden Markov model over chroma), key, the repeating loop; `js/capture-worklet.js` records the microphone or a tab

All riffs and licks are original. Fonts: Big Shoulders and Atkinson Hyperlegible Next (SIL Open Font License); flat and sharp signs subset from DejaVu Sans.
