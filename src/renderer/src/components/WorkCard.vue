<script setup lang="ts">
import type { WorkCardData } from '@renderer/types/godothub'
import { toGodothubWorkCard, type WorkCardModel } from '@renderer/utils/work-card'
import { ElCard, ElRow, ElTag, ElText, ElTooltip } from 'element-plus'
import { computed, ref, watch } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { HistoryIcon, PencilIcon, SendIcon } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{ work: WorkCardData | WorkCardModel; onlyCover?: boolean }>(),
  { onlyCover: false }
)
const emit = defineEmits<{ click: [work: WorkCardData | WorkCardModel] }>()
const { t } = useI18n()
const card = computed(() => ('source' in props.work ? props.work : toGodothubWorkCard(props.work)))
const coverPlaceholder = computed(() => Array.from(card.value.title.trim())[0] || '?')
const coverUrl = ref('')
const triedFallback = ref(false)

watch(
  () => [card.value.source, card.value.id, card.value.coverUrl, card.value.fallbackCoverUrl],
  () => {
    coverUrl.value = card.value.coverUrl || card.value.fallbackCoverUrl || ''
    triedFallback.value = !card.value.coverUrl
  },
  { immediate: true }
)

function handleCoverError(): void {
  const fallback = card.value.fallbackCoverUrl
  if (!triedFallback.value && fallback && fallback !== coverUrl.value) {
    triedFallback.value = true
    coverUrl.value = fallback
  } else {
    coverUrl.value = ''
  }
}

const detailsRoute = computed<RouteLocationRaw>(() => {
  const segments = card.value.canonicalPath.split('/').filter(Boolean)
  if (card.value.source === 'godot') {
    const [prefix, userIdentifier, slug] = segments
    if (segments.length !== 3 || prefix !== 'asset' || !userIdentifier || !slug) {
      return { name: 'home' }
    }
    return {
      name: 'catalog-work-details',
      params: { userIdentifier, slug }
    }
  }

  const [userIdentifier, slug] = segments
  if (segments.length !== 2 || !userIdentifier || !slug) return { name: 'home' }

  return { name: 'work-details', params: { userIdentifier, slug } }
})
</script>

<template>
  <RouterLink
    :to="detailsRoute"
    class="work-card"
    :class="{ 'work-card--only-cover': onlyCover }"
    draggable="false"
    @dragstart.prevent
    @click="emit('click', props.work)"
  >
    <ElCard class="work-card__panel" shadow="hover">
      <div class="work-card__cover-frame">
        <img
          v-if="coverUrl"
          class="work-card__cover"
          :src="coverUrl"
          :alt="card.title"
          draggable="false"
          @error="handleCoverError"
        />
        <div
          v-else
          class="work-card__cover-placeholder"
          role="img"
          :aria-label="t('workCard.noCover')"
        >
          {{ coverPlaceholder }}
        </div>
        <ElTag v-if="card.isDraft" class="work-card__cover-status" type="warning" size="small">
          {{ t('workCard.draft') }}
        </ElTag>
        <div class="work-card__cover-actions">
          <ElTooltip :content="t('actions.edit')" placement="left">
            <button type="button" class="work-card__cover-action-button"><PencilIcon /></button>
          </ElTooltip>
          <ElTooltip :content="t('actions.submitForReview')" placement="left">
            <button type="button" class="work-card__cover-action-button"><SendIcon /></button>
          </ElTooltip>
          <ElTooltip :content="t('actions.changeHistory')" placement="left">
            <button type="button" class="work-card__cover-action-button"><HistoryIcon /></button>
          </ElTooltip>
        </div>
      </div>
      <div v-if="!onlyCover" class="work-card__footer">
        <ElRow>
          <ElText tag="b" size="large" :line-clamp="1">{{ card.title }}</ElText>
        </ElRow>
        <ElRow class="work-card__summary-row" align="top">
          <ElText class="work-card__summary" type="info" :line-clamp="2">{{ card.summary }}</ElText>
        </ElRow>
        <ElRow v-if="card.authorName || card.version" justify="space-between">
          <ElText v-if="card.authorName">{{ card.authorName }}</ElText>
          <ElText v-if="card.version">{{ `v${card.version}` }}</ElText>
        </ElRow>
      </div>
    </ElCard>
  </RouterLink>
</template>

<style scoped>
.work-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 240px;
  color: inherit;
  text-decoration: none;
}

.work-card--only-cover {
  height: 100%;
  min-height: 0;
}

.work-card:focus-visible {
  outline: 2px solid var(--accent-fill-color-default, #0078d4);
  outline-offset: 2px;
}

.work-card__panel {
  --el-card-padding: 0;

  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.work-card--only-cover .work-card__panel {
  display: flex;
  flex-direction: column;
}

.work-card__panel :deep(.el-card__header) {
  flex-shrink: 0;
}

.work-card__panel :deep(.el-card__body) {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.work-card--only-cover .work-card__panel :deep(.el-card__body) {
  flex: 1;
  padding: 0;
}

.work-card__cover {
  display: block;
  flex-shrink: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.work-card__cover-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: 8px 8px 0 0;
}

.work-card--only-cover .work-card__cover-frame {
  flex: 1;
  min-height: 0;
  aspect-ratio: auto;
  border-radius: 8px;
}

.work-card__cover-status {
  position: absolute;
  top: 8px;
  left: 8px;
}

.work-card__cover-actions {
  position: absolute;
  right: 8px;
  top: 8px;
  display: grid;
  gap: 4px;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition: opacity 250ms ease;
}

.work-card__cover-frame:hover .work-card__cover-actions,
.work-card__cover-frame:focus-within .work-card__cover-actions,
.work-card:focus-visible .work-card__cover-actions {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
}

.work-card__cover-action-button {
  width: 32px;
  height: 32px;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 4px;
  color: var(--ds-text-on-accent-color-primary);
  background-color: var(--ds-control-on-image-fill-color-default);
  cursor: pointer;
}

.work-card__footer {
  box-sizing: border-box;
  display: grid;
  flex: 1;
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: 4px;
  min-width: 0;
  min-height: 0;
  padding: 8px 10px 10px;
}

.work-card__summary-row {
  min-width: 0;
  min-height: 0;
  align-content: start;
  align-items: flex-start;
  overflow: hidden;
}

.work-card__summary {
  min-width: 0;
  max-width: 100%;
  align-self: flex-start;
  overflow-wrap: anywhere;
}

.work-card__cover-placeholder {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  background: var(--el-fill-color-light);
  color: var(--el-text-color-secondary);
  font-size: clamp(40px, 8vw, 72px);
  font-weight: 600;
  user-select: none;
}
</style>
