import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import Home from './views/Home.vue'
import WorkDetails from './views/WorkDetails.vue'
import Login from './views/login/Index.vue'
import Profile from './views/account/Profile.vue'
import PageNotFound from './views/PageNotFound.vue'
import EngineDownloads from './views/EngineDownloads.vue'
import SettingsIndex from './views/settings/Index.vue'
import SettingsLayout from './views/settings/SettingsLayout.vue'
import Downloads from './views/Downloads.vue'
import AccountProfile from './views/settings/account/Profile.vue'
import AccountSecurity from './views/settings/account/AccountSecurity.vue'
import ShippingAddresses from './views/settings/account/ShippingAddresses.vue'
import SystemMessages from './views/SystemMessages.vue'
import WebPage from './views/WebPage.vue'
import { godotHubPageUrlSchema } from '@shared/ipc/web-page'
import Tasks from './views/Tasks.vue'
import CommunityMap from './views/CommunityMap.vue'
import UploadWork from './views/UploadWork.vue'
import Wallet from './views/account/Wallet.vue'
import ApiKeys from './views/settings/account/ApiKeys.vue'
import Bookmarks from './views/account/Bookmarks.vue'
import History from './views/account/History.vue'

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: { name: 'home' } },
  { path: '/home', name: 'home', component: Home },
  {
    path: '/asset/:userIdentifier/:slug',
    name: 'catalog-work-details',
    component: WorkDetails,
    meta: { workSource: 'godot' }
  },
  {
    path: '/work/:userIdentifier/:slug',
    name: 'work-details',
    component: WorkDetails,
    meta: { workSource: 'godothub' }
  },
  {
    path: '/user/:userIdentifier',
    name: 'profile',
    component: Profile
  },
  { path: '/engines', name: 'engine-downloads', component: EngineDownloads },
  { path: '/downloads', name: 'downloads', component: Downloads },
  {
    path: '/community-map',
    name: 'community-map',
    component: CommunityMap
  },
  { path: '/system-messages', name: 'system-messages', component: SystemMessages },
  {
    path: '/event',
    name: 'event',
    component: WebPage,
    props: { event: true },
    meta: { isWebPage: true }
  },
  { path: '/tasks', name: 'tasks', component: Tasks },
  {
    path: '/web',
    name: 'web-page',
    component: WebPage,
    props: (route) => ({ url: route.query.url }),
    meta: { isWebPage: true }
  },
  {
    path: '/settings',
    component: SettingsLayout,
    meta: { titleKey: 'settings.title' },
    children: [
      {
        path: '',
        name: 'settings',
        component: SettingsIndex,
        meta: { titleKey: 'settings.title', breadcrumb: false }
      },
      {
        path: 'profile',
        name: 'edit-profile',
        component: AccountProfile,
        meta: { titleKey: 'settings.account.profile.title' }
      },
      {
        path: 'account-security',
        name: 'account-security',
        component: AccountSecurity,
        meta: { titleKey: 'settings.account.accountSecurity.title' }
      },
      {
        path: 'shipping-addresses',
        name: 'shipping-addresses',
        component: ShippingAddresses,
        meta: { titleKey: 'settings.account.shippingAddresses.title' }
      },
      {
        path: 'api-keys',
        name: 'api-keys',
        component: ApiKeys,
        meta: { titleKey: 'settings.account.apiKeys.title' }
      }
    ]
  },
  { path: '/upload-work', name: 'upload-work', component: UploadWork },
  { path: '/wallet', name: 'wallet', component: Wallet },
  { path: '/history', name: 'history', component: History },
  { path: '/bookmarks', name: 'bookmarks', component: Bookmarks },
  { path: '/login', name: 'login', component: Login, meta: { requiresAuth: false } },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: PageNotFound }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

router.beforeEach(async (to) => {
  const authStatus = await window.api.auth.getStatus()

  if (to.name === 'login') {
    return authStatus.isAuthenticated ? { name: 'home' } : true
  }

  if (!authStatus.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  if (to.name === 'web-page') {
    const parsed = godotHubPageUrlSchema.safeParse(to.query.url)
    if (!parsed.success) return { name: 'home' }
    if (parsed.data !== to.query.url) {
      return { name: 'web-page', query: { ...to.query, url: parsed.data }, replace: true }
    }
  }

  return true
})

export default router
