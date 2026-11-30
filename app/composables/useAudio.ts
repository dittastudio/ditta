import { ensureReady, defineSound, getDestination } from '@web-kits/audio'
import { toggleOn, toggleOff } from '@@/.web-kits/playful'

const isAudioOn = ref(false)
const soundOn = defineSound(toggleOn)
const soundOff = defineSound(toggleOff)

const samples = new Map<string, Promise<AudioBuffer>>() // decoded once per URL, shared across components
const voices = new Set<AudioBufferSourceNode>() // every sample playing, so turning audio off silences them
let mutes = 0 // a play still waiting on its sample when this moves on was muted, even if audio has come back on since

const stopVoices = (playing: Set<AudioBufferSourceNode>) => playing.forEach((voice) => voice.stop())

const loadSample = (url: string) => {
  let sample = samples.get(url)

  if (!sample) {
    // Downloads while the context starts, rather than after
    const data = fetch(url).then((response) => response.arrayBuffer())
    sample = Promise.all([ensureReady(), data]).then(([context, buffer]) => context.decodeAudioData(buffer))
    sample.catch(() => samples.delete(url)) // let a failed load try again
    samples.set(url, sample)
  }

  return sample
}

// A buffer played through the same output as the synthesised sounds: no <audio> latency, overlapping plays,
// and stopped when audio is turned off or the component that defined it unmounts. `output` routes it through a
// node of its own (e.g. an analyser) on the way.
export const defineBuffer = <Args extends unknown[]>(
  getBuffer: (context: AudioContext, ...args: Args) => AudioBuffer | Promise<AudioBuffer>,
  output: (context: AudioContext) => AudioNode = getDestination,
) => {
  const playing = new Set<AudioBufferSourceNode>()
  let stops = 0 // a play still waiting on its buffer when this moves on has been stopped

  // Resolves when the buffer ends or is stopped, or straight away if it can't play
  const play = async (...args: Args) => {
    if (!isAudioOn.value) return

    const stopsAtStart = stops
    const mutesAtStart = mutes
    const context = await ensureReady().catch(() => undefined)
    const buffer = context && (await Promise.resolve(getBuffer(context, ...args)).catch(() => undefined))
    if (!context || !buffer || mutes !== mutesAtStart || stops !== stopsAtStart) return

    const voice = context.createBufferSource()
    voice.buffer = buffer
    voice.connect(output(context))
    voices.add(voice)
    playing.add(voice)

    return new Promise<void>((resolve) => {
      voice.onended = () => {
        voices.delete(voice)
        playing.delete(voice)
        resolve()
      }
      voice.start()
    })
  }

  const stop = () => {
    stops++
    stopVoices(playing)
  }

  if (getCurrentScope()) onScopeDispose(stop)

  return { play, stop }
}

export const defineSample = (url: string, output?: (context: AudioContext) => AudioNode) => ({
  ...defineBuffer(() => loadSample(url), output),
  load: () => void loadSample(url).catch(() => {}),
})

export const useAudio = () => {
  const toggle = async () => {
    await ensureReady()

    isAudioOn.value = !isAudioOn.value

    if (isAudioOn.value) {
      soundOn()
    } else {
      mutes++
      stopVoices(voices)
      soundOff()
    }
  }

  // Off without the off sound, and anything already playing finishes, as when the brief is cleared back to its intro
  const mute = () => {
    isAudioOn.value = false
  }

  const play = (sound: () => void) => {
    if (isAudioOn.value) sound()
  }

  // Hover sounds are for a mouse. A tap fires pointerenter too, and would play one on every press.
  const playHover = (event: PointerEvent, sound: () => void) => {
    if (event.pointerType === 'mouse') play(sound)
  }

  return { isAudioOn: readonly(isAudioOn), toggle, mute, play, playHover }
}
