import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import { ElMessage } from 'element-plus'

import LandmarkManagementPage from '@/pages/LandmarkManagementPage.vue'
import LandmarkVisualizationPage from '@/pages/LandmarkVisualizationPage.vue'
import UserManagementPage from '@/pages/UserManagementPage.vue'
import { use_auth_store } from '@/stores/auth_store'
import { use_ui_store } from '@/stores/ui_store'

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/landmarks' },
  { path: '/landmarks', name: 'Landmarks', component: LandmarkManagementPage },
  { path: '/visualization', name: 'Visualization', component: LandmarkVisualizationPage },
  { path: '/users', name: 'Users', component: UserManagementPage, meta: { requires_auth: true } },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

router.beforeEach((to) => {
  const auth_store = use_auth_store()
  const ui_store = use_ui_store()

  if (!auth_store.is_logged_in) {
    auth_store.try_restore_from_session()
  }

  if (to.meta.requires_auth && !auth_store.is_logged_in) {
    ElMessage.warning('请先登录')
    ui_store.set_login_dialog_visible(true)
    return { path: '/landmarks' }
  }

  return true
})

export default router
