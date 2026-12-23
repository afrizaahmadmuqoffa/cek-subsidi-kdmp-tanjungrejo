import bcrypt from "bcryptjs";
import { firstIssue, type ActionResult } from "@/lib/action-result";
import { queryRows, withTransaction } from "@/lib/db";
import {
  isUuid,
  mapUser,
  paginationFor,
  type UserRow,
} from "@/lib/queries/shared";
import { validateRoleChange, validateUserDeactivation } from "@/lib/rules";
import type { Role, SessionUser, User } from "@/lib/types";
import {
  passwordChangeSchema,
  passwordResetSchema,
  userCreateSchema,
  userEditSchema,
} from "@/lib/validators";

export interface UserList {
  rows: User[];
  total: number;
  totalAll: number;
  page: number;
  pageCount: number;
}

export interface UserFilters {
  search?: string;
  role?: "ALL" | Role;
  status?: "ALL" | "ACTIVE" | "INACTIVE";
  page?: number;
}

export async function listUsers(filters: UserFilters): Promise<UserList> {
  const { limit, offset } = paginationFor(filters.page ?? 1);
  const conditions: string[] = [];
  const params: unknown[] = [];
  const add = (sql: string, value: unknown) => {
    params.push(value);
    conditions.push(sql.replaceAll("$?", `$${params.length}`));
  };
  const search = (filters.search ?? "").trim().toLowerCase();
  if (search) {
    add("(LOWER(full_name) LIKE $? OR LOWER(username) LIKE $?)", `%${search}%`);
  }
  if (filters.role && filters.role !== "ALL") add("role = $?", filters.role);
  if (filters.status === "ACTIVE") conditions.push("is_active = TRUE");
  if (filters.status === "INACTIVE") conditions.push("is_active = FALSE");
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const result = await withTransaction(async (client) => {
    const count = await client.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total FROM users ${where}`,
      params,
    );
    const all = await client.query<{ total: number }>("SELECT COUNT(*)::int AS total FROM users");
    const rows = await client.query<UserRow>(
      `SELECT id, full_name, username, role, is_active, created_at, updated_at
       FROM users ${where}
       ORDER BY full_name ASC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    );
    return {
      total: Number(count.rows[0]?.total ?? 0),
      totalAll: Number(all.rows[0]?.total ?? 0),
      rows: rows.rows.map(mapUser),
    };
  });
  return {
    ...result,
    page: Math.max(1, filters.page ?? 1),
    pageCount: Math.max(1, Math.ceil(result.total / limit)),
  };
}

export async function listAllUsers(): Promise<User[]> {
  const rows = await queryRows<UserRow>(
    "SELECT id, full_name, username, role, is_active, created_at, updated_at FROM users ORDER BY full_name ASC",
  );
  return rows.map(mapUser);
}

function uniqueViolation(error: unknown): boolean {
  return Boolean(error && typeof error === "object" && "code" in error && error.code === "23505");
}

export async function createUser(
  actor: SessionUser,
  input: {
    full_name: string;
    username: string;
    role: Role;
    password: string;
  },
): Promise<ActionResult<User>> {
  const parsed = userCreateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Periksa kembali data akun.", fieldErrors: firstIssue(parsed.error) };
  }
  const hash = await bcrypt.hash(parsed.data.password, 10);
  try {
    const user = await withTransaction(async (client) => {
      const inserted = await client.query<UserRow>(
        `INSERT INTO users (full_name, username, password_hash, role, is_active)
         VALUES ($1, $2, $3, $4, TRUE)
         RETURNING id, full_name, username, role, is_active, created_at, updated_at`,
        [parsed.data.full_name, parsed.data.username, hash, parsed.data.role],
      );
      const row = inserted.rows[0];
      await client.query(
        `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, metadata)
         VALUES ($1, 'CREATE_USER', 'user', $2, $3::jsonb)`,
        [
          actor.id,
          row.id,
          JSON.stringify({ username: row.username, full_name: row.full_name, role: row.role }),
        ],
      );
      return mapUser(row);
    });
    return { ok: true, data: user };
  } catch (error) {
    if (uniqueViolation(error)) {
      return {
        ok: false,
        error: "Username sudah digunakan.",
        fieldErrors: { username: "Username sudah digunakan." },
      };
    }
    throw error;
  }
}

