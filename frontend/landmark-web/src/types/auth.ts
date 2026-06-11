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

