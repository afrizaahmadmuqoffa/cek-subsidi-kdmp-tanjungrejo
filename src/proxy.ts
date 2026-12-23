import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/auth";

const ADMIN_PREFIXES = [
  "/dashboard",
  "/laporan",
  "/produk",
  "/warga",
  "/pengguna",
  "/audit-log",
];

export const proxy = auth((request: NextRequest & { auth: { user?: { role?: string } } | null }) => {
  const { pathname } = request.nextUrl;
  const user = request.auth?.user;
  const landing = user?.role === "ADMIN" ? "/dashboard" : "/cek-kuota";

  if (pathname === "/login") {
    return user
      ? NextResponse.redirect(new URL(landing, request.url))
      : NextResponse.next();
  }

  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (pathname === "/") {
    return NextResponse.redirect(new URL(landing, request.url));
  }

  const isAdminRoute = ADMIN_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  if (isAdminRoute && user.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/cek-kuota", request.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/",
    "/login",
    "/cek-kuota/:path*",
    "/transaksi/:path*",
    "/dashboard/:path*",
    "/laporan/:path*",
    "/produk/:path*",
    "/warga/:path*",
    "/pengguna/:path*",
    "/audit-log/:path*",
  ],
};
