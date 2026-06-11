import { request_api } from '@/api/http'
import type { User_item } from '@/types/user'

/**
 * 获取用户列表
 */
export const get_user_list_api = async (): Promise<User_item[]> => {
  return request_api<User_item[]>({
    method: 'GET',
    url: '/users',
  })
}

/**
 * 更新用户状态
 * @param user_id 用户ID
 * @param status 新状态
 */
export const update_user_status_api = async (
  user_id: string,
  status: User_item['status'],
): Promise<User_item> => {
  return request_api<User_item>({
    method: 'PATCH',
    url: `/users/${user_id}/status`,
    data: { status },
  })
}

