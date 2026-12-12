<script setup lang="ts">
import type { WorkCardData } from '@renderer/types/godothub'
import { toGodothubWorkCard, type WorkCardModel } from '@renderer/utils/work-card'
import { ElCard, ElRow, ElTag, ElText } from 'element-plus'
import { computed, ref, watch } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import { useI18n } from 'vue-i18n'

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
      <div class="work-cover-frame">
        <img
          v-if="coverUrl"
          class="work-cover"
          :src="coverUrl"
          :alt="card.title"
          draggable="false"
          @error="handleCoverError"
        />
        <div v-else class="work-cover-placeholder" role="img" :aria-label="t('workCard.noCover')">
          {{ coverPlaceholder }}
        </div>
        <ElTag v-if="card.isDraft" class="work-cover-status" type="warning" size="small">
          {{ t('workCard.draft') }}
        </ElTag>
      </div>
      <div v-if="!onlyCover" class="work-footer">
        <ElRow>
          <ElText tag="b" size="large" :line-clamp="1">{{ card.title }}</ElText>
        </ElRow>
        <ElRow class="work-summary-row" align="top">
          <ElText class="work-summary" type="info" :line-clamp="2">{{ card.summary }}</ElText>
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

.work-card-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.work-cover {
  display: block;
  flex-shrink: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.work-cover-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: 8px 8px 0 0;
}

.work-card--only-cover .work-cover-frame {
  flex: 1;
  min-height: 0;
  aspect-ratio: auto;
  border-radius: 8px;
}

.work-cover-status {
  position: absolute;
  top: 8px;
  left: 8px;
}

.work-footer {
  box-sizing: border-box;
  display: grid;
  flex: 1;
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: 4px;
  min-width: 0;
  min-height: 0;
  padding: 8px 10px 10px;
}

.work-summary-row {
  min-width: 0;
  min-height: 0;
  align-content: start;
  align-items: flex-start;
  overflow: hidden;
}

.work-summary {
  min-width: 0;
  max-width: 100%;
  align-self: flex-start;
  overflow-wrap: anywhere;
}

.work-cover-placeholder {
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

.work-card-meta {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-top: auto;
  padding-top: 10px;
  opacity: 0.72;
}
</style>
