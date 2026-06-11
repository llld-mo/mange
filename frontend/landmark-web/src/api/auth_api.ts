import { request_api } from '@/api/http'
import type { Login_payload, Login_result } from '@/types/auth'

/**
 * 登录接口
 * @param payload 用户名与加密密码
 */
export const login_api = async (payload: Login_payload): Promise<Login_result> => {
  return request_api<Login_result>({
    method: 'POST',
    url: '/auth/login',
    data: payload,
  })
}

/**
 * 退出登录接口
 */
export const logout_api = async (): Promise<void> => {
  return request_api<void>({
    method: 'POST',
    url: '/auth/logout',
  })
}

