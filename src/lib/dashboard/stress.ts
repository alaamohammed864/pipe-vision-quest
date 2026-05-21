/**
 * Engineering calculations (#21 / #66 / #80 / #83).
 * ASME B31.3 simplified stress check + cached gradient color interpolation.
 */
import type { PipeDef, LoadCase } from "@/data/plantModel";
import { LOAD_MULTIPLIERS } from "@/data/plantModel";

/**
 * ASME B31.3 simplified combined stress.
 *   S = SIF · ( P·D / (2·t)  +  M / Z )
 * Returns stress (MPa) and ratio = S / S_allow, clamped 0..1.2 (#41).
 */
export function calcStress(p: PipeDef, loadCase: LoadCase) {
  const D_mm = p.radius * 2 * 1000;           // outer diameter mm
  const t_mm = p.thickness;                   // wall mm
  const r_mm = D_mm / 2;
  const I = (Math.PI / 4) * (r_mm ** 4 - (r_mm - t_mm) ** 4); // mm^4
  const Z = I / r_mm;                                          // mm^3

  const mult = LOAD_MULTIPLIERS[loadCase] ?? 1;
  const P_MPa = (p.pressure * mult) * 0.1;     // bar→MPa
  const M_Nmm = p.moment * mult * 1000;        // N·m → N·mm

  const hoop  = (P_MPa * D_mm) / (2 * t_mm);
  const bend  = M_Nmm / Z;
  const S     = p.sif * (hoop + bend);
  const ratio = Math.min(1.2, Math.max(0, S / p.allowable));
  return { stress: S, ratio, hoop, bend };
}

/* ---------- Cached gradient color (#80 / #83) ---------- */
const STOPS: Array<[number, [number, number, number]]> = [
  [0.00, [26, 107, 255]],   // blue   – calm
  [0.25, [0, 204, 102]],    // green  – low
  [0.50, [255, 204, 0]],    // yellow – moderate
  [0.75, [255, 107, 0]],    // orange – warn
  [1.00, [255, 34, 68]],    // red    – critical
];
const COLOR_CACHE = new Map<number, number>();

export function stressColor(ratio: number): number {
  const key = Math.round(Math.max(0, Math.min(1, ratio)) * 200);
  const c = COLOR_CACHE.get(key);
  if (c !== undefined) return c;

  const r = key / 200;
  let lo = STOPS[0], hi = STOPS[STOPS.length - 1];
  for (let i = 0; i < STOPS.length - 1; i++) {
    if (r >= STOPS[i][0] && r <= STOPS[i + 1][0]) {
      lo = STOPS[i]; hi = STOPS[i + 1]; break;
    }
  }
  const span = hi[0] - lo[0] || 1;
  const t = (r - lo[0]) / span;
  const rr = Math.round(lo[1][0] + (hi[1][0] - lo[1][0]) * t);
  const gg = Math.round(lo[1][1] + (hi[1][1] - lo[1][1]) * t);
  const bb = Math.round(lo[1][2] + (hi[1][2] - lo[1][2]) * t);
  const hex = (rr << 16) | (gg << 8) | bb;
  COLOR_CACHE.set(key, hex);
  return hex;
}

export function stressColorCss(ratio: number): string {
  return "#" + stressColor(ratio).toString(16).padStart(6, "0");
}

export function stressBand(ratio: number): "ok" | "low" | "mid" | "warn" | "high" {
  if (ratio >= 0.95) return "high";
  if (ratio >= 0.75) return "warn";
  if (ratio >= 0.50) return "mid";
  if (ratio >= 0.25) return "low";
  return "ok";
}
