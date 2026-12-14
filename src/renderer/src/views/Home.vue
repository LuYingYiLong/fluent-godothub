<script setup lang="ts">
import { getCatalogFeed, type CatalogFeedSortBy } from '@renderer/api/catalog'
import { getWorkResourceClassifications } from '@renderer/api/work-upload'
import WorkCard from '@renderer/components/WorkCard.vue'
import { useAppSettings } from '@renderer/composables/useAppSettings'
import type { WorkCategory } from '@renderer/types/godothub'
import type { WorkResourceClassification } from '@shared/godothub/work-upload'
import { toCatalogWorkCard, type WorkCardModel } from '@renderer/utils/work-card'
import {
  ElBacktop,
  ElButton,
  ElCarousel,
  ElCarouselItem,
  ElCol,
  ElDivider,
  ElEmpty,
  ElInput,
  ElOption,
  ElResult,
  ElRow,
  ElScrollbar,
  ElSegmented,
  ElSelect,
  type ScrollbarDirection,
  type ScrollbarInstance
} from 'element-plus'
import { Search } from 'lucide-vue-next'
import log from 'electron-log/renderer'
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

type CategorySelection = WorkCategory | 'all'

const { t } = useI18n()
const { godothubLocale } = useAppSettings()
const featuredItems = ref<WorkCardModel[]>([])
const featuredLoading = ref(true)
const featuredErrorMessage = ref('')
const categorySelection = ref<CategorySelection>('all')
const classificationId = ref('')
const classifications = ref<WorkResourceClassification[]>([])
const classificationsLoading = ref(false)
const search = ref('')
const keyword = ref('')
const sortBy = ref<CatalogFeedSortBy>('default')
const items = ref<WorkCardModel[]>([])
const cursor = ref<string | undefined>()
const hasMore = ref(false)
const loading = ref(false)
const loadingMore = ref(false)
const errorMessage = ref('')
const scrollbarRef = ref<ScrollbarInstance>()
let featuredRequestId = 0
let feedRequestId = 0
let searchTimer: ReturnType<typeof setTimeout> | undefined
let classificationsLoaded = false

const supportsClassification = computed(
  () => categorySelection.value === 'game' || categorySelection.value === 'asset'
)
const classificationOptions = computed(() =>
  classifications.value
    .filter((item) => item.active && item.resource_type === categorySelection.value)
    .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name))
)

const categoryOptions = computed<Array<{ label: string; value: CategorySelection }>>(() => [
  { label: t('home.catalog.category.all'), value: 'all' },
  { label: t('home.catalog.category.game'), value: 'game' },
  { label: t('home.catalog.category.software'), value: 'software' },
  { label: t('home.catalog.category.plugin'), value: 'plugin' },
  { label: t('home.catalog.category.template'), value: 'template' },
  { label: t('home.catalog.category.asset'), value: 'asset' },
  { label: t('home.catalog.category.other'), value: 'other' }
])
const sortOptions = computed<Array<{ label: string; value: CatalogFeedSortBy }>>(() => [
  { label: t('home.catalog.sort.default'), value: 'default' },
  { label: t('home.catalog.sort.popular'), value: 'popular' },
  { label: t('home.catalog.sort.latestPublished'), value: 'latest_published' },
  { label: t('home.catalog.sort.recentUpdated'), value: 'recent_updated' }
])

async function loadClassifications(): Promise<void> {
  if (classificationsLoaded || classificationsLoading.value) return

  classificationsLoading.value = true
  try {
    const response = await getWorkResourceClassifications()
    classifications.value = response.items
    classificationsLoaded = true
  } catch (error) {
    log.error('Failed to load resource classifications', error)
  } finally {
    classificationsLoading.value = false
  }
}

async function loadFeatured(locale: typeof godothubLocale.value): Promise<void> {
  const id = ++featuredRequestId
  featuredLoading.value = true
  featuredErrorMessage.value = ''

  try {
    const response = await getCatalogFeed({
      category: 'software',
      limit: 24,
      sortBy: 'popular',
      locale
    })
    if (id !== featuredRequestId) return
    featuredItems.value = response.items.map(toCatalogWorkCard)
  } catch (error) {
    if (id !== featuredRequestId) return
    featuredErrorMessage.value = 'home.message.failedToLoadCatalogFeed'
    log.error('Failed to load featured catalog feed', error)
  } finally {
    if (id === featuredRequestId) featuredLoading.value = false
  }
}

