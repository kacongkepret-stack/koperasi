export interface PlanConfig {
  id: string;
  label: string;
  tagline: string;
  price: number;
  annualPrice: number;
  baseMembers: number;
  maxProperties: number;
  membersDesc: string;
  propertiesDesc: string;
  color: string;
  allowCheckout: boolean;
  popular?: boolean;
  features: string[];
}

export const PLANS: Record<string, PlanConfig> = {
  starter: {
    id: "starter",
    label: "Starter",
    tagline: "Untuk 1 properti / koperasi skala kecil",
    price: 250000,
    annualPrice: 2500000,
    baseMembers: 40,
    maxProperties: 1,
    membersDesc: "Hingga 40 Anggota Aktif",
    propertiesDesc: "1 Properti / Unit Koperasi",
    color: "#10b981",
    allowCheckout: true,
    features: [
      "Akuntansi Cash-Basis & Arus Kas",
      "Simpanan Pokok, Wajib & SHU",
      "Pinjaman Reguler, 0% & Pelunasan Tunai",
      "Export Excel Payroll & Laporan PDF",
      "Portal Self-Service Anggota",
    ],
  },
  pro: {
    id: "pro",
    label: "Boutique / Pro",
    tagline: "Terpopuler untuk hotel menengah & multi-unit",
    price: 650000,
    annualPrice: 6500000,
    baseMembers: 150,
    maxProperties: 3,
    membersDesc: "Hingga 150 Anggota Aktif",
    propertiesDesc: "Hingga 3 Properti Cabang",
    color: "#6366f1",
    allowCheckout: true,
    popular: true,
    features: [
      "Semua fitur paket Starter",
      "Multi-Property Switcher (s.d. 3 Unit)",
      "Konpensasi Pinjaman & Cetak Slip A5",
      "Pembagian SHU Massal Otomatis",
      "Audit Trail Keuangan Lengkap",
    ],
  },
  resort: {
    id: "resort",
    label: "Resort / Business",
    tagline: "Untuk grup hotel besar & koperasi karyawan mapan",
    price: 1450000,
    annualPrice: 14500000,
    baseMembers: 400,
    maxProperties: 10,
    membersDesc: "Hingga 400 Anggota Aktif",
    propertiesDesc: "Hingga 10 Properti Cabang",
    color: "#3b82f6",
    allowCheckout: true,
    features: [
      "Semua fitur paket Boutique / Pro",
      "Multi-Property hingga 10 Properti",
      "Role GM / Executive Multi-Properti",
      "Prioritas Dukungan Onboarding & Migrasi",
      "Laporan Konsolidasi Laba & Kas",
    ],
  },
  enterprise: {
    id: "enterprise",
    label: "Enterprise Group",
    tagline: "Solusi khusus jaringan hotel & korporasi besar",
    price: 0,
    annualPrice: 0,
    baseMembers: 999999,
    maxProperties: 9999,
    membersDesc: "> 400 Anggota Aktif",
    propertiesDesc: "Unlimited Properti Cabang",
    color: "#f59e0b",
    allowCheckout: false,
    features: [
      "Unlimited Properti & Anggota",
      "Harga Kontrak Kustom & SLA Khusus",
      "Dedicated Setup & Training Pengurus",
      "Custom Integrasi Payroll / HRIS",
    ],
  },
};

export const EXTRA_MEMBER_MONTHLY_RATE = 5000;
export const EXTRA_MEMBER_ANNUAL_RATE = 50000; // 10 bulan (hemat 2 bulan)
export const EXTRA_MEMBER_DAILY_RATE = 170; // ~5000/30
export const SETUP_FEE_VALUE = 1500000;
