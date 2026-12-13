<script setup lang="ts">
import type {
  DeveloperTerms,
  WorkResourceClassification,
  WorkResourceType,
  WorkUploadTag
} from '@shared/godothub-work-upload'
import type {
  WorkSubmissionAsset,
  WorkSubmissionPackage,
  WorkSubmissionSnapshot
} from '@shared/godothub-work-submission'
import {
  getDeveloperTerms,
  getWorkResourceClassifications,
  getWorkSubmission,
  getWorkUploadTags
} from '@renderer/api/work-upload'
import {
  ElButton,
  ElCard,
  ElForm,
  ElScrollbar,
  ElTimeline,
  ElTimelineItem,
  ElFormItem,
  ElInput,
  ElText,
  ElSegmented,
  ElRow,
  ElCheckboxGroup,
  ElCheckbox,
  ElSwitch,
  ElCol,
  ElDialog,
  ElMessage,
  ElDivider,
  ElInputNumber,
  ElSelect,
  ElSpace
} from 'element-plus'
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef, unref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import log from 'electron-log'
import prettyBytes from 'pretty-bytes'
import {
  GripVerticalIcon,
  PlusIcon,
  Trash2Icon,
  FileArchiveIcon,
  PencilIcon,
  TicketIcon
} from 'lucide-vue-next'
import VuePictureCropper, { type VuePictureCropperRefValue } from 'vue-picture-cropper'
import { VueDraggable } from 'vue-draggable-plus'
import { getAccountStoreIdentifier } from '@renderer/api/account'

type UploadImageKind = 'icon' | 'cover' | 'screenshot'

interface ScreenshotItem {
  id: string
  file?: File
  previewUrl: string
  aspectRatio: '16:9' | '9:16'
  asset?: WorkSubmissionAsset | undefined
}

interface PackageDraft {
  id: string
  file?: File
  label: string
  system: string
  asset?: WorkSubmissionAsset
  original?: WorkSubmissionPackage
}

const MAX_ICON_IMAGE_BYTES = 1024 * 1024
const MAX_COVER_IMAGE_BYTES = 5 * 1024 * 1024
const MAX_SCREENSHOT_IMAGE_BYTES = 3 * 1024 * 1024
const MAX_SCREENSHOTS = 6

const { t, locale } = useI18n()
const route = useRoute()
const categoryOptions = computed(() => [
  {
    label: t('uploadWork.category.game'),
    value: 'game'
  },
  {
    label: t('uploadWork.category.software'),
    value: 'software'
  },
  {
    label: t('uploadWork.category.plugin'),
    value: 'plugin'
  },
  {
    label: t('uploadWork.category.template'),
    value: 'template'
  },
  {
    label: t('uploadWork.category.asset'),
    value: 'asset'
  },
  {
    label: t('uploadWork.category.other'),
    value: 'other'
  }
])
const sizeRadioOptions = [
  {
    label: '16:9',
    value: '16:9'
  },
  {
    label: '9:16',
    value: '9:16'
  }
]
const screenOrientationOptions = [
  {
    label: t('uploadWork.inputAndOrientation.screenOrientation.landscape'),
    value: 'landscape'
  },
  {
    label: t('uploadWork.inputAndOrientation.screenOrientation.portrit'),
    value: 'portrait'
  }
]
const gameBuildSystemOptions = [
  {
    label: t('uploadWork.releasePackage.webVersion'),
    value: 'webVersion'
  },
  {
    label: t('uploadWork.releasePackage.windows'),
    value: 'windows'
  },
  {
    label: t('uploadWork.releasePackage.linux'),
    value: 'linux'
  },
  {
    label: t('uploadWork.releasePackage.android'),
    value: 'android'
  },
  {
    label: t('uploadWork.releasePackage.macos'),
    value: 'macos'
  },
  {
    label: t('uploadWork.releasePackage.openHarmony'),
    value: 'openHarmony'
  }
]
const resourceType = ref<WorkResourceType>('game')
const resourceIdentifier = ref('')
const sourceLanguage = ref('zh')
const workTitle = ref('')
const shortDescription = ref('')
const description = ref('')
const updateNote = ref('')
const workVersion = ref('1.0.0')
const allowLegacyVersions = ref(true)
const selectedTagIds = ref<string[]>([])
const inputMethods = ref<string[]>([])
const requiredInputMethods = ref<string[]>([])
const screenOrientation = ref<'landscape' | 'portrait'>('landscape')
const termsAccepted = ref(false)
const termsDialogVisible = ref(false)
const sizeRadio = ref<'16:9' | '9:16'>('16:9')
const isChinaListed = ref(true)
const isInternationalListed = ref(false)
const internationalPrice = ref(0)
const resourceClassifications = ref<WorkResourceClassification[]>([])
const selectedClassificationIds = ref<string[]>([])
const uploadTags = ref<WorkUploadTag[]>([])
const developerTerms = shallowRef<DeveloperTerms | null>(null)
const storeIdentifier = ref<string>('')
const iconFile = shallowRef<File | null>(null)
const coverFile = shallowRef<File | null>(null)
const iconAsset = shallowRef<WorkSubmissionAsset | null>(null)
const coverAsset = shallowRef<WorkSubmissionAsset | null>(null)
const screenshots = shallowRef<ScreenshotItem[]>([])
const packageFiles = shallowRef<PackageDraft[]>([])
const iconPreview = ref('')
const coverPreview = ref('')
const submissionId = ref('')
const submissionWorkId = ref('')
const submissionEditVersion = ref<number | null>(null)
const lastSavedIdentifier = ref('')
const savingDraft = ref(false)
const loadingDraft = ref(false)
const baseSnapshot = shallowRef<WorkSubmissionSnapshot | null>(null)
const iconInput = ref<HTMLInputElement | null>(null)
const coverInput = ref<HTMLInputElement | null>(null)
const screenshotInput = ref<HTMLInputElement | null>(null)
const packageInput = ref<HTMLInputElement | null>(null)
const editingPackageId = ref<string | null>(null)
const packageLabelDraft = ref('')
const cropperRef = ref<VuePictureCropperRefValue | null>(null)
const cropDialogVisible = ref(false)
const cropProcessing = ref(false)
const cropSource = ref('')
const cropKind = ref<UploadImageKind>('cover')
const cropFileName = ref('image')
const batchRecropIds = ref<string[]>([])
const batchRecropIndex = ref(0)
let cropSourceObjectUrl: string | null = null
let iconPreviewObjectUrl: string | null = null
let coverPreviewObjectUrl: string | null = null

