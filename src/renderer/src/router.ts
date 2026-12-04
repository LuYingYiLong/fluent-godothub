import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import Center from './pages/Center.vue'
import PlaceholderPage from './pages/PlaceholderPage.vue'
import WorkDetails from './pages/WorkDetails.vue'
import Login from './views/login/Index.vue'

const placeholderRoute = (
  path: string,
  name: string,
  title: string,
  description: string
): RouteRecordRaw => ({
  path,
  name,
  component: PlaceholderPage,
  props: { title, description }
})

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: { name: 'games' } },
  placeholderRoute('/home', 'home', '首页', 'GodotHub 游戏内容与资源的统一入口'),
  { path: '/games', name: 'games', component: Center },
  {
    path: '/:userIdentifier/:slug',
    name: 'work-details',
    component: WorkDetails
  },
  placeholderRoute('/popular', 'popular', '热门游戏', '热门游戏列表将在这里展示'),
  placeholderRoute('/software', 'software', '软件', '软件资源列表将在这里展示'),
  placeholderRoute('/plugins', 'plugins', '插件', '插件资源列表将在这里展示'),
  placeholderRoute('/assets', 'assets', '素材与模板', '素材与模板资源将在这里展示'),
  placeholderRoute('/favorites', 'favorites', '收藏', '你收藏的内容将在这里展示'),
  placeholderRoute('/installed', 'installed', '已安装', '本地已安装的内容将在这里展示'),
  placeholderRoute('/downloads', 'downloads', '下载', '下载任务与下载记录将在这里展示'),
  placeholderRoute('/settings', 'settings', '设置', '应用设置将在这里展示'),
  { path: '/login', name: 'login', component: Login, meta: { requiresAuth: false } },
  { path: '/:pathMatch(.*)*', redirect: { name: 'games' } }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

router.beforeEach(async (to) => {
  const authStatus = await window.api.auth.getStatus()

  if (to.name === 'login') {
    return authStatus.isAuthenticated ? { name: 'games' } : true
  }

  if (!authStatus.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  return true
})

export default router
