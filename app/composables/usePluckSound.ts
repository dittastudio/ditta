import { getDestination } from '@web-kits/audio'

const TUNING = [82.41, 110, 146.83, 196, 246.94, 329.63] // Hz, standard tuning from low E to high E
const SECONDS = 4

// Karplus–Strong: a burst of noise one period long, fed back through a two-point average that dulls it a little on
// every pass, rings and fades like a plucked string. A harder pluck starts brighter and louder.
const renderString = (context: AudioContext, hz: number, strength: number) => {
  const sampleRate = context.sampleRate
  const buffer = context.createBuffer(1, sampleRate * SECONDS, sampleRate)
  const out = buffer.getChannelData(0)
  const period = Math.max(2, Math.round(sampleRate / hz - 0.5)) // averaging two samples adds half a sample of delay
  const t60 = 4.5 * (TUNING[0]! / hz) ** 0.35 // seconds to fade 60dB; higher strings die sooner
  const loss = 10 ** (-3 / (hz * t60))
  const brightness = 0.3 + 0.5 * strength
  let noise = 0
  let peak = 0

  for (let i = 0; i < period; i++) {
    noise += brightness * (Math.random() * 2 - 1 - noise)
    out[i] = noise
    peak = Math.max(peak, Math.abs(noise))
  }

  for (let i = period + 1; i < out.length; i++) {
    out[i]! += loss * 0.5 * (out[i - period]! + out[i - period - 1]!)
    peak = Math.max(peak, Math.abs(out[i]!))
  }

  const gain = (0.25 + 0.35 * strength) / peak
  for (let i = 0; i < out.length; i++) out[i]! *= gain

  return buffer
}

// Rendered fresh on every pluck (~1ms), so its noise, like a real pick, never sounds the same twice
const string = defineBuffer(renderString)
let analyser: AnalyserNode | undefined
const soloing = shallowRef<AnalyserNode>() // set from the moment the solo sounds until it ends or is stopped
let isSoloQueued = false // from the pluck that asked for it, so a pluck while it loads can't sneak in

const solo = defineSample('/sounds/solo.opus', (context) => {
  if (!analyser) {
    analyser = context.createAnalyser()
    analyser.fftSize = 4096 // enough samples past the first rising zero for the widest underline at 1px each
    analyser.connect(getDestination())
  }

  soloing.value = analyser
  return analyser
})

const { isAudioOn } = useAudio()
const soloingReadonly = computed(() => soloing.value)
let plucks = 0
let stopsOnNavigate = false

// Plays the next string, low E up to high E, then the solo. Plucks are ignored until the solo is over.
const playPluck = (strength: number) => {
  if (!isAudioOn.value || isSoloQueued) return

  const next = plucks++ % (TUNING.length + 1)

  solo.load()

  if (next < TUNING.length) return void string.play(TUNING[next]!, strength)

  isSoloQueued = true
  void solo.play().then(() => {
    isSoloQueued = false
    soloing.value = undefined
  })
}

/**
 * The string sounds, shared across every link: `playPluck(strength)` with strength 0–1, and `soloing`, the solo's
 * analyser while it plays.
 */
export const usePluckSound = () => {
  // The solo belongs to the page it was played on
  if (!stopsOnNavigate) {
    stopsOnNavigate = true
    useRouter().afterEach((to, from) => {
      if (to.path !== from.path) solo.stop()
    })
  }

  return { playPluck, soloing: soloingReadonly }
}
