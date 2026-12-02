"use client"

import { useEffect } from "react"
import { useAuthStore, type SaaSRole } from "@/store/authStore"
import { useSettingsStore, type Expense, type HydratedPropertySettings } from "@/store/settingsStore"
import { useMemberStore, type Anggota } from "@/store/memberStore"
import { useLoanStore, type Loan } from "@/store/loanStore"
import { useTransactionStore, type Transaction } from "@/store/transactionStore"

export interface WorkspacePayload {
  role: SaaSRole
  user: {
    id: string
    email: string
    nama: string
    nik: string
    memberId?: string | null
  }
  property: HydratedPropertySettings
  members: Anggota[]
  loans: Loan[]
  transactions: Transaction[]
  expenses: Expense[]
}

export default function WorkspaceHydrator({ data }: { data: WorkspacePayload }) {
  useEffect(() => {
    useAuthStore.getState().hydrateAuth({
      id: data.user.id,
      nik: data.user.nik,
      email: data.user.email,
      nama: data.user.nama,
      saasRole: data.role,
      memberId: data.user.memberId,
    })
    useSettingsStore.getState().hydrateSettings(data.property, data.expenses)
    useMemberStore.getState().hydrateMembers(data.members)
    useLoanStore.getState().hydrateLoans(data.loans)
    useTransactionStore.getState().hydrateTransactions(data.transactions)
  }, [data])

  return null
}
