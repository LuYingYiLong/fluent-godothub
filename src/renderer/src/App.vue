<script setup lang="ts">
import {
  computed,
  defineComponent,
  h,
  markRaw,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  type Component as VueComponent,
  type PropType,
  type VNode
} from 'vue'
import { RouterView, useRoute, useRouter, type RouteLocationNormalizedLoaded } from 'vue-router'
import icon from './assets/icon.png'
import { getGodothubAuthorImageUrl } from './utils/utils'
import { getAuthStatus, logout, refreshUserRecord as refreshAuthUserRecord } from './api/auth'
import { useI18n } from 'vue-i18n'
import {
  ElAside,
  ElAvatar,
  ElButton,
  ElContainer,
  ElDivider,
  ElHeader,
  ElIcon,
  ElImage,
  ElMain,
  ElMenu,
  ElMenuItem,
  ElMessage,
  ElSpace,
  ElCard,
  ElBadge,
  ElDropdown,
  ElDropdownItem,
  ElDropdownMenu,
  ElDialog
} from 'element-plus'
import {
  AlignJustify,
  ArrowLeftIcon,
  BellIcon,
  CalendarFoldIcon,
  DownloadIcon,
  EarthIcon,
  FlagIcon,
  HomeIcon,
  Package2Icon,
  SettingsIcon,
  UserRoundIcon,
  LogOutIcon,
  UploadIcon,
  WalletCardsIcon,
  BookmarkIcon,
  Clock3Icon
} from 'lucide-vue-next'
import PixelPlast from './components/PixelPlast.vue'
import RoutePage from './components/RoutePage.vue'
import { useAppSettings } from './composables/useAppSettings'
import { useDownloadTasks } from './composables/useDownloadTasks'
import { useEngagementSummary } from './composables/useEngagementSummary'
import { useWebPage } from './composables/useWebPage'
import { getWebPageLocation } from './utils/navigation'

const router = useRouter()
const route = useRoute()
const { t } = useI18n()
const activeMenuIndex = computed(() => route.path)
const isLoginPage = computed(() => route.name === 'login')
const { isDark, settings, saveAppSettings } = useAppSettings()
const { unreadCount } = useDownloadTasks()
const { unreadMessages, pendingTasks } = useEngagementSummary()
const isMenuCollapsed = computed(() => settings.value.navigation.collapsed)
const asideWidth = computed(() => (isMenuCollapsed.value ? '80px' : '300px'))
const routerCanGoBack = ref<boolean>(Boolean(router.options.history.state.back))
const webPage = useWebPage()
webPage.initialize()
const canGoBack = computed(
  () => routerCanGoBack.value || (Boolean(route.meta.isWebPage) && webPage.canGoBack.value)
)
const backPending = ref(false)
const userName = ref<string>('')
const userAvatarUrl = ref<string>('')
const logoutDialogVisible = ref(false)
const logoutPending = ref(false)
const pageTransitionName = ref('page-forward')
const navigationRoutesWithoutTransition = new Set<string>()
let previousHistoryPosition = Number(router.options.history.state.position ?? 0)
let nextCacheId = 0

interface CachedRouteEntry {
  position: number
  fullPath: string
  rootPath: string
  name: string
  component: VueComponent
}

const retainedRoutes = shallowRef<CachedRouteEntry[]>([])
const currentRouteEntry = shallowRef<CachedRouteEntry | null>(null)
const retainedRouteNames = computed(() => retainedRoutes.value.map((entry) => entry.name))

function createRouteEntry(
  route: RouteLocationNormalizedLoaded,
  position: number
): CachedRouteEntry {
  const name = `RouteEntry${++nextCacheId}`
  const component = markRaw(
    defineComponent({
      name,
      props: {
        view: { type: Object as PropType<VNode>, required: true },
        route: { type: Object as PropType<RouteLocationNormalizedLoaded>, required: true }
      },
      setup(props) {
        return () => h(RoutePage, { view: props.view, route: props.route })
      }
    })
  )
  return {
    position,
    fullPath: route.fullPath,
    rootPath: route.matched[0]?.path ?? '',
    name,
    component
  }
}

