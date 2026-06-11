const CRYPTO_KEY = 'LANDMARK_KEY_V1'

/**
 * 简单对称加密（XOR + Base64）
 * @param plain_text 明文
 */
export const encrypt_text = (plain_text: string): string => {
  const plain_codes = Array.from(plain_text).map((c) => c.charCodeAt(0))
  const key_codes = Array.from(CRYPTO_KEY).map((c) => c.charCodeAt(0))

  const encrypted_codes = plain_codes.map((code, index) => {
    const key_code = key_codes[index % key_codes.length]
    return code ^ key_code
  })

  const encrypted_text = String.fromCharCode(...encrypted_codes)
  return window.btoa(encrypted_text)
}

/**
 * 解密（XOR + Base64），用于 Mock 侧校验
 * @param encrypted_text Base64 密文
 */
export const decrypt_text = (encrypted_text: string): string => {
  const decoded_text = window.atob(encrypted_text)
  const decoded_codes = Array.from(decoded_text).map((c) => c.charCodeAt(0))
  const key_codes = Array.from(CRYPTO_KEY).map((c) => c.charCodeAt(0))

  const plain_codes = decoded_codes.map((code, index) => {
    const key_code = key_codes[index % key_codes.length]
    return code ^ key_code
  })

  return String.fromCharCode(...plain_codes)
}

