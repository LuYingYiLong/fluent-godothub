<script setup lang="ts">
import { ElCard, ElCol, ElRow, ElText, ElTooltip, ElSpace } from 'element-plus'
import { computed, useSlots, type Component } from 'vue'
import { ChevronRightIcon, ExternalLinkIcon, InfoIcon } from 'lucide-vue-next'
import { useLink, type RouteLocationRaw } from 'vue-router'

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
  to?: RouteLocationRaw
  href?: string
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
// 同时填写时优先使用 href，保持实际链接与右侧图标一致
const hasExternalLink = computed(() => Boolean(props.href?.trim()))
const hasRoute = computed(() => !hasExternalLink.value && props.to !== undefined && props.to !== '')
const hasLink = computed(() => hasExternalLink.value || hasRoute.value)
const { href: routeHref, navigate } = useLink({ to: computed(() => props.to ?? '') })
const hasDescription = computed(() => props.description !== '' || Boolean(slots.Description))

const hasHeaderIcon = computed(() => Boolean(props.headerIcon) || Boolean(slots.HeaderIcon))
const hasHeaderContent = computed(
  () =>
    props.header !== '' ||
    hasDescription.value ||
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
  if (hasRoute.value) void navigate(event)
}
</script>

<template>
  <component
    :is="hasLink ? 'a' : props.isClickEnabled ? 'button' : 'div'"
    class="win-settings-card"
    :class="{
      clickable: hasLink || props.isClickEnabled,
      'has-route': hasRoute,
      'has-link': hasLink,
      'has-header-content': hasHeaderContent
    }"
    :style="rootStyle"
    :href="hasExternalLink ? props.href : hasRoute ? routeHref : undefined"
    :target="hasExternalLink ? '_blank' : undefined"
    :rel="hasExternalLink ? 'noopener noreferrer' : undefined"
    :type="!hasLink && props.isClickEnabled ? 'button' : undefined"
    :role="hasLink || props.isClickEnabled ? undefined : 'group'"
    :title="props.actionIconToolTip || undefined"
    draggable="false"
    @click="handleClick"
  >
    <ElCard shadow="never" class="settings-card">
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
                  <ElSpace>
                    <ElText v-if="props.header !== ''">
                      {{ String(props.header) }}
                    </ElText>
                    <ElTooltip
                      v-if="hasDescription"
                      class="settings-card-description-tooltip"
                      placement="top"
                    >
                      <InfoIcon class="settings-card-description-icon" :size="14" />
                      <template #content>
                        <slot name="Description">
                          {{ String(props.description) }}
                        </slot>
                      </template>
                    </ElTooltip>
                  </ElSpace>
                </slot>
              </ElRow>
              <ElRow v-if="hasDescription" class="settings-card-description">
                <slot name="Description">
                  <ElText class="description">{{ String(props.description) }}</ElText>
                </slot>
              </ElRow>
            </ElCol>
          </ElRow>
        </ElCol>
        <ElCol v-if="hasLink" class="settings-card-navigation">
          <ExternalLinkIcon v-if="hasExternalLink" :size="20" aria-hidden="true" />
          <ChevronRightIcon v-else :size="20" aria-hidden="true" />
        </ElCol>
        <ElCol v-else-if="slots.default" class="settings-card-content"><slot /></ElCol>
      </ElRow>
    </ElCard>
  </component>
</template>

<style scoped>
.win-settings-card {
  display: flex;
  width: 100%;
  min-width: 0;
  padding: 0;
  border: 0;
  border-radius: var(--el-card-border-radius, 8px);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
  text-decoration: none;
}

.clickable {
  cursor: pointer;
}

.clickable:focus-visible {
  outline: 2px solid var(--el-color-primary);
  outline-offset: 2px;
}

.settings-card {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  min-height: 64px;
  container: settings-card / inline-size;
}

.settings-card :deep(.el-card__body) {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
}

.settings-card-layout {
  width: 100%;
  gap: 12px 16px;
}

.has-link .settings-card-layout {
  flex-wrap: nowrap;
}

.has-link .settings-card-header {
  flex-basis: 0;
}

.settings-card-navigation {
  display: flex;
  flex: 0 0 auto;
  width: auto;
  margin-left: auto;
  align-items: center;
  justify-content: center;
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

.settings-card-description-tooltip {
  display: none;
}

.settings-card-description-icon {
  display: none;
}

@container settings-card (max-width: 560px) {
  .settings-card-layout {
    flex-wrap: nowrap;
  }

  .settings-card-header {
    flex: 1 1 0;
  }

  .settings-card-content {
    flex: 0 0 auto;
    min-width: 200px;
    white-space: nowrap;
  }

  .settings-card-content :deep(.el-select),
  .settings-card-content :deep(.el-input),
  .settings-card-content :deep(.el-input-number) {
    min-width: 180px;
  }

  .settings-card-description {
    display: none;
  }

  .settings-card-description-tooltip {
    display: inline-flex;
    align-items: center;
  }

  .settings-card-description-icon {
    display: block;
  }
}

svg.lucide {
  stroke-width: 1.2;
}
</style>
