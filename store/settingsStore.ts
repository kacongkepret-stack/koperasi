import { create } from "zustand"
import { updateActivePropertyAction } from "@/actions/property"
import {
  addExpenseAction,
  updateDepartmentsAction,
  updateHistoricalLabaAction,
} from "@/actions/koperasi"

export interface Expense {
  id: string
  keterangan: string
  nominal: number
  tanggal: string
}

export interface HydratedPropertySettings {
  id: string
  name: string
  code: string
  address: string
  phone: string
  logo_url: string
  simpananWajibBulanan: number
  bungaPinjaman: number
  saldoAwalSistem: number
  modalPerusahaan: number
  maxLoanAmount: number
  maxTenorMonths: number
  departments: string[]
  historicalLaba: Record<string, number>
  lastPostedSimpananMonth: string
  lastPostedCicilanMonth: string
}

interface SettingsState {
  propertyId: string
  companyName: string
  companyCode: string
  companyAddress: string
  companyPhone: string
  companyLogo: string
  departments: string[]
  expenses: Expense[]
  simpananWajibBulanan: number
  bungaPinjaman: number
  saldoAwalSistem: number
  modalPerusahaan: number
  maxLoanAmount: number
  maxTenorMonths: number
  lastPostedSimpananMonth: string
  lastPostedCicilanMonth: string
  historicalLaba: Record<string, number>
  hydrateSettings: (prop: HydratedPropertySettings, expenses: Expense[]) => void
  savePropertyConfig: (data: {
    name: string
    code?: string
    address?: string
    phone?: string
    logo_base64?: string
    simpanan_wajib_bulanan: number
    bunga_pinjaman: number
    saldo_awal_sistem: number
    modal_perusahaan: number
    max_loan_amount?: number
    max_tenor_months?: number
  }) => Promise<{ success: boolean; error?: string }>
  addDepartment: (dept: string) => Promise<{ success: boolean; error?: string }>
  removeDepartment: (dept: string) => Promise<{ success: boolean; error?: string }>
  addExpense: (expense: { keterangan: string; nominal: number }) => Promise<{ success: boolean; error?: string }>
  setLastPostedSimpananMonth: (month: string) => void
  setLastPostedCicilanMonth: (month: string) => void
  setHistoricalLaba: (month: string, nominal: number) => Promise<{ success: boolean; error?: string }>
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  propertyId: "",
  companyName: "Koperasi Karyawan",
  companyCode: "",
  companyAddress: "",
  companyPhone: "",
  companyLogo: "",
  simpananWajibBulanan: 100000,
  bungaPinjaman: 1.0,
  saldoAwalSistem: 0,
  modalPerusahaan: 0,
  maxLoanAmount: 6000000,
  maxTenorMonths: 10,
  lastPostedSimpananMonth: "",
  lastPostedCicilanMonth: "",
  departments: [],
  expenses: [],
  historicalLaba: {},
  hydrateSettings: (prop, expenses) =>
    set({
      propertyId: prop.id,
      companyName: prop.name,
      companyCode: prop.code,
      companyAddress: prop.address,
      companyPhone: prop.phone,
      companyLogo: prop.logo_url,
      simpananWajibBulanan: prop.simpananWajibBulanan,
      bungaPinjaman: prop.bungaPinjaman,
      saldoAwalSistem: prop.saldoAwalSistem,
      modalPerusahaan: prop.modalPerusahaan,
      maxLoanAmount: prop.maxLoanAmount,
      maxTenorMonths: prop.maxTenorMonths,
      departments: prop.departments,
      historicalLaba: prop.historicalLaba,
      lastPostedSimpananMonth: prop.lastPostedSimpananMonth,
      lastPostedCicilanMonth: prop.lastPostedCicilanMonth,
      expenses,
    }),
  savePropertyConfig: async (data) => {
    const res = await updateActivePropertyAction(data)
    if (res.success) {
      set({
        companyName: data.name,
        companyCode: data.code ?? get().companyCode,
        companyAddress: data.address ?? get().companyAddress,
        companyPhone: data.phone ?? get().companyPhone,
        ...(data.logo_base64 ? { companyLogo: data.logo_base64 } : {}),
        simpananWajibBulanan: data.simpanan_wajib_bulanan,
        bungaPinjaman: data.bunga_pinjaman,
        saldoAwalSistem: data.saldo_awal_sistem,
        modalPerusahaan: data.modal_perusahaan,
        ...(data.max_loan_amount !== undefined ? { maxLoanAmount: data.max_loan_amount } : {}),
        ...(data.max_tenor_months !== undefined ? { maxTenorMonths: data.max_tenor_months } : {}),
      })
    }
    return res
  },
  addDepartment: async (dept) => {
    const updated = [...get().departments, dept]
    const res = await updateDepartmentsAction(updated)
    if (res.success) set({ departments: updated })
    return res
  },
  removeDepartment: async (dept) => {
    const updated = get().departments.filter((d) => d !== dept)
    const res = await updateDepartmentsAction(updated)
    if (res.success) set({ departments: updated })
    return res
  },
  addExpense: async (expense) => {
    const res = await addExpenseAction(expense.keterangan, expense.nominal)
    if (res.success) {
      set((state) => ({
        expenses: [
          {
            id: `EXP-${Date.now()}`,
            keterangan: expense.keterangan,
            nominal: expense.nominal,
            tanggal: new Date().toISOString().split("T")[0],
          },
          ...state.expenses,
        ],
      }))
    }
    return res
  },
  setLastPostedSimpananMonth: (month) => set({ lastPostedSimpananMonth: month }),
  setLastPostedCicilanMonth: (month) => set({ lastPostedCicilanMonth: month }),
  setHistoricalLaba: async (month, nominal) => {
    const updated = { ...get().historicalLaba, [month]: nominal }
    set({ historicalLaba: updated })
    return await updateHistoricalLabaAction(month, nominal)
  },
}))
