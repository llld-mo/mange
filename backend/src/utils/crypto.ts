const CRYPTO_KEY = 'LANDMARK_KEY_V1'

/**
 * 解密（XOR + Base64），与前端保持一致
 * @param encrypted_text Base64 密文
 */
export const decrypt_text = (encrypted_text: string): string => {
  const encrypted_buffer = Buffer.from(encrypted_text, 'base64')
  const key_buffer = Buffer.from(CRYPTO_KEY, 'utf8')

  const plain_bytes = Buffer.alloc(encrypted_buffer.length)
  for (let index = 0; index < encrypted_buffer.length; index += 1) {
    plain_bytes[index] = encrypted_buffer[index] ^ key_buffer[index % key_buffer.length]
  }

  return plain_bytes.toString('utf8')
}

