import { openDatabaseSync } from "expo-sqlite";
import { drizzle } from "drizzle-orm/expo-sqlite";
import * as schema from "@/db/schema";

const sqlite = openDatabaseSync("lifeos_local.db");

export const db = drizzle(sqlite, { schema });

const BOOTSTRAP_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS workspaces (
    id TEXT PRIMARY KEY NOT NULL,
    owner_id TEXT NOT NULL,
    name TEXT NOT NULL,
    hex_color TEXT NOT NULL DEFAULT '#6366F1',
    icon_name TEXT NOT NULL DEFAULT 'planet-outline',
    is_shared INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS workspace_members (
    id TEXT PRIMARY KEY NOT NULL,
    workspace_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'viewer',
    created_at TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY NOT NULL,
    workspace_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0,
    due_date TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY NOT NULL,
    workspace_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    encrypted_content TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY NOT NULL,
    workspace_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    amount_cents INTEGER NOT NULL,
    category TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'expense',
    encrypted_note TEXT,
    occurred_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS debts (
    id TEXT PRIMARY KEY NOT NULL,
    workspace_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    principal_cents INTEGER NOT NULL,
    remaining_cents INTEGER NOT NULL,
    annual_interest_bps INTEGER NOT NULL,
    term_months INTEGER NOT NULL,
    emi_cents INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS debt_ledger (
    id TEXT PRIMARY KEY NOT NULL,
    debt_id TEXT NOT NULL,
    workspace_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    payment_cents INTEGER NOT NULL,
    principal_paid_cents INTEGER NOT NULL,
    interest_paid_cents INTEGER NOT NULL,
    paid_at TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS reminders (
    id TEXT PRIMARY KEY NOT NULL,
    workspace_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    rrule_string TEXT,
    next_trigger_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );`,
];

let initialized = false;

export async function initializeLocalDatabase(): Promise<void> {
  if (initialized) {
    return;
  }

  for (const sql of BOOTSTRAP_STATEMENTS) {
    sqlite.execSync(sql);
  }

  const existing = await db.select().from(schema.workspaces);
  if (existing.length === 0) {
    const now = new Date().toISOString();
    await db.insert(schema.workspaces).values([
      {
        id: "ws-personal-default",
        ownerId: "local-owner",
        name: "Personal Vault",
        hexColor: "#6366F1",
        iconName: "shield-checkmark-outline",
        isShared: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "ws-shared-home",
        ownerId: "local-owner",
        name: "Home & Duo",
        hexColor: "#10B981",
        iconName: "home-outline",
        isShared: true,
        createdAt: now,
        updatedAt: now,
      },
    ]);
  }

  initialized = true;
}
