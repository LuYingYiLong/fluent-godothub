<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, ref, shallowReactive } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import { MenuFlyout, xamlNameScopeKey, xamlScopeKey } from 'winuionweb'
import icon from './assets/icon.png'
import { getGodothubAuthorImageUrl } from './utils/utils'
import { useI18n } from 'vue-i18n'
import {
  ElAside,
  ElButton,
  ElContainer,
  ElHeader,
  ElImage,
  ElMain,
  ElMenu,
  ElMenuItem,
  ElSpace
} from 'element-plus'
import { AlignJustify, ArrowLeftIcon, HomeIcon, SettingsIcon } from 'lucide-vue-next'

interface NavigationMenuItem {
  Tag: string
  Content: string
  Icon?: string
  SelectsOnInvoked?: boolean
  MenuItems?: NavigationMenuItem[]
}

interface NavigationItemInvokedEvent {
  IsSettingsInvoked?: boolean
  InvokedItemContainer?: NavigationMenuItem | null
}

const router = useRouter()
const route = useRoute()
const { t } = useI18n()
const isLoginPage = computed(() => route.name === 'login')
const isPaneOpen = ref<boolean>(true)
const canGoBack = ref<boolean>(Boolean(router.options.history.state.back))
const userAvatarUrl = ref<string>('')
const userMenuRef = ref<InstanceType<typeof MenuFlyout> | null>(null)
const userMenuAnchorRef = ref<HTMLButtonElement | null>(null)

function toggleNavigationPane(): void {
  isPaneOpen.value = !isPaneOpen.value
}

function onNavigationItemInvoked(_sender: unknown, args: NavigationItemInvokedEvent): void {
  if (args.IsSettingsInvoked) {
    void router.push({ name: 'settings' })
    return
  }

  const item = args.InvokedItemContainer
  if (!item || item.SelectsOnInvoked === false) return

  void router.push({ name: item.Tag })
}

function onBackRequested(): void {
  if (canGoBack.value) router.back()
}

function openUserMenu(): void {
  const menu = userMenuRef.value
  const anchor = userMenuAnchorRef.value

  if (menu && anchor) {
    void menu.ShowAt(anchor, { Placement: 'BottomEdgeAlignedRight' })
  }
}

function onSettingsSelected(): void {
  void router.push({ name: 'settings' })
}

async function onProfileSelected(): Promise<void> {
  try {
    const { user } = await window.api.auth.getStatus()
    if (!user) return

    await router.push({ name: 'profile', params: { userIdentifier: String(user.numberId) } })
  } catch (error) {
    console.error('Failed to open the profile page', error)
  }
}

async function onLogoutSelected(): Promise<void> {
  await window.api.auth.logout()
}

provide(xamlScopeKey, { onSettingsSelected, onProfileSelected, onLogoutSelected })
provide(xamlNameScopeKey, shallowReactive({}))

function syncCanGoBack(): void {
  canGoBack.value = Boolean(router.options.history.state.back)
}

async function refreshUserRecord(): Promise<void> {
  try {
    const result = await window.api.auth.refreshUserRecord()
    userAvatarUrl.value = getGodothubAuthorImageUrl(result.id, result.avatar)
  } catch (error) {
    console.error('Failed to get user info', error)
  }
}

const removeAfterEach = router.afterEach(() => {
  syncCanGoBack()
  void refreshUserRecord()
})

syncCanGoBack()

void refreshUserRecord()

onBeforeUnmount(removeAfterEach)
onMounted(refreshUserRecord)
</script>

