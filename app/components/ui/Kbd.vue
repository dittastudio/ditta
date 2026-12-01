<script lang="ts" setup>
// Purely visual: the shortcut is announced through aria-keyshortcuts on whatever it triggers. Presses only under a
// held label or button, not any :active ancestor, as body is :active on every click. Showing lives on the outer <kbd>
// and pressing on the inner key, so the two never fight over opacity.
// `tone="fixed"`: keys on buttons of different colours (Next, Back) would otherwise read as different sizes.
// `showInPreview: false`: for keys that leave as the settings row comes in, but would still take their room as they go.

interface Props {
  tone?: 'current' | 'fixed'
  showInPreview?: boolean
}

const { tone = 'current', showInPreview = true } = defineProps<Props>()

const tones = {
  current: 'bg-current/8 text-10 inset-ring-current/15',
  fixed: 'bg-white/10 text-14 text-white inset-ring-white/20',
}

const press =
  'transition-[translate,opacity] duration-100 ease-outCubic key-down:opacity-60 motion-safe:key-down:translate-y-px motion-reduce:transition-none'
const visibility =
  'hidden opacity-0 scale-95 blur-2xs transition-[display,opacity,scale,filter] transition-discrete duration-200 ease-outCubic in-data-shortcuts:inline-flex in-data-shortcuts:scale-100 in-data-shortcuts:blur-none in-data-shortcuts:duration-300 in-data-shortcuts:ease-outQuart in-data-[shortcuts=on]:opacity-100 in-data-[shortcuts=preview]:opacity-50 starting:in-data-shortcuts:opacity-0 starting:in-data-shortcuts:scale-90 starting:in-data-shortcuts:blur-xs only-touch:hidden! motion-reduce:scale-100 motion-reduce:blur-none motion-reduce:starting:in-data-shortcuts:scale-100 motion-reduce:starting:in-data-shortcuts:blur-none'
</script>

<template>
  <kbd
    :class="[visibility, { 'in-data-[shortcuts=preview]:hidden!': !showInPreview }]"
    aria-hidden="true"
  >
    <span
      class="grid size-5 place-items-center rounded-4 font-mono font-medium leading-none inset-ring after:col-start-1 after:row-start-1 after:place-self-stretch after:rounded-4 after:shadow-key after:transition-opacity after:duration-100 after:ease-outCubic key-down:after:opacity-0 motion-reduce:after:transition-none"
      :class="[press, tones[tone]]"
      ><span class="col-start-1 row-start-1"><slot /></span
    ></span>
  </kbd>
</template>
