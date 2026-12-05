<script setup lang="ts">
import { getCatalogFeed, type CatalogFeedOptions } from '@renderer/api/godothub'
import type { CatalogFeedItem } from '@renderer/types/godothub'
import WorkCard from '@renderer/components/WorkCard.vue'
import { useI18n } from 'vue-i18n'
import { computed, ref, watch } from 'vue'
import { ZodError } from 'zod'
import { InfoBar, ProgressRing, ScrollViewer, StackPanel, TextBlock } from 'winuionweb'

interface CatalogFeedSection {
  title: string
  request: Omit<CatalogFeedOptions, 'locale'>
  items: CatalogFeedItem[]
  loading: boolean
  errorMessage: string
}

const sections = ref<CatalogFeedSection[]>([
  {
    title: 'home.sections.latestGames',
    request: { category: 'game', limit: 8, sortBy: 'latest_published' },
    items: [],
    loading: true,
    errorMessage: ''
  },
  {
    title: 'home.sections.popularGames',
    request: { category: 'game', limit: 8, sortBy: 'popular' },
    items: [],
    loading: true,
    errorMessage: ''
  },
  {
    title: 'home.sections.playableGames',
    request: { category: 'game', limit: 30, sortBy: 'popular', playable: true },
    items: [],
    loading: true,
    errorMessage: ''
  },
  {
    title: 'home.sections.popularSoftware',
    request: { category: 'software', limit: 8, sortBy: 'popular' },
    items: [],
    loading: true,
    errorMessage: ''
  },
  {
    title: 'home.sections.popularPlugins',
    request: { category: 'plugin', limit: 8, sortBy: 'popular' },
    items: [],
    loading: true,
    errorMessage: ''
  }
])

const { locale } = useI18n()
const godothubLocale = computed(() => locale.value.split('-')[0].toLowerCase())
let activeFeedRequestId = 0

async function loadCatalogFeed(
  section: CatalogFeedSection,
  locale: string,
  requestId: number
): Promise<void> {
  try {
    const response = await getCatalogFeed({ ...section.request, locale })
    if (requestId !== activeFeedRequestId) return
    section.items = response.items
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
  <div class="home-content">
    <ScrollViewer
      class="home-scroll"
      Width="100%"
      Height="100%"
      HorizontalScrollMode="Disabled"
      HorizontalScrollBarVisibility="Disabled"
      VerticalScrollMode="Auto"
      VerticalScrollBarVisibility="Auto"
    >
      <StackPanel Spacing="12">
        <section v-for="section in sections" :key="section.title" class="feed-section">
          <TextBlock
            :Text="$t(section.title)"
            HorizontalAlignment="Left"
            Style="{StaticResource TitleTextBlockStyle}"
          />

          <ProgressRing v-if="section.loading" />
          <InfoBar
            v-else-if="section.errorMessage"
            IsOpen="True"
            Severity="Error"
            :Title="$t(section.errorMessage)"
            Message=""
            IsClosable="False"
          >
            <InfoBar.ActionButton>
              <Button
                :Content="$t('home.actions.refreshAll')"
                :IsEnabled="!section.loading"
                @click="refreshAll"
              />
            </InfoBar.ActionButton>
          </InfoBar>
          <InfoBar
            v-else-if="section.items.length === 0"
            IsOpen="True"
            Severity="Error"
            :Title="$t('home.message.noCatalogItems')"
            Message=""
            IsClosable="False"
          />
          <div v-else class="feed-grid">
            <WorkCard v-for="item in section.items" :key="item.work.id" :work="item.work" />
          </div>
        </section>
      </StackPanel>
    </ScrollViewer>
  </div>
</template>

<style scoped>
.home-content {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  gap: 16px;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}

.home-scroll {
  min-height: 0;
  padding: 24px;
}

.feed-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.feed-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 16px;
}
</style>
