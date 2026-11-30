<script lang="ts" setup>
import { useEventListener, useMutationObserver } from '@vueuse/core'
import { gsap } from 'gsap'

// A word just above the nav naming the button under the pointer (the settings cog, or one in the settings row), and
// its state where it's a switch (each button's data-tip). It leans from the button's centre a third of the way towards
// the pointer, its caret staying on the button. Moving along the row it glides to the next button, its word and width
// morphing, and a beat's grace covers the gaps between them so it doesn't blink out on the way. Mouse only: touch has
// no hover, and the buttons' own labels serve screen readers.
//
interface Props {
  group: HTMLElement | null
}

const { group } = defineProps<Props>()

const CARET = 5
const CARET_HALF_WIDTH = 5
const RADIUS = 8
const LEAN = 0.33
const SHOW_DELAY = 150
const HIDE_GRACE = 250
// Back within this of going, it comes straight back rather than waiting again
const WARM = 400

const tip = useTemplateRef('tip')
const outline = useTemplateRef('outline')
const shape = useTemplateRef('shape')
const body = useTemplateRef('body')
const measurer = useTemplateRef('measurer')

const label = ref('')
// The word crossfades only while it's showing, so it never fades in under a tip that's fading in too
const swapping = ref(false)
const reducedMotion = useAtMedia('(prefers-reduced-motion: reduce)')

const target = shallowRef<HTMLElement | null>(null)
let shown = false
let pointerX = 0
let hiddenAt = -Infinity
let showTimer: ReturnType<typeof setTimeout> | undefined
let hideTimer: ReturnType<typeof setTimeout> | undefined

// Tweened apart from the elements and drawn in render, so the shape and caret always agree
const pos = { x: 0, caret: 0 }
const size = { width: 0 }
let height = 0

const layers = () => [outline.value, body.value].filter(Boolean)

// The pill and its caret as one shape, so the caret grows out of it with no seam
function path(w: number, h: number, c: number) {
  const r = Math.min(RADIUS, h / 2)
  const e = 0.5
  return [
    `M ${r + e} ${e} H ${w - r - e} A ${r} ${r} 0 0 1 ${w - e} ${r + e} V ${h - r - e}`,
    `A ${r} ${r} 0 0 1 ${w - r - e} ${h - e} H ${c + CARET_HALF_WIDTH}`,
    `L ${c + 1} ${h + CARET - 1.5} Q ${c} ${h + CARET - e} ${c - 1} ${h + CARET - 1.5}`,
    `L ${c - CARET_HALF_WIDTH} ${h - e} H ${r + e} A ${r} ${r} 0 0 1 ${e} ${h - r - e} V ${r + e}`,
    `A ${r} ${r} 0 0 1 ${r + e} ${e} Z`,
  ].join(' ')
}

function render() {
  if (!tip.value || !body.value) return
  const w = size.width
  const left = pos.x - w / 2
  const c = gsap.utils.clamp(RADIUS + CARET_HALF_WIDTH, w - RADIUS - CARET_HALF_WIDTH, pos.caret - left)
  const d = path(w, height, c)

  // Through gsap, which owns the tip's transform for its rise (it folds a CSS translate into its own)
  gsap.set(tip.value, { x: left, transformOrigin: `${c}px 100%` })
  body.value.style.width = `${w}px`
  shape.value?.setAttribute('d', d)
}

const xTo = gsap.quickTo(pos, 'x', { duration: 0.3, ease: 'power3.out', onUpdate: render })
const caretTo = gsap.quickTo(pos, 'caret', { duration: 0.3, ease: 'power3.out', onUpdate: render })

function aim(animate: boolean) {
  const base = tip.value?.offsetParent?.getBoundingClientRect().left ?? 0
  const rect = target.value?.getBoundingClientRect()
  if (!rect) return
  const centre = rect.left + rect.width / 2 - base
  const x = reducedMotion.value ? centre : centre + (pointerX - base - centre) * LEAN

  if (animate && !reducedMotion.value) {
    xTo(x)
    caretTo(centre)
  } else {
    xTo(x, x)
    caretTo(centre, centre)
    render()
  }
}

