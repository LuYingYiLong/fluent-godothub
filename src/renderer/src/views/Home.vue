<script setup lang="ts">
import { getCatalogFeed, type CatalogFeedOptions } from '@renderer/api/godothub'
import { toCatalogWorkCard, type WorkCardModel } from '@renderer/utils/work-card'
import WorkCard from '@renderer/components/WorkCard.vue'
import { useI18n } from 'vue-i18n'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ZodError } from 'zod'
import { ElButton, ElImage, ElLoading, ElResult, ElRow, ElScrollbar, ElCol } from 'element-plus'
import errIcon from '@renderer/assets/godot.svg'
import router from '@renderer/router'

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

const { locale } = useI18n()
const { t } = useI18n()
const godothubLocale = computed(() => locale.value.split('-')[0].toLowerCase())
const container = ref<HTMLElement | null>(null)
const visibleCount = ref(2)
let activeFeedRequestId = 0
let observer: ResizeObserver | null = null

async function loadCatalogFeed(
  section: CatalogFeedSection,
  locale: string,
  requestId: number
): Promise<void> {
  try {
    const response = await getCatalogFeed({ ...section.request, locale })
    if (requestId !== activeFeedRequestId) return
    section.items = response.items.map(toCatalogWorkCard)
  } catch (error) {
    if (requestId !== activeFeedRequestId) return

    if (error instanceof ZodError) {
      section.errorMessage = 'home.message.catalogFeedResponseValidationFailed'
      console.error('Catalog feed response validation failed', error.issues)
    } else {
      section.errorMessage = 'home.message.failedToLoadCatalogFeed'
      console.error('Failed to load catalog feed', error)
    }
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
      <section v-for="section in sections" :key="section.title" class="feed-section">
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

        <ElLoading v-if="section.loading" />
        <ElResult v-else-if="section.errorMessage" :title="$t(section.errorMessage)">
          <template #icon>
            <ElImage :src="errIcon" />
          </template>
          <template #extra>
            <ElButton :loading="!section.loading" type="danger" @click="refreshAll">{{
              t('home.actions.refreshAll')
            }}</ElButton>
          </template>
        </ElResult>
        <ElResult
          v-else-if="section.items.length === 0"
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

.feed-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr));
  gap: 12px;
}
</style>