function syncRouteCache(route: RouteLocationNormalizedLoaded, position: number): void {
  if (!route.matched.length) return
  const current = currentRouteEntry.value
  if (current?.position === position && current.fullPath === route.fullPath) return

  // 设置子路由共用布局，面包屑留在外层，只切换布局内部的 RouterView
  if (
    current?.rootPath === '/settings' &&
    route.matched[0]?.path === '/settings' &&
    position !== previousHistoryPosition
  ) {
    const entry = { ...current, position, fullPath: route.fullPath }
    retainedRoutes.value = [...retainedRoutes.value.slice(0, -1), entry]
    currentRouteEntry.value = entry
    return
  }

  if (position < previousHistoryPosition) {
    const index = retainedRoutes.value.findIndex(
      (entry) => entry.position === position && entry.fullPath === route.fullPath
    )
    if (index >= 0) {
      const entries = retainedRoutes.value.slice(0, index + 1)
      retainedRoutes.value = entries
      currentRouteEntry.value = entries[index]
      return
    }
  }

  const entry = createRouteEntry(route, position)
  retainedRoutes.value =
    position > previousHistoryPosition && current
      ? [...retainedRoutes.value, entry].slice(-12)
      : [entry]
  currentRouteEntry.value = entry
}

syncRouteCache(router.currentRoute.value, previousHistoryPosition)

async function toggleNavigation(): Promise<void> {
  try {
    await saveAppSettings({ navigation: { collapsed: !isMenuCollapsed.value } })
  } catch {
    ElMessage.error({ message: t('settings.messages.saveFailed'), placement: 'top-right' })
  }
}

async function onBackRequested(): Promise<void> {
  if (backPending.value || !canGoBack.value) return
  backPending.value = true
  const currentPath = route.fullPath
  try {
    if (route.meta.isWebPage && (await webPage.goBack())) return
    if (route.fullPath === currentPath && routerCanGoBack.value) router.back()
  } catch {
    if (route.fullPath === currentPath && routerCanGoBack.value) router.back()
  } finally {
    backPending.value = false
  }
}

function onNavigationSelected(path: string): void {
  const targetPath = router.resolve(path).fullPath
  navigationRoutesWithoutTransition.add(targetPath)

  void router.replace(path).finally(() => {
    navigationRoutesWithoutTransition.delete(targetPath)
  })
}

async function onProfileSelected(): Promise<void> {
  try {
    const { user } = await getAuthStatus()
    if (!user) return

    await router.replace({ name: 'profile', params: { userIdentifier: String(user.numberId) } })
  } catch (error) {
    console.error('Failed to open the profile page', error)
  }
}

function onWalletSelected(): void {
  void router.replace({ name: 'wallet' })
}

function onHistorySelected(): void {
  void router.replace({ name: 'history' })
}

function onBookmarksSelected(): void {
  void router.replace({ name: 'bookmarks' })
}

function onUploadWorkSelected(): void {
  void router.replace({ name: 'upload-work' })
}

function onLogoutSelected(): void {
  if (!logoutPending.value) logoutDialogVisible.value = true
}

function onAccountMenuVisibilityChange(visible: boolean): void {
  if (!route.meta.isWebPage) return
  if (visible) void webPage.freezeForOverlay()
  else void webPage.resumeAfterOverlay()
}

async function confirmLogout(): Promise<void> {
  if (logoutPending.value) return
  logoutPending.value = true
  try {
    await logout()
    logoutDialogVisible.value = false
  } catch (error) {
    console.error('Failed to log out', error)
    ElMessage.error({ message: t('app.logout.failed'), placement: 'top-right' })
  } finally {
    logoutPending.value = false
  }
}

function syncCanGoBack(): void {
  routerCanGoBack.value = Boolean(router.options.history.state.back)
}

async function refreshUserRecord(): Promise<void> {
  if (isLoginPage.value) return
  try {
    const result = await refreshAuthUserRecord()
    userName.value = result.name
    userAvatarUrl.value = getGodothubAuthorImageUrl(result.id, result.avatar)
  } catch (error) {
    console.error('Failed to get user info', error)
  }
}

const removeAfterEach = router.afterEach((to, _from, failure) => {
  if (failure) return

  const historyPosition = Number(router.options.history.state.position ?? 0)
  const skipTransition = navigationRoutesWithoutTransition.delete(to.fullPath)
  pageTransitionName.value = skipTransition
    ? 'page-none'
    : historyPosition < previousHistoryPosition
      ? 'page-back'
      : 'page-forward'
  syncRouteCache(to, historyPosition)
  previousHistoryPosition = historyPosition
  syncCanGoBack()
  void refreshUserRecord()
})

