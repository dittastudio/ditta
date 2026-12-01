<script lang="ts" setup>
import { defineSound } from '@web-kits/audio'
import { hover } from '@@/.web-kits/core'

interface Props {
  // `primary` has a faint square at rest (Next). `secondary` is grey, its square only on hover. `danger` is coral on a
  // faint coral square (the clear confirm's Clear). `accent` is a setting that's on. `plain` takes the bar's own text
  // colour and tints on hover by --nav-button-tint, which the bar sets for its theme (see the Dock).
  variant?: 'primary' | 'secondary' | 'danger' | 'accent' | 'plain'
  // A square for an icon alone, rather than as wide as its text
  isSquare?: boolean
  // `medium` is the brief nav's; `small` the Dock's, its slimmer bar less its p-1
  size?: 'small' | 'medium'
  // Set, it's a switch, on or off
  isPressed?: boolean
}

// isPressed defaults to undefined rather than false, so a button that isn't a switch doesn't say it's an off one
const { variant = 'secondary', isSquare = false, size = 'medium', isPressed = undefined } = defineProps<Props>()

const variants = {
  primary: 'bg-white/15 text-white only-hover:hover:bg-white/25',
  secondary: 'text-grey/70 only-hover:hover:bg-white/15 only-hover:hover:text-white',
  danger: 'bg-coral/15 text-coral only-hover:hover:bg-coral/25',
  accent: 'bg-accent/15 text-accent only-hover:hover:bg-accent/25',
  plain: 'only-hover:hover:bg-current/(--nav-button-tint)',
}

const sizes = {
  medium: { height: 'h-(--brief-nav-button)', square: 'w-(--brief-nav-button)' },
  small: { height: 'h-9', square: 'w-12' },
}

const soundHover = defineSound(hover)
const { playHover } = useAudio()
</script>

<template>
  <button
    type="button"
    class="group/button flex shrink-0 items-center justify-center rounded-16 corner-shape-squircle text-14 font-medium whitespace-nowrap transition-[background-color,color,scale] duration-hover ease-outCubic active:scale-96 aria-disabled:pointer-events-none aria-disabled:opacity-40 md:text-16"
    :class="[variants[variant], sizes[size].height, isSquare ? sizes[size].square : 'px-4']"
    :role="isPressed === undefined ? undefined : 'switch'"
    :aria-checked="isPressed"
    @pointerenter="playHover($event, soundHover)"
  >
    <slot />
  </button>
</template>
