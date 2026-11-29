// The brief's music: each press of its button in settings plays the next of four game themes, and the press after the
// last turns it off. A track that ends moves on by itself, and the last one ending turns it off. Kept apart from the
// Sound switch, which is for the UI's clicks and blips: its own AudioContext, so neither turns the other on or off.
//
// Tracks stream through <audio> elements rather than being decoded whole into memory as samples are (a few minutes
// of PCM is tens of MB), and only once they're asked for. They run through Web Audio for the fades, since iOS
// ignores an element's volume. Two decks, so a press crossfades from one into the other. Each deck is first played
// inside a press, which is what lets iOS play it again later without one, as a track ending does.

interface Deck {
  el: HTMLAudioElement
  gain: GainNode
  timer?: ReturnType<typeof setTimeout>
}

const TRACKS = [
  { name: 'GTA', file: 'gta' },
  { name: 'Lord of the Rings', file: 'lotr' },
  { name: 'Skyrim', file: 'skyrim' },
  { name: 'World of Warcraft', file: 'wow' },
]

// Under the UI's sounds, so clicks and hovers still come through
const VOLUME = 0.35
const CROSSFADE = 0.3

// Which track is playing, or -1 for none
const index = ref(-1)
let context: AudioContext | undefined
const decks: Deck[] = []
let current: Deck | undefined
// Both decks pass through it on their way out, so the button's meter hears whatever's playing, crossfades included
let analyser: AnalyserNode | undefined

// Opus where it plays, HE-AAC for Safari versions that can't
let extension: string | undefined
const url = (i: number) => {
  extension ??= new Audio().canPlayType('audio/ogg; codecs=opus') ? 'opus' : 'm4a'
  return `/sounds/music/${TRACKS[i]?.file}.${extension}`
}

function setup(ctx: AudioContext) {
  if (!analyser) {
    analyser = ctx.createAnalyser()
    analyser.fftSize = 1024
    analyser.smoothingTimeConstant = 0.5
    // Quieter than the default range, since the music is turned down before it's heard and treble is thin
    analyser.minDecibels = -110
    analyser.maxDecibels = -40
    analyser.connect(ctx.destination)
  }
  for (let i = decks.length; i < 2; i++) {
    const el = new Audio()
    el.preload = 'auto'
    const gain = ctx.createGain()
    gain.gain.value = 0
    ctx.createMediaElementSource(el).connect(gain).connect(analyser)
    const deck: Deck = { el, gain }
    el.addEventListener('ended', () => deck === current && advance(deck))
    decks.push(deck)
  }
}

// From where it is, or from `start`
function fade(deck: Deck, to: number, seconds: number, start?: number) {
  if (!context) return
  const { gain } = deck.gain
  const now = context.currentTime
  gain.cancelScheduledValues(now)
  gain.setValueAtTime(start ?? gain.value, now)
  gain.linearRampToValueAtTime(to, now + seconds)
}

function play(deck: Deck, track: number) {
  clearTimeout(deck.timer)
  current = deck
  deck.el.src = url(track)
  fade(deck, VOLUME, CROSSFADE, 0)
  deck.el.play().catch(() => {})
}

// Faded out, then let go of, so its buffered audio doesn't sit in memory
function release(deck: Deck, seconds: number) {
  fade(deck, 0, seconds)
  clearTimeout(deck.timer)
  deck.timer = setTimeout(() => {
    deck.el.pause()
    deck.el.removeAttribute('src')
    deck.el.load()
    sleep()
  }, seconds * 1000)
}

// With nothing playing, the context is suspended: left running, it keeps the audio device and its thread awake.
// The next press wakes it.
function sleep() {
  if (!current && context?.state === 'running') context.suspend().catch(() => {})
}

// A track ending on its own: the next plays on the same deck, which a press has already let play
function advance(deck: Deck) {
  index.value = index.value + 1 < TRACKS.length ? index.value + 1 : -1
  if (index.value < 0) {
    current = undefined
    sleep()
    return
  }
  play(deck, index.value)
}

// The meter's three columns: bass, mids and treble (to 6kHz, where there's still some energy at this bitrate), as
// ranges of the analyser's bins (about 47Hz each at 48kHz)
const BANDS = [
  [1, 6],
  [6, 43],
  [43, 128],
] as const
// Below this the band counts as silent, so a quiet passage or a fade's tail empties the meter
const FLOOR = 4
let spectrum: Uint8Array<ArrayBuffer> | undefined
// Each band's recent loudest and quietest, easing back towards each other, which its level is measured between.
// Treble carries far less energy than bass, so without this one column would always be full and another always
// empty. The analyser's values are already in decibels, so a band only ever moves within a narrow slice of them.
const peaks = [0, 0, 0]
const lows = [255, 255, 255]
// Filled in place each frame, rather than a new array every time
const bands = [0, 0, 0]

// How loud each band is right now, 0 to 1 between its recent quietest and loudest. Read once a frame by the meter.
function levels() {
  if (!analyser) return bands.fill(0)
  spectrum ??= new Uint8Array(analyser.frequencyBinCount)
  analyser.getByteFrequencyData(spectrum)

  for (let band = 0; band < BANDS.length; band++) {
    const [from, to] = BANDS[band]!
    let sum = 0
    for (let bin = from; bin < to; bin++) sum += spectrum[bin] ?? 0
    const value = sum / (to - from)
    const peak = (peaks[band] = Math.max(value, (peaks[band] ?? 0) - 0.15))
    const low = (lows[band] = Math.min(value, (lows[band] ?? 255) + 0.15))
    bands[band] = value < FLOOR ? 0 : (value - low) / Math.max(peak - low, 24)
  }
  return bands
}

export function useBriefMusic() {
  const track = computed(() => TRACKS[index.value]?.name)

  // From a press, so everything that has to start inside one does: the context, and the deck's play()
  function next() {
    context ??= new AudioContext()
    if (context.state === 'suspended') context.resume().catch(() => {})
    setup(context)

    const from = current
    if (from) release(from, CROSSFADE)
    current = undefined

    index.value = index.value + 1 < TRACKS.length ? index.value + 1 : -1
    if (index.value < 0) return
    play(decks.find((deck) => deck !== from) ?? decks[0]!, index.value)
  }

  function stop(seconds = 0.5) {
    index.value = -1
    if (current) release(current, seconds)
    current = undefined
  }

  return { track, next, stop, levels }
}