const categoryClassifications = computed(() =>
  resourceClassifications.value.filter(
    (item) => item.active && item.resource_type === resourceType.value
  )
)
const tagOptions = computed(() =>
  uploadTags.value
    .filter((item) => item.active)
    .map((item) => ({ label: item.name, value: item.id }))
)
const languageOptions = [
  { label: '中文', value: 'zh' },
  { label: 'English', value: 'en' },
  { label: 'Español', value: 'es' },
  { label: 'Deutsch', value: 'de' },
  { label: '日本語', value: 'ja' },
  { label: 'Français', value: 'fr' },
  { label: 'Português', value: 'pt' },
  { label: 'Русский', value: 'ru' }
]
const termsPlainText = computed(() =>
  (developerTerms.value?.content ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])\s*>/gi, '\n\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .trim()
)
const classificationLimit = computed(() => {
  if (resourceType.value === 'game') return 3
  if (resourceType.value === 'software') return 2
  return 1
})
const classificationLimitHint = computed(() => {
  if (resourceType.value === 'other') return ''
  const count = selectedClassificationIds.value.length
  if (classificationLimit.value === 3) return t('uploadWork.category.maxSelected3', { count })
  if (classificationLimit.value === 2) return t('uploadWork.category.maxSelected2', { count })
  return t('uploadWork.category.maxSelected1', { count })
})
const batchRecropActive = computed(() => batchRecropIds.value.length > 0)
const cropDialogTitle = computed(() => {
  if (cropKind.value === 'icon') return t('uploadWork.images.cropIcon')
  if (cropKind.value === 'cover') return t('uploadWork.images.cropCover')
  if (batchRecropActive.value) {
    return t('uploadWork.images.cropScreenshotProgress', {
      current: batchRecropIndex.value + 1,
      total: batchRecropIds.value.length
    })
  }
  return t('uploadWork.images.cropScreenshot')
})
const cropperOptions = computed(() => ({
  aspectRatio:
    cropKind.value === 'icon'
      ? 1
      : cropKind.value === 'screenshot' && sizeRadio.value === '9:16'
        ? 9 / 16
        : 16 / 9,
  autoCropArea: 0.9,
  background: false,
  checkOrientation: true,
  dragMode: 'move' as const,
  responsive: true,
  viewMode: 1 as const
}))

watch(resourceType, () => {
  selectedClassificationIds.value = []
})

watch(inputMethods, (supportedMethods) => {
  requiredInputMethods.value = requiredInputMethods.value.filter((method) =>
    supportedMethods.includes(method)
  )
})

watch(
  [isChinaListed, isInternationalListed],
  ([chinaListed, internationalListed]) => {
    if (!chinaListed && !internationalListed) isChinaListed.value = true
  },
  { flush: 'sync' }
)

async function loadUploadMetadata(): Promise<void> {
  const [classificationsResult, tagsResult, termsResult, identifierResult] =
    await Promise.allSettled([
      getWorkResourceClassifications(),
      getWorkUploadTags(),
      getDeveloperTerms(),
      getAccountStoreIdentifier()
    ])

  if (classificationsResult.status === 'fulfilled') {
    resourceClassifications.value = classificationsResult.value.items
  } else {
    log.error('Failed to load work resource classifications', classificationsResult.reason)
  }

  if (tagsResult.status === 'fulfilled') {
    uploadTags.value = tagsResult.value.items
  } else {
    log.error('Failed to load work upload tags', tagsResult.reason)
  }

  if (termsResult.status === 'fulfilled') {
    developerTerms.value = termsResult.value.items[0] ?? null
  } else {
    log.error('Failed to load developer terms', termsResult.reason)
  }

  if (identifierResult.status === 'fulfilled') {
    storeIdentifier.value = identifierResult.value.identifier
  } else {
    log.error('Failed to load store identifier', identifierResult.reason)
  }
}

function resolveAssetContentUrl(contentUrl?: string): string {
  if (!contentUrl) return ''

  try {
    return new URL(contentUrl, 'https://godothub.com').toString()
  } catch {
    return ''
  }
}

function toPackageSystem(packageItem: WorkSubmissionPackage): string {
  const platform = packageItem.targets[0]?.platform?.toLowerCase()
  const systemByPlatform: Record<string, string> = {
    web: 'webVersion',
    windows: 'windows',
    linux: 'linux',
    android: 'android',
    macos: 'macos',
    openharmony: 'openHarmony'
  }
  return platform ? (systemByPlatform[platform] ?? '') : ''
}

async function loadUnpublishedDraft(workId: unknown): Promise<void> {
  if (typeof workId !== 'string' || !workId) return

  loadingDraft.value = true
  try {
    const details = await getWorkSubmission(workId)
    if (
      details.work.id !== workId ||
      details.work.status !== 'draft' ||
      details.submission.state !== 'draft'
    ) {
      throw new Error('The requested work is not an unpublished draft')
    }

    const snapshot = details.submission.snapshot
    const supportedResourceTypes: WorkResourceType[] = [
      'game',
      'software',
      'plugin',
      'template',
      'asset',
      'other'
    ]
    if (!supportedResourceTypes.includes(snapshot.category as WorkResourceType)) {
      throw new Error(`Unsupported work category: ${snapshot.category}`)
    }

    baseSnapshot.value = snapshot
    submissionId.value = details.submission.id
    submissionWorkId.value = details.work.id
    submissionEditVersion.value = details.submission.editVersion

    sourceLanguage.value = snapshot.sourceLanguage
    workTitle.value = snapshot.title
    shortDescription.value = snapshot.shortDescription
    description.value = snapshot.description
    updateNote.value = snapshot.updateNote
    workVersion.value = snapshot.version
    allowLegacyVersions.value = snapshot.allowLegacyVersions
    selectedTagIds.value = [...snapshot.tagIds]
    inputMethods.value = [...(snapshot.presentation.inputMethods ?? [])]
    requiredInputMethods.value = [...(snapshot.presentation.requiredInputMethods ?? [])]
    screenOrientation.value =
      snapshot.presentation.orientation === 'portrait' ? 'portrait' : 'landscape'
    sizeRadio.value = snapshot.presentation.screenshotOrientation === 'portrait' ? '9:16' : '16:9'
    isInternationalListed.value = snapshot.internationalAvailable
    isChinaListed.value = snapshot.chinaAvailable
    internationalPrice.value = snapshot.internationalPriceCredit
    resourceType.value = snapshot.category as WorkResourceType
    await nextTick()
    selectedClassificationIds.value = [...snapshot.classificationIds]

    iconAsset.value = snapshot.artwork.icon
    coverAsset.value = snapshot.artwork.cover
    iconPreview.value = resolveAssetContentUrl(snapshot.artwork.icon?.contentUrl)
    coverPreview.value = resolveAssetContentUrl(snapshot.artwork.cover?.contentUrl)
    screenshots.value = snapshot.artwork.screenshots.map((asset) => ({
      id: asset.id,
      previewUrl: resolveAssetContentUrl(asset.contentUrl),
      aspectRatio: sizeRadio.value,
      asset
    }))
    packageFiles.value = snapshot.packages.map((packageItem) => ({
      id: packageItem.id,
      label: packageItem.label || packageItem.asset.fileName,
      system: toPackageSystem(packageItem),
      asset: packageItem.asset,
      original: packageItem
    }))
    termsAccepted.value = Boolean(
      snapshot.termAgreedVersion && snapshot.termAgreedVersion === developerTerms.value?.version
    )

    try {
      const identifier = await window.api.workUpload.getStoreIdentifier(details.work.id)
      resourceIdentifier.value = identifier.identifier
      lastSavedIdentifier.value = identifier.identifier
    } catch (error) {
      log.error('Failed to load work store identifier', error)
    }
  } catch (error) {
    log.error('Failed to load unpublished work draft', error)
    ElMessage.error(t('uploadWork.messages.draftLoadFailed'))
  } finally {
    loadingDraft.value = false
  }
}

