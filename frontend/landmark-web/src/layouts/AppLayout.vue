<script setup lang="ts">
import SideMenu from '@/components/SideMenu.vue'
import TopBar from '@/components/TopBar.vue'
import LoginDialog from '@/components/LoginDialog.vue'
</script>

<template>
  <el-container class="app_layout_root">
    <el-aside class="app_layout_aside">
      <SideMenu />
    </el-aside>
    <el-container class="app_layout_right">
      <el-header class="app_layout_header">
        <TopBar />
      </el-header>
      <el-main class="app_layout_main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
  <LoginDialog />
</template>

<style scoped lang="scss">
.app_layout_root {
  height: 100vh;
  width: 100%;
}

.app_layout_aside {
  width: 14rem;
  border-right: 1px solid var(--el-border-color);
  background: var(--el-bg-color);
}

.app_layout_right {
  min-width: 0;
}

.app_layout_header {
  height: 3.5rem;
  display: flex;
  align-items: center;
  padding: 0 1rem;
  border-bottom: 1px solid var(--el-border-color);
  background: var(--el-bg-color);
}

.app_layout_main {
  padding: 1rem;
  background: var(--el-fill-color-light);
}

@media (max-width: 900px) {
  .app_layout_aside {
    width: 11rem;
  }
  .app_layout_main {
    padding: 0.75rem;
  }
}
</style>

