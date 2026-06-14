export type User_status = '正常' | '禁用'

export type User_item = {
  user_id: string
  user_name: string
  last_login_at: number
  status: User_status
}

export type User_profile = {
  user_id: string
  user_name: string
  nick_name: string
}

export type Login_payload = {
  user_name: string
  password: string
}

export type Login_result = {
  token: string
  expires_in: number
  user: User_profile
}

export type Landmark_level = '省级' | '市级' | '区县级' | '风景名胜' | '其他'

export type Landmark_item = {
  landmark_id: string
  country: string
  province: string
  city: string
  citycode: string
  address: string
  level: Landmark_level
  lng: number
  lat: number
  created_at: number
  updated_at: number
}

export type Landmark_create_payload = Omit<
  Landmark_item,
  'landmark_id' | 'created_at' | 'updated_at'
>

export type Landmark_update_payload = Partial<Landmark_create_payload>

export type Page_result<T> = {
  list: T[]
  total: number
  page: number
  page_size: number
}

