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
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { WorkLikeBookmarkState } from '../../../shared/godothub-interactions'
import { useRoute, useRouter } from 'vue-router'
import {
  Border,
  Button,
  ContentDialog,
  InfoBar,
  PersonPicture,
  ProgressRing,
  Rating,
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
  Clock3Icon,
  DownloadIcon,
  FlameIcon,
  Gamepad2Icon,
  HeartMinusIcon,
  HeartPlusIcon,
  HistoryIcon,
  Link2Icon,
  LogsIcon,
  PackageIcon,
  PencilIcon,
  ShareIcon,
  StarOffIcon,
  StarIcon,
  TagIcon,
  HandHeartIcon,
  EyeIcon
} from 'lucide-vue-next'
import {
  ElAlert,
  ElCard,
  ElCarousel,
  ElCarouselItem,
  ElScrollbar,
  ElRow,
  ElCol,
  ElButton,
  ElSpace,
  ElPopover,
  ElAvatar,
  ElText
} from 'element-plus'
defineOptions({
  components: getLegacyWinUIComponents(['Run', 'LineBreak', 'Span'])
})

const router = useRouter()
const route = useRoute()

const isGodotSource = computed(() => route.meta.workSource === 'godot')

const work = ref<WorkDetailsModel | null>(null)
const versionsLoading = ref(false)
const versionsErrorMessage = ref('')
let catalogDetails: CatalogWorkDetailsResponse | null = null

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

