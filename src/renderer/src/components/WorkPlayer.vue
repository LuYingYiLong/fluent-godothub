<script setup lang="ts">
import { getWorkPlaySession, sendWorkPlayHeartbeat, WorkPlayError } from '@renderer/api/godothub'
import { ElSpace, ElText, ElButton, ElTooltip } from 'element-plus'
import { MaximizeIcon, MinimizeIcon, RefreshCwIcon, XIcon } from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

interface Props {
  workId: string
  canonicalPath: string
  title: string
  freeOnly?: boolean
  viewerId?: string | null
}

const props = withDefaults(defineProps<Props>(), { freeOnly: true, viewerId: null })
const emit = defineEmits<{ exit: []; restart: [] }>()
const { t } = useI18n()

const playerElement = ref<HTMLElement | null>(null)
const toolbarElement = ref<HTMLElement | null>(null)
const playUrl = ref<string>('')
const playSessionId = ref<string>('')
const isStarting = ref<boolean>(true)
const isFrameLoading = ref<boolean>(true)
const loadFailed = ref<boolean>(false)
const loadErrorMessage = ref('')
const isFullscreen = ref<boolean>(false)
const isToolbarVisible = ref<boolean>(true)

const isLoading = computed(
  () => isStarting.value || (playUrl.value.length > 0 && isFrameLoading.value)
)

const frameLoadTimeoutMs = 30_000
let heartbeatTimer: number | null = null
let frameLoadTimer: number | null = null
let toolbarHideTimer: number | null = null
let requestId = 0
let isUnmounted = false

function stopHeartbeat(): void {
  if (heartbeatTimer !== null) {
    window.clearInterval(heartbeatTimer)
    heartbeatTimer = null
  }
}

function clearFrameLoadTimer(): void {
  if (frameLoadTimer !== null) {
    window.clearTimeout(frameLoadTimer)
    frameLoadTimer = null
  }
}

function clearToolbarHideTimer(): void {
  if (toolbarHideTimer !== null) {
    window.clearTimeout(toolbarHideTimer)
    toolbarHideTimer = null
  }
}

function showToolbar(): void {
  clearToolbarHideTimer()
  isToolbarVisible.value = true
}

function scheduleToolbarHide(): void {
  clearToolbarHideTimer()
  if (!isFullscreen.value) return

  toolbarHideTimer = window.setTimeout(() => {
    toolbarHideTimer = null
    if (
      toolbarElement.value?.matches(':hover') ||
      toolbarElement.value?.querySelector(':focus-visible')
    )
      return

    isToolbarVisible.value = false
  }, 3_000)
}

function onToolbarFocusOut(event: FocusEvent): void {
  if (event.relatedTarget instanceof Node && toolbarElement.value?.contains(event.relatedTarget)) {
    return
  }
  scheduleToolbarHide()
}

async function sendHeartbeat(
  sessionId: string | undefined,
  currentRequestId: number
): Promise<void> {
  if (!sessionId) return
  try {
    await sendWorkPlayHeartbeat(props.workId, sessionId)
  } catch (error) {
    if (!isUnmounted && currentRequestId === requestId) {
      console.warn('Failed to renew the online play session', error)
    }
  }
}

async function startPlayback(): Promise<void> {
  const currentRequestId = ++requestId
  stopHeartbeat()
  clearFrameLoadTimer()
  playUrl.value = ''
  playSessionId.value = ''
  isStarting.value = true
  isFrameLoading.value = true
  loadFailed.value = false
  loadErrorMessage.value = ''

  try {
    const session = await getWorkPlaySession(props.canonicalPath, {
      freeOnly: props.freeOnly,
      expectedWorkId: props.workId,
      expectedViewerId: props.viewerId
    })
    if (isUnmounted || currentRequestId !== requestId) return

    playUrl.value = session.play_url
    playSessionId.value = session.play_session_id ?? ''
    isStarting.value = false
    frameLoadTimer = window.setTimeout(() => {
      frameLoadTimer = null
      if (isUnmounted || currentRequestId !== requestId || !isFrameLoading.value) return

      console.warn('The online game iframe did not finish loading before the timeout')
      stopHeartbeat()
      playUrl.value = ''
      playSessionId.value = ''
      isFrameLoading.value = false
      loadFailed.value = true
    }, frameLoadTimeoutMs)

    if (session.play_session_id) {
      void sendHeartbeat(session.play_session_id, currentRequestId)
      heartbeatTimer = window.setInterval(
        () => void sendHeartbeat(session.play_session_id, currentRequestId),
        (session.heartbeat_interval_seconds ?? 30) * 1000
      )
    }
  } catch (error) {
    if (isUnmounted || currentRequestId !== requestId) return

    loadErrorMessage.value =
      error instanceof WorkPlayError
        ? error.response.message || t(`workDetails.launch.errors.${error.response.code}`)
        : t('workDetails.player.loadFailed')
    console.warn(
      'Failed to start online play',
      error instanceof WorkPlayError ? error.response.code : 'request_failed'
    )
    isStarting.value = false
    isFrameLoading.value = false
    loadFailed.value = true
  }
}

function onFrameLoaded(): void {
  clearFrameLoadTimer()
  isFrameLoading.value = false
  loadFailed.value = false
}

async function toggleFullscreen(): Promise<void> {
  const player = playerElement.value
  if (!player) return

  try {
    if (document.fullscreenElement === player) {
      await document.exitFullscreen()
    } else if (!document.fullscreenElement) {
      await player.requestFullscreen()
    }
  } catch (error) {
    console.warn('Could not toggle online play fullscreen', error)
  }
}

