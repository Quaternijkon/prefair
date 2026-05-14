import { create } from "zustand";

export type Page =
  | { route: "project-list" }
  | { route: "decision-setup"; templateId?: string }
  | { route: "project-overview"; projectId: string }
  | { route: "dataset"; projectId: string }
  | { route: "option-board"; projectId: string }
  | { route: "criteria-lab"; projectId: string }
  | { route: "decision-funnel"; projectId: string }
  | { route: "decision-journal"; projectId?: string }
  | { route: "template-library" }
  | { route: "backup-center" }
  | { route: "competition-list"; projectId: string }
  | { route: "competition-create"; projectId: string }
  | { route: "competition-play"; projectId: string; competitionId: string }
  | { route: "competition-results"; projectId: string; competitionId: string }
  | { route: "competition-report"; projectId: string; competitionId: string }
  | { route: "settings" };

interface NavigationState {
  page: Page;
  history: Page[];
  navigate: (page: Page) => void;
  goBack: () => void;
  canGoBack: () => boolean;
}

export const useNavigation = create<NavigationState>((set, get) => ({
  page: { route: "project-list" },
  history: [],
  navigate: (page) => {
    set((s) => ({ page, history: [...s.history, s.page] }));
  },
  goBack: () => {
    const { history } = get();
    if (history.length > 0) {
      const prev = history[history.length - 1];
      set((s) => ({
        page: prev,
        history: s.history.slice(0, -1),
      }));
    }
  },
  canGoBack: () => get().history.length > 0,
}));
