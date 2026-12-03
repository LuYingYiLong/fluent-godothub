<script setup lang="ts">
import { getWorkDetails } from '@renderer/api/godothub'
import type { WorkDetailsResponse } from '@renderer/types/godothub'
import { computed, ref, resolveComponent, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  Border,
  Button,
  FlipView,
  FontIcon,
  GridView,
  Image,
  PersonPicture,
  ProgressRing,
  StackPanel,
  SymbolIcon,
  TextBlock
} from 'winuionweb'
import { ZodError } from 'zod'
import Empty from '../components/Empty.vue'
import {
  formatLocalizedDate,
  getGodothubAuthorImageUrl,
  getGodothubWorkImageUrl
} from '@renderer/utils.js'
import prettyBytes from 'pretty-bytes'
import { useI18n } from 'vue-i18n'

const route = useRoute()
const DataTemplate = resolveComponent('DataTemplate')
const work = ref<WorkDetailsResponse | null>(null)
const loading = ref<boolean>(true)
const errorMessage = ref<string>('')

const { locale: uiLocale } = useI18n()
const godothubLocale = computed(() => uiLocale.value.split('-')[0].toLowerCase())
const canonicalPath = computed(
  () => `/${String(route.params.userIdentifier ?? '')}/${String(route.params.slug ?? '')}`
)
const workImageItems = computed(() => {
  const details = work.value
  if (!details) return []

  return [details.cover_image, ...details.screenshots].map((image) => ({
    url: getGodothubWorkImageUrl(details.id, image)
  }))
})
const publishedAtText = computed(() => {
  const value = work.value?.published_at
  return value ? formatLocalizedDate(value, uiLocale.value) : ''
})
const UpdatedAtText = computed(() => {
  const value = work.value?.updated
  return value ? formatLocalizedDate(value, uiLocale.value) : ''
})

let latestRequestId = 0

async function loadWorkDetails(): Promise<void> {
  const requestId = ++latestRequestId
  loading.value = true
  errorMessage.value = ''

  try {
    const details = await getWorkDetails(canonicalPath.value, godothubLocale.value)
    if (requestId !== latestRequestId) return
    work.value = details
  } catch (error) {
    if (requestId !== latestRequestId) return

    if (error instanceof ZodError) {
      errorMessage.value = 'workDetailsResponseValidationFailed'
      console.error('Work details response validation failed', error.issues)
    } else {
      errorMessage.value = 'failedToLoadWorkDetails'
      console.error('Failed to load work details', error)
    }
    work.value = null
  } finally {
    if (requestId === latestRequestId) {
      loading.value = false
    }
  }
}

watch([canonicalPath, godothubLocale], () => void loadWorkDetails(), { immediate: true })
</script>

