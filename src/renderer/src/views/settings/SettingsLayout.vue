<script setup lang="ts">
import { ElBreadcrumb, ElBreadcrumbItem, ElScrollbar } from 'element-plus'
import { computed, onBeforeUnmount, ref } from 'vue'
import {
  RouterView,
  useRoute,
  useRouter,
  type RouteLocationMatched,
  type RouteLocationRaw
} from 'vue-router'
import { useI18n } from 'vue-i18n'
import type { ScrollbarInstance } from 'element-plus'

interface SettingsRouteMeta {
  titleKey?: string
  breadcrumb?: boolean
}

interface BreadcrumbItem {
  label: string
  to?: RouteLocationRaw
}

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const scrollbarRef = ref<ScrollbarInstance>()
const transitionName = ref('settings-forward')
let previousHistoryPosition = Number(router.options.history.state.position ?? 0)

const removeAfterEach = router.afterEach((to, from, failure) => {
  if (failure) return
  const position = Number(router.options.history.state.position ?? 0)
  if (to.matched[0]?.path === '/settings' && from.matched[0]?.path === '/settings') {
    const toDepth = to.path.split('/').filter(Boolean).length
    const fromDepth = from.path.split('/').filter(Boolean).length
    // 面包屑返回也可能是 push；优先按层级，其次按历史位置判断方向
    const backwards =
      toDepth < fromDepth || (toDepth === fromDepth && position < previousHistoryPosition)
    transitionName.value = backwards ? 'settings-back' : 'settings-forward'
  }
  previousHistoryPosition = position
})

onBeforeUnmount(removeAfterEach)

function resetScroll(): void {
  scrollbarRef.value?.setScrollTop(0)
}

function targetOf(record: RouteLocationMatched): RouteLocationRaw {
  // 有具名路由时带上当前 params，没名字的布局记录回退到完整路径
  if (record.name) return { name: record.name, params: route.params }
  return { path: record.path }
}

const breadcrumbs = computed<BreadcrumbItem[]>(() => {
  // 直接读 matched
  const records = route.matched.filter((record) => {
    const meta = record.meta as SettingsRouteMeta
    return Boolean(meta.titleKey) && meta.breadcrumb !== false
  })

  return records.map((record, index) => {
    const meta = record.meta as SettingsRouteMeta
    return {
      label: t(meta.titleKey ?? ''),
      to: index === records.length - 1 ? undefined : targetOf(record)
    }
  })
})
</script>

<template>
  <div class="settings-layout">
    <ElBreadcrumb
      v-if="breadcrumbs.length"
      class="settings-layout__breadcrumb"
      :aria-label="t('settings.breadcrumb')"
    >
      <ElBreadcrumbItem v-for="(item, index) in breadcrumbs" :key="index" :to="item.to">
        {{ item.label }}
      </ElBreadcrumbItem>
    </ElBreadcrumb>

    <ElScrollbar ref="scrollbarRef" mask="top" class="settings-layout__body">
      <div class="settings-layout__content">
        <RouterView v-slot="{ Component, route: childRoute }">
          <Transition :name="transitionName" mode="out-in" @before-enter="resetScroll">
            <div v-if="Component" :key="childRoute.path" class="settings-layout__page">
              <component :is="Component" />
            </div>
          </Transition>
        </RouterView>
      </div>
    </ElScrollbar>
  </div>
</template>

<style scoped>
.settings-layout {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
}

.settings-layout__breadcrumb {
  flex: 0 0 auto;
  padding: 16px 24px 0;
}

.settings-layout__body {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-height: 0;
}

.settings-layout__body > :deep(*) {
  flex: 1 1 0;
  min-height: 0;
}

.settings-layout__body :deep(.el-scrollbar__wrap) {
  overflow-x: hidden;
}

.settings-layout__content {
  min-width: 0;
  padding: 24px;
}

.settings-layout__page {
  min-width: 0;
}

.settings-forward-enter-active,
.settings-back-enter-active {
  transition:
    transform 220ms cubic-bezier(0.2, 0, 0, 1),
    opacity 220ms ease;
}

.settings-forward-leave-active,
.settings-back-leave-active {
  pointer-events: none;
  transition:
    transform 150ms ease,
    opacity 150ms ease;
}

.settings-forward-enter-from,
.settings-back-leave-to {
  transform: translateX(32px);
  opacity: 0;
}

.settings-forward-leave-to,
.settings-back-enter-from {
  transform: translateX(-32px);
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .settings-forward-enter-active,
  .settings-back-enter-active,
  .settings-forward-leave-active,
  .settings-back-leave-active {
    transition: none;
  }

  .settings-forward-enter-from,
  .settings-back-leave-to,
  .settings-forward-leave-to,
  .settings-back-enter-from {
    transform: none;
    opacity: 1;
  }
}
</style>