syncCanGoBack()

void refreshUserRecord()

const removeOpenLinkListener = window.api.webPage.onOpenLink((url) => {
  const location = getWebPageLocation(url)
  if (location) {
    void router.push(location).catch(() => console.error('Failed to open the webpage'))
  }
})

onBeforeUnmount(() => {
  removeAfterEach()
  removeOpenLinkListener()
})
onMounted(refreshUserRecord)
</script>

<template>
  <RouterView v-if="isLoginPage" />
  <main v-else class="app-shell" :style="{ '--app-sidebar-width': asideWidth }">
    <PixelPlast
      variant="circle"
      :edge-fade="0.15"
      :intro="false"
      :color="isDark ? '#121212' : '#EBEBEB'"
      :accent-color="isDark ? '#1A1A1A' : '#E3E3E3'"
      :glow="0"
      :light-mode="!isDark"
      :pixel-size="6"
    />
    <div id="app-background-layer" class="app-background-layer" />
    <ElContainer class="app">
      <ElHeader class="titlebar">
        <ElSpace direction="horizontal" :size="6">
          <ElButton
            :disabled="!canGoBack || backPending"
            :icon="ArrowLeftIcon"
            text
            circle
            class="titlebar-btn"
            @click="onBackRequested"
          />
          <ElButton
            :icon="AlignJustify"
            :aria-label="
              t(isMenuCollapsed ? 'app.actions.expandNavigation' : 'app.actions.collapseNavigation')
            "
            :aria-expanded="!isMenuCollapsed"
            aria-controls="app-navigation"
            text
            circle
            class="titlebar-btn"
            @click="toggleNavigation"
          />
        </ElSpace>
        <ElImage :src="icon" style="width: 18px; height: 18px" fit="fill" />
      </ElHeader>
      <ElContainer class="app-content">
        <ElAside :width="asideWidth" class="app-aside" :class="{ 'is-collapsed': isMenuCollapsed }">
          <ElCard class="sidebar">
            <ElMenu
              id="app-navigation"
              :default-active="activeMenuIndex"
              :collapse="isMenuCollapsed"
              :collapse-transition="false"
              class="sidebar-menu"
              @select="onNavigationSelected"
            >
              <ElMenuItem index="/home">
                <ElIcon>
                  <HomeIcon :size="18" />
                </ElIcon>
                <template #title>{{ t('app.navigation.home') }}</template>
              </ElMenuItem>
              <ElMenuItem index="/engines">
                <ElIcon>
                  <Package2Icon :size="18" />
                </ElIcon>
                <template #title>{{ t('app.navigation.engineDownloads') }}</template>
              </ElMenuItem>
              <ElMenuItem index="/community-map">
                <ElIcon>
                  <EarthIcon :size="18" />
                </ElIcon>
                <template #title>{{ t('app.navigation.communityMap') }}</template>
              </ElMenuItem>
              <ElMenuItem index="/event">
                <ElIcon>
                  <FlagIcon :size="18" />
                </ElIcon>
                <template #title>{{ t('app.navigation.event') }}</template>
              </ElMenuItem>
              <ElMenuItem index="/tasks">
                <ElIcon>
                  <ElBadge
                    :value="pendingTasks"
                    :max="99"
                    :is-dot="pendingTasks === 0"
                    :hidden="pendingTasks === 0"
                    class="badge"
                  >
                    <CalendarFoldIcon :size="18" />
                  </ElBadge>
                </ElIcon>
                <template #title>{{ t('app.navigation.tasks') }}</template>
              </ElMenuItem>
              <ElMenuItem index="/system-messages">
                <ElIcon>
                  <ElBadge
                    :value="unreadMessages"
                    :max="99"
                    :is-dot="unreadMessages === 0"
                    :hidden="unreadMessages === 0"
                    class="badge"
                  >
                    <BellIcon :size="18" />
                  </ElBadge>
                </ElIcon>
                <template #title>{{ t('app.navigation.systemMessages') }}</template>
              </ElMenuItem>
              <ElMenuItem index="/downloads" class="bottom-menu-item">
                <ElIcon>
                  <ElBadge :hidden="unreadCount === 0" is-dot :offset="[0, 2]" class="badge">
                    <DownloadIcon :size="18" />
                  </ElBadge>
                </ElIcon>
                <template #title>{{ t('app.navigation.downloads') }}</template>
              </ElMenuItem>
              <ElMenuItem index="/settings" class="bottom-menu-item">
                <ElIcon>
                  <SettingsIcon :size="18" />
                </ElIcon>
                <template #title>{{ t('app.navigation.settings') }}</template>
              </ElMenuItem>
            </ElMenu>
            <ElDivider class="sidebar-divider" />
            <ElDropdown
              class="sidebar-profile-dropdown"
              trigger="click"
              placement="right-end"
              @visible-change="onAccountMenuVisibilityChange"
            >
              <ElButton
                :aria-label="t('app.actions.accountMenu')"
                :title="isMenuCollapsed ? userName || t('app.actions.accountMenu') : undefined"
                text
                class="sidebar-profile"
              >
                <template #icon>
                  <ElAvatar :src="userAvatarUrl" :size="24" style="min-width: 24px" />
                </template>
                <template v-if="!isMenuCollapsed" #default>
                  <span class="sidebar-profile-name">{{ userName }}</span>
                </template>
              </ElButton>
              <template #dropdown>
                <ElDropdownMenu>
                  <ElDropdownItem :icon="UserRoundIcon" @click="onProfileSelected">
                    {{ t('app.actions.profile') }}
                  </ElDropdownItem>
                  <ElDropdownItem :icon="WalletCardsIcon" @click="onWalletSelected">
                    {{ t('app.actions.wallet') }}
                  </ElDropdownItem>
                  <ElDropdownItem :icon="Clock3Icon" @click="onHistorySelected">
                    {{ t('app.actions.history') }}
                  </ElDropdownItem>
                  <ElDropdownItem :icon="BookmarkIcon" @click="onBookmarksSelected">
                    {{ t('app.actions.bookmarks') }}
                  </ElDropdownItem>
                  <ElDropdownItem :icon="UploadIcon" @click="onUploadWorkSelected">
                    {{ t('app.actions.uploadWork') }}
                  </ElDropdownItem>
                  <ElDropdownItem :icon="LogOutIcon" divided @click="onLogoutSelected">
                    {{ t('app.actions.logOut') }}
                  </ElDropdownItem>
                </ElDropdownMenu>
              </template>
            </ElDropdown>
          </ElCard>
        </ElAside>
        <ElMain class="app-main">
          <RouterView v-slot="{ Component, route: pageRoute }">
            <Transition :name="pageTransitionName" mode="out-in" appear>
              <KeepAlive :include="retainedRouteNames" :max="12">
                <component
                  :is="currentRouteEntry.component"
                  v-if="Component && currentRouteEntry"
                  :key="currentRouteEntry.name"
                  :view="Component"
                  :route="pageRoute"
                />
              </KeepAlive>
            </Transition>
          </RouterView>
        </ElMain>
      </ElContainer>
    </ElContainer>
    <ElDialog
      v-model="logoutDialogVisible"
      :title="t('app.actions.logOut')"
      width="min(420px, calc(100vw - 32px))"
      align-center
      append-to-body
      :close-on-click-modal="!logoutPending"
      :close-on-press-escape="!logoutPending"
      :show-close="!logoutPending"
    >
      <p>{{ t('app.logout.confirm') }}</p>
      <template #footer>
        <ElButton :disabled="logoutPending" @click="logoutDialogVisible = false">
          {{ t('actions.cancel') }}
        </ElButton>
        <ElButton type="danger" :loading="logoutPending" @click="confirmLogout">
          {{ t('app.actions.logOut') }}
        </ElButton>
      </template>
    </ElDialog>
  </main>
