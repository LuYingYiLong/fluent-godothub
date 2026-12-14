import { computed, nextTick, readonly, ref, shallowRef } from 'vue'
import type { WebPageState } from '@shared/ipc/web-page'

const activeId = ref<string | null>(null)
const state = shallowRef<WebPageState | null>(null)
const snapshot = ref<string | null>(null)
let unsubscribe: (() => void) | undefined
let unsubscribeSnapshot: (() => void) | undefined
let overlayTransition = 0
let snapshotRevision = 0
let overlayOpen = false

function initialize(): void {
  unsubscribe ??= window.api.webPage.onStateChanged((next) => {
    if (next.id === activeId.value) state.value = next
  })
  unsubscribeSnapshot ??= window.api.webPage.onSnapshotChanged(({ id, dataUrl }) => {
    if (id !== activeId.value) return
    if (!dataUrl) {
      snapshotRevision += 1
      snapshot.value = null
      return
    }
    const revision = snapshotRevision
    const image = new Image()
    image.src = dataUrl
    void image.decode().then(async () => {
      if (activeId.value !== id || revision !== snapshotRevision) return
      snapshot.value = dataUrl
      await nextTick()
      if (activeId.value !== id || revision !== snapshotRevision) return
      await window.api.webPage.setVisible(id, false).catch(() => undefined)
      if (activeId.value !== id || revision !== snapshotRevision) {
        await window.api.webPage.setVisible(id, true).catch(() => undefined)
      }
    }).catch(() => undefined)
  })
}

function activate(id: string): void {
  initialize()
  overlayTransition += 1
  snapshotRevision += 1
  overlayOpen = false
  activeId.value = id
  state.value = null
  snapshot.value = null
}

function deactivate(id: string): void {
  if (activeId.value !== id) return
  overlayTransition += 1
  snapshotRevision += 1
  overlayOpen = false
  activeId.value = null
  state.value = null
  snapshot.value = null
}

async function freezeForOverlay(): Promise<boolean> {
  const id = activeId.value
  if (!id || state.value?.status !== 'ready') return false
  overlayOpen = true
  const transition = ++overlayTransition
  const revision = snapshotRevision

  try {
    const imageUrl = snapshot.value ?? await window.api.webPage.capture(id)
    if (!imageUrl || activeId.value !== id || transition !== overlayTransition) return false

    const image = new Image()
    image.src = imageUrl
    await image.decode()
    if (
      activeId.value !== id ||
      transition !== overlayTransition ||
      (revision !== snapshotRevision && snapshot.value !== imageUrl)
    ) return false
    if (snapshot.value !== imageUrl) snapshot.value = imageUrl
    await nextTick()

    await window.api.webPage.setVisible(id, false)
    if (
      activeId.value !== id ||
      transition !== overlayTransition ||
      revision !== snapshotRevision
    ) {
      await window.api.webPage.setVisible(id, true)
      return false
    }
    return true
  } catch {
    if (transition === overlayTransition) snapshot.value = null
    return false
  }
}

async function resumeAfterOverlay(): Promise<void> {
  const id = activeId.value
  const transition = ++overlayTransition
  overlayOpen = false
  snapshotRevision += 1
  if (!id) {
    snapshot.value = null
    return
  }
  await window.api.webPage.setVisible(id, true).catch(() => undefined)
  if (activeId.value === id && transition === overlayTransition) snapshot.value = null
}

async function resumeFromSnapshot(): Promise<void> {
  const id = activeId.value
  if (!id || overlayOpen || !snapshot.value) return
  const transition = ++overlayTransition
  snapshotRevision += 1
  await window.api.webPage.setVisible(id, true).catch(() => undefined)
  if (activeId.value === id && transition === overlayTransition && !overlayOpen) {
    snapshot.value = null
  }
}

async function goBack(): Promise<boolean> {
  const id = activeId.value
  if (!id) return false
  return window.api.webPage.goBack(id)
}

const controller = {
  state: readonly(state),
  snapshot: readonly(snapshot),
  canGoBack: computed(() => state.value?.canGoBack ?? false),
  initialize,
  activate,
  deactivate,
  freezeForOverlay,
  resumeAfterOverlay,
  resumeFromSnapshot,
  goBack
}

export function useWebPage(): typeof controller {
  return controller
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    unsubscribe?.()
    unsubscribeSnapshot?.()
  })
}
