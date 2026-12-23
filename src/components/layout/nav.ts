import {
  FileSpreadsheet,
  LayoutDashboard,
  Package,
  ReceiptText,
  ScanSearch,
  ScrollText,
  UserCog,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/types";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  adminOnly?: boolean;
  hint?: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Operasional",
    items: [
      { href: "/cek-kuota", label: "Cek Kuota", icon: ScanSearch, hint: "Periksa sisa kuota warga" },
      { href: "/transaksi", label: "Transaksi", icon: ReceiptText, hint: "Riwayat penyaluran & void" },
    ],
  },
  {
    label: "Manajemen",
    items: [
      {
        href: "/dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
        adminOnly: true,
        hint: "Ringkasan penyaluran",
      },
      {
        href: "/laporan",
        label: "Laporan",
        icon: FileSpreadsheet,
        adminOnly: true,
        hint: "Rekap & ekspor CSV/XLSX",
      },
    ],
  },
  {
    label: "Data & Keamanan",
    items: [
      {
        href: "/produk",
        label: "Produk",
        icon: Package,
        adminOnly: true,
        hint: "Atur produk dan batas kuota",
      },
      {
        href: "/warga",
        label: "Warga",
        icon: UsersRound,
        adminOnly: true,
        hint: "Koreksi nama warga",
      },
      {
        href: "/pengguna",
        label: "Pengguna",
        icon: UserCog,
        adminOnly: true,
        hint: "Akun, peran, dan reset password",
      },
      {
        href: "/audit-log",
        label: "Audit Log",
        icon: ScrollText,
        adminOnly: true,
        hint: "Jejak perubahan penting",
      },
    ],
  },
];

export function getNavGroups(role: Role): NavGroup[] {
  return NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.adminOnly || role === "ADMIN"),
  })).filter((group) => group.items.length > 0);
}

export function getExtraNavItems(role: Role): NavItem[] {
  if (role !== "ADMIN") return [];
  const primary = new Set(["/dashboard", "/cek-kuota", "/transaksi"]);
  return NAV_GROUPS.flatMap((group) => group.items).filter((item) => !primary.has(item.href));
}

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/cek-kuota": "Cek Kuota",
  "/transaksi": "Transaksi",
  "/laporan": "Laporan",
  "/produk": "Produk",
  "/warga": "Warga",
  "/pengguna": "Pengguna",
  "/audit-log": "Audit Log",
};

export function getPageTitle(pathname: string): string {
  const match = Object.keys(PAGE_TITLES).find(
    (href) => pathname === href || pathname.startsWith(`${href}/`),
  );
  return match ? PAGE_TITLES[match]! : "Cek Subsidi KDMP";
}

export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function homePathFor(role: Role): string {
  return role === "ADMIN" ? "/dashboard" : "/cek-kuota";
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}
