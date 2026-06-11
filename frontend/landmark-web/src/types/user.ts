export type User_status = '正常' | '禁用'

export type User_item = {
  user_id: string
  user_name: string
  last_login_at: number
  status: User_status
}

