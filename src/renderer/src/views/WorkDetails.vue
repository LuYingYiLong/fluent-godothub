<script setup lang="ts">
import {
  getCatalogWorkDetails,
  getCatalogWorkVersions,
  getWorkDetails,
  getWorkRatings
} from '@renderer/api/godothub'
import type {
  CatalogWorkDetailsResponse,
  WorkRating,
  WorkRatingSummary
} from '@renderer/types/godothub'
import {
  toCatalogWorkDetails,
  toGodothubWorkDetails,
  type WorkDetailsModel
} from '@renderer/utils/work-details'
import WorkPlayer from '@renderer/components/WorkPlayer.vue'
import MarkdownContent from '@renderer/components/MarkdownContent.vue'
import { computed, onBeforeUnmount, ref, resolveComponent, watch } from 'vue'
import type { WorkLikeBookmarkState } from '../../../shared/godothub-interactions'
import { useRoute, useRouter } from 'vue-router'
import {
  Border,
  Button,
  ContentDialog,
  FlipView,
  Flyout,
  Image,
  InfoBar,
  PersonPicture,
  ProgressRing,
  Rating,
  ScrollViewer,
  StackPanel,
  TextBlock
} from 'winuionweb'
import { ZodError } from 'zod'
import { formatLocalizedDate, getGodothubAuthorImageUrl } from '@renderer/utils/utils.js'
import prettyBytes from 'pretty-bytes'
import { useI18n } from 'vue-i18n'
import VueQrcode from 'vue-qrcode'
import { sanitizeCommentHtml } from '@renderer/utils/html.js'
import AppIcon from '@renderer/components/AppIcon.vue'
import { getLegacyWinUIComponents } from '@renderer/plugins/legacy-winui'
import {
  Clock3,
  Download,
  Eye,
  Flame,
  Gamepad2,
  HandHeart,
  HeartMinus,
  HeartPlus,
  History,
  Link2,
  Logs,
  Package,
  Pencil,
  Share,
  Star,
  StarOff,
  Tag
} from 'lucide-vue-next'

defineOptions({
  components: getLegacyWinUIComponents(['DataTemplate', 'Run', 'LineBreak', 'Span'])
})

const router = useRouter()
const route = useRoute()

const isGodotSource = computed(() => route.meta.workSource === 'godot')

const work = ref<WorkDetailsModel | null>(null)
const versionsLoading = ref(false)
const versionsErrorMessage = ref('')
let catalogDetails: CatalogWorkDetailsResponse | null = null

const DataTemplate = resolveComponent('DataTemplate')
const interactions = ref<WorkLikeBookmarkState | null>(null)
const interactionsLoading = ref<boolean>(false)
const interactionPending = ref<boolean>(false)
const interactionsErrorMessage = ref<string>('')
const canUpdateInteractions = computed(
  () =>
    work.value?.capabilities.social === true &&
    interactions.value !== null &&
    !interactionsLoading.value &&
    !interactionPending.value
)
const ratings = ref<WorkRating[]>([])
const ratingSummary = ref<WorkRatingSummary | null>(null)
const ratingsCursor = ref<string>('')
const loading = ref<boolean>(true)
const ratingsLoading = ref<boolean>(false)
const loadingMoreRatings = ref<boolean>(false)
const isPlaying = ref<boolean>(false)
const playFreeOnly = ref<boolean>(true)
const softwareLaunchDialog = ref<InstanceType<typeof ContentDialog> | null>(null)
const softwareLaunchPending = ref<boolean>(false)
const errorMessage = ref<string>('')
const ratingsErrorMessage = ref<string>('')
const updateNoteDialog = ref<InstanceType<typeof ContentDialog> | null>(null)
const updateNoteDialogPending = ref<boolean>(false)

