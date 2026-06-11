import Mock from 'mockjs'

import { decrypt_text } from '@/utils/crypto'
import type { Api_response, Page_result } from '@/types/api'
import type { Landmark_create_payload, Landmark_item, Landmark_update_payload } from '@/types/landmark'
import type { User_item } from '@/types/user'

type Mock_options = {
  url: string
  type: string
  body: string
  headers: Record<string, string>
}

const ok_result = <T>(data: T, message = ''): Api_response<T> => ({
  code: 0,
  message,
  data,
})

const error_result = <T>(message: string, code = 1, data: T): Api_response<T> => ({
  code,
  message,
  data,
})

const parse_json = <T>(text: string): T | null => {
  try {
    return JSON.parse(text) as T
  } catch {
    return null
  }
}

const parse_query = (url: string): Record<string, string> => {
  const query_index = url.indexOf('?')
  if (query_index < 0) return {}
  const query_text = url.slice(query_index + 1)
  const params = new URLSearchParams(query_text)
  const result: Record<string, string> = {}
  params.forEach((value, key) => {
    result[key] = value
  })
  return result
}

const random_id = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 10)}`

const now_ms = () => Date.now()

const user_list: User_item[] = [
  {
    user_id: 'u_admin',
    user_name: 'admin',
    last_login_at: now_ms(),
    status: '正常',
  },
]

const find_or_create_user = (user_name: string): User_item => {
  const existed_user = user_list.find((u) => u.user_name === user_name)
  if (existed_user) return existed_user

  const new_user: User_item = {
    user_id: random_id('u'),
    user_name,
    last_login_at: now_ms(),
    status: '正常',
  }
  user_list.unshift(new_user)
  return new_user
}

const landmark_list: Landmark_item[] = [
  {
    landmark_id: 'l_001',
    country: '中国',
    province: '北京市',
    city: '北京市',
    citycode: '110000',
    address: '天安门广场',
    level: '风景名胜',
    lng: 116.397428,
    lat: 39.90923,
    created_at: now_ms(),
    updated_at: now_ms(),
  },
  {
    landmark_id: 'l_002',
    country: '中国',
    province: '上海市',
    city: '上海市',
    citycode: '310000',
    address: '外滩',
    level: '风景名胜',
    lng: 121.490317,
    lat: 31.241701,
    created_at: now_ms(),
    updated_at: now_ms(),
  },
]

Mock.setup({ timeout: '300-700' })

Mock.mock(/\/api\/auth\/login$/, 'post', (options: Mock_options) => {
  const payload = parse_json<{ user_name?: string; password?: string }>(options.body) ?? {}
  const user_name = (payload.user_name ?? '').trim()
  const encrypted_password = payload.password ?? ''

  if (user_name.length < 3) {
    return error_result('用户名不少于3位', 1, null)
  }

  let plain_password = ''
  try {
    plain_password = decrypt_text(encrypted_password)
  } catch {
    return error_result('密码解密失败', 1, null)
  }

  if (!/^[A-Za-z0-9_]{6,}$/.test(plain_password)) {
    return error_result('密码格式不正确', 1, null)
  }

  const login_user = find_or_create_user(user_name)
  if (login_user.status === '禁用') {
    return error_result('该用户已被禁用', 1, null)
  }

  login_user.last_login_at = now_ms()

  return ok_result({
    token: random_id('tk'),
    expires_in: 60 * 30,
    user: {
      user_id: login_user.user_id,
      user_name: login_user.user_name,
      nick_name: login_user.user_name,
    },
  })
})

Mock.mock(/\/api\/auth\/logout$/, 'post', () => {
  return ok_result(undefined)
})

Mock.mock(/\/api\/users$/, 'get', () => {
  return ok_result(user_list)
})

Mock.mock(/\/api\/users\/([^/]+)\/status$/, 'patch', (options: Mock_options) => {
  const match_result = options.url.match(/\/api\/users\/([^/]+)\/status$/)
  const user_id = match_result?.[1] ?? ''
  const payload = parse_json<{ status?: User_item['status'] }>(options.body) ?? {}

  const target_user = user_list.find((u) => u.user_id === user_id)
  if (!target_user) {
    return error_result('用户不存在', 1, null)
  }

  const next_status = payload.status
  if (next_status !== '正常' && next_status !== '禁用') {
    return error_result('状态不合法', 1, null)
  }

  target_user.status = next_status
  return ok_result(target_user)
})

Mock.mock(/\/api\/landmarks\/all$/, 'get', () => {
  return ok_result(landmark_list)
})

Mock.mock(/\/api\/landmarks(\?.*)?$/, 'get', (options: Mock_options) => {
  const query = parse_query(options.url)
  const q = (query.q ?? '').trim().toLowerCase()
  const page = Number(query.page ?? '1') || 1
  const page_size = Number(query.page_size ?? '10') || 10

  const filtered_list = landmark_list.filter((item) => {
    if (!q) return true
    const name_text = `${item.province}${item.city}`.toLowerCase()
    const address_text = item.address.toLowerCase()
    return name_text.includes(q) || address_text.includes(q)
  })

  const start_index = (page - 1) * page_size
  const list = filtered_list.slice(start_index, start_index + page_size)

  const page_result: Page_result<Landmark_item> = {
    list,
    total: filtered_list.length,
    page,
    page_size,
  }

  return ok_result(page_result)
})

Mock.mock(/\/api\/landmarks$/, 'post', (options: Mock_options) => {
  const payload = parse_json<Landmark_create_payload>(options.body)
  if (!payload) {
    return error_result('参数不合法', 1, null)
  }

  const created_landmark: Landmark_item = {
    ...payload,
    landmark_id: random_id('l'),
    created_at: now_ms(),
    updated_at: now_ms(),
  }

  landmark_list.unshift(created_landmark)
  return ok_result(created_landmark)
})

Mock.mock(/\/api\/landmarks\/([^/]+)$/, 'put', (options: Mock_options) => {
  const match_result = options.url.match(/\/api\/landmarks\/([^/]+)$/)
  const landmark_id = match_result?.[1] ?? ''
  const payload = parse_json<Landmark_update_payload>(options.body) ?? {}

  const target_landmark = landmark_list.find((l) => l.landmark_id === landmark_id)
  if (!target_landmark) {
    return error_result('地标不存在', 1, null)
  }

  Object.assign(target_landmark, payload, { updated_at: now_ms() })
  return ok_result(target_landmark)
})

Mock.mock(/\/api\/landmarks\/([^/]+)$/, 'delete', (options: Mock_options) => {
  const match_result = options.url.match(/\/api\/landmarks\/([^/]+)$/)
  const landmark_id = match_result?.[1] ?? ''

  const index = landmark_list.findIndex((l) => l.landmark_id === landmark_id)
  if (index < 0) {
    return error_result('地标不存在', 1, null)
  }

  landmark_list.splice(index, 1)
  return ok_result(undefined)
})