export async function updateUser(
  actor: SessionUser,
  userId: string,
  input: { full_name: string; role: Role },
): Promise<ActionResult<User>> {
  if (!isUuid(userId)) return { ok: false, error: "Pengguna tidak ditemukan." };
  const parsed = userEditSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Periksa kembali data akun.", fieldErrors: firstIssue(parsed.error) };
  }
  return withTransaction(async (client) => {
    const admins = await client.query<UserRow>(
      "SELECT * FROM users WHERE role = 'ADMIN' AND is_active = TRUE FOR UPDATE",
    );
    const allUsers = admins.rows.map(mapUser);
    const existing = await client.query<UserRow>("SELECT * FROM users WHERE id = $1", [userId]);
    const old = existing.rows[0];
    if (!old) return { ok: false, error: "Pengguna tidak ditemukan." };
    const guard = validateRoleChange(
      { role: old.role, is_active: old.is_active },
      parsed.data.role,
      allUsers,
    );
    if (guard && old.id === actor.id) {
      return { ok: false, error: "Anda tidak dapat menurunkan peran akun sendiri sebagai Admin terakhir." };
    }
    if (guard) return { ok: false, error: guard };

    const updated = await client.query<UserRow>(
      `UPDATE users SET full_name = $2, role = $3, updated_at = NOW()
       WHERE id = $1
       RETURNING id, full_name, username, role, is_active, created_at, updated_at`,
      [userId, parsed.data.full_name, parsed.data.role],
    );
    const row = updated.rows[0];
    await client.query(
      `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, metadata)
       VALUES ($1, 'UPDATE_USER', 'user', $2, $3::jsonb)`,
      [
        actor.id,
        row.id,
        JSON.stringify({
          username: row.username,
          old_full_name: old.full_name,
          new_full_name: row.full_name,
          old_role: old.role,
          new_role: row.role,
        }),
      ],
    );
    return { ok: true, data: mapUser(row) };
  });
}

export async function resetUserPassword(
  actor: SessionUser,
  userId: string,
  input: { password: string; confirm_password: string },
): Promise<ActionResult<User>> {
  if (!isUuid(userId)) return { ok: false, error: "Pengguna tidak ditemukan." };
  const parsed = passwordResetSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Periksa kembali password baru.", fieldErrors: firstIssue(parsed.error) };
  }
  const hash = await bcrypt.hash(parsed.data.password, 10);
  return withTransaction(async (client) => {
    const updated = await client.query<UserRow>(
      `UPDATE users SET password_hash = $2, updated_at = NOW()
       WHERE id = $1
       RETURNING id, full_name, username, role, is_active, created_at, updated_at`,
      [userId, hash],
    );
    const row = updated.rows[0];
    if (!row) return { ok: false, error: "Pengguna tidak ditemukan." };
    await client.query(
      `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, metadata)
       VALUES ($1, 'RESET_PASSWORD', 'user', $2, $3::jsonb)`,
      [actor.id, row.id, JSON.stringify({ username: row.username })],
    );
    return { ok: true, data: mapUser(row) };
  });
}

export async function setUserActive(
  actor: SessionUser,
  userId: string,
  active: boolean,
): Promise<ActionResult<User>> {
  if (!isUuid(userId)) return { ok: false, error: "Pengguna tidak ditemukan." };
  return withTransaction(async (client) => {
    const admins = await client.query<UserRow>(
      "SELECT * FROM users WHERE role = 'ADMIN' AND is_active = TRUE FOR UPDATE",
    );
    const existing = await client.query<UserRow>("SELECT * FROM users WHERE id = $1", [userId]);
    const old = existing.rows[0];
    if (!old) return { ok: false, error: "Pengguna tidak ditemukan." };
    if (!active) {
      const guard = validateUserDeactivation(
        actor,
        { id: old.id, role: old.role, is_active: old.is_active },
        admins.rows.map(mapUser),
      );
      if (guard) return { ok: false, error: guard };
    }
    const updated = await client.query<UserRow>(
      `UPDATE users SET is_active = $2, updated_at = NOW()
       WHERE id = $1
       RETURNING id, full_name, username, role, is_active, created_at, updated_at`,
      [userId, active],
    );
    const row = updated.rows[0];
    await client.query(
      `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, metadata)
       VALUES ($1, $2, 'user', $3, $4::jsonb)`,
      [
        actor.id,
        active ? "ACTIVATE_USER" : "DEACTIVATE_USER",
        row.id,
        JSON.stringify({ username: row.username, full_name: row.full_name }),
      ],
    );
    return { ok: true, data: mapUser(row) };
  });
}

export async function changeOwnPassword(
  actor: SessionUser,
  input: { current_password: string; password: string; confirm_password: string },
): Promise<ActionResult<null>> {
  const parsed = passwordChangeSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Periksa kembali perubahan password.", fieldErrors: firstIssue(parsed.error) };
  }
  return withTransaction(async (client) => {
    const row = await client.query<{ password_hash: string }>(
      "SELECT password_hash FROM users WHERE id = $1 FOR UPDATE",
      [actor.id],
    );
    const hash = row.rows[0]?.password_hash;
    if (!hash || !(await bcrypt.compare(parsed.data.current_password, hash))) {
      return { ok: false, error: "Password saat ini tidak sesuai." };
    }
    const nextHash = await bcrypt.hash(parsed.data.password, 10);
    await client.query(
      "UPDATE users SET password_hash = $2, updated_at = NOW() WHERE id = $1",
      [actor.id, nextHash],
    );
    await client.query(
      `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, metadata)
       VALUES ($1, 'RESET_PASSWORD', 'user', $1, $2::jsonb)`,
      [actor.id, JSON.stringify({ username: actor.username, self: true })],
    );
    return { ok: true, data: null };
  });
}