function openImagePicker(kind: UploadImageKind): void {
  const input =
    kind === 'icon' ? iconInput.value : kind === 'cover' ? coverInput.value : screenshotInput.value
  input?.click()
}

async function changeScreenshotRatio(value: string | number): Promise<void> {
  if (value !== '16:9' && value !== '9:16') return
  if (value === sizeRadio.value) return

  sizeRadio.value = value
  if (screenshots.value.length === 0) return

  const firstScreenshot = screenshots.value[0]
  if (!firstScreenshot) return

  batchRecropIds.value = screenshots.value.map((screenshot) => screenshot.id)
  batchRecropIndex.value = 0
  cropKind.value = 'screenshot'

  await loadScreenshotForRecrop(firstScreenshot)
  cropDialogVisible.value = true
}

function clearCropSource(): void {
  if (cropSourceObjectUrl) {
    URL.revokeObjectURL(cropSourceObjectUrl)
    cropSourceObjectUrl = null
  }
  cropSource.value = ''
}

function selectImage(kind: UploadImageKind, event: Event): void {
  const input = event.currentTarget
  if (!(input instanceof HTMLInputElement)) return

  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  if (kind === 'screenshot' && screenshots.value.length >= MAX_SCREENSHOTS) {
    ElMessage.error(t('uploadWork.images.screenshotLimitReached'))
    return
  }

  const supportedTypes = ['image/png', 'image/jpeg', 'image/webp']
  if (!supportedTypes.includes(file.type)) {
    ElMessage.error(t('uploadWork.images.unsupportedType'))
    return
  }

  clearCropSource()
  cropKind.value = kind
  cropFileName.value = file.name
  cropSourceObjectUrl = URL.createObjectURL(file)
  cropSource.value = cropSourceObjectUrl
  cropDialogVisible.value = true
}

function saveProcessedImage(kind: UploadImageKind, file: File): void {
  const previewUrl = URL.createObjectURL(file)

  if (kind === 'icon') {
    if (iconPreviewObjectUrl) URL.revokeObjectURL(iconPreviewObjectUrl)
    iconFile.value = file
    iconAsset.value = null
    iconPreviewObjectUrl = previewUrl
    iconPreview.value = previewUrl
    return
  }

  if (kind === 'cover') {
    if (coverPreviewObjectUrl) URL.revokeObjectURL(coverPreviewObjectUrl)
    coverFile.value = file
    coverAsset.value = null
    coverPreviewObjectUrl = previewUrl
    coverPreview.value = previewUrl
    return
  }

  screenshots.value = [
    ...screenshots.value,
    {
      id: crypto.randomUUID(),
      file,
      previewUrl,
      aspectRatio: sizeRadio.value,
      asset: undefined
    }
  ]
}

function removeScreenshot(id: string): void {
  const screenshot = screenshots.value.find((item) => item.id === id)
  if (!screenshot) return

  URL.revokeObjectURL(screenshot.previewUrl)
  screenshots.value = screenshots.value.filter((item) => item.id !== id)
}

function replaceScreenshot(id: string, file: File): boolean {
  const current = screenshots.value.find((item) => item.id === id)
  if (!current) return false

  const previewUrl = URL.createObjectURL(file)
  URL.revokeObjectURL(current.previewUrl)
  screenshots.value = screenshots.value.map((screenshot) =>
    screenshot.id === id
      ? { ...screenshot, file, previewUrl, aspectRatio: sizeRadio.value, asset: undefined }
      : screenshot
  )
  return true
}

async function loadScreenshotForRecrop(screenshot: ScreenshotItem): Promise<void> {
  const nextSourceUrl = screenshot.file
    ? URL.createObjectURL(screenshot.file)
    : screenshot.previewUrl
  const previousSourceUrl = cropSourceObjectUrl

  cropFileName.value = screenshot.file?.name ?? screenshot.asset?.fileName ?? 'screenshot'
  cropSourceObjectUrl = screenshot.file ? nextSourceUrl : null
  cropSource.value = nextSourceUrl
  await nextTick()

  if (previousSourceUrl) URL.revokeObjectURL(previousSourceUrl)
}

function getScreenshotNumber(index: string | number): number {
  return Number(index) + 1
}

function openPackagePicker(): void {
  packageInput.value?.click()
}

function selectPackageFiles(event: Event): void {
  const input = event.currentTarget
  if (!(input instanceof HTMLInputElement)) return

  const files = Array.from(input.files ?? [])
  input.value = ''
  if (files.length === 0) return

  const zipFiles = files.filter((file) => /\.zip$/i.test(file.name))
  if (zipFiles.length !== files.length) {
    ElMessage.error(t('uploadWork.releasePackage.zipOnly'))
  }
  if (zipFiles.length === 0) return

  packageFiles.value = [
    ...packageFiles.value,
    ...zipFiles.map((file) => ({
      id: crypto.randomUUID(),
      file,
      label: file.name,
      system: ''
    }))
  ]
}

function startEditingPackageLabel(item: PackageDraft): void {
  editingPackageId.value = item.id
  packageLabelDraft.value = item.label
}

function commitPackageLabel(id: string): void {
  if (editingPackageId.value !== id) return

  const label = packageLabelDraft.value.trim()
  if (label) {
    packageFiles.value = packageFiles.value.map((item) =>
      item.id === id ? { ...item, label } : item
    )
  }
  editingPackageId.value = null
  packageLabelDraft.value = ''
}

function cancelEditingPackageLabel(id: string): void {
  if (editingPackageId.value !== id) return
  editingPackageId.value = null
  packageLabelDraft.value = ''
}

function setPackageSystem(id: string, system: string): void {
  packageFiles.value = packageFiles.value.map((item) =>
    item.id === id ? { ...item, system } : item
  )
}

function removePackage(id: string): void {
  packageFiles.value = packageFiles.value.filter((item) => item.id !== id)
  cancelEditingPackageLabel(id)
}

function isValidResourceIdentifier(value: string): boolean {
  return /^[a-z0-9_-]{4,27}$/.test(value)
}

