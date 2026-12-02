import { create } from "zustand"
import {
  approveWithKonpensasiAction,
  createLoanAction,
  deleteLoanAction,
  getWorkspaceDataAction,
  payoffEarlyAction,
  processAllInstallmentsAction,
  updateLoanStatusAction,
} from "@/actions/koperasi"
import { useSettingsStore } from "./settingsStore"
import { useTransactionStore } from "./transactionStore"
import { useMemberStore } from "./memberStore"

export type Loan = {
  id: string
  member_id: string
  nama: string
  nominal: number
  status: "Pending" | "Approved" | "Rejected" | "Lunas"
  tenor: number
  cicilan_ke: number
  bunga_rate?: number | null
  created_at?: string
}

interface LoanState {
  amount: number
  tenure: number
  loans: Loan[]
  hydrateLoans: (loans: Loan[]) => void
  refreshAll: () => Promise<void>
  setAmount: (amount: number) => void
  setTenure: (tenure: number) => void
  monthlyInstallment: () => number
  totalPayment: () => number
  addLoan: (
    member_id: string,
    nama: string,
    nominal: number,
    bunga_rate?: number | null
  ) => Promise<{ success: boolean; error?: string }>
  addMigratedLoan: (
    member_id: string,
    nama: string,
    nominal: number,
    cicilan_ke: number,
    bunga_rate?: number | null
  ) => Promise<{ success: boolean; error?: string }>
  updateLoanStatus: (
    id: string,
    status: "Approved" | "Rejected"
  ) => Promise<{ success: boolean; error?: string }>
  approveWithKonpensasi: (
    newLoanId: string,
    oldLoanId: string
  ) => Promise<{ success: boolean; error?: string; sisaPokok?: number; totalSisaBunga?: number }>
  payoffEarly: (
    loanId: string
  ) => Promise<{ success: boolean; error?: string; sisaPokok?: number; totalSisaBunga?: number }>
  processAllInstallments: () => Promise<{ success: boolean; error?: string; count?: number }>
  deleteLoan: (id: string) => Promise<{ success: boolean; error?: string }>
}

export const useLoanStore = create<LoanState>((set, get) => ({
  amount: 6000000,
  tenure: 10,
  loans: [],
  hydrateLoans: (loans) => set({ loans }),
  refreshAll: async () => {
    const data = await getWorkspaceDataAction()
    if (data) {
      set({ loans: data.loans })
      useMemberStore.getState().hydrateMembers(data.members)
      useSettingsStore.getState().hydrateSettings(data.property, data.expenses)
      useTransactionStore.getState().hydrateTransactions(data.transactions)
    }
  },
  setAmount: (amount) => {
    const maxLoan = useSettingsStore.getState().maxLoanAmount || 6000000
    set({ amount: Math.max(0, Math.min(amount, maxLoan)) })
  },
  setTenure: (tenure) => {
    const maxTenor = useSettingsStore.getState().maxTenorMonths || 10
    set({ tenure: Math.max(1, Math.min(tenure, maxTenor)) })
  },
  monthlyInstallment: () => {
    const { amount, tenure } = get()
    const interestRate = useSettingsStore.getState().bungaPinjaman
    if (amount === 0) return 0
    const totalInterest = amount * (interestRate / 100) * tenure
    return (amount + totalInterest) / tenure
  },
  totalPayment: () => {
    const { amount, tenure } = get()
    const interestRate = useSettingsStore.getState().bungaPinjaman
    if (amount === 0) return 0
    const totalInterest = amount * (interestRate / 100) * tenure
    return amount + totalInterest
  },
  addLoan: async (member_id, _nama, nominal, bunga_rate = null) => {
    const res = await createLoanAction({
      member_id,
      nominal,
      tenor: get().tenure,
      bunga_rate,
      is_migration: false,
    })
    if (res.success) await get().refreshAll()
    return res
  },
  addMigratedLoan: async (member_id, _nama, nominal, cicilan_ke, bunga_rate = null) => {
    const res = await createLoanAction({
      member_id,
      nominal,
      tenor: get().tenure,
      bunga_rate,
      is_migration: true,
      cicilan_ke,
    })
    if (res.success) await get().refreshAll()
    return res
  },
  updateLoanStatus: async (id, status) => {
    const res = await updateLoanStatusAction(id, status)
    if (res.success) await get().refreshAll()
    return res
  },
  approveWithKonpensasi: async (newLoanId, oldLoanId) => {
    const res = await approveWithKonpensasiAction(newLoanId, oldLoanId)
    if (res.success) await get().refreshAll()
    return res
  },
  payoffEarly: async (loanId) => {
    const res = await payoffEarlyAction(loanId)
    if (res.success) await get().refreshAll()
    return res
  },
  processAllInstallments: async () => {
    const res = await processAllInstallmentsAction()
    if (res.success) await get().refreshAll()
    return res
  },
  deleteLoan: async (id) => {
    const res = await deleteLoanAction(id)
    if (res.success) await get().refreshAll()
    return res
  },
}))
