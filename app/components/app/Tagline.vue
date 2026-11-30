<script lang="ts" setup>
interface Props {
  text?: string
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p'
}

const { text, as = 'p' } = defineProps<Props>()

const appStore = useAppStore()
const taglineReady = ref(false)

onMounted(async () => {
  await wait(150)

  taglineReady.value = true
})

const isDark = computed(() => appStore.getTheme === 'dark' || appStore.getTheme === 'ash')

const taglineClass = computed(() => ({
  'text-white': isDark.value,
  'text-black': !isDark.value,
  'opacity-0 scale-95': !taglineReady.value,
  'opacity-100 scale-100': taglineReady.value,
}))
</script>

<template>
  <div
    class="pointer-events-none w-full transition-[opacity,scale] duration-400 ease-outCubic"
    :class="taglineClass"
  >
    <component
      :is="as"
      class="wrapper text-center text-16 md:text-navigation transition-colors duration-fade ease-outCubic"
    >
      <span class="pointer-events-auto">
        {{ text }}
      </span>
    </component>
  </div>
</template>