async function ensureSubmission(): Promise<void> {
  if (submissionId.value) return

  const result = await window.api.workUpload.createSubmission()
  submissionId.value = result.submission.id
  submissionWorkId.value = result.work.id || result.submission.workId
  submissionEditVersion.value = result.submission.editVersion
}

async function syncStoreIdentifier(): Promise<void> {
  if (!submissionWorkId.value || resourceIdentifier.value === lastSavedIdentifier.value) return

  const result = await window.api.workUpload.setStoreIdentifier(
    submissionWorkId.value,
    resourceIdentifier.value,
    lastSavedIdentifier.value
  )
  resourceIdentifier.value = result.identifier
  lastSavedIdentifier.value = result.identifier
}

async function uploadSelectedAssets(): Promise<void> {
  const id = submissionId.value
  if (!id) throw new Error('Submission has not been created')

  if (iconFile.value && !iconAsset.value) {
    iconAsset.value = await window.api.workUpload.uploadAsset({
      submissionId: id,
      role: 'icon',
      file: iconFile.value
    })
  }

  if (coverFile.value && !coverAsset.value) {
    coverAsset.value = await window.api.workUpload.uploadAsset({
      submissionId: id,
      role: 'cover',
      file: coverFile.value
    })
  }

  for (const screenshot of screenshots.value) {
    if (screenshot.asset) continue
    if (!screenshot.file) throw new Error(`Screenshot file is missing: ${screenshot.id}`)
    const asset = await window.api.workUpload.uploadAsset({
      submissionId: id,
      role: 'screenshot',
      file: screenshot.file
    })
    screenshots.value = screenshots.value.map((item) =>
      item.id === screenshot.id ? { ...item, asset } : item
    )
  }

  for (const packageFile of packageFiles.value) {
    if (packageFile.asset) continue
    if (!packageFile.file) throw new Error(`Package file is missing: ${packageFile.id}`)
    const asset = await window.api.workUpload.uploadAsset({
      submissionId: id,
      role: 'package',
      file: packageFile.file,
      packageKind: packageFile.system === 'webVersion' ? 'web' : ''
    })
    packageFiles.value = packageFiles.value.map((item) =>
      item.id === packageFile.id ? { ...item, asset } : item
    )
  }
}

function createSubmissionSnapshot(): WorkSubmissionSnapshot {
  const platformBySystem: Record<string, string> = {
    webVersion: 'web',
    windows: 'windows',
    linux: 'linux',
    android: 'android',
    macos: 'macos',
    openHarmony: 'openharmony'
  }

  const original = baseSnapshot.value
  return {
    sourceLanguage: sourceLanguage.value,
    title: workTitle.value,
    shortDescription: shortDescription.value,
    description: description.value,
    updateNote: updateNote.value,
    category: resourceType.value,
    tagIds: selectedTagIds.value,
    version: workVersion.value,
    classificationIds: selectedClassificationIds.value,
    compatibilityRange: original?.compatibilityRange ?? {},
    presentation: {
      ...original?.presentation,
      inputMethods: inputMethods.value,
      requiredInputMethods: requiredInputMethods.value.filter((method) =>
        inputMethods.value.includes(method)
      ),
      orientation: screenOrientation.value,
      screenshotOrientation: sizeRadio.value === '16:9' ? 'landscape' : 'portrait'
    },
    allowLegacyVersions: allowLegacyVersions.value,
    webThreadSupport: original?.webThreadSupport ?? false,
    termAgreedVersion: termsAccepted.value
      ? (developerTerms.value?.version ?? original?.termAgreedVersion ?? '')
      : (original?.termAgreedVersion ?? ''),
    chinaAvailable: isChinaListed.value,
    internationalAvailable: isInternationalListed.value,
    chinaPriceCredit: 0,
    internationalPriceCredit: isInternationalListed.value ? internationalPrice.value : 0,
    artwork: {
      ...original?.artwork,
      icon: iconAsset.value,
      cover: coverAsset.value,
      screenshots: screenshots.value.flatMap((item) => (item.asset ? [item.asset] : []))
    },
    localizations: original?.localizations ?? {},
    packages: packageFiles.value.flatMap((item) => {
      if (!item.asset) return []
      const platform = platformBySystem[item.system]
      const existingTarget = item.original?.targets.find(
        (target) => target.platform?.toLowerCase() === platform
      )
      return [
        {
          ...item.original,
          id: item.id,
          label: item.label,
          asset: item.asset,
          targets: platform
            ? [{ ...existingTarget, platform, architectures: existingTarget?.architectures ?? [] }]
            : (item.original?.targets ?? [])
        }
      ]
    })
  }
}

async function saveDraft(): Promise<void> {
  if (savingDraft.value) return
  if (!isValidResourceIdentifier(resourceIdentifier.value)) {
    ElMessage.error(t('uploadWork.messages.invalidResourceIdentifier'))
    return
  }

  savingDraft.value = true
  try {
    await ensureSubmission()
    await syncStoreIdentifier()
    await uploadSelectedAssets()

    if (!submissionEditVersion.value) throw new Error('Submission edit version is missing')
    const savedSubmission = await window.api.workUpload.saveDraft({
      submissionId: submissionId.value,
      editVersion: submissionEditVersion.value,
      snapshot: createSubmissionSnapshot()
    })
    submissionEditVersion.value = savedSubmission.editVersion
    ElMessage.success(t('uploadWork.messages.draftSaved'))
  } catch (error) {
    log.error('Failed to save work submission draft', error)
    ElMessage.error(t('uploadWork.messages.draftSaveFailed'))
  } finally {
    savingDraft.value = false
  }
}

function acceptDeveloperTerms(): void {
  termsAccepted.value = true
  termsDialogVisible.value = false
}

function canvasToWebp(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Canvas returned an empty image'))
          return
        }
        if (blob.type !== 'image/webp') {
          reject(new Error(`Expected image/webp, received ${blob.type || 'unknown type'}`))
          return
        }
        resolve(blob)
      },
      'image/webp',
      0.9
    )
  })
}

