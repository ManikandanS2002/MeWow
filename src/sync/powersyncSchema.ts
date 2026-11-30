import { column, Schema, Table } from "@powersync/react-native";

const workspaces = new Table({
  owner_id: column.text,
  name: column.text,
  hex_color: column.text,
  icon_name: column.text,
  is_shared: column.integer,
  created_at: column.text,
  updated_at: column.text,
});

const workspace_members = new Table({
  workspace_id: column.text,
  user_id: column.text,
  role: column.text,
  created_at: column.text,
});

const tasks = new Table({
  workspace_id: column.text,
  user_id: column.text,
  title: column.text,
  completed: column.integer,
  due_date: column.text,
  created_at: column.text,
  updated_at: column.text,
});

const notes = new Table({
  workspace_id: column.text,
  user_id: column.text,
  title: column.text,
  encrypted_content: column.text,
  created_at: column.text,
  updated_at: column.text,
});

const transactions = new Table({
  workspace_id: column.text,
  user_id: column.text,
  amount_cents: column.integer,
  category: column.text,
  type: column.text,
  encrypted_note: column.text,
  occurred_at: column.text,
  created_at: column.text,
});

const debts = new Table({
  workspace_id: column.text,
  user_id: column.text,
  title: column.text,
  principal_cents: column.integer,
  remaining_cents: column.integer,
  annual_interest_bps: column.integer,
  term_months: column.integer,
  emi_cents: column.integer,
  created_at: column.text,
});

const debt_ledger = new Table({
  debt_id: column.text,
  workspace_id: column.text,
  user_id: column.text,
  payment_cents: column.integer,
  principal_paid_cents: column.integer,
  interest_paid_cents: column.integer,
  paid_at: column.text,
});

const reminders = new Table({
  workspace_id: column.text,
  user_id: column.text,
  title: column.text,
  rrule_string: column.text,
  next_trigger_at: column.text,
  created_at: column.text,
});

export const AppSchema = new Schema({
  workspaces,
  workspace_members,
  tasks,
  notes,
  transactions,
  debts,
  debt_ledger,
  reminders,
});

export type PowerSyncDatabaseSchema = (typeof AppSchema)["types"];
