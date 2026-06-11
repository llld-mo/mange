import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { login_api, logout_api } from '@/api/auth_api'
import type { Login_payload, Login_result, User_profile } from '@/types/auth'

const SESSION_TOKEN_KEY = 'lm_token'
const SESSION_EXPIRES_AT_KEY = 'lm_token_expires_at'
const SESSION_USER_KEY = 'lm_user'

export const use_auth_store = defineStore('auth', () => {
  const token_value = ref<string>('')
  const token_expires_at = ref<number>(0)
  const user_profile = ref<User_profile | null>(null)
  const token_timer_id = ref<number | null>(null)

  const is_token_valid = computed(() => {
    if (!token_value.value) return false
    if (!token_expires_at.value) return false
    return Date.now() < token_expires_at.value
  })

  const is_logged_in = computed(() => is_token_valid.value && !!user_profile.value)

  /**
   * 初始化鉴权状态：尝试从 SessionStorage 恢复 token，并设置到期自动登出
   */
  const init_auth = () => {
    try_restore_from_session()
    schedule_auto_logout()
  }

  /**
   * 从 SessionStorage 读取 token / user 并恢复到 Pinia
   */
  const try_restore_from_session = () => {
    const session_token = sessionStorage.getItem(SESSION_TOKEN_KEY) ?? ''
    const session_expires_at_text = sessionStorage.getItem(SESSION_EXPIRES_AT_KEY) ?? '0'
    const session_user_text = sessionStorage.getItem(SESSION_USER_KEY) ?? ''

    const session_expires_at = Number(session_expires_at_text)
    if (!session_token || !session_expires_at || Date.now() >= session_expires_at) {
      reset_auth_state()
      return
    }

    token_value.value = session_token
    token_expires_at.value = session_expires_at

    if (session_user_text) {
      try {
        user_profile.value = JSON.parse(session_user_text) as User_profile
      } catch {
        user_profile.value = null
      }
    }
  }

  /**
   * 登录：请求后端（Mock）换取 token，并写入 SessionStorage
   * @param payload 登录参数（用户名/加密后的密码）
   */
  const login_action = async (payload: Login_payload) => {
    const login_result: Login_result = await login_api(payload)

    token_value.value = login_result.token
    token_expires_at.value = Date.now() + login_result.expires_in * 1000
    user_profile.value = login_result.user

    sessionStorage.setItem(SESSION_TOKEN_KEY, token_value.value)
    sessionStorage.setItem(SESSION_EXPIRES_AT_KEY, String(token_expires_at.value))
    sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(user_profile.value))

    schedule_auto_logout()
  }

  /**
   * 退出登录：清理状态 + 通知后端（Mock）
   */
  const logout_action = async () => {
    try {
      if (token_value.value) {
        await logout_api()
      }
    } finally {
      reset_auth_state()
    }
  }

  /**
   * 清空登录态：Pinia + SessionStorage
   */
  const reset_auth_state = () => {
    token_value.value = ''
    token_expires_at.value = 0
    user_profile.value = null

    sessionStorage.removeItem(SESSION_TOKEN_KEY)
    sessionStorage.removeItem(SESSION_EXPIRES_AT_KEY)
    sessionStorage.removeItem(SESSION_USER_KEY)

    if (token_timer_id.value !== null) {
      window.clearTimeout(token_timer_id.value)
      token_timer_id.value = null
    }
  }

  /**
   * 设置 token 到期自动退出，确保 token 过期时系统回到未登录状态
   */
  const schedule_auto_logout = () => {
    if (token_timer_id.value !== null) {
      window.clearTimeout(token_timer_id.value)
      token_timer_id.value = null
    }

    if (!token_expires_at.value) return

    const delay_ms = Math.max(0, token_expires_at.value - Date.now())
    token_timer_id.value = window.setTimeout(() => {
      reset_auth_state()
    }, delay_ms)
  }

  const user_name = computed(() => user_profile.value?.user_name ?? '')
  const nick_name = computed(() => user_profile.value?.nick_name ?? user_profile.value?.user_name ?? '未登录')

  return {
    token_value,
    token_expires_at,
    user_profile,
    is_token_valid,
    is_logged_in,
    user_name,
    nick_name,
    init_auth,
    try_restore_from_session,
    login_action,
    logout_action,
    reset_auth_state,
  }
})

