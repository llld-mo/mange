import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import {
  create_landmark_api,
  delete_landmark_api,
  get_landmark_all_api,
  get_landmark_list_api,
  update_landmark_api,
  type Landmark_list_query,
} from '@/api/landmark_api'
import type { Landmark_create_payload, Landmark_item, Landmark_update_payload } from '@/types/landmark'

export const use_landmark_store = defineStore('landmark', () => {
  const list_loading = ref(false)
  const landmark_list = ref<Landmark_item[]>([])
  const total_count = ref(0)

  const query_text = ref('')
  const page_index = ref(1)
  const page_size = ref(10)

  const page_query = computed<Landmark_list_query>(() => ({
    q: query_text.value.trim() || undefined,
    page: page_index.value,
    page_size: page_size.value,
  }))

  /**
   * 拉取地标分页列表
   */
  const fetch_landmark_list = async () => {
    list_loading.value = true
    try {
      const result = await get_landmark_list_api(page_query.value)
      landmark_list.value = result.list
      total_count.value = result.total
    } finally {
      list_loading.value = false
    }
  }

  /**
   * 拉取地标全量列表（可视化使用）
   */
  const fetch_landmark_all = async () => {
    return get_landmark_all_api()
  }

  /**
   * 创建地标，并刷新列表
   * @param payload 创建参数
   */
  const create_landmark_action = async (payload: Landmark_create_payload) => {
    await create_landmark_api(payload)
    page_index.value = 1
    await fetch_landmark_list()
  }

  /**
   * 更新地标，并刷新列表
   * @param landmark_id 地标ID
   * @param payload 更新字段
   */
  const update_landmark_action = async (
    landmark_id: string,
    payload: Landmark_update_payload,
  ) => {
    await update_landmark_api(landmark_id, payload)
    await fetch_landmark_list()
  }

  /**
   * 删除地标，并刷新列表
   * @param landmark_id 地标ID
   */
  const delete_landmark_action = async (landmark_id: string) => {
    await delete_landmark_api(landmark_id)
    await fetch_landmark_list()
  }

  return {
    list_loading,
    landmark_list,
    total_count,
    query_text,
    page_index,
    page_size,
    fetch_landmark_list,
    fetch_landmark_all,
    create_landmark_action,
    update_landmark_action,
    delete_landmark_action,
  }
})