const { locale: uiLocale } = useI18n()
const godothubLocale = computed(() => uiLocale.value.split('-')[0].toLowerCase())
const canonicalPath = computed(
  () =>
    `${isGodotSource.value ? '/asset' : ''}/${String(route.params.userIdentifier ?? '')}/${String(route.params.slug ?? '')}`
)
const workImageItems = computed(() => work.value?.images ?? [])
const publishedAtText = computed(() => {
  const value = work.value?.publishedAt
  return value ? formatLocalizedDate(value, uiLocale.value) : ''
})
const updatedAtText = computed(() => {
  const value = work.value?.updatedAt
  return value ? formatLocalizedDate(value, uiLocale.value) : ''
})
const versionUpdatedAtText = computed(() => {
  const value = work.value?.versionUpdatedAt
  return value ? formatLocalizedDate(value, uiLocale.value) : ''
})
const onlineActionKey = computed(() =>
  work.value?.category === 'game'
    ? 'workDetails.actions.playOnline'
    : 'workDetails.actions.useOnline'
)
const shareUrl = computed(
  () =>
    `https://godothub.com/${godothubLocale.value}${work.value?.canonicalPath ?? canonicalPath.value}`
)
const compatibilityText = computed(() => {
  const range = work.value?.compatibility
  if (!range) return ''
  if (range.min && range.max) return `Godot ${range.min}–${range.max}`
  if (range.min) return `Godot ≥ ${range.min}`
  if (range.max) return `Godot ≤ ${range.max}`
  return ''
})

let latestRequestId = 0
let latestRatingsRequestId = 0
let latestInteractionsRequestId = 0
let latestVersionsRequestId = 0

async function loadWorkInteractions(): Promise<void> {
  const details = work.value
  if (!details?.capabilities.social) return

  const pageRequestId = latestRequestId
  const requestId = ++latestInteractionsRequestId
  interactionsLoading.value = true
  interactionsErrorMessage.value = ''

  try {
    const state = await window.api.work.getLikeBookmarkState(details.id, godothubLocale.value)
    if (pageRequestId !== latestRequestId || requestId !== latestInteractionsRequestId) return
    interactions.value = state
  } catch (error) {
    if (pageRequestId !== latestRequestId || requestId !== latestInteractionsRequestId) return
    // 状态未知时暂停操作，重试只查询状态，不重复发送点赞或收藏请求
    interactions.value = null
    interactionsErrorMessage.value = 'workDetails.message.interactionsLoadFailed'
    console.error('Failed to load work like and bookmark state', error)
  } finally {
    if (pageRequestId === latestRequestId && requestId === latestInteractionsRequestId) {
      interactionsLoading.value = false
    }
  }
}

async function updateWorkInteraction(action: 'like' | 'bookmark'): Promise<void> {
  const details = work.value
  const state = interactions.value
  if (!details || !state || !canUpdateInteractions.value) return

  const pageRequestId = latestRequestId
  interactionPending.value = true
  interactionsErrorMessage.value = ''

  try {
    if (action === 'like') {
      await window.api.work.setLiked(details.id, !state.liked)
    } else {
      await window.api.work.setBookmarked(details.id, !state.bookmarked)
    }
    if (pageRequestId !== latestRequestId) return

    // 以 interactions 的完整状态为准，不根据操作响应修改本地数量和选中状态
    await loadWorkInteractions()
  } catch (error) {
    if (pageRequestId !== latestRequestId) return
    interactions.value = null
    interactionsErrorMessage.value = 'workDetails.message.interactionUpdateFailed'
    console.error('Failed to update work interaction', error)
  } finally {
    if (pageRequestId === latestRequestId) interactionPending.value = false
  }
}

async function loadWorkRatings(cursor?: string): Promise<void> {
  const details = work.value
  if (!details?.capabilities.reviews) return

  const requestId = ++latestRatingsRequestId
  const isLoadingMore = Boolean(cursor)
  ratingsErrorMessage.value = ''

  if (isLoadingMore) {
    loadingMoreRatings.value = true
  } else {
    ratingsLoading.value = true
  }

  try {
    const response = await getWorkRatings(details.id, godothubLocale.value, cursor)
    if (requestId !== latestRatingsRequestId || work.value?.id !== details.id) return

    const incoming = response.data.items.map((rating) => ({
      ...rating,
      sanitized_html: sanitizeCommentHtml(rating.sanitized_html)
    }))
    ratings.value = isLoadingMore ? [...ratings.value, ...incoming] : incoming
    ratingSummary.value = response.data.summary
    ratingsCursor.value = response.data.next_cursor
  } catch (error) {
    if (requestId !== latestRatingsRequestId) return

    ratingsErrorMessage.value = 'workDetails.reviews.loadFailed'
    console.error('Failed to load work ratings', error)
  } finally {
    if (requestId === latestRatingsRequestId) {
      if (isLoadingMore) {
        loadingMoreRatings.value = false
      } else {
        ratingsLoading.value = false
      }
    }
  }
}

