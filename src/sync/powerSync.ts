import { PowerSyncDatabase } from "@powersync/react-native";
import { AppSchema } from "@/sync/powersyncSchema";
import { SupabaseConnector } from "@/sync/SupabaseConnector";
import { isSupabaseConfigured } from "@/sync/supabaseClient";

export const powerSyncDb = new PowerSyncDatabase({
  schema: AppSchema,
  database: {
    dbFilename: "lifeos_powersync.db",
  },
});

const connector = new SupabaseConnector();

export async function connectPowerSync(): Promise<boolean> {
  if (!isSupabaseConfigured() || !process.env.EXPO_PUBLIC_POWERSYNC_URL) {
    return false;
  }

  await powerSyncDb.connect(connector);
  return true;
}

export async function disconnectPowerSync(): Promise<void> {
  await powerSyncDb.disconnect();
}
