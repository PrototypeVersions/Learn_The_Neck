// The guide: everything a new player needs, on one page you can send to someone (…/#/guide).
// Kept off the home screen; the home screen, Tools, Settings and Paste a space link to it.

const SITE = 'https://prototypeversions.github.io/Learn_The_Neck/';

const SECTIONS = [
  ['start', 'Getting started'],
  ['install', 'Install it, or use the browser'],
  ['first', 'Your first ten minutes'],
  ['screen', 'The playing screen'],
  ['loop', 'Changing the chords'],
  ['spaces', 'Spaces and stages'],
  ['jam', 'Jam and Listen'],
  ['claude', 'Any song or sound, from Claude'],
  ['skill', 'Add the skill to Claude'],
  ['tools', 'The other tools'],
  ['try', 'Things to try'],
  ['progress', 'Your progress and other devices'],
  ['help', 'If something isn’t working'],
];

export function guideHTML({ installHelp, songCount, spaceCount, stageCount }) {
  return `<div class="guide">
  <div class="page-head"><h1>How to use Learn the Neck</h1>
    <p>Everything you can do with the app, how to get it on your phone or computer, and how to get Claude to make you a space for any song or sound. You only need to read the first few sections to start playing.</p></div>

  <nav class="guide-toc" aria-label="On this page"><ol>${SECTIONS.map(([id, t]) => `<li><button type="button" class="linkish" data-jump="${id}">${t}</button></li>`).join('')}</ol></nav>

  <section id="g-start"><h2>Getting started</h2>
    <p>Learn the Neck is a free practice app for getting to know the whole guitar neck: chord shapes you can move anywhere, scales that fit the chords, and a band to play along with. There are no lessons to get through. You pick a place to play, press <b>Play</b>, and play for as long as you like.</p>
    <p>Open it at <a href="${SITE}">${SITE.replace('https://', '')}</a> on a phone, tablet or computer. There’s nothing to sign up for. To send it to a friend, send them this page: <a href="${SITE}#/guide">${SITE.replace('https://', '')}#/guide</a>.</p>
    <p>Have your guitar tuned (there’s a <a href="#/tuner">tuner</a> in the app) and the sound up. Headphones or a speaker help: the band is easier to hear than a phone speaker. Everything is written as numbers as well as letters (1, 4, 5, 6m as well as G, C, D, Em), so a shape or a progression works in every key.</p>
  </section>

  <section id="g-install"><h2>Install it, or use the browser</h2>
    <p><b>The browser is fine for trying it out.</b> Installing it is better once you use it regularly: it opens full screen from its own icon, works with no internet connection, and is quicker to get back to. It’s the same app either way, it doesn’t come from an app store, and it updates itself.</p>
    <p>Your progress is saved in whichever browser or installed app you use, so pick one and stick with it (or move your progress with a code, below).</p>
    ${installHelp}
  </section>

  <section id="g-first"><h2>Your first ten minutes</h2>
    <ol class="guide-steps">
      <li>On the home screen, press <b>Play</b> on the space it suggests. If you already know the basics, open <b>All spaces</b> first and tick the ones you know so they won’t be suggested.</li>
      <li>Press <b>Play</b> again on the space itself. A count-in, then the band starts and loops the chords for as long as you want.</li>
      <li>Watch the neck: the coloured dots are the scale. The notes of the chord playing right now fill in with colour (red is the root), so you can see which notes will sound strongest. Play anything inside the box.</li>
      <li>Press <b>Stop</b>, then use the <b>‹ ›</b> arrows under the chord card to step through the chords one at a time and see (and hear) each shape. Press <b>Play</b> and the band starts from the chord you’re on.</li>
      <li>Switch <b>You play</b> to <b>Chords</b> and strum along: the band drops to drums and bass, the shape to play is shown large, and the next shape shows as an outline.</li>
      <li>Too fast? Use <b>−</b> and <b>+</b> by the tempo.</li>
    </ol>
    <p>On a computer, <b>Space</b> plays and stops, and the left and right arrow keys step through the chords when stopped.</p>
  </section>

  <section id="g-screen"><h2>The playing screen</h2>
    <p>Spaces, Jam and your own songs all use the same screen, from top to bottom:</p>
    <dl class="guide-dl">
      <dt>Scale</dt><dd>The scale to solo with. The menu is grouped by how well each scale fits the chords, from “Fit every chord” to “Rub on every chord”, with a line on how each one sounds. The <b>‹ ›</b> beside it moves the box up and down the neck, box by box, or to the whole neck.</dd>
      <dt>The chord card</dt><dd>The chord playing now, as a diagram, with the next chord beside it. Tap a diagram to hear it.</dd>
      <dt>Chord shapes</dt><dd>Which family of shapes to show (open chords, barre chords, power chords, triads on the top or middle strings, shells, compact 7ths, drop-2s, boogie), and <b>‹ ›</b> to move the shapes up and down the neck. Triads and shells are the easy way to play chords all over the neck without big barre chords.</dd>
      <dt>The neck</dt><dd>The scale box, coloured by the chord. Faded notes rub against the chord (play through them, don’t stop on them); notes marked ▲ are blue notes to bend up a little.</dd>
      <dt>You play</dt><dd><b>Solo</b>: the band plays the chords and you play lead. <b>Chords</b>: you play the chords. <b>Both, in turns</b>: chords one time round, a solo the next, and a voice tells you which.</dd>
      <dt>Idea</dt><dd>One short thing to try, read out loud, so you don’t have to look at the screen.</dd>
      <dt>Display and band</dt><dd>Show note names or numbers on the dots, hide the notes that rub, show chord notes just outside the box, let the scale follow each chord, try a different scale each time round, move the chords up the neck each time round, and turn the drums, bass or band’s chords on and off. Turning off the band’s chords is good for practising with a loop pedal.</dd>
    </dl>
  </section>

  <section id="g-loop"><h2>Changing the chords</h2>
    <p>Under the neck is <b>The loop</b>: one box per bar. Below it, <b>Chords that go together</b> are the chords you can use. In a space they’re the space’s own. For songs and Jam backings they come in groups: the key’s chords, the same with a 7th when your chord shapes can play it (open, barre and shell shapes; triads and power chords leave the 7th out), chords that fit what’s already in your loop (put in a ♭7 and 5m joins them), and chords songs often borrow. A dot marks the chords already in the loop.</p>
    <ul>
      <li>Tap a bar, then tap a chord to put it there. Keep tapping chords to fill the following bars.</li>
      <li>When you tap a bar in a song, the chords that often come after the bar before it get a green outline: a good place to start.</li>
      <li>With no bar picked, tapping a chord just plays it, so you can hear how it sounds.</li>
      <li><b>Shuffle</b> mixes up the order, <b>+ Bar</b> and <b>− Bar</b> make the loop longer or shorter, and <b>Reset</b> puts it back.</li>
      <li><b>New order each time round</b> makes a new progression every pass, so you have to follow the changes by watching the Next card.</li>
    </ul>
    <p>Every chord on the pads is in the key, so any order you make will sound right with the scale.</p>
  </section>

  <section id="g-spaces"><h2>Spaces and stages</h2>
    <p>The ${spaceCount} spaces are spread over ${stageCount} stages, working up the neck. Each space gives you a key, chords that belong together, a scale that fits, a family of chord shapes, and songs with the same sound, and adds one new thing. The home screen suggests the next new space, or one you haven’t played for a while, and the little neck shows how far up you’ve got.</p>
    <p>Spaces you make from a song or a sound go under <b>Spaces → Your song spaces</b>. Don’t like one? Open it and tap <b>Delete this space</b>, then tap again to confirm.</p>
  </section>

  <section id="g-jam"><h2>Jam and Listen</h2>
    <p><a href="#/jam"><b>Jam</b></a> has backing loops and ${songCount} well-known songs (chords only), in any key you choose, with rock, blues shuffle, slow blues, swing, funk, country, ballad, Latin, bossa nova and waltz grooves.</p>
    <p><a href="#/listen"><b>Listen to a song</b></a> (under Tools) works out the key, tempo and chords of any song you play near your phone (or a song file, or on a computer, another browser tab), then opens them as a space. It can mishear, so you can switch the key and change any chord with a tap, then save it to your songs.</p>
  </section>

  <section id="g-claude"><h2>Any song or sound, from Claude</h2>
    <p>Claude (the AI assistant at <a href="https://claude.ai">claude.ai</a> and in the Claude app) can write a <b>space code</b>: a few lines of text with a song’s key, tempo, feel, chord shapes, scale and sections. Paste it into <a href="#/paste"><b>Spaces → Paste a space</b></a> and it becomes a space you can play.</p>
    <p>You can ask for a song, or for a sound:</p>
    <ul class="guide-asks">
      <li>“Make me an LTN space for Southside of Heaven by Ryan Bingham”</li>
      <li>“Make me an LTN space for a dark blues sound”</li>
      <li>“An LTN space for a slow, sad jam in E minor”</li>
      <li>“An LTN space with a 70s soul feel, so I can practise triads”</li>
      <li>“Three LTN spaces for funky Dorian grooves in different keys”</li>
    </ul>
    <p>For a sound, Claude writes an original progression that makes that sound and picks the feel, shapes and scale to match. You can be as specific as you like: key, tempo, feel, which shapes or scale you want to practise.</p>
    <p>Claude needs to know the format. The easy way is to add the Learn the Neck skill to Claude once (next section), and then you can ask in any chat. If you’d rather not, or you use another assistant, tap <b>Copy the instructions for Claude</b> on the <a href="#/paste">Paste a space</a> screen, paste them into the chat, then ask for your song.</p>
    <p>Every space you save can be copied back out as a code (<b>Copy the space code</b> on its screen) to send to someone else.</p>
  </section>

  <section id="g-skill"><h2>Add the skill to Claude</h2>
    <p>A skill is a set of instructions you add to your Claude account once. After that, whenever you ask for an LTN space, Claude knows the format and how to choose the chords, shapes and scale. It works with a free Claude account.</p>
    <p><a class="btn primary" href="assets/ltn-space.zip" download="ltn-space.zip">Download the skill (ltn-space.zip)</a></p>
    <p class="muted">Don’t unzip it: Claude takes the .zip file as it is. Inside is one folder, <code>ltn-space</code>, holding one text file of instructions, <code>SKILL.md</code>.</p>
    <p>Adding it is easiest on a computer, at <a href="https://claude.ai">claude.ai</a> or in the Claude desktop app. Once it’s added, it works on your phone too.</p>
    <ol class="guide-steps">
      <li>Download the file above. On a computer it goes into your Downloads folder.</li>
      <li>In Claude, open <b>Settings</b> (click your name or initials at the bottom left), then <b>Capabilities</b>, and turn on <b>Code execution and file creation</b> (it may be called <b>Create and edit files</b>). Skills need this on.</li>
      <li>Go to <b>Customize → Skills</b>.</li>
      <li>Click the <b>+</b> button, then <b>Create skill</b>, then <b>Upload a skill</b>.</li>
      <li>Choose <b>ltn-space.zip</b> from your Downloads folder.</li>
      <li>The skill appears in your list as <b>ltn-space</b>. Make sure its switch is on.</li>
      <li>Start a new chat and ask: “Make me an LTN space for a dark blues sound”. Copy the code Claude writes (there’s a copy button on the code block), then in Learn the Neck go to <b>Spaces → Paste a space</b>, paste it, and press <b>Open the space</b>.</li>
    </ol>
    <p class="muted">Claude’s menus change from time to time, so the names above may be slightly different. On a Team or Enterprise plan, the organization’s owner may need to turn on Skills first. If Claude doesn’t use the skill, say “use the ltn-space skill” in your request. Anthropic’s own help page for this is <a href="https://support.claude.com/en/articles/12512180-use-skills-in-claude">Use skills in Claude</a>.</p>
  </section>

  <section id="g-tools"><h2>The other tools</h2>
    <dl class="guide-dl">
      <dt><a href="#/shapes">Shapes</a></dt><dd>Any chord, every place you can play it on the neck, in the shape family you choose. Tap a diagram to hear it.</dd>
      <dt><a href="#/neck">Neck map</a></dt><dd>Any scale, box by box or across the whole neck, with playback. Good for seeing how the boxes join up.</dd>
      <dt><a href="#/riffs">Riffs and licks</a></dt><dd>Original riffs and licks as tab, in any key and at any speed.</dd>
      <dt><a href="#/find">Note finder</a></dt><dd>A quick game for learning where every note is. With the microphone on, it hears whether you found it.</dd>
      <dt><a href="#/tuner">Tuner</a></dt><dd>Uses the microphone.</dd>
      <dt><a href="#/songs">Your charts</a></dt><dd>Write your own songs as numbers and play them in any key, with any shapes. They also show up as backings in Jam.</dd>
    </dl>
  </section>

  <section id="g-try"><h2>Things to try</h2>
    <ul>
      <li>Solo using only the coloured chord notes for one time round, then add the other scale notes.</li>
      <li>Play the same idea in two different boxes: move the box with <b>‹ ›</b> and find it again higher up.</li>
      <li>Pick a scale from the “Rub” groups and hear what it does to the sound; turn on <b>Try a different scale each time round</b> to compare.</li>
      <li>Play the chords in three places on the neck: open shapes, then triads, then shells, using <b>Chords move up the neck each time round</b>.</li>
      <li>Turn on <b>Scale follows each chord</b> and play over the changes instead of over the whole key.</li>
      <li>Record the chords into a loop pedal (with the band’s chords off), then solo over yourself.</li>
      <li>Ask Claude for spaces in the same sound in three different keys, and find the same shapes in each.</li>
      <li>Turn on <b>New order each time round</b> and follow the changes by ear and by the Next card.</li>
    </ul>
  </section>

  <section id="g-progress"><h2>Your progress and other devices</h2>
    <p>Progress, your song spaces and your settings save automatically, on this device and in this browser only. There’s no account. To move them to another phone or computer, open <a href="#/settings"><b>Settings → Your progress</b></a>, copy your progress code, and paste it into the same place on the other device. You can also download a backup file and restore it later.</p>
    <p>If you clear your browser’s data, your progress goes with it, so keep a backup if it matters to you.</p>
  </section>

  <section id="g-help"><h2>If something isn’t working</h2>
    <dl class="guide-dl">
      <dt>No sound</dt><dd>Turn the volume up and press Play again. On an iPhone, flip the ring/silent switch (or Action button) to ring: silent mode mutes the band. Check the volumes in Settings too.</dd>
      <dt>The band sounds late with Bluetooth</dt><dd>Bluetooth speakers and headphones add a delay. Wired headphones or the phone’s own speaker keep you in time.</dd>
      <dt>The microphone doesn’t work</dt><dd>The tuner, note finder and Listen need permission to use the microphone. Allow it when asked, or turn it on in your browser’s or phone’s settings for this site.</dd>
      <dt>A new feature isn’t showing</dt><dd>The app keeps a copy of itself for offline use. Close it fully and open it again (sometimes twice) to get the latest version.</dd>
      <dt>A pasted code doesn’t open</dt><dd>Make sure you copied the whole code, starting with <code>LTN space v1</code>. The Paste a space screen says what’s wrong; ask Claude to fix that line.</dd>
      <dt>The screen keeps turning off</dt><dd>Turn on <b>Keep the screen on while practising</b> in Settings.</dd>
    </dl>
  </section>
  <p class="guide-foot"><button type="button" class="linkish" data-jump="top">Back to the top</button> · <a href="#/">Go to the app</a></p>
</div>`;
}

export function wireGuide(root) {
  root.querySelectorAll('[data-jump]').forEach((b) => {
    b.onclick = () => {
      const id = b.dataset.jump;
      const el = id === 'top' ? root : root.querySelector(`#g-${id}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
  });
}