function loadMoreRatings(): void {
  void loadWorkRatings(ratingsCursor.value)
}

async function loadWorkDetails(): Promise<void> {
  const requestId = ++latestRequestId
  const path = canonicalPath.value
  const locale = godothubLocale.value
  const isCatalog = isGodotSource.value
  softwareLaunchDialog.value?.Hide()
  updateNoteDialog.value?.Hide()
  updateNoteDialogPending.value = false
  softwareLaunchPending.value = false
  isPlaying.value = false
  playFreeOnly.value = true
  latestRatingsRequestId += 1
  latestInteractionsRequestId += 1
  latestVersionsRequestId += 1
  catalogDetails = null
  work.value = null
  versionsLoading.value = false
  versionsErrorMessage.value = ''
  interactions.value = null
  interactionsLoading.value = false
  interactionPending.value = false
  interactionsErrorMessage.value = ''
  loading.value = true
  errorMessage.value = ''
  ratings.value = []
  ratingSummary.value = null
  ratingsCursor.value = ''
  ratingsErrorMessage.value = ''
  ratingsLoading.value = false
  loadingMoreRatings.value = false

  try {
    if (isCatalog) {
      const details = await getCatalogWorkDetails(path, locale)
      if (requestId !== latestRequestId) return
      catalogDetails = details
      work.value = toCatalogWorkDetails(details)
      if (details.capabilities.versions) void loadCatalogVersions()
    } else {
      const details = await getWorkDetails(path, locale)
      if (requestId !== latestRequestId) return
      work.value = toGodothubWorkDetails(details)
      void loadWorkRatings()
    }
    void loadWorkInteractions()
  } catch (error) {
    if (requestId !== latestRequestId) return

    if (error instanceof ZodError) {
      errorMessage.value = 'workDetails.message.workDetailsResponseValidationFailed'
      console.error('Work details response validation failed', error.issues)
    } else {
      errorMessage.value = 'workDetails.message.failedToLoadWorkDetails'
      console.error('Failed to load work details', error)
    }
    work.value = null
  } finally {
    if (requestId === latestRequestId) {
      loading.value = false
    }
  }
}

async function loadCatalogVersions(): Promise<void> {
  const details = catalogDetails
  if (!details?.capabilities.versions) return
  const pageRequestId = latestRequestId
  const requestId = ++latestVersionsRequestId
  versionsLoading.value = true
  versionsErrorMessage.value = ''
  try {
    const response = await getCatalogWorkVersions(details.canonicalPath, godothubLocale.value)
    if (pageRequestId !== latestRequestId || requestId !== latestVersionsRequestId) return
    work.value = toCatalogWorkDetails(details, response)
  } catch (error) {
    if (pageRequestId !== latestRequestId || requestId !== latestVersionsRequestId) return
    versionsErrorMessage.value = 'workDetails.message.versionsLoadFailed'
    console.error('Failed to load catalog work versions', error)
  } finally {
    if (pageRequestId === latestRequestId && requestId === latestVersionsRequestId) {
      versionsLoading.value = false
    }
  }
}

async function copyShareLinkToClipboard(): Promise<void> {
  await navigator.clipboard.writeText(shareUrl.value)
}

function openProfile(numberId: number | string): void {
  router.push({ name: 'profile', params: { userIdentifier: String(numberId) } })
}

async function startWebRuntime(): Promise<void> {
  const details = work.value
  if (
    !details ||
    loading.value ||
    isPlaying.value ||
    softwareLaunchPending.value ||
    updateNoteDialogPending.value ||
    !details.capabilities.webRuntime
  )
    return

  if (details.category !== 'software') {
    playFreeOnly.value = true
    isPlaying.value = true
    return
  }
  if (!softwareLaunchDialog.value) return

  const pageRequestId = latestRequestId
  softwareLaunchPending.value = true
  try {
    const result = await softwareLaunchDialog.value.ShowAsync()
    if (
      result !== 'Primary' ||
      pageRequestId !== latestRequestId ||
      loading.value ||
      work.value?.id !== details.id
    )
      return

    // 仅在确认后挂载播放器，扣费与 24 小时去重由服务端判断
    playFreeOnly.value = false
    isPlaying.value = true
  } catch (error) {
    console.error('Failed to show software launch confirmation', error)
  } finally {
    if (pageRequestId === latestRequestId) softwareLaunchPending.value = false
  }
}

