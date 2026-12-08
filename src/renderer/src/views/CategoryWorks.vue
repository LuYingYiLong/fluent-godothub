<script setup lang="ts">
import { getCatalogFeed, type CatalogFeedSortBy } from '@renderer/api/godothub'
import WorkCard from '@renderer/components/WorkCard.vue'
import { workCategorySchema, type WorkCategory } from '@renderer/types/godothub'
import { toCatalogWorkCard, type WorkCardModel } from '@renderer/utils/work-card'
import {
  ElButton,
  ElDivider,
  ElResult,
  ElScrollbar,
  type ScrollbarDirection,
  type ScrollbarInstance
} from 'element-plus'
import log from 'electron-log/renderer'
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ZodError } from 'zod'

const route = useRoute()
const { locale } = useI18n()

const category = computed<WorkCategory | null>(() => {
  const raw = String(route.params.category ?? route.meta.category ?? '')
  const parsed = workCategorySchema.safeParse(raw)
  return parsed.success ? parsed.data : null
})

const sortBy = ref<CatalogFeedSortBy>('latest_published')
const items = ref<WorkCardModel[]>([])
const cursor = ref<string | undefined>()
const hasMore = ref<boolean>(false)
const loading = ref<boolean>(false)
const loadingMore = ref<boolean>(false)
const errorMessage = ref('')
const scrollbarRef = ref<ScrollbarInstance>()

const godothubLocale = computed(() => locale.value.split('-')[0].toLowerCase())
let requestId = 0

async function loadItems(reset: boolean): Promise<void> {
  if (!reset && (loading.value || loadingMore.value || !hasMore.value || !cursor.value)) return

  const id = ++requestId
  const current = category.value
  if (!current) {
    items.value = []
    cursor.value = undefined
    hasMore.value = false
    loading.value = false
    loadingMore.value = false
    errorMessage.value = 'categoryWorks.message.invalidCategory'
    return
  }

  const previousCursor = reset ? undefined : cursor.value
  if (reset) {
    loading.value = true
    items.value = []
    cursor.value = undefined
    hasMore.value = false
    loadingMore.value = false
    scrollbarRef.value?.setScrollTop(0)
  } else {
    loadingMore.value = true
  }
  errorMessage.value = ''

  try {
    const response = await getCatalogFeed({
      category: current,
      limit: 24,
      sortBy: sortBy.value,
      cursor: previousCursor,
      locale: godothubLocale.value
    })
    if (id !== requestId) return

    const mapped = response.items.map(toCatalogWorkCard)
    items.value = reset ? mapped : [...items.value, ...mapped]
    cursor.value = response.nextCursor || undefined
    hasMore.value = response.hasMore && !!cursor.value && cursor.value !== previousCursor
  } catch (error) {
    if (id !== requestId) return

    errorMessage.value =
      error instanceof ZodError
        ? 'categoryWorks.message.validationFailed'
        : 'categoryWorks.message.loadFailed'
    log.error('Failed to load category works', error)
  } finally {
    if (id === requestId) {
      loading.value = false
      loadingMore.value = false
      await nextTick()
      if (id === requestId && !errorMessage.value) {
        scrollbarRef.value?.update()
        const wrap = scrollbarRef.value?.wrapRef
        // 内容不足一屏时没有滚动事件，主动补页直到可滚动或没有下一页
        if (
          hasMore.value &&
          wrap &&
          wrap.clientHeight > 0 &&
          wrap.scrollHeight <= wrap.clientHeight
        ) {
          void loadItems(false)
        }
      }
    }
  }
}

function handleEndReached(direction: ScrollbarDirection): void {
  if (
    direction !== 'bottom' ||
    !hasMore.value ||
    loading.value ||
    loadingMore.value ||
    errorMessage.value
  ) {
    return
  }

  void loadItems(false)
}

watch([category, sortBy, godothubLocale], () => void loadItems(true), { immediate: true })

onBeforeUnmount(() => {
  requestId += 1
})
</script>

<template>
  <ElScrollbar
    ref="scrollbarRef"
    height="100%"
    mask="top"
    :distance="80"
    @end-reached="handleEndReached"
  >
    <section class="category-works">
      <header class="category-works__header">
        <h2 style="margin: 0">
          {{ $t(`categoryWorks.title.${category ?? 'other'}`) }}
        </h2>

        <div class="category-works__sorts">
          <ElButton
            :type="sortBy === 'latest_published' ? 'primary' : ''"
            @click="sortBy = 'latest_published'"
          >
            {{ $t('categoryWorks.sort.latest') }}
          </ElButton>
          <ElButton :type="sortBy === 'popular' ? 'primary' : ''" @click="sortBy = 'popular'">
            {{ $t('categoryWorks.sort.popular') }}
          </ElButton>
        </div>
      </header>

      <div v-loading="loading" class="category-works__body">
        <ElResult v-if="errorMessage && items.length === 0" :title="$t(errorMessage)" />

        <ElResult
          v-else-if="!loading && items.length === 0"
          :title="$t('categoryWorks.message.empty')"
        />

        <div v-else class="feed-grid">
          <WorkCard v-for="item in items" :key="`${item.source}:${item.id}`" :work="item" />
        </div>
        <div v-if="items.length > 0 && (hasMore || errorMessage)" class="category-works__more">
          <p v-if="errorMessage" role="alert">{{ $t(errorMessage) }}</p>
          <ElButton :loading="loadingMore" @click="loadItems(false)">
            {{ $t('categoryWorks.actions.loadMore') }}
          </ElButton>
        </div>

        <ElDivider
          v-if="!loading && !hasMore && !errorMessage && items.length > 0"
          class="category-works__end"
        >
          {{ $t('categoryWorks.message.end') }}
        </ElDivider>
      </div>
    </section>
  </ElScrollbar>
</template>

<style scoped>
.category-works {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  padding: 0 24px 24px;
}

.category-works__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 24px;
}

.category-works__sorts {
  display: flex;
  gap: 8px;
}

.category-works__body {
  min-height: 240px;
}

.category-works__more {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding-top: 24px;
}

.category-works__end {
  margin-top: 24px;
  font-size: 12px;
  color: var(--ds-text-color-secondary);
}

.feed-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr));
  gap: 12px;
}
</style>
