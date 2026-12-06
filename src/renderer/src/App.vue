<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, ref, shallowReactive } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import {
  MenuFlyout,
  NavigationView,
  PersonPicture,
  ToolTipService,
  TitleBar,
  xamlNameScopeKey,
  xamlScopeKey
} from 'winuionweb'
import icon from './assets/icon.png'
import { getGodothubAuthorImageUrl } from './utils/utils'
import { useI18n } from 'vue-i18n'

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

const navigationMenuItems = computed<NavigationMenuItem[]>(() => [
  { Tag: 'home', Icon: 'Home', Content: t('app.navigation.home') }
])

function findNavigationItem(items: NavigationMenuItem[], tag: string): NavigationMenuItem | null {
  for (const item of items) {
    if (item.Tag === tag) return item

    const child = findNavigationItem(item.MenuItems ?? [], tag)
    if (child) return child
  }

  return null
}

const selectedNavigationItem = computed<NavigationMenuItem | string | null>(() => {
  const tag = typeof route.name === 'string' ? route.name : ''
  if (tag === 'settings') return 'settings'
  return findNavigationItem(navigationMenuItems.value, tag)
})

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
  <template v-if="!isLoginPage">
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
  <ToolTipService />
</template>

<style scoped>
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