async function showUpdateNoteDialog(): Promise<void> {
  if (softwareLaunchPending.value) return
  if (!updateNoteDialog.value || updateNoteDialogPending.value || !work.value?.updateNote) return

  const requestId = latestRequestId
  updateNoteDialogPending.value = true
  try {
    await updateNoteDialog.value.ShowAsync()
  } finally {
    if (requestId === latestRequestId) updateNoteDialogPending.value = false
  }
}

watch([canonicalPath, godothubLocale], () => void loadWorkDetails(), { immediate: true })

onBeforeUnmount(() => {
  latestRequestId += 1
  softwareLaunchDialog.value?.Hide()
  updateNoteDialog.value?.Hide()
  latestRatingsRequestId += 1
  latestInteractionsRequestId += 1
  latestVersionsRequestId += 1
})
</script>

<template>
  <ProgressRing
    v-if="loading"
    style="display: flex; align-items: center; justify-content: center"
  />
  <InfoBar
    v-else-if="errorMessage"
    :Title="$t(errorMessage)"
    Message=""
    IsOpen="True"
    Severity="Error"
    IsClosable="False"
    style="padding: 36px"
  />
  <ScrollViewer
    v-else-if="work"
    Width="100%"
    Height="100%"
    HorizontalScrollMode="Disabled"
    HorizontalScrollBarVisibility="Disabled"
    VerticalScrollMode="Auto"
    VerticalScrollBarVisibility="Auto"
  >
    <main class="work-details-page">
      <article class="work-details">
        <StackPanel class="work-gallery-column" Orientation="Vertical" Spacing="12">
          <!--比例是16:9-->
          <WorkPlayer
            v-if="isPlaying"
            :work-id="work.id"
            :canonical-path="work.canonicalPath"
            :title="work.title"
            :free-only="playFreeOnly"
            @exit="isPlaying = false"
          />
          <FlipView
            v-else-if="workImageItems.length"
            :ItemsSource="workImageItems"
            class="work-gallery"
            Width="100%"
          >
            <FlipView.ItemTemplate>
              <DataTemplate>
                <Image Source="{x:Bind url}" />
              </DataTemplate>
            </FlipView.ItemTemplate>
          </FlipView>
          <div v-else class="work-gallery work-gallery-placeholder">
            <TextBlock :Text="$t('workCard.noCover')" />
          </div>
          <Border
            Padding="12"
            CornerRadius="8"
            BorderThickness="1"
            Background="{ThemeResource ControlFillColorDefaultBrush}"
            BorderBrush="{ThemeResource CardStrokeColorDefaultBrush}"
          >
            <StackPanel
              Orientation="Horizontal"
              Spacing="4"
              style="display: flex; justify-content: space-between"
            >
              <StackPanel Orientation="Horizontal" Spacing="4">
                <Button
                  v-if="work.capabilities.webRuntime && !isPlaying"
                  Style="{StaticResource AccentButtonStyle}"
                  :IsEnabled="!softwareLaunchPending && !updateNoteDialogPending"
                  @click="startWebRuntime"
                >
                  <StackPanel Orientation="Horizontal" Spacing="4">
                    <AppIcon windows="&#xE7FC;" :fallback="Gamepad2" />
                    <TextBlock :Text="$t(onlineActionKey)" />
                  </StackPanel>
                </Button>
                <Button
                  v-if="work.capabilities.social"
                  :IsEnabled="canUpdateInteractions"
                  :aria-pressed="interactions?.liked ?? false"
                  :Style="interactions?.liked ? '{StaticResource AccentButtonStyle}' : ''"
                  @click="updateWorkInteraction('like')"
                >
                  <StackPanel Orientation="Horizontal" Spacing="4">
                    <AppIcon
                      :windows="interactions?.liked ? '&#xF3BF;' : '&#xE8E1;'"
                      :fallback="interactions?.liked ? HeartMinus : HeartPlus"
                    />
                    <TextBlock
                      :Text="
                        $t(
                          interactions?.liked
                            ? 'workDetails.actions.liked'
                            : 'workDetails.actions.like'
                        )
                      "
                    />
                    <TextBlock v-if="interactions" :Text="String(interactions.like_count)" />
                  </StackPanel>
                </Button>
                <Button
                  v-if="work.capabilities.social"
                  :IsEnabled="canUpdateInteractions"
                  :aria-pressed="interactions?.bookmarked ?? false"
                  :Style="interactions?.bookmarked ? '{StaticResource AccentButtonStyle}' : ''"
                  @click="updateWorkInteraction('bookmark')"
                >
                  <StackPanel Orientation="Horizontal" Spacing="4">
                    <AppIcon
                      :windows="interactions?.bookmarked ? '&#xE735;' : '&#xE734;'"
                      :fallback="interactions?.bookmarked ? StarOff : Star"
                    />
                    <TextBlock
                      :Text="
                        $t(
                          interactions?.bookmarked
                            ? 'workDetails.actions.bookmarked'
                            : 'workDetails.actions.bookmark'
                        )
                      "
                    />
                  </StackPanel>
                </Button>
                <Button v-if="work.capabilities.support">
                  <StackPanel Orientation="Horizontal" Spacing="4">
                    <AppIcon windows="&#xEB51;" :fallback="HandHeart" />
                    <TextBlock :Text="$t('workDetails.actions.support')" />
                  </StackPanel>
                </Button>
              </StackPanel>
              <!--操作区-->
              <Button Style="{StaticResource SubtleButtonStyle}">
                <StackPanel Orientation="Horizontal" Spacing="4">
                  <AppIcon windows="&#xE72D;" :fallback="Share" />
                  <TextBlock :Text="$t('workDetails.actions.share')" />
                </StackPanel>
                <Button.Flyout>
                  <Flyout>
                    <StackPanel Spacing="4">
                      <VueQrcode
                        :value="shareUrl"
                        :width="180"
                        error-correction-level="M"
                        type="image/png"
                        :color="{ dark: '#000000ff', light: '#ffffffff' }"
                      />
                      <Button
                        Width="100%"
                        Style="{StaticResource AccentButtonStyle}"
                        @click="copyShareLinkToClipboard()"
                      >
                        <StackPanel Orientation="Horizontal" Spacing="4">
                          <AppIcon windows="&#xE71B;" :fallback="Link2" />
                          <TextBlock :Text="$t('workDetails.actions.copyLink')" />
                        </StackPanel>
                      </Button>
                    </StackPanel>
                  </Flyout>
                </Button.Flyout>
              </Button>
            </StackPanel>
          </Border>
          <InfoBar
            v-if="interactionsErrorMessage"
            IsOpen="True"
            Severity="Error"
            :Title="$t(interactionsErrorMessage)"
            Message=""
            IsClosable="False"
          >
            <InfoBar.ActionButton>
              <Button
                :IsEnabled="!interactionsLoading && !interactionPending"
                @click="loadWorkInteractions()"
              >
                <TextBlock :Text="$t('workDetails.actions.refreshState')" />
              </Button>
            </InfoBar.ActionButton>
          </InfoBar>
          <!--插件描述区-->
          <MarkdownContent v-if="isGodotSource" :source="work.description" :base-url="shareUrl" />
          <!--评论区-->
          <Border
            v-if="work.capabilities.reviews"
            Padding="12"
            CornerRadius="8"
            BorderThickness="1"
            Background="{ThemeResource ControlFillColorDefaultBrush}"
            BorderBrush="{ThemeResource CardStrokeColorDefaultBrush}"
          >
            <StackPanel Spacing="8">
              <StackPanel
                Orientation="Horizontal"
                Spacing="8"
                style="display: flex; justify-content: space-between"
              >
                <TextBlock
                  :Text="$t('workDetails.reviews.title')"
                  Style="{StaticResource SubtitleTextBlockStyle}"
                />
                <Rating
                  v-if="ratingSummary && ratingSummary.count > 0 && ratingSummary.average > 0"
                  IsReadOnly="True"
                  :Value="ratingSummary.average"
                  :Caption="$t('workDetails.reviews.average')"
                />
              </StackPanel>
              <ProgressRing v-if="ratingsLoading" />
              <InfoBar
                v-if="ratingsErrorMessage"
                IsOpen="True"
                Severity="Error"
                :Title="$t(ratingsErrorMessage)"
                Message=""
                IsClosable="False"
              >
                <InfoBar.ActionButton>
                  <Button
                    v-if="ratingsErrorMessage && ratings.length === 0"
                    @click="loadWorkRatings()"
                  >
                    <TextBlock :Text="$t('workDetails.reviews.retry')" />
                  </Button>
                </InfoBar.ActionButton>
              </InfoBar>
              <TextBlock
                v-if="!ratingsLoading && ratings.length === 0 && !ratingsErrorMessage"
                :Text="$t('workDetails.reviews.empty')"
                Foreground="{ThemeResource TextFillColorSecondaryBrush}"
              />
              <div v-if="ratings.length > 0" class="ratings-list">
                <article v-for="rating in ratings" :key="rating.id" class="rating-card">
                  <div class="rating-author-row">
                    <button
                      type="button"
                      class="profile-trigger"
                      @click="openProfile(rating.author.number_id)"
                    >
                      <PersonPicture
                        v-if="rating.author.avatar"
                        :ProfilePicture="
                          getGodothubAuthorImageUrl(rating.author.id, rating.author.avatar)
                        "
                        Width="46"
                      />
                      <PersonPicture v-else :DisplayName="rating.author.name" Width="46" />
                    </button>
                    <div class="rating-author-info">
                      <TextBlock
                        :Text="rating.author.name"
                        Style="{StaticResource BodyLargeStrongTextBlockStyle}"
                      />
                      <Rating IsReadOnly="True" :Value="rating.rating" />
                    </div>
                  </div>
                  <TextBlock
                    v-if="rating.title"
                    Style="{StaticResource BodyLargeTextBlockStyle}"
                    class="rating-title"
                    :Text="rating.title"
                    IsTextSelectionEnabled="True"
                  />
                  <!-- eslint-disable vue/no-v-html -->
                  <!--已在数据入口用 DOMPurify 白名单清洗-->
                  <div
                    v-if="rating.can_read"
                    class="rating-content"
                    v-html="rating.sanitized_html"
                  />
                  <!-- eslint-enable vue/no-v-html -->
                  <TextBlock
                    v-else
                    :Text="$t('workDetails.reviews.contentUnavailable')"
                    Foreground="{ThemeResource TextFillColorSecondaryBrush}"
                  />
                </article>
              </div>
              <Button
                v-if="ratingsCursor"
                :IsEnabled="!loadingMoreRatings"
                @click="loadMoreRatings"
              >
                <ProgressRing v-if="loadingMoreRatings" />
                <TextBlock v-else :Text="$t('workDetails.reviews.loadMore')" />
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
                <button
                  v-if="work.author.numberId !== null"
                  type="button"
                  class="profile-trigger"
                  @click="openProfile(work.author.numberId)"
                >
                  <PersonPicture
                    :ProfilePicture="work.author.avatarUrl ?? undefined"
                    :DisplayName="work.author.name"
                    Width="50"
                  />
                </button>
                <PersonPicture v-else :DisplayName="work.author.name" Width="50" />
                <StackPanel Spacing="2">
                  <TextBlock
                    :Text="work.author.name"
                    FontSize="20"
                    FontWeight="SemiBold"
                    IsTextSelectionEnabled="True"
                  />
                  <TextBlock
                    v-if="work.author.identifier"
                    :Text="work.author.identifier"
                    FontSize="14"
                    Foreground="{ThemeResource TextFillColorSecondaryBrush}"
                    IsTextSelectionEnabled="True"
                  />
                </StackPanel>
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
                  MaxLines="1"
                  TextTrimming="CharacterEllipsis"
                  Style="{StaticResource SubtitleTextBlockStyle}"
                />
                <TextBlock
                  :Text="work.summary"
                  MaxLines="2"
                  TextWrapping="Wrap"
                  TextTrimming="CharacterEllipsis"
                  IsTextSelectionEnabled="True"
                />
                <TextBlock
                  v-if="!isGodotSource"
                  :Text="$t('workDetails.sections.description')"
                  MaxLines="1"
                  Style="{StaticResource SubtitleTextBlockStyle}"
                />
                <MarkdownContent
                  v-if="!isGodotSource"
                  :source="work.description"
                  :base-url="shareUrl"
                />
              </StackPanel>
            </Border>
            <ProgressRing v-if="versionsLoading" />
            <InfoBar
              v-if="versionsErrorMessage"
              IsOpen="True"
              Severity="Warning"
              :Title="$t(versionsErrorMessage)"
              Message=""
              IsClosable="False"
            >
              <InfoBar.ActionButton>
                <Button :IsEnabled="!versionsLoading" @click="loadCatalogVersions">
                  <TextBlock :Text="$t('workDetails.reviews.retry')" />
                </Button>
              </InfoBar.ActionButton>
            </InfoBar>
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
                  MaxLines="1"
                  Style="{StaticResource SubtitleTextBlockStyle}"
                />
                <Rating
                  v-if="
                    work.source === 'godot' &&
                    work.stats.ratingCount > 0 &&
                    work.stats.averageRating > 0
                  "
                  IsReadOnly="True"
                  :Value="work.stats.averageRating"
                  :Caption="$t('workDetails.reviews.average')"
                />
                <!--其它信息-->
                <div class="work-meta-grid">
                  <StackPanel class="work-meta-item" Orientation="Horizontal" Spacing="8">
                    <AppIcon windows="&#xE890;" :fallback="Eye" />
                    <TextBlock>
                      <Run
                        :Text="$t('workDetails.metadata.views')"
                        Foreground="{ThemeResource TextFillColorSecondaryBrush}"
                      />
                      <LineBreak />
                      <Span>{{ work.stats.views }}</Span>
                    </TextBlock>
                  </StackPanel>
                  <StackPanel
                    v-if="work.version"
                    class="work-meta-item"
                    Orientation="Horizontal"
                    Spacing="8"
                  >
                    <AppIcon windows="&#xE823;" :fallback="Clock3" />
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
                    <AppIcon windows="&#xE8EC;" :fallback="Tag" />
                    <TextBlock>
                      <Run
                        :Text="$t('workDetails.metadata.category')"
                        Foreground="{ThemeResource TextFillColorSecondaryBrush}"
                      />
                      <LineBreak />
                      <Span>{{ work.category }}</Span>
                    </TextBlock>
                  </StackPanel>
                  <StackPanel
                    v-if="work.packageSizeBytes !== null"
                    class="work-meta-item"
                    Orientation="Horizontal"
                    Spacing="8"
                  >
                    <AppIcon windows="&#xE7B8;" :fallback="Package" />
                    <TextBlock>
                      <Run
                        :Text="$t('workDetails.metadata.packageSize')"
                        Foreground="{ThemeResource TextFillColorSecondaryBrush}"
                      />
                      <LineBreak />
                      <Span>{{ prettyBytes(work.packageSizeBytes, { locale: uiLocale }) }}</Span>
                    </TextBlock>
                  </StackPanel>
                  <StackPanel class="work-meta-item" Orientation="Horizontal" Spacing="8">
                    <AppIcon windows="&#xE81C;" :fallback="History" />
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
                    <AppIcon windows="&#xE81C;" :fallback="History" />
                    <TextBlock>
                      <Run
                        :Text="$t('workDetails.metadata.updated')"
                        Foreground="{ThemeResource TextFillColorSecondaryBrush}"
                      />
                      <LineBreak />
                      <Span>{{ updatedAtText }}</Span>
                    </TextBlock>
                  </StackPanel>
                  <StackPanel class="work-meta-item" Orientation="Horizontal" Spacing="8">
                    <AppIcon windows="&#xECAD;" :fallback="Flame" />
                    <TextBlock>
                      <Run
                        :Text="$t('workDetails.metadata.heatScore')"
                        Foreground="{ThemeResource TextFillColorSecondaryBrush}"
                      />
                      <LineBreak />
                      <Span>{{ work.stats.heatScore }}</Span>
                    </TextBlock>
                  </StackPanel>
                  <!--下载量信息-->
                  <StackPanel class="work-meta-item" Orientation="Horizontal" Spacing="8">
                    <AppIcon windows="&#xE896;" :fallback="Download" />
                    <TextBlock>
                      <Run
                        :Text="$t('workDetails.metadata.downloadCount')"
                        Foreground="{ThemeResource TextFillColorSecondaryBrush}"
                      />
                      <LineBreak />
                      <Span>{{ work.stats.downloads }}</Span>
                    </TextBlock>
                  </StackPanel>
                  <!--兼容性信息-->
                  <StackPanel
                    v-if="compatibilityText"
                    class="work-meta-item"
                    Orientation="Horizontal"
                    Spacing="8"
                  >
                    <AppIcon :fallback="Package" />
                    <TextBlock>
                      <Run
                        :Text="$t('workDetails.metadata.compatibility')"
                        Foreground="{ThemeResource TextFillColorSecondaryBrush}"
                      />
                      <LineBreak />
                      <Span>{{ compatibilityText }}</Span>
                    </TextBlock>
                  </StackPanel>
                  <!--许可证信息-->
                  <StackPanel
                    v-if="work.license"
                    class="work-meta-item"
                    Orientation="Horizontal"
                    Spacing="8"
                  >
                    <AppIcon :fallback="Tag" />
                    <StackPanel Spacing="0">
                      <TextBlock
                        :Text="$t('workDetails.metadata.license')"
                        Foreground="{ThemeResource TextFillColorSecondaryBrush}"
                      />
                      <a
                        v-if="work.license.url"
                        :href="work.license.url"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="license-link"
                        >{{ work.license.name }}</a
                      >
                      <TextBlock v-else :Text="work.license.name" />
                    </StackPanel>
                  </StackPanel>
                </div>
              </StackPanel>
            </Border>
            <Button v-if="work.capabilities.update" HorizontalAlignment="Stretch">
              <StackPanel Orientation="Horizontal" Spacing="4">
                <AppIcon windows="&#xE70F;" :fallback="Pencil" />
                <TextBlock :Text="$t('workDetails.actions.updateWork')" />
              </StackPanel>
            </Button>
            <Button
              v-if="work.updateNote"
              HorizontalAlignment="Stretch"
              @click="showUpdateNoteDialog"
            >
              <StackPanel Orientation="Horizontal" Spacing="4">
                <AppIcon :fallback="Logs" />
                <TextBlock :Text="$t('workDetails.sections.updateNote')" />
              </StackPanel>
            </Button>
          </StackPanel>
        </div>
      </article>
    </main>
  </ScrollViewer>
  <ContentDialog
    v-if="work?.capabilities.webRuntime && work.category === 'software'"
    ref="softwareLaunchDialog"
    :Title="$t('workDetails.softwareLaunch.title')"
    :Content="$t('workDetails.softwareLaunch.message', { title: work.title })"
    :PrimaryButtonText="$t('workDetails.softwareLaunch.confirm')"
    :CloseButtonText="$t('workDetails.softwareLaunch.cancel')"
    DefaultButton="Close"
  />
  <ContentDialog
    v-if="work?.updateNote"
    ref="updateNoteDialog"
    :Title="$t('workDetails.sections.updateNote')"
    :CloseButtonText="$t('workDetails.actions.ok')"
    DefaultButton="Close"
  >
    <ContentDialog.Content>
      <StackPanel Spacing="8">
        <TextBlock
          :Text="versionUpdatedAtText"
          Foreground="{ThemeResource TextFillColorSecondaryBrush}"
        />
        <MarkdownContent :source="work.updateNote" :base-url="shareUrl" />
      </StackPanel>
    </ContentDialog.Content>
  </ContentDialog>
