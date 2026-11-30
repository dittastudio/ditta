<script lang="ts" setup>
// A setting pill's word, on the brief's intro. When it changes (music's track, the colour's name), it blurs out and the
// new one comes into focus with the timings of the settings tip above the nav (BriefNavTip), though one after the
// other: once the old word has gone, the pill eases to the new word's width, and the new word fades in as it settles.
interface Props {
  text: string
}

const { text } = defineProps<Props>()

const box = useTemplateRef('box')
const reducedMotion = useAtMedia('(prefers-reduced-motion: reduce)')

let from = 0

// The laid-out width, not the one on screen: the button scales down while it's pressed, and measuring through that
// would start the tween a few percent narrow, a jump on every click
const widthOf = (el: Element) => Number.parseFloat(getComputedStyle(el).width)

function onBeforeLeave() {
  if (box.value) from = widthOf(box.value)
}

function onEnter(el: Element) {
  if (reducedMotion.value || !box.value) return
  const to = widthOf(el)
  const easing = getComputedStyle(el).getPropertyValue('--ease-outCubic')
  // It holds the old width until the old word has faded (brief-tip's leave), then eases, nearly settled as the new
  // one fades in
  box.value.animate({ width: [`${from}px`, `${to}px`] }, { duration: 300, delay: 180, easing, fill: 'backwards' })
}
</script>

<template>
  <span
    ref="box"
    class="inline-grid justify-items-start *:col-start-1 *:row-start-1"
  >
    <Transition
      name="brief-tip"
      enter-active-class="brief-tip-enter-active delay-300"
      enter-from-class="opacity-0 blur-2xs"
      leave-to-class="opacity-0 blur-2xs"
      :css="!reducedMotion"
      @before-leave="onBeforeLeave"
      @enter="onEnter"
    >
      <span
        :key="text"
        class="whitespace-nowrap"
      >
        {{ text }}
      </span>
    </Transition>
  </span>
</template>
