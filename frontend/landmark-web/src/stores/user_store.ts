import { defineStore } from 'pinia'
import { ref } from 'vue'

import { get_user_list_api, update_user_status_api } from '@/api/user_api'
import type { User_item } from '@/types/user'

export const use_user_store = defineStore('user', () => {
  const list_loading = ref(false)
  const user_list = ref<User_item[]>([])

  /**
   * 拉取用户列表
   */
  const fetch_user_list = async () => {
    list_loading.value = true
    try {
      user_list.value = await get_user_list_api()
    } finally {
      list_loading.value = false
    }
  }

  /**
   * 更新用户状态（启用/禁用）
   * @param user_id 用户ID
   * @param status 目标状态
   */
  const update_user_status_action = async (user_id: string, status: User_item['status']) => {
    await update_user_status_api(user_id, status)
    await fetch_user_list()
  }

  return {
    list_loading,
    user_list,
    fetch_user_list,
    update_user_status_action,
  }
})

