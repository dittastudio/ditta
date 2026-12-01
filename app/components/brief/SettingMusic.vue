<script lang="ts" setup>
import IconMusic from '@/assets/icons/music.svg'
import IconEqualizer from '@/assets/icons/equalizer.svg'

interface Props {
  isLabelled?: boolean
}

const { isLabelled = false } = defineProps<Props>()

const { track, next } = useBriefMusic()
const reducedMotion = useAtMedia('(prefers-reduced-motion: reduce)')
</script>

<template>
  <UiNavButton
    :is-square="!isLabelled"
    :variant="track ? 'accent' : 'secondary'"
    :class="isLabelled && ['gap-2', { 'bg-white/7.5': !track }]"
    :aria-label="track ? `Music: ${track}` : 'Music'"
    :data-tip="track ?? 'Music off'"
    @click="next"
  >
    <span class="grid place-items-center *:col-start-1 *:row-start-1">
      <Transition name="brief-pop">
        <IconEqualizer
          v-if="track && reducedMotion"
          class="h-auto w-4.5"
          aria-hidden="true"
        />
        <BriefMusicMeter
          v-else-if="track"
          class="h-auto w-4.5"
        />
        <IconMusic
          v-else
          class="h-4 w-auto"
          aria-hidden="true"
        />
      </Transition>
    </span>
    <BriefSettingLabel
      v-if="isLabelled"
      :text="track ?? 'Music'"
    />
  </UiNavButton>
</template>