async function applyCrop(): Promise<void> {
  const cropper = unref(cropperRef.value?.cropper ?? null)
  if (!cropper || cropProcessing.value) return

  cropProcessing.value = true
  try {
    const portraitScreenshot = cropKind.value === 'screenshot' && sizeRadio.value === '9:16'
    const canvas = cropper.getCroppedCanvas({
      maxWidth: cropKind.value === 'icon' ? 1024 : portraitScreenshot ? 1440 : 2560,
      maxHeight: cropKind.value === 'icon' ? 1024 : portraitScreenshot ? 2560 : 1440,
      imageSmoothingEnabled: true,
      imageSmoothingQuality: 'high'
    })
    const blob = await canvasToWebp(canvas)
    const maxBytes =
      cropKind.value === 'icon'
        ? MAX_ICON_IMAGE_BYTES
        : cropKind.value === 'cover'
          ? MAX_COVER_IMAGE_BYTES
          : MAX_SCREENSHOT_IMAGE_BYTES
    const maxSizeLabel =
      cropKind.value === 'icon' ? '1 MB' : cropKind.value === 'cover' ? '5 MB' : '3 MB'

    if (blob.size > maxBytes) {
      ElMessage.error(t('uploadWork.images.outputTooLarge', { limit: maxSizeLabel }))
      return
    }

    const baseName = cropFileName.value.replace(/\.[^./\\]+$/, '') || 'image'
    const file = new File([blob], `${baseName}.webp`, {
      type: 'image/webp',
      lastModified: Date.now()
    })

    if (batchRecropActive.value && cropKind.value === 'screenshot') {
      const currentId = batchRecropIds.value[batchRecropIndex.value]
      if (!currentId || !replaceScreenshot(currentId, file)) {
        throw new Error('Screenshot to recrop no longer exists')
      }

      const nextIndex = batchRecropIndex.value + 1
      const nextId = batchRecropIds.value[nextIndex]
      if (nextId) {
        const nextScreenshot = screenshots.value.find((item) => item.id === nextId)
        if (!nextScreenshot) throw new Error('Next screenshot to recrop no longer exists')

        batchRecropIndex.value = nextIndex
        await loadScreenshotForRecrop(nextScreenshot)
        return
      }

      batchRecropIds.value = []
      batchRecropIndex.value = 0
      cropDialogVisible.value = false
      return
    }

    saveProcessedImage(cropKind.value, file)
    cropDialogVisible.value = false
  } catch (error) {
    log.error('Failed to crop upload image', error)
    ElMessage.error(t('uploadWork.images.cropFailed'))
  } finally {
    cropProcessing.value = false
  }
}

function handleCropDialogClosed(): void {
  clearCropSource()
  cropperRef.value = null
  batchRecropIds.value = []
  batchRecropIndex.value = 0
}

onMounted(async () => {
  await loadUploadMetadata()
  await loadUnpublishedDraft(route.query.workId)
})

onUnmounted(() => {
  clearCropSource()
  if (iconPreviewObjectUrl) URL.revokeObjectURL(iconPreviewObjectUrl)
  if (coverPreviewObjectUrl) URL.revokeObjectURL(coverPreviewObjectUrl)
  for (const screenshot of screenshots.value) {
    if (screenshot.file) URL.revokeObjectURL(screenshot.previewUrl)
  }
})
</script>

