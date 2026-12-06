// Progressions, backing loops, and original riffs and licks (tab), used by sessions and tools.

export const BLUES = '1⁷ 4⁷ 1⁷ 1⁷ | 4⁷ 4⁷ 1⁷ 1⁷ | 5⁷ 4⁷ 1⁷ 5⁷';
export const BLUES_PLAIN = '1 4 1 1 | 4 4 1 1 | 5 4 1 5';
export const JAZZ_BLUES = '1⁷ 4⁷ 1⁷ 5m7:2 1⁷:2 | 4⁷ 4⁷ 1⁷ 6⁷ | 2m7 5⁷ 1⁷:2 6⁷:2 2m7:2 5⁷:2';
export const COLOUR_BLUES = '1⁹ 4¹³ 1⁹ 1⁹ | 4¹³ 4¹³ 1⁹ 1⁹ | 5¹³ 4¹³ 1⁹ 5¹³';
export const SLOW_BLUES = '1⁷ 4⁹ 1⁷ 1⁷ | 4⁹ 4⁹ 1⁷ 1⁷ | 5⁹ 4⁹ 1⁷ 5⁹';

export const GENRES = { rock: 'Rock', metal: 'Metal', blues: 'Blues', jazz: 'Jazz', funk: 'Funk', soul: 'Soul', any: 'Any' };

// Backing loops for jams and play-alongs.
export const LOOPS = [
  { id: 'rockA', genre: 'rock', zone: 5, title: 'Rock in A: 1–♭7–4–1', prog: '1 ♭7 4 1', key: 'A', bpm: 96, groove: 'rock', family: 'power', scale: 'minpent' },
  { id: 'southern', genre: 'rock', zone: 7, title: 'Southern rock: 1–5–4', prog: '1 5 4 4', key: 'D', bpm: 92, groove: 'rock', family: 'triadTop', scale: 'majpent' },
  { id: 'minorRock', minor: true, genre: 'rock', title: 'Minor rock: 1m–♭7–♭6–♭7', prog: '1m ♭7 ♭6 ♭7', key: 'A', bpm: 88, groove: 'rock', family: 'power', scale: 'minpent' },
  { id: 'ballad', genre: 'rock', zone: 7, title: 'Rock ballad: 1–5–6m–4', prog: '1 5 6m 4', key: 'D', bpm: 72, groove: 'ballad', family: 'triadTop', scale: 'majpent' },
  { id: 'metalE', minor: true, genre: 'metal', zone: 3, title: 'Metal in E: 1m–♭6–♭7–1m', prog: '1m ♭6 ♭7 1m', key: 'E', bpm: 112, groove: 'metal', family: 'power', scale: 'minor' },
  { id: 'phrygian', minor: true, genre: 'metal', zone: 3, title: 'Phrygian chug: 1m–♭2', prog: '1m 1m ♭2 1m', key: 'E', bpm: 116, groove: 'metal', family: 'power', scale: 'phrygian' },
  { id: 'harmonic', minor: true, genre: 'metal', zone: 3, title: 'Harmonic minor: 1m–♭6–♭7–5', prog: '1m ♭6 ♭7 5', key: 'E', bpm: 100, groove: 'metal', family: 'power', scale: 'harmminor' },
  { id: 'shuffleA', genre: 'blues', title: '12-bar shuffle in A', prog: BLUES, key: 'A', bpm: 88, groove: 'shuffle', family: 'shell', scale: 'blues' },
  { id: 'slowA', genre: 'blues', title: 'Slow blues in A', prog: SLOW_BLUES, key: 'A', bpm: 58, groove: 'slow', family: 'compact', scale: 'minpent' },
  { id: 'colourE', genre: 'blues', zone: 7, title: '12-bar in E with 9ths and 13ths', prog: COLOUR_BLUES, key: 'E', bpm: 84, groove: 'shuffle', family: 'compact', scale: 'blues' },
  { id: 'minorBlues', minor: true, genre: 'blues', title: 'Minor blues in A', prog: '1m7 4m7 1m7 1m7 | 4m7 4m7 1m7 1m7 | ♭6⁷ 5⁷ 1m7 5⁷', key: 'A', bpm: 76, groove: 'slow', family: 'shell', scale: 'minpent' },
  { id: 'ii-V-I', genre: 'jazz', title: 'ii–V–I in C', prog: '2m7 5⁷ 1maj7 1maj7', key: 'C', bpm: 112, groove: 'swing', family: 'shell', scale: 'major' },
  { id: 'jazzBlues', genre: 'jazz', title: 'Jazz blues in F', prog: JAZZ_BLUES, key: 'F', bpm: 120, groove: 'swing', family: 'shell', scale: 'blues' },
  { id: 'minorii', genre: 'jazz', title: 'Minor ii–V–i in A', prog: '2m7b5 5⁷ 1m7 1m7', key: 'A', minor: true, bpm: 104, groove: 'swing', family: 'shell', scale: 'harmminor' },
  { id: 'dorian', minor: true, genre: 'funk', zone: 7, title: 'Dorian vamp: 1m7–4⁷', prog: '1m7 4⁷', key: 'A', bpm: 96, groove: 'funk', family: 'triadMid', scale: 'dorian' },
  { id: 'e9', genre: 'funk', zone: 7, title: 'One-chord funk: E9', prog: '1⁹', key: 'E', bpm: 100, groove: 'funk', family: 'compact', scale: 'minpent' },
  { id: 'soul', genre: 'soul', zone: 6, title: 'Soul groove: 1–4', prog: '1 1 4 4', key: 'A', bpm: 84, groove: 'ballad', family: 'triadTop', scale: 'majpent' },
];

