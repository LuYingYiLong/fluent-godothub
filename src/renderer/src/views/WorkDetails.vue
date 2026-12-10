<script setup lang="ts">
import {
  getCatalogWorkDetails,
  getCatalogWorkVersions,
  getWorkDetails,
  getWorkDownloadVersions,
  getWorkLikeBookmarkState,
  getWorkPlayAccess,
  purchaseWork,
  getWorkRatings,
  setWorkBookmarked,
  setWorkLiked
} from '@renderer/api/godothub'
import { getUserWallet } from '@renderer/api/wallet'
import { getAuthStatus } from '@renderer/api/auth'
import { createWorkDownloadTask } from '@renderer/composables/useDownloadTasks'
import type {
  CatalogWorkDetailsResponse,
  CatalogWorkVersionsResponse,
  WorkRating,
  WorkRatingSummary,
  WorkDownloadVersionsResponse
} from '@renderer/types/godothub'
import { workDownloadErrorCodeSchema } from '@renderer/types/godothub'
import {
  toCatalogWorkDetails,
  toGodothubWorkDetails,
  type WorkDetailsModel
} from '@renderer/utils/work-details'
import WorkPlayer from '@renderer/components/WorkPlayer.vue'
import { useAppSettings } from '@renderer/composables/useAppSettings'
import MarkdownContent from '@renderer/components/MarkdownContent.vue'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { WorkLikeBookmarkState } from '../../../shared/godothub-interactions'
import type { WorkPlayAccess } from '../../../shared/godothub-play'
import type { UserWalletResponse } from '../../../shared/godothub-wallet'
import { useRoute, useRouter } from 'vue-router'
import { ZodError } from 'zod'
import { formatLocalizedDate, getGodothubAuthorImageUrl } from '@renderer/utils/utils.js'
import prettyBytes from 'pretty-bytes'
import { useI18n } from 'vue-i18n'
import VueQrcode from 'vue-qrcode'
import { sanitizeCommentHtml } from '@renderer/utils/html.js'
import { getLegacyWinUIComponents } from '@renderer/plugins/legacy-winui'
import {
  Clock3Icon,
  CoinsIcon,
  DownloadIcon,
  FlameIcon,
  Gamepad2Icon,
  HeartIcon,
  HistoryIcon,
  Link2Icon,
  LogsIcon,
  PackageIcon,
  PencilIcon,
  ShareIcon,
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
  ElDialog,
  ElSpace,
  ElPopover,
  ElAvatar,
  ElText,
  ElRate,
  ElSelect,
  ElOption,
  ElRadioGroup,
  ElRadio,
  ElSkeleton,
  ElMessage
} from 'element-plus'
import log from 'electron-log'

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
const catalogVersions = ref<CatalogWorkVersionsResponse | null>(null)
const workDownloadVersions = ref<WorkDownloadVersionsResponse | null>(null)

interface DownloadOptionModel {
  id: string
  label: string
  fileName: string
  sizeBytes: number | null
  available: boolean
  sha256?: string
}

interface DownloadVersionModel {
  version: string
  default?: boolean
  stable?: boolean
  downloadOptions: DownloadOptionModel[]
}

interface DownloadBlock {
  title: string
  message: string
  href: string
}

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
const playDialogVisible = ref(false)
const playAccess = ref<WorkPlayAccess | null>(null)
const playAccessLoading = ref(false)
const playAccessError = ref('')
const playWallet = ref<UserWalletResponse | null>(null)
const playWalletLoading = ref(false)
const playWalletFailed = ref(false)
const purchasePending = ref(false)
const purchaseError = ref('')
let purchaseAttempt: {
  workId: string
  viewerId: string | null
  price: number
  key: string
} | null = null
const errorMessage = ref<string>('')
const ratingsErrorMessage = ref<string>('')
const updateNoteDialogVisible = ref(false)
const downloadDialogVisible = ref(false)
const downloadDialogLoading = ref(false)
const downloadPending = ref(false)
const downloadError = ref('')
const downloadBlock = ref<DownloadBlock | null>(null)
const selectedDownloadVersion = ref('')
const selectedDownloadOptionId = ref('')
const downloadWallet = ref<UserWalletResponse | null>(null)
const downloadWalletLoading = ref(false)
const downloadWalletFailed = ref(false)
let catalogVersionsRequest: Promise<CatalogWorkVersionsResponse | null> | null = null
let downloadAttempt: { target: string; key: string } | null = null