<template>
  <ElScrollbar mask="top">
    <main v-loading="loadingDraft" class="upload-work__page">
      <ElForm label-position="top">
        <ElTimeline>
          <ElTimelineItem>
            <h2 class="upload-work__title">{{ t('uploadWork.storeUrl.title') }}</h2>
            <ElCard>
              <ElFormItem
                :label="t('uploadWork.storeUrl.resourceIdentifier.title')"
                for="resource-identifier"
              >
                <ElInput
                  id="resource-identifier"
                  v-model="resourceIdentifier"
                  maxlength="27"
                  minlength="4"
                  autocomplete="off"
                />
                <ElText type="info">
                  {{ t('uploadWork.storeUrl.resourceIdentifier.description') }}
                </ElText>
              </ElFormItem>
              <div v-if="isValidResourceIdentifier(resourceIdentifier)">
                <ElRow align="middle" justify="start">
                  <ElText>{{ t('uploadWork.storeUrl.resourceIdentifier.preview') }}</ElText>
                </ElRow>
                <ElRow>
                  <ElText type="info">
                    {{ `godothub.com/${storeIdentifier}/${resourceIdentifier}` }}
                  </ElText>
                </ElRow>
              </div>
            </ElCard>
          </ElTimelineItem>
          <ElTimelineItem>
            <h2 class="upload-work__title">{{ t('uploadWork.category.title') }}</h2>
            <ElCard>
              <ElFormItem>
                <ElSegmented
                  v-model="resourceType"
                  :options="categoryOptions"
                  style="width: 100%"
                />
              </ElFormItem>
              <ElFormItem :label="t('uploadWork.category.classifications')">
                <ElCheckboxGroup v-model="selectedClassificationIds" :max="classificationLimit">
                  <ElCheckbox
                    v-for="classification in categoryClassifications"
                    :key="classification.id"
                    :label="classification.name"
                    :value="classification.id"
                  />
                </ElCheckboxGroup>
                <ElText v-if="categoryClassifications.length === 0" type="info">
                  {{ t('uploadWork.category.noClassifications') }}
                </ElText>
              </ElFormItem>
              <ElRow justify="end">
                <ElText v-if="classificationLimitHint" type="info">
                  {{ classificationLimitHint }}
                </ElText>
              </ElRow>
              <ElFormItem :label="t('uploadWork.basicInformation.tags')">
                <ElSelect
                  v-model="selectedTagIds"
                  :options="tagOptions"
                  multiple
                  filterable
                  clearable
                  style="width: 100%"
                />
              </ElFormItem>
            </ElCard>
          </ElTimelineItem>
          <ElTimelineItem>
            <h2 class="upload-work__title">{{ t('uploadWork.basicInformation.title') }}</h2>
            <ElCard>
              <ElFormItem :label="t('uploadWork.basicInformation.resourceLanguages')">
                <ElSelect v-model="sourceLanguage" :options="languageOptions" style="width: 100%" />
              </ElFormItem>
              <ElFormItem :label="t('uploadWork.basicInformation.resourceTitle')">
                <ElInput v-model="workTitle" :minlength="1" :maxlength="40" show-word-limit />
              </ElFormItem>
              <ElFormItem :label="t('uploadWork.basicInformation.shortDescription')">
                <ElInput
                  v-model="shortDescription"
                  :minlength="10"
                  :maxlength="50"
                  show-word-limit
                />
              </ElFormItem>
              <ElFormItem :label="t('uploadWork.basicInformation.description')">
                <ElInput
                  v-model="description"
                  :minlength="40"
                  :maxlength="1200"
                  show-word-limit
                  type="textarea"
                  :rows="6"
                />
              </ElFormItem>
              <ElFormItem :label="t('uploadWork.basicInformation.releaseNotes')">
                <ElInput
                  v-model="updateNote"
                  :minlength="10"
                  :maxlength="300"
                  show-word-limit
                  type="textarea"
                  :rows="3"
                />
              </ElFormItem>
              <ElFormItem :label="t('uploadWork.basicInformation.version')">
                <ElInput v-model="workVersion" placeholder="1.0.0" />
              </ElFormItem>
              <ElFormItem :label="t('uploadWork.basicInformation.makeOlderVersionsAvailable')">
                <ElSwitch v-model="allowLegacyVersions" />
              </ElFormItem>
            </ElCard>
          </ElTimelineItem>
          <ElTimelineItem>
            <h2 class="upload-work__title">{{ t('uploadWork.images.title') }}</h2>
            <ElCard>
              <ElRow>
                <!--只有游戏和软件才会要求上传图标-->
                <ElCol v-if="resourceType === 'game' || resourceType === 'software'" :span="12">
                  <ElFormItem :label="t('uploadWork.images.icon')">
                    <button
                      type="button"
                      class="upload-work__uploader upload-work__uploader--icon"
                      :title="iconFile?.name ?? iconAsset?.fileName"
                      :aria-label="
                        t(iconFile ? 'uploadWork.images.replace' : 'uploadWork.images.icon')
                      "
                      @click="openImagePicker('icon')"
                    >
                      <img v-if="iconPreview" :src="iconPreview" alt="" draggable="false" />
                      <div v-else class="upload-work__uploader-body">
                        <PlusIcon />
                      </div>
                      <span v-if="iconPreview" class="upload-work__uploader-overlay">
                        <PlusIcon /> {{ t('uploadWork.images.replace') }}
                      </span>
                    </button>
                    <input
                      ref="iconInput"
                      class="upload-work__file-input"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      tabindex="-1"
                      @change="selectImage('icon', $event)"
                    />
                  </ElFormItem>
                  <ElText type="info">{{ t('uploadWork.images.iconHint') }}</ElText>
                </ElCol>
                <ElCol :span="resourceType === 'game' || resourceType === 'software' ? 12 : 24">
                  <ElFormItem :label="t('uploadWork.images.coverImage')">
                    <button
                      type="button"
                      class="upload-work__uploader upload-work__uploader--cover"
                      :title="coverFile?.name ?? coverAsset?.fileName"
                      :aria-label="
                        t(coverFile ? 'uploadWork.images.replace' : 'uploadWork.images.coverImage')
                      "
                      @click="openImagePicker('cover')"
                    >
                      <img v-if="coverPreview" :src="coverPreview" alt="" draggable="false" />
                      <div v-else class="upload-work__uploader-body">
                        <PlusIcon />
                      </div>
                      <span v-if="coverPreview" class="upload-work__uploader-overlay">
                        <PlusIcon /> {{ t('uploadWork.images.replace') }}
                      </span>
                    </button>
                    <input
                      ref="coverInput"
                      class="upload-work__file-input"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      tabindex="-1"
                      @change="selectImage('cover', $event)"
                    />
                  </ElFormItem>
                  <ElText type="info">{{ t('uploadWork.images.coverImageHint') }}</ElText>
                </ElCol>
              </ElRow>
              <ElDivider />
              <ElFormItem :label="t('uploadWork.images.screenshots')">
                <ElRow class="upload-work__screenshot-toolbar" justify="end" align="middle">
                  <ElSegmented
                    :model-value="sizeRadio"
                    :options="sizeRadioOptions"
                    @update:model-value="changeScreenshotRatio"
                  />
                </ElRow>
                <VueDraggable
                  v-model="screenshots"
                  class="upload-work__screenshot-grid"
                  handle=".upload-work__screenshot-drag-handle"
                  filter=".upload-work__screenshot-remove, .upload-work__screenshot-add"
                  ghost-class="upload-work__screenshot-ghost"
                  :animation="180"
                  :prevent-on-filter="false"
                >
                  <article
                    v-for="(screenshot, index) in screenshots"
                    :key="screenshot.id"
                    class="upload-work__screenshot-item"
                    :style="{
                      aspectRatio: screenshot.aspectRatio === '16:9' ? '16 / 9' : '9 / 16'
                    }"
                  >
                    <img :src="screenshot.previewUrl" alt="" draggable="false" />
                    <span class="upload-work__screenshot-index">
                      {{ getScreenshotNumber(index) }}
                    </span>
                    <div class="upload-work__screenshot-actions">
                      <button
                        type="button"
                        class="upload-work__screenshot-control button--on-image upload-work__screenshot-drag-handle"
                        :aria-label="
                          t('uploadWork.images.dragScreenshot', {
                            index: getScreenshotNumber(index)
                          })
                        "
                        :title="
                          t('uploadWork.images.dragScreenshot', {
                            index: getScreenshotNumber(index)
                          })
                        "
                      >
                        <GripVerticalIcon />
                      </button>
                      <button
                        type="button"
                        class="upload-work__screenshot-control button--on-image upload-work__screenshot-remove"
                        :aria-label="
                          t('uploadWork.images.removeScreenshot', {
                            index: getScreenshotNumber(index)
                          })
                        "
                        :title="
                          t('uploadWork.images.removeScreenshot', {
                            index: getScreenshotNumber(index)
                          })
                        "
                        @click.stop="removeScreenshot(screenshot.id)"
                      >
                        <Trash2Icon />
                      </button>
                    </div>
                  </article>
                  <button
                    v-if="screenshots.length < MAX_SCREENSHOTS"
                    type="button"
                    class="upload-work__uploader upload-work__screenshot-add"
                    :aria-label="t('uploadWork.images.addScreenshot')"
                    :style="{ aspectRatio: sizeRadio === '16:9' ? '16 / 9' : '9 / 16' }"
                    @click="openImagePicker('screenshot')"
                  >
                    <PlusIcon />
                  </button>
                </VueDraggable>
                <input
                  ref="screenshotInput"
                  class="upload-work__file-input"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  tabindex="-1"
                  @change="selectImage('screenshot', $event)"
                />
              </ElFormItem>
              <ElText type="info">
                {{
                  t('uploadWork.images.screenshotCount', {
                    count: screenshots.length,
                    max: MAX_SCREENSHOTS
                  })
                }}
              </ElText>
            </ElCard>
          </ElTimelineItem>
          <ElTimelineItem>
            <h2 class="upload-work__title">{{ t('uploadWork.pricing.title') }}</h2>
            <ElFormItem class="upload-work__pricing-form">
              <ElRow class="upload-work__pricing-regions" :gutter="8">
                <ElCol :xs="24" :sm="12">
                  <ElCard class="upload-work__pricing-card">
                    <template #header>
                      <ElRow justify="space-between">
                        <ElText>{{ t('uploadWork.pricing.china') }}</ElText>
                        <ElSwitch v-model="isChinaListed" />
                      </ElRow>
                    </template>
                    <ElText :type="isChinaListed ? 'success' : 'info'">
                      {{
                        t(
                          isChinaListed ? 'uploadWork.pricing.free' : 'uploadWork.pricing.notListed'
                        )
                      }}
                    </ElText>
                  </ElCard>
                </ElCol>
                <ElCol :xs="24" :sm="12">
                  <ElCard class="upload-work__pricing-card">
                    <template #header>
                      <ElRow justify="space-between">
                        <ElText>{{ t('uploadWork.pricing.international') }}</ElText>
                        <ElSwitch v-model="isInternationalListed" />
                      </ElRow>
                    </template>
                    <ElText v-if="!isInternationalListed" type="info">
                      {{ t('uploadWork.pricing.notListed') }}
                    </ElText>
                    <div v-else class="upload-work__international-pricing">
                      <ElRow>
                        <ElText type="info">
                          {{ t('uploadWork.pricing.freePriceHint') }}
                        </ElText>
                      </ElRow>
                      <ElInputNumber
                        v-model="internationalPrice"
                        :min="0"
                        :precision="0"
                        :step="1"
                        controls-position="right"
                      >
                        <template #prefix><TicketIcon /></template>
                        <template #suffix>{{ t('uploadWork.pricing.credits') }}</template>
                      </ElInputNumber>
                    </div>
                  </ElCard>
                </ElCol>
              </ElRow>
            </ElFormItem>
          </ElTimelineItem>
          <ElTimelineItem>
            <h2 class="upload-work__title">{{ t('uploadWork.inputAndOrientation.title') }}</h2>
            <ElCard>
              <ElFormItem :label="t('uploadWork.inputAndOrientation.screenOrientation.title')">
                <ElSelect v-model="screenOrientation" :options="screenOrientationOptions" />
              </ElFormItem>
              <ElRow>
                <ElCol :span="12">
                  <ElFormItem :label="t('uploadWork.inputAndOrientation.touchscreen')">
                    <ElSpace>
                      <ElCheckboxGroup v-model="inputMethods">
                        <ElCheckbox value="touchscreen">
                          {{ t('uploadWork.inputAndOrientation.supported') }}
                        </ElCheckbox>
                      </ElCheckboxGroup>
                      <ElCheckboxGroup v-model="requiredInputMethods">
                        <ElCheckbox value="touchscreen">
                          {{ t('uploadWork.inputAndOrientation.required') }}
                        </ElCheckbox>
                      </ElCheckboxGroup>
                    </ElSpace>
                  </ElFormItem>
                </ElCol>
                <ElCol :span="12">
                  <ElFormItem :label="t('uploadWork.inputAndOrientation.mouse')">
                    <ElSpace>
                      <ElCheckboxGroup v-model="inputMethods">
                        <ElCheckbox value="mouse">
                          {{ t('uploadWork.inputAndOrientation.supported') }}
                        </ElCheckbox>
                      </ElCheckboxGroup>
                      <ElCheckboxGroup v-model="requiredInputMethods">
                        <ElCheckbox value="mouse">
                          {{ t('uploadWork.inputAndOrientation.required') }}
                        </ElCheckbox>
                      </ElCheckboxGroup>
                    </ElSpace>
                  </ElFormItem>
                </ElCol>
              </ElRow>
              <ElRow>
                <ElCol :span="12">
                  <ElFormItem :label="t('uploadWork.inputAndOrientation.keyboard')">
                    <ElSpace>
                      <ElCheckboxGroup v-model="inputMethods">
                        <ElCheckbox value="keyboard">
                          {{ t('uploadWork.inputAndOrientation.supported') }}
                        </ElCheckbox>
                      </ElCheckboxGroup>
                      <ElCheckboxGroup v-model="requiredInputMethods">
                        <ElCheckbox value="keyboard">
                          {{ t('uploadWork.inputAndOrientation.required') }}
                        </ElCheckbox>
                      </ElCheckboxGroup>
                    </ElSpace>
                  </ElFormItem>
                </ElCol>
                <ElCol :span="12">
                  <ElFormItem :label="t('uploadWork.inputAndOrientation.gamepad')">
                    <ElSpace>
                      <ElCheckboxGroup v-model="inputMethods">
                        <ElCheckbox value="gamepad">
                          {{ t('uploadWork.inputAndOrientation.supported') }}
                        </ElCheckbox>
                      </ElCheckboxGroup>
                      <ElCheckboxGroup v-model="requiredInputMethods">
                        <ElCheckbox value="gamepad">
                          {{ t('uploadWork.inputAndOrientation.required') }}
                        </ElCheckbox>
                      </ElCheckboxGroup>
                    </ElSpace>
                  </ElFormItem>
                </ElCol>
              </ElRow>
            </ElCard>
          </ElTimelineItem>
          <ElTimelineItem>
            <h2 class="upload-work__title">{{ t('uploadWork.releasePackage.title') }}</h2>
            <ElCard>
              <ElFormItem :label="t('uploadWork.releasePackage.gameBuild')">
                <div class="upload-work__zip-list">
                  <ElCard
                    v-for="packageFile in packageFiles"
                    :key="packageFile.id"
                    shadow="never"
                    class="upload-work__zip-card"
                  >
                    <div class="upload-work__zip-card-content">
                      <FileArchiveIcon class="upload-work__zip-card-icon" />
                      <div>
                        <ElRow align="middle">
                          <ElInput
                            v-if="editingPackageId === packageFile.id"
                            v-model="packageLabelDraft"
                            :autofocus="true"
                            :aria-label="t('uploadWork.releasePackage.fileName')"
                            style="max-width: 220px"
                            @keyup.enter.prevent="commitPackageLabel(packageFile.id)"
                            @keyup.esc.prevent="cancelEditingPackageLabel(packageFile.id)"
                            @blur="commitPackageLabel(packageFile.id)"
                          />
                          <template v-else>
                            <ElText size="large">{{ packageFile.label }}</ElText>
                            <ElButton
                              circle
                              text
                              size="small"
                              :icon="PencilIcon"
                              :aria-label="t('uploadWork.releasePackage.editFileName')"
                              :title="t('uploadWork.releasePackage.editFileName')"
                              @click="startEditingPackageLabel(packageFile)"
                            />
                          </template>
                        </ElRow>
                        <ElRow>
                          <ElText type="info" size="small" style="line-height: 12px">
                            {{ t('uploadWork.releasePackage.fileSize') }}:
                            {{
                              prettyBytes(packageFile.file?.size ?? packageFile.asset?.size ?? 0, {
                                locale
                              })
                            }}
                          </ElText>
                        </ElRow>
                      </div>
                      <ElSpace>
                        <ElSelect
                          :model-value="packageFile.system"
                          :options="gameBuildSystemOptions"
                          :placeholder="t('uploadWork.releasePackage.selectSystem')"
                          style="width: 128px"
                          @update:model-value="setPackageSystem(packageFile.id, String($event))"
                        />
                        <ElButton @click="removePackage(packageFile.id)">
                          {{ t('actions.remove') }}
                        </ElButton>
                      </ElSpace>
                    </div>
                  </ElCard>
                </div>
              </ElFormItem>
              <input
                ref="packageInput"
                class="upload-work__file-input"
                type="file"
                accept=".zip,application/zip,application/x-zip-compressed"
                multiple
                tabindex="-1"
                @change="selectPackageFiles"
              />
              <ElButton style="width: 100%" :icon="PlusIcon" @click="openPackagePicker">
                {{ t('uploadWork.releasePackage.addZip') }}
              </ElButton>
            </ElCard>
          </ElTimelineItem>
          <ElTimelineItem v-if="developerTerms">
            <ElCard>
              <ElRow align="middle">
                <ElCheckbox v-model="termsAccepted">
                  {{
                    t('uploadWork.terms.accept', {
                      title: developerTerms.title,
                      version: developerTerms.version
                    })
                  }}
                </ElCheckbox>
                <ElButton link type="primary" @click="termsDialogVisible = true">
                  {{ t('uploadWork.terms.view') }}
                </ElButton>
              </ElRow>
            </ElCard>
          </ElTimelineItem>
        </ElTimeline>
      </ElForm>
      <ElRow justify="end">
        <ElButton :loading="savingDraft" @click="saveDraft">
          {{ t('uploadWork.actions.saveDraft') }}
        </ElButton>
        <ElButton type="primary" disabled>
          {{ t('actions.submitForReview') }}
        </ElButton>
      </ElRow>
    </main>
  </ElScrollbar>

  <ElDialog
    v-model="cropDialogVisible"
    :title="cropDialogTitle"
    width="min(720px, calc(100vw - 32px))"
    :close-on-click-modal="false"
    :close-on-press-escape="!cropProcessing && !batchRecropActive"
    :show-close="!cropProcessing && !batchRecropActive"
    @closed="handleCropDialogClosed"
  >
    <ElText v-if="batchRecropActive" type="warning" class="upload-work__recrop-notice">
      {{
        t('uploadWork.images.recropRequired', {
          count: batchRecropIds.length
        })
      }}
    </ElText>
    <div class="upload-work__cropper-stage">
      <VuePictureCropper
        v-if="cropSource"
        :key="cropSource"
        ref="cropperRef"
        class="upload-work__cropper"
        :img="cropSource"
        :options="cropperOptions"
      />
    </div>
    <template #footer>
      <ElButton
        v-if="!batchRecropActive"
        :disabled="cropProcessing"
        @click="cropDialogVisible = false"
      >
        {{ t('actions.cancel') }}
      </ElButton>
      <ElButton type="primary" :loading="cropProcessing" @click="applyCrop">
        {{ t('actions.applyCrop') }}
      </ElButton>
    </template>
  </ElDialog>

  <ElDialog
    v-model="termsDialogVisible"
    :title="developerTerms?.title"
    width="min(720px, calc(100vw - 32px))"
  >
    <pre class="upload-work__terms-content">{{ termsPlainText }}</pre>
    <template #footer>
      <ElButton @click="termsDialogVisible = false">
        {{ t('actions.cancel') }}
      </ElButton>
      <ElButton type="primary" @click="acceptDeveloperTerms">
        {{ t('uploadWork.terms.agree') }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<style scoped>
.upload-work__page {
  padding: 24px;
}

.upload-work__title {
  margin-top: 0;
  margin-bottom: 12px;
}

.upload-work__uploader {
  position: relative;
  box-sizing: border-box;
  display: block;
  width: 100%;
  padding: 0;
  overflow: hidden;
  aspect-ratio: 16 / 9;
  color: inherit;
  cursor: pointer;
  font: inherit;
  border-radius: 8px;
  border: 1px dashed var(--ds-card-border-color-default);
  background-color: var(--ds-layer-bg-color-alt);
}

.upload-work__uploader--icon {
  width: 56.25%;
  aspect-ratio: 1;
}

.upload-work__screenshot-toolbar {
  width: 100%;
  margin-bottom: 12px;
}

.upload-work__screenshot-grid {
  display: grid;
  width: 100%;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
  gap: 12px;
}

.upload-work__screenshot-item {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--ds-card-border-color-default);
  border-radius: 8px;
  background-color: var(--ds-layer-bg-color-alt);
}

