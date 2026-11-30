import { vars } from "nativewind";
import { create } from "zustand";

export const DEFAULT_ACCENT_COLOR = "#6366F1";

const HEX_COLOR_REGEX = /^#([0-9A-Fa-f]{6})$/;

export interface ThemeState {
  colorScheme: "dark";
  accentColor: string;
  setAccentColor: (hexColor: string) => void;
  resetAccentColor: () => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  colorScheme: "dark",
  accentColor: DEFAULT_ACCENT_COLOR,
  setAccentColor: (hexColor: string) => {
    const normalized = hexColor.trim();
    if (!HEX_COLOR_REGEX.test(normalized)) {
      return;
    }
    set({ accentColor: normalized.toUpperCase() });
  },
  resetAccentColor: () => set({ accentColor: DEFAULT_ACCENT_COLOR }),
}));

export function getThemeVariables(accentColor: string) {
  return vars({
    "--accent-color": accentColor,
  });
}