const { t, locale: uiLocale } = useI18n()
const { godothubLocale } = useAppSettings()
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
const playDialogTitle = computed(() => {
  if (playAccess.value?.status === 'blocked')
    return playAccess.value.messageTitle || t('workDetails.launch.blockedTitle')
  if (playAccess.value?.status === 'purchase_required') return t('workDetails.launch.purchaseTitle')
  return t(onlineActionKey.value)
})
const playBlockMessage = computed(() => {
  const access = playAccess.value
  if (access?.message) return access.message
  if (access?.reasonCode === 'login_required') return t('workDetails.launch.errors.login_required')
  if (access?.reasonCode === 'unsupported') return t('workDetails.launch.unsupported')
  if (access?.reasonCode === 'unavailable') return t('workDetails.launch.errors.unavailable')
  return t('workDetails.launch.accountDenied')
})
const insufficientCredit = computed(() =>
  Boolean(
    playAccess.value?.status === 'purchase_required' &&
    playWallet.value &&
    playWallet.value.balances.credit < playAccess.value.commercialAccess.price_credit
  )
)
const mayNeedCoins = computed(() =>
  Boolean(
    playAccess.value?.status === 'ready' &&
    playWallet.value &&
    playWallet.value.balances.coin < playAccess.value.coinCost
  )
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
const canOfferDownload = computed(() => {
  const details = work.value
  return Boolean(
    details?.capabilities.download &&
    details.capabilities.versions &&
    details.commercialAccess?.purchase_required !== true
  )
})
const canPlayOnline = computed(() => {
  return Boolean(work.value?.capabilities.webRuntime)
})
const downloadActionKey = computed(() => {
  if (work.value?.category === 'game') return 'download_game'
  if (work.value?.category === 'software') return 'download_software'
  return 'download_resource'
})
const downloadVersions = computed<DownloadVersionModel[]>(() => {
  if (isGodotSource.value) {
    return (catalogVersions.value?.versions ?? []).map((version) => ({
      version: version.version,
      default: version.default,
      stable: version.stable,
      downloadOptions: version.downloadOptions.map((option) => ({
        id: option.id,
        label: option.label,
        fileName: option.fileName,
        sizeBytes: option.sizeBytes,
        available: option.available
      }))
    }))
  }

  return (workDownloadVersions.value?.versions ?? []).map((version) => ({
    version: version.version,
    default: version.default,
    stable: version.stable,
    downloadOptions: version.downloadOptions.map((option) => ({
      id: option.id,
      label: option.label ?? option.fileName,
      fileName: option.fileName,
      sizeBytes: option.sizeBytes ?? null,
      available: option.available,
      sha256: option.sha256
    }))
  }))
})
const availableDownloadVersions = computed(() =>
  downloadVersions.value.filter((version) =>
    version.downloadOptions.some((option) => option.available)
  )
)
const selectedDownloadVersionInfo = computed(() =>
  availableDownloadVersions.value.find(
    (version) => version.version === selectedDownloadVersion.value
  )
)
const availableDownloadOptions = computed(
  () =>
    selectedDownloadVersionInfo.value?.downloadOptions.filter((option) => option.available) ?? []
)
const selectedDownloadOption = computed(() =>
  availableDownloadOptions.value.find((option) => option.id === selectedDownloadOptionId.value)
)
const downloadCoinCost = computed(() =>
  isGodotSource.value
    ? (catalogVersions.value?.coinCost ?? 0)
    : (workDownloadVersions.value?.coinCost ?? 0)
)
const insufficientDownloadCoins = computed(
  () =>
    downloadCoinCost.value > 0 &&
    downloadWallet.value !== null &&
    downloadWallet.value.balances.coin < downloadCoinCost.value
)

let latestRequestId = 0
let latestRatingsRequestId = 0
let latestInteractionsRequestId = 0
let latestVersionsRequestId = 0
let latestPlayRequestId = 0
let latestWalletRequestId = 0
let latestDownloadRequestId = 0

async function loadWorkInteractions(): Promise<void> {
  const details = work.value
  if (!details?.capabilities.social) return

  const pageRequestId = latestRequestId
  const requestId = ++latestInteractionsRequestId
  interactionsLoading.value = true
  interactionsErrorMessage.value = ''

  try {
    const state = await getWorkLikeBookmarkState(details.id, godothubLocale.value)
    if (pageRequestId !== latestRequestId || requestId !== latestInteractionsRequestId) return
    interactions.value = state
  } catch (error) {
    if (pageRequestId !== latestRequestId || requestId !== latestInteractionsRequestId) return
    // 状态未知时暂停操作，重试只查询状态，不重复发送点赞或收藏请求
    interactions.value = null
    interactionsErrorMessage.value = 'workDetails.message.interactionsLoadFailed'
    log.error('Failed to load work like and bookmark state', error)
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
      await setWorkLiked(details.id, !state.liked)
    } else {
      await setWorkBookmarked(details.id, !state.bookmarked)
    }
    if (pageRequestId !== latestRequestId) return

    // 以 interactions 的完整状态为准，不根据操作响应修改本地数量和选中状态
    await loadWorkInteractions()
  } catch (error) {
    if (pageRequestId !== latestRequestId) return
    interactions.value = null
    interactionsErrorMessage.value = 'workDetails.message.interactionUpdateFailed'
    log.error('Failed to update work interaction', error)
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
    log.error('Failed to load work ratings', error)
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
  latestPlayRequestId += 1
  latestWalletRequestId += 1
  latestDownloadRequestId += 1
  downloadDialogVisible.value = false
  downloadDialogLoading.value = false
  downloadPending.value = false
  downloadError.value = ''
  downloadBlock.value = null
  selectedDownloadVersion.value = ''
  selectedDownloadOptionId.value = ''
  downloadWallet.value = null
  downloadWalletLoading.value = false
  downloadWalletFailed.value = false
  downloadAttempt = null
  playDialogVisible.value = false
  playAccess.value = null
  playAccessLoading.value = false
  playAccessError.value = ''
  playWallet.value = null
  playWalletLoading.value = false
  playWalletFailed.value = false
  purchasePending.value = false
  purchaseError.value = ''
  purchaseAttempt = null
  updateNoteDialogVisible.value = false
  isPlaying.value = false
  playFreeOnly.value = true
  latestRatingsRequestId += 1
  latestInteractionsRequestId += 1
  latestVersionsRequestId += 1
  catalogDetails = null
  catalogVersions.value = null
  workDownloadVersions.value = null
  catalogVersionsRequest = null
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
      log.error('Work details response validation failed', error.issues)
    } else {
      errorMessage.value = 'workDetails.message.failedToLoadWorkDetails'
      log.error('Failed to load work details', error)
    }
    work.value = null
  } finally {
    if (requestId === latestRequestId) {
      loading.value = false
    }
  }
}

async function loadCatalogVersions(): Promise<CatalogWorkVersionsResponse | null> {
  if (catalogVersions.value) return catalogVersions.value
  if (catalogVersionsRequest) return catalogVersionsRequest

  const details = catalogDetails
  if (!details?.capabilities.versions) return null
  const pageRequestId = latestRequestId
  const requestId = ++latestVersionsRequestId
  versionsLoading.value = true
  versionsErrorMessage.value = ''
  const pending = (async (): Promise<CatalogWorkVersionsResponse | null> => {
    try {
      const response = await getCatalogWorkVersions(details.canonicalPath, godothubLocale.value)
      if (pageRequestId !== latestRequestId || requestId !== latestVersionsRequestId) return null
      catalogVersions.value = response
      work.value = toCatalogWorkDetails(details, response)
      return response
    } catch (error) {
      if (pageRequestId !== latestRequestId || requestId !== latestVersionsRequestId) return null
      versionsErrorMessage.value = 'workDetails.message.versionsLoadFailed'
      log.error('Failed to load catalog work versions', error)
      return null
    } finally {
      if (pageRequestId === latestRequestId && requestId === latestVersionsRequestId) {
        versionsLoading.value = false
      }
    }
  })()
  catalogVersionsRequest = pending
  try {
    return await pending
  } finally {
    if (catalogVersionsRequest === pending) catalogVersionsRequest = null
  }
}

