<script lang="ts" setup>
import IconReturn from '@/assets/icons/return.svg'
import IconShift from '@/assets/icons/shift.svg'

// Never on a preview: the settings row covers Next and Back, so the keys would only appear on them as they leave
// and push the row aside (see UiKbd).
interface Props {
  shift?: boolean
}

const { shift = false } = defineProps<Props>()
</script>

<template>
  <span class="flex gap-0.5">
    <UiKbd
      v-if="shift"
      tone="fixed"
      :preview="false"
      class="ml-2"
      ><IconShift class="size-3 fill-none"
    /></UiKbd>
    <UiKbd
      tone="fixed"
      :preview="false"
      :class="{ 'ml-2': !shift }"
      ><IconReturn class="size-3 fill-none"
    /></UiKbd>
  </span>
</template>
