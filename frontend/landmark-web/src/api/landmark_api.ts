import { request_api } from '@/api/http'
import type { Page_result } from '@/types/api'
import type { Landmark_create_payload, Landmark_item, Landmark_update_payload } from '@/types/landmark'

export type Landmark_list_query = {
  q?: string
  page: number
  page_size: number
}

/**
 * 分页获取地标列表
 * @param query 查询参数
 */
export const get_landmark_list_api = async (
  query: Landmark_list_query,
): Promise<Page_result<Landmark_item>> => {
  return request_api<Page_result<Landmark_item>>({
    method: 'GET',
    url: '/landmarks',
    params: query,
  })
}

/**
 * 获取全部地标（可视化使用）
 */
export const get_landmark_all_api = async (): Promise<Landmark_item[]> => {
  return request_api<Landmark_item[]>({
    method: 'GET',
    url: '/landmarks/all',
  })
}

/**
 * 新增地标
 * @param payload 创建参数
 */
export const create_landmark_api = async (
  payload: Landmark_create_payload,
): Promise<Landmark_item> => {
  return request_api<Landmark_item>({
    method: 'POST',
    url: '/landmarks',
    data: payload,
  })
}

/**
 * 更新地标
 * @param landmark_id 地标ID
 * @param payload 更新字段
 */
export const update_landmark_api = async (
  landmark_id: string,
  payload: Landmark_update_payload,
): Promise<Landmark_item> => {
  return request_api<Landmark_item>({
    method: 'PUT',
    url: `/landmarks/${landmark_id}`,
    data: payload,
  })
}

/**
 * 删除地标
 * @param landmark_id 地标ID
 */
export const delete_landmark_api = async (landmark_id: string): Promise<void> => {
  return request_api<void>({
    method: 'DELETE',
    url: `/landmarks/${landmark_id}`,
  })
}

