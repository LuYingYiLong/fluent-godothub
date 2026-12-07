<script setup lang="ts">
import type { WorkCardData } from '@renderer/types/godothub'
import { toGodothubWorkCard, type WorkCardModel } from '@renderer/utils/work-card'
import { ElCard, ElRow, ElText } from 'element-plus'
import { computed, ref, watch } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

const props = defineProps<{ work: WorkCardData | WorkCardModel }>()
const emit = defineEmits<{ click: [work: WorkCardData | WorkCardModel] }>()
const card = computed(() => ('source' in props.work ? props.work : toGodothubWorkCard(props.work)))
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
    draggable="false"
    @dragstart.prevent
    @click="emit('click', props.work)"
  >
    <ElCard class="work-card-panel" shadow="hover">
      <template #header>
        <img
          v-if="coverUrl"
          class="work-cover"
          :src="coverUrl"
          :alt="card.title"
          draggable="false"
          @error="handleCoverError"
        />
      </template>
      <template #default>
        <div class="work-footer">
          <ElRow>
            <ElText tag="b" size="large" truncated>{{ card.title }}</ElText>
          </ElRow>
          <ElRow class="work-summary-row">
            <ElText class="work-summary" style="color: var(--text-color-secondary)">{{
              card.summary
            }}</ElText>
          </ElRow>
          <ElRow v-if="card.authorName || card.version" justify="space-between">
            <ElText v-if="card.authorName">{{ card.authorName }}</ElText>
            <ElText v-if="card.version">{{ `v${card.version}` }}</ElText>
          </ElRow>
        </div>
      </template>
    </ElCard>
  </RouterLink>
</template>

<style scoped>
.work-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 240px;
  overflow: hidden;
  border-radius: 8px;
  color: inherit;
  text-decoration: none;
}

.work-card:focus-visible {
  outline: 2px solid var(--accent-fill-color-default, #0078d4);
  outline-offset: 2px;
}

.work-card-panel {
  --el-card-padding: 0;
  --el-card-border-radius: 8px;

  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.work-card-panel :deep(.el-card__header) {
  flex-shrink: 0;
}

.work-card-panel :deep(.el-card__body) {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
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
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border-radius: 8px 8px 0 0;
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
  place-items: center;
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
