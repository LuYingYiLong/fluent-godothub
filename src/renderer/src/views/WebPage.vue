<script setup lang="ts">
import { ElAlert, ElButton, ElSkeleton } from 'element-plus'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAppSettings } from '@renderer/composables/useAppSettings'
import { useWebPage } from '@renderer/composables/useWebPage'
import {
  getGodotHubEventUrl,
  normalizeGodotHubUrl,
  type WebPageBounds,
  type WebPageState
} from '@shared/ipc/web-page'

const props = defineProps<{ url?: string; event?: boolean }>()

const { godothubLocale, hydrateSettings } = useAppSettings()
const { t } = useI18n()
const router = useRouter()
const webPage = useWebPage()
const routeKey = router.currentRoute.value.fullPath
const targetUrl = computed(() =>
  props.event
    ? getGodotHubEventUrl(godothubLocale.value)
    : (normalizeGodotHubUrl(props.url ?? '') ?? '')
)
const host = ref<HTMLElement | null>(null)
const status = ref<WebPageState['status']>('loading')
let id = ''
let attempt = 0
let mounted = false
let disposed = false
let opening = false
let observer: ResizeObserver | undefined
let removeStateListener: (() => void) | undefined
let layoutFrame = 0

function getBounds(): WebPageBounds {
  const element = host.value!
  const rect = element.getBoundingClientRect()
  // WebContentsView 按 host 的内容区域定位，给 DOM 边框留出 1px
  const x = Math.max(0, rect.left + element.clientLeft)
  const y = Math.max(0, rect.top + element.clientTop)
  const right = rect.left + element.clientLeft + element.clientWidth
  const bottom = rect.top + element.clientTop + element.clientHeight
  return {
    x,
    y,
    width: Math.max(0, Math.min(innerWidth, right) - x),
    height: Math.max(0, Math.min(innerHeight, bottom) - y)
  }
}

function syncBounds(): void {
  cancelAnimationFrame(layoutFrame)
  layoutFrame = requestAnimationFrame(() => {
    if (!disposed && opening && host.value) {
      void window.api.webPage.setBounds(id, getBounds()).catch(() => undefined)
    }
  })
}

async function openPage(): Promise<void> {
  const currentAttempt = ++attempt
  if (id) {
    webPage.deactivate(id)
    void window.api.webPage.close(id).catch(() => undefined)
  }
  id = crypto.randomUUID()
  opening = false
  status.value = 'loading'
  await nextTick()
  // 原生视图不随 Vue 的 transform 运动，等路由进入动画结束后再测量
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  )
  const animations = host.value?.closest('.route-page')?.getAnimations() ?? []
  await Promise.all(animations.map((animation) => animation.finished.catch(() => undefined)))
  if (disposed || currentAttempt !== attempt || !host.value) return
  opening = true
  webPage.activate(id)
  try {
    await window.api.webPage.open({ id, url: targetUrl.value, bounds: getBounds() })
  } catch {
    if (!disposed && currentAttempt === attempt) status.value = 'error'
  }
}

function disposePage(): void {
  if (disposed) return
  disposed = true
  attempt += 1
  observer?.disconnect()
  removeStateListener?.()
  cancelAnimationFrame(layoutFrame)
  window.removeEventListener('resize', syncBounds)
  if (id) {
    webPage.deactivate(id)
    void window.api.webPage.close(id).catch(() => undefined)
  }
}

const removeAfterEach = router.afterEach((to, _from, failure) => {
  // 跳转成功即关闭，避免离场动画期间网页继续遮住下一页
  if (!failure && to.fullPath !== routeKey) disposePage()
})

watch(targetUrl, () => {
  if (mounted && !disposed) void openPage()
})

onMounted(async () => {
  removeStateListener = window.api.webPage.onStateChanged((state) => {
    if (!disposed && state.id === id) status.value = state.status
  })
  observer = new ResizeObserver(syncBounds)
  if (host.value) observer.observe(host.value)
  window.addEventListener('resize', syncBounds)
  await hydrateSettings()
  if (disposed) return
  mounted = true
  void openPage()
})

onBeforeUnmount(() => {
  removeAfterEach()
  disposePage()
})
</script>

<template>
  <main class="web-page">
    <div
      ref="host"
      class="web-page__host"
      :aria-label="t('webPage.title')"
      @pointerenter="webPage.resumeFromSnapshot()"
    >
      <img
        v-if="webPage.snapshot.value"
        class="web-page__snapshot"
        :src="webPage.snapshot.value"
        alt=""
        draggable="false"
      />
      <div v-if="status !== 'ready'" class="web-page__status" aria-live="polite">
        <ElSkeleton v-if="status === 'loading'" :rows="6" animated />
        <ElAlert v-else type="error" :closable="false" show-icon :title="t('webPage.loadFailed')">
          <ElButton link type="primary" @click="openPage">{{ t('webPage.retry') }}</ElButton>
        </ElAlert>
      </div>
    </div>
  </main>
</template>

<style scoped>
.web-page {
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  padding: 0 8px 8px 4px;
  overflow: hidden;
}

.web-page__host {
  position: relative;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  border: 1px solid var(--ds-card-border-color-default);
  border-radius: 8px;
  overflow: hidden;
}

.web-page__status {
  padding: 24px;
}

.web-page__snapshot {
  position: absolute;
  z-index: 1;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: fill;
  pointer-events: none;
}
</style>
