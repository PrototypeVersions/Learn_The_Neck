# Learn the Neck

Play your way around the guitar neck: movable chord shapes, scales that fit, and solos over well-known songs in rock, blues, jazz, funk and soul.

**Open it:** https://prototypeversions.github.io/Learn_The_Neck/

## What's in it

- **Spaces, not lessons.** 35 places to play in 12 stages up the neck. Each space sets up the same layout with a key, chords that belong together, a scale that fits them, a family of chord shapes and songs with the same sound, and adds one new thing. No scripts: play as long as you like. The home screen suggests the next new space or one you haven't played for a while, and you can tick the ones you already know.
- **One calm layout.** The current chord's card on top, the neck in the middle and the loop below. The scale box stays still; when the chord changes only the colours change: the chord's notes fill in, notes that rub against it fade (or hide), and blue notes get a ▲ bend mark.
- **You play solo, chords, or both in turns.** In chord mode the band drops to drums and bass and the next shape shows as an outline. Shapes and scale boxes step up and down the neck; the scale can follow each chord or change every time round.
- **Change the chord order.** Tap a bar, then a chord, to rebuild the loop, shuffle it, or get a new order each time round. All the chords on the pads belong to the key, so any order sounds right.
- **Scales that fit.** The scale menu is grouped by how well each scale fits the backing, with a line on its sound and where it rubs.
- **Jam:** 14 backing loops and 99 well-known songs (chords only) in any key, with Latin and bossa nova grooves alongside rock, shuffle, swing and funk.
- **Loop pedal mode:** a count-in and drums while you record, then the scale and chord notes over your own loop, with Tap on 1 to stay in sync.
- **Tools:** Shapes (every place a chord can be played), Neck map, Riffs and licks (tab with playback in any key), Note finder (listens through the mic), Tuner, and your own charts written as numbers.
- **Styles:** switch styles on and off in Settings. Metal is off by default.
- Works offline once installed (Add to Home Screen). Progress saves in the browser; a progress code or backup file moves it to another device.

## Practising

Press **Space** to play or stop.

## Developing

It's a static site with no build step: plain ES modules, SVG diagrams, Web Audio and the Web Speech API.

The live site is served by GitHub Pages from the `gh-pages` branch, which mirrors `main`. After changing `main`, publish with `git push origin main:gh-pages` (or switch Pages to build from `main` in the repo's Settings → Pages).

```
python3 -m http.server 8000   # then open http://localhost:8000
node tests/music.test.mjs     # theory, voicings, scale boxes, scale fits, tab parsing
node tests/spaces.test.mjs --report   # every space: chords, shapes, scales and songs fit
node tests/songs.test.mjs     # songs parse and voice; riffs fit their scales and transpose cleanly
```

- `js/music.js`: keys, Nashville numbers, chord voicings (barre, open and movable grips), scale positions, tab parsing
- `js/spaces.js`: the spaces and their stages
- `js/playground.js`: the one layout for playing (used by spaces, Jam and your charts)
- `js/songs.js`: backing loops, song chords, original riffs and licks
- `js/engines.js`: the band, riffs, scale maps, the note finder and the chart editor
- `js/ideas.js`: the one-line ideas behind the Idea button
- `js/audio.js`: grooves, bass, comping, plucked-string synth, speech; `js/pitch.js`: microphone pitch detection

All riffs and licks are original. Fonts: Big Shoulders and Atkinson Hyperlegible Next (SIL Open Font License); flat and sharp signs subset from DejaVu Sans.
