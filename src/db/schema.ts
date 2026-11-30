import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const workspaces = sqliteTable("workspaces", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull(),
  name: text("name").notNull(),
  hexColor: text("hex_color").notNull().default("#6366F1"),
  iconName: text("icon_name").notNull().default("planet-outline"),
  isShared: integer("is_shared", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const workspaceMembers = sqliteTable("workspace_members", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").notNull(),
  userId: text("user_id").notNull(),
  role: text("role").notNull().default("viewer"),
  createdAt: text("created_at").notNull(),
});

export const tasks = sqliteTable("tasks", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").notNull(),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  completed: integer("completed", { mode: "boolean" }).notNull().default(false),
  dueDate: text("due_date"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const notes = sqliteTable("notes", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").notNull(),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  encryptedContent: text("encrypted_content").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const transactions = sqliteTable("transactions", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").notNull(),
  userId: text("user_id").notNull(),
  amountCents: integer("amount_cents").notNull(),
  category: text("category").notNull(),
  type: text("type").notNull().default("expense"),
  encryptedNote: text("encrypted_note"),
  occurredAt: text("occurred_at").notNull(),
  createdAt: text("created_at").notNull(),
});

export const debts = sqliteTable("debts", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").notNull(),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  principalCents: integer("principal_cents").notNull(),
  remainingCents: integer("remaining_cents").notNull(),
  annualInterestBps: integer("annual_interest_bps").notNull(),
  termMonths: integer("term_months").notNull(),
  emiCents: integer("emi_cents").notNull(),
  createdAt: text("created_at").notNull(),
});

export const debtLedger = sqliteTable("debt_ledger", {
  id: text("id").primaryKey(),
  debtId: text("debt_id").notNull(),
  workspaceId: text("workspace_id").notNull(),
  userId: text("user_id").notNull(),
  paymentCents: integer("payment_cents").notNull(),
  principalPaidCents: integer("principal_paid_cents").notNull(),
  interestPaidCents: integer("interest_paid_cents").notNull(),
  paidAt: text("paid_at").notNull(),
});

export const reminders = sqliteTable("reminders", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").notNull(),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  rruleString: text("rrule_string"),
  nextTriggerAt: text("next_trigger_at").notNull(),
  createdAt: text("created_at").notNull(),
});

export type WorkspaceRow = typeof workspaces.$inferSelect;
export type NewWorkspaceRow = typeof workspaces.$inferInsert;
