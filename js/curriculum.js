// The session library: 12 frets, each a stage up the neck, 3 sessions each.
// Every session is built around one piece of music. Nothing is timed: move on when you're ready.
// Session codes are "fret.session" (3.2), so they're easy to jot down.
import { BLUES, JAZZ_BLUES, COLOUR_BLUES, SLOW_BLUES } from './songs.js';

const joy = (loop, extra = {}) => ({
  type: 'free', title: 'Play for fun', band: true, loop,
  do: ['Pick any backing loop (or one of your charts) and play whatever you like over it.', 'Stop while you still want to keep going.'],
  ...extra,
});

export const UNITS = [
  {
    fret: 1, title: 'Power chords and roots', genres: ['rock', 'metal'],
    goal: 'Move the two-finger power chord anywhere by knowing the notes on the 6th and 5th strings, then take a first solo in box 1.',
    check: 'You can play both riffs, and name any note on the 6th and 5th strings in a couple of seconds.',
    sessions: [
      {
        code: '1.1', title: 'Chug and climb', genre: 'metal', piece: 'A palm-muted metal riff in E',
        why: 'The power chord is the shape you’ll move most. Two fingers, any fret.',
        steps: [
          {
            type: 'learn', title: 'The power chord', key: 'E', family: 'power', anchor: 0, zone: 4, chords: ['1m', '♭3', '4', '5'],
            do: ['Index finger on the root (6th string), ring finger two frets up on the 5th string. Add your pinky on the 4th string for a fatter sound.', 'It’s the same shape at every fret. Only the root note changes.', 'Tap a diagram to hear it. The strip underneath shows where it sits on the neck.'],
          },
          {
            type: 'riff', title: 'The riff', riff: 'chug',
            do: ['Press Play to hear it, then play along.', 'Palm-mute the open E chugs; let the power chords ring.', 'Slow it down with − until it’s clean, then speed it up.'],
          },
          {
            type: 'play', title: 'Play it with the band', key: 'E', prog: '1m ♭3 4 ♭3', name: 'E5, G5, A5, G5', family: 'power', anchor: 0, zone: 4, bpm: 100, groove: 'metal',
            do: ['Chug 8th notes on each chord, palm-muted.', 'Watch the small Next box and slide the same shape there.'],
          },
          {
            type: 'find', title: 'Notes on the 6th string', mode: 'note', notes: ['E', 'F', 'G', 'A', 'B', 'C', 'D'], strings: [0],
            do: ['Power chords move by their root, so learn where the notes are on the 6th string.', 'Play the note the app names. With the microphone on, it hears you and moves on.'],
          },
        ],
      },
      {
        code: '1.2', title: 'Riff in A', genre: 'rock', piece: 'A classic rock riff and 1–♭7–4 groove in A',
        why: 'Put roots on the 5th string too, so the next chord is never far away.',
        steps: [
          {
            type: 'learn', title: 'Roots on two strings', key: 'A', family: 'power', zone: 5, chords: ['1', '4', '5', '♭7'],
            do: ['A5 has its root on the 6th string at fret 5. D5 and E5 sit right next door with their roots on the 5th string.', 'G5 drops back to the 6th string at fret 3.', 'Look at the neck strip: all four live between frets 3 and 9.'],
          },
          {
            type: 'riff', title: 'The riff', riff: 'rockA',
            do: ['A5, C5, D5, then A5, G5, A5, all on the 6th string.', 'Let the rests breathe: rock is as much about the gaps.'],
          },
          {
            type: 'play', title: '1–♭7–4–1 with the band', key: 'A', prog: '1 ♭7 4 1', name: 'A5, G5, D5, A5', family: 'power', zone: 5, bpm: 104, groove: 'rock',
            do: ['Strum or chug each chord for a bar.', 'Keep your hand between frets 3 and 7: D5 is on the 5th string at fret 5.'],
          },
          {
            type: 'find', title: 'Notes on the 5th string', mode: 'note', notes: ['A', 'B', 'C', 'D', 'E', 'F', 'G'], strings: [1],
            do: ['Same game on the 5th string. With both strings, you can put a power chord on any note.'],
          },
        ],
      },
      {
        code: '1.3', title: 'First solo: box 1', genre: 'rock', piece: 'A solo over the A rock groove',
        why: 'Box 1 of the minor pentatonic is home base for rock and blues solos.', check: true,
        steps: [
          {
            type: 'map', title: 'Box 1 of A minor pentatonic', key: 'A', scale: 'minpent', box: 1, bpm: 84,
            do: ['Index finger lives at fret 5; ring or pinky at frets 7 and 8. Two notes on every string.', 'Press Play and follow the ringed note up and down.', 'Red dots are A, the root. You’ll start and end phrases there.'],
          },
          {
            type: 'riff', title: 'A lick: the bend', riff: 'bendLick',
            do: ['Bend the D (3rd string, fret 7) up until it matches the E at fret 9.', 'Push the string with three fingers, not one.'],
          },
          {
            type: 'jam', title: 'Solo over the band', key: 'A', prog: '1 ♭7 4 1', name: 'A5, G5, D5, A5', family: 'power', zone: 5, scale: 'minpent', box: 1, bpm: 96, groove: 'rock', pedal: true,
            do: ['The band plays the groove; you solo in box 1.', 'Start and end phrases on a red dot. When the chord changes, try landing on its root (the red dot moves with the chord).', 'Loop pedal: record the four chords yourself, then solo over your loop.'],
          },
        ],
      },
    ],
  },
  {
    fret: 2, title: 'Blues shuffle', genres: ['blues'],
    goal: 'Shuffle like a bluesman: the boogie riff, 7th-chord shells instead of barre chords, and the blues scale.',
    check: 'You can play the 12-bar with the boogie riff and with shells, and solo a full chorus with the blues scale.',
    sessions: [
      {
        code: '2.1', title: 'The boogie riff', genre: 'blues', piece: 'A 12-bar shuffle with the boogie riff',
        why: 'The most famous two-finger pattern in blues and rock’n’roll, and it moves with the chords.',
        steps: [
          {
            type: 'riff', title: 'The boogie', riff: 'boogie',
            do: ['Root and 5th, then stretch your pinky two frets up to the 6th: “da-da, dee-dee”.', 'Lazy, long-short shuffle rhythm. Keep the root pressed the whole time.'],
          },
          {
            type: 'learn', title: 'The shape on each chord', key: 'A', family: 'boogie', zone: 6, chords: ['1⁷', '4⁷', '5⁷'],
            do: ['A uses the 6th string at fret 5. D and E move to the 5th string at frets 5 and 7.', 'The dashed dot is your pinky reach: the 6th.'],
          },
          {
            type: 'play', title: 'The 12-bar shuffle', key: 'A', prog: BLUES, name: '12-bar blues in A', dom: true, family: 'boogie', zone: 6, bpm: 88, groove: 'shuffle',
            do: ['Play the boogie on every bar. Bar 2 jumps to D for one bar: the “quick change”.', 'The voice calls each change a beat early. The grid shows all 12 bars.'],
          },
        ],
      },
      {
        code: '2.2', title: 'Shells, not barres', genre: 'blues', piece: '12-bar comping with three-note shells',
        why: 'Root, 3rd and 7th: small chords that leave room for the bass, the singer and the band.',
        steps: [
          {
            type: 'learn', title: '7th-chord shells', key: 'A', family: 'shell', zone: 5, chords: ['1⁷', '4⁷', '5⁷'],
            do: ['Three notes, no barre. Let the undersides of your fingers mute the other strings.', 'The 6th-string shell: root, ♭7 on the 4th string, 3rd on the 3rd string. The 5th-string shell flips it: root, 3rd, ♭7.'],
          },
          {
            type: 'play', title: 'Comp the 12-bar', key: 'A', prog: BLUES, name: '12-bar blues in A', dom: true, family: 'shell', zone: 5, bpm: 84, groove: 'shuffle',
            do: ['Short, punchy stabs on beats 2 and 4, like a horn section.', 'Notice how little your hand moves between A7, D7 and E7.'],
          },
          {
            type: 'call', title: 'Shell drill in three keys', mode: 'chords', keys: ['A', 'G', 'C'], rotate: 6, pool: ['1⁷', '4⁷', '5⁷'], family: 'shell', zone: 5, every: 4, reveal: 'half',
            do: ['Play the shell the moment you hear the number. Every 6 calls the key changes.', 'Prefer to set your own pace? Choose “When I press Next”.'],
          },
        ],
      },
      {
        code: '2.3', title: 'Blues-scale solo', genre: 'blues', piece: 'A solo chorus over the shuffle',
        why: 'Add one note, the ♭5, and box 1 becomes the blues scale.', check: true,
        steps: [
          {
            type: 'map', title: 'The blues scale, box 1', key: 'A', scale: 'blues', box: 1, bpm: 80,
            do: ['Box 1 plus the ♭5 (E♭): on the 5th string at fret 6 and the 3rd string at fret 8.', 'Use the ♭5 as a passing note, not a place to stop.'],
          },
          {
            type: 'riff', title: 'A lick: walk down and curl', riff: 'curlLick',
            do: ['Walk down box 1 two notes per string, then curl the C up a quarter-step toward C♯.', 'That curl is the 3rd of A7: the most bluesy note there is.'],
          },
          {
            type: 'jam', title: 'Solo over the shuffle', key: 'A', prog: BLUES, name: '12-bar blues in A', dom: true, family: 'shell', zone: 5, scale: 'blues', box: 1, bpm: 84, groove: 'shuffle', pedal: true,
            do: ['Solo with the blues scale. Watch the blue ring: it’s the 3rd of the chord you’re on.', 'Over D7 the 3rd (F♯) is outside the scale: slide or bend into it, or land on D instead.', 'Loop pedal: record 12 bars of shells, then solo over them.'],
          },
        ],
      },
    ],
  },
  {
    fret: 3, title: 'Triads up top', genres: ['rock'],
    goal: 'Play any major or minor chord on the top three strings, in three places up the neck.',
    check: 'Play 1–♭7–4 in A with triads in three different places on the neck.',
    sessions: [
      {
        code: '3.1', title: 'One chord, three places', genre: 'rock', piece: 'A–G–D, the classic rock vamp, in three zones',
        why: 'Three small shapes cover the whole neck for every major chord, and they cut through a band.',
        steps: [
          {
            type: 'learn', title: 'A major, up the neck', key: 'A', family: 'triadTop', positionsOf: '1',
            do: ['The same A chord in three shapes on the top three strings, moving up the neck.', 'Each shape has a different note on top: listen to how the melody changes.', 'Find the root (red) in each one. That’s how you’ll find any chord.'],
          },
          {
            type: 'learn', title: 'A, G and D near fret 6', key: 'A', family: 'triadTop', zone: 6, chords: ['1', '♭7', '4'],
            do: ['Three chords within three frets of each other.', 'Move each finger the shortest way to the next shape.'],
          },
          {
            type: 'play', title: 'The vamp in three zones', key: 'A', prog: '1 ♭7 4 1', name: 'A, G, D, A', family: 'triadTop', zones: [6, 10, 2], bpm: 92, groove: 'rock',
            do: ['Same chords, three zones: around fret 6, then 10, then down by the nut.', 'The voice tells you when to move. Strum just the top three strings.'],
          },
        ],
      },
      {
        code: '3.2', title: 'Triad hammer-ons', genre: 'rock', piece: 'A Keith-and-Jimi style triad riff',
        why: 'Hammering one note inside a triad turns a chord into a riff.',
        steps: [
          {
            type: 'riff', title: 'The riff', riff: 'triads',
            do: ['A triad at fret 5, hammer the 3rd string up a fret for Asus4, then back.', 'Same idea on D: hammer the 2nd string up a fret.'],
          },
          {
            type: 'play', title: 'Play it over the band', key: 'A', prog: '1 1 4 4', name: 'A and D', family: 'triadTop', zone: 6, bpm: 92, groove: 'rock',
            do: ['Two bars of A, two of D. Use the hammer-on trick on each.', 'Make up your own rhythm once it feels easy.'],
          },
          {
            type: 'call', title: 'Triad drill', mode: 'chords', key: 'A', pool: ['1', '4', '5', '♭7', '6m'], family: 'triadTop', zone: 6, every: 4, reveal: 'half',
            do: ['Find each triad near fret 6. 6m is F♯ minor.'],
          },
        ],
      },
      {
        code: '3.3', title: 'Major pentatonic', genre: 'rock', piece: 'A bright solo over the A–G–D vamp',
        why: 'The major pentatonic is the sunny side of the same five-note idea.', check: true,
        steps: [
          {
            type: 'map', title: 'A major pentatonic, box 1', key: 'A', scale: 'majpent', box: 1, bpm: 84,
            do: ['Same shape as F♯ minor pentatonic, but now A is home.', 'Play it up and down and listen for how bright it sounds.'],
          },
          {
            type: 'riff', title: 'A lick', riff: 'majLick',
            do: ['F♯, E, C♯, B, E, C♯, A: bright and a little country.'],
          },
          {
            type: 'jam', title: 'Solo over the vamp', key: 'A', prog: '1 ♭7 4 1', name: 'A, G, D, A', family: 'triadTop', zone: 6, scale: 'majpent', box: 1, bpm: 92, groove: 'rock', pedal: true,
            do: ['Solo with A major pentatonic. When the chord changes, aim for one of its dots.', 'Over G, the scale has no G: lean on B and D instead (the 3rd and 5th of G).'],
          },
        ],
      },
    ],
  },
  {
    fret: 4, title: 'Pentatonic up the neck', genres: ['rock', 'blues'],
    goal: 'Join boxes 1, 2 and 3 of the minor pentatonic so your solos can travel.',
    check: 'Solo across boxes 1 to 3 over the minor rock loop without stopping.',
    sessions: [
      {
        code: '4.1', title: 'Box 2', genre: 'rock', piece: 'A minor rock jam: Am, G, F, G',
        why: 'Box 2 sits right above box 1 and shares its top notes.',
        steps: [
          {
            type: 'map', title: 'Box 2 of A minor pentatonic', key: 'A', scale: 'minpent', box: 2, bpm: 84,
            do: ['Frets 7 to 10. Its lowest notes on each string are box 1’s highest.', 'Find the A roots in this box: 4th string fret 7, 2nd string fret 10.'],
          },
          {
            type: 'riff', title: 'A box 2 lick', riff: 'boxTwo',
            do: ['Bend G up to A on the 2nd string, then fall back through the box.'],
          },
          {
            type: 'jam', title: 'Solo in boxes 1 and 2', loop: 'minorRock', key: 'A', boxes: [1, 2], pedal: true,
            do: ['The band plays Am, G, F, G. Start in box 1, then slide up into box 2.', 'Over F, aim for A (its 3rd) or C (its 5th).'],
          },
        ],
      },
      {
        code: '4.2', title: 'Box 3 and the climb', genre: 'rock', piece: 'A run that climbs three boxes',
        why: 'Two strings from each box makes a diagonal path up the neck.',
        steps: [
          {
            type: 'map', title: 'Box 3', key: 'A', scale: 'minpent', box: 3, bpm: 84,
            do: ['Frets 10 to 13, starting on D on the 6th string.'],
          },
          {
            type: 'map', title: 'The diagonal climb', key: 'A', scale: 'minpent', diagonal: [1, 2, 3], bpm: 72,
            do: ['Two strings in box 1, two in box 2, two in box 3: slide on the shifts.', 'This is how solos travel from fret 5 to fret 13.'],
          },
          {
            type: 'jam', title: 'Solo across three boxes', loop: 'minorRock', key: 'A', boxes: [1, 2, 3], pedal: true,
            do: ['Play a phrase in box 1, answer it in box 3.', 'Use the climb to get between them.'],
          },
        ],
      },
      {
        code: '4.3', title: 'Minor rock piece', genre: 'rock', piece: 'A riff and a solo, on your loop pedal',
        why: 'Put it together: riff, loop, solo.', check: true,
        steps: [
          {
            type: 'riff', title: 'The riff', riff: 'minorRiff',
            do: ['Am, G, F, G as power chords, then a climb to C5 and D5.', 'This is the backing for your solo.'],
          },
          {
            type: 'jam', title: 'Loop it and solo', loop: 'minorRock', key: 'A', boxes: [1, 2, 3], pedal: true, band: { comp: false },
            do: ['Loop pedal: record two rounds of the riff (open “Use my loop pedal” below).', 'No pedal? Tick “Band plays the chords”.', 'Solo from box 1 up to box 3 and back.'],
          },
          joy('minorRock'),
        ],
      },
    ],
  },
  {
    fret: 5, title: 'Jazz shells', genres: ['jazz'],
    goal: 'Comp jazz chords with three-note shells, and solo by aiming at 3rds and 7ths.',
    check: 'Play a ii–V–I in two keys with shells, and land a line on the 3rd of the I chord.',
    sessions: [
      {
        code: '5.1', title: 'The ii–V–I', genre: 'jazz', piece: 'ii–V–I in C, swung',
        why: 'The most common move in jazz, with shapes your hand barely has to move between.',
        steps: [
          {
            type: 'learn', title: 'Dm7, G7, Cmaj7 shells', key: 'C', family: 'shell', zone: 4, chords: ['2m7', '5⁷', '1maj7'],
            do: ['Dm7 and Cmaj7 have their root on the 5th string; G7 on the 6th.', 'Each is three notes: root, 3rd, 7th. Mute everything else.'],
          },
          {
            type: 'play', title: 'Comp the ii–V–I', key: 'C', prog: '2m7 5⁷ 1maj7 1maj7', name: 'ii–V–I in C', family: 'shell', zone: 4, bpm: 110, groove: 'swing',
            do: ['Play short chords on beats 2 and 4, or all four beats lightly.', 'Notice how the 7th of Dm7 (C) slides down to the 3rd of G7 (B).'],
          },
          {
            type: 'play', title: 'Now in F', keys: ['C', 'F'], rotate: 'pass', prog: '2m7 5⁷ 1maj7 1maj7', name: 'ii–V–I', family: 'shell', zone: 5, bpm: 110, groove: 'swing',
            do: ['One round in C, one in F. Same shapes, new place.'],
          },
        ],
      },
      {
        code: '5.2', title: 'Guide tones', genre: 'jazz', piece: 'A ii–V–I line that lands on the 3rd',
        why: 'The 3rd and 7th of each chord are the notes that spell the changes.',
        steps: [
          {
            type: 'learn', title: 'Where the 3rds are', key: 'C', family: 'shell', zone: 4, chords: ['2m7', '5⁷', '1maj7'], highlight: '3',
            do: ['The ringed dot in each shell is its 3rd. Play the chord, then only that note.', 'Hear how F, then B, then E walk you through the changes.'],
          },
          {
            type: 'riff', title: 'A ii–V–I line', riff: 'jazzLine',
            do: ['Bar 1 outlines Dm7, bar 2 outlines G7, and it lands on E: the 3rd of Cmaj7.', 'Swing the 8th notes: long-short.'],
          },
          {
            type: 'jam', title: 'Solo with guide tones', loop: 'ii-V-I', key: 'C', window: [7, 10], pedal: true,
            do: ['C major scale between frets 7 and 10. Rings show the 3rd of each chord.', 'Try one note per bar first: the 3rd of each chord. Then fill in around it.'],
          },
        ],
      },
      {
        code: '5.3', title: 'Jazz blues', genre: 'jazz', piece: 'A 12-bar jazz blues in F',
        why: 'The blues with jazz changes: shells and guide tones all the way through.', check: true,
        steps: [
          {
            type: 'learn', title: 'The jazz blues shells', key: 'F', family: 'shell', zone: 6, chords: ['1⁷', '4⁷', '6⁷', '2m7', '5⁷', '5m7'],
            do: ['F7, B♭7, D7, Gm7, C7 and Cm7, all around fret 6.'],
          },
          {
            type: 'play', title: 'Comp the jazz blues', key: 'F', prog: JAZZ_BLUES, name: 'Jazz blues in F', family: 'shell', zone: 6, bpm: 112, groove: 'swing',
            do: ['Follow the grid: some bars have two chords, two beats each.'],
          },
          {
            type: 'jam', title: 'Solo over the jazz blues', loop: 'jazzBlues', key: 'F', window: [5, 9], pedal: true,
            do: ['F blues scale between frets 5 and 9. Aim for each chord’s 3rd when it changes.', 'Over D7 the 3rd is F♯: a great note to hit.'],
          },
        ],
      },
    ],
  },
  {
    fret: 6, title: 'Metal', genres: ['metal'],
    goal: 'Tight palm-muted riffs, the dark ♭2, and E minor three notes per string.',
    check: 'Play the gallop at 120 bpm and a clean three-notes-per-string run.',
    sessions: [
      {
        code: '6.1', title: 'The gallop', genre: 'metal', piece: 'A galloping Phrygian riff in E',
        why: 'Down-down-up gallops and the ♭2 make the classic metal sound.',
        steps: [
          {
            type: 'learn', title: 'Power chords for metal', key: 'E', family: 'power', anchor: 0, zone: 3, chords: ['1m', '♭2', '♭3', '4', '♭5'],
            do: ['E5, F5, G5, A5 and B♭5 on the 6th string.', 'F5 (♭2) and B♭5 (♭5) are the dark ones.'],
          },
          {
            type: 'riff', title: 'The gallop', riff: 'gallop',
            do: ['Down-down-up for each gallop: “da-da-dum”. Keep it palm-muted.', 'Start at 100 bpm; work up with + to 120.'],
          },
          {
            type: 'play', title: 'Chug with the band', key: 'E', prog: '1m 1m ♭2 1m', name: 'E5, E5, F5, E5', family: 'power', anchor: 0, zone: 3, bpm: 112, groove: 'metal',
            do: ['Gallop on E5, hit the F5 on bar 3.'],
          },
        ],
      },
      {
        code: '6.2', title: 'Three notes per string', genre: 'metal', piece: 'A minor-scale run over E5, C5, D5',
        why: 'Three notes on every string makes fast runs even and easy to pick.',
        steps: [
          {
            type: 'map', title: 'E natural minor at fret 12', key: 'E', scale: 'minor', box: 1, minFret: 5, bpm: 76,
            do: ['Three notes on every string, starting on E at fret 12.', 'Alternate pick: down-up-down, up-down-up.'],
          },
          {
            type: 'riff', title: 'The run', riff: 'metalRun',
            do: ['Down the position in 16th notes, landing on E.', 'Clean first, then fast.'],
          },
          {
            type: 'jam', title: 'Solo over the metal loop', loop: 'metalE', key: 'E', box: 1, minFret: 5, pedal: true,
            do: ['E5, C5, D5, E5. Solo with E natural minor at fret 12.', 'Over C5, aim for C or E; over D5, D or F♯.'],
          },
        ],
      },
      {
        code: '6.3', title: 'Harmonic minor', genre: 'metal', piece: 'E, C, D, B with a neoclassical twist',
        why: 'One raised note (D♯) and minor sounds dramatic.', check: true,
        steps: [
          {
            type: 'map', title: 'E harmonic minor', key: 'E', scale: 'harmminor', box: 1, minFret: 5, bpm: 76,
            do: ['Natural minor with D♯ instead of D. That gap between C and D♯ is the sound.'],
          },
          {
            type: 'jam', title: 'Solo over the harmonic minor loop', loop: 'harmonic', key: 'E', box: 1, minFret: 5, pedal: true,
            do: ['Over the B chord, hit D♯ (its 3rd) and resolve up to E.'],
          },
          joy('phrygian'),
        ],
      },
    ],
  },
  {
    fret: 7, title: 'Middle triads and Dorian', genres: ['funk', 'rock'],
    goal: 'Triads on the D, G and B strings, and the Dorian sound over a minor groove.',
    check: 'Comp the Am7–D7 vamp with middle-string triads in two places, and solo with Dorian.',
    sessions: [
      {
        code: '7.1', title: 'Middle-string triads', genre: 'funk', piece: 'A Latin-rock vamp: Am to D',
        why: 'The middle strings give a warmer triad that sits under a singer.',
        steps: [
          {
            type: 'learn', title: 'A minor, up the neck', key: 'A', family: 'triadMid', positionsOf: '1m',
            do: ['A minor in three shapes on the D, G and B strings.', 'Find the root (red) in each.'],
          },
          {
            type: 'learn', title: 'Am and D near fret 7', key: 'A', family: 'triadMid', zone: 7, chords: ['1m', '4'],
            do: ['Am (7-5-5) to D (7-7-7): two fingers move one fret each.'],
          },
          {
            type: 'play', title: 'The vamp, two places', key: 'A', prog: '1m 4', name: 'Am and D', family: 'triadMid', zones: [7, 11], bpm: 96, groove: 'funk',
            do: ['Short, choppy strums. Every second round, move up to fret 11.'],
          },
        ],
      },
      {
        code: '7.2', title: 'Dorian', genre: 'funk', piece: 'A Dorian solo over Am7 and D7',
        why: 'Dorian is minor with a bright 6th: the Santana and funk sound.',
        steps: [
          {
            type: 'map', title: 'A Dorian', key: 'A', scale: 'dorian', box: 1, bpm: 80,
            do: ['A minor with F♯ instead of F. F♯ is the note to lean on.'],
          },
          {
            type: 'riff', title: 'A Dorian lick', riff: 'dorianLick',
            do: ['D, E, F♯, G, F♯, E, D. Land on F♯ when the chord moves to D.'],
          },
          {
            type: 'jam', title: 'Solo over the vamp', loop: 'dorian', key: 'A', box: 1, pedal: true,
            do: ['Over D7, F♯ is its 3rd: the ringed dot.'],
          },
        ],
      },
      {
        code: '7.3', title: 'Funk rhythm', genre: 'funk', piece: 'A one-chord E9 funk groove',
        why: 'Funk is rhythm: tiny chords, a hand that never stops, and muted scratches.',
        steps: [
          {
            type: 'learn', title: 'The 9 chord', key: 'E', family: 'compact', zone: 7, chords: ['1⁹'],
            do: ['E9 at fret 7: root on the 5th string. Funk players often play just the top three notes (G♯, D, F♯).'],
          },
          {
            type: 'riff', title: '16th-note strum', riff: 'funk',
            do: ['Keep your strumming hand moving in 16ths. Only some strokes hit the chord.', 'For the x strokes, loosen your fretting fingers so the strings just click.'],
          },
          {
            type: 'jam', title: 'Solo over the groove', loop: 'e9', key: 'E', box: 1, minFret: 10, pedal: true,
            do: ['E minor pentatonic at fret 12 over E9. The chord has G♯; the scale has G. Both work: try bending G toward G♯.'],
          },
        ],
      },
    ],
  },
  {
    fret: 8, title: 'Colour chords', genres: ['blues', 'rock'],
    goal: 'Ninths, thirteenths and the 7♯9: small shapes with big colour.',
    check: 'Play a 12-bar in E with 9ths and 13ths, and the 7♯9 riff.',
    sessions: [
      {
        code: '8.1', title: '9ths and 13ths', genre: 'blues', piece: 'A T-Bone style 12-bar in E',
        why: 'Swap plain 7ths for 9ths and 13ths and the blues gets uptown.',
        steps: [
          {
            type: 'learn', title: 'E9, A13 and B13', key: 'E', family: 'compact', zone: 7, chords: ['1⁹', '4¹³', '5¹³'],
            do: ['E9 has its root on the 5th string at fret 7. A13 and B13 have theirs on the 6th string.', 'Play each, then compare with a plain 7th.'],
          },
          {
            type: 'play', title: 'The 12-bar in colour', key: 'E', prog: COLOUR_BLUES, name: '12-bar in E with 9ths and 13ths', family: 'compact', zone: 7, bpm: 84, groove: 'shuffle',
            do: ['Light, short strums. These chords like a soft touch.'],
          },
          {
            type: 'jam', title: 'Solo over it', loop: 'colourE', key: 'E', box: 1, minFret: 10, pedal: true,
            do: ['E blues scale at fret 12. Over A13, aim for C♯ (its 3rd).'],
          },
        ],
      },
      {
        code: '8.2', title: 'The 7♯9', genre: 'rock', piece: 'An original 7♯9 riff in E',
        why: 'The Hendrix chord: major and minor 3rd at once.',
        steps: [
          {
            type: 'learn', title: 'The 7♯9 chord', key: 'E', family: 'compact', zone: 7, chords: ['1⁷♯⁹'],
            do: ['E7♯9: x-7-6-7-8. Root on the 5th string. It has G♯ (the 3rd) and G (the ♯9).'],
          },
          {
            type: 'riff', title: 'The riff', riff: 'hendrix',
            do: ['Hit the chord, then answer it with a low E minor pentatonic phrase.'],
          },
          {
            type: 'jam', title: 'Solo over E7♯9', key: 'E', prog: '1⁷♯⁹ 1⁷♯⁹', name: 'E7♯9 vamp', family: 'compact', zone: 7, scale: 'minpent', box: 1, minFret: 10, bpm: 90, groove: 'rock', pedal: true,
            do: ['E minor pentatonic fits: G is the ♯9. Bend it toward G♯ for extra tension.'],
          },
        ],
      },
      {
        code: '8.3', title: 'Mixolydian', genre: 'blues', piece: 'Blues-rock over A, G and D',
        why: 'Major with a ♭7: the scale that fits dominant chords and rock vamps.', check: true,
        steps: [
          {
            type: 'map', title: 'A Mixolydian', key: 'A', scale: 'mixolydian', box: 1, bpm: 80,
            do: ['A major with G instead of G♯. Three notes on each string from A at fret 5.'],
          },
          {
            type: 'riff', title: 'A Mixolydian lick', riff: 'mixoLick',
            do: ['C♯, D, E, G, F♯, E, C♯: finish on the 3rd.'],
          },
          {
            type: 'jam', title: 'Solo over the vamp', key: 'A', prog: '1 ♭7 4 1', name: 'A, G, D, A', family: 'triadTop', zone: 6, scale: 'mixolydian', box: 1, bpm: 96, groove: 'rock', pedal: true,
            do: ['Mix in the A minor pentatonic you know from box 1: the two belong together in blues-rock.'],
          },
        ],
      },
    ],
  },
  {
    fret: 9, title: 'The whole pentatonic neck', genres: ['blues'],
    goal: 'All five boxes of the minor pentatonic, joined into one map of the neck.',
    check: 'Solo through all five boxes in one key, and find the root in each.',
    sessions: [
      {
        code: '9.1', title: 'Boxes 4 and 5', genre: 'blues', piece: 'Slow blues in A, up high and down low',
        why: 'Box 4 sits above box 3; box 5 sits just below box 1. Then the pattern repeats at fret 12.',
        steps: [
          {
            type: 'map', title: 'Box 4', key: 'A', scale: 'minpent', box: 4, minFret: 10, bpm: 80,
            do: ['Frets 12 to 15, starting on E on the 6th string.'],
          },
          {
            type: 'map', title: 'Box 5', key: 'A', scale: 'minpent', box: 5, bpm: 80,
            do: ['Frets 2 to 5, starting on G. Its top notes are box 1’s bottom notes.'],
          },
          {
            type: 'jam', title: 'Slow blues in boxes 5 and 1', loop: 'slowA', key: 'A', boxes: [5, 1], pedal: true,
            do: ['Slow blues, 9th chords. Play down low in box 5, then move up into box 1.'],
          },
        ],
      },
      {
        code: '9.2', title: 'The whole neck', genre: 'blues', piece: 'One chorus in each box',
        why: 'See all five boxes as one map, with the roots as landmarks.',
        steps: [
          {
            type: 'map', title: 'All five boxes', key: 'A', scale: 'minpent', neck: true, bpm: 96,
            do: ['The whole neck in A minor pentatonic. The red A’s are your landmarks.', 'Find box 1 at fret 5 and walk up through boxes 2 to 5.'],
          },
          {
            type: 'find', title: 'Find the A’s', mode: 'note', notes: ['A'], strings: [0, 1, 2, 3, 4, 5],
            do: ['Find A on each string the app names. Every A is the root of a box.'],
          },
          {
            type: 'jam', title: 'Travel the neck', loop: 'slowA', key: 'A', neck: true, pedal: true,
            do: ['One 12-bar chorus in each box, low to high.'],
          },
        ],
      },
      {
        code: '9.3', title: 'Slow blues piece', genre: 'blues', piece: 'Comp it, loop it, solo over it',
        why: 'Your own slow blues: 9th-chord comping on the loop, a solo across the neck.', check: true,
        steps: [
          {
            type: 'play', title: 'Comp the slow blues', key: 'A', prog: SLOW_BLUES, name: 'Slow blues in A', family: 'compact', zone: 6, bpm: 58, groove: 'slow',
            do: ['A7, D9 and E9, all within frets 5 to 7. Let them ring.'],
          },
          {
            type: 'jam', title: 'Loop it and solo', loop: 'slowA', key: 'A', neck: true, pedal: true, band: { comp: false },
            do: ['Record 12 bars of your comping on the loop pedal, then solo over the whole neck.', 'No pedal? Tick “Band plays the chords”.'],
          },
          joy('slowA'),
        ],
      },
    ],
  },
  {
    fret: 10, title: 'Chord tones and arpeggios', genres: ['rock', 'jazz'],
    goal: 'Solo with the notes of each chord: arpeggios inside the shapes you know.',
    check: 'Solo over a progression, landing on a chord tone at every change.',
    sessions: [
      {
        code: '10.1', title: 'Arpeggios in box 1', genre: 'rock', piece: 'A rock ballad: Am, F, C, G',
        why: 'An arpeggio is just the chord played one note at a time.',
        steps: [
          {
            type: 'map', title: 'A minor arpeggio, frets 4–8', key: 'A', scale: 'arp_min', window: [4, 8], bpm: 80,
            do: ['A, C, E everywhere between frets 4 and 8. These are the safe notes over Am.'],
          },
          {
            type: 'map', title: 'F major arpeggio, frets 4–8', key: 'F', scale: 'arp_maj', window: [4, 8], bpm: 80,
            do: ['F, A, C in the same area. Notice A and C are shared with Am.'],
          },
          {
            type: 'jam', title: 'Land on chord tones', key: 'A', prog: '1m ♭6 ♭3 ♭7', name: 'Am, F, C, G', family: 'triadTop', zone: 6, scale: 'minpent', box: 1, bpm: 76, groove: 'ballad', pedal: true,
            do: ['Solo in box 1. When the chord changes, land on one of its coloured dots.'],
          },
        ],
      },
      {
        code: '10.2', title: 'Chord-tone solo', genre: 'rock', piece: 'A melodic solo over D, A, Bm, G',
        why: 'Melodies that follow the chords sound composed, not noodled.',
        steps: [
          {
            type: 'learn', title: 'The chords', key: 'D', family: 'triadTop', zone: 7, chords: ['1', '5', '6m', '4'],
            do: ['D, A, Bm, G as triads near fret 7.'],
          },
          {
            type: 'jam', title: 'Solo on chord tones', loop: 'ballad', key: 'D', zone: 7, window: [7, 10], scale: 'major', pedal: true,
            do: ['D major scale, frets 7 to 10. Land on a chord tone at each change, and on the 3rd when you can.'],
          },
          {
            type: 'write', title: 'Write a phrase', what: 'phrase', key: 'D', scale: 'majpent', box: 1,
            do: ['Write a four-note phrase that ends on a chord tone. Play it back to check.'],
          },
        ],
      },
      {
        code: '10.3', title: 'Jazz chord tones', genre: 'jazz', piece: 'Arpeggios over the ii–V–I',
        why: 'Jazz solos are built on arpeggios that change with every chord.', check: true,
        steps: [
          {
            type: 'map', title: 'Dm7 arpeggio, frets 7–10', key: 'D', scale: 'arp_m7', window: [7, 10], bpm: 80,
            do: ['D, F, A, C.'],
          },
          {
            type: 'map', title: 'G7 arpeggio, frets 7–10', key: 'G', scale: 'arp_7', window: [7, 10], bpm: 80,
            do: ['G, B, D, F. B is the note that pulls to C.'],
          },
          {
            type: 'jam', title: 'Solo with arpeggios', loop: 'ii-V-I', key: 'C', window: [7, 10], pedal: true,
            do: ['Play each chord’s coloured dots while it lasts. Start simple: two notes per bar.'],
          },
        ],
      },
    ],
  },
  {
    fret: 11, title: 'Drop-2 and double stops', genres: ['jazz', 'soul'],
    goal: 'Four-note jazz chords on the top strings, and soul-blues double stops.',
    check: 'A ii–V–I with drop-2 voicings, and a double-stop lick over a 1–4 groove.',
    sessions: [
      {
        code: '11.1', title: 'Drop-2 chords', genre: 'jazz', piece: 'ii–V–I in C, top four strings',
        why: 'Four notes, all on the top strings: the classic jazz-guitar sound.',
        steps: [
          {
            type: 'learn', title: 'Cmaj7, up the neck', key: 'C', family: 'drop2', positionsOf: '1maj7',
            do: ['Cmaj7 in four shapes on the top four strings. Each puts a different note on the bottom.'],
          },
          {
            type: 'learn', title: 'Dm7, G7, Cmaj7 near fret 8', key: 'C', family: 'drop2', zone: 8, chords: ['2m7', '5⁷', '1maj7'],
            do: ['Move each finger the shortest way to the next chord.'],
          },
          {
            type: 'play', title: 'Comp the ii–V–I', key: 'C', prog: '2m7 5⁷ 1maj7 1maj7', name: 'ii–V–I in C', family: 'drop2', zones: [8, 4], bpm: 104, groove: 'swing',
            do: ['Two places on the neck: near fret 8, then near fret 4.'],
          },
        ],
      },
      {
        code: '11.2', title: 'Double stops', genre: 'soul', piece: 'Soul sixths over A and D',
        why: 'Two notes a 6th apart: the sound of soul and Southern blues guitar.',
        steps: [
          {
            type: 'riff', title: 'Sixths', riff: 'sixths',
            do: ['3rd and 1st strings together; mute the 2nd string with a pick-hand finger.', 'Slide into the first pair from a fret below.'],
          },
          {
            type: 'jam', title: 'Play sixths over the groove', loop: 'soul', key: 'A', box: 1, scale: 'majpent', pedal: true,
            do: ['A for two bars, D for two. Play the sixths lick, then make your own.'],
          },
          joy('soul'),
        ],
      },
      {
        code: '11.3', title: 'Comp and solo', genre: 'jazz', piece: 'Your jazz blues, on the loop pedal',
        why: 'Record your own comping, then solo over it.', check: true,
        steps: [
          {
            type: 'play', title: 'Comp the jazz blues', key: 'F', prog: JAZZ_BLUES, name: 'Jazz blues in F', family: 'shell', zone: 6, bpm: 112, groove: 'swing',
            do: ['Shells or drop-2s, your choice. Keep it light.'],
          },
          {
            type: 'jam', title: 'Loop it and solo', loop: 'jazzBlues', key: 'F', window: [5, 9], pedal: true, band: { comp: false },
            do: ['Record one chorus of comping, then solo over it using guide tones and arpeggios.'],
          },
          joy('jazzBlues'),
        ],
      },
    ],
  },
  {
    fret: 12, title: 'Your piece', genres: ['rock', 'metal', 'blues', 'jazz'],
    goal: 'Put it together: your own progression, your favourite shapes, your solo.',
    check: 'You’ve looped your progression and recorded a solo over it.',
    sessions: [
      {
        code: '12.1', title: 'Write a progression', genre: 'any', piece: 'Your own chord loop',
        why: 'Pick a genre, pick shapes, write four to eight bars.',
        steps: [
          {
            type: 'write', title: 'Write your piece', what: 'chart', song: true,
            do: ['Choose a key, a feel and a shape family (power chords for metal, triads for rock, shells for jazz).', 'Write a verse and maybe a chorus as numbers, one per bar. Save it as your piece.'],
          },
          {
            type: 'play', title: 'Play it with the band', source: 'chart', zone: 6,
            do: ['The band plays your piece. Play the chords with the shapes you chose.'],
          },
        ],
      },
      {
        code: '12.2', title: 'Shape it', genre: 'any', piece: 'Your piece, in two places on the neck',
        why: 'Play the same piece in two zones, and pick the voicings you like best.',
        steps: [
          {
            type: 'learn', title: 'Your chords', source: 'chart', zone: 6,
            do: ['Each chord in your piece, with the shapes you chose.'],
          },
          {
            type: 'play', title: 'Two zones', source: 'chart', zones: [5, 10],
            do: ['One round low, one round high. Which do you like better?'],
          },
          {
            type: 'write', title: 'A note to yourself', what: 'note', prompt: 'Which zone and shapes do you want to keep?',
            do: ['Write down the version you liked.'],
          },
        ],
      },
      {
        code: '12.3', title: 'Loop it, solo it', genre: 'any', piece: 'Your piece, your loop, your solo',
        why: 'Record your loop, solo over it, and record a take.', check: true,
        steps: [
          {
            type: 'jam', title: 'Loop and solo', source: 'chart', scale: 'minpent', box: 1, pedal: true, band: { comp: false },
            do: ['Record your piece on the loop pedal, then solo. Change the scale in the Neck tool if your piece is major.', 'Record a take on your phone when it feels good.'],
          },
          joy(null, { do: ['You’ve gone all the way up the neck. Play anything you love.'] }),
        ],
      },
    ],
  },
];

export const SESSIONS = UNITS.flatMap((u) => u.sessions.map((s) => ({ ...s, fret: u.fret, unit: u })));
export const byCode = (code) => SESSIONS.find((s) => s.code === code) || null;
export function nextCode(code) {
  const i = SESSIONS.findIndex((s) => s.code === code);
  return i >= 0 && i < SESSIONS.length - 1 ? SESSIONS[i + 1].code : null;
}
export const STEP_LABEL = { learn: 'Learn the shapes', riff: 'Riff', play: 'Play along', jam: 'Solo', map: 'Scale map', call: 'Drill', find: 'Find the notes', write: 'Write', free: 'Free play' };
