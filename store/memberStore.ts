import { create } from "zustand"
import {
  bulkImportMembersAction,
  bulkProvisionMemberAuthAction,
  createMemberAction,
  deleteMemberAction,
  distributeMassShuAction,
  distributeMemberShuAction,
  getWorkspaceDataAction,
  processAllSimpananWajibAction,
  provisionMemberAuthAction,
  updateMemberProfileAction,
  updateMemberSaldoAction,
} from "@/actions/koperasi"
import { useSettingsStore } from "./settingsStore"
import { useTransactionStore } from "./transactionStore"

export type Anggota = {
  id: string
  nik: string
  email?: string
  has_portal_access?: boolean
  nama: string
  departemen: string
  status: "Aktif" | "Inaktif"
  app_role?: string
  bergabung_sejak: string
  saldo_pokok: number
  saldo_wajib: number
  saldo_shu: number
}

interface MemberState {
  members: Anggota[]
  hydrateMembers: (members: Anggota[]) => void
  refreshWorkspace: () => Promise<void>
  addMember: (member: {
    nik?: string
    nama: string
    departemen: string
    status: "Aktif" | "Inaktif"
    email?: string
    app_role?: "MEMBER" | "ADMIN"
  }) => Promise<{ success: boolean; error?: string; tempPin?: string | null }>
  updateMemberProfile: (
    id: string,
    input: {
      nik?: string
      email?: string
      nama: string
      departemen: string
      status: "Aktif" | "Inaktif"
      app_role?: "MEMBER" | "ADMIN"
    }
  ) => Promise<{ success: boolean; error?: string }>
  provisionMemberAuth: (
    id: string,
    email: string
  ) => Promise<{ success: boolean; error?: string; tempPin?: string; email?: string }>
  bulkProvisionMemberAuth: (
    memberIds: string[],
    mode?: "activate_only" | "activate_and_reset"
  ) => Promise<{
    success: boolean
    error?: string
    results: Array<{
      id: string
      nik: string
      nama: string
      email: string
      tempPin: string
      action: "created" | "reset"
    }>
    skipped: Array<{ nama: string; reason: string }>
  }>
  deleteMember: (id: string) => Promise<{ success: boolean; error?: string }>
  bulkImportMembers: (
    rows: Array<{
      nik?: string
      nama: string
      email?: string
      departemen?: string
      status?: "Aktif" | "Inaktif"
      saldo_pokok?: number
      saldo_wajib?: number
      saldo_shu?: number
    }>
  ) => Promise<{ success: boolean; error?: string; imported?: number; skipped?: number }>
  setSaldoAwal: (
    id: string,
    pokok: number,
    wajib: number,
    shu: number
  ) => Promise<{ success: boolean; error?: string }>
  distributeMemberShu: (
    id: string,
    totalHak: number,
    dicairkan: number
  ) => Promise<{ success: boolean; error?: string }>
  distributeMassShu: (dicairkan: number) => Promise<{ success: boolean; error?: string }>
  processAllSimpananWajib: () => Promise<{ success: boolean; error?: string; count?: number }>
}

export const useMemberStore = create<MemberState>((set, get) => ({
  members: [],
  hydrateMembers: (members) => set({ members }),
  refreshWorkspace: async () => {
    const data = await getWorkspaceDataAction()
    if (data) {
      set({ members: data.members })
      useSettingsStore.getState().hydrateSettings(data.property, data.expenses)
      useTransactionStore.getState().hydrateTransactions(data.transactions)
    }
  },
  addMember: async (newMember) => {
    const res = await createMemberAction(newMember)
    if (res.success) await get().refreshWorkspace()
    return res
  },
  updateMemberProfile: async (id, input) => {
    const res = await updateMemberProfileAction(id, input)
    if (res.success) await get().refreshWorkspace()
    return res
  },
  provisionMemberAuth: async (id, email) => {
    const res = await provisionMemberAuthAction(id, email)
    if (res.success) await get().refreshWorkspace()
    return res
  },
  bulkProvisionMemberAuth: async (memberIds, mode = "activate_only") => {
    const res = await bulkProvisionMemberAuthAction(memberIds, mode)
    if (res.success) await get().refreshWorkspace()
    return res
  },
  deleteMember: async (id) => {
    const res = await deleteMemberAction(id)
    if (res.success) await get().refreshWorkspace()
    return res
  },
  bulkImportMembers: async (rows) => {
    const res = await bulkImportMembersAction(rows)
    if (res.success) await get().refreshWorkspace()
    return res
  },
  setSaldoAwal: async (id, pokok, wajib, shu) => {
    const res = await updateMemberSaldoAction(id, pokok, wajib, shu)
    if (res.success) {
      set((state) => ({
        members: state.members.map((m) =>
          m.id === id ? { ...m, saldo_pokok: pokok, saldo_wajib: wajib, saldo_shu: shu } : m
        ),
      }))
    }
    return res
  },
  distributeMemberShu: async (id, totalHak, dicairkan) => {
    const res = await distributeMemberShuAction(id, totalHak, dicairkan)
    if (res.success) await get().refreshWorkspace()
    return res
  },
  distributeMassShu: async (dicairkan) => {
    const res = await distributeMassShuAction(dicairkan)
    if (res.success) await get().refreshWorkspace()
    return res
  },
  processAllSimpananWajib: async () => {
    const res = await processAllSimpananWajibAction()
    if (res.success) await get().refreshWorkspace()
    return res
  },
}))
