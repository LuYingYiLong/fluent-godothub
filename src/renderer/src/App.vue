<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import { NavigationView, TitleBar } from 'winuionweb'
import icon from './assets/icon.png'

interface NavigationMenuItem {
  Tag: string
  Content: string
  Icon?: string
  SelectsOnInvoked?: boolean
  MenuItems?: NavigationMenuItem[]
}

interface NavigationItemInvokedEvent {
  InvokedItemContainer?: NavigationMenuItem | null
}

const router = useRouter()
const route = useRoute()
const isLoginPage = computed(() => route.name === 'login')
const isPaneOpen = ref<boolean>(true)
const canGoBack = ref<boolean>(Boolean(router.options.history.state.back))
const userInitials = ref('')

const navigationMenuItems: NavigationMenuItem[] = [
  { Tag: 'home', Icon: 'Home', Content: '首页' },
  {
    Tag: 'discover',
    Icon: 'Find',
    Content: '发现',
    SelectsOnInvoked: false,
    MenuItems: [
      { Tag: 'games', Content: '最新游戏' },
      { Tag: 'popular', Content: '热门游戏' },
      { Tag: 'software', Content: '软件' },
      { Tag: 'plugins', Content: '插件' },
      { Tag: 'assets', Content: '素材与模板' }
    ]
  },
  {
    Tag: 'library',
    Icon: 'Library',
    Content: '我的库',
    SelectsOnInvoked: false,
    MenuItems: [
      { Tag: 'favorites', Content: '收藏' },
      { Tag: 'installed', Content: '已安装' }
    ]
  },
  { Tag: 'downloads', Icon: 'Download', Content: '下载' }
]

function findNavigationItem(items: NavigationMenuItem[], tag: string): NavigationMenuItem | null {
  for (const item of items) {
    if (item.Tag === tag) return item

    const child = findNavigationItem(item.MenuItems ?? [], tag)
    if (child) return child
  }

  return null
}

const selectedNavigationItem = computed<NavigationMenuItem | null>(() => {
  const tag = typeof route.name === 'string' ? route.name : 'games'
  return findNavigationItem(navigationMenuItems, tag) ?? navigationMenuItems[0] ?? null
})

function toggleNavigationPane(): void {
  isPaneOpen.value = !isPaneOpen.value
}

function onNavigationItemInvoked(args: NavigationItemInvokedEvent): void {
  const item = args.InvokedItemContainer
  if (!item || item.SelectsOnInvoked === false) return

  void router.push({ name: item.Tag })
}

function onBackRequested(): void {
  if (canGoBack.value) router.back()
}

function syncCanGoBack(): void {
  canGoBack.value = Boolean(router.options.history.state.back)
}

async function refreshUserInitials(): Promise<void> {
  try {
    const status = await window.api.auth.getStatus()
    userInitials.value = status.user?.name.slice(0, 2) ?? ''
  } catch {
    userInitials.value = ''
  }
}

const removeAfterEach = router.afterEach(() => {
  syncCanGoBack()
  void refreshUserInitials()
})
syncCanGoBack()
void refreshUserInitials()
onBeforeUnmount(removeAfterEach)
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
        <PersonPicture Width="30" Height="30" :initials="userInitials" class="avator" />
      </TitleBar.RightHeader>
    </TitleBar>

    <NavigationView
      v-model:IsPaneOpen="isPaneOpen"
      class="app-navigation"
      :SelectedItem="selectedNavigationItem"
      :MenuItems="navigationMenuItems"
      PaneDisplayMode="Left"
      IsBackButtonVisible="Collapsed"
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
</template>

<style scoped>
.app-titlebar {
  flex: 0 0 auto;
}

.app-navigation {
  flex: 1 1 0;
  min-height: 0;
}

.page-enter-active,
.page-leave-active {
  transition: opacity 120ms ease;
}

.page-enter-from,
.page-leave-to {
  opacity: 0;
}

.avator {
  margin-right: 128px;
}
</style>
