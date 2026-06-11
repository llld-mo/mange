<script setup lang="ts">
import { onMounted } from 'vue'
import { ElMessage } from 'element-plus'

import { use_user_store } from '@/stores/user_store'
import type { User_item } from '@/types/user'

const user_store = use_user_store()

const format_time = (time_ms: number) => {
  const date_value = new Date(time_ms)
  const yyyy = date_value.getFullYear()
  const mm = String(date_value.getMonth() + 1).padStart(2, '0')
  const dd = String(date_value.getDate()).padStart(2, '0')
  const hh = String(date_value.getHours()).padStart(2, '0')
  const mi = String(date_value.getMinutes()).padStart(2, '0')
  const ss = String(date_value.getSeconds()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}`
}

const status_tag_type = (status: User_item['status']) => (status === '正常' ? 'success' : 'danger')

/**
 * 切换用户状态
 * @param row 用户数据
 */
const toggle_user_status = async (row: User_item) => {
  const next_status: User_item['status'] = row.status === '正常' ? '禁用' : '正常'
  try {
    await user_store.update_user_status_action(row.user_id, next_status)
    ElMessage.success('操作成功')
  } catch (error) {
    ElMessage.error((error as Error)?.message || '操作失败')
  }
}

onMounted(async () => {
  await user_store.fetch_user_list()
})
</script>

<template>
  <el-card shadow="never" class="user_card">
    <div class="user_title">用户管理</div>
    <el-table :data="user_store.user_list" :loading="user_store.list_loading">
      <el-table-column prop="user_name" label="用户名" width="180" />
      <el-table-column prop="last_login_at" label="最后登录时间" min-width="200">
        <template #default="{ row }">{{ format_time(row.last_login_at) }}</template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="120">
        <template #default="{ row }">
          <el-tag :type="status_tag_type(row.status)">{{ row.status }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="160">
        <template #default="{ row }">
          <el-popconfirm
            :title="row.status === '正常' ? '确定禁用该用户吗？' : '确定启用该用户吗？'"
            @confirm="toggle_user_status(row)"
          >
            <template #reference>
              <el-button size="small" :type="row.status === '正常' ? 'danger' : 'success'">
                {{ row.status === '正常' ? '禁用' : '启用' }}
              </el-button>
            </template>
          </el-popconfirm>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<style scoped lang="scss">
.user_card {
  border-radius: 0.75rem;
}

.user_title {
  font-weight: 700;
  margin-bottom: 0.75rem;
}
</style>
