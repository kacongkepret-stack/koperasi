import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, CheckCircle2, Clock, CreditCard } from "lucide-react"
import { prisma } from "@/lib/prisma"
import { formatRupiah } from "@/lib/utils"

export const dynamic = "force-dynamic"

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ invoiceNumber: string }>
}) {
  const { invoiceNumber } = await params
  const invoice = await prisma.invoice.findUnique({
    where: { invoice_number: invoiceNumber },
    include: { tenant: { select: { name: true } } },
  })

  if (!invoice) return notFound()

  const items = Array.isArray(invoice.items)
    ? (invoice.items as Array<{ id?: string; name?: string; quantity?: number; total?: number; original_price?: number; is_promo?: boolean }>)
    : []

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-5">
        <Link
          href="/subscription"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-3.5 py-1.5 rounded-full"
        >
          <ArrowLeft size={14} /> Kembali ke Langganan
        </Link>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-lg p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-6">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                Invoice Tagihan SaaS
              </div>
              <h1 className="text-2xl font-black text-slate-900 mt-1">{invoice.invoice_number}</h1>
              <p className="text-xs text-slate-500 mt-1">
                Organisasi: <strong>{invoice.tenant.name}</strong> •{" "}
                {new Date(invoice.createdAt).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>

            <div>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${
                  invoice.status === "PAID"
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-100 text-amber-700"
                }`}
              >
                {invoice.status === "PAID" ? <CheckCircle2 size={14} /> : <Clock size={14} />}
                {invoice.status}
              </span>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {items.map((item, idx) => (
              <div key={idx} className="py-3 flex justify-between items-center text-sm">
                <div>
                  <div className="font-semibold text-slate-900">{item.name}</div>
                  <div className="text-xs text-slate-400">Qty: {item.quantity || 1}</div>
                </div>
                <div className="text-right">
                  {item.is_promo && item.original_price ? (
                    <div>
                      <span className="line-through text-xs text-slate-400 mr-2">
                        {formatRupiah(item.original_price)}
                      </span>
                      <span className="font-bold text-emerald-600">GRATIS</span>
                    </div>
                  ) : (
                    <span className="font-bold text-slate-900">{formatRupiah(item.total || 0)}</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-200 pt-4 flex justify-between items-center">
            <span className="text-sm font-bold text-slate-700">Total Tagihan</span>
            <span className="text-2xl font-black text-emerald-700">
              {formatRupiah(Number(invoice.amount))}
            </span>
          </div>

          {invoice.status === "PENDING" && invoice.midtrans_url && (
            <a
              href={invoice.midtrans_url}
              target="_blank"
              rel="noreferrer"
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md"
            >
              <CreditCard size={16} /> Bayar Sekarang via Midtrans
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