function onFullscreenChange(): void {
  isFullscreen.value = document.fullscreenElement === playerElement.value
  showToolbar()
  if (isFullscreen.value) scheduleToolbarHide()
}

function exitPlayer(): void {
  emit('exit')
}

onMounted(() => {
  document.addEventListener('fullscreenchange', onFullscreenChange)
  void startPlayback()
})

onBeforeUnmount(() => {
  isUnmounted = true
  requestId += 1
  stopHeartbeat()
  clearFrameLoadTimer()
  clearToolbarHideTimer()
  document.removeEventListener('fullscreenchange', onFullscreenChange)

  if (document.fullscreenElement === playerElement.value) {
    void document.exitFullscreen().catch((error: unknown) => {
      console.warn('Could not exit online play fullscreen', error)
    })
  }
})
</script>

<template>
  <section ref="playerElement" class="work-player" :aria-label="title">
    <div
      v-if="isFullscreen"
      class="work-player-toolbar-trigger"
      aria-hidden="true"
      @pointerenter="showToolbar"
      @pointerleave="scheduleToolbarHide"
    />
    <header
      ref="toolbarElement"
      class="work-player-toolbar"
      :class="{ 'work-player-toolbar-hidden': isFullscreen && !isToolbarVisible }"
      :inert="isFullscreen && !isToolbarVisible"
      @pointerenter="showToolbar"
      @pointerleave="scheduleToolbarHide"
      @focusin="showToolbar"
      @focusout="onToolbarFocusOut"
    >
      <ElText size="large" tag="b">{{ title }}</ElText>

      <ElSpace>
        <ElTooltip :content="$t('workDetails.player.reconnect')">
          <ElButton
            class="work-player-action"
            circle
            size="large"
            text
            :disabled="isStarting"
            @click="emit('restart')"
          >
            <template #icon><RefreshCwIcon /></template>
          </ElButton>
        </ElTooltip>
        <ElTooltip
          :content="
            isFullscreen
              ? $t('workDetails.player.exitFullscreen')
              : $t('workDetails.player.fullscreen')
          "
        >
          <ElButton class="work-player-action" circle size="large" text @click="toggleFullscreen">
            <template #icon>
              <MinimizeIcon v-if="isFullscreen" />
              <MaximizeIcon v-else />
            </template>
          </ElButton>
        </ElTooltip>
        <ElTooltip :content="$t('workDetails.player.exit')">
          <ElButton class="work-player-action" circle size="large" text @click="exitPlayer">
            <template #icon>
              <XIcon />
            </template>
          </ElButton>
        </ElTooltip>
      </ElSpace>
    </header>

    <div class="work-player-viewport">
      <iframe
        v-if="playUrl"
        :key="playSessionId"
        class="work-player-frame"
        :src="playUrl"
        :title="title"
        allow="autoplay; fullscreen; gamepad"
        sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock"
        @load="onFrameLoaded"
      />

      <div v-if="isLoading" class="work-player-state" role="status" aria-live="polite">
        <ElText>{{ t('workDetails.player.loading') }}</ElText>
      </div>

      <div v-else-if="loadFailed" class="work-player-state" role="alert">
        <ElText>{{ loadErrorMessage || t('workDetails.player.loadFailed') }}</ElText>
        <ElButton type="primary" @click="emit('restart')">
          {{ t('workDetails.player.retry') }}
        </ElButton>
      </div>
    </div>
  </section>
</template>

<style scoped>
.work-player {
  position: relative;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  width: 100%;
  aspect-ratio: 16 / 9;
  min-height: 320px;
  overflow: hidden;
  border: 1px solid var(--ds-control-border-color-default);
  border-radius: 8px;
  background: var(--ds-layer-bg-color-default);
}

.work-player:fullscreen {
  grid-template-rows: minmax(0, 1fr);
  width: 100vw;
  height: 100vh;
  min-height: 0;
  aspect-ratio: auto;
  border: 0;
  border-radius: 0;
}

.work-player-toolbar {
  display: flex;
  min-width: 0;
  min-height: 44px;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 8px 4px 12px;
  background: var(--ds-control-fill-default-color);
}

.work-player:fullscreen .work-player-toolbar {
  position: absolute;
  inset: 0 0 auto;
  z-index: 3;
  transform: translateY(0);
  transition:
    transform 220ms ease-out,
    visibility 220ms;
  box-shadow: 0 2px 12px rgb(0 0 0 / 20%);
}

.work-player:fullscreen .work-player-toolbar-hidden {
  visibility: hidden;
  pointer-events: none;
  transform: translateY(-100%);
}

/* 跨域 iframe 的鼠标事件不会冒泡，用顶部感应区唤出工具栏 */
.work-player-toolbar-trigger {
  position: absolute;
  inset: 0 0 auto;
  z-index: 2;
  height: 8px;
}

@media (prefers-reduced-motion: reduce) {
  .work-player:fullscreen .work-player-toolbar {
    transition: none;
  }
}

.work-player-action {
  min-width: 36px;
  min-height: 36px;
}

.work-player-viewport {
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: #000;
}

.work-player-frame {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  background: #000;
}

.work-player-state {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 12px;
  padding: 24px;
  color: #fff;
  background: rgb(0 0 0 / 78%);
  text-align: center;
}

@media (max-width: 720px) {
  .work-player {
    min-height: 240px;
  }
}
</style>