.upload-work__screenshot-item img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.upload-work__screenshot-index {
  position: absolute;
  bottom: 8px;
  left: 8px;
  display: flex;
  width: 24px;
  height: 24px;
  box-sizing: border-box;
  align-items: center;
  justify-content: center;
  color: var(--ds-text-on-accent-color-primary);
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
  text-align: center;
  font-variant-numeric: tabular-nums;
  border-radius: 50%;
  background: var(--ds-control-on-image-fill-color-default);
}

.upload-work__screenshot-actions {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  gap: 6px;
  opacity: 0;
  transition: opacity 250ms ease;
}

.upload-work__screenshot-item:hover .upload-work__screenshot-actions,
.upload-work__screenshot-item:focus-within .upload-work__screenshot-actions {
  opacity: 1;
}

.upload-work__screenshot-control {
  display: grid;
}

.upload-work__screenshot-control:hover {
  background: var(--ds-control-on-image-fill-color-secondary);
}

.upload-work__screenshot-drag-handle {
  cursor: grab;
}

.upload-work__screenshot-drag-handle:active {
  cursor: grabbing;
}

.upload-work__screenshot-add {
  display: flex;
  align-items: center;
  justify-content: center;
}

.upload-work__screenshot-ghost {
  opacity: 0.4;
}

