<script lang="ts" setup>
import IconMusic from '@/assets/icons/music.svg'
import IconEqualizer from '@/assets/icons/equalizer.svg'

// The music setting, in the nav's settings row: each press plays the next track, and the press after the last turns
// it off (see useBriefMusic). A note while it's off, and levels moving with the track while one plays, with the
// accent. The two cross in place, popping in and out as the nav's buttons do. Labelled, it's a pill naming the track,
// as on the brief's intro.
interface Props {
  labelled?: boolean
}

const { labelled = false } = defineProps<Props>()

const { track, next } = useBriefMusic()
// Levels that move with the track, or the still icon with reduced motion
const reducedMotion = useAtMedia('(prefers-reduced-motion: reduce)')
</script>

<template>
  <UiNavButton
    :square="!labelled"
    :variant="track ? 'accent' : 'secondary'"
    :class="labelled && ['gap-2', { 'bg-white/7.5': !track }]"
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
      v-if="labelled"
      :text="track ?? 'Music'"
    />
  </UiNavButton>
</template>
