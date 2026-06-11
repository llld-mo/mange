<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { use_auth_store } from '@/stores/auth_store'

const route = useRoute()
const router = useRouter()
const auth_store = use_auth_store()

const active_path = computed(() => (route.path === '/' ? '/landmarks' : route.path))

/**
 * 路由跳转
 * @param path 路由路径
 */
const go_route = (path: string) => {
  if (path === route.path) return
  router.push(path)
}
</script>

<template>
  <div class="side_menu_root">
    <div class="side_menu_title">地标管理系统</div>
    <el-menu :default-active="active_path" class="side_menu_el" @select="go_route">
      <el-menu-item index="/landmarks">地标管理</el-menu-item>
      <el-menu-item index="/visualization">地标可视化</el-menu-item>
      <el-menu-item v-if="auth_store.is_logged_in" index="/users">用户管理</el-menu-item>
    </el-menu>
  </div>
</template>

<style scoped lang="scss">
.side_menu_root {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.side_menu_title {
  height: 3.5rem;
  display: flex;
  align-items: center;
  padding: 0 1rem;
  font-weight: 700;
  font-size: 1.05rem;
  border-bottom: 1px solid var(--el-border-color);
}

.side_menu_el {
  border-right: none;
  flex: 1;
}
</style>

