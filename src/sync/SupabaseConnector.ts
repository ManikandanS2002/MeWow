import {
  type AbstractPowerSyncDatabase,
  type PowerSyncBackendConnector,
  UpdateType,
} from "@powersync/react-native";
import { getSupabaseClient } from "@/sync/supabaseClient";

export class SupabaseConnector implements PowerSyncBackendConnector {
  async fetchCredentials() {
    const supabase = getSupabaseClient();
    const endpoint = process.env.EXPO_PUBLIC_POWERSYNC_URL;

    if (!supabase || !endpoint) {
      return null;
    }

    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error || !session) {
      return null;
    }

    return {
      endpoint,
      token: session.access_token,
      expiresAt: session.expires_at
        ? new Date(session.expires_at * 1000)
        : undefined,
    };
  }

  async uploadData(database: AbstractPowerSyncDatabase): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return;
    }

    const transaction = await database.getNextCrudTransaction();
    if (!transaction) {
      return;
    }

    try {
      for (const op of transaction.crud) {
        const table = supabase.from(op.table);

        if (op.op === UpdateType.PUT) {
          const { error } = await table.upsert({
            ...op.opData,
            id: op.id,
          });
          if (error) throw error;
        } else if (op.op === UpdateType.PATCH) {
          const { error } = await table
            .update(op.opData ?? {})
            .eq("id", op.id);
          if (error) throw error;
        } else if (op.op === UpdateType.DELETE) {
          const { error } = await table.delete().eq("id", op.id);
          if (error) throw error;
        }
      }

      await transaction.complete();
    } catch (error) {
      // Leave transaction in queue so PowerSync retries automatically when online
      throw error;
    }
  }
}
