import { createClient, SupabaseClient } from '@supabase/supabase-js'

export function createAdminClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/['"]/g, '').trim()
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/['"]/g, '').trim()

  if (!url) {
    throw new Error('Konfigurasi Supabase Admin gagal: NEXT_PUBLIC_SUPABASE_URL belum diisi.')
  }
  if (!key) {
    throw new Error('Konfigurasi Supabase Admin gagal: SUPABASE_SERVICE_ROLE_KEY belum diisi.')
  }

  let cleanUrl = url
  if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
    cleanUrl = 'https://' + cleanUrl
  }

  return createClient(cleanUrl, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

let _cachedClient: SupabaseClient | null = null
const proxyCache = new WeakMap<object, unknown>()

function bindContext<T extends object>(target: T): T {
  if (proxyCache.has(target)) {
    return proxyCache.get(target) as T
  }
  const proxy = new Proxy(target, {
    get(t, prop, receiver) {
      const val = Reflect.get(t, prop, receiver)
      if (typeof val === 'function') {
        return val.bind(t)
      }
      if (typeof val === 'object' && val !== null) {
        return bindContext(val)
      }
      return val
    },
  })
  proxyCache.set(target, proxy)
  return proxy
}

export const supabaseAdmin: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    if (!_cachedClient) {
      _cachedClient = createAdminClient()
    }
    const val = Reflect.get(_cachedClient, prop)
    if (typeof val === 'function') {
      return val.bind(_cachedClient)
    }
    if (typeof val === 'object' && val !== null) {
      return bindContext(val)
    }
    return val
  },
})
