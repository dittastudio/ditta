<script lang="ts" setup>
import { useIntervalFn, usePreferredReducedMotion } from '@vueuse/core'

// The dots hold still under reduced motion: they're only decoration
const still = usePreferredReducedMotion().value === 'reduce'
const dots = ref(still ? 3 : 0)
if (!still) useIntervalFn(() => (dots.value = (dots.value + 1) % 4), 400)
</script>

<template>
  <span>
    <span class="sr-only">Sending…</span>
    <span aria-hidden="true"
      >Beepbooping<span
        v-for="dot in 3"
        :key="dot"
        :class="{ 'opacity-0': dot > dots }"
        >.</span
      ></span
    >
  </span>
</template>
