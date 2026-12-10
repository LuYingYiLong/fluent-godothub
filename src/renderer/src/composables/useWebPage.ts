import { computed, readonly, ref, shallowRef } from 'vue'
import type { WebPageState } from '../../../shared/web-page'

const activeId = ref<string | null>(null)
const state = shallowRef<WebPageState | null>(null)
let unsubscribe: (() => void) | undefined

function initialize(): void {
  unsubscribe ??= window.api.webPage.onStateChanged((next) => {
    if (next.id === activeId.value) state.value = next
  })
}

function activate(id: string): void {
  initialize()
  activeId.value = id
  state.value = null
}

function deactivate(id: string): void {
  if (activeId.value !== id) return
  activeId.value = null
  state.value = null
}

async function goBack(): Promise<boolean> {
  const id = activeId.value
  if (!id) return false
  return window.api.webPage.goBack(id)
}

const controller = {
  state: readonly(state),
  canGoBack: computed(() => state.value?.canGoBack ?? false),
  initialize,
  activate,
  deactivate,
  goBack
}

export function useWebPage(): typeof controller {
  return controller
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => unsubscribe?.())
}
