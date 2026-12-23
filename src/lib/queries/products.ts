import type { SessionUser } from "@/lib/types";
import { productFormSchema } from "@/lib/validators";
import { queryRows, withTransaction } from "@/lib/db";
import { firstIssue, type ActionResult } from "@/lib/action-result";
import { mapProduct, type ProductRow } from "./shared";

export type ProductFormInput = {
  name: string;
  unit: string;
  max_quota: number | string;
  period_type: string;
};

function isUniqueViolation(error: unknown): boolean {
  return Boolean(error && typeof error === "object" && "code" in error && error.code === "23505");
}

export async function listProducts(): Promise<ReturnType<typeof mapProduct>[]> {
  const rows = await queryRows<ProductRow>(
    "SELECT * FROM products ORDER BY display_order ASC, name ASC",
  );
  return rows.map(mapProduct);
}

export async function createProduct(
  actor: SessionUser,
  input: ProductFormInput,
): Promise<ActionResult<ReturnType<typeof mapProduct>>> {
  const parsed = productFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Periksa kembali data produk.", fieldErrors: firstIssue(parsed.error) };
  }
  const data = parsed.data;
  try {
    const product = await withTransaction(async (client) => {
      await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", ["kdmp-product-order"]);
      const orderResult = await client.query<{ next_order: number }>(
        "SELECT COALESCE(MAX(display_order), 0) + 1 AS next_order FROM products",
      );
      const displayOrder = Number(orderResult.rows[0]?.next_order ?? 1);
      const inserted = await client.query<ProductRow>(
        `INSERT INTO products (name, unit, max_quota, period_type, display_order)
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [data.name, data.unit, data.max_quota, data.period_type, displayOrder],
      );
      const row = inserted.rows[0];
      await client.query(
        `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, metadata)
         VALUES ($1, 'CREATE_PRODUCT', 'product', $2, $3::jsonb)`,
        [
          actor.id,
          row.id,
          JSON.stringify({
            name: row.name,
            unit: row.unit,
            max_quota: row.max_quota,
            period_type: row.period_type,
          }),
        ],
      );
      return mapProduct(row);
    });
    return { ok: true, data: product };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        ok: false,
        error: "Nama produk sudah digunakan.",
        fieldErrors: { name: "Nama produk sudah digunakan." },
      };
    }
    throw error;
  }
}

export async function updateProduct(
  actor: SessionUser,
  productId: string,
  input: ProductFormInput,
): Promise<ActionResult<ReturnType<typeof mapProduct>>> {
  const parsed = productFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Periksa kembali data produk.", fieldErrors: firstIssue(parsed.error) };
  }
  const data = parsed.data;
  try {
    const product = await withTransaction(async (client) => {
      const existing = await client.query<ProductRow>(
        "SELECT * FROM products WHERE id = $1 FOR UPDATE",
        [productId],
      );
      const old = existing.rows[0];
      if (!old) return null;

      const updated = await client.query<ProductRow>(
        `UPDATE products
         SET name = $2, unit = $3, max_quota = $4, period_type = $5, updated_at = NOW()
         WHERE id = $1 RETURNING *`,
        [productId, data.name, data.unit, data.max_quota, data.period_type],
      );
      const row = updated.rows[0];

      const quotaChanged =
        Number(old.max_quota) !== Number(row.max_quota) || old.period_type !== row.period_type;
      if (quotaChanged) {
        await client.query(
          `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, metadata)
           VALUES ($1, 'UPDATE_PRODUCT_QUOTA', 'product', $2, $3::jsonb)`,
          [
            actor.id,
            row.id,
            JSON.stringify({
              product_name: row.name,
              old_max_quota: Number(old.max_quota),
              new_max_quota: Number(row.max_quota),
              old_period_type: old.period_type,
              new_period_type: row.period_type,
            }),
          ],
        );
      }

      const detailChanged = old.name !== row.name || old.unit !== row.unit;
      if (detailChanged) {
        await client.query(
          `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, metadata)
           VALUES ($1, 'UPDATE_PRODUCT', 'product', $2, $3::jsonb)`,
          [
            actor.id,
            row.id,
            JSON.stringify({
              product_name: row.name,
              old_name: old.name,
              new_name: row.name,
              old_unit: old.unit,
              new_unit: row.unit,
            }),
          ],
        );
      }
      return mapProduct(row);
    });
    if (!product) return { ok: false, error: "Produk tidak ditemukan." };
    return { ok: true, data: product };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        ok: false,
        error: "Nama produk sudah digunakan.",
        fieldErrors: { name: "Nama produk sudah digunakan." },
      };
    }
    throw error;
  }
}

export async function setProductActive(
  actor: SessionUser,
  productId: string,
  active: boolean,
): Promise<ActionResult<ReturnType<typeof mapProduct>>> {
  const product = await withTransaction(async (client) => {
    const existing = await client.query<ProductRow>(
      "SELECT * FROM products WHERE id = $1 FOR UPDATE",
      [productId],
    );
    const old = existing.rows[0];
    if (!old) return null;
    const updated = await client.query<ProductRow>(
      "UPDATE products SET is_active = $2, updated_at = NOW() WHERE id = $1 RETURNING *",
      [productId, active],
    );
    const row = updated.rows[0];
    await client.query(
      `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, metadata)
       VALUES ($1, $2, 'product', $3, $4::jsonb)`,
      [
        actor.id,
        active ? "ACTIVATE_PRODUCT" : "DEACTIVATE_PRODUCT",
        row.id,
        JSON.stringify({ product_name: row.name }),
      ],
    );
    return mapProduct(row);
  });
  if (!product) return { ok: false, error: "Produk tidak ditemukan." };
  return { ok: true, data: product };
}
