import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import Home from './views/Home.vue'
import WorkDetails from './views/WorkDetails.vue'
import Login from './views/login/Index.vue'
import Profile from './views/Profile.vue'
import Settings from './views/Settings.vue'

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: { name: 'home' } },
  { path: '/home', name: 'home', component: Home },
  { path: '/games', name: 'games', redirect: { name: 'home' } },
  {
    path: '/asset/:userIdentifier/:slug',
    name: 'catalog-work-details',
    component: WorkDetails,
    meta: { workSource: 'godot' }
  },
  {
    path: '/:userIdentifier/:slug',
    name: 'work-details',
    component: WorkDetails,
    meta: { workSource: 'godothub' }
  },
  { path: '/:userIdentifier', name: 'profile', component: Profile },
  { path: '/popular', name: 'popular', redirect: { name: 'home' } },
  { path: '/software', name: 'software', redirect: { name: 'home' } },
  { path: '/plugins', name: 'plugins', redirect: { name: 'home' } },
  { path: '/assets', name: 'assets', redirect: { name: 'home' } },
  { path: '/favorites', name: 'favorites', redirect: { name: 'home' } },
  { path: '/installed', name: 'installed', redirect: { name: 'home' } },
  { path: '/downloads', name: 'downloads', redirect: { name: 'home' } },
  { path: '/settings', name: 'settings', component: Settings },
  { path: '/login', name: 'login', component: Login, meta: { requiresAuth: false } },
  { path: '/:pathMatch(.*)*', redirect: { name: 'home', params: {} } }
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

  return true
})

export default router