// Well-known songs: the chords of their main parts only, for jamming. The band and its parts are the app's own.
// Minor-key songs count from the minor chord (1m). Play any of them in any key.
export const SONGS = [
  { id: "heyjoe", title: "Hey Joe", artist: "Jimi Hendrix", genre: "rock", key: "E", bpm: 86, groove: "rock", family: "triadTop", scale: "minpent", parts: [{ name: "Verse", prog: "♭6:2 ♭3:2 ♭7:2 4:2 | 1 1" }] },
  { id: "watchtower", title: "All Along the Watchtower", artist: "Jimi Hendrix", genre: "rock", key: "C♯", minor: true, bpm: 113, groove: "rock", family: "power", scale: "minpent", parts: [{ name: "Verse", prog: "1m:2 ♭7:2 ♭6:2 ♭7:2" }] },
  { id: "stairway", title: "Stairway to Heaven (guitar solo)", artist: "Led Zeppelin", genre: "rock", key: "A", minor: true, bpm: 98, groove: "rock", family: "power", scale: "minpent", parts: [{ name: "Solo", prog: "1m:2 ♭7:2 ♭6" }] },
  { id: "freebird", title: "Free Bird (outro solo)", artist: "Lynyrd Skynyrd", genre: "rock", key: "G", bpm: 148, groove: "rock", family: "power", scale: "minpent", parts: [{ name: "Outro", prog: "1 ♭3 4 4" }] },
  { id: "sweethome", title: "Sweet Home Alabama", artist: "Lynyrd Skynyrd", genre: "rock", key: "D", bpm: 98, groove: "rock", family: "triadTop", scale: "majpent", parts: [{ name: "Verse and chorus", prog: "1:2 ♭7:2 4" }] },
  { id: "layla", title: "Layla (chorus)", artist: "Derek and the Dominos", genre: "rock", key: "D", minor: true, bpm: 116, groove: "rock", family: "power", scale: "minpent", parts: [{ name: "Chorus", prog: "1m ♭6 ♭7 1m" }] },
  { id: "sultans", title: "Sultans of Swing", artist: "Dire Straits", genre: "rock", key: "D", minor: true, bpm: 148, groove: "rock", family: "triadTop", scale: "minor", parts: [{ name: "Verse", prog: "1m ♭7 ♭6 5 | 1m ♭7 ♭6 5" }] },
  { id: "blackmagic", title: "Black Magic Woman", artist: "Santana", genre: "rock", key: "D", minor: true, bpm: 120, groove: "latin", family: "compact", scale: "minor", parts: [{ name: "Verse", prog: "1m7 1m7 5m7 5m7 | 1m7 1m7 4m7 4m7 | 1m7 5⁷ 1m7 1m7" }] },
  { id: "comfortably", title: "Comfortably Numb (outro solo)", artist: "Pink Floyd", genre: "rock", key: "B", minor: true, bpm: 63, groove: "ballad", family: "triadTop", scale: "minpent", parts: [{ name: "Outro solo", prog: "1m ♭7 ♭6:2 4m:2 1m" }] },
  { id: "lightmyfire", title: "Light My Fire", artist: "The Doors", genre: "rock", key: "A", minor: true, bpm: 125, groove: "rock", family: "triadMid", scale: "dorian", parts: [{ name: "Verse", prog: "1m7 6m7 1m7 6m7" }, { name: "Solo vamp", prog: "1m7 2m7 1m7 2m7" }] },
  { id: "hotel", title: "Hotel California", artist: "Eagles", genre: "rock", key: "B", minor: true, bpm: 74, groove: "ballad", family: "triadTop", scale: "minor", parts: [{ name: "Verse and solo", prog: "1m 5⁷ ♭7 4 | ♭6 ♭3 4m 5⁷" }] },
  { id: "knockin", title: "Knockin’ on Heaven’s Door", artist: "Bob Dylan", genre: "rock", key: "G", bpm: 68, groove: "ballad", family: "triadTop", scale: "majpent", parts: [{ name: "Verse", prog: "1 5 2m7 2m7 | 1 5 4 4" }] },
  { id: "wildthing", title: "Wild Thing", artist: "The Troggs", genre: "rock", key: "A", bpm: 104, groove: "rock", family: "power", scale: "majpent", parts: [{ name: "Riff", prog: "1:2 4:2 5:2 4:2" }] },
  { id: "wagon", title: "Wagon Wheel", artist: "Old Crow Medicine Show", genre: "rock", key: "A", bpm: 80, groove: "two", family: "triadTop", scale: "majpent", parts: [{ name: "Verse and chorus", prog: "1 5 6m 4 | 1 5 4 4" }] },
  { id: "browneyed", title: "Brown Eyed Girl", artist: "Van Morrison", genre: "rock", key: "G", bpm: 150, groove: "rock", family: "triadTop", scale: "majpent", parts: [{ name: "Verse", prog: "1 4 1 5" }] },
  { id: "badmoon", title: "Bad Moon Rising", artist: "Creedence Clearwater Revival", genre: "rock", key: "D", bpm: 179, groove: "two", family: "triadTop", scale: "majpent", parts: [{ name: "Verse", prog: "1 5:2 4:2 1 1" }] },
  { id: "rain", title: "Have You Ever Seen the Rain (chorus)", artist: "Creedence Clearwater Revival", genre: "rock", key: "C", bpm: 116, groove: "rock", family: "triadTop", scale: "majpent", parts: [{ name: "Chorus", prog: "4 5 1 6m | 4 5 1 1" }] },
  { id: "letitbe", title: "Let It Be", artist: "The Beatles", genre: "rock", key: "C", bpm: 72, groove: "ballad", family: "triadTop", scale: "majpent", parts: [{ name: "Verse", prog: "1 5 6m 4 | 1 5 4 1" }] },
  { id: "heyjude", title: "Hey Jude (coda)", artist: "The Beatles", genre: "rock", key: "F", bpm: 74, groove: "ballad", family: "triadTop", scale: "mixolydian", parts: [{ name: "Coda", prog: "1 ♭7 4 1" }] },
  { id: "withorwithout", title: "With or Without You", artist: "U2", genre: "rock", key: "D", bpm: 110, groove: "rock", family: "triadTop", scale: "majpent", parts: [{ name: "Verse", prog: "1 5 6m 4" }] },
  { id: "wonderful", title: "Wonderful Tonight", artist: "Eric Clapton", genre: "rock", key: "G", bpm: 96, groove: "ballad", family: "triadTop", scale: "majpent", parts: [{ name: "Verse", prog: "1 5 4 5" }] },
  { id: "purplerain", title: "Purple Rain", artist: "Prince", genre: "rock", key: "B♭", bpm: 57, groove: "ballad", family: "triadTop", scale: "majpent", parts: [{ name: "Verse", prog: "1 6m7 5 4" }] },
  { id: "zombie", title: "Zombie", artist: "The Cranberries", genre: "rock", key: "E", minor: true, bpm: 84, groove: "rock", family: "power", scale: "minpent", parts: [{ name: "Verse and chorus", prog: "1m ♭6 ♭3 ♭7" }] },
  { id: "teenspirit", title: "Smells Like Teen Spirit", artist: "Nirvana", genre: "rock", key: "F", bpm: 117, groove: "rock", family: "power", scale: "minpent", parts: [{ name: "Verse and chorus", prog: "1:2 4:2 ♭3:2 ♭6:2" }] },
  { id: "freeworld", title: "Rockin’ in the Free World", artist: "Neil Young", genre: "rock", key: "E", minor: true, bpm: 130, groove: "rock", family: "power", scale: "minpent", parts: [{ name: "Verse", prog: "1m:2 ♭7:1 ♭6:1" }] },
  { id: "johnnyb", title: "Johnny B. Goode", artist: "Chuck Berry", genre: "rock", key: "B♭", bpm: 168, groove: "rock", family: "power", scale: "minpent", parts: [{ name: "Verse", prog: "1 1 1 1 | 4 4 1 1 | 5 5 1 1" }] },
  { id: "sympathy", title: "Sympathy for the Devil", artist: "The Rolling Stones", genre: "rock", key: "E", bpm: 116, groove: "latin", family: "triadTop", scale: "mixolydian", parts: [{ name: "Verse", prog: "1 ♭7 4 1" }] },
  { id: "gloria", title: "Gloria", artist: "Them", genre: "rock", key: "E", bpm: 120, groove: "rock", family: "power", scale: "mixolydian", parts: [{ name: "Riff", prog: "1:2 ♭7:1 4:1" }] },
  { id: "louie", title: "Louie Louie", artist: "The Kingsmen", genre: "rock", key: "A", bpm: 120, groove: "rock", family: "triadTop", scale: "mixolydian", parts: [{ name: "Riff", prog: "1:2 4:2 5m:2 4:2" }] },
  { id: "twistshout", title: "Twist and Shout", artist: "The Beatles", genre: "rock", key: "D", bpm: 126, groove: "rock", family: "triadTop", scale: "majpent", parts: [{ name: "Verse", prog: "1:2 4:2 5" }] },
  { id: "labamba", title: "La Bamba", artist: "Ritchie Valens", genre: "rock", key: "C", bpm: 140, groove: "rock", family: "triadTop", scale: "majpent", parts: [{ name: "Verse", prog: "1:2 4:2 5" }] },
  { id: "tcob", title: "Takin’ Care of Business", artist: "Bachman-Turner Overdrive", genre: "rock", key: "C", bpm: 135, groove: "rock", family: "power", scale: "mixolydian", parts: [{ name: "Verse", prog: "1 ♭7 4 1" }] },
  { id: "maryjane", title: "Mary Jane’s Last Dance", artist: "Tom Petty", genre: "rock", key: "A", minor: true, bpm: 84, groove: "rock", family: "triadTop", scale: "dorian", parts: [{ name: "Verse", prog: "1m ♭7 4 1m" }] },
  { id: "learnfly", title: "Learning to Fly", artist: "Tom Petty", genre: "rock", key: "C", bpm: 116, groove: "rock", family: "triadTop", scale: "majpent", parts: [{ name: "Verse", prog: "4 1 6m 5" }] },
  { id: "sweetchild", title: "Sweet Child O’ Mine (verse)", artist: "Guns N’ Roses", genre: "rock", key: "D", bpm: 125, groove: "rock", family: "triadTop", scale: "mixolydian", parts: [{ name: "Verse", prog: "1 ♭7 4 1" }] },
  { id: "firemountain", title: "Fire on the Mountain", artist: "Grateful Dead", genre: "rock", key: "B", bpm: 100, groove: "funk", family: "triadTop", scale: "mixolydian", parts: [{ name: "Vamp", prog: "1 ♭7" }] },
  { id: "franklin", title: "Franklin’s Tower", artist: "Grateful Dead", genre: "rock", key: "A", bpm: 120, groove: "rock", family: "triadTop", scale: "mixolydian", parts: [{ name: "Vamp", prog: "1 ♭7 4 ♭7" }] },
  { id: "wishyou", title: "Wish You Were Here", artist: "Pink Floyd", genre: "rock", key: "G", bpm: 60, groove: "ballad", family: "triadTop", scale: "majpent", parts: [{ name: "Verse", prog: "4 5 2m 1 | 5 4 2m 1" }] },
  { id: "dontstop", title: "Don’t Stop Believin’", artist: "Journey", genre: "rock", key: "E", bpm: 119, groove: "rock", family: "triadTop", scale: "majpent", parts: [{ name: "Verse", prog: "1 5 6m 4 | 1 5 3m 4" }] },
  { id: "everybreath", title: "Every Breath You Take", artist: "The Police", genre: "rock", key: "A", bpm: 117, groove: "rock", family: "triadTop", scale: "majpent", parts: [{ name: "Verse", prog: "1 1 6m 6m | 4 5 1 1" }] },
  { id: "creep", follow: true, title: "Creep", artist: "Radiohead", genre: "rock", key: "G", bpm: 92, groove: "ballad", family: "triadTop", scale: "majpent", parts: [{ name: "Verse and chorus", prog: "1 3M 4 4m" }] },
  { id: "imagine", title: "Imagine", artist: "John Lennon", genre: "rock", key: "C", bpm: 76, groove: "ballad", family: "triadTop", scale: "majpent", parts: [{ name: "Verse", prog: "1:2 1maj7:2 4" }] },
  { id: "horse", title: "A Horse with No Name", artist: "America", genre: "rock", key: "E", minor: true, bpm: 122, groove: "rock", family: "triadTop", scale: "dorian", parts: [{ name: "Verse", prog: "1m ♭7" }] },
  { id: "nowoman", title: "No Woman, No Cry", artist: "Bob Marley and the Wailers", genre: "soul", key: "C", bpm: 76, groove: "ballad", family: "triadTop", scale: "majpent", parts: [{ name: "Chorus", prog: "1 5 6m 4" }] },
  { id: "sweetchicago", title: "Sweet Home Chicago", artist: "Robert Johnson", genre: "blues", key: "E", bpm: 112, groove: "shuffle", family: "shell", scale: "blues", parts: [{ name: "12-bar", prog: "1⁷ 4⁷ 1⁷ 1⁷ | 4⁷ 4⁷ 1⁷ 1⁷ | 5⁷ 4⁷ 1⁷ 5⁷" }] },
  { id: "pridejoy", title: "Pride and Joy", artist: "Stevie Ray Vaughan", genre: "blues", key: "E", bpm: 120, groove: "shuffle", family: "shell", scale: "blues", parts: [{ name: "12-bar", prog: "1⁷ 4⁷ 1⁷ 1⁷ | 4⁷ 4⁷ 1⁷ 1⁷ | 5⁷ 4⁷ 1⁷ 5⁷" }] },
  { id: "redhouse", title: "Red House", artist: "Jimi Hendrix", genre: "blues", key: "B", bpm: 64, groove: "slow", family: "compact", scale: "minpent", parts: [{ name: "12-bar", prog: "1⁷ 4⁷ 1⁷ 1⁷ | 4⁷ 4⁷ 1⁷ 1⁷ | 5⁷ 4⁷ 1⁷ 5⁷" }] },
  { id: "texasflood", title: "Texas Flood", artist: "Stevie Ray Vaughan", genre: "blues", key: "G", bpm: 60, groove: "slow", family: "compact", scale: "minpent", parts: [{ name: "12-bar", prog: "1⁷ 4⁷ 1⁷ 1⁷ | 4⁷ 4⁷ 1⁷ 1⁷ | 5⁷ 4⁷ 1⁷ 5⁷" }] },
  { id: "crossroads", title: "Crossroads", artist: "Cream", genre: "blues", key: "A", bpm: 125, groove: "rock", family: "power", scale: "minpent", parts: [{ name: "12-bar", prog: "1⁷ 1⁷ 1⁷ 1⁷ | 4⁷ 4⁷ 1⁷ 1⁷ | 5⁷ 4⁷ 1⁷ 1⁷" }] },
  { id: "accuse", title: "Before You Accuse Me", artist: "Eric Clapton", genre: "blues", key: "E", bpm: 116, groove: "shuffle", family: "shell", scale: "blues", parts: [{ name: "12-bar", prog: "1⁷ 4⁷ 1⁷ 1⁷ | 4⁷ 4⁷ 1⁷ 1⁷ | 5⁷ 4⁷ 1⁷ 5⁷" }] },
  { id: "hideaway", title: "Hide Away", artist: "Freddie King", genre: "blues", key: "E", bpm: 140, groove: "shuffle", family: "shell", scale: "minpent", parts: [{ name: "12-bar", prog: "1⁷ 4⁷ 1⁷ 1⁷ | 4⁷ 4⁷ 1⁷ 1⁷ | 5⁷ 4⁷ 1⁷ 5⁷" }] },
  { id: "dustbroom", title: "Dust My Broom", artist: "Elmore James", genre: "blues", key: "E", bpm: 130, groove: "shuffle", family: "shell", scale: "minpent", parts: [{ name: "12-bar", prog: "1⁷ 4⁷ 1⁷ 1⁷ | 4⁷ 4⁷ 1⁷ 1⁷ | 5⁷ 4⁷ 1⁷ 5⁷" }] },
  { id: "skycrying", title: "The Sky Is Crying", artist: "Elmore James", genre: "blues", key: "C", bpm: 58, groove: "slow", family: "compact", scale: "minpent", parts: [{ name: "12-bar", prog: "1⁷ 4⁷ 1⁷ 1⁷ | 4⁷ 4⁷ 1⁷ 1⁷ | 5⁷ 4⁷ 1⁷ 5⁷" }] },
  { id: "keyhighway", title: "Key to the Highway", artist: "Big Bill Broonzy", genre: "blues", key: "A", bpm: 112, groove: "shuffle", family: "shell", scale: "blues", parts: [{ name: "8-bar", prog: "1⁷ 5⁷ 4⁷ 4⁷ | 1⁷ 5⁷ 1⁷ 5⁷" }] },
  { id: "thrillgone", title: "The Thrill Is Gone", artist: "B.B. King", genre: "blues", key: "B", minor: true, bpm: 92, groove: "ballad", family: "compact", scale: "minpent", parts: [{ name: "12-bar", prog: "1m7 1m7 1m7 1m7 | 4m7 4m7 1m7 1m7 | ♭6maj7 5⁷ 1m7 1m7" }] },
  { id: "stillblues", title: "Still Got the Blues", artist: "Gary Moore", genre: "blues", key: "A", minor: true, bpm: 98, groove: "ballad", family: "triadTop", scale: "minor", parts: [{ name: "Verse", prog: "1m 4m ♭7 ♭3 | ♭6 2m7b5 5⁷ 1m" }] },
  { id: "mustang", title: "Mustang Sally", artist: "Wilson Pickett", genre: "soul", key: "C", bpm: 104, groove: "rock", family: "compact", scale: "blues", parts: [{ name: "12-bar", prog: "1⁷ 1⁷ 1⁷ 1⁷ | 4⁷ 4⁷ 1⁷ 1⁷ | 5⁷ 4⁷ 1⁷ 1⁷" }] },
  { id: "autumn", title: "Autumn Leaves", artist: "Joseph Kosma", genre: "jazz", key: "G", minor: true, bpm: 120, groove: "swing", family: "shell", scale: "minor", parts: [{ name: "A section", prog: "4m7 ♭7⁷ ♭3maj7 ♭6maj7 | 2m7b5 5⁷ 1m 1m" }] },
  { id: "bluebossa", follow: true, title: "Blue Bossa", artist: "Kenny Dorham", genre: "jazz", key: "C", minor: true, bpm: 150, groove: "bossa", family: "shell", scale: "minor", parts: [{ name: "Head", prog: "1m7 1m7 4m7 4m7 | 2m7b5 5⁷ 1m7 1m7 | ♭3m7 ♭6⁷ ♭2maj7 ♭2maj7 | 2m7b5 5⁷ 1m7 5⁷" }] },
  { id: "sowhat", follow: true, title: "So What", artist: "Miles Davis", genre: "jazz", key: "D", minor: true, bpm: 136, groove: "swing", family: "drop2", scale: "dorian", parts: [{ name: "A", prog: "1m7:16 1m7:16" }, { name: "A", prog: "1m7:16 1m7:16" }, { name: "B", prog: "♭2m7:16 ♭2m7:16" }, { name: "A", prog: "1m7:16 1m7:16" }] },
  { id: "cantaloupe", follow: true, title: "Cantaloupe Island", artist: "Herbie Hancock", genre: "jazz", key: "F", minor: true, bpm: 112, groove: "funk", family: "compact", scale: "dorian", parts: [{ name: "Head", prog: "1m7:16 ♭6⁷:16 6m7:16 1m7:16" }] },
  { id: "flyme", follow: true, title: "Fly Me to the Moon", artist: "Frank Sinatra", genre: "jazz", key: "C", bpm: 120, groove: "swing", family: "shell", scale: "major", parts: [{ name: "A section", prog: "6m7 2m7 5⁷ 1maj7 | 4maj7 7m7b5 3⁷ 6m7:2 6⁷:2" }] },
  { id: "ipanema", follow: true, title: "The Girl from Ipanema", artist: "Antônio Carlos Jobim", genre: "jazz", key: "F", bpm: 130, groove: "bossa", family: "shell", scale: "major", parts: [{ name: "A section", prog: "1maj7 1maj7 2⁷ 2⁷ | 2m7 ♭2⁷ 1maj7 ♭2⁷" }] },
  { id: "mrpc", title: "Mr. P.C.", artist: "John Coltrane", genre: "jazz", key: "C", minor: true, bpm: 170, groove: "swing", family: "shell", scale: "minpent", parts: [{ name: "Minor blues", prog: "1m7 1m7 1m7 1m7 | 4m7 4m7 1m7 1m7 | ♭6⁷ 5⁷ 1m7 1m7" }] },
  { id: "allofme", follow: true, title: "All of Me", artist: "Billie Holiday", genre: "jazz", key: "C", bpm: 130, groove: "swing", family: "shell", scale: "major", parts: [{ name: "First half", prog: "1 1 3⁷ 3⁷ | 6⁷ 6⁷ 2m7 2m7 | 3⁷ 3⁷ 6m7 6m7 | 2⁷ 2⁷ 2m7 5⁷" }] },
  { id: "moondance", title: "Moondance", artist: "Van Morrison", genre: "jazz", key: "A", minor: true, bpm: 130, groove: "swing", family: "drop2", scale: "dorian", parts: [{ name: "Verse", prog: "1m7:2 2m7:2 1m7:2 2m7:2" }] },
  { id: "oye", title: "Oye Como Va", artist: "Santana", genre: "funk", key: "A", minor: true, bpm: 120, groove: "latin", family: "triadMid", scale: "dorian", parts: [{ name: "Groove", prog: "1m7 4⁹" }] },
  { id: "evilways", title: "Evil Ways", artist: "Santana", genre: "funk", key: "G", minor: true, bpm: 122, groove: "latin", family: "triadMid", scale: "dorian", parts: [{ name: "Groove", prog: "1m7 4⁷" }] },
  { id: "smooth", title: "Smooth", artist: "Santana and Rob Thomas", genre: "funk", key: "A", minor: true, bpm: 116, groove: "latin", family: "triadTop", scale: "minor", parts: [{ name: "Verse", prog: "1m ♭6 5⁷ 5⁷" }] },
  { id: "funkymusic", title: "Play That Funky Music", artist: "Wild Cherry", genre: "funk", key: "E", bpm: 108, groove: "funk", family: "compact", scale: "minpent", parts: [{ name: "Groove", prog: "1⁹ 1⁹" }] },
  { id: "superstition", title: "Superstition", artist: "Stevie Wonder", genre: "funk", key: "E♭", minor: true, bpm: 100, groove: "funk", family: "compact", scale: "minpent", parts: [{ name: "Groove", prog: "1m7 1m7" }] },
  { id: "chameleon", title: "Chameleon", artist: "Herbie Hancock", genre: "funk", key: "B♭", minor: true, bpm: 95, groove: "funk", family: "compact", scale: "dorian", parts: [{ name: "Groove", prog: "1m7 4⁷" }] },
  { id: "getlucky", title: "Get Lucky", artist: "Daft Punk and Pharrell Williams", genre: "funk", key: "B", minor: true, bpm: 116, groove: "funk", family: "triadTop", scale: "dorian", parts: [{ name: "Loop", prog: "1m7 ♭3 5m7 4" }] },
  { id: "uptown", title: "Uptown Funk", artist: "Mark Ronson and Bruno Mars", genre: "funk", key: "D", minor: true, bpm: 115, groove: "funk", family: "compact", scale: "dorian", parts: [{ name: "Groove", prog: "1m7 4⁷" }] },
  { id: "standbyme", title: "Stand By Me", artist: "Ben E. King", genre: "soul", key: "A", bpm: 118, groove: "rock", family: "triadTop", scale: "majpent", parts: [{ name: "Verse", prog: "1 1 6m 6m | 4 5 1 1" }] },
  { id: "sunshine", title: "Ain’t No Sunshine", artist: "Bill Withers", genre: "soul", key: "A", minor: true, bpm: 78, groove: "ballad", family: "triadTop", scale: "minpent", parts: [{ name: "Verse", prog: "1m 5m7:2 ♭7:2 1m" }] },
  { id: "mygirl", title: "My Girl", artist: "The Temptations", genre: "soul", key: "C", bpm: 104, groove: "ballad", family: "triadTop", scale: "majpent", parts: [{ name: "Verse", prog: "1 4 1 4" }] },
  { id: "dockbay", follow: true, title: "(Sittin’ On) The Dock of the Bay", artist: "Otis Redding", genre: "soul", key: "G", bpm: 104, groove: "ballad", family: "triadTop", scale: "majpent", parts: [{ name: "Verse", prog: "1 3M 4 2M" }] },
  { id: "getiton", title: "Let’s Get It On", artist: "Marvin Gaye", genre: "soul", key: "E♭", bpm: 82, groove: "ballad", family: "triadTop", scale: "majpent", parts: [{ name: "Verse", prog: "1 3m 4 5" }] },
  { id: "twoofus", follow: true, title: "Just the Two of Us", artist: "Grover Washington Jr. and Bill Withers", genre: "soul", key: "F", minor: true, bpm: 96, groove: "funk", family: "drop2", scale: "minor", parts: [{ name: "Loop", prog: "♭6maj7 5⁷ 1m7 ♭7m7:2 ♭3⁷:2" }] },
  { id: "sunny", follow: true, title: "Sunny", artist: "Bobby Hebb", genre: "soul", key: "A", minor: true, bpm: 116, groove: "funk", family: "drop2", scale: "minor", parts: [{ name: "Verse", prog: "1m7 ♭3⁷ ♭6maj7 2m7b5:2 5⁷:2" }] },
];

