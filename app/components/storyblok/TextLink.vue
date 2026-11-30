<script lang="ts" setup>
import type { StoryblokVueRichTextProps, StoryblokVueRichTextRenderContext } from '@storyblok/vue'
import type { Component, ComponentPublicInstance } from 'vue'
import { NuxtLink } from '#components'

interface Props {
  type: 'link'
  attrs: StoryblokVueRichTextProps['link']['attrs']
  // eslint-disable-next-line vue/prop-name-casing
  _key?: string
  context?: StoryblokVueRichTextRenderContext
}

defineOptions({ inheritAttrs: false })

const { attrs } = defineProps<Props>()

const to = computed(() => {
  const { href, linktype } = attrs ?? {}

  if (linktype === 'email') {
    return `mailto:${href}`
  }

  if (linktype === 'story') {
    return storyblokSlug(href ?? '')
  }

  return href ?? undefined
})

const el = useTemplateRef<ComponentPublicInstance>('el')
const link = shallowRef<Component>(NuxtLink)

// Touch, reduced motion and links that aren't underlined (outside `prose-links`) keep a plain link and never
// download the plucky string
onMounted(async () => {
  if (
    matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches &&
    getComputedStyle(el.value?.$el).textDecorationLine.includes('underline')
  ) {
    link.value = (await import('@/components/ui/StringLink.vue')).default
  }
})
</script>

<template>
  <component
    :is="link"
    ref="el"
    :to="to"
    :target="attrs?.target || undefined"
  >
    <slot />
  </component>
</template>
