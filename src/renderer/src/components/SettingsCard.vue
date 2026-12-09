<script setup lang="ts">
import { ElCard, ElCol, ElRow, ElText } from 'element-plus'
import { computed, useSlots, type Component } from 'vue'

interface Props {
  header?: string | number
  description?: string | number
  headerIcon?: string | Component
  headerIconProps?: Record<string, unknown>
  actionIconProps?: Record<string, unknown>
  actionIconToolTip?: string
  isClickEnabled?: boolean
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
  actionIconToolTip: '',
  isClickEnabled: false,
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
      'has-header-content': hasHeaderContent
    }"
    :style="rootStyle"
    :type="props.isClickEnabled ? 'button' : undefined"
    :role="props.isClickEnabled ? undefined : 'group'"
    :title="props.actionIconToolTip || undefined"
    @click="handleClick"
  >
    <ElCard shadow="never">
      <ElRow align="middle" class="settings-card-layout">
        <ElCol v-if="hasHeaderContent" class="settings-card-header">
          <ElRow align="middle" class="settings-card-heading">
            <ElCol v-if="hasHeaderIcon" class="settings-card-icon">
              <slot name="HeaderIcon">
                <span v-if="isGlyphHeaderIcon" class="settings-card-glyph">{{
                  props.headerIcon
                }}</span>
                <component :is="props.headerIcon" v-else v-bind="props.headerIconProps" />
              </slot>
            </ElCol>
            <ElCol class="settings-card-copy">
              <ElRow>
                <slot name="Header">
                  <ElText v-if="props.header !== ''">
                    {{ String(props.header) }}
                  </ElText>
                </slot>
              </ElRow>
              <ElRow>
                <slot name="Description">
                  <ElText v-if="props.description !== ''" class="description">{{
                    String(props.description)
                  }}</ElText>
                </slot>
              </ElRow>
            </ElCol>
          </ElRow>
        </ElCol>
        <ElCol v-if="slots.default" class="settings-card-content"><slot /></ElCol>
      </ElRow>
    </ElCard>
  </component>
</template>

<style scoped>
.settings-card-layout {
  gap: 12px 16px;
}

.settings-card-header {
  flex: 1 1 240px;
  width: auto;
  max-width: 100%;
  min-width: 0;
}

.settings-card-heading {
  flex-wrap: nowrap;
  column-gap: 12px;
}

.settings-card-icon {
  display: flex;
  flex: 0 0 var(--settings-card-icon-size, 24px);
  width: var(--settings-card-icon-size, 24px);
  height: var(--settings-card-icon-size, 24px);
  max-width: var(--settings-card-icon-size, 24px);
  align-items: center;
  justify-content: center;
}

.settings-card-icon :deep(> *) {
  flex-shrink: 0;
}

.settings-card-icon :deep(svg) {
  width: 100%;
  height: 100%;
}

.settings-card-glyph {
  font-family: 'Segoe Fluent Icons', sans-serif;
  font-size: var(--settings-card-icon-size, 24px);
  line-height: 1;
}

.settings-card-copy {
  flex: 1 1 0;
  width: auto;
  max-width: none;
  min-width: 0;
  overflow-wrap: anywhere;
}

.settings-card-content {
  display: flex;
  flex: 0 1 auto;
  width: auto;
  max-width: 100%;
  min-width: 0;
  margin-left: auto;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  min-width: 180px;
}

.description {
  color: var(--ds-text-color-secondary);
}
</style>
