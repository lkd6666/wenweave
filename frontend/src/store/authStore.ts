import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User } from '../types'

export function accessTokenSessionId(token: string | null): string | undefined {
  try {
    const encoded = token?.split('.')[1]
    if (!encoded) return undefined
    return (JSON.parse(atob(encoded.replace(/-/g, '+').replace(/_/g, '/'))) as { sid?: string }).sid
  } catch {
    return undefined
  }
}

interface AuthState {
  token: string | null
  user: User | null
  setAuth: (token: string, user: User) => void
  setUser: (user: User) => void
  clearAuth: () => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      setAuth: (token, user) => set({ token, user }),
      setUser: (user) => set({ user }),
      clearAuth: () => set({ token: null, user: null }),
      logout: () => {
        const sessionId = accessTokenSessionId(get().token)
        set({ token: null, user: null })
        // The refresh credential is HttpOnly, so the server clears it.
        void fetch('/api/auth/logout', {
          method: 'POST',
          credentials: 'same-origin',
          ...(sessionId && { headers: { 'X-Auth-Session': sessionId } }),
        }).catch(() => undefined)
      },
    }),
    { name: 'auth-storage' },
  ),
)
