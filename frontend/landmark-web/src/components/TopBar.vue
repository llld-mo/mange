<script setup lang="ts">
import { computed } from 'vue'
import { ElMessage } from 'element-plus'

import { use_auth_store } from '@/stores/auth_store'
import { use_ui_store } from '@/stores/ui_store'

const auth_store = use_auth_store()
const ui_store = use_ui_store()

const avatar_text = computed(() => {
  const name_text = auth_store.nick_name || '未登录'
  return name_text.slice(0, 1).toUpperCase()
})

/**
 * 点击用户区域：未登录弹出登录弹窗，已登录弹出下拉菜单
 */
const on_user_click = () => {
  if (!auth_store.is_logged_in) {
    ui_store.set_login_dialog_visible(true)
  }
}

/**
 * 执行退出登录
 */
const on_logout_click = async () => {
  await auth_store.logout_action()
  ElMessage.success('已退出登录')
}
</script>

<template>
  <div class="top_bar_root">
    <div class="top_bar_left">
      <div class="top_bar_logo">LM</div>
      <div class="top_bar_name">Landmark Management</div>
    </div>

    <div class="top_bar_right">
      <el-dropdown v-if="auth_store.is_logged_in" trigger="click">
        <div class="top_bar_user" @click="on_user_click">
          <el-avatar :size="32">{{ avatar_text }}</el-avatar>
          <div class="top_bar_nick">{{ auth_store.nick_name }}</div>
        </div>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item @click="on_logout_click">退出登录</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>

      <div v-else class="top_bar_user" @click="on_user_click">
        <el-avatar :size="32">{{ avatar_text }}</el-avatar>
        <div class="top_bar_nick">未登录</div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.top_bar_root {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.top_bar_left {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
}

.top_bar_logo {
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 0.6rem;
  background: var(--el-color-primary);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
}

.top_bar_name {
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.top_bar_right {
  display: flex;
  align-items: center;
}

.top_bar_user {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  user-select: none;
}

.top_bar_nick {
  max-width: 10rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>

