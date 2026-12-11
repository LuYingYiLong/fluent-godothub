<script setup lang="ts">
import { getCatalogFeed, type CatalogFeedSortBy } from '@renderer/api/catalog'
import WorkCard from '@renderer/components/WorkCard.vue'
import { workCategorySchema, type WorkCategory } from '@renderer/types/godothub'
import { toCatalogWorkCard, type WorkCardModel } from '@renderer/utils/work-card'
import {
  ElButton,
  ElDivider,
  ElResult,
  ElRow,
  ElCol,
  ElScrollbar,
  ElInput,
  type ScrollbarDirection,
  type ScrollbarInstance,
  ElSelect,
  ElOption,
  ElBacktop
} from 'element-plus'
import { Search } from 'lucide-vue-next'
import log from 'electron-log/renderer'
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAppSettings } from '@renderer/composables/useAppSettings'

const route = useRoute()
const { t } = useI18n()

const category = computed<WorkCategory | null>(() => {
  const raw = String(route.params.category ?? route.meta.category ?? '')
  const parsed = workCategorySchema.safeParse(raw)
  return parsed.success ? parsed.data : null
})
const search = ref<string>('')
const keyword = ref('')
let searchTimer: ReturnType<typeof setTimeout> | undefined
const sortOptions = computed<Array<{ label: string; value: CatalogFeedSortBy }>>(() => [
  {
    label: t('categoryWorks.sort.default'),
    value: 'default'
  },
  {
    label: t('categoryWorks.sort.popular'),
    value: 'popular'
  },
  {
    label: t('categoryWorks.sort.latestPublished'),
    value: 'latest_published'
  },
  {
    label: t('categoryWorks.sort.recentUpdated'),
    value: 'recent_updated'
  }
])

const sortBy = ref<CatalogFeedSortBy>('default')
const items = ref<WorkCardModel[]>([])
const cursor = ref<string | undefined>()
const hasMore = ref<boolean>(false)
const loading = ref<boolean>(false)
const loadingMore = ref<boolean>(false)
const errorMessage = ref('')
const scrollbarRef = ref<ScrollbarInstance>()

const { godothubLocale } = useAppSettings()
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
      keyword: keyword.value || undefined,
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

    errorMessage.value = 'categoryWorks.message.loadFailed'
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

function cancelPendingSearch(): void {
  clearTimeout(searchTimer)
  searchTimer = undefined
}

function applySearch(): void {
  cancelPendingSearch()
  const nextKeyword = search.value.trim()
  if (keyword.value === nextKeyword) {
    if (errorMessage.value) void loadItems(true)
    return
  }
  keyword.value = nextKeyword
}

function onSearchEnter(event: Event | KeyboardEvent): void {
  // 输入法确认候选词时不提交搜索
  if ('isComposing' in event && event.isComposing) return
  applySearch()
}

watch(
  search,
  () => {
    cancelPendingSearch()
    if (!search.value.trim()) {
      applySearch()
    } else {
      searchTimer = setTimeout(applySearch, 300)
    }
  },
  { flush: 'sync' }
)

watch([category, sortBy, godothubLocale, keyword], () => void loadItems(true), { immediate: true })

onBeforeUnmount(() => {
  cancelPendingSearch()
  requestId += 1
})
</script>

<template>
  <ElScrollbar
    ref="scrollbarRef"
    height="100%"
    wrap-class="category-works__scroll-wrap"
    mask="top"
    :distance="80"
    @end-reached="handleEndReached"
  >
    <section class="category-works">
      <ElRow tag="header" :gutter="12" align="middle" class="category-works__header">
        <ElCol :xs="24" :md="6">
          <h2 class="category-works__title">
            {{ $t(`categoryWorks.title.${category ?? 'other'}`) }}
          </h2>
        </ElCol>
        <ElCol :xs="24" :md="18" class="category-works__sorts">
          <div class="category-works__filters">
            <ElInput
              v-model="search"
              :placeholder="t('categoryWorks.message.search')"
              :aria-label="t('categoryWorks.message.search')"
              :prefix-icon="Search"
              class="category-works__search-input"
              clearable
              @keydown.enter="onSearchEnter"
              @clear="applySearch"
            />
            <ElSelect
              v-model="sortBy"
              :aria-label="t('categoryWorks.sort.label')"
              class="category-works__sort-select"
            >
              <ElOption
                v-for="option in sortOptions"
                :key="option.value"
                :label="option.label"
                :value="option.value"
              />
            </ElSelect>
          </div>
        </ElCol>
      </ElRow>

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
  <ElBacktop
    target=".category-works__scroll-wrap"
    :visibility-height="300"
    :right="32"
    :bottom="32"
  />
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
  row-gap: 12px;
  padding-top: 24px;
}

.category-works__title {
  margin: 0;
}

.category-works__sorts {
  display: flex;
  justify-content: flex-end;
  min-width: 0;
}

.category-works__filters {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  min-width: 0;
}

.category-works__search-input {
  flex: 1 1 220px;
  min-width: 0;
  max-width: 360px;
}

.category-works__sort-select {
  flex: 0 1 200px;
  width: 200px;
  max-width: 100%;
}

@media (max-width: 991px) {
  .category-works__filters {
    justify-content: flex-start;
  }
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
