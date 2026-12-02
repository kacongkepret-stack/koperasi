import { create } from "zustand"

export type Role = "admin" | "member"
export type SaaSRole = "MEMBER" | "ADMIN" | "GM" | "OWNER" | "SUPER_ADMIN"

export interface User {
  id: string
  nik: string
  email: string
  nama: string
  role: Role
  saasRole: SaaSRole
  memberId?: string | null
}

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  originalRole: Role | null
  hydrateAuth: (payload: {
    id: string
    nik: string
    email: string
    nama: string
    saasRole: SaaSRole
    memberId?: string | null
  }) => void
  toggleViewMode: () => void
  clearAuth: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  originalRole: null,
  hydrateAuth: (payload) => {
    const uiRole: Role = payload.saasRole === "MEMBER" ? "member" : "admin"
    set({
      user: {
        id: payload.id,
        nik: payload.nik,
        email: payload.email,
        nama: payload.nama,
        role: uiRole,
        saasRole: payload.saasRole,
        memberId: payload.memberId,
      },
      isAuthenticated: true,
      originalRole: uiRole,
    })
  },
  toggleViewMode: () =>
    set((state) => {
      if (!state.user || state.originalRole !== "admin") return state
      return {
        user: {
          ...state.user,
          role: state.user.role === "admin" ? "member" : "admin",
        },
      }
    }),
  clearAuth: () => set({ user: null, isAuthenticated: false, originalRole: null }),
}))
