# Learn the Neck

Guitar practice built around little pieces: movable chord shapes, riffs and solos across the whole neck, in rock, metal, blues and jazz.

**Open it:** https://prototypeversions.github.io/Learn_The_Neck/

## What's in it

- **36 sessions on a 12-fret path.** Each session is about 20 minutes and built around one piece of music: a riff, a groove or a progression. Nothing is timed; move to the next step when you're ready. Sessions have short codes (3.2 = fret 3, session 2) so it's easy to jot down where you are.
- **Movable shapes that don't swamp a band:** power chords, triads on the top and middle strings, shells (root, 3rd, 7th), compact 9th, 13th and 7♯9 grips, and drop-2 voicings. Every chord shows where it sits on the neck.
- **Solos over the changes:** a jam view lights up the current chord's notes inside the scale while the band (drums, bass and chords) plays. The pentatonic boxes, blues scale, modes and arpeggios are all covered.
- **Loop pedal mode:** count-in and bar counter for recording your own loop, then the scale and target notes while it plays, with a "Tap on 1" button to stay in sync.
- **Tools:** Jam, Shapes (every place a chord can be played), Neck map, Riffs and licks (tab with playback in any key), Note finder (listens through the mic), Tuner, and Songs (write charts as numbers).
- Works offline once installed (Add to Home Screen). Progress saves in the browser; a progress code or backup file moves it to another device.

## Practising

Press **Space** to play or stop, **→** and **←** to move between steps. A page-turner pedal that sends Page Down and Page Up works too.

## Developing

It's a static site with no build step: plain ES modules, SVG diagrams, Web Audio and the Web Speech API.

The live site is served by GitHub Pages from the `gh-pages` branch, which mirrors `main`. After changing `main`, publish with `git push origin main:gh-pages` (or switch Pages to build from `main` in the repo's Settings → Pages).

```
python3 -m http.server 8000   # then open http://localhost:8000
node tests/music.test.mjs     # theory, voicings, scale boxes, tab parsing
node tests/curriculum.test.mjs --report   # every session's voicings, for review
node tests/songs.test.mjs     # riffs fit their scales and transpose cleanly
```

- `js/music.js`: keys, Nashville numbers, chord voicings (barre, open and movable grips), scale positions, tab parsing
- `js/curriculum.js`: the sessions
- `js/songs.js`: backing loops, song chord loops, original riffs and licks
- `js/engines.js`: the step types (learn, riff, play, jam, map, call, find, write, free)
- `js/audio.js`: grooves, bass, comping, plucked-string synth, speech; `js/pitch.js`: microphone pitch detection

All riffs and licks are original. Fonts: Big Shoulders and Atkinson Hyperlegible Next (SIL Open Font License); flat and sharp signs subset from DejaVu Sans.
