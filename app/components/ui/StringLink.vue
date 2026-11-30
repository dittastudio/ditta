<script lang="ts" setup>
import { useResizeObserver } from '@vueuse/core'
import type { StringLine } from '@/composables/useGuitarString'

const svg = useTemplateRef<SVGSVGElement>('svg')
const link = computed(() => svg.value?.parentElement)

const canPluck = useAtMedia('(hover: hover) and (prefers-reduced-motion: no-preference)')
const ready = ref(false)
const lines = shallowRef<StringLine[]>([])
const em = ref(16)
const thickness = ref('1px')

// The svg is an inline-block sitting on the first line's baseline, so every line is measured from there. It's 1px
// with a -1px margin, not zero-size, because a zero-size svg doesn't paint even with overflow visible.
const measure = () => {
  if (!svg.value || !link.value) return

  const style = getComputedStyle(link.value)
  const origin = svg.value.getBoundingClientRect()
  const rects = [...link.value.getClientRects()]
  const offset = origin.height + (parseFloat(style.textUnderlineOffset) || 0)

  em.value = parseFloat(style.fontSize)
  thickness.value = style.textDecorationThickness
  lines.value = rects
    .filter((rect) => rect.width >= 1)
    .map((rect) => ({ x: rect.left - origin.left, y: rect.top - rects[0]!.top + offset, width: rect.width }))
}

// Swaps the CSS underline for the string only once everything is measured, so the two never show at once
watch(canPluck, async (can) => {
  ready.value = false

  if (!can) return

  await document.fonts.ready
  await nextTick()

  // Only links that were going to be underlined anyway
  if (!canPluck.value || !link.value || !getComputedStyle(link.value).textDecorationLine.includes('underline')) return

  measure()
  ready.value = true
})

useResizeObserver(
  () => link.value?.parentElement,
  () => ready.value && measure(),
)

const { playPluck, soloing } = usePluckSound()

useGuitarString(link, svg, lines, em, { onPluck: playPluck, wave: soloing })
</script>

<template>
  <NuxtLink :class="{ 'no-underline!': ready }">
    <svg
      v-if="canPluck"
      ref="svg"
      class="inline-block size-px -mr-px align-baseline overflow-visible pointer-events-none fill-none stroke-accent"
      :style="{ strokeWidth: thickness }"
      aria-hidden="true"
    >
      <template v-if="ready">
        <path
          v-for="line in lines"
          :key="`${line.x},${line.y}`"
          :d="`M${line.x} ${line.y}h${line.width}`"
        />
      </template>
    </svg>
    <slot />
  </NuxtLink>
</template>
