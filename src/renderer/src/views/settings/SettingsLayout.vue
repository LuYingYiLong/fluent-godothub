<script setup lang="ts">
import { ElBreadcrumb, ElBreadcrumbItem, ElScrollbar } from 'element-plus'
import { computed, onActivated, onBeforeUnmount, ref } from 'vue'
import {
  onBeforeRouteLeave,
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
const transitionName = ref('settings-page-forward')
const showSettingsPage = ref(true)
const isLeavingSettingsLayout = ref(false)
const settingsExitDuration = ref(240)
let previousHistoryPosition = Number(router.options.history.state.position ?? 0)

const removeAfterEach = router.afterEach((to, from, failure) => {
  const position = Number(router.options.history.state.position ?? 0)

  if (failure) {
    showSettingsPage.value = true
    isLeavingSettingsLayout.value = false
    return
  }

  if (to.matched[0]?.path === '/settings' && from.matched[0]?.path === '/settings') {
    const toDepth = to.path.split('/').filter(Boolean).length
    const fromDepth = from.path.split('/').filter(Boolean).length
    // 面包屑返回也可能是 push；优先按层级，其次按历史位置判断方向
    const backwards =
      toDepth < fromDepth || (toDepth === fromDepth && position < previousHistoryPosition)
    transitionName.value = backwards ? 'settings-page-back' : 'settings-page-forward'
  } else if (from.matched[0]?.path === '/settings') {
    transitionName.value =
      position < previousHistoryPosition ? 'settings-page-back' : 'settings-page-forward'
  }
  previousHistoryPosition = position
})

onBeforeRouteLeave((to) => {
  if (to.matched[0]?.path !== '/settings') {
    isLeavingSettingsLayout.value = true
    settingsExitDuration.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0
      : 240
    showSettingsPage.value = false
  }
})

onActivated(() => {
  isLeavingSettingsLayout.value = false
  showSettingsPage.value = true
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
          <Transition
            :name="isLeavingSettingsLayout ? 'settings-parent-exit' : transitionName"
            :duration="
              isLeavingSettingsLayout ? { leave: settingsExitDuration } : undefined
            "
            mode="out-in"
            @before-enter="resetScroll"
          >
            <div
              v-if="Component && showSettingsPage"
              :key="childRoute.path"
              class="settings-layout__page"
            >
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
</style>
