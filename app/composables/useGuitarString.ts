import { useElementVisibility, useEventListener } from '@vueuse/core'
import type { MaybeElementRef } from '@vueuse/core'
import type { Ref, ShallowRef } from 'vue'

// One line of a (possibly wrapped) link's underline, in the svg's coordinates
export interface StringLine {
  x: number
  y: number
  width: number
}

interface Sim {
  y: Float32Array
  v: Float32Array
  k: number
  held: number // where the cursor holds it, 0-1 along its length, -1 when free
  heldY: number
  dir: number // which way it was caught, so crossing back lets go
  snap: number
  awake: boolean
}

const SEGMENTS = 32
const WAVE_SPEED = 3000 // px/s; like a real string, pitch falls as it lengthens (f = v / 2L)
const MIN_HZ = 5
const MAX_HZ = 12
const DAMPING = 9 // rings out in ~0.9s
const KINK_DAMPING = 300 // damps sharp bends much faster than the sway, so ringing stays smooth
const SNAP_EM = 0.8
const SLOW_SNAP = 0.6 // a slow drag slips off at this fraction of the full snap
const FAST_SPEED = 1.5 // px/ms for a full-strength pluck
const STEP = 1 / 2000 // explicit integration goes unstable above ~1 / (2·SEGMENTS·MAX_HZ)
const REST = 0.02
const WAVE_STEP = 3 // px between points while drawing the solo, fine enough to keep its detail
const WAVE_HEIGHT = 0.65 // of the snap distance at full volume
const WAVE_EASE = 0.45 // how far each frame moves towards the new waveform, so it flows rather than jumps
const WAVE_EDGE = 0.15 // fraction of the line at each end over which the solo tapers to the pinned ends
const QUIET = 0.15 // a string let go from less than this fraction of the snap barely moves, so makes no sound

const makeSim = (width: number): Sim => {
  const hz = Math.min(Math.max(WAVE_SPEED / (2 * width), MIN_HZ), MAX_HZ)

  return {
    y: new Float32Array(SEGMENTS + 1),
    v: new Float32Array(SEGMENTS + 1),
    k: (2 * SEGMENTS * hz) ** 2,
    held: -1,
    heldY: 0,
    dir: 0,
    snap: 0,
    awake: true, // one frame to draw it flat
  }
}

// A real string held at a point is two straight lines meeting at the finger. This bows it instead: two sine
// quarters that meet flat under the cursor, so the bend reads as a curve rather than an angle.
const bow = (sim: Sim, at: number, amplitude: number) => {
  const peak = Math.min(Math.max(at, 0.05), 0.95)

  for (let i = 1; i < SEGMENTS; i++) {
    const u = i / SEGMENTS
    sim.y[i] = amplitude * Math.sin((Math.PI / 2) * (u < peak ? u / peak : (1 - u) / (1 - peak)))
  }

  sim.v.fill(0)
  sim.awake = true
}

const step = (sim: Sim, dt: number) => {
  const { y, v, k } = sim

  if (sim.held >= 0) {
    bow(sim, sim.held, sim.heldY)
    return
  }

  for (let i = 1; i < SEGMENTS; i++) {
    const bend = y[i - 1]! - 2 * y[i]! + y[i + 1]!
    const kink = v[i - 1]! - 2 * v[i]! + v[i + 1]!

    v[i]! += (k * bend + KINK_DAMPING * kink - DAMPING * v[i]!) * dt
  }

  let moving = false

  for (let i = 1; i < SEGMENTS; i++) {
    y[i]! += v[i]! * dt
    moving ||= Math.abs(y[i]!) > REST || Math.abs(v[i]!) > 1
  }

  if (!moving) {
    y.fill(0)
    v.fill(0)
  }

  sim.awake = moving
}

const toPath = ({ x, y, width }: StringLine, offsets: Float32Array) => {
  const segments = offsets.length - 1
  const point = (i: number) => [x + (width * i) / segments, y + offsets[i]!] as const
  const xy = (px: number, py: number) => `${px.toFixed(2)} ${py.toFixed(2)}`
  let d = `M${xy(...point(0))}`

  // Curves through the midpoints so the bend reads as a string, not a polyline
  for (let i = 1; i < segments; i++) {
    const [px, py] = point(i)
    const [nx, ny] = point(i + 1)
    d += `Q${xy(px, py)} ${xy((px + nx) / 2, (py + ny) / 2)}`
  }

  return `${d}L${xy(...point(segments))}`
}

/**
 * Plucks `lines`, drawn as the svg's `<path>` children in order, when a mouse crosses them: the string catches on
 * the cursor, stretches with it and slips off past the snap distance. Paths are written directly, so ringing never
 * re-renders. The loop only runs while a string moves. `onPluck` gets how hard each was plucked, 0-1. While
 * `wave` holds an analyser, every string draws its waveform instead and ignores the cursor.
 */
