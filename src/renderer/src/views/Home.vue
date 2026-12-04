<script setup lang="ts">
import { getCatalogFeed, type CatalogFeedOptions } from '@renderer/api/godothub'
import type { CatalogFeedItem } from '@renderer/types/godothub'
import { getGodothubWorkImageUrl } from '@renderer/utils/utils.js'
import { useI18n } from 'vue-i18n'
import { computed, ref, watch } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import { ZodError } from 'zod'
import { Border, InfoBar, ProgressRing, ScrollViewer, StackPanel, TextBlock } from 'winuionweb'

interface CatalogFeedSection {
  title: string
  request: Omit<CatalogFeedOptions, 'locale'>
  items: CatalogFeedItem[]
  loading: boolean
  errorMessage: string
}

const sections = ref<CatalogFeedSection[]>([
  {
    title: 'center.sections.latestGames',
    request: { category: 'game', limit: 8, sortBy: 'latest_published' },
    items: [],
    loading: true,
    errorMessage: ''
  },
  {
    title: 'center.sections.popularGames',
    request: { category: 'game', limit: 8, sortBy: 'popular' },
    items: [],
    loading: true,
    errorMessage: ''
  },
  {
    title: 'center.sections.playableGames',
    request: { category: 'game', limit: 30, sortBy: 'popular', playable: true },
    items: [],
    loading: true,
    errorMessage: ''
  },
  {
    title: 'center.sections.popularSoftware',
    request: { category: 'software', limit: 8, sortBy: 'popular' },
    items: [],
    loading: true,
    errorMessage: ''
  },
  {
    title: 'center.sections.popularPlugins',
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
      section.errorMessage = 'center.message.catalogFeedResponseValidationFailed'
      console.error('Catalog feed response validation failed', error.issues)
    } else {
      section.errorMessage = 'center.message.failedToLoadCatalogFeed'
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

function getWorkDetailsRoute(item: CatalogFeedItem): RouteLocationRaw {
  const segments = item.work.canonicalPath.split('/').filter(Boolean)

  if (segments.length !== 2) {
    console.error('Invalid work canonicalPath', item.work.canonicalPath)
    return { name: 'home' }
  }

  const [userIdentifier, slug] = segments

  return {
    name: 'work-details',
    params: {
      userIdentifier,
      slug
    }
  }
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
  <div class="center-content">
    <ScrollViewer
      class="center-scroll"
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
                :Content="$t('center.actions.refreshAll')"
                :IsEnabled="!section.loading"
                @click="refreshAll()"
              />
            </InfoBar.ActionButton>
          </InfoBar>
          <InfoBar
            v-else-if="section.items.length === 0"
            IsOpen="True"
            Severity="Error"
            :Title="$t('center.message.noCatalogItems')"
            Message=""
            IsClosable="False"
          />
          <div v-else class="feed-grid">
            <RouterLink
              v-for="item in section.items"
              :key="item.work.id"
              :to="getWorkDetailsRoute(item)"
              class="game-card"
              draggable="false"
              @dragstart.prevent
            >
              <Border
                class="game-card-panel"
                Padding="0"
                CornerRadius="8"
                BorderThickness="1"
                Background="{ThemeResource ControlFillColorDefaultBrush}"
                BorderBrush="{ThemeResource CardStrokeColorDefaultBrush}"
              >
                <div class="game-card-content">
                  <img
                    class="game-cover"
                    :src="getGodothubWorkImageUrl(item.work.id, item.work.cover_image)"
                    :alt="item.work.title"
                    draggable="false"
                  />
                  <div class="game-footer">
                    <TextBlock
                      :Text="item.work.title"
                      FontSize="18"
                      MaxLines="1"
                      TextTrimming="CharacterEllipsis"
                      FontWeight="SemiBold"
                    />
                    <TextBlock
                      :Text="item.work.short_description"
                      FontSize="14"
                      MaxLines="2"
                      Foreground="{ThemeResource TextFillColorTertiaryBrush}"
                      TextWrapping="Wrap"
                      TextTrimming="CharacterEllipsis"
                    />
                    <div class="game-card-meta">
                      <TextBlock
                        :Text="item.work.author_name"
                        FontSize="14"
                        Foreground="{ThemeResource TextFillColorSecondaryBrush}"
                      />
                      <TextBlock
                        v-if="item.work.version"
                        :Text="`v${item.work.version}`"
                        FontSize="14"
                        Foreground="{ThemeResource TextFillColorSecondaryBrush}"
                      />
                    </div>
                  </div>
                </div>
              </Border>
            </RouterLink>
          </div>
        </section>
      </StackPanel>
    </ScrollViewer>
  </div>
</template>

<style scoped>
.center-content {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  gap: 16px;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}

.center-scroll {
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

.game-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 240px;
  overflow: hidden;
  border-radius: 8px;
  color: inherit;
  text-decoration: none;
}

.game-card:focus-visible {
  outline: 2px solid var(--accent-fill-color-default, #0078d4);
  outline-offset: 2px;
}

.game-card-panel {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
}

.game-card-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.game-cover {
  display: block;
  flex-shrink: 0;
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border-radius: 6px 6px 0 0;
}

.game-footer {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding: 8px 10px 10px;
}

.game-card-meta {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-top: auto;
  padding-top: 10px;
  opacity: 0.72;
}
</style>