async function loadItems(reset: boolean): Promise<void> {
  if (!reset && (loading.value || loadingMore.value || !hasMore.value || !cursor.value)) return

  const id = ++feedRequestId
  const previousCursor = reset ? undefined : cursor.value
  if (reset) {
    loading.value = true
    loadingMore.value = false
    items.value = []
    cursor.value = undefined
    hasMore.value = false
  } else {
    loadingMore.value = true
  }
  errorMessage.value = ''

  try {
    const response = await getCatalogFeed({
      ...(categorySelection.value === 'all' ? {} : { category: categorySelection.value }),
      ...(supportsClassification.value && classificationId.value
        ? { classificationId: classificationId.value }
        : {}),
      limit: 24,
      sortBy: sortBy.value,
      keyword: keyword.value || undefined,
      cursor: previousCursor,
      locale: godothubLocale.value
    })
    if (id !== feedRequestId) return

    const mapped = response.items.map(toCatalogWorkCard)
    items.value = reset ? mapped : [...items.value, ...mapped]
    cursor.value = response.nextCursor || undefined
    hasMore.value = response.hasMore && Boolean(cursor.value) && cursor.value !== previousCursor
  } catch (error) {
    if (id !== feedRequestId) return
    errorMessage.value = 'home.catalog.message.loadFailed'
    log.error('Failed to load home catalog feed', error)
  } finally {
    if (id === feedRequestId) {
      loading.value = false
      loadingMore.value = false
      await nextTick()
      if (id === feedRequestId && !errorMessage.value) {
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

watch(godothubLocale, (locale) => void loadFeatured(locale), { immediate: true })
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
watch(
  categorySelection,
  () => {
    classificationId.value = ''
    if (supportsClassification.value) void loadClassifications()
  },
  { immediate: true, flush: 'sync' }
)
watch(
  [categorySelection, classificationId, sortBy, godothubLocale, keyword],
  () => void loadItems(true),
  { immediate: true }
)

onBeforeUnmount(() => {
  cancelPendingSearch()
  featuredRequestId += 1
  feedRequestId += 1
})
</script>

<template>
  <ElScrollbar
    ref="scrollbarRef"
    height="100%"
    wrap-class="home__scroll-wrap"
    mask="top"
    :distance="80"
    @end-reached="handleEndReached"
  >
    <div class="home">
      <section class="home__featured">
        <div v-if="featuredLoading" v-loading="featuredLoading" class="home__featured-loading" />
        <ElResult v-else-if="featuredErrorMessage" :title="t(featuredErrorMessage)">
          <ElButton link type="danger" @click="loadFeatured(godothubLocale)">
            {{ t('home.actions.refreshFeatured') }}
          </ElButton>
        </ElResult>
        <ElResult
          v-else-if="featuredItems.length === 0"
          :title="t('home.message.noCatalogItems')"
        />
        <ElCarousel
          v-else
          class="home__featured-carousel"
          type="card"
          height="360px"
          :interval="5000"
          indicator-position="outside"
        >
          <ElCarouselItem v-for="item in featuredItems" :key="`${item.source}:${item.id}`">
            <WorkCard :work="item" only-cover />
          </ElCarouselItem>
        </ElCarousel>
      </section>

      <section class="home__catalog">
        <ElRow tag="header" :gutter="12" align="middle" class="home__header">
          <ElCol :span="24">
            <div class="home__filters">
              <ElInput
                v-model="search"
                :placeholder="t('home.catalog.message.search')"
                :aria-label="t('home.catalog.message.search')"
                :prefix-icon="Search"
                class="home__search-input"
                clearable
                @keydown.enter="onSearchEnter"
                @clear="applySearch"
              >
                <template #append>
                  <div class="home__search-controls">
                    <ElSelect
                      v-if="supportsClassification"
                      v-model="classificationId"
                      :aria-label="t('home.catalog.classification.label')"
                      :empty-values="[undefined, null]"
                      :loading="classificationsLoading"
                      class="home__classification-select"
                      filterable
                    >
                      <ElOption :label="t('home.catalog.classification.all')" value="" />
                      <ElOption
                        v-for="option in classificationOptions"
                        :key="option.code"
                        :label="option.name"
                        :value="option.code"
                      />
                    </ElSelect>
                    <ElSelect
                      v-model="sortBy"
                      :aria-label="t('home.catalog.sort.label')"
                      class="home__sort-select"
                    >
                      <ElOption
                        v-for="option in sortOptions"
                        :key="option.value"
                        :label="option.label"
                        :value="option.value"
                      />
                    </ElSelect>
                  </div>
                </template>
              </ElInput>
            </div>
          </ElCol>
        </ElRow>

        <div class="home__categories">
          <ElSegmented
            v-model="categorySelection"
            :options="categoryOptions"
            :aria-label="t('home.catalog.categoryLabel')"
          />
        </div>

        <div v-loading="loading" class="home__catalog-body">
          <div v-if="items.length > 0" class="home__grid">
            <WorkCard v-for="item in items" :key="`${item.source}:${item.id}`" :work="item" />
          </div>
          <ElResult v-else-if="errorMessage" :title="t(errorMessage)">
            <ElButton :loading="loading" @click="loadItems(true)">
              {{ t('home.catalog.actions.retry') }}
            </ElButton>
          </ElResult>
          <ElEmpty v-else-if="!loading" :description="t('home.catalog.message.empty')" />

          <div v-if="items.length > 0 && (hasMore || errorMessage)" class="home__more">
            <p v-if="errorMessage" role="alert">{{ t(errorMessage) }}</p>
            <ElButton :loading="loadingMore" @click="loadItems(false)">
              {{ t('home.catalog.actions.loadMore') }}
            </ElButton>
          </div>
          <ElDivider
            v-if="!loading && !hasMore && !errorMessage && items.length > 0"
            class="home__end"
          >
            {{ t('home.catalog.message.end') }}
          </ElDivider>
        </div>
      </section>
    </div>
  </ElScrollbar>
  <ElBacktop target=".home__scroll-wrap" :visibility-height="300" :right="32" :bottom="32" />
</template>

<style scoped>
.home {
  min-width: 0;
  padding: 0 24px 24px;
}

.home__featured {
  padding-top: 24px;
}

.home__featured-loading {
  min-height: 360px;
}

.home__featured-carousel {
  width: 100%;
}

.home__featured-carousel :deep(.el-carousel__item) {
  display: flex;
  align-items: stretch;
}

.home__catalog {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  padding-top: 24px;
}

.home__header {
  row-gap: 12px;
}

.home__filters {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
}

.home__search-input {
  flex: 1 1 220px;
  min-width: 64vw;
  max-width: 640px;
}

.home__sort-select {
  width: 128px;
  border-left-width: 0 !important;
}

.home__search-controls {
  display: flex;
  align-items: stretch;
}

.home__search-input :deep(.el-input-group__append) {
  padding: 0;
}

.home__search-controls :deep(.el-select) {
  flex: none;
  margin: 0;
}

.home__search-controls :deep(.el-select + .el-select) {
  border-left: 1px solid var(--el-border-color);
}

.home__classification-select {
  width: 144px;
}

.home__classification-select :deep(.el-select__wrapper) {
  border-radius: 0 !important;
}

.home__categories {
  display: flex;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}

.home__categories::-webkit-scrollbar {
  display: none;
}

.home__categories :deep(.el-segmented) {
  width: max-content;
  min-width: 50vw;
  flex: none;
  margin-inline: auto;
}

.home__catalog-body {
  min-height: 100vh;
}

.home__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr));
  gap: 12px;
}

.home__more {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding-top: 24px;
}

.home__more p {
  margin: 0;
}

.home__end {
  margin-top: 24px;
  font-size: 12px;
  color: var(--ds-text-color-secondary);
}

@media (max-width: 767px) {
  .home {
    padding-inline: 16px;
  }

  .home__filters {
    justify-content: flex-start;
  }

  .home__sort-select {
    flex-basis: 160px;
  }
}
</style>
