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
    <ElCard shadow="hover">
      <ElRow :gutter="16" align="middle" class="settings-card-layout">
        <ElCol v-if="hasHeaderIcon" :xs="4" :sm="3" :md="2" class="settings-card-icon">
          <slot name="HeaderIcon">
            <span v-if="isGlyphHeaderIcon" class="settings-card-glyph">{{ props.headerIcon }}</span>
            <component :is="props.headerIcon" v-else v-bind="props.headerIconProps" />
          </slot>
        </ElCol>
        <ElCol
          :xs="hasHeaderIcon ? 20 : 24"
          :sm="hasHeaderIcon ? 13 : 16"
          :md="hasHeaderIcon ? 16 : 18"
        >
          <ElRow>
            <slot name="Header">
              <ElText v-if="props.header !== ''" size="large">{{ String(props.header) }}</ElText>
            </slot>
          </ElRow>
          <ElRow>
            <slot name="Description">
              <ElText v-if="props.description !== ''">{{ String(props.description) }}</ElText>
            </slot>
          </ElRow>
        </ElCol>
        <ElCol :xs="24" :sm="8" :md="6"><slot /></ElCol>
      </ElRow>
    </ElCard>
  </component>
</template>

<style scoped>
.settings-card-layout {
  row-gap: 12px;
}

.settings-card-layout > .el-col {
  min-width: 0;
}

.settings-card-icon {
  display: flex;
  align-items: center;
}
</style>
