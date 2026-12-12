<script setup lang="ts">
import { getCatalogFeed, type CatalogFeedOptions } from '@renderer/api/catalog'
import { toCatalogWorkCard, type WorkCardModel } from '@renderer/utils/work-card'
import WorkCard from '@renderer/components/WorkCard.vue'
import { useI18n } from 'vue-i18n'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  ElButton,
  ElResult,
  ElRow,
  ElScrollbar,
  ElCol,
  ElCarousel,
  ElCarouselItem
} from 'element-plus'
import router from '@renderer/router'
import { useAppSettings } from '@renderer/composables/useAppSettings'

interface CatalogFeedSection {
  title: string
  request: Omit<CatalogFeedOptions, 'locale'>
  items: WorkCardModel[]
  loading: boolean
  errorMessage: string
}

const sections = ref<CatalogFeedSection[]>([
  {
    title: 'home.sections.latestGames',
    request: { category: 'game', limit: 16, sortBy: 'latest_published' },
    items: [],
    loading: true,
    errorMessage: ''
  },
  {
    title: 'home.sections.popularGames',
    request: { category: 'game', limit: 16, sortBy: 'popular' },
    items: [],
    loading: true,
    errorMessage: ''
  },
  {
    title: 'home.sections.playableGames',
    request: { category: 'game', limit: 16, sortBy: 'popular', playable: true },
    items: [],
    loading: true,
    errorMessage: ''
  },
  {
    title: 'home.sections.popularSoftware',
    request: { category: 'software', limit: 16, sortBy: 'popular' },
    items: [],
    loading: true,
    errorMessage: ''
  },
  {
    title: 'home.sections.popularPlugins',
    request: { category: 'plugin', limit: 16, sortBy: 'popular' },
    items: [],
    loading: true,
    errorMessage: ''
  }
])

const { t } = useI18n()
const { godothubLocale } = useAppSettings()
const container = ref<HTMLElement | null>(null)
const visibleCount = ref(2)
const featuredSoftware = computed(() =>
  sections.value.find((section) => section.title === 'home.sections.popularSoftware')
)
const feedSections = computed(() =>
  sections.value.filter((section) => section.title !== 'home.sections.popularSoftware')
)
let activeFeedRequestId = 0
let observer: ResizeObserver | null = null

async function loadCatalogFeed(
  section: CatalogFeedSection,
  locale: CatalogFeedOptions['locale'],
  requestId: number
): Promise<void> {
  try {
    const response = await getCatalogFeed({ ...section.request, locale })
    if (requestId !== activeFeedRequestId) return
    section.items = response.items.map(toCatalogWorkCard)
  } catch (error) {
    if (requestId !== activeFeedRequestId) return

    section.errorMessage = 'home.message.failedToLoadCatalogFeed'
    console.error('Failed to load catalog feed', error)
  } finally {
    if (requestId === activeFeedRequestId) {
      section.loading = false
    }
  }
}

function updateVisibleCount(containerWidth: number): void {
  const columns = Math.max(1, Math.floor((containerWidth + 12) / (220 + 12)))
  visibleCount.value = columns * 2
}

function goToCategoryWorks(category: string): void {
  router.push({ name: category })
}

function refreshAll(): void {
  const requestId = ++activeFeedRequestId
  const locale = godothubLocale.value

  for (const section of sections.value) {
    section.loading = true
    section.errorMessage = ''
    section.items = []
  }

  void Promise.all(sections.value.map((section) => loadCatalogFeed(section, locale, requestId)))
}

onMounted(() => {
  if (!container.value) return
  observer = new ResizeObserver(([entry]) => {
    // contentRect 不包含 padding，与下方网格的可用宽度一致
    if (entry) updateVisibleCount(entry.contentRect.width)
  })
  observer.observe(container.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
})

watch(
  godothubLocale,
  (currentLocale) => {
    const requestId = ++activeFeedRequestId

    for (const section of sections.value) {
      section.loading = true
      section.errorMessage = ''
      section.items = []
    }

    void Promise.all(
      sections.value.map((section) => loadCatalogFeed(section, currentLocale, requestId))
    )
  },
  { immediate: true }
)
</script>

<template>
  <ElScrollbar mask="top">
    <div ref="container" class="feed-content">
      <section v-if="featuredSoftware" class="feed-section featured-software">
        <div
          v-if="featuredSoftware.loading"
          v-loading="featuredSoftware.loading"
          class="featured-software__loading"
        />
        <ElResult
          v-else-if="featuredSoftware.errorMessage"
          :title="$t(featuredSoftware.errorMessage)"
        >
          <ElButton :loading="!featuredSoftware.loading" link type="danger" @click="refreshAll">
            {{ t('home.actions.refreshAll') }}
          </ElButton>
        </ElResult>
        <ElResult
          v-else-if="featuredSoftware.items.length === 0"
          type="error"
          :title="$t('home.message.noCatalogItems')"
        />
        <ElCarousel
          v-else
          class="featured-software__carousel"
          type="card"
          height="360px"
          :interval="5000"
          indicator-position="outside"
        >
          <ElCarouselItem v-for="item in featuredSoftware.items" :key="`${item.source}:${item.id}`">
            <WorkCard :work="item" only-cover />
          </ElCarouselItem>
        </ElCarousel>
      </section>

      <section v-for="section in feedSections" :key="section.title" class="feed-section">
        <ElRow justify="space-between">
          <ElCol :span="12">
            <h2 style="margin: 0px">{{ $t(section.title) }}</h2>
          </ElCol>
          <ElCol :span="12">
            <ElRow justify="end">
              <ElButton @click="goToCategoryWorks(section.request.category)">
                {{ t('home.actions.viewAll') }}
              </ElButton>
            </ElRow>
          </ElCol>
        </ElRow>

        <div v-if="section.loading" v-loading="section.loading" class="feed-loading" />
        <ElResult v-else-if="section.errorMessage" :title="$t(section.errorMessage)">
          <ElButton :loading="!section.loading" link type="danger" @click="refreshAll">
            {{ t('home.actions.refreshAll') }}
          </ElButton>
        </ElResult>
        <ElResult
          v-else-if="section.items.length === 0"
          type="error"
          :title="$t('home.message.noCatalogItems')"
        />
        <div v-else class="feed-grid">
          <WorkCard
            v-for="item in section.items.slice(0, visibleCount)"
            :key="`${item.source}:${item.id}`"
            :work="item"
          />
        </div>
      </section>
    </div>
  </ElScrollbar>
</template>

<style scoped>
.feed-content {
  min-width: 0;
  padding: 0 24px;
}

.feed-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 24px 0;
}

.featured-software__loading {
  min-height: 360px;
}

.featured-software__carousel {
  width: 100%;
}

.featured-software__carousel :deep(.el-carousel__item) {
  display: flex;
  align-items: stretch;
}

.feed-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr));
  gap: 12px;
}

.feed-loading {
  min-height: 160px;
}
</style>