</template>

<style scoped>
.work-details-page {
  box-sizing: border-box;
  width: 100%;
  min-height: 100%;
  padding: 24px;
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

.work-gallery-placeholder {
  display: grid;
  place-items: center;
}

.license-link {
  color: inherit;
  text-decoration: underline;
  overflow-wrap: anywhere;
}

.work-content {
  grid-column: span 4;
  min-width: 0;
}

.profile-trigger {
  display: inline-flex;
  padding: 0;
  border: 0;
  border: 50%;
  cursor: pointer;
  background: transparent;
  appearance: none;
}

.work-meta-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  row-gap: 8px;
  width: 100%;
}

.work-meta-item {
  min-width: 0;
  width: 100%;
  padding-left: 8px;
}

.ratings-list {
  display: grid;
  gap: 8px;
  min-width: 0;
}

.rating-card {
  min-width: 0;
  padding: 12px;
  border-radius: 8px;
  background: var(--SubtleFillColorSecondaryBrush, var(--subtle-secondary, transparent));
}

.rating-author-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.rating-author-info {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.rating-title {
  margin-top: 8px;
}

.rating-content {
  margin-top: 8px;
  overflow-wrap: anywhere;
  line-height: 1.6;
  user-select: text;
}

.rating-content :deep(p) {
  font-size: 14px;
  margin: 0 0 4px 0;
}

.rating-content :deep(p:last-child) {
  margin-bottom: 0;
}

.rating-content :deep(img) {
  max-width: 100%;
  height: auto;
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
