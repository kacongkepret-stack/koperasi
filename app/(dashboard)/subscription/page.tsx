import { redirect } from "next/navigation"
import { getTenantSubscriptionInfo } from "@/actions/billing"
import SubscriptionClient from "./SubscriptionClient"

export const dynamic = "force-dynamic"

export default async function SubscriptionPage() {
  const result = await getTenantSubscriptionInfo()

  if (!result.success || !result.data) {
    if (result.error?.includes("Unauthorized")) {
      redirect("/login")
    }
    return (
      <div className="p-8 max-w-xl mx-auto my-12 text-center bg-white border border-slate-200 rounded-2xl shadow-sm space-y-2">
        <h2 className="text-lg font-bold text-slate-900">Akses Terbatas</h2>
        <p className="text-xs text-slate-500">{result.error || "Hanya Owner / Admin yang dapat mengelola langganan."}</p>
      </div>
    )
  }

  return <SubscriptionClient initialData={result.data} />
}
