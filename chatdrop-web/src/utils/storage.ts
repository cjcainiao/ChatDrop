// 浏览器存储工具：支持统一前缀、过期时间控制与 JSON 序列化解析

const STORAGE_PREFIX = "chatdrop:"

export interface StorageOptions {
  /** 过期时间（毫秒），可选 */
  expiresIn?: number
}

interface StoragePayload<T> {
  value: T
  expireAt?: number
}

function getStorage(type: "local" | "session"): Storage | null {
  if (typeof window === "undefined") return null
  try {
    return type === "local" ? window.localStorage : window.sessionStorage
  } catch {
    return null
  }
}

function getKey(key: string): string {
  return `${STORAGE_PREFIX}${key}`
}

function setItem<T>(
  type: "local" | "session",
  key: string,
  value: T,
  options?: StorageOptions
): boolean {
  const storage = getStorage(type)
  if (!storage) return false

  const payload: StoragePayload<T> = { value }
  if (options?.expiresIn && options.expiresIn > 0) {
    payload.expireAt = Date.now() + options.expiresIn
  }

  try {
    storage.setItem(getKey(key), JSON.stringify(payload))
    return true
  } catch {
    return false
  }
}

function getItem<T>(
  type: "local" | "session",
  key: string,
  defaultValue: T | null = null
): T | null {
  const storage = getStorage(type)
  if (!storage) return defaultValue

  const raw = storage.getItem(getKey(key))
  if (raw === null) return defaultValue

  try {
    const payload = JSON.parse(raw) as StoragePayload<T>

    if (payload.expireAt && Date.now() > payload.expireAt) {
      storage.removeItem(getKey(key))
      return defaultValue
    }

    return payload.value !== undefined ? payload.value : defaultValue
  } catch {
    return (raw as unknown as T) ?? defaultValue
  }
}

function removeItem(type: "local" | "session", key: string): void {
  const storage = getStorage(type)
  if (!storage) return
  storage.removeItem(getKey(key))
}

function clear(type: "local" | "session"): void {
  const storage = getStorage(type)
  if (!storage) return

  const keysToRemove: string[] = []
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i)
    if (k && k.startsWith(STORAGE_PREFIX)) {
      keysToRemove.push(k)
    }
  }

  keysToRemove.forEach((k) => storage.removeItem(k))
}

// LocalStorage 封装
export const local = {
  get<T = unknown>(key: string, defaultValue: T | null = null): T | null {
    return getItem<T>("local", key, defaultValue)
  },
  set<T = unknown>(key: string, value: T, options?: StorageOptions): boolean {
    return setItem<T>("local", key, value, options)
  },
  remove(key: string): void {
    removeItem("local", key)
  },
  clear(): void {
    clear("local")
  },
}

// SessionStorage 封装
export const session = {
  get<T = unknown>(key: string, defaultValue: T | null = null): T | null {
    return getItem<T>("session", key, defaultValue)
  },
  set<T = unknown>(key: string, value: T, options?: StorageOptions): boolean {
    return setItem<T>("session", key, value, options)
  },
  remove(key: string): void {
    removeItem("session", key)
  },
  clear(): void {
    clear("session")
  },
}

export const storage = {
  local,
  session,
}

export default storage
