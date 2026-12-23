import type { Metadata } from "next";
import { TransaksiClient } from "@/components/transaksi/transaksi-client";
import { requireUser } from "@/lib/auth/session";
import { listProducts } from "@/lib/queries/products";
import { parsePageNumber } from "@/lib/queries/shared";
import {
  getCitizenNames,
  hasAnyTransactions,
  listTransactions,
  type TransactionFilters,
} from "@/lib/queries/transactions";
import { listAllUsers } from "@/lib/queries/users";
import { sortProducts } from "@/lib/quota";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Transaksi",
};

export default async function TransaksiPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const str = (key: string) => (typeof params[key] === "string" ? (params[key] as string) : "");
  const statusParam = str("status");
  const filters: TransactionFilters = {
    search: str("q"),
    status: statusParam === "ACTIVE" || statusParam === "VOIDED" ? statusParam : "ALL",
    product_id: str("product"),
    cashier_id: str("cashier"),
    start: str("start"),
    end: str("end"),
  };
  const page = parsePageNumber(params.page);
  const [data, products, cashiers, anyTransactions] = await Promise.all([
    listTransactions({ ...filters, page }),
    listProducts(),
    listAllUsers(),
    hasAnyTransactions(),
  ]);
  const citizenNames = await getCitizenNames(data.rows.map((row) => row.citizen_nik));
  return (
    <TransaksiClient
      user={user}
      rows={data.rows}
      total={data.total}
      page={data.page}
      filters={filters}
      productOptions={sortProducts(products)}
      cashierOptions={cashiers}
      citizenNames={citizenNames}
      hasAnyTransactions={anyTransactions}
    />
  );
}
