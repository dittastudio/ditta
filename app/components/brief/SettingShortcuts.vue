<script lang="ts" setup>
import { defineSound } from '@web-kits/audio'
import { toggleOff, toggleOn } from '@@/.web-kits/core'
import IconKeyboard from '@/assets/icons/keyboard.svg'

// Hover or Tab previews the brief's keys (see UiKbd) so it's clear what this turns on. A click to focus doesn't
// count: the pointer is already previewing.
interface Props {
  isLabelled?: boolean
}

const { isLabelled = false } = defineProps<Props>()

const brief = useBriefStore()

const soundToggleOn = defineSound(toggleOn)
const soundToggleOff = defineSound(toggleOff)
const { play } = useAudio()

function toggle() {
  brief.settings.shortcuts = !brief.settings.shortcuts
  play(brief.settings.shortcuts ? soundToggleOn : soundToggleOff)
}

function preview(on: boolean) {
  brief.previewShortcuts = on
}

function onFocus(event: FocusEvent) {
  if ((event.target as HTMLElement).matches(':focus-visible')) preview(true)
}

// The setting goes with the row, so a preview can't outlive it
onBeforeUnmount(() => preview(false))
</script>

<template>
  <UiNavButton
    :is-square="!isLabelled"
    :variant="brief.settings.shortcuts ? 'accent' : 'secondary'"
    :class="isLabelled && ['gap-2', { 'bg-white/7.5': !brief.settings.shortcuts }]"
    :is-pressed="brief.settings.shortcuts"
    aria-label="Keyboard shortcuts"
    :data-tip="brief.settings.shortcuts ? 'Shortcuts on' : 'Shortcuts off'"
    @click="toggle"
    @pointerenter="preview(true)"
    @pointerleave="preview(false)"
    @focus="onFocus"
    @blur="preview(false)"
  >
    <IconKeyboard
      class="size-4.5"
      aria-hidden="true"
    />
    <BriefSettingLabel
      v-if="isLabelled"
      text="Keyboard"
    />
  </UiNavButton>
</template>
