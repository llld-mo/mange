import axios, { type AxiosInstance, type AxiosRequestConfig } from 'axios'
import { ElMessage } from 'element-plus'

import type { Api_response } from '@/types/api'
import { use_auth_store } from '@/stores/auth_store'

const http_client: AxiosInstance = axios.create({
  baseURL: '/api',
  timeout: 10_000,
})

http_client.interceptors.request.use((config) => {
  const auth_store = use_auth_store()

  if (!auth_store.is_token_valid) {
    auth_store.reset_auth_state()
  }

  if (auth_store.token_value) {
    config.headers = config.headers ?? {}
    config.headers.Authorization = `Bearer ${auth_store.token_value}`
  }

  return config
})

http_client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status_code: number | undefined = error?.response?.status
    if (status_code === 401) {
      const auth_store = use_auth_store()
      auth_store.reset_auth_state()
      ElMessage.error('登录已失效，请重新登录')
    }
    return Promise.reject(error)
  },
)

/**
 * 统一请求封装：约定后端响应结构为 {code,message,data}
 * @param config axios 请求参数
 */
export const request_api = async <T>(config: AxiosRequestConfig): Promise<T> => {
  const response = await http_client.request<Api_response<T>>(config)
  const body = response.data
  if (body.code !== 0) {
    throw new Error(body.message || '请求失败')
  }
  return body.data
}

export default http_client