.upload-work__uploader img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.upload-work__uploader-body {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.upload-work__uploader-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: white;
  background: rgb(0 0 0 / 55%);
  opacity: 0;
  transition: opacity 160ms ease;
}

.upload-work__uploader:hover .upload-work__uploader-overlay,
.upload-work__uploader:focus-visible .upload-work__uploader-overlay {
  opacity: 1;
}

.upload-work__uploader:focus-visible {
  outline: 2px solid var(--el-color-primary);
  outline-offset: 2px;
}

.upload-work__file-input {
  display: none;
}

.upload-work__cropper-stage {
  width: 100%;
  height: min(60vh, 560px);
  min-height: 260px;
  overflow: hidden;
  background: var(--el-fill-color-dark);
}

.upload-work__recrop-notice {
  display: block;
  margin-bottom: 12px;
}

.upload-work__terms-content {
  max-height: min(60vh, 560px);
  overflow: auto;
  white-space: pre-wrap;
  font: inherit;
}

.upload-work__cropper {
  width: 100%;
  height: 100%;
}

.upload-work__pricing-form :deep(.el-form-item__content) {
  width: 100%;
  display: block;
}

.upload-work__pricing-regions {
  row-gap: 12px;
}

.upload-work__pricing-card {
  height: 100%;
}

.upload-work__international-pricing {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

.upload-work__international-pricing .el-input-number {
  width: 100%;
}

.upload-work__zip-card {
  width: 100%;
}

.upload-work__zip-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}

.upload-work__zip-card-content {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 8px;
}

.upload-work__zip-card-icon {
  height: 100%;
}
</style>