function chooseDownloadVersion(): void {
  const versions = availableDownloadVersions.value
  const selected =
    versions.find((version) => version.default) ??
    versions.find((version) => version.stable) ??
    versions[0]
  selectedDownloadVersion.value = selected?.version ?? ''
  selectedDownloadOptionId.value =
    selected?.downloadOptions.find((option) => option.available)?.id ?? ''
  downloadAttempt = null
}

function onDownloadVersionChanged(version: string): void {
  const selected = availableDownloadVersions.value.find((item) => item.version === version)
  selectedDownloadVersion.value = version
  selectedDownloadOptionId.value =
    selected?.downloadOptions.find((option) => option.available)?.id ?? ''
  downloadAttempt = null
}

function loadDownloadWallet(requestId = latestDownloadRequestId): Promise<void> {
  if (downloadWallet.value) return Promise.resolve()
  const pageRequestId = latestRequestId
  downloadWalletLoading.value = true
  downloadWalletFailed.value = false
  return getUserWallet()
    .then((wallet) => {
      if (pageRequestId === latestRequestId && requestId === latestDownloadRequestId)
        downloadWallet.value = wallet
    })
    .catch(() => {
      if (pageRequestId === latestRequestId && requestId === latestDownloadRequestId)
        downloadWalletFailed.value = true
    })
    .finally(() => {
      if (pageRequestId === latestRequestId && requestId === latestDownloadRequestId)
        downloadWalletLoading.value = false
    })
}

function reloadDownloadWallet(): void {
  void loadDownloadWallet()
}

async function openDownloadDialog(): Promise<void> {
  const details = work.value
  if (!details || !canOfferDownload.value || downloadPending.value) return

  const pageRequestId = latestRequestId
  const requestId = ++latestDownloadRequestId
  const isCurrent = (): boolean =>
    pageRequestId === latestRequestId && requestId === latestDownloadRequestId

  downloadDialogVisible.value = true
  downloadDialogLoading.value = true
  downloadError.value = ''
  downloadBlock.value = null
  downloadWallet.value = null
  downloadWalletFailed.value = false
  downloadAttempt = null

  try {
    if (!details.publicGameAccess) {
      const authStatus = await getAuthStatus()
      if (!isCurrent()) return
      if (!authStatus.isAuthenticated) {
        downloadDialogVisible.value = false
        await router.push({ name: 'login', query: { redirect: route.fullPath } })
        return
      }

      const access = await window.api.auth.getAccess()
      if (!isCurrent()) return
      const action = access.actions[downloadActionKey.value]
      if (action && !action.allowed) {
        downloadBlock.value = {
          title: action.title || t('workDetails.download.accessBlockedTitle'),
          message: action.message || t('workDetails.download.accountDenied'),
          href: action.href || '/settings/account'
        }
        return
      }
    }

    if (isGodotSource.value) {
      const versions = await loadCatalogVersions()
      if (!isCurrent()) return
      if (!versions) {
        downloadError.value = 'workDetails.download.errors.versions_unavailable'
        return
      }
      if (versions.loginRequired) {
        const authStatus = await getAuthStatus()
        if (!isCurrent()) return
        if (!authStatus.isAuthenticated) {
          downloadDialogVisible.value = false
          await router.push({ name: 'login', query: { redirect: route.fullPath } })
          return
        }
      }
    } else {
      const versions = await getWorkDownloadVersions(details.canonicalPath, godothubLocale.value)
      if (!isCurrent()) return
      workDownloadVersions.value = versions
    }

    chooseDownloadVersion()
    if (availableDownloadVersions.value.length === 0) {
      downloadError.value = 'workDetails.download.errors.noFiles'
      return
    }

    if (downloadCoinCost.value > 0) {
      await loadDownloadWallet(requestId)
      if (!isCurrent()) return
    }
  } catch (error) {
    if (!isCurrent()) return
    downloadError.value = 'workDetails.download.errors.checkFailed'
    log.error('Failed to prepare work download', error)
  } finally {
    if (isCurrent()) downloadDialogLoading.value = false
  }
}

function openDownloadAccessPage(): void {
  const target = downloadBlock.value?.href || '/settings/account'
  try {
    const url = new URL(target, 'https://godothub.com')
    if (url.origin === 'https://godothub.com') {
      window.open(url.href, '_blank', 'noopener,noreferrer')
    }
  } catch {
    /* 忽略无效的权限处理地址 */
  }
}

async function confirmWorkDownload(): Promise<void> {
  const details = work.value
  const version = selectedDownloadVersionInfo.value
  const option = selectedDownloadOption.value
  if (
    !details ||
    !version ||
    !option ||
    downloadPending.value ||
    downloadDialogLoading.value ||
    (downloadCoinCost.value > 0 && (!downloadWallet.value || insufficientDownloadCoins.value))
  )
    return

  const pageRequestId = latestRequestId
  const target = `${details.source}:${details.id}:${option.id}`
  if (!downloadAttempt || downloadAttempt.target !== target) {
    downloadAttempt = { target, key: crypto.randomUUID() }
  }
  downloadPending.value = true
  downloadError.value = ''

  try {
    await createWorkDownloadTask({
      source: isGodotSource.value ? 'godot' : 'godothub',
      canonicalPath: details.canonicalPath,
      locale: godothubLocale.value,
      workId: details.id,
      version: version.version,
      downloadOptionId: option.id,
      idempotencyKey: downloadAttempt.key,
      ...(option.sizeBytes !== null ? { expectedSizeBytes: option.sizeBytes } : {}),
      ...(option.sha256 ? { expectedSha256: option.sha256 } : {}),
      ...(!isGodotSource.value && details.publicGameAccess ? { freeOnly: true as const } : {})
    })
    if (pageRequestId !== latestRequestId) return
    ElMessage.success(t('workDetails.download.started', { file: option.fileName }))
    downloadAttempt = null
    downloadDialogVisible.value = false
  } catch (error) {
    if (pageRequestId !== latestRequestId) return
    const message = error instanceof Error ? error.message : ''
    const code = workDownloadErrorCodeSchema.options.find((item) => message.includes(item))
    if (code === 'real_name_required') {
      downloadBlock.value = {
        title: t('workDetails.download.realNameRequired'),
        message: t('workDetails.download.realNameMessage'),
        href: '/settings/account?real-auth=1'
      }
      return
    }
    if (code === 'login_required') {
      downloadDialogVisible.value = false
      await router.push({ name: 'login', query: { redirect: route.fullPath } })
      return
    }
    if (code === 'download_request_conflict') downloadAttempt = null
    downloadError.value = `workDetails.download.errors.${code ?? 'download_temporarily_unavailable'}`
    log.warn('Could not queue work download', code ?? 'download_temporarily_unavailable')
  } finally {
    if (pageRequestId === latestRequestId) downloadPending.value = false
  }
}

