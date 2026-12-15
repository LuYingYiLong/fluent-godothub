<script setup lang="ts">
import { ElBreadcrumb, ElBreadcrumbItem } from 'element-plus'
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
import SettingsRoutePage from './SettingsRoutePage.vue'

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
const transitionName = ref('settings-page-forward')
const showSettingsPage = ref(true)
const isLeavingSettingsLayout = ref(false)
const isIncomingVisible = ref(true)
const settingsExitDuration = ref(240)
const pageScrollPositions = new Map<string, number>()
let previousHistoryPosition = Number(router.options.history.state.position ?? 0)

const removeAfterEach = router.afterEach((to, from, failure) => {
  const position = Number(router.options.history.state.position ?? 0)

  if (failure) {
    showSettingsPage.value = true
    isLeavingSettingsLayout.value = false
    isIncomingVisible.value = true
    return
  }

  if (to.matched[0]?.path === '/settings' && from.matched[0]?.path === '/settings') {
    if (to.path !== from.path) isIncomingVisible.value = false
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
  isIncomingVisible.value = true
})

onBeforeUnmount(removeAfterEach)

function beforeSettingsPageEnter(): void {
  isIncomingVisible.value = false
}

function afterSettingsPageLeave(): void {
  if (!isLeavingSettingsLayout.value) isIncomingVisible.value = true
}

function rememberScrollPosition(pageKey: string, scrollTop: number): void {
  pageScrollPositions.set(pageKey, scrollTop)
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
  <div class="settings-layout" :class="{ 'settings-layout--incoming-visible': isIncomingVisible }">
    <ElBreadcrumb
      v-if="breadcrumbs.length"
      class="settings-layout__breadcrumb"
      :aria-label="t('settings.breadcrumb')"
    >
      <ElBreadcrumbItem v-for="(item, index) in breadcrumbs" :key="index" :to="item.to">
        {{ item.label }}
      </ElBreadcrumbItem>
    </ElBreadcrumb>

    <div class="settings-layout__frame">
      <RouterView v-slot="{ Component, route: childRoute }">
        <Transition
          :name="isLeavingSettingsLayout ? 'settings-parent-exit' : transitionName"
          :duration="
            isLeavingSettingsLayout ? { enter: 0, leave: settingsExitDuration } : undefined
          "
          @before-enter="beforeSettingsPageEnter"
          @after-leave="afterSettingsPageLeave"
          @after-enter="isIncomingVisible = true"
        >
          <KeepAlive :max="8">
            <SettingsRoutePage
              v-if="Component && showSettingsPage"
              :key="childRoute.path"
              :view="Component"
              :scroll-top="pageScrollPositions.get(childRoute.path) ?? 0"
              @scroll="rememberScrollPosition(childRoute.path, $event)"
            />
          </KeepAlive>
        </Transition>
      </RouterView>
    </div>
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

.settings-layout__frame {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.settings-layout__page {
  grid-area: 1 / 1;
  min-width: 0;
  min-height: 0;
}
</style>