export const useGuitarString = (
  target: MaybeElementRef,
  svg: Readonly<ShallowRef<SVGSVGElement | null>>,
  lines: Ref<StringLine[]>,
  em: Ref<number>,
  { onPluck, wave }: { onPluck?: (strength: number) => void; wave?: Readonly<Ref<AnalyserNode | undefined>> } = {},
) => {
  const isOnScreen = useElementVisibility(target)

  let sims: Sim[] = []
  let frame = 0
  let then = 0
  let last: { x: number; y: number; t: number } | undefined
  let samples = new Float32Array(0)
  let waves: Float32Array[] = []

  const drawWave = (analyser: AnalyserNode) => {
    if (samples.length !== analyser.fftSize) samples = new Float32Array(analyser.fftSize)
    analyser.getFloatTimeDomainData(samples)

    // Every frame starts on a rising zero crossing, as an oscilloscope triggers, so the shape holds still
    let start = 1
    while (start < samples.length / 2 && !(samples[start - 1]! < 0 && samples[start]! >= 0)) start++

    const max = WAVE_HEIGHT * SNAP_EM * em.value

    lines.value.forEach((line, i) => {
      const sim = sims[i]

      if (!sim) return

      // One sample per px on every line, so they all show the same signal at the same scale
      const points = Math.max(2, Math.ceil(line.width / WAVE_STEP))
      const offsets = waves[i]?.length === points + 1 ? waves[i]! : (waves[i] = new Float32Array(points + 1))

      for (let p = 0; p <= points; p++) {
        const u = p / points
        const taper = Math.sin((Math.PI / 2) * Math.min(Math.min(u, 1 - u) / WAVE_EDGE, 1))
        const sample = samples[Math.min(start + Math.round(u * line.width), samples.length - 1)]!
        offsets[p]! += (-Math.max(-1, Math.min(sample, 1)) * max * taper - offsets[p]!) * WAVE_EASE
      }

      // Kept on the sim too, so when the solo ends each string rings out from its last frame
      for (let s = 0; s <= SEGMENTS; s++) sim.y[s] = offsets[Math.round((s / SEGMENTS) * points)]!
      sim.v.fill(0)
      sim.held = -1
      sim.awake = true

      svg.value?.children[i]?.setAttribute('d', toPath(line, offsets))
    })
  }

  const tick = (now: number) => {
    if (wave?.value && isOnScreen.value) {
      drawWave(wave.value)
      then = now
      frame = requestAnimationFrame(tick)
      return
    }

    const elapsed = Math.min((now - then) / 1000, 1 / 30)
    const steps = Math.ceil(elapsed / STEP)
    let ringing = false

    then = now

    sims.forEach((sim, i) => {
      if (!sim.awake) return

      for (let s = 0; s < steps && sim.awake; s++) step(sim, elapsed / steps)

      svg.value?.children[i]?.setAttribute('d', toPath(lines.value[i]!, sim.y))
      ringing ||= sim.awake
    })

    frame = ringing ? requestAnimationFrame(tick) : 0
  }

  const wake = () => {
    if (frame) return
    then = performance.now()
    frame = requestAnimationFrame(tick)
  }

  const pluck = (amplitude: number) => {
    const strength = Math.min(Math.abs(amplitude) / (SNAP_EM * em.value), 1)
    if (strength >= QUIET) onPluck?.(strength)
  }

  const releaseAll = () => {
    sims.forEach((sim) => (sim.held = -1))
    last = undefined
  }

  watch(
    () => [wave?.value, isOnScreen.value],
    () => {
      waves = [] // each solo eases in from flat
      wake()
    },
  )

  watch(
    lines,
    (value) => {
      sims = value.map(({ width }) => makeSim(width))
      wake()
    },
    { flush: 'post' },
  )

  useEventListener(
    'pointermove',
    (event: PointerEvent) => {
      const prev = last
      last = { x: event.clientX, y: event.clientY, t: event.timeStamp }

      if (event.pointerType !== 'mouse' || !prev || !isOnScreen.value || !svg.value || wave?.value) return

      const origin = svg.value.getBoundingClientRect()
      const speed = Math.hypot(last.x - prev.x, last.y - prev.y) / Math.max(last.t - prev.t, 1)

      lines.value.forEach((line, i) => {
        const sim = sims[i]

        if (!sim) return

        const left = origin.left + line.x
        const dy = last!.y - (origin.top + line.y)
        const u = (last!.x - left) / line.width

        if (sim.held >= 0) {
          if (u < 0 || u > 1 || dy * sim.dir <= 0) {
            sim.held = -1
            pluck(sim.heldY)
          } else if (Math.abs(dy) >= sim.snap) {
            bow(sim, u, sim.snap * sim.dir)
            sim.held = -1
            pluck(sim.snap)
          } else {
            sim.held = u
            sim.heldY = dy
          }

          wake()
          return
        }

        const prevDy = prev.y - (origin.top + line.y)

        if (prevDy < 0 === dy < 0) return

        const crossX = prev.x + ((last!.x - prev.x) * prevDy) / (prevDy - dy)
        const at = (crossX - left) / line.width

        if (at < 0 || at > 1) return

        sim.dir = Math.sign(dy) || 1
        sim.snap = SNAP_EM * em.value * Math.min(Math.max(speed / FAST_SPEED, SLOW_SNAP), 1)

        // Too quick to catch in one frame: start it already plucked
        if (Math.abs(dy) >= sim.snap || u < 0 || u > 1) {
          bow(sim, at, sim.snap * sim.dir)
          pluck(sim.snap)
        } else {
          sim.held = u
          sim.heldY = dy
          sim.awake = true
        }

        wake()
      })
    },
    { passive: true },
  )

  // Leaving the window mid-pluck would otherwise hold the string until the cursor comes back
  useEventListener('pointerout', (event: PointerEvent) => {
    if (!event.relatedTarget) releaseAll()
  })

  onBeforeUnmount(() => cancelAnimationFrame(frame))
}