async function copyShareLinkToClipboard(): Promise<void> {
  await navigator.clipboard.writeText(shareUrl.value)
}

function openProfile(numberId: number | string): void {
  router.push({ name: 'profile', params: { userIdentifier: String(numberId) } })
}

async function loadPlayWallet(): Promise<void> {
  const pageRequestId = latestRequestId
  const requestId = ++latestWalletRequestId
  playWalletLoading.value = true
  playWalletFailed.value = false
  playWallet.value = null
  try {
    const wallet = await getUserWallet()
    if (
      pageRequestId === latestRequestId &&
      requestId === latestWalletRequestId &&
      playDialogVisible.value
    ) {
      playWallet.value = wallet
    }
  } catch {
    if (pageRequestId === latestRequestId && requestId === latestWalletRequestId)
      playWalletFailed.value = true
  } finally {
    if (pageRequestId === latestRequestId && requestId === latestWalletRequestId)
      playWalletLoading.value = false
  }
}

async function startWebRuntime(): Promise<void> {
  const details = work.value
  if (
    !details ||
    loading.value ||
    isPlaying.value ||
    playDialogVisible.value ||
    playAccessLoading.value ||
    updateNoteDialogVisible.value ||
    !details.capabilities.webRuntime
  )
    return

  const pageRequestId = latestRequestId
  const requestId = ++latestPlayRequestId
  playAccessLoading.value = true
  playAccessError.value = ''
  purchaseError.value = ''
  playAccess.value = null
  playWallet.value = null
  try {
    const access = await getWorkPlayAccess(details.canonicalPath, godothubLocale.value)
    if (pageRequestId !== latestRequestId || requestId !== latestPlayRequestId) return
    if (access.workId !== details.id) {
      playAccessError.value = t('workDetails.launch.errors.work_changed')
      return
    }
    playAccess.value = access
    if (access.status === 'ready' && access.publicAccess) {
      playFreeOnly.value = true
      isPlaying.value = true
    } else {
      playDialogVisible.value = true
      if (access.status !== 'blocked') await loadPlayWallet()
    }
  } catch {
    if (pageRequestId === latestRequestId && requestId === latestPlayRequestId) {
      playAccessError.value = t('workDetails.launch.checkFailed')
    }
  } finally {
    if (pageRequestId === latestRequestId && requestId === latestPlayRequestId)
      playAccessLoading.value = false
  }
}

function confirmOnlineLaunch(): void {
  const access = playAccess.value
  if (
    !playDialogVisible.value ||
    !access ||
    access.status !== 'ready' ||
    loading.value ||
    isPlaying.value ||
    purchasePending.value ||
    playWalletLoading.value ||
    (!access.publicAccess && !playWallet.value) ||
    work.value?.id !== access.workId
  )
    return

  playDialogVisible.value = false
  // 仅在确认后挂载播放器，扣费与 24 小时去重由服务端判断
  playFreeOnly.value = access.publicAccess
  isPlaying.value = true
}

async function confirmWorkPurchase(): Promise<void> {
  const access = playAccess.value
  if (
    !playDialogVisible.value ||
    !access ||
    access.status !== 'purchase_required' ||
    !access.viewerId ||
    purchasePending.value ||
    !playWallet.value ||
    playWalletLoading.value ||
    insufficientCredit.value
  )
    return

  const pageRequestId = latestRequestId
  const price = access.commercialAccess.price_credit
  if (
    !purchaseAttempt ||
    purchaseAttempt.workId !== access.workId ||
    purchaseAttempt.viewerId !== access.viewerId ||
    purchaseAttempt.price !== price
  ) {
    purchaseAttempt = {
      workId: access.workId,
      viewerId: access.viewerId,
      price,
      key: `work-purchase:${crypto.randomUUID()}`
    }
  }
  purchasePending.value = true
  purchaseError.value = ''
  try {
    const result = await purchaseWork(
      access.canonicalPath,
      {
        workId: access.workId,
        expectedViewerId: access.viewerId,
        expectedPriceCredit: price,
        idempotencyKey: purchaseAttempt.key
      },
      godothubLocale.value
    )
    if (pageRequestId !== latestRequestId || work.value?.id !== access.workId) return
    const fresh = result.access
    if (fresh && (fresh.workId !== access.workId || fresh.viewerId !== access.viewerId)) {
      playDialogVisible.value = false
      playAccessError.value = t(
        `workDetails.launch.errors.${fresh.workId !== access.workId ? 'work_changed' : 'account_changed'}`
      )
      return
    }
    if (fresh) {
      playAccess.value = fresh
      work.value.commercialAccess = fresh.commercialAccess
      work.value.publicGameAccess = fresh.publicAccess
    }
    if (!result.success) {
      purchaseError.value = result.message || t(`workDetails.launch.errors.${result.code}`)
    } else {
      purchaseAttempt = null
      // 购买作品与在线启动是两次独立确认，不自动挂载可能扣金币的播放器
      if (result.access.status === 'purchase_required')
        purchaseError.value = t('workDetails.launch.purchaseNotConfirmed')
    }
    if (playAccess.value?.status !== 'blocked') await loadPlayWallet()
  } catch {
    if (pageRequestId === latestRequestId)
      purchaseError.value = t('workDetails.launch.purchaseUncertain')
  } finally {
    if (pageRequestId === latestRequestId) purchasePending.value = false
  }
}

function restartWebRuntime(): void {
  isPlaying.value = false
  void startWebRuntime()
}

function recheckPlayAccess(): void {
  if (purchasePending.value) return
  playDialogVisible.value = false
  void startWebRuntime()
}

function openAccessPage(): void {
  const target =
    playAccess.value?.status === 'blocked'
      ? playAccess.value.actionUrl || '/settings/account'
      : shareUrl.value
  try {
    const url = new URL(target, 'https://godothub.com')
    if (url.origin === 'https://godothub.com')
      window.open(url.href, '_blank', 'noopener,noreferrer')
  } catch {
    /* 无效的权限处理地址不打开 */
  }
}

