export type Api_response<T> = {
  code: number
  message: string
  data: T
}

export const ok_result = <T>(data: T, message = ''): Api_response<T> => ({
  code: 0,
  message,
  data,
})

export const error_result = <T>(message: string, data: T, code = 1): Api_response<T> => ({
  code,
  message,
  data,
})

