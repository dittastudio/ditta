<script lang="ts" setup>
import type { Themes } from '@/types/app'
import type { Block } from '#storyblok-schema'

interface Props {
  block: Block<'block_cta'>
}

const { block } = defineProps<Props>()
</script>

<template>
  <div
    v-editable="block"
    class="wrapper flex flex-col gap-10 md:gap-18 items-center text-center"
    :class="{
      'pt-(--app-vertical-rhythm)': block.spacing_top,
      'pb-(--app-vertical-rhythm)': block.spacing_bottom,
    }"
  >
    <p
      v-if="block.text"
      class="text-heading max-w-[24ch] text-balance mx-auto"
    >
      {{ block.text }}
    </p>

    <div
      v-if="block.button?.length"
      class="flex flex-wrap justify-center gap-4"
    >
      <template
        v-for="button in block.button"
        :key="button._uid"
      >
        <StoryblokLink
          v-if="button.link"
          :item="button.link"
        >
          <UiButton
            :text="button.text"
            :theme="button.theme as Themes"
          />
        </StoryblokLink>
      </template>
    </div>
  </div>
</template>
