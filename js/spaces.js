// Spaces: places to play, not scripts. Each one sets up the same playground with a key, chords that
// belong together, a scale that fits them, a family of chord shapes, and songs that use the same sound.
// Each space adds one new thing. Stay as long as you like; the home screen suggests where to go next.
import { BLUES, SLOW_BLUES, JAZZ_BLUES } from './songs.js';

// Chords that belong together (the pads).
const MAJ = ['1', '2m', '3m', '4', '5', '6m'];
const MIN = ['1m', '♭3', '4m', '5m', '♭6', '♭7'];
const ROCK = ['1', '♭3', '4', '5', '♭6', '♭7'];
const DOR = ['1m', '2m', '♭3', '4', '5m', '♭7'];
const DOR7 = ['1m7', '2m7', '♭3maj7', '4⁷', '5m7', '♭7maj7'];
const MIXO = ['1', '2m', '4', '5m', '6m', '♭7'];
const BLUES3 = ['1⁷', '4⁷', '5⁷'];
const JAZZ_MAJ = ['1maj7', '2m7', '3m7', '4maj7', '5⁷', '6m7'];
const JAZZ_MIN = ['1m7', '2m7b5', '♭3maj7', '4m7', '5⁷', '♭6maj7', '♭7⁷'];

// Songs that suit each sound.
const ROCK_SONGS = ['wildthing', 'teenspirit', 'gloria', 'tcob', 'twistshout', 'labamba', 'freebird', 'johnnyb', 'louie', 'fortunateson', 'rocknroll'];
const MINOR_SONGS = ['stairway', 'zombie', 'freeworld', 'watchtower', 'layla', 'sultans', 'comfortably', 'hotel', 'blackmagic', 'sunshine', 'simpleman', 'losingreligion'];
const BLUES_SONGS = ['sweetchicago', 'pridejoy', 'accuse', 'hideaway', 'dustbroom', 'crossroads', 'keyhighway', 'mustang', 'johnnyb', 'tush', 'greenonions', 'rocknroll'];
const SLOW_SONGS = ['redhouse', 'texasflood', 'skycrying'];
const MAJOR_SONGS = ['withorwithout', 'letitbe', 'dontstop', 'everybreath', 'nowoman', 'knockin', 'wonderful', 'standbyme', 'wishyou', 'learnfly', 'purplerain', 'imagine', 'wonderwall', 'boulevard', 'riptide', 'countryroads', 'imyours', 'someonelike'];
const SUNNY_SONGS = ['sweethome', 'browneyed', 'mygirl', 'wagon', 'badmoon', 'rain', 'twistshout', 'labamba', 'getiton', 'standbyme', 'knockin', 'goodriddance', 'countryroads'];
const DORIAN_SONGS = ['oye', 'evilways', 'moondance', 'lightmyfire', 'getlucky', 'uptown', 'chameleon', 'maryjane', 'horse', 'superstition', 'breathe', 'goodtimes'];
const MIXO_SONGS = ['sympathy', 'firemountain', 'franklin', 'heyjude', 'sweetchild', 'gloria', 'tcob', 'louie', 'sweethome', 'fortunateson'];
const JAZZ_SONGS = ['flyme', 'allofme', 'ipanema', 'autumn', 'bluebossa', 'sowhat', 'cantaloupe', 'moondance', 'satindoll', 'atrain'];

export const STAGES = {
  1: 'Power chords and box 1',
  2: 'The blues',
  3: 'Triads up top',
  4: 'Pentatonic up the neck',
  5: 'Jazz shells',
  6: 'Dorian and funk',
  7: 'Mixolydian and colour chords',
  8: 'The whole neck',
  9: 'Seven-note scales',
  10: 'Playing the changes',
  11: 'Drop-2 and soul chords',
  12: 'Your own music',
};

