import type { WorkspaceRow } from "@/db/schema";
import { useThemeStore } from "@/stores/useThemeStore";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";
import { SupabaseConnector } from "@/sync/SupabaseConnector";

const mockWorkspaces: WorkspaceRow[] = [
  {
    id: "ws-personal-default",
    ownerId: "local-owner",
    name: "Personal Vault",
    hexColor: "#6366F1",
    iconName: "shield-checkmark-outline",
    isShared: false,
    createdAt: "2026-11-30T00:00:00.000Z",
    updatedAt: "2026-11-30T00:00:00.000Z",
  },
  {
    id: "ws-shared-home",
    ownerId: "local-owner",
    name: "Home & Duo",
    hexColor: "#10B981",
    iconName: "home-outline",
    isShared: true,
    createdAt: "2026-11-30T00:00:00.000Z",
    updatedAt: "2026-11-30T00:00:00.000Z",
  },
];

jest.mock("nativewind", () => ({
  vars: (obj: Record<string, string>) => obj,
}));

jest.mock("@/db/client", () => ({
  initializeLocalDatabase: jest.fn().mockResolvedValue(undefined),
  db: {
    select: () => ({
      from: jest.fn().mockResolvedValue([...mockWorkspaces]),
    }),
    insert: () => ({
      values: jest.fn().mockResolvedValue(undefined),
    }),
  },
}));

jest.mock("@/sync/powerSync", () => ({
  connectPowerSync: jest.fn().mockResolvedValue(false),
  disconnectPowerSync: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("@powersync/react-native", () => ({
  UpdateType: {
    PUT: "PUT",
    PATCH: "PATCH",
    DELETE: "DELETE",
  },
}));

describe("Phase 2: Local-First Workspace Engine & Dynamic Theming", () => {
  beforeEach(() => {
    useThemeStore.getState().resetAccentColor();
    useWorkspaceStore.setState({
      workspaces: [],
      activeWorkspaceId: null,
      isLoading: false,
      syncStatus: "offline",
    });
  });

  it("loads local workspaces and injects the active workspace accent color", async () => {
    await useWorkspaceStore.getState().loadWorkspaces();

    const state = useWorkspaceStore.getState();
    expect(state.workspaces).toHaveLength(2);
    expect(state.activeWorkspaceId).toBe("ws-personal-default");
    expect(useThemeStore.getState().accentColor).toBe("#6366F1");
  });

  it("switches workspaces and dynamically updates ThemeStore accent color", async () => {
    await useWorkspaceStore.getState().loadWorkspaces();

    useWorkspaceStore.getState().selectWorkspace("ws-shared-home");
    expect(useWorkspaceStore.getState().activeWorkspaceId).toBe("ws-shared-home");
    expect(useThemeStore.getState().accentColor).toBe("#10B981");
  });

  it("creates a new local workspace, selects it, and shifts app accent color", async () => {
    await useWorkspaceStore.getState().loadWorkspaces();

    const created = await useWorkspaceStore.getState().createWorkspace({
      name: "Side Hustle",
      hexColor: "#f59e0b",
      isShared: false,
    });

    expect(created).not.toBeNull();
    expect(created?.hexColor).toBe("#F59E0B");
    expect(useWorkspaceStore.getState().activeWorkspaceId).toBe(created?.id);
    expect(useThemeStore.getState().accentColor).toBe("#F59E0B");
  });

  it("returns null credentials in SupabaseConnector when env vars are absent", async () => {
    const connector = new SupabaseConnector();
    const creds = await connector.fetchCredentials();
    expect(creds).toBeNull();
  });
});
