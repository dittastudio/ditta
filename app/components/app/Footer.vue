<script lang="ts" setup>
import type { RichTextFieldValue } from '@storyblok/schema'
import { defineSound, type SoundDefinition } from '@web-kits/audio'

interface Props {
  text?: RichTextFieldValue | null
}

const { text } = defineProps<Props>()

const email = 'hello@ditta.studio'

const randomBetween = (min: number, max: number) => min + Math.random() * (max - min)

const createRobotBeep = (): SoundDefinition => ({
  layers: [0, 1, 2].map((index) => ({
    source: {
      type: 'square',
      frequency: { start: randomBetween(350, 1300), end: randomBetween(300, 2200) },
    },
    envelope: {
      attack: 0.003,
      decay: randomBetween(0.06, 0.12),
      sustain: randomBetween(0.15, 0.35),
      release: 0.03,
    },
    lfo: { type: 'sine', frequency: randomBetween(30, 75), depth: randomBetween(180, 420), target: 'frequency' },
    filter: { type: 'lowpass', frequency: randomBetween(4200, 6800) },
    gain: randomBetween(0.1, 0.2),
    delay: index * randomBetween(0.08, 0.16),
  })),
})

const { play, isAudioOn } = useAudio()

const playRobot = () => play(() => defineSound(createRobotBeep())())

const soundRage = defineSample('/sounds/beepboop.opus')

watch(isAudioOn, (on) => on && soundRage.load(), { immediate: true })

useMouseTilt(useTemplateRef('robot'))

const TEETH_FLICKER_DURATION_MS = 300
const TEETH_COUNT = 6

const flickeringTeeth = ref<Set<number>>(new Set())

let teethFlickerTimeout: ReturnType<typeof setTimeout> | null = null

const stopTeethFlicker = () => {
  if (teethFlickerTimeout) {
    clearTimeout(teethFlickerTimeout)
    teethFlickerTimeout = null
  }
  flickeringTeeth.value = new Set()
}

const randomTeethIndices = () => {
  const count = Math.floor(randomBetween(3, 7))
  const indices = [...Array(TEETH_COUNT).keys()]

  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[indices[i], indices[j]] = [indices[j]!, indices[i]!]
  }

  return new Set(indices.slice(0, count))
}

const startTeethFlicker = () => {
  if (teethFlickerTimeout) clearTimeout(teethFlickerTimeout)

  flickeringTeeth.value = randomTeethIndices()
  teethFlickerTimeout = setTimeout(() => {
    flickeringTeeth.value = new Set()
    teethFlickerTimeout = null
  }, TEETH_FLICKER_DURATION_MS)
}

let rageTimeout: ReturnType<typeof setTimeout> | null = null

const onRage = () => {
  stopTeethFlicker()
  playRage()
}

const onClick = () => {
  startTeethFlicker()
  playRobot()
}

const { inRage, shakeClass, click: onRobotClick, resetRage } = useRageClicks({ onClick, onRage })

const playRage = async () => {
  if (!isAudioOn.value) {
    rageTimeout = setTimeout(resetRage, RAGE_SILENT_HOLD)
    return
  }

  await soundRage.play()
  resetRage()
}

onUnmounted(() => {
  if (rageTimeout) clearTimeout(rageTimeout)
  stopTeethFlicker()
})
</script>

<template>
  <UiTheme
    as="footer"
    theme="dark"
    id="contact"
    class="min-h-screen flex"
  >
    <div class="relative wrapper w-full pt-25 md:pt-(--app-gutter-outer) pb-10 flex flex-col justify-between gap-6">
      <div class="flex flex-col items-start lg:flex-row justify-between max-lg:grow">
        <div
          v-if="storyblokRichTextContent(text)"
          :class="[
            'prose',
            'prose-string-links',
            'text-pretty',
            'prose-h2:text-heading',
            'prose-h2:max-w-[18em]',
            'prose-p:text-lead',
            'prose-p:text-beige',
            'prose-p:max-w-[23em]',
          ]"
        >
          <StoryblokText :html="text" />
        </div>

        <div
          class="max-lg:grow max-lg:w-full flex flex-col items-center justify-center max-lg:py-[calc(var(--app-vertical-rhythm)*0.5)] gap-6"
        >
          <div
            class="tappable cursor-pointer"
            aria-hidden="true"
            @mousedown.prevent
            @click="onRobotClick"
          >
            <div :class="{ pokeable: !inRage }">
              <div
                ref="robot"
                class="footer__robot relative lg:left-[-2.5%] h-36 md:h-50 aspect-336/278 rotate-(--tilt)"
                :class="shakeClass"
              >
                <div class="relative motion-safe:animate-bob">
                  <IconRobot
                    class="w-full h-full"
                    :is-raging="inRage"
                    :flickering-teeth="flickeringTeeth"
                  />

                  <span class="footer__eye footer__eye--left" />
                  <span class="footer__eye footer__eye--right" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <a
        class="footer__link block whitespace-nowrap text-center"
        href="mailto:hello@ditta.studio"
        aria-label="Email Ditta at hello@ditta.studio"
      >
        <UiTextMorph
          :min-weight="400"
          :text="email"
        />
      </a>
    </div>
  </UiTheme>
</template>

<style scoped>
.footer__link {
  font-size: min(calc(9.5vw + 6px), 177px);
}

.footer__robot {
  container-type: size;
}

.footer__eye {
  position: absolute;
  width: 9%;
  height: 5%;
  background-color: black;
  top: 51.9%;
  left: 29%;
  transition: transform 0.05s ease;
  transform: translate(calc((var(--mouse-x-percent) - 50) * 0.04cqw), calc((var(--mouse-y-percent) - 50) * 0.04cqh));
  pointer-events: none;

  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background-color: inherit;
    rotate: 90deg;
    scale: 1;
    animation: footer-eye-blink 10.27s ease infinite;
  }
}

@keyframes footer-eye-blink {
  0%,
  24.51%,
  25.87%,
  64.68%,
  66.05%,
  67.98%,
  69.35%,
  100% {
    scale: 1;
  }

  25.19%,
  65.37%,
  68.67% {
    scale: 0 1;
  }
}

.footer__eye--left {
  left: 29%;
}

.footer__eye--right {
  left: 62%;
}
</style>
