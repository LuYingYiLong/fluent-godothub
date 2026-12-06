import { computed, readonly, ref } from 'vue'
import {
  appSettingsPatchSchema,
  appSettingsSchema,
  defaultSettings,
  type AppSettings,
  type AppSettingsPatch
} from '../../../shared/settings'

const state = ref<AppSettings>(defaultSettings)
const isHydrated = ref(false)
const isLoading = ref(false)
const isSaving = ref(false)
const loadFailed = ref(false)
const saveFailed = ref(false)
const hasError = computed(() => loadFailed.value || saveFailed.value)
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')

let persistedSettings = defaultSettings
let hydrationPromise: Promise<void> | null = null
let pendingSave: Promise<void> = Promise.resolve()
let latestSaveId = 0
let pendingSaveCount = 0

function applyTheme(theme: AppSettings['appearance']['theme']): void {
  const root = document.documentElement
  const isDark = theme === 'dark' || (theme === 'system' && systemTheme.matches)

  // Element Plus 使用 dark
  root.classList.toggle('dark', isDark)

  // 兼容现有页面
  root.classList.toggle('theme-dark', isDark)
  root.classList.toggle('theme-light', !isDark)

  root.style.colorScheme = isDark ? 'dark' : 'light'

  if (theme === 'system') root.removeAttribute('data-theme')
  else root.dataset.theme = theme
}

systemTheme.addEventListener('change', () => {
  if (state.value.appearance.theme === 'system') {
    applyTheme('system')
  }
})

export async function hydrateSettings(): Promise<void> {
  if (isHydrated.value) return
  if (hydrationPromise) return hydrationPromise

  isLoading.value = true
  hydrationPromise = (async () => {
    try {
      const loaded = appSettingsSchema.parse(await window.api.settings.get())
      state.value = loaded
      persistedSettings = loaded
      loadFailed.value = false
    } catch (error) {
      console.error('Failed to load application settings', error)
      state.value = defaultSettings
      persistedSettings = defaultSettings
      loadFailed.value = true
    } finally {
      applyTheme(state.value.appearance.theme)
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
    appearance: { ...state.value.appearance, ...validatedPatch.appearance }
  })

  state.value = next
  applyTheme(next.appearance.theme)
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
        applyTheme(saved.appearance.theme)
      }
    })
    .catch((error: unknown) => {
      console.error('Failed to save application settings', error)

      if (saveId === latestSaveId) {
        state.value = persistedSettings
        applyTheme(persistedSettings.appearance.theme)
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