const { t, locale: uiLocale } = useI18n()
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
  if (range.min && range.max) return `${range.min}-${range.max}`
  if (range.min) return `≥ ${range.min}`
  if (range.max) return `≤ ${range.max}`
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
  <div
    v-loading="loading"
    :element-loading-text="$t('workDetails.message.loading')"
    class="work-details-root"
  >
    <ElAlert v-if="errorMessage" :title="$t(errorMessage)" style="padding: 36px" />
    <ElScrollbar v-else-if="work" mask="top">
      <main class="work-details-page">
        <article class="work-details">
          <aside class="work-gallery-column" Orientation="Vertical" Spacing="12">
            <!--比例是16:9-->
            <WorkPlayer
              v-if="isPlaying"
              :work-id="work.id"
              :canonical-path="work.canonicalPath"
              :title="work.title"
              :free-only="playFreeOnly"
              @exit="isPlaying = false"
            />
            <ElCarousel
              v-else-if="workImageItems.length"
              class="work-gallery"
              height="100%"
              trigger="click"
            >
              <ElCarouselItem v-for="(image, index) in workImageItems" :key="image.url">
                <img
                  class="work-gallery-image"
                  :src="image.url"
                  :alt="`${work.title} ${index + 1}`"
                  draggable="false"
                />
              </ElCarouselItem>
            </ElCarousel>
            <ElCard shadow="never">
              <ElRow justify="space-between">
                <ElSpace>
                  <ElButton
                    v-if="work.capabilities.webRuntime && !isPlaying"
                    :disabled="softwareLaunchPending && updateNoteDialogPending"
                    type="primary"
                    @click="startWebRuntime"
                  >
                    <template #icon><Gamepad2Icon /></template>
                    {{ $t(onlineActionKey) }}
                  </ElButton>
                  <ElButton
                    v-if="work.capabilities.social"
                    :disabled="!canUpdateInteractions"
                    :aria-pressed="interactions?.liked ?? false"
                    @click="updateWorkInteraction('like')"
                  >
                    <template #icon>
                      <HeartMinusIcon v-if="interactions?.liked" />
                      <HeartPlusIcon v-else />
                    </template>
                    {{
                      t(
                        interactions?.liked
                          ? 'workDetails.actions.liked'
                          : 'workDetails.actions.like'
                      ) + String(interactions?.like_count)
                    }}
                  </ElButton>
                  <ElButton
                    v-if="work.capabilities.social"
                    :disabled="!canUpdateInteractions"
                    :aria-pressed="interactions?.bookmarked ?? false"
                    :type="interactions?.bookmarked ? 'primary' : ''"
                    @click="updateWorkInteraction('bookmark')"
                  >
                    <template #icon>
                      <StarOffIcon v-if="interactions?.bookmarked" />
                      <StarIcon v-else />
                    </template>
                    {{
                      $t(
                        interactions?.bookmarked
                          ? 'workDetails.actions.bookmarked'
                          : 'workDetails.actions.bookmark'
                      )
                    }}
                  </ElButton>
                  <ElButton v-if="work.capabilities.support">
                    <template #icon>
                      <HandHeartIcon />
                    </template>
                    {{ t('workDetails.actions.support') }}
                  </ElButton>
                </ElSpace>

                <ElPopover trigger="click">
                  <template #reference>
                    <ElButton text>
                      <template #icon>
                        <ShareIcon />
                      </template>
                      {{ t('workDetails.actions.share') }}
                    </ElButton>
                  </template>
                  <VueQrcode
                    :value="shareUrl"
                    :width="180"
                    error-correction-level="M"
                    type="image/png"
                    :color="{ dark: '#000000ff', light: '#ffffffff' }"
                  />
                  <ElButton style="width: 100%" type="primary" @click="copyShareLinkToClipboard()">
                    <template #icon>
                      <Link2Icon />
                    </template>
                    {{ t('workDetails.actions.copyLink') }}
                  </ElButton>
                </ElPopover>
              </ElRow>
            </ElCard>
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
          </aside>
          <!--侧边栏-->
          <div class="work-content">
            <ElCard shadow="never">
              <div style="display: flex; gap: 8px">
                <button
                  v-if="work.author.numberId !== null"
                  type="button"
                  class="profile-trigger"
                  @click="openProfile(work.author.numberId)"
                >
                  <ElAvatar
                    :src="work.author.avatarUrl ?? undefined"
                    :alt="work.author.name"
                    :size="50"
                  />
                </button>
                <ElAvatar v-else :size="50">{{ work.author.name }}</ElAvatar>
                <div style="display: flex; flex-direction: column; gap: 2px">
                  <ElRow>
                    <ElText size="large" tag="b" truncated>{{ work.author.name }}</ElText>
                  </ElRow>
                  <ElRow>
                    <ElText v-if="work.author.identifier" truncated>
                      {{ work.author.identifier }}
                    </ElText>
                  </ElRow>
                </div>
              </div>
            </ElCard>

            <ElCard shadow="never">
              <div style="display: grid; gap: 8px">
                <ElRow>
                  <ElCol :span="24">
                    <ElText size="large" tag="b" truncated>{{ work.title }}</ElText>
                  </ElCol>
                  <ElCol :span="24">
                    <ElText :line-clamp="4" style="user-select: text">{{ work.summary }}</ElText>
                  </ElCol>
                </ElRow>
                <ElRow>
                  <ElCol :span="24">
                    <ElText v-if="!isGodotSource" size="large" tag="b" truncated>
                      {{ t('workDetails.sections.description') }}
                    </ElText>
                  </ElCol>
                  <ElCol :span="24">
                    <MarkdownContent
                      v-if="!isGodotSource"
                      :source="work.description"
                      :base-url="shareUrl"
                    />
                  </ElCol>
                </ElRow>
              </div>
            </ElCard>
            <!--其它信息-->
            <ElCard shadow="never">
              <div class="work-meta-grid">
                <!--浏览量-->
                <ElRow class="work-meta-item">
                  <ElCol :span="5">
                    <EyeIcon class="work-meta-icon" />
                  </ElCol>
                  <ElCol :span="19">
                    <ElRow>
                      <ElText truncated>{{ t('workDetails.metadata.views') }}</ElText>
                    </ElRow>
                    <ElRow>
                      <ElText size="large" truncated>{{ work.stats.views }}</ElText>
                    </ElRow>
                  </ElCol>
                </ElRow>
                <!--版本-->
                <ElRow class="work-meta-item">
                  <ElCol :span="5">
                    <Clock3Icon class="work-meta-icon" />
                  </ElCol>
                  <ElCol :span="19">
                    <ElRow>
                      <ElText truncated>{{ t('workDetails.metadata.version') }}</ElText>
                    </ElRow>
                    <ElRow>
                      <ElText size="large" truncated>{{ work.version }}</ElText>
                    </ElRow>
                  </ElCol>
                </ElRow>
                <!--类型-->
                <ElRow class="work-meta-item">
                  <ElCol :span="5">
                    <TagIcon class="work-meta-icon" />
                  </ElCol>
                  <ElCol :span="19">
                    <ElRow>
                      <ElText truncated>{{ t('workDetails.metadata.category') }}</ElText>
                    </ElRow>
                    <ElRow>
                      <ElText size="large" truncated>{{ work.category }}</ElText>
                    </ElRow>
                  </ElCol>
                </ElRow>
                <!--包体大小-->
                <ElRow v-if="work.packageSizeBytes !== null" class="work-meta-item">
                  <ElCol :span="5">
                    <PackageIcon class="work-meta-icon" />
                  </ElCol>
                  <ElCol :span="19">
                    <ElRow>
                      <ElText truncated>{{ t('workDetails.metadata.packageSize') }}</ElText>
                    </ElRow>
                    <ElRow>
                      <ElText size="large" truncated>
                        {{ prettyBytes(work.packageSizeBytes, { locale: uiLocale }) }}
                      </ElText>
                    </ElRow>
                  </ElCol>
                </ElRow>
                <!--发布时间-->
                <ElRow class="work-meta-item">
                  <ElCol :span="5">
                    <HistoryIcon class="work-meta-icon" />
                  </ElCol>
                  <ElCol :span="19">
                    <ElRow>
                      <ElText truncated>{{ t('workDetails.metadata.published') }}</ElText>
                    </ElRow>
                    <ElRow>
                      <ElText size="large" truncated>{{ publishedAtText }}</ElText>
                    </ElRow>
                  </ElCol>
                </ElRow>
                <!--更新时间-->
                <ElRow class="work-meta-item">
                  <ElCol :span="5">
                    <HistoryIcon class="work-meta-icon" />
                  </ElCol>
                  <ElCol :span="19">
                    <ElRow>
                      <ElText truncated>{{ t('workDetails.metadata.updated') }}</ElText>
                    </ElRow>
                    <ElRow>
                      <ElText size="large" truncated>{{ updatedAtText }}</ElText>
                    </ElRow>
                  </ElCol>
                </ElRow>
                <!--热度-->
                <ElRow class="work-meta-item">
                  <ElCol :span="5">
                    <FlameIcon class="work-meta-icon" />
                  </ElCol>
                  <ElCol :span="19">
                    <ElRow>
                      <ElText truncated>{{ t('workDetails.metadata.heatScore') }}</ElText>
                    </ElRow>
                    <ElRow>
                      <ElText size="large" truncated>{{ work.stats.heatScore }}</ElText>
                    </ElRow>
                  </ElCol>
                </ElRow>
                <!--下载量-->
                <ElRow class="work-meta-item">
                  <ElCol :span="5">
                    <DownloadIcon class="work-meta-icon" />
                  </ElCol>
                  <ElCol :span="19">
                    <ElRow>
                      <ElText truncated>{{ t('workDetails.metadata.downloadCount') }}</ElText>
                    </ElRow>
                    <ElRow>
                      <ElText size="large" truncated>{{ work.stats.downloads }}</ElText>
                    </ElRow>
                  </ElCol>
                </ElRow>
                <!--兼容性-->
                <ElRow v-if="compatibilityText" class="work-meta-item">
                  <ElCol :span="5">
                    <PackageIcon class="work-meta-icon" />
                  </ElCol>
                  <ElCol :span="19">
                    <ElRow>
                      <ElText truncated>{{ t('workDetails.metadata.compatibility') }}</ElText>
                    </ElRow>
                    <ElRow>
                      <ElText size="large" truncated>{{ compatibilityText }}</ElText>
                    </ElRow>
                  </ElCol>
                </ElRow>
                <!--许可证信息-->
                <ElRow v-if="work.license" class="work-meta-item">
                  <ElCol :span="5">
                    <TagIcon class="work-meta-icon" />
                  </ElCol>
                  <ElCol :span="19">
                    <ElRow>
                      <ElText>{{ t('workDetails.metadata.license') }}</ElText>
                    </ElRow>
                    <ElRow>
                      <ElLink v-if="work.license.url" :href="work.license.url" target="_blank">{{
                        work.license.name
                      }}</ElLink>
                      <ElText v-else>{{ work.license.name }}</ElText>
                    </ElRow>
                  </ElCol>
                </ElRow>
              </div>
            </ElCard>
            <Button v-if="work.capabilities.update" HorizontalAlignment="Stretch">
              <StackPanel Orientation="Horizontal" Spacing="4">
                <AppIcon windows="&#xE70F;" :fallback="PencilIcon" />
                <TextBlock :Text="$t('workDetails.actions.updateWork')" />
              </StackPanel>
            </Button>
            <Button
              v-if="work.updateNote"
              HorizontalAlignment="Stretch"
              @click="showUpdateNoteDialog"
            >
              <StackPanel Orientation="Horizontal" Spacing="4">
                <AppIcon :fallback="LogsIcon" />
                <TextBlock :Text="$t('workDetails.sections.updateNote')" />
              </StackPanel>
            </Button>
          </div>
        </article>
      </main>
    </ElScrollbar>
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
  </div>
</template>

<style scoped>
.work-details-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.work-details-page {
  box-sizing: border-box;
  width: 100%;
  min-height: 100%;
  padding: 24px;
}

.work-details {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 12px;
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
  overflow: hidden;
  border-radius: 8px;
}

.work-gallery :deep(.el-carousel__container) {
  height: 100%;
}

.work-gallery-image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  background: var(--el-fill-color-light);
}

.license-link {
  color: inherit;
  text-decoration: underline;
  overflow-wrap: anywhere;
}

.work-content {
  grid-column: span 4;
  display: grid;
  grid-template-rows: auto auto auto;
  min-width: 0;
  gap: 8px;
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
}

.work-meta-icon {
  height: 100%;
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