// Original riffs and licks, written as tab in their home key.
// Tokens: string.fret ("6.3"), + joins notes into a chord, :beats (default 0.5), r = rest, x = muted scratch,
// pm. = palm mute, b = bend a whole step, b1 = half step, h/p = hammer/pull, / = slide, ~ = vibrato.
export const RIFFS = {
  chug: {
    title: 'Chug and climb', genre: 'metal', key: 'E', bpm: 96, drive: true, groove: 'metal', scale: 'minor',
    tab: 'pm.6.0 pm.6.0 pm.6.0 pm.6.0 6.3+5.5:1 6.5+5.7:1 | pm.6.0 pm.6.0 pm.6.0 pm.6.0 6.7+5.9 6.5+5.7 6.3+5.5:1',
    tips: ['Palm-mute the open E: rest the edge of your picking hand on the strings right by the bridge.', 'Let the G5 and A5 ring. Same two-finger shape, two frets apart.'],
  },
  gallop: {
    title: 'The gallop', genre: 'metal', key: 'E', bpm: 100, drive: true, groove: 'metal', scale: 'phrygian',
    tab: 'pm.6.0 pm.6.0:.25 pm.6.0:.25 pm.6.0 pm.6.0:.25 pm.6.0:.25 6.1+5.3:1 6.0+5.2:1 | pm.6.0 pm.6.0:.25 pm.6.0:.25 pm.6.0 pm.6.0:.25 pm.6.0:.25 6.3+5.5 6.1+5.3 6.0+5.2:1',
    tips: ['“Da-da-dum, da-da-dum”: down-down-up picking on each gallop.', 'F5 is the ♭2. One fret above the root is what makes it sound evil.'],
  },
  rockA: {
    title: 'Riff in A', genre: 'rock', key: 'A', bpm: 104, drive: true, groove: 'rock', scale: 'minpent',
    tab: '6.5+5.7:1 r 6.5+5.7 6.8+5.10 6.8+5.10 6.10+5.12:1 | 6.5+5.7:1 r 6.5+5.7 6.3+5.5 6.3+5.5 6.5+5.7:1',
    tips: ['A5, C5, D5, then A5, G5, A5: the 1, ♭3, 4 and ♭7 of A.', 'Keep your wrist loose and let the rests breathe.'],
  },
  minorRiff: {
    title: 'Minor rock riff', genre: 'rock', key: 'A', bpm: 88, drive: true, groove: 'rock', scale: 'minor',
    tab: '6.5+5.7:1 6.5+5.7 6.3+5.5 6.1+5.3:1 6.3+5.5:1 | 6.5+5.7:1 r 6.5+5.7 6.8+5.10:1 6.10+5.12:1',
    tips: ['Am, G, F, G as power chords, then a climb to C5 and D5.', 'Record it on your loop pedal: this is the backing for your solo.'],
  },
  boogie: {
    title: 'Boogie shuffle', genre: 'blues', key: 'A', bpm: 92, swing: true, groove: 'shuffle', scale: 'mixolydian',
    tab: '6.5+5.7 6.5+5.7 6.5+5.9 6.5+5.9 6.5+5.7 6.5+5.7 6.5+5.9 6.5+5.9',
    tips: ['Root and 5th, then reach your pinky two frets up for the 6th.', 'Lazy, long-short shuffle feel. Keep the root down the whole time.'],
  },
  bendLick: {
    title: 'The bend', genre: 'blues', key: 'A', bpm: 76, swing: true, groove: 'shuffle', scale: 'minpent',
    tab: '1.5 2.8 2.5 3.7b:1 3.5 4.7:1',
    tips: ['Bend the D on the 3rd string (fret 7) up until it sounds like E, the note at fret 9.', 'Push with three fingers on the string, not one.'],
  },
  curlLick: {
    title: 'Walk down and curl', genre: 'blues', key: 'A', bpm: 76, swing: true, groove: 'shuffle', scale: 'minpent',
    tab: '3.7 3.5 4.7 4.5 5.7 5.5 6.8b1 6.5',
    tips: ['Down box 1 two notes per string.', 'The tiny half-step bend on C pulls toward C♯, the 3rd of A7. That’s the blues sound.'],
  },
  walkLick: {
    title: 'Blues-scale walk-down', genre: 'blues', key: 'A', bpm: 80, swing: true, groove: 'shuffle', scale: 'blues',
    tab: '5.7 5.6 5.5 6.8 6.5:2',
    tips: ['E, E♭, D on the 5th string: the ♭5 is the passing note.', 'Land on the root and let it ring.'],
  },
  boxTwo: {
    title: 'Box 2 bend', genre: 'rock', key: 'A', bpm: 84, groove: 'rock', scale: 'minpent',
    tab: '2.8b:1 1.8 2.10 2.8 3.9 3.7:1',
    tips: ['Bend G up to A on the 2nd string: a classic box 2 move.', 'Then fall back through the box to D.'],
  },
  triads: {
    title: 'Triad hammer-ons', genre: 'rock', key: 'A', bpm: 92, groove: 'rock', scale: 'mixolydian',
    tab: '3.6+2.5+1.5:1 3.7+2.5+1.5 3.6+2.5+1.5 r:1 3.6+2.5+1.5:1 | 3.7+2.7+1.5:1 3.7+2.8+1.5 3.7+2.7+1.5 r:1 3.7+2.7+1.5:1',
    tips: ['A triad at fret 5, then hammer the 3rd string up a fret for Asus4 and back.', 'Same trick on D: hammer the 2nd string up for Dsus4.'],
  },
  majLick: {
    title: 'Major pentatonic lick', genre: 'rock', key: 'A', bpm: 88, groove: 'rock', scale: 'majpent',
    tab: '2.7 2.5 3.6 3.4 2.5 3.6 4.7:1',
    tips: ['F♯, E, C♯, B, E, C♯, A: bright and country-rock.', 'Use your middle finger for the 6th-fret notes.'],
  },
  metalRun: {
    title: 'Three-notes-per-string run', genre: 'metal', key: 'E', bpm: 80, drive: true, groove: 'metal', scale: 'minor',
    tab: '1.17:.25 1.15:.25 1.14:.25 2.17:.25 2.15:.25 2.13:.25 3.16:.25 3.14:.25 3.12:.25 4.16:.25 4.14:.25 4.12:.25 6.12:1',
    tips: ['Three notes on each string, alternate picking: down-up-down, up-down-up.', 'Start slow. Clean beats fast.'],
  },
  jazzLine: {
    title: 'A ii–V–I line', genre: 'jazz', key: 'C', bpm: 100, swing: true, groove: 'swing', scale: 'major', outside: ['D♯'],
    tab: '5.5 4.3 4.7 3.5 3.7 3.5 4.7 4.3 | 4.5 3.4 2.3 2.6 2.3 3.4 3.5 2.4 | 2.5:2 3.4:1 4.5:1 | r:4',
    tips: ['Bar 1 outlines Dm7, bar 2 outlines G7, then it lands on E, the 3rd of Cmaj7.', 'The D♯ at the end of bar 2 is a chromatic step into that 3rd.'],
  },
  dorianLick: {
    title: 'Dorian lick', genre: 'funk', key: 'A', bpm: 92, groove: 'funk', scale: 'dorian',
    tab: '3.7 3.9 2.7:1 2.8 2.7 3.9 3.7',
    tips: ['F♯ is the Dorian note: the 6th of A, and the 3rd of the D chord.', 'Lean on it when the chord changes to D.'],
  },
  funk: {
    title: '16th-note funk strum', genre: 'funk', key: 'E', bpm: 96, groove: 'funk', scale: 'mixolydian',
    tab: '4.6+3.7+2.7:.25 x:.25 x:.25 4.6+3.7+2.7:.25 x:.25 x:.25 4.6+3.7+2.7:.25 x:.25 4.6+3.7+2.7:.25 x:.25 x:.25 4.6+3.7+2.7:.25 x:.25 4.5+3.6+2.6/:.25 4.6+3.7+2.7:.5',
    tips: ['Keep your strumming hand moving in 16ths the whole time; only some strokes hit.', 'The x strokes are muted: loosen your fretting fingers so the strings click.'],
  },
  hendrix: {
    title: 'The 7♯9 riff', genre: 'rock', key: 'E', bpm: 90, drive: true, groove: 'rock', scale: 'minpent', outside: ['G♯'],
    tab: '5.7+4.6+3.7+2.8:1 r 5.7+4.6+3.7+2.8 6.3 6.0 5.2 6.0',
    tips: ['E7♯9 has both a major 3rd (G♯) and the ♯9 (G). That clash is the sound.', 'Then answer it with a low E minor pentatonic phrase.'],
  },
  mixoLick: {
    title: 'Mixolydian lick', genre: 'blues', key: 'A', bpm: 88, groove: 'rock', scale: 'mixolydian',
    tab: '3.6 3.7 3.9 2.8 2.7 3.9 3.6:1',
    tips: ['G is the ♭7: the note that makes A sound bluesy rather than sweet.', 'Finish on C♯, the 3rd.'],
  },
  sixths: {
    title: 'Soul sixths', genre: 'soul', key: 'A', bpm: 80, groove: 'ballad', scale: 'major',
    tab: '3.8+1.8/:.25 3.9+1.9:.75 3.6+1.5:1 r 3.6+1.5 3.9+1.9:1 | 3.10+1.9/:.25 3.11+1.10:.75 3.7+1.7:1 r 3.7+1.7 3.11+1.10:1',
    tips: ['Two notes a 6th apart on the 3rd and 1st strings; mute the 2nd string with your pick-hand finger.', 'Slide into the first pair from a fret below.'],
  },
};

export const GROOVES = {
  rock: 'Rock', metal: 'Metal', shuffle: 'Shuffle', slow: 'Slow blues', swing: 'Swing', funk: 'Funk',
  two: 'Country two-beat', ballad: 'Ballad', latin: 'Latin', bossa: 'Bossa nova', click: 'Click only', none: 'Silent',
};
