<script lang="ts" setup>
import { gsap } from 'gsap'
import { defineSound } from '@web-kits/audio'
import { select } from '@@/.web-kits/playful'

// Named by the colour it's on, so a press is heard as the new colour
interface Props {
  isLabelled?: boolean
}

const { isLabelled = false } = defineProps<Props>()

const appStore = useAppStore()
const soundSelect = defineSound(select)
const { play } = useAudio()

const name = computed(() => appStore.accent.charAt(0).toUpperCase() + appStore.accent.slice(1))

// Each press pops the swatch from a touch smaller with a small overshoot, so quick presses each land as a step
const swatch = useTemplateRef('swatch')

function cycle() {
  appStore.cycleAccent()
  play(soundSelect)

  if (!swatch.value || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  gsap.fromTo(
    swatch.value,
    { scale: 0.85 },
    { scale: 1, duration: 0.4, ease: 'back.out(3)', overwrite: true, clearProps: 'transform' },
  )
}
</script>

<template>
  <UiNavButton
    :is-square="!isLabelled"
    :class="isLabelled && 'gap-2 bg-white/7.5'"
    :aria-label="`Colour: ${name}`"
    :data-tip="name"
    @click="cycle"
  >
    <span
      ref="swatch"
      class="block size-5 rounded-full bg-accent transition-colors duration-hover ease-outCubic"
      aria-hidden="true"
    />
    <BriefSettingLabel
      v-if="isLabelled"
      :text="name"
    />
  </UiNavButton>
</template>
