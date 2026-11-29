<script lang="ts" setup>
import { defineSound } from '@web-kits/audio'
import { toggleOff, toggleOn } from '@@/.web-kits/core'
import IconKeyboard from '@/assets/icons/keyboard.svg'

// The keyboard shortcuts setting, in the nav's settings row: a keyboard icon that turns the accent while on.
// Hovering it, or reaching it with Tab, shows the brief's keys faintly (see UiKbd), so it's clear what it turns on.
// A click to focus doesn't count: the pointer is already previewing. Labelled, it's a pill with its name, as on the
// brief's intro.
interface Props {
  labelled?: boolean
}

const { labelled = false } = defineProps<Props>()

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
    :square="!labelled"
    :variant="brief.settings.shortcuts ? 'accent' : 'secondary'"
    :class="labelled && ['gap-2', { 'bg-white/7.5': !brief.settings.shortcuts }]"
    :pressed="brief.settings.shortcuts"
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
      v-if="labelled"
      text="Keyboard"
    />
  </UiNavButton>
</template>
