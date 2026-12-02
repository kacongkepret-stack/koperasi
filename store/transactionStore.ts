import { create } from "zustand"
import { deleteTransactionAction, getWorkspaceDataAction } from "@/actions/koperasi"
import { useMemberStore } from "./memberStore"

export type Transaction = {
  id: string
  member_id: string | null
  tipe:
    | "SIMPANAN_POKOK"
    | "SIMPANAN_WAJIB"
    | "CICILAN_PINJAMAN"
    | "PENCAIRAN_PINJAMAN"
    | "PELUNASAN_PINJAMAN"
    | "PENDAPATAN_BUNGA"
    | "PENCAIRAN_SHU"
    | "PENGELUARAN_OPERASIONAL"
  nominal: number
  keterangan: string
  created_at: string
}

interface TransactionState {
  transactions: Transaction[]
  hydrateTransactions: (transactions: Transaction[]) => void
  deleteTransaction: (id: string) => Promise<{ success: boolean; error?: string }>
}

export const useTransactionStore = create<TransactionState>((set) => ({
  transactions: [],
  hydrateTransactions: (transactions) => set({ transactions }),
  deleteTransaction: async (id) => {
    const res = await deleteTransactionAction(id)
    if (res.success) {
      const data = await getWorkspaceDataAction()
      if (data) {
        set({ transactions: data.transactions })
        useMemberStore.getState().hydrateMembers(data.members)
      }
    }
    return res
  },
}))