</template>

<style scoped>
:global(body) {
  margin: 0;
}

.app-shell {
  position: relative;
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  height: 100vh;
  height: 100dvh;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.app-shell :deep(.pixel-blast-container) {
  position: absolute;
  inset: 0;
  z-index: 0;
}

.app {
  position: relative;
  z-index: 2;
  background: transparent;
  pointer-events: none;
}

.sidebar-menu :deep(.el-menu-item) {
  border-radius: 4px;
  padding: 0 11px !important;
  gap: 8px;
}

/* 两种状态使用相同的图标槽和左边距，伸缩时图标不随容器中心移动 */
.sidebar-menu :deep(.el-menu-item .el-icon) {
  display: inline-flex;
  flex: 0 0 24px;
  width: 24px;
  height: 24px;
  margin: 0;
}

.sidebar-menu :deep(.el-menu-item .lucide) {
  flex-shrink: 0;
}

.badge {
  display: inline-flex;
  z-index: 1;
}

.app-aside {
  box-sizing: border-box;
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 0 8px 8px 8px;
  overflow: visible;
  transition: width 200ms ease;
}

.app-content,
.app-main {
  display: flex;
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
}

.app-main {
  position: relative;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
}

.app-background-layer {
  position: absolute;
  inset: 0;
  z-index: 1;
  overflow: hidden;
  pointer-events: none;
}

.titlebar,
.app-aside {
  pointer-events: auto;
}

.app-content,
.app-main {
  pointer-events: none;
}

.sidebar {
  --el-card-padding: 8px;

  box-sizing: border-box;
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  min-height: 0;
}

.sidebar :deep(.el-card__body) {
  box-sizing: border-box;
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

/* 菜单占用剩余高度，底部资料入口保留自身高度 */
.sidebar-menu {
  --el-menu-bg-color: transparent;
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden auto;
  border-right: 0;
}

.sidebar-menu :deep(.el-menu-item) {
  flex-shrink: 0;
}

.sidebar-menu :deep(.bottom-menu-item) {
  margin-top: auto;
}

/* 仅第一个底部菜单项吸收空白，后续项紧随其后 */
.sidebar-menu :deep(.bottom-menu-item ~ .bottom-menu-item) {
  margin-top: 0;
}

.sidebar-menu :deep(.el-menu-tooltip__trigger) {
  justify-content: flex-start;
  gap: 8px;
  padding: 0 11px;
}

.app-aside.is-collapsed .sidebar-menu {
  /* 扩大滚动视口，并用等量内边距保持菜单项和图标位置不变 */
  box-sizing: border-box;
  width: calc(100% + 16px) !important;
  margin-right: -16px;
  padding-right: 16px;
  scrollbar-width: none;
}

/* badge 可绘制到卡片右侧留白，滚动仍由 sidebar-menu 负责 */
.app-aside.is-collapsed .sidebar,
.app-aside.is-collapsed .sidebar :deep(.el-card__body) {
  overflow: visible;
}

.sidebar-divider {
  flex: 0 0 auto;
  margin: 8px 0;
}

.sidebar-profile {
  display: flex;
  flex: 0 0 auto;
  width: 100%;
  align-items: center;
  justify-content: flex-start;
  gap: 8px;
  padding: 0 11px;
}

.sidebar-profile-dropdown {
  display: block;
  flex: 0 0 auto;
  width: 100%;
}

.sidebar-profile :deep(.el-icon) {
  flex: 0 0 24px;
  width: 24px;
  height: 24px;
}

.sidebar-profile :deep(.el-icon + span) {
  min-width: 0;
  margin-left: 0;
}

.sidebar-profile-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
  .app-aside {
    transition: none;
  }
}

.titlebar {
  height: 30px;
  display: flex;
  justify-content: start;
  align-items: center;
  gap: 16px;
  padding: 4px;
  margin: 4px 0;
  -webkit-app-region: drag;
}

.titlebar-btn {
  -webkit-app-region: no-drag;
}

.app-titlebar {
  flex: 0 0 auto;
}

.app-navigation {
  flex: 1 1 0;
  min-height: 0;
}

.avatar-menu-trigger {
  display: inline-flex;
  width: 30px;
  height: 30px;
  margin: 0 100px 0 0;
  padding: 0;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  color: inherit;
  background: transparent;
  border: 0;
  border-radius: 50%;
  cursor: pointer;
  appearance: none;
  -webkit-app-region: no-drag;
}

.el-menu-item.is-active {
  background-color: var(--ds-subtle-fill-tertiary);
}

.avatar-menu-trigger:hover {
  background: var(--subtle-fill-secondary);
}

.avatar-menu-trigger:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
</style>
