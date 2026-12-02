import type { Metadata } from "next"
import { Inter } from "next/font/google"
import { Toaster } from "sonner"
import { ConfirmDialogProvider } from "@/components/providers/ConfirmDialogProvider"
import "./globals.css"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "KoperasiHub | Platform SaaS Koperasi Karyawan Multi-Properti",
  description:
    "Sistem manajemen koperasi simpan pinjam berbasis kas murni (Cash-Basis) untuk hotel, grup properti, dan perusahaan modern.",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="id">
      <body className={`${inter.className} min-h-screen bg-slate-50 relative`}>
        <div className="fixed inset-0 bg-grid-pattern pointer-events-none z-[-1]" />
        <ConfirmDialogProvider>
          {children}
          <Toaster position="top-right" richColors closeButton />
        </ConfirmDialogProvider>
      </body>
    </html>
  )
}
