<script setup lang="ts">
import { computed, useSlots, type Component } from 'vue'
import { TextBlock } from 'winuionweb'

interface Props {
  header?: string | number
  description?: string | number
  headerIcon?: string | Component
  headerIconProps?: Record<string, unknown>
  actionIcon?: string | Component
  actionIconProps?: Record<string, unknown>
  actionIconToolTip?: string
  isClickEnabled?: boolean
  contentAlignment?: 'Right' | 'Left' | 'Vertical'
  isActionIconVisible?: boolean
  height?: string | number
  width?: string | number
}

const props = withDefaults(defineProps<Props>(), {
  header: '',
  description: '',
  headerIcon: '',
  headerIconProps: () => ({}),
  actionIcon: '\uE974',
  actionIconProps: () => ({}),
  actionIconToolTip: '',
  isClickEnabled: false,
  contentAlignment: 'Right',
  isActionIconVisible: true,
  height: '',
  width: ''
})

const emit = defineEmits<{ Click: [event: MouseEvent] }>()

const slots = useSlots()

const hasHeaderIcon = computed(() => Boolean(props.headerIcon) || Boolean(slots.HeaderIcon))
const hasHeaderContent = computed(
  () =>
    Boolean(props.header) ||
    Boolean(props.description) ||
    hasHeaderIcon.value ||
    Boolean(slots.Header) ||
    Boolean(slots.Description)
)
const isGlyphHeaderIcon = computed(() => typeof props.headerIcon === 'string')
const isGlyphActionIcon = computed(() => typeof props.actionIcon === 'string')

function cssLength(value: string | number): string {
  if (value === '' || value === undefined || value === null) return ''
  if (typeof value === 'number') return `${value}px`

  const trimmed = value.trim()
  return trimmed !== '' && !Number.isNaN(Number(trimmed)) ? `${trimmed}px` : value
}

const rootStyle = computed<Record<string, string>>(() => {
  const style: Record<string, string> = {}
  if (props.height !== '') style.minHeight = cssLength(props.height)
  if (props.width !== '') style.width = cssLength(props.width)
  return style
})

function handleClick(event: MouseEvent): void {
  if (props.isClickEnabled) emit('Click', event)
}
</script>

<template>
  <component
    :is="props.isClickEnabled ? 'button' : 'div'"
    class="win-settings-card"
    :class="{
      clickable: props.isClickEnabled,
      'content-left': props.contentAlignment === 'Left',
      'content-vertical': props.contentAlignment === 'Vertical',
      'has-header-content': hasHeaderContent
    }"
    :style="rootStyle"
    :type="props.isClickEnabled ? 'button' : undefined"
    :role="props.isClickEnabled ? undefined : 'group'"
    :title="props.actionIconToolTip || undefined"
    @click="handleClick"
  >
    <div class="win-settings-card-surface">
      <div v-if="props.contentAlignment !== 'Left'" class="win-settings-card-header">
        <span v-if="hasHeaderIcon" class="win-settings-card-icon" aria-hidden="true">
          <slot name="HeaderIcon">
            <span v-if="isGlyphHeaderIcon" class="settings-card-glyph">{{ props.headerIcon }}</span>
            <component
              :is="props.headerIcon"
              v-else
              v-bind="props.headerIconProps"
              class="settings-card-icon-component"
            />
          </slot>
        </span>

        <div class="win-settings-card-text">
          <slot name="Header">
            <TextBlock
              v-if="props.header !== ''"
              class="win-settings-card-title"
              :Text="String(props.header)"
              FontSize="14"
              LineHeight="20"
              TextWrapping="Wrap"
            />
          </slot>

          <slot name="Description">
            <TextBlock
              v-if="props.description !== ''"
              class="win-settings-card-desc"
              :Text="String(props.description)"
              FontSize="12"
              LineHeight="16"
              Foreground="{ThemeResource TextFillColorSecondaryBrush}"
              TextWrapping="Wrap"
            />
          </slot>
        </div>
      </div>

      <div class="win-settings-card-content">
        <slot />
      </div>

      <span
        v-if="props.isClickEnabled && props.isActionIconVisible"
        class="win-settings-card-action-icon"
        aria-hidden="true"
      >
        <slot name="ActionIcon">
          <span v-if="isGlyphActionIcon" class="settings-card-glyph">{{ props.actionIcon }}</span>
          <component
            :is="props.actionIcon"
            v-else
            v-bind="props.actionIconProps"
            class="settings-card-icon-component"
          />
        </slot>
      </span>
    </div>
  </component>
</template>

<style scoped>
.settings-card-glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: 'Segoe Fluent Icons', 'Segoe MDL2 Assets', 'WinUIOnWebFontIcons', sans-serif;
  font-size: 20px;
  line-height: 1;
}

.win-settings-card-icon :deep(svg) {
  width: 20px;
  height: 20px;
}

.win-settings-card-action-icon :deep(svg) {
  width: 13px;
  height: 13px;
}
</style>
