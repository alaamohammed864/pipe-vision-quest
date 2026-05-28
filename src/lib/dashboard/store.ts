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
export type ViewMode = "3d" | "pid";

export interface Annotation {
  id: string;
  pos: [number, number, number];
  text: string;
  color: string;
  createdAt: number;
}

export interface DashboardState {
  /* UI */
  tab: Tab;
  loadCase: LoadCase;
  result: ResultMode;
  theme: Theme;
  lang: Lang;
  view: ViewMode;
  /* viewer */
  autoRotate: boolean;
  animPlaying: boolean;
  wireframe: boolean;
  shadows: boolean;
  labels: boolean;
  xrayMode: boolean;
  deformScale: number;
  rotSpeed: number;
  stressThreshold: number;
  visibility: Record<string, boolean>;
  /* selection */
  selectedId: string | null;
  selectedSupport: string | null;
  isolateId: string | null;
  highlightStressBand: string | null;
  /* annotations */
  annotationMode: boolean;
  annotations: Annotation[];
  /* misc */
  showShortcuts: boolean;
  showReport: boolean;
  pinnedInfo: boolean;
  /* setters */
  set<K extends keyof DashboardState>(k: K, v: DashboardState[K]): void;
  toggle(k: keyof DashboardState): void;
  toggleVisibility(group: string): void;
  addAnnotation(a: Omit<Annotation, "id" | "createdAt">): void;
  updateAnnotation(id: string, patch: Partial<Annotation>): void;
  removeAnnotation(id: string): void;
  clearAnnotations(): void;
}

const VIS_GROUPS = ["tower", "hex", "tank", "vessel", "valve", "pipes", "structure", "instrument", "support"] as const;

export const useDashboard = create<DashboardState>((set) => ({
  tab: "Results",
  loadCase: "Operating",
  result: "Stresses",
  theme: "dark",
  lang: "en",
  view: "3d",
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
  annotationMode: false,
  annotations: [],
  showShortcuts: false,
  showReport: false,
  pinnedInfo: false,

  set: (k, v) => set({ [k]: v } as Partial<DashboardState>),
  toggle: (k) => set((s) => ({ [k]: !s[k as keyof DashboardState] } as Partial<DashboardState>)),
  toggleVisibility: (g) =>
    set((s) => ({ visibility: { ...s.visibility, [g]: !s.visibility[g] } })),
  addAnnotation: (a) =>
    set((s) => ({
      annotations: [
        ...s.annotations,
        { ...a, id: `A-${(s.annotations.length + 1).toString().padStart(3, "0")}`, createdAt: Date.now() },
      ],
    })),
  updateAnnotation: (id, patch) =>
    set((s) => ({ annotations: s.annotations.map((a) => (a.id === id ? { ...a, ...patch } : a)) })),
  removeAnnotation: (id) => set((s) => ({ annotations: s.annotations.filter((a) => a.id !== id) })),
  clearAnnotations: () => set({ annotations: [] }),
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
