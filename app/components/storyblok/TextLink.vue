<script lang="ts" setup>
import type { StoryblokVueRichTextProps, StoryblokVueRichTextRenderContext } from '@storyblok/vue'
import type { Component } from 'vue'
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

const link = shallowRef<Component>(NuxtLink)

// Touch and reduced motion keep the plain CSS underline and never download the plucky string
onMounted(async () => {
  if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
    link.value = (await import('@/components/ui/StringLink.vue')).default
  }
})
</script>

<template>
  <component
    :is="link"
    :to="to"
    :target="attrs?.target || undefined"
  >
    <slot />
  </component>
</template>
