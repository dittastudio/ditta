<script lang="ts" setup>
interface Props {
  variant?: 'secondary' | 'plain'
  // Turns the accent while on, as the brief's settings do
  isHighlighted?: boolean
  // A pill with its name rather than a square, as on the brief's intro
  isLabelled?: boolean
}

const { variant = 'secondary', isHighlighted = false, isLabelled = false } = defineProps<Props>()

const { isAudioOn, toggle } = useAudio()
</script>

<template>
  <UiNavButton
    :is-square="!isLabelled"
    :variant="isHighlighted && isAudioOn ? 'accent' : variant"
    :class="isLabelled && ['gap-2', { 'bg-white/7.5': !isAudioOn }]"
    :is-pressed="isAudioOn"
    aria-label="Sound"
    @click="toggle"
  >
    <IconSound
      :is-on="isAudioOn"
      class="size-4.5"
    />
    <BriefSettingLabel
      v-if="isLabelled"
      text="Sound"
    />
  </UiNavButton>
</template>
