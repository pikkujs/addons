const hex = (bytes: Uint8Array): string => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')

export const sha256Hex = async (value: string): Promise<string> =>
  hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))))

/** 32 random bytes as hex. */
export const randomToken = (): string => hex(crypto.getRandomValues(new Uint8Array(32)))
