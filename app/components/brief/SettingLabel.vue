<script lang="ts" setup>
// A setting pill's word, on the brief's intro. When it changes (music's track, the colour's name), the old word
// blurs out quickly, the pill eases to the new word's width, and the new word fades in as that width settles.
interface Props {
  text: string
}

const { text } = defineProps<Props>()

let from = 0

function onBeforeLeave(el: Element) {
  from = el.getBoundingClientRect().width
}

function onEnter(el: Element) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const to = el.getBoundingClientRect().width
  const easing = getComputedStyle(el).getPropertyValue('--ease-outCubic')
  el.animate({ width: [`${from}px`, `${to}px`] }, { duration: 250, easing })
}
</script>

<template>
  <Transition
    mode="out-in"
    enter-active-class="transition-[opacity,filter] delay-150 duration-hover ease-outCubic"
    leave-active-class="transition-[opacity,filter] duration-100 ease-outCubic"
    enter-from-class="opacity-0 blur-2xs"
    leave-to-class="opacity-0 blur-2xs"
    @before-leave="onBeforeLeave"
    @enter="onEnter"
  >
    <span
      :key="text"
      class="inline-block whitespace-nowrap"
    >
      {{ text }}
    </span>
  </Transition>
</template>
