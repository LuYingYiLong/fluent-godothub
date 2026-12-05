<script setup lang="ts">
import { computed } from 'vue'
import type { LucideIcon } from 'lucide-vue-next'
import { FontIcon } from 'winuionweb'
import { useIconPlatform } from '@renderer/composables/useIconPlatform'

interface Props {
  windows?: string
  fallback: LucideIcon
  size?: number
  strokeWidth?: number
  label?: string
}

const props = withDefaults(defineProps<Props>(), {
  size: 20,
  strokeWidth: 2
})

const { preferFluentIcons } = useIconPlatform()
const useWindowsIcon = computed(() => preferFluentIcons.value && Boolean(props.windows))
</script>

<template>
  <span
    class="app-icon"
    :style="{ width: `${props.size}px`, height: `${props.size}px` }"
    :role="props.label ? 'img' : undefined"
    :aria-label="props.label || undefined"
    :aria-hidden="props.label ? undefined : true"
  >
    <FontIcon
      v-if="useWindowsIcon"
      :Glyph="props.windows"
      FontFamily="Segoe Fluent Icons"
      :FontSize="props.size"
      :Width="props.size"
      :Height="props.size"
      Foreground="currentColor"
      aria-hidden="true"
    />
    <component
      :is="props.fallback"
      v-else
      :size="props.size"
      :stroke-width="props.strokeWidth"
      color="currentColor"
      aria-hidden="true"
      focusable="false"
    />
  </span>
</template>

<style scoped>
.app-icon {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  color: inherit;
  line-height: 1;
  vertical-align: middle;
}
</style>
