import { computed, readonly, ref } from 'vue'
import {
  appSettingsPatchSchema,
  appSettingsSchema,
  defaultSettings,
  type AppSettings,
  type AppSettingsPatch
} from '../../../shared/settings'
import { resolveAppLanguage, resolveContentRegion } from '../../../shared/locale'

const state = ref<AppSettings>(defaultSettings)
const systemLanguages = ref([...navigator.languages])
const appLanguage = computed(() => resolveAppLanguage(state.value.language, systemLanguages.value))
const godothubLocale = computed(() =>
  resolveContentRegion(state.value.region, systemLanguages.value)
)
const isHydrated = ref(false)
const isLoading = ref(false)
const isSaving = ref(false)
const loadFailed = ref(false)
const saveFailed = ref(false)
const hasError = computed(() => loadFailed.value || saveFailed.value)
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')
const systemPrefersDark = ref(systemTheme.matches)
const isDark = computed(
  () =>
    state.value.appearance.theme === 'dark' ||
    (state.value.appearance.theme === 'system' && systemPrefersDark.value)
)

let persistedSettings = defaultSettings
let hydrationPromise: Promise<void> | null = null
let pendingSave: Promise<void> = Promise.resolve()
let latestSaveId = 0
let pendingSaveCount = 0

function applyTheme(): void {
  const root = document.documentElement
  const theme = state.value.appearance.theme

  // Element Plus 使用 dark
  root.classList.toggle('dark', isDark.value)

  // 兼容现有页面
  root.classList.toggle('theme-dark', isDark.value)
  root.classList.toggle('theme-light', !isDark.value)

  root.style.colorScheme = isDark.value ? 'dark' : 'light'

  if (theme === 'system') root.removeAttribute('data-theme')
  else root.dataset.theme = theme
}

systemTheme.addEventListener('change', (event) => {
  systemPrefersDark.value = event.matches
  if (state.value.appearance.theme === 'system') {
    applyTheme()
  }
})

async function refreshSystemLanguages(): Promise<void> {
  try {
    const preferred = await window.api.settings.getSystemLanguages()
    systemLanguages.value = preferred.length ? preferred : [...navigator.languages]
  } catch {
    systemLanguages.value = [...navigator.languages]
  }
}

function onSystemLanguageChanged(): void {
  void refreshSystemLanguages()
}

window.addEventListener('languagechange', onSystemLanguageChanged)
if (import.meta.hot) {
  import.meta.hot.dispose(() =>
    window.removeEventListener('languagechange', onSystemLanguageChanged)
  )
}

export async function hydrateSettings(): Promise<void> {
  if (isHydrated.value) return
  if (hydrationPromise) return hydrationPromise

  isLoading.value = true
  hydrationPromise = (async () => {
    try {
      const [raw] = await Promise.all([window.api.settings.get(), refreshSystemLanguages()])
      const loaded = appSettingsSchema.parse(raw)
      state.value = loaded
      persistedSettings = loaded
      loadFailed.value = false
    } catch (error) {
      console.error('Failed to load application settings', error)
      state.value = defaultSettings
      persistedSettings = defaultSettings
      loadFailed.value = true
    } finally {
      applyTheme()
      isHydrated.value = true
      isLoading.value = false
    }
  })()

  return hydrationPromise
}

export async function saveAppSettings(patch: AppSettingsPatch): Promise<void> {
  await hydrateSettings()

  const validatedPatch = appSettingsPatchSchema.parse(patch)
  const next = appSettingsSchema.parse({
    ...state.value,
    ...validatedPatch,
    appearance: { ...state.value.appearance, ...validatedPatch.appearance },
    navigation: { ...state.value.navigation, ...validatedPatch.navigation },
    downloads: { ...state.value.downloads, ...validatedPatch.downloads }
  })

  state.value = next
  applyTheme()
  saveFailed.value = false

  const saveId = ++latestSaveId
  pendingSaveCount += 1
  isSaving.value = true

  const currentSave = pendingSave
    .then(async () => {
      const saved = await window.api.settings.save(next)
      persistedSettings = saved
      loadFailed.value = false

      if (saveId === latestSaveId) {
        state.value = saved
        applyTheme()
      }
    })
    .catch((error: unknown) => {
      console.error('Failed to save application settings', error)

      if (saveId === latestSaveId) {
        state.value = persistedSettings
        applyTheme()
        saveFailed.value = true
      }

      throw error
    })
    .finally(() => {
      pendingSaveCount -= 1
      isSaving.value = pendingSaveCount > 0
    })

  pendingSave = currentSave.catch(() => undefined)
  return currentSave
}

const settingsController = {
  settings: readonly(state),
  appLanguage,
  godothubLocale,
  isDark,
  isHydrated: readonly(isHydrated),
  isLoading: readonly(isLoading),
  isSaving: readonly(isSaving),
  loadFailed: readonly(loadFailed),
  saveFailed: readonly(saveFailed),
  hasError,
  hydrateSettings,
  saveAppSettings
}

export function useAppSettings(): typeof settingsController {
  return settingsController
}