function openWorkOnWebsite(): void {
  window.open(shareUrl.value, '_blank', 'noopener,noreferrer')
}

function showUpdateNoteDialog(): void {
  if (
    playDialogVisible.value ||
    playAccessLoading.value ||
    updateNoteDialogVisible.value ||
    !work.value?.updateNote
  )
    return

  updateNoteDialogVisible.value = true
}

watch([canonicalPath, godothubLocale], () => void loadWorkDetails(), { immediate: true })

onBeforeUnmount(() => {
  latestRequestId += 1
  latestPlayRequestId += 1
  latestWalletRequestId += 1
  latestDownloadRequestId += 1
  playDialogVisible.value = false
  downloadDialogVisible.value = false
  updateNoteDialogVisible.value = false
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
    <ElAlert v-if="errorMessage" type="error" :title="$t(errorMessage)" :closable="false" />
    <ElScrollbar v-else-if="work" mask="top">
      <main class="work-details-page">
        <ElRow tag="article" :gutter="16" align="top" class="work-details">
          <ElCol tag="aside" :xs="24" :sm="16" class="work-gallery-column">
            <!--比例是16:9-->
            <WorkPlayer
              v-if="isPlaying"
              :work-id="work.id"
              :canonical-path="work.canonicalPath"
              :title="work.title"
              :free-only="playFreeOnly"
              :viewer-id="playAccess?.viewerId ?? null"
              @exit="isPlaying = false"
              @restart="restartWebRuntime"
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
                <ElSpace wrap>
                  <ElButton
                    v-if="work.commercialAccess?.purchase_required"
                    :disabled="
                      playDialogVisible || downloadDialogVisible || updateNoteDialogVisible
                    "
                    :icon="CoinsIcon"
                    type="primary"
                    @click="canPlayOnline ? startWebRuntime() : openWorkOnWebsite()"
                  >
                    {{
                      t('workDetails.actions.purchase', {
                        amount: work.commercialAccess.price_credit
                      })
                    }}
                  </ElButton>
                  <ElButton
                    v-else-if="canPlayOnline && !isPlaying"
                    :disabled="
                      playDialogVisible || downloadDialogVisible || updateNoteDialogVisible
                    "
                    :loading="playAccessLoading"
                    type="primary"
                    :icon="Gamepad2Icon"
                    @click="startWebRuntime"
                  >
                    {{ t(onlineActionKey) }}
                  </ElButton>
                  <ElButton
                    v-if="canOfferDownload"
                    :type="!canPlayOnline ? 'primary' : ''"
                    :icon="DownloadIcon"
                    :disabled="downloadDialogLoading || downloadPending"
                    @click="openDownloadDialog"
                  >
                    {{ t('actions.download') }}
                  </ElButton>
                  <ElButton
                    v-if="work.capabilities.social"
                    :disabled="!canUpdateInteractions"
                    :type="interactions?.liked ? 'primary' : ''"
                    :aria-pressed="interactions?.liked ?? false"
                    @click="updateWorkInteraction('like')"
                  >
                    <template #icon>
                      <HeartIcon />
                    </template>
                    {{
                      t(
                        interactions?.liked
                          ? 'workDetails.actions.liked'
                          : 'workDetails.actions.like'
                      ) + ` ${interactions?.like_count}`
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
                      <StarIcon />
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

                <ElPopover trigger="click" :width="210">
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
            <ElAlert v-if="playAccessError" type="error" :title="playAccessError" :closable="false">
              <ElButton :loading="loading" @click="loadWorkDetails">{{
                t('workDetails.launch.reloadDetails')
              }}</ElButton>
            </ElAlert>
            <!--插件描述区-->
            <MarkdownContent v-if="isGodotSource" :source="work.description" :base-url="shareUrl" />
            <!--评论区-->
            <ElCard v-if="work.capabilities.reviews" shadow="never">
              <ElRow justify="space-between">
                <ElCol :span="12">
                  <ElText size="large" tag="b">{{ t('workDetails.reviews.title') }}</ElText>
                </ElCol>
                <ElCol :span="12">
                  <ElRow justify="end">
                    <ElRate
                      v-if="ratingSummary && ratingSummary.count > 0 && ratingSummary.average > 0"
                      :max="5"
                      :model-value="ratingSummary.average"
                      :score-template="$t('workDetails.reviews.average')"
                      show-score
                      :disabled="true"
                    />
                  </ElRow>
                </ElCol>
              </ElRow>
              <ElText
                v-if="!ratingsLoading && ratings.length === 0 && !ratingsErrorMessage"
                type="info"
              >
                {{ t('workDetails.reviews.empty') }}
              </ElText>
              <div v-if="ratings.length > 0" class="ratings-list">
                <ElCard
                  v-for="rating in ratings"
                  :key="rating.id"
                  shadow="never"
                  class="rating-card"
                >
                  <div class="rating-author-row">
                    <button
                      type="button"
                      class="profile-trigger"
                      @click="openProfile(rating.author.number_id)"
                    >
                      <ElAvatar
                        v-if="rating.author.avatar"
                        :src="getGodothubAuthorImageUrl(rating.author.id, rating.author.avatar)"
                        :size="46"
                      />
                      <ElAvatar v-else :size="46">{{ rating.author.name }}</ElAvatar>
                    </button>
                    <div class="rating-author-info">
                      <ElRow>
                        <ElText size="large">{{ rating.author.name }}</ElText>
                      </ElRow>
                      <ElRate :disabled="true" :max="5" :model-value="rating.rating" />
                    </div>
                  </div>
                  <ElText v-if="rating.title" size="large" class="rating-title">
                    {{ rating.title }}
                  </ElText>
                  <!-- eslint-disable vue/no-v-html -->
                  <!--已在数据入口用 DOMPurify 白名单清洗-->
                  <div
                    v-if="rating.can_read"
                    class="rating-content"
                    v-html="rating.sanitized_html"
                  />
                  <!-- eslint-enable vue/no-v-html -->
                  <ElText v-else>
                    {{ t('workDetails.reviews.contentUnavailable') }}
                  </ElText>
                </ElCard>
              </div>
              <ElButton v-if="ratingsCursor" :loading="loadingMoreRatings" @click="loadMoreRatings">
                {{ t('workDetails.reviews.loadMore') }}
              </ElButton>
            </ElCard>
          </ElCol>
          <!--侧边栏-->
          <ElCol :xs="24" :sm="8" class="work-content">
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
              <ElRow class="work-description">
                <ElCol :span="24">
                  <ElRow>
                    <ElCol :span="24">
                      <ElText size="large" tag="b" truncated>{{ work.title }}</ElText>
                    </ElCol>
                    <ElCol :span="24">
                      <ElText :line-clamp="4" style="user-select: text">{{ work.summary }}</ElText>
                    </ElCol>
                  </ElRow>
                </ElCol>
                <ElCol v-if="!isGodotSource" :span="24">
                  <ElRow>
                    <ElCol :span="24">
                      <ElText size="large" tag="b" truncated>
                        {{ t('workDetails.sections.description') }}
                      </ElText>
                    </ElCol>
                    <ElCol :span="24">
                      <MarkdownContent :source="work.description" :base-url="shareUrl" />
                    </ElCol>
                  </ElRow>
                </ElCol>
              </ElRow>
            </ElCard>
            <!--其它信息-->
            <ElCard shadow="never">
              <ElRow :gutter="8" class="work-meta-list">
                <!--浏览量-->
                <ElCol v-if="!isGodotSource && work.stats.views" :span="12" class="work-meta-item">
                  <ElRow align="middle">
                    <ElCol :span="5">
                      <EyeIcon class="work-meta-icon" />
                    </ElCol>
                    <ElCol :span="19">
                      <ElRow>
                        <ElText type="info" truncated>{{ t('workDetails.metadata.views') }}</ElText>
                      </ElRow>
                      <ElRow>
                        <ElText size="large" truncated>{{ work.stats.views }}</ElText>
                      </ElRow>
                    </ElCol>
                  </ElRow>
                </ElCol>
                <!--版本-->
                <ElCol :span="12" class="work-meta-item">
                  <ElRow align="middle">
                    <ElCol :span="5">
                      <Clock3Icon class="work-meta-icon" />
                    </ElCol>
                    <ElCol :span="19">
                      <ElRow>
                        <ElText type="info" truncated>{{
                          t('workDetails.metadata.version')
                        }}</ElText>
                      </ElRow>
                      <ElRow>
                        <ElText size="large" truncated>{{ work.version }}</ElText>
                      </ElRow>
                    </ElCol>
                  </ElRow>
                </ElCol>
                <!--类型-->
                <ElCol :span="12" class="work-meta-item">
                  <ElRow align="middle">
                    <ElCol :span="5">
                      <TagIcon class="work-meta-icon" />
                    </ElCol>
                    <ElCol :span="19">
                      <ElRow>
                        <ElText type="info" truncated>{{
                          t('workDetails.metadata.category')
                        }}</ElText>
                      </ElRow>
                      <ElRow>
                        <ElText size="large" truncated>{{ work.category }}</ElText>
                      </ElRow>
                    </ElCol>
                  </ElRow>
                </ElCol>
                <!--包体大小-->
                <ElCol v-if="work.packageSizeBytes !== null" :span="12" class="work-meta-item">
                  <ElRow align="middle">
                    <ElCol :span="5">
                      <PackageIcon class="work-meta-icon" />
                    </ElCol>
                    <ElCol :span="19">
                      <ElRow>
                        <ElText type="info" truncated>{{
                          t('workDetails.metadata.packageSize')
                        }}</ElText>
                      </ElRow>
                      <ElRow>
                        <ElText size="large" truncated>
                          {{ prettyBytes(work.packageSizeBytes, { locale: uiLocale }) }}
                        </ElText>
                      </ElRow>
                    </ElCol>
                  </ElRow>
                </ElCol>
                <!--发布时间-->
                <ElCol :span="12" class="work-meta-item">
                  <ElRow align="middle">
                    <ElCol :span="5">
                      <HistoryIcon class="work-meta-icon" />
                    </ElCol>
                    <ElCol :span="19">
                      <ElRow>
                        <ElText type="info" truncated>{{
                          t('workDetails.metadata.published')
                        }}</ElText>
                      </ElRow>
                      <ElRow>
                        <ElText size="large" truncated>{{ publishedAtText }}</ElText>
                      </ElRow>
                    </ElCol>
                  </ElRow>
                </ElCol>
                <!--更新时间-->
                <ElCol :span="12" class="work-meta-item">
                  <ElRow align="middle">
                    <ElCol :span="5">
                      <HistoryIcon class="work-meta-icon" />
                    </ElCol>
                    <ElCol :span="19">
                      <ElRow>
                        <ElText type="info" truncated>{{
                          t('workDetails.metadata.updated')
                        }}</ElText>
                      </ElRow>
                      <ElRow>
                        <ElText size="large" truncated>{{ updatedAtText }}</ElText>
                      </ElRow>
                    </ElCol>
                  </ElRow>
                </ElCol>
                <!--热度-->
                <ElCol :span="12" class="work-meta-item">
                  <ElRow align="middle">
                    <ElCol :span="5">
                      <FlameIcon class="work-meta-icon" />
                    </ElCol>
                    <ElCol :span="19">
                      <ElRow>
                        <ElText type="info" truncated>{{
                          t('workDetails.metadata.heatScore')
                        }}</ElText>
                      </ElRow>
                      <ElRow>
                        <ElText size="large" truncated>{{ work.stats.heatScore }}</ElText>
                      </ElRow>
                    </ElCol>
                  </ElRow>
                </ElCol>
                <!--下载量-->
                <ElCol v-if="!isGodotSource" :span="12" class="work-meta-item">
                  <ElRow align="middle">
                    <ElCol :span="5">
                      <DownloadIcon class="work-meta-icon" />
                    </ElCol>
                    <ElCol :span="19">
                      <ElRow>
                        <ElText type="info" truncated>{{
                          t('workDetails.metadata.downloadCount')
                        }}</ElText>
                      </ElRow>
                      <ElRow>
                        <ElText size="large" truncated>{{ work.stats.downloads }}</ElText>
                      </ElRow>
                    </ElCol>
                  </ElRow>
                </ElCol>
                <!--兼容性-->
                <ElCol v-if="compatibilityText" :span="12" class="work-meta-item">
                  <ElRow align="middle">
                    <ElCol :span="5">
                      <PackageIcon class="work-meta-icon" />
                    </ElCol>
                    <ElCol :span="19">
                      <ElRow>
                        <ElText type="info" truncated>{{
                          t('workDetails.metadata.compatibility')
                        }}</ElText>
                      </ElRow>
                      <ElRow>
                        <ElText size="large" truncated>{{ compatibilityText }}</ElText>
                      </ElRow>
                    </ElCol>
                  </ElRow>
                </ElCol>
                <!--许可证信息-->
                <ElCol v-if="work.license" :span="12" class="work-meta-item">
                  <ElRow align="middle">
                    <ElCol :span="5">
                      <TagIcon class="work-meta-icon" />
                    </ElCol>
                    <ElCol :span="19">
                      <ElRow>
                        <ElText type="info" truncated>{{
                          t('workDetails.metadata.license')
                        }}</ElText>
                      </ElRow>
                      <ElRow>
                        <ElLink
                          v-if="work.license.url"
                          :href="work.license.url"
                          target="_blank"
                          style="font-size: var(--el-font-size-medium); font-weight: normal"
                        >
                          {{ work.license.name }}
                        </ElLink>
                        <ElText v-else>{{ work.license.name }}</ElText>
                      </ElRow>
                    </ElCol>
                  </ElRow>
                </ElCol>
              </ElRow>
            </ElCard>
            <ElSpace alignment="stretch" direction="vertical" size="small">
              <ElButton v-if="work.capabilities.update">
                <template #icon>
                  <PencilIcon />
                </template>
                {{ t('workDetails.actions.updateWork') }}
              </ElButton>
              <ElButton v-if="work.updateNote" @click="showUpdateNoteDialog">
                <template #icon>
                  <LogsIcon />
                </template>
                {{ t('workDetails.sections.updateNote') }}
              </ElButton>
            </ElSpace>
          </ElCol>
        </ElRow>
      </main>
    </ElScrollbar>
    <ElDialog
      v-if="work?.capabilities.webRuntime && playAccess"
      v-model="playDialogVisible"
      :title="playDialogTitle"
      :close-on-click-modal="!purchasePending"
      :close-on-press-escape="!purchasePending"
      :show-close="!purchasePending"
      width="min(520px, calc(100vw - 32px))"
      align-center
      append-to-body
      destroy-on-close
    >
      <ElRow class="launch-details">
        <ElCol v-if="playAccess.status === 'blocked'" :span="24">
          <ElAlert type="warning" :title="playBlockMessage" :closable="false" show-icon />
        </ElCol>
        <template v-else>
          <ElCol :span="24">
            <ElText v-if="playAccess.status === 'purchase_required'">
              {{ t('workDetails.launch.purchaseMessage', { title: work.title }) }}
            </ElText>
            <ElText v-else>
              {{ t('workDetails.launch.coinMessage', { title: work.title }) }}
            </ElText>
          </ElCol>
          <ElCol :span="24">
            <ElRow justify="space-between">
              <ElText type="info">{{
                t(
                  playAccess.status === 'purchase_required'
                    ? 'workDetails.launch.cost'
                    : 'workDetails.launch.standardCost'
                )
              }}</ElText>
              <ElText tag="b">
                {{
                  playAccess.status === 'purchase_required'
                    ? t('workDetails.launch.credits', {
                        amount: playAccess.commercialAccess.price_credit
                      })
                    : t('workDetails.launch.coins', { amount: playAccess.coinCost })
                }}
              </ElText>
            </ElRow>
          </ElCol>
          <ElCol
            v-if="!playAccess.publicAccess || playAccess.status === 'purchase_required'"
            :span="24"
          >
            <ElRow justify="space-between">
              <ElText type="info">{{ t('workDetails.launch.balance') }}</ElText>
              <ElText>
                {{
                  playWallet
                    ? playAccess.status === 'purchase_required'
                      ? t('workDetails.launch.credits', { amount: playWallet.balances.credit })
                      : t('workDetails.launch.coins', { amount: playWallet.balances.coin })
                    : t('workDetails.launch.balanceUnavailable')
                }}
              </ElText>
            </ElRow>
          </ElCol>
          <ElCol v-if="playWalletFailed" :span="24">
            <ElAlert type="error" :title="t('workDetails.launch.walletFailed')" :closable="false">
              <ElButton :loading="playWalletLoading" @click="loadPlayWallet">{{
                t('workDetails.launch.reloadBalance')
              }}</ElButton>
            </ElAlert>
          </ElCol>
          <ElCol v-if="insufficientCredit" :span="24">
            <ElAlert
              type="warning"
              :title="t('workDetails.launch.errors.insufficient_credit')"
              :closable="false"
            />
          </ElCol>
          <ElCol v-else-if="mayNeedCoins" :span="24">
            <ElAlert type="warning" :title="t('workDetails.launch.lowCoins')" :closable="false" />
          </ElCol>
        </template>
        <ElCol v-if="purchaseError" :span="24">
          <ElAlert type="error" :title="purchaseError" :closable="false" />
        </ElCol>
      </ElRow>
      <template #footer>
        <ElButton :disabled="purchasePending" @click="playDialogVisible = false">
          {{ t('workDetails.launch.cancel') }}
        </ElButton>
        <ElButton
          v-if="playAccess.status === 'blocked' || insufficientCredit"
          @click="openAccessPage"
        >
          {{ t('workDetails.launch.openWebsite') }}
        </ElButton>
        <ElButton v-if="playAccess.status === 'blocked'" type="primary" @click="recheckPlayAccess">
          {{ t('workDetails.launch.recheck') }}
        </ElButton>
        <ElButton
          v-else-if="playAccess.status === 'purchase_required'"
          type="primary"
          :loading="purchasePending"
          :disabled="playWalletLoading || !playWallet || insufficientCredit"
          @click="confirmWorkPurchase"
        >
          {{
            t('workDetails.launch.confirmPurchase', {
              amount: playAccess.commercialAccess.price_credit
            })
          }}
        </ElButton>
        <ElButton
          v-else
          type="primary"
          :loading="playWalletLoading"
          :disabled="purchasePending || (!playAccess.publicAccess && !playWallet)"
          @click="confirmOnlineLaunch"
        >
          {{ t('workDetails.launch.confirm') }}
        </ElButton>
      </template>
    </ElDialog>
    <ElDialog
      v-if="work"
      v-model="downloadDialogVisible"
      :title="t('workDetails.download.title')"
      :close-on-click-modal="!downloadPending"
      :close-on-press-escape="!downloadPending"
      :show-close="!downloadPending"
      width="min(560px, calc(100vw - 32px))"
      align-center
      append-to-body
      destroy-on-close
    >
      <ElRow class="download-dialog-content">
        <ElCol v-if="downloadBlock" :span="24">
          <ElAlert
            type="warning"
            :title="downloadBlock.title"
            :description="downloadBlock.message"
            :closable="false"
            show-icon
          />
        </ElCol>
        <template v-else>
          <ElCol v-if="downloadDialogLoading" :span="24">
            <ElSkeleton animated :rows="3" />
          </ElCol>
          <template v-else>
            <ElCol v-if="availableDownloadVersions.length > 0" :span="24">
              <ElText>{{ t('workDetails.download.version') }}</ElText>
              <ElSelect
                :model-value="selectedDownloadVersion"
                style="width: 100%; margin-top: 6px"
                @change="onDownloadVersionChanged"
              >
                <ElOption
                  v-for="version in availableDownloadVersions"
                  :key="version.version"
                  :label="version.version"
                  :value="version.version"
                />
              </ElSelect>
            </ElCol>
            <ElCol v-if="availableDownloadOptions.length > 0" :span="24">
              <ElText>{{ t('workDetails.download.file') }}</ElText>
              <ElRadioGroup v-model="selectedDownloadOptionId" class="download-option-list">
                <ElRadio
                  v-for="option in availableDownloadOptions"
                  :key="option.id"
                  :label="option.id"
                  border
                  class="download-option"
                  @change="downloadAttempt = null"
                >
                  <div class="download-option-content">
                    <ElText truncated>{{ option.label || option.fileName }}</ElText>
                    <ElText size="small" type="info" truncated>
                      {{ option.fileName }}
                      <template v-if="option.sizeBytes !== null">
                        · {{ prettyBytes(option.sizeBytes) }}
                      </template>
                    </ElText>
                  </div>
                </ElRadio>
              </ElRadioGroup>
            </ElCol>
            <ElCol v-if="downloadCoinCost > 0" :span="24">
              <ElRow justify="space-between">
                <ElText type="info">{{ t('workDetails.download.cost') }}</ElText>
                <ElText>{{ t('workDetails.download.coins', { amount: downloadCoinCost }) }}</ElText>
              </ElRow>
              <ElRow v-if="downloadWallet" justify="space-between">
                <ElText type="info">{{ t('workDetails.download.balance') }}</ElText>
                <ElText>{{
                  t('workDetails.download.coins', { amount: downloadWallet.balances.coin })
                }}</ElText>
              </ElRow>
              <ElAlert
                v-if="downloadWalletLoading"
                type="info"
                :title="t('workDetails.download.loadingBalance')"
                :closable="false"
              />
              <ElAlert
                v-if="insufficientDownloadCoins"
                type="warning"
                :title="t('workDetails.download.insufficientCoins')"
                :closable="false"
              />
              <ElAlert
                v-else-if="downloadWalletFailed"
                type="error"
                :title="t('workDetails.download.walletFailed')"
                :closable="false"
              >
                <ElButton :loading="downloadWalletLoading" @click="reloadDownloadWallet">
                  {{ t('workDetails.download.reloadBalance') }}
                </ElButton>
              </ElAlert>
            </ElCol>
            <ElCol v-if="downloadError" :span="24">
              <ElAlert type="error" :title="t(downloadError)" :closable="false" />
            </ElCol>
          </template>
        </template>
      </ElRow>
      <template #footer>
        <ElButton :disabled="downloadPending" @click="downloadDialogVisible = false">
          {{ t('workDetails.download.cancel') }}
        </ElButton>
        <ElButton v-if="downloadBlock" type="primary" @click="openDownloadAccessPage">
          {{ t('workDetails.download.openAccount') }}
        </ElButton>
        <ElButton
          v-else
          type="primary"
          :loading="downloadPending"
          :disabled="
            downloadDialogLoading ||
            !selectedDownloadOption ||
            (downloadCoinCost > 0 && (!downloadWallet || insufficientDownloadCoins))
          "
          @click="confirmWorkDownload"
        >
          {{
            downloadCoinCost > 0
              ? t('workDetails.download.confirmCost', { amount: downloadCoinCost })
              : t('workDetails.download.confirm')
          }}
        </ElButton>
      </template>
    </ElDialog>
    <ElDialog
      v-if="work?.updateNote"
      v-model="updateNoteDialogVisible"
      :title="$t('workDetails.sections.updateNote')"
      width="min(720px, calc(100vw - 32px))"
      align-center
      append-to-body
      destroy-on-close
    >
      <ElScrollbar max-height="60vh">
        <div class="update-note-content">
          <ElRow>
            <ElText v-if="versionUpdatedAtText" type="info">{{ versionUpdatedAtText }}</ElText>
          </ElRow>
          <MarkdownContent :source="work.updateNote" :base-url="shareUrl" />
        </div>
      </ElScrollbar>
      <template #footer>
        <ElButton type="primary" @click="updateNoteDialogVisible = false">
          {{ $t('workDetails.actions.ok') }}
        </ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<style scoped>
.launch-details {
  row-gap: 12px;
}

.download-dialog-content {
  row-gap: 16px;
}

.download-option-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
  width: 100%;
  gap: 8px;
  margin-top: 8px;
}

.download-option {
  width: 100%;
  margin: 0;
}

.download-option :deep(.el-radio__label) {
  width: 100%;
  white-space: normal;
}

.download-option-content {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 4px;
}

.update-note-content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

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
  row-gap: 16px;
}

.work-gallery-column,
.work-content {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.work-gallery-column > *,
.work-content > * {
  flex-shrink: 0;
}

.work-content > .el-button + .el-button {
  margin-left: 0;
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

.work-description {
  row-gap: 8px;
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

.work-meta-list {
  row-gap: 8px;
}

.work-meta-item {
  min-width: 0;
}

.work-meta-icon {
  height: 100%;
}

.ratings-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.rating-card {
  background-color: var(--ds-subtle-fill-secondary);
}

.rating-author-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.rating-author-info {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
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
</style>
