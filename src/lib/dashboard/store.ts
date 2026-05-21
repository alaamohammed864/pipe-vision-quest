/**
 * Central dashboard state (zustand) — replaces dozens of globals.
 * #4 / #78 — clear ownership, easy to mock for tests.
 */
import { create } from "zustand";
import type { LoadCase } from "@/data/plantModel";

export type ResultMode = "Stresses" | "Displacements" | "Reactions" | "Forces";
export type Tab = "Input" | "Calculate" | "Results" | "Isometry";
export type Theme = "dark" | "light";
export type Lang = "en" | "ar";

export interface DashboardState {
  /* UI */
  tab: Tab;
  loadCase: LoadCase;
  result: ResultMode;
  theme: Theme;
  lang: Lang;
  /* viewer */
  autoRotate: boolean;
  animPlaying: boolean;
  wireframe: boolean;
  shadows: boolean;
  labels: boolean;
  xrayMode: boolean;             // #44
  deformScale: number;           // #24
  rotSpeed: number;
  stressThreshold: number;       // #13  (0..1)
  visibility: Record<string, boolean>;
  /* selection */
  selectedId: string | null;
  selectedSupport: string | null;
  isolateId: string | null;      // #58
  highlightStressBand: string | null;
  /* misc */
  showShortcuts: boolean;
  showReport: boolean;
  pinnedInfo: boolean;           // #16
  /* setters */
  set<K extends keyof DashboardState>(k: K, v: DashboardState[K]): void;
  toggle(k: keyof DashboardState): void;
  toggleVisibility(group: string): void;
}

const VIS_GROUPS = ["tower", "hex", "tank", "vessel", "valve", "pipes", "structure", "instrument", "support"] as const;

export const useDashboard = create<DashboardState>((set) => ({
  tab: "Results",
  loadCase: "Operating",
  result: "Stresses",
  theme: "dark",
  lang: "en",
  autoRotate: false,
  animPlaying: false,
  wireframe: false,
  shadows: true,
  labels: true,
  xrayMode: false,
  deformScale: 20,
  rotSpeed: 0.0018,
  stressThreshold: 0.75,
  visibility: Object.fromEntries(VIS_GROUPS.map((g) => [g, true])),
  selectedId: null,
  selectedSupport: null,
  isolateId: null,
  highlightStressBand: null,
  showShortcuts: false,
  showReport: false,
  pinnedInfo: false,

  set: (k, v) => set({ [k]: v } as Partial<DashboardState>),
  toggle: (k) => set((s) => ({ [k]: !s[k as keyof DashboardState] } as Partial<DashboardState>)),
  toggleVisibility: (g) =>
    set((s) => ({ visibility: { ...s.visibility, [g]: !s.visibility[g] } })),
}));

/* Theme + lang side-effects (apply class / dir on document) */
if (typeof document !== "undefined") {
  useDashboard.subscribe((s) => {
    document.documentElement.classList.toggle("light", s.theme === "light");
    document.documentElement.classList.toggle("dark", s.theme === "dark");
    document.documentElement.dir = s.lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = s.lang;
  });
}
