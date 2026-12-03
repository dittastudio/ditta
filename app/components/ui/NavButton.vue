<script lang="ts" setup>
import { defineSound } from '@web-kits/audio'
import { hover } from '@@/.web-kits/core'

interface Props {
  variant?: 'primary' | 'secondary' | 'danger' | 'accent' | 'plain'
  isSquare?: boolean
  size?: 'small' | 'medium'
  isPressed?: boolean
}

// undefined rather than false, so a button that isn't a switch doesn't announce itself as an off one
const { variant = 'secondary', isSquare = false, size = 'medium', isPressed = undefined } = defineProps<Props>()

const variants = {
  primary: 'bg-white/15 text-white only-hover:hover:bg-white/25',
  secondary: 'text-grey/70 only-hover:hover:bg-white/15 only-hover:hover:text-white',
  danger: 'bg-coral/15 text-coral only-hover:hover:bg-coral/25',
  accent: 'bg-accent/15 text-accent only-hover:hover:bg-accent/25',
  plain: 'only-hover:hover:bg-current/(--nav-button-tint)',
}

const sizes = {
  medium: { text: 'text-14 md:text-16', height: 'h-(--brief-nav-button)', square: 'w-(--brief-nav-button)' },
  small: { text: 'text-12 md:text-14', height: 'h-9', square: 'w-12' },
}

const soundHover = defineSound(hover)
const { playHover } = useAudio()
</script>

<template>
  <button
    type="button"
    class="group/button flex shrink-0 items-center justify-center rounded-16 corner-shape-squircle font-medium whitespace-nowrap transition-[background-color,color,scale] duration-hover ease-outCubic active:scale-96 aria-disabled:pointer-events-none aria-disabled:opacity-40"
    :class="[variants[variant], sizes[size].text, sizes[size].height, isSquare ? sizes[size].square : 'px-[1em]']"
    :role="isPressed === undefined ? undefined : 'switch'"
    :aria-checked="isPressed"
    @pointerenter="playHover($event, soundHover)"
  >
    <slot />
  </button>
</template>
