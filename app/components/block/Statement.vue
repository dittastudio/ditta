<script lang="ts" setup>
import type { Themes } from '@/types/app'
import type { Block } from '#storyblok-schema'

interface Props {
  block: Block<'block_statement'>
}

const { block } = defineProps<Props>()
</script>

<template>
  <div
    v-editable="block"
    class="wrapper flex flex-col gap-10 md:gap-20 justify-center"
    :class="{
      'pt-(--app-vertical-rhythm)': block.spacing_top,
      'pb-(--app-vertical-rhythm)': block.spacing_bottom,
    }"
  >
    <div
      v-if="storyblokRichTextContent(block.text)"
      class="prose text-pretty prose-p:text-title"
    >
      <StoryblokText :html="block.text" />
    </div>

    <div
      v-if="block.cta?.length"
      class="flex flex-wrap gap-4"
    >
      <template
        v-for="button in block.cta"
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