<template>
  <main class="work-details-page">
    <ProgressRing v-if="loading" />
    <Empty v-else-if="errorMessage" :title="$t(errorMessage)" />

    <article v-else-if="work" class="work-details">
      <StackPanel class="work-gallery-column" Orientation="Vertical" Spacing="12">
        <!--比例是16:9 * 26-->
        <FlipView :ItemsSource="workImageItems" class="work-gallery" Width="100%">
          <FlipView.ItemTemplate>
            <DataTemplate>
              <Image Source="{x:Bind url}" />
            </DataTemplate>
          </FlipView.ItemTemplate>
        </FlipView>
        <Border
          Padding="12"
          CornerRadius="8"
          BorderThickness="1"
          Background="{ThemeResource ControlFillColorDefaultBrush}"
          BorderBrush="{ThemeResource CardStrokeColorDefaultBrush}"
        >
          <StackPanel Orientation="Horizontal" Spacing="4">
            <Button>
              <StackPanel Orientation="Horizontal" Spacing="4">
                <FontIcon Glyph="&#xE734;" />
                <TextBlock :Text="$t('workDetails.actions.bookmark')" />
              </StackPanel>
            </Button>
            <Button>
              <StackPanel Orientation="Horizontal" Spacing="4">
                <FontIcon Glyph="&#xEB51;" />
                <TextBlock :Text="$t('workDetails.actions.support')" />
              </StackPanel>
            </Button>
          </StackPanel>
        </Border>
      </StackPanel>
      <div class="work-content">
        <StackPanel Spacing="8">
          <Border
            Padding="12"
            CornerRadius="8"
            BorderThickness="1"
            Background="{ThemeResource ControlFillColorDefaultBrush}"
            BorderBrush="{ThemeResource CardStrokeColorDefaultBrush}"
          >
            <StackPanel Orientation="Horizontal" Spacing="8">
              <PersonPicture
                :ProfilePicture="getGodothubAuthorImageUrl(work.author_id, work.author_avatar)"
                Width="50"
              />
              <TextBlock FontSize="20" IsTextSelectionEnabled="True">
                <Span>
                  <Bold FontWeight="SemiBold">{{ work.author_name }}</Bold>
                  <LineBreak />
                  <Run Foreground="DarkGray" FontSize="14">{{ work.userIdentifier }}</Run>
                </Span>
              </TextBlock>
            </StackPanel>
          </Border>
          <Border
            Padding="12"
            CornerRadius="8"
            BorderThickness="1"
            Background="{ThemeResource ControlFillColorDefaultBrush}"
            BorderBrush="{ThemeResource CardStrokeColorDefaultBrush}"
          >
            <StackPanel Spacing="8">
              <TextBlock
                :Text="work.title"
                FontSize="20"
                MaxLines="1"
                TextTrimming="CharacterEllipsis"
                FontWeight="SemiBold"
              />
              <TextBlock
                :Text="work.short_description"
                MaxLines="2"
                TextWrapping="Wrap"
                TextTrimming="CharacterEllipsis"
                IsTextSelectionEnabled="True"
              />
              <TextBlock
                :Text="$t('workDetails.sections.description')"
                FontSize="20"
                MaxLines="1"
                FontWeight="SemiBold"
              />
              <TextBlock
                :Text="work.description"
                TextWrapping="Wrap"
                IsTextSelectionEnabled="True"
              />
            </StackPanel>
          </Border>
          <Border
            Padding="12"
            CornerRadius="8"
            BorderThickness="1"
            Background="{ThemeResource ControlFillColorDefaultBrush}"
            BorderBrush="{ThemeResource CardStrokeColorDefaultBrush}"
          >
            <StackPanel Spacing="8">
              <TextBlock
                :Text="$t('workDetails.sections.otherInfo')"
                FontSize="20"
                MaxLines="1"
                FontWeight="SemiBold"
              />
              <GridView class="work-meta-grid" SelectionMode="None">
                <GridView.ItemsPanel>
                  <ItemsPanelTemplate>
                    <ItemsWrapGrid Orientation="Horizontal" MaximumRowsOrColumns="2" />
                  </ItemsPanelTemplate>
                </GridView.ItemsPanel>
                <StackPanel class="work-meta-item" Orientation="Horizontal" Spacing="8">
                  <SymbolIcon Symbol="View" />
                  <TextBlock>
                    <Run
                      :Text="$t('workDetails.metadata.views')"
                      Foreground="{ThemeResource TextFillColorSecondaryBrush}"
                    />
                    <LineBreak />
                    <Span>{{ work.view_count }}</Span>
                  </TextBlock>
                </StackPanel>
                <StackPanel class="work-meta-item" Orientation="Horizontal" Spacing="8">
                  <SymbolIcon Symbol="Clock" />
                  <TextBlock>
                    <Run
                      :Text="$t('workDetails.metadata.version')"
                      Foreground="{ThemeResource TextFillColorSecondaryBrush}"
                    />
                    <LineBreak />
                    <Span>{{ work.version }}</Span>
                  </TextBlock>
                </StackPanel>
                <StackPanel class="work-meta-item" Orientation="Horizontal" Spacing="8">
                  <SymbolIcon Symbol="Tag" />
                  <TextBlock>
                    <Run
                      :Text="$t('workDetails.metadata.category')"
                      Foreground="{ThemeResource TextFillColorSecondaryBrush}"
                    />
                    <LineBreak />
                    <Span>{{ work.category }}</Span>
                  </TextBlock>
                </StackPanel>
                <StackPanel class="work-meta-item" Orientation="Horizontal" Spacing="8">
                  <FontIcon Glyph="&#xE7B8;" />
                  <TextBlock>
                    <Run
                      :Text="$t('workDetails.metadata.packageSize')"
                      Foreground="{ThemeResource TextFillColorSecondaryBrush}"
                    />
                    <LineBreak />
                    <Span>{{ prettyBytes(Number(work.package_size), { locale: uiLocale }) }}</Span>
                  </TextBlock>
                </StackPanel>
                <StackPanel class="work-meta-item" Orientation="Horizontal" Spacing="8">
                  <FontIcon Glyph="&#xE81C;" />
                  <TextBlock>
                    <Run
                      :Text="$t('workDetails.metadata.published')"
                      Foreground="{ThemeResource TextFillColorSecondaryBrush}"
                    />
                    <LineBreak />
                    <Span>{{ publishedAtText }}</Span>
                  </TextBlock>
                </StackPanel>
                <StackPanel class="work-meta-item" Orientation="Horizontal" Spacing="8">
                  <FontIcon Glyph="&#xE81C;" />
                  <TextBlock>
                    <Run
                      :Text="$t('workDetails.metadata.updated')"
                      Foreground="{ThemeResource TextFillColorSecondaryBrush}"
                    />
                    <LineBreak />
                    <Span>{{ UpdatedAtText }}</Span>
                  </TextBlock>
                </StackPanel>
              </GridView>
            </StackPanel>
          </Border>
        </StackPanel>
      </div>
    </article>
  </main>
</template>

<style scoped>
.work-details-page {
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: 24px;
  overflow: auto;
}

.work-details {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 24px;
}

.work-gallery-column {
  grid-column: span 8;
  width: 100%;
  min-width: 0;
}

.work-gallery {
  width: 100%;
  min-width: 0;
  aspect-ratio: 16 / 9;
}

.work-content {
  grid-column: span 4;
  min-width: 0;
}

.work-meta-grid {
  width: 100%;
}

.work-meta-grid :deep(.win-grid-view-inner) {
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
}

.work-meta-grid :deep(.win-grid-item) {
  width: auto !important;
}

.work-meta-item {
  width: 100%;
  padding-left: 8px;
}

@media (max-width: 720px) {
  .work-details {
    grid-template-columns: minmax(0, 1fr);
  }

  .work-gallery-column,
  .work-content {
    grid-column: 1 / -1;
  }
}
</style>