function setLabel(text: string, animate: boolean) {
  swapping.value = animate && !reducedMotion.value
  label.value = text
  if (!measurer.value) return
  measurer.value.textContent = text
  const width = measurer.value.offsetWidth
  height = measurer.value.offsetHeight

  if (swapping.value) {
    gsap.to(size, { width, duration: 0.3, ease: 'power3.out', overwrite: true, onUpdate: render })
  } else {
    gsap.killTweensOf(size)
    size.width = width
    render()
  }
}

function show(button: HTMLElement) {
  target.value = button
  shown = true
  setLabel(button.dataset.tip ?? '', false)
  aim(false)

  if (reducedMotion.value) {
    gsap.fromTo(layers(), { opacity: 0 }, { opacity: 1, duration: 0.15, ease: 'power2.out', overwrite: true })
    return
  }
  gsap.fromTo(tip.value, { y: 4, scale: 0.96 }, { y: 0, scale: 1, duration: 0.2, ease: 'power4.out', overwrite: true })
  gsap.fromTo(layers(), { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power4.out', overwrite: true })
  gsap.fromTo(
    layers(),
    { filter: 'blur(2px)' },
    { filter: 'blur(0px)', duration: 0.2, ease: 'power4.out', clearProps: 'filter' },
  )
}

function retarget(button: HTMLElement) {
  target.value = button
  setLabel(button.dataset.tip ?? '', true)
  aim(true)
}

function hide() {
  shown = false
  hiddenAt = performance.now()
  target.value = null
  const duration = reducedMotion.value ? 0.15 : 0.12
  gsap.to(layers(), { opacity: 0, duration, ease: 'power2.out', overwrite: true })
  if (!reducedMotion.value) gsap.to(tip.value, { y: 2, duration, ease: 'power2.out', overwrite: true })
}

const tipOf = (node: EventTarget | null) =>
  node instanceof Element && group?.contains(node) ? node.closest<HTMLElement>('[data-tip]') : null

useEventListener(
  () => group,
  'pointerover',
  (event: PointerEvent) => {
    const button = tipOf(event.target)
    if (event.pointerType !== 'mouse' || !button) return
    clearTimeout(hideTimer)
    pointerX = event.clientX

    if (shown) {
      if (button !== target.value) retarget(button)
      return
    }
    clearTimeout(showTimer)
    if (performance.now() - hiddenAt < WARM) show(button)
    else showTimer = setTimeout(() => show(button), SHOW_DELAY)
  },
)

useEventListener(
  () => group,
  'pointermove',
  (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return
    pointerX = event.clientX
    if (shown) aim(true)
  },
)

// Off a button for anything but another one: the gap, ✕, or out of the nav altogether
useEventListener(
  () => group,
  'pointerout',
  (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || tipOf(event.relatedTarget)) return
    clearTimeout(showTimer)
    if (shown) {
      clearTimeout(hideTimer)
      hideTimer = setTimeout(hide, HIDE_GRACE)
    }
  },
)

// A press changes the button's state, and so its word
useMutationObserver(
  target,
  () => {
    if (shown && target.value) setLabel(target.value.dataset.tip ?? '', true)
  },
  { attributeFilter: ['data-tip'] },
)

onBeforeUnmount(() => {
  clearTimeout(showTimer)
  clearTimeout(hideTimer)
  gsap.killTweensOf([pos, size, tip.value, ...layers()])
})
</script>

<template>
  <div
    ref="tip"
    class="pointer-events-none absolute bottom-full left-0 mb-1 pb-1.25"
    aria-hidden="true"
  >
    <svg
      ref="outline"
      class="absolute inset-0 size-full overflow-visible opacity-0"
    >
      <path
        ref="shape"
        class="fill-ash"
      />
    </svg>

    <div
      ref="body"
      class="relative h-7 text-12 leading-4 font-medium whitespace-nowrap text-white opacity-0"
    >
      <Transition
        name="brief-tip"
        :css="swapping"
      >
        <span
          :key="label"
          class="absolute top-1.5 left-1/2 -translate-x-1/2"
        >
          {{ label }}
        </span>
      </Transition>
    </div>

    <span
      ref="measurer"
      class="invisible absolute top-0 left-0 px-2.5 py-1.5 text-12 leading-4 font-medium whitespace-nowrap"
    />
  </div>
</template>