<template>
  <!-- <template v-if="!isLoginPage">
    <TitleBar
      class="app-titlebar"
      PreferredHeightOption="Tall"
      Title="GodotHub"
      :IsBackButtonVisible="canGoBack"
      IsPaneToggleButtonVisible="True"
      IsCaptionButtonsVisible="False"
      style="min-height: 40px"
      @back-requested="onBackRequested"
      @pane-toggle-requested="toggleNavigationPane"
    >
      <TitleBar.IconSource>
        <ImageIconSource :ImageSource="icon" />
      </TitleBar.IconSource>
      <TitleBar.RightHeader>
        <button
          ref="userMenuAnchorRef"
          class="avatar-menu-trigger"
          type="button"
          aria-haspopup="menu"
          @click="openUserMenu"
        >
          <PersonPicture Width="30" Height="30" :ProfilePicture="userAvatarUrl" />
        </button>
      </TitleBar.RightHeader>
    </TitleBar>

    <MenuFlyout ref="userMenuRef" Placement="BottomEdgeAlignedRight">
      <MenuFlyoutItem :Text="$t('app.actions.settings')" Click="onSettingsSelected" />
      <MenuFlyoutItem :Text="$t('app.actions.profile')" Click="onProfileSelected" />
      <MenuFlyoutSeparator />
      <MenuFlyoutItem :Text="$t('app.actions.logOut')" Click="onLogoutSelected" />
    </MenuFlyout>

    <NavigationView
      v-model:IsPaneOpen="isPaneOpen"
      class="app-navigation"
      :SelectedItem="selectedNavigationItem"
      :MenuItems="navigationMenuItems"
      PaneDisplayMode="Left"
      IsBackButtonVisible="Collapsed"
      IsSettingsVisible="True"
      :IsPaneToggleButtonVisible="false"
      @item-invoked="onNavigationItemInvoked"
    >
      <RouterView v-slot="{ Component, route: pageRoute }">
        <Transition name="page" mode="out-in">
          <component :is="Component" :key="pageRoute.fullPath" />
        </Transition>
      </RouterView>
    </NavigationView>
  </template>
  <RouterView v-else />
  <ToolTipService /> -->
  <main class="app-shell">
    <ElContainer class="app">
      <ElHeader class="titlebar">
        <ElSpace direction="horizontal" :size="6">
          <ElButton
            v-if="canGoBack"
            :icon="ArrowLeftIcon"
            text
            circle
            class="titlebar-btn"
            @click="onBackRequested"
          />
          <ElButton :icon="AlignJustify" text circle class="titlebar-btn" />
        </ElSpace>
        <ElImage :src="icon" style="width: 18px; height: 18px" fit="fill" />
      </ElHeader>
      <ElContainer class="app-content">
        <ElAside class="side">
          <ElMenu default-active="2" :router="true" class="sidebar">
            <ElMenuItem index="home">
              <HomeIcon :size="18" />
              <span>{{ t('app.navigation.home') }}</span>
            </ElMenuItem>
            <ElMenuItem index="settings">
              <SettingsIcon :size="18" />
              <span>{{ t('app.navigation.settings') }}</span>
            </ElMenuItem>
          </ElMenu>
        </ElAside>
        <ElMain class="app-main">
          <RouterView v-slot="{ Component, route: pageRoute }">
            <Transition name="page" mode="out-in">
              <div v-if="Component" :key="pageRoute.fullPath" class="route-page">
                <component :is="Component" />
              </div>
            </Transition>
          </RouterView>
        </ElMain>
      </ElContainer>
    </ElContainer>
  </main>
</template>

<style scoped>
.app-shell {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background-color: var(--el-bg-color-page);
}

.app {
  width: 100%;
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
}

.app :deep(.el-menu-item) {
  border-radius: 4px;
  padding: 0 6px !important;
  gap: 8px;
}

.app :deep(.el-aside) {
  padding-bottom: 16px;
}

.app-content,
.app-main {
  display: flex;
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.app-main {
  flex-direction: column;
  padding: 0;
}

.side {
  padding: 8px;
}

.sidebar {
  background-color: var(--ds-fill-default-color);
  height: 100%;
  /* box-shadow: 0px 0px 16px rgba(124, 124, 124, 0.15); */
  border-radius: 8px;
  padding: 8px;
  border: 1px solid var(--ds-card-border-default-color);
}

/* 统一提供确定的视口高度，页面内的 Height="100%" 才能形成滚动区域 */
.route-page {
  flex: 1 1 0;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}

.titlebar {
  height: 30px;
  display: flex;
  justify-content: start;
  align-items: center;
  gap: 16px;
  padding-left: 8px;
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
  background-color: var(--el-color-primary-light-9);
  font-weight: 600;
}

.avatar-menu-trigger:hover {
  background: var(--subtle-secondary, rgba(0, 0, 0, 0.08));
}

.avatar-menu-trigger:focus-visible {
  outline: 2px solid var(--accent, #0078d4);
  outline-offset: 2px;
}

.page-enter-active,
.page-leave-active {
  transition: opacity 120ms ease;
}

.page-enter-from,
.page-leave-to {
  opacity: 0;
}
</style>
