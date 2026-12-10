import { create } from "zustand";
import type { FestivalThemeId } from "@/lib/utils/festivalThemes";

interface UiState {
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  festivalEffectsEnabled: boolean;
  festivalThemeOverride: FestivalThemeId | null;
  toggleSidebar: () => void;
  setMobileNavOpen: (open: boolean) => void;
  toggleFestivalEffects: () => void;
  setFestivalThemeOverride: (id: FestivalThemeId | null) => void;
}

export const useUiStore = create<UiState>((set) => ({
  sidebarCollapsed: false,
  mobileNavOpen: false,
  festivalEffectsEnabled: true,
  festivalThemeOverride: null,
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setMobileNavOpen: (open) => set({ mobileNavOpen: open }),
  toggleFestivalEffects: () =>
    set((state) => ({ festivalEffectsEnabled: !state.festivalEffectsEnabled })),
  setFestivalThemeOverride: (id) => set({ festivalThemeOverride: id }),
}));
