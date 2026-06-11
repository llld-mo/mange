export type Api_response<T> = {
  code: number
  message: string
  data: T
}

export type Page_result<T> = {
  list: T[]
  total: number
  page: number
  page_size: number
}

