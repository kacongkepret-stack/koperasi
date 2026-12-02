import { redirect } from "next/navigation"
import { getSuperAdminOverview } from "@/actions/super-admin"
import SuperAdminClient from "./SuperAdminClient"

export const dynamic = "force-dynamic"

export default async function SuperAdminPage() {
  const res = await getSuperAdminOverview()
  if (!res.authorized) {
    redirect("/dashboard")
  }

  return <SuperAdminClient tenants={res.tenants} invoices={res.invoices} />
}