export const SPACES = [
  // ---------------------------------------------------------------- 1
  {
    id: 'power-a', stage: 1, style: 'rock', title: 'Power chords in A',
    new: 'Power chords with the root on the 6th or 5th string, and box 1 of the minor pentatonic.',
    why: 'Two fingers, any fret: the power chord is the shape you’ll move most. With roots on both the 6th and 5th strings, the next chord is never more than a fret or two away. Box 1 of the minor pentatonic sits right on top of these shapes, so your solos start where your chords are.',
    key: 'A', loop: '1 ♭7 4 1', palette: ROCK, family: 'power', zone: 5, scale: 'minpent', area: { box: 1 }, mode: 'trade', groove: 'rock', bpm: 100,
    songs: ROCK_SONGS, ideas: ['Play a chord, then answer it with two notes from the box.', 'Find every A between frets 3 and 9.'],
  },
  {
    id: 'minor-a', stage: 1, style: 'rock', title: 'Minor rock in A',
    new: 'A minor key: these chords all live in A minor, so any order sounds right.',
    why: 'In a minor key the home chord is minor. The pads hold the chords that belong to A minor, and you can play them in any order. The minor pentatonic covers every one of them, which is why it’s the first scale most rock players learn.',
    key: 'A', minor: true, loop: '1m ♭7 ♭6 ♭7', palette: MIN, family: 'power', zone: 5, scale: 'minpent', area: { box: 1 }, mode: 'trade', groove: 'rock', bpm: 92,
    songs: MINOR_SONGS, ideas: ['Tap Shuffle and play the new order.'],
  },
  {
    id: 'power-e', stage: 1, style: 'rock', title: 'Down by the nut, in E',
    new: 'The same shapes and the same box in E, down by the nut where open strings join in.',
    why: 'Everything you played in A works in E: the whole pattern slides down to the nut, and the open strings become part of the box. That’s how the neck works. Learn a shape once and it works in every key.',
    key: 'E', minor: true, loop: '1m ♭6 ♭7 1m', palette: MIN, family: 'power', zone: 2, scale: 'minpent', area: { box: 1, minFret: 0 }, mode: 'trade', groove: 'rock', bpm: 108,
    songs: ['zombie', 'freeworld', 'heyjoe', 'watchtower', 'gloria'],
  },
  {
    id: 'metal-e', stage: 1, style: 'metal', title: 'Metal in E',
    new: 'Chugging power chords and natural minor.',
    why: 'Metal lives on the low E string: palm-muted chugs on the open string, power chords for the accents, and natural minor or Phrygian for the riffs and solos.',
    key: 'E', minor: true, loop: '1m ♭6 ♭7 1m', palette: MIN, family: 'power', zone: 2, scale: 'minor', area: { box: 1, minFret: 0 }, mode: 'trade', groove: 'metal', bpm: 112,
    songs: [],
  },
  // ---------------------------------------------------------------- 2
  {
    id: 'shuffle-a', stage: 2, style: 'blues', title: '12-bar shuffle',
    new: 'The 12-bar blues: boogie shapes to play, the blues scale to solo with.',
    why: 'Twelve bars, three chords: the 1, the 4 and the 5, each with a bluesy 7th. The boogie shape (root and 5th, with a reach up to the 6th) is the classic shuffle rhythm. Over it, the blues scale: the minor pentatonic plus one passing note.',
    key: 'A', loop: BLUES, palette: BLUES3, family: 'boogie', zone: 5, scale: 'blues', area: { box: 1 }, mode: 'trade', groove: 'shuffle', bpm: 88,
    songs: BLUES_SONGS, ideas: ['Count the bars: the 4 chord comes in bar 2 and bar 5.'],
  },
  {
    id: 'shells-g', stage: 2, style: 'blues', title: 'Shell chords',
    new: 'Shells: just the root, 3rd and 7th. Small chords that leave room for everyone else.',
    why: 'A shell is three notes, the root, the 3rd and the 7th, which say exactly what the chord is. Blues and jazz players use them because they leave space for the bass and the soloist, so they don’t drown out other instruments.',
    key: 'G', loop: BLUES, palette: BLUES3, family: 'shell', zone: 4, scale: 'minpent', area: { box: 1 }, mode: 'trade', groove: 'shuffle', bpm: 96,
    songs: [...SLOW_SONGS, 'sweetchicago', 'pridejoy', 'keyhighway'],
  },
  {
    id: 'slow-blues', stage: 2, style: 'blues', title: 'Slow blues and blue notes',
    new: 'Bend the ▲ notes up toward each chord’s 3rd.',
    why: 'Over a major or 7th chord, the minor pentatonic’s ♭3 rubs against the chord’s 3rd. Blues players don’t avoid it: they bend it up a little, toward the 3rd. The ▲ marks show where. Slow blues gives you time to hear it.',
    key: 'A', loop: SLOW_BLUES, palette: ['1⁷', '4⁹', '5⁹'], family: 'compact', zone: 5, scale: 'minpent', area: { box: 1 }, mode: 'solo', groove: 'slow', bpm: 60,
    songs: SLOW_SONGS, ideas: ['Bend a ▲ note just a little and hear it lock onto the chord.', 'Play one note per bar and give it vibrato.'],
  },
  {
    id: 'minor-blues', stage: 2, style: 'blues', title: 'Minor blues',
    new: 'Minor 7th chords: a darker, smoother blues.',
    why: 'Swap the 1 and 4 chords for minor 7ths and the blues turns dark and smooth: the sound of B.B. King’s “The Thrill Is Gone”. The minor pentatonic fits the minor chords perfectly; near the end, the ♭6 and 5 chords add tension.',
    key: 'A', minor: true, loop: '1m7 1m7 1m7 1m7 | 4m7 4m7 1m7 1m7 | ♭6maj7 5⁷ 1m7 1m7', palette: ['1m7', '4m7', '5⁷', '♭6maj7'], family: 'shell', zone: 5, scale: 'minpent', area: { box: 1 }, mode: 'solo', groove: 'slow', bpm: 76,
    songs: ['thrillgone', 'blackmagic'],
  },
  // ---------------------------------------------------------------- 3
  {
    id: 'triads-top', stage: 3, style: 'rock', title: 'Triads on the top strings',
    new: 'Three-note chords on the top three strings: bright, small and easy to move.',
    why: 'A triad is the three notes of a chord: root, 3rd and 5th. On the top three strings they’re small and bright, they cut through without filling up the band, and every chord has three of them up the neck.',
    key: 'D', loop: '1 5 6m 4', palette: MAJ, family: 'triadTop', zone: 7, scale: 'majpent', area: { box: 1 }, mode: 'trade', groove: 'rock', bpm: 96,
    songs: MAJOR_SONGS,
  },
  {
    id: 'triads-climb', stage: 3, style: 'rock', title: 'Triads up the neck',
    new: 'Each triad has three shapes. Climb through them each time round.',
    why: 'Every triad comes in three shapes, with the root, the 3rd or the 5th on the bottom. Together they cover the neck. Here the shapes move up each time round: follow the outline of the next shape.',
    key: 'G', loop: '1 6m 4 5', palette: MAJ, family: 'triadTop', zone: 3, scale: 'majpent', area: { box: 1 }, mode: 'chords', climb: true, groove: 'rock', bpm: 92,
    songs: MAJOR_SONGS,
  },
  {
    id: 'majpent', stage: 3, style: 'soul', title: 'Major pentatonic',
    new: 'The bright, sweet scale for major songs.',
    why: 'The major pentatonic is the minor pentatonic’s sunny twin: the same five shapes, started three frets lower. It’s the sound of country, Southern rock and soul solos over major chords.',
    key: 'D', loop: '1 4 1 5', palette: MAJ, family: 'triadTop', zone: 7, scale: 'majpent', area: { box: 1 }, mode: 'solo', groove: 'rock', bpm: 112,
    songs: SUNNY_SONGS,
  },
  // ---------------------------------------------------------------- 4
  {
    id: 'box2', stage: 4, style: 'rock', title: 'Box 2',
    new: 'Box 2 of the minor pentatonic: the next shape up from box 1.',
    why: 'Box 2 starts where box 1 ends. Slide between them and the scale stops being a box and becomes a road up the neck.',
    key: 'A', minor: true, loop: '1m ♭7 ♭6 ♭7', palette: MIN, family: 'triadTop', zone: 8, scale: 'minpent', area: { box: 2 }, mode: 'solo', groove: 'rock', bpm: 92,
    songs: MINOR_SONGS, ideas: ['Start a phrase in box 1 and finish it in box 2.'],
  },
  {
    id: 'box3', stage: 4, style: 'rock', title: 'Box 3',
    new: 'Box 3, in E minor, right in the middle of the neck.',
    why: 'Each box starts on the next note of the scale. Box 3 in E minor sits around fret 5 to 8, the same frets as box 1 in A: the same part of the neck, a different key.',
    key: 'E', minor: true, loop: '1m ♭6 ♭7 1m', palette: MIN, family: 'triadTop', zone: 7, scale: 'minpent', area: { box: 3 }, mode: 'solo', groove: 'rock', bpm: 100,
    songs: MINOR_SONGS,
  },
  {
    id: 'major-boxes', stage: 4, style: 'rock', title: 'Major pentatonic up the neck',
    new: 'The major pentatonic in other boxes: same five shapes, different home notes.',
    why: 'Major and minor pentatonic share the same five shapes; only the home note changes. Box 2 of C major pentatonic is box 3 of A minor pentatonic, so everything you’ve learned counts twice.',
    key: 'C', loop: '1 5 6m 4', palette: MAJ, family: 'triadTop', zone: 8, scale: 'majpent', area: { box: 2 }, mode: 'solo', groove: 'rock', bpm: 96,
    songs: MAJOR_SONGS,
  },
  // ---------------------------------------------------------------- 5
  {
    id: 'two-five-one', stage: 5, style: 'jazz', title: 'The ii–V–I',
    new: 'Jazz’s most common move, with shell chords.',
    why: 'The ii–V–I is a minor 7, a dominant 7, and home to a major 7. With shells, each change moves one or two fingers by a fret. The major scale of the key fits all three chords.',
    key: 'C', loop: '2m7 5⁷ 1maj7 1maj7', palette: JAZZ_MAJ, family: 'shell', zone: 7, scale: 'major', area: { box: 1 }, mode: 'trade', groove: 'swing', bpm: 112,
    songs: ['flyme', 'allofme', 'ipanema'],
  },
  {
    id: 'minor-two-five', stage: 5, style: 'jazz', title: 'Minor ii–V–i',
    new: 'Half-diminished, dominant, minor: the minor-key version.',
    why: 'In a minor key the 5 chord is usually a 7th with a major 3rd: E7 in A minor. Natural minor fits the other chords and gives a bluesy rub over E7. Harmonic minor is the scale with E7’s 3rd in it: try it from the Scale menu.',
    key: 'A', minor: true, loop: '2m7b5 5⁷ 1m7 1m7', palette: JAZZ_MIN, family: 'shell', zone: 5, scale: 'minor', area: { box: 1 }, mode: 'trade', groove: 'swing', bpm: 104,
    songs: ['autumn', 'bluebossa', 'stillblues', 'smooth', 'sunny'],
  },
  {
    id: 'jazz-blues', stage: 5, style: 'jazz', title: 'Jazz blues',
    new: 'A 12-bar with extra ii–V moves leading into the chords.',
    why: 'A jazz blues keeps the 12-bar shape but adds moves that lead into each chord. Shells make the busy changes easy, and the scale follows each chord so you can hear every change.',
    key: 'F', loop: JAZZ_BLUES, palette: ['1⁷', '4⁷', '5m7', '6⁷', '2m7', '5⁷'], family: 'shell', zone: 6, scale: 'blues', follow: true, area: { center: 7 }, mode: 'trade', groove: 'swing', bpm: 120,
    songs: ['mrpc'],
  },
  // ---------------------------------------------------------------- 6
  {
    id: 'dorian', stage: 6, style: 'funk', title: 'Dorian vamps',
    new: 'Dorian: the minor scale with a bright 6th, for minor grooves.',
    why: 'Dorian is minor with a raised 6th. Over a minor chord moving to a major 4 chord, that 6th is the 4 chord’s 3rd, which is why it sounds so right. Santana, funk and modal jazz all live here.',
    key: 'A', minor: true, loop: '1m7 4⁷', palette: DOR7, family: 'triadMid', zone: 7, scale: 'dorian', area: { box: 1 }, mode: 'solo', groove: 'funk', bpm: 96,
    songs: DORIAN_SONGS, ideas: ['Lean on the 6th when the chord changes to the 4.'],
  },
  {
    id: 'triads-mid', stage: 6, style: 'funk', title: 'Triads on the middle strings',
    new: 'Triads on the 4th, 3rd and 2nd strings: warmer, and right under your solo box.',
    why: 'Move the triads down a string set and they get warmer and rounder. They sit right under the scale box, so you can slide between chords and lines without moving your hand.',
    key: 'E', minor: true, loop: '1m 4', palette: DOR, family: 'triadMid', zone: 7, scale: 'dorian', area: { box: 1 }, mode: 'trade', groove: 'funk', bpm: 100,
    songs: ['horse', 'getlucky', 'maryjane', 'oye', 'evilways'],
  },
  {
    id: 'funk-colour', stage: 6, style: 'funk', title: '9ths and 13ths',
    new: 'Four-note colour chords with the funk sound.',
    why: 'Add a 9th or a 13th to a 7th chord and you get the funk sound. These compact shapes sit on the middle strings: short, muted stabs make them groove.',
    key: 'E', loop: '1⁹ 1⁹ 4¹³ 4¹³', palette: ['1⁹', '4¹³', '5⁹'], family: 'compact', zone: 7, scale: 'minpent', area: { center: 8 }, mode: 'trade', groove: 'funk', bpm: 100,
    songs: ['funkymusic', 'chameleon', 'uptown', 'superstition'], ideas: ['Play only on the “and” of each beat.'],
  },
  {
    id: 'phrygian', stage: 6, style: 'metal', title: 'Phrygian',
    new: 'The dark ♭2 of metal.',
    why: 'Phrygian is natural minor with a ♭2. One fret above the root, that note is what makes metal riffs sound menacing.',
    key: 'E', minor: true, loop: '1m 1m ♭2 1m', palette: ['1m', '♭2', '♭3', '4m', '♭6', '♭7m'], family: 'power', zone: 2, scale: 'phrygian', area: { box: 1, minFret: 0 }, mode: 'trade', groove: 'metal', bpm: 116,
    songs: [],
  },
  // ---------------------------------------------------------------- 7
  {
    id: 'mixolydian', stage: 7, style: 'rock', title: 'Mixolydian',
    new: 'The major scale with a ♭7: the sound of classic rock jams.',
    why: 'Mixolydian is the major scale with a ♭7. It fits the classic rock move from the 1 chord down to the ♭7 and the 4, and it’s the sound of the Grateful Dead, the Allman Brothers and countless jams.',
    key: 'A', loop: '1 ♭7 4 1', palette: MIXO, family: 'triadTop', zone: 7, scale: 'mixolydian', area: { box: 1 }, mode: 'solo', groove: 'rock', bpm: 108,
    songs: MIXO_SONGS,
  },
  {
    id: 'seven-sharp-nine', stage: 7, style: 'rock', title: 'The 7♯9',
    new: 'The Hendrix chord: major and minor at once.',
    why: 'The 7♯9 has both a major 3rd and a minor 3rd in it, so it’s major and minor at the same time. That clash is the Hendrix sound, and the minor pentatonic fits it perfectly.',
    key: 'E', loop: '1⁷♯⁹ 1⁷♯⁹ 4⁹ 4⁹', palette: ['1⁷♯⁹', '4⁹', '5⁹'], family: 'compact', zone: 7, scale: 'minpent', area: { center: 8 }, mode: 'trade', groove: 'rock', bpm: 96,
    songs: ['heyjoe', 'funkymusic'],
  },
  // ---------------------------------------------------------------- 8
  {
    id: 'boxes45', stage: 8, style: 'rock', title: 'Boxes 4 and 5',
    new: 'The last two shapes of the minor pentatonic.',
    why: 'Boxes 4 and 5 fill the gap between box 3 and box 1 an octave up. Once you have them, you can play the minor pentatonic anywhere on the neck.',
    key: 'E', minor: true, loop: '1m ♭6 ♭7 1m', palette: MIN, family: 'triadTop', zone: 9, scale: 'minpent', area: { box: 4 }, mode: 'solo', groove: 'rock', bpm: 100,
    songs: MINOR_SONGS, ideas: ['Use the arrows by the Scale menu to step through all five boxes.'],
  },
  {
    id: 'whole-neck', stage: 8, style: 'blues', title: 'The whole neck',
    new: 'All five boxes at once: the whole neck is one scale.',
    why: 'Five boxes, one scale. Played together they cover the neck, and the pattern repeats every 12 frets. Pick a string pair and travel up the neck on it.',
    key: 'G', loop: SLOW_BLUES, palette: ['1⁷', '4⁹', '5⁹'], family: 'compact', zone: 5, scale: 'minpent', area: { neck: true }, mode: 'solo', groove: 'slow', bpm: 62,
    songs: [...SLOW_SONGS, 'crossroads', 'pridejoy'],
  },
  {
    id: 'maj-min-blues', stage: 8, style: 'blues', title: 'Major and minor pentatonic',
    new: 'Each chord gets its own pentatonic, as the chords change.',
    why: 'Blues players mix major pentatonic (sweet) and minor pentatonic (gritty). Here the scale follows each chord: each 7th chord gets its own major pentatonic, so you hear the sweet side of every change.',
    key: 'A', loop: BLUES, palette: BLUES3, family: 'shell', zone: 5, scale: 'majpent', follow: true, area: { box: 1 }, mode: 'solo', groove: 'shuffle', bpm: 92,
    songs: BLUES_SONGS,
  },
  // ---------------------------------------------------------------- 9
  {
    id: 'natural-minor', stage: 9, style: 'rock', title: 'Natural minor',
    new: 'The minor pentatonic plus two notes that make melodies sing.',
    why: 'Natural minor is the minor pentatonic plus the 2 and the ♭6. Those two notes make lines sing and fit chords like the ♭6 that the pentatonic only half covers.',
    key: 'A', minor: true, loop: '1m ♭6 ♭7 1m', palette: MIN, family: 'triadTop', zone: 8, scale: 'minor', area: { box: 1 }, mode: 'solo', groove: 'rock', bpm: 92,
    songs: ['stairway', 'sultans', 'hotel', 'zombie', 'comfortably', 'layla', 'blackmagic', 'smooth', 'stillblues'],
  },
  {
    id: 'major-scale', stage: 9, style: 'rock', title: 'The major scale',
    new: 'The major pentatonic plus the 4 and the 7.',
    why: 'Every chord in a major key comes from the major scale, so it fits all of them. Its two extra notes, the 4 and the 7, are the ones that fade over chords they rub against: play through them.',
    key: 'G', loop: '1 5 6m 4', palette: MAJ, family: 'triadTop', zone: 7, scale: 'major', area: { box: 1 }, mode: 'solo', groove: 'ballad', bpm: 80,
    songs: ['letitbe', 'wishyou', 'imagine', 'knockin', 'wonderful', 'everybreath', 'withorwithout', 'nowoman', 'learnfly', 'dontstop'],
  },
  {
    id: 'harmonic-minor', stage: 9, style: 'rock', title: 'Harmonic minor',
    new: 'Natural minor with a raised 7th, made for the 5 chord.',
    why: 'Raise natural minor’s 7th by a fret and you get harmonic minor, the scale with the 5 chord’s major 3rd in it. Over E7 in A minor it sounds dramatic and classical.',
    key: 'A', minor: true, loop: '1m ♭6 5⁷ 5⁷', palette: ['1m', '4m', '♭3', '♭6', '5⁷'], family: 'triadTop', zone: 7, scale: 'harmminor', area: { box: 1 }, mode: 'solo', groove: 'latin', bpm: 112,
    songs: ['smooth'],
  },
  {
    id: 'metal-harmonic', stage: 9, style: 'metal', title: 'Metal harmonic minor',
    new: 'Harmonic minor over a metal progression.',
    why: 'Metal borrows harmonic minor from classical music: the raised 7th leads hard back into the root, and the 5 chord turns major.',
    key: 'E', minor: true, loop: '1m ♭6 4m 5', palette: ['1m', '2m7b5', '4m', '5', '♭6'], family: 'power', zone: 2, scale: 'harmminor', area: { box: 1, minFret: 0 }, mode: 'trade', groove: 'metal', bpm: 100,
    songs: [],
  },
  // ---------------------------------------------------------------- 10
  {
    id: 'follow-blues', stage: 10, style: 'blues', title: 'Play the changes',
    new: 'The scale follows each chord, so you can land on its notes as it arrives.',
    why: 'Instead of one scale for the whole tune, the scale follows each chord. The coloured notes are the chord you’re on: land on them as the chords change and your solo will trace the progression.',
    key: 'E', loop: BLUES, palette: BLUES3, family: 'shell', zone: 7, scale: 'minpent', follow: true, area: { center: 8 }, mode: 'solo', groove: 'shuffle', bpm: 100,
    songs: BLUES_SONGS,
  },
  {
    id: 'follow-jazz', stage: 10, style: 'jazz', title: 'Standards',
    new: 'Jazz standards with the scale following each chord.',
    why: 'Standards move through several keys. With the scale following each chord, the box shifts as the chords change. Keep your hand in one area and watch the dots change under it.',
    key: 'C', loop: '6m7 2m7 5⁷ 1maj7 | 4maj7 7m7b5 3⁷ 6m7:2 6⁷:2', palette: ['1maj7', '2m7', '3⁷', '4maj7', '5⁷', '6m7', '6⁷', '7m7b5'], family: 'shell', zone: 5, scale: 'major', follow: true, area: { center: 7 }, mode: 'solo', groove: 'swing', bpm: 120,
    songs: JAZZ_SONGS,
  },
  {
    id: 'thirds', stage: 10, style: 'rock', title: 'Aim for the 3rds',
    new: 'Land on each chord’s blue dot, its 3rd, as the chord arrives.',
    why: 'The 3rd is the note that makes a chord major or minor, so landing on it makes your solo follow the chords. The blue dots show where each chord’s 3rd is in the box.',
    key: 'G', loop: '1 5 2m7 2m7 | 1 5 4 4', palette: ['1', '2m7', '3m', '4', '5', '6m'], family: 'triadTop', zone: 7, scale: 'majpent', area: { box: 1 }, mode: 'solo', groove: 'ballad', bpm: 72,
    songs: ['knockin', 'letitbe', 'wonderful', 'standbyme', 'wishyou', 'nowoman'], ideas: ['When the chord changes, play its blue dot first.'],
  },
  // ---------------------------------------------------------------- 11
  {
    id: 'drop2', stage: 11, style: 'jazz', title: 'Drop-2 chords',
    new: 'Four-note 7th chords on the top four strings.',
    why: 'Drop-2 chords are four-note 7th chords on the top four strings, with every note a different part of the chord. Jazz guitarists use them to play chords that move smoothly from one to the next.',
    key: 'C', loop: '2m7 5⁷ 1maj7 6m7', palette: JAZZ_MAJ, family: 'drop2', zone: 8, scale: 'major', follow: true, area: { center: 8 }, mode: 'trade', groove: 'swing', bpm: 110,
    songs: ['flyme', 'allofme', 'ipanema', 'autumn', 'moondance', 'sowhat'],
  },
  {
    id: 'soul-chords', stage: 11, style: 'soul', title: 'Soul chords',
    new: 'Major 7ths, minor 7ths and dominants in one smooth loop.',
    why: 'Soul and R&B love lush 7th chords that move by small steps. Drop-2 shapes keep those moves smooth, with the top note often staying put while the rest shift underneath.',
    key: 'F', minor: true, loop: '♭6maj7 5⁷ 1m7 ♭7m7:2 ♭3⁷:2', palette: ['1m7', '4m7', '5⁷', '♭6maj7', '♭7m7', '♭3⁷'], family: 'drop2', zone: 6, scale: 'minor', follow: true, area: { center: 7 }, mode: 'trade', groove: 'funk', bpm: 96,
    songs: ['twoofus', 'sunny', 'getiton', 'dockbay', 'mygirl'],
  },
  // ---------------------------------------------------------------- 12
  {
    id: 'make-loop', stage: 12, style: 'rock', title: 'Make your own loop',
    new: 'Every pad comes from the same key: make a loop, then play over it.',
    why: 'All the chords on the pads come from one key, so any order you make will sound like music. Tap a bar, then a chord, to build your own loop, or turn on “New order each time round” and let the app surprise you.',
    key: 'A', loop: '1 4 6m 5', palette: ['1', '2m', '3m', '4', '5', '6m', '♭7'], family: 'triadTop', zone: 7, scale: 'majpent', area: { box: 1 }, mode: 'trade', groove: 'rock', bpm: 100,
    songs: [],
  },
  {
    id: 'mystery', stage: 12, style: 'rock', title: 'Mystery key',
    new: 'Find the home note by ear before you look.',
    why: 'The band plays in a key the app keeps hidden. Find the home note by ear (the one that sounds like the end of a sentence), then the scale. Press Show me to check. A new key every time you open it.',
    key: 'A', loop: '1 ♭7 4 1', palette: ROCK, family: 'triadTop', zone: 7, scale: 'minpent', area: { box: 1 }, mode: 'solo', groove: 'rock', bpm: 96, mystery: true,
    songs: [],
  },
  {
    id: 'pedal', stage: 12, style: 'rock', title: 'Your loop pedal',
    new: 'Record your chords on your loop pedal, then solo over them.',
    why: 'The app counts you in and plays drums while you record the chords on your pedal. Then it shows the scale and the chord notes over your own loop. If you drift, press Tap on 1 on the first beat of your loop.',
    key: 'A', minor: true, loop: '1m ♭7 ♭6 ♭7', palette: MIN, family: 'triadTop', zone: 7, scale: 'minpent', area: { box: 1 }, mode: 'solo', groove: 'rock', bpm: 90, pedal: true,
    songs: MINOR_SONGS,
  },
];

// The loops the mystery space picks from.
export const MYSTERY_LOOPS = [
  { loop: '1 ♭7 4 1', minor: false, scale: 'minpent', palette: ROCK },
  { loop: '1m ♭7 ♭6 ♭7', minor: true, scale: 'minpent', palette: MIN },
  { loop: '1 5 6m 4', minor: false, scale: 'majpent', palette: MAJ },
  { loop: '1m7 4⁷', minor: true, scale: 'dorian', palette: DOR },
  { loop: BLUES, minor: false, scale: 'blues', palette: BLUES3, groove: 'shuffle' },
];

export const SPACE_BY_ID = Object.fromEntries(SPACES.map((s) => [s.id, s]));
