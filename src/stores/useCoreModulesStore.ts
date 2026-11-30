import { eq } from "drizzle-orm";
import { create } from "zustand";
import { db } from "@/db/client";
import { notes, reminders, tasks } from "@/db/schema";
import {
  decryptText,
  encryptText,
  getOrCreateWorkspaceKey,
} from "@/services/crypto";
import {
  buildRRuleString,
  computeNextOccurrence,
  type ReminderFrequency,
  scheduleReminderNotification,
} from "@/services/notifications";

export interface TaskItem {
  id: string;
  workspaceId: string;
  userId: string;
  title: string;
  completed: boolean;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DecryptedNoteItem {
  id: string;
  workspaceId: string;
  userId: string;
  title: string;
  content: string;
  encryptedContent: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReminderItem {
  id: string;
  workspaceId: string;
  userId: string;
  title: string;
  rruleString: string | null;
  nextTriggerAt: string;
  createdAt: string;
}

export interface CoreModulesState {
  tasks: TaskItem[];
  notes: DecryptedNoteItem[];
  reminders: ReminderItem[];
  isLoading: boolean;

  loadWorkspaceData: (workspaceId: string) => Promise<void>;
  addTask: (
    workspaceId: string,
    title: string,
    userId?: string,
    dueDate?: string | null
  ) => Promise<TaskItem | null>;
  toggleTask: (taskId: string) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;

  addNote: (
    workspaceId: string,
    title: string,
    plaintextContent: string,
    userId?: string
  ) => Promise<DecryptedNoteItem | null>;
  deleteNote: (noteId: string) => Promise<void>;

  addReminder: (
    workspaceId: string,
    title: string,
    frequency: ReminderFrequency,
    triggerDate?: Date,
    userId?: string
  ) => Promise<ReminderItem | null>;
  deleteReminder: (reminderId: string) => Promise<void>;
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export const useCoreModulesStore = create<CoreModulesState>((set, get) => ({
  tasks: [],
  notes: [],
  reminders: [],
  isLoading: false,

  loadWorkspaceData: async (workspaceId: string) => {
    set({ isLoading: true });
    try {
      const [taskRows, noteRows, reminderRows, keyHex] = await Promise.all([
        db.select().from(tasks).where(eq(tasks.workspaceId, workspaceId)),
        db.select().from(notes).where(eq(notes.workspaceId, workspaceId)),
        db.select().from(reminders).where(eq(reminders.workspaceId, workspaceId)),
        getOrCreateWorkspaceKey(workspaceId),
      ]);

      const decryptedNotes: DecryptedNoteItem[] = noteRows.map((row) => {
        let content = "[Encrypted]";
        try {
          content = decryptText(row.encryptedContent, keyHex);
        } catch {
          content = "[Unable to decrypt with current key]";
        }
        return {
          ...row,
          content,
        };
      });

      set({
        tasks: taskRows,
        notes: decryptedNotes,
        reminders: reminderRows,
        isLoading: false,
      });
    } catch {
      set({ isLoading: false });
    }
  },

  addTask: async (
    workspaceId: string,
    title: string,
    userId = "local-owner",
    dueDate = null
  ) => {
    const trimmed = title.trim();
    if (!trimmed) return null;

    const now = new Date().toISOString();
    const row: TaskItem = {
      id: createId("task"),
      workspaceId,
      userId,
      title: trimmed,
      completed: false,
      dueDate,
      createdAt: now,
      updatedAt: now,
    };

    await db.insert(tasks).values(row);
    set((s) => ({ tasks: [row, ...s.tasks] }));
    return row;
  },

  toggleTask: async (taskId: string) => {
    const previousTasks = get().tasks;
    const target = previousTasks.find((t) => t.id === taskId);
    if (!target) return;

    const nextCompleted = !target.completed;
    const now = new Date().toISOString();

    set((s) => ({
      tasks: s.tasks.map((t) =>
        t.id === taskId ? { ...t, completed: nextCompleted, updatedAt: now } : t
      ),
    }));

    try {
      await db
        .update(tasks)
        .set({ completed: nextCompleted, updatedAt: now })
        .where(eq(tasks.id, taskId));
    } catch (error) {
      set({ tasks: previousTasks });
      throw error;
    }
  },

  deleteTask: async (taskId: string) => {
    const previousTasks = get().tasks;
    set((s) => ({ tasks: s.tasks.filter((t) => t.id !== taskId) }));
    try {
      await db.delete(tasks).where(eq(tasks.id, taskId));
    } catch (error) {
      set({ tasks: previousTasks });
      throw error;
    }
  },

  addNote: async (
    workspaceId: string,
    title: string,
    plaintextContent: string,
    userId = "local-owner"
  ) => {
    const trimmedTitle = title.trim();
    const trimmedContent = plaintextContent.trim();
    if (!trimmedTitle || !trimmedContent) return null;

    const keyHex = await getOrCreateWorkspaceKey(workspaceId);
    const encryptedContent = encryptText(trimmedContent, keyHex);
    const now = new Date().toISOString();

    const dbRow = {
      id: createId("note"),
      workspaceId,
      userId,
      title: trimmedTitle,
      encryptedContent,
      createdAt: now,
      updatedAt: now,
    };

    await db.insert(notes).values(dbRow);

    const item: DecryptedNoteItem = {
      ...dbRow,
      content: trimmedContent,
    };
    set((s) => ({ notes: [item, ...s.notes] }));
    return item;
  },

  deleteNote: async (noteId: string) => {
    const previousNotes = get().notes;
    set((s) => ({ notes: s.notes.filter((n) => n.id !== noteId) }));
    try {
      await db.delete(notes).where(eq(notes.id, noteId));
    } catch (error) {
      set({ notes: previousNotes });
      throw error;
    }
  },

  addReminder: async (
    workspaceId: string,
    title: string,
    frequency: ReminderFrequency,
    triggerDate: Date = new Date(Date.now() + 60 * 60 * 1000),
    userId = "local-owner"
  ) => {
    const trimmed = title.trim();
    if (!trimmed) return null;

    const rruleString =
      frequency === "once" ? null : buildRRuleString(frequency, triggerDate);
    const nextDate = rruleString
      ? (computeNextOccurrence(rruleString, new Date()) ?? triggerDate)
      : triggerDate;

    const now = new Date().toISOString();
    const row: ReminderItem = {
      id: createId("rem"),
      workspaceId,
      userId,
      title: trimmed,
      rruleString,
      nextTriggerAt: nextDate.toISOString(),
      createdAt: now,
    };

    await db.insert(reminders).values(row);
    await scheduleReminderNotification(trimmed, nextDate, workspaceId).catch(
      () => null
    );

    set((s) => ({ reminders: [row, ...s.reminders] }));
    return row;
  },

  deleteReminder: async (reminderId: string) => {
    const previousReminders = get().reminders;
    set((s) => ({
      reminders: s.reminders.filter((r) => r.id !== reminderId),
    }));
    try {
      await db.delete(reminders).where(eq(reminders.id, reminderId));
    } catch (error) {
      set({ reminders: previousReminders });
      throw error;
    }
  },
}));
