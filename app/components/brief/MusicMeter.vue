<script lang="ts" setup>
// The music button's levels, moving with the track: bass, mids and treble, each lighting up to four segments from the
// bottom. A beat lights its segments at once and they fall back one at a time, so it reads as a crisp, rhythmic meter
// rather than a jitter, and each segment eases on and off so a step never flickers. Unlit segments stay faint, so the
// icon keeps its shape in a quiet passage.
//
// Drawn straight to the segments each frame, and only those that change, rather than through Vue. It runs only while
// it's mounted, so only while settings are open and a track is playing. Reduced motion shows the still icon instead.
const ROWS = 4
const COLUMNS = 3
// How long a column holds before it drops a segment
const STEP_DOWN = 120
const CURVE = 1.4

const { levels } = useBriefMusic()
const meter = useTemplateRef('meter')

const shown = Array.from({ length: COLUMNS }, () => 0)
const steppedAt = Array.from({ length: COLUMNS }, () => 0)
let frame = 0

function draw(now: number) {
  const level = levels()
  // In the order they're drawn: each column top to bottom, left to right
  const segments = meter.value?.children

  for (let column = 0; column < COLUMNS; column++) {
    // Eased, so a column only fills on the loudest moments and spends most of its time in the middle
    const target = Math.round((level[column] ?? 0) ** CURVE * ROWS)
    const before = shown[column] ?? 0
    let after = before

    if (target > before) after = target
    else if (target < before && now - (steppedAt[column] ?? 0) >= STEP_DOWN) after = before - 1
    if (after === before) continue

    shown[column] = after
    steppedAt[column] = now
    // Segments are in rows from the top, so a column's lowest segment is its last
    for (let row = 0; row < ROWS; row++) {
      const lit = ROWS - row <= after
      ;(segments?.[column * ROWS + row] as SVGElement | undefined)?.style.setProperty('opacity', lit ? '1' : '')
    }
  }

  frame = requestAnimationFrame(draw)
}

onMounted(() => (frame = requestAnimationFrame(draw)))
onBeforeUnmount(() => cancelAnimationFrame(frame))
</script>

<template>
  <svg
    ref="meter"
    viewBox="0 0 21 14"
    aria-hidden="true"
  >
    <template
      v-for="column in COLUMNS"
      :key="column"
    >
      <rect
        v-for="row in ROWS"
        :key="row"
        :x="(column - 1) * 7.5"
        :y="(row - 1) * 3.75"
        width="6"
        height="2.25"
        rx="1.125"
        class="opacity-20 transition-opacity duration-[60ms] ease-outCubic"
      />
    </template>
  </svg>
</template>
