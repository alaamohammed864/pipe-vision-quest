/**
 * Plant model data — extracted from monolithic dashboard (#3).
 * All geometry, supports, pipes and equipment defined declaratively so they
 * can be edited without touching the scene builder.
 */

export type Vec3 = readonly [number, number, number];

export interface EquipmentDef {
  id: string;
  kind: "tower" | "hex" | "tank" | "vessel";
  name: string;
  pos: Vec3;
  /** kind-specific dims */
  dims: Record<string, number>;
  rot?: number;
  meta: Record<string, string | number>;
}

export interface PipeDef {
  id: string;
  /** node ids the segment connects (informational) */
  from: string;
  to: string;
  p1: Vec3;
  p2: Vec3;
  /** outer radius in metres */
  radius: number;
  /** wall thickness in mm – used for ASME B31.3 stress calc (#21) */
  thickness: number;
  /** design pressure (bar) */
  pressure: number;
  /** bending moment (N·m) – sample data */
  moment: number;
  /** allowable stress (MPa) – material property */
  allowable: number;
  /** stress intensification factor (1 for straight pipe, >1 for fittings #66) */
  sif: number;
  service: string;
}

export interface SupportDef {
  id: string;
  type:
    | "Rigid Anchor"
    | "Spring Hanger"
    | "Guide"
    | "Rest"
    | "Strut";
  pos: Vec3;
  node: string;
  fx: number; fy: number; fz: number; // kN
  allowable: number;                   // kN
}

/* ------------------- EQUIPMENT ------------------- */
export const EQUIPMENT: EquipmentDef[] = [
  { id: "T-101", kind: "tower", name: "Distillation T-101", pos: [-6, 0, -1],
    dims: { h: 7, r: 1.1 }, meta: { Pressure: "15 bar", Temp: "350°C", Material: "CS A106-B", Trays: 28 } },
  { id: "T-102", kind: "tower", name: "Stripper T-102", pos: [-6, 0, 3],
    dims: { h: 5, r: 0.9 }, meta: { Pressure: "12 bar", Temp: "280°C", Material: "CS A106-B", Trays: 18 } },
  { id: "E-101", kind: "hex", name: "Feed/Effluent Exchanger", pos: [-1, 2.4, -0.5],
    dims: { length: 3.0, r: 0.55 }, meta: { Duty: "2.5 MW", Shell: "Steam 10 bar", Tube: "Process 50 bar", Area: "85 m²" } },
  { id: "E-102", kind: "hex", name: "Overhead Condenser", pos: [-1, 4.0, -0.5],
    dims: { length: 2.6, r: 0.45 }, meta: { Duty: "1.8 MW", Shell: "CW 4 bar", Tube: "Vapor 12 bar", Area: "60 m²" } },
  { id: "E-103", kind: "hex", name: "Reboiler", pos: [2.5, 1.4, -0.2],
    dims: { length: 2.2, r: 0.4 }, rot: Math.PI / 2,
    meta: { Duty: "3.1 MW", Shell: "Steam 15 bar", Tube: "Bottoms", Area: "72 m²" } },
  { id: "TK-101", kind: "tank", name: "Crude Day Tank", pos: [6, 0, 1],
    dims: { h: 3.5, r: 1.5 }, meta: { Capacity: "25 m³", Fluid: "Crude Oil", Level: "75%" } },
  { id: "TK-102", kind: "tank", name: "Slop Tank", pos: [6, 0, 5],
    dims: { h: 2.5, r: 1.1 }, meta: { Capacity: "9 m³", Fluid: "Slop", Level: "40%" } },
  { id: "V-101", kind: "vessel", name: "3-Phase Separator", pos: [1.5, 1.2, 1.5],
    dims: { length: 2.4, r: 0.55 }, meta: { Pressure: "8 bar", Temp: "80°C", Type: "3-Phase" } },
  { id: "V-102", kind: "vessel", name: "KO Drum", pos: [3.5, 1.0, -2],
    dims: { length: 1.8, r: 0.45 }, meta: { Pressure: "6 bar", Temp: "70°C", Type: "KO Drum" } },
];

/* ------------------- PIPES ------------------- */
/** Each segment stored explicitly (#3 / #82). */
export const PIPES: PipeDef[] = [
  // Tower T-101 → Heat Exchangers
  { id: "L-001-A", from: "T-101", to: "E-101", p1: [-6, 5.5, -1], p2: [-3, 5.5, -1],
    radius: 0.12, thickness: 7.1, pressure: 50, moment: 1200, allowable: 132.5, sif: 1.0, service: "Vapor" },
  { id: "L-001-B", from: "E-101", to: "E-102", p1: [-3, 5.5, -1], p2: [-1, 5.5, -1],
    radius: 0.12, thickness: 7.1, pressure: 50, moment: 1800, allowable: 132.5, sif: 1.6, service: "Vapor" },
  { id: "L-001-C", from: "E-102", to: "TK-101", p1: [-1, 5.5, -1], p2: [-1, 5.5, 1], 
    radius: 0.10, thickness: 6.0, pressure: 30, moment: 950, allowable: 132.5, sif: 1.0, service: "Condensate" },
  { id: "L-001-D", from: "TK-101", to: "TK-101", p1: [-1, 5.5, 1], p2: [6, 5.5, 1],
    radius: 0.10, thickness: 6.0, pressure: 30, moment: 2400, allowable: 132.5, sif: 1.0, service: "Condensate" },
  { id: "L-001-E", from: "TK-101", to: "TK-101", p1: [6, 5.5, 1], p2: [6, 3.5, 1],
    radius: 0.10, thickness: 6.0, pressure: 30, moment: 1100, allowable: 132.5, sif: 1.0, service: "Condensate" },
  // Reboiler return T-101 ↔ E-103
  { id: "L-002-A", from: "T-101", to: "E-103", p1: [-6, 0.4, -1], p2: [-6, 0.4, -2.2],
    radius: 0.14, thickness: 8.7, pressure: 55, moment: 3100, allowable: 132.5, sif: 1.0, service: "Bottoms" },
  { id: "L-002-B", from: "T-101", to: "E-103", p1: [-6, 0.4, -2.2], p2: [2.5, 0.4, -2.2],
    radius: 0.14, thickness: 8.7, pressure: 55, moment: 4800, allowable: 132.5, sif: 1.0, service: "Bottoms" },
  { id: "L-002-C", from: "E-103", to: "E-103", p1: [2.5, 0.4, -2.2], p2: [2.5, 1.4, -0.2],
    radius: 0.14, thickness: 8.7, pressure: 55, moment: 5600, allowable: 132.5, sif: 1.8, service: "Bottoms" },
  // Feed line to T-102
  { id: "L-003-A", from: "TK-102", to: "T-102", p1: [6, 1.2, 5], p2: [-1, 1.2, 5],
    radius: 0.08, thickness: 5.5, pressure: 25, moment: 720, allowable: 132.5, sif: 1.0, service: "Feed" },
  { id: "L-003-B", from: "T-102", to: "T-102", p1: [-1, 1.2, 5], p2: [-1, 1.2, 3],
    radius: 0.08, thickness: 5.5, pressure: 25, moment: 540, allowable: 132.5, sif: 1.0, service: "Feed" },
  { id: "L-003-C", from: "T-102", to: "T-102", p1: [-1, 1.2, 3], p2: [-6, 1.2, 3],
    radius: 0.08, thickness: 5.5, pressure: 25, moment: 920, allowable: 132.5, sif: 1.0, service: "Feed" },
  // T-102 → V-101 (overhead)
  { id: "L-004-A", from: "T-102", to: "V-101", p1: [-6, 4.5, 3], p2: [1.5, 4.5, 3],
    radius: 0.09, thickness: 5.8, pressure: 12, moment: 1850, allowable: 132.5, sif: 1.0, service: "Overhead" },
  { id: "L-004-B", from: "V-101", to: "V-101", p1: [1.5, 4.5, 3], p2: [1.5, 1.2, 3],
    radius: 0.09, thickness: 5.8, pressure: 12, moment: 1320, allowable: 132.5, sif: 1.5, service: "Overhead" },
  // V-101 → V-102 transfer
  { id: "L-005-A", from: "V-101", to: "V-102", p1: [1.5, 1.0, 1.5], p2: [3.5, 1.0, 1.5],
    radius: 0.07, thickness: 4.8, pressure: 6, moment: 380, allowable: 132.5, sif: 1.0, service: "Liquid" },
  { id: "L-005-B", from: "V-102", to: "V-102", p1: [3.5, 1.0, 1.5], p2: [3.5, 1.0, -2],
    radius: 0.07, thickness: 4.8, pressure: 6, moment: 460, allowable: 132.5, sif: 1.0, service: "Liquid" },
];

/* ------------------- SUPPORTS (#62 fixed: deterministic) ------------------- */
export const SUPPORTS: SupportDef[] = [
  { id: "S-01", type: "Rigid Anchor", node: "N-102",
    pos: [-3.5, 3.45, -1], fx:  1.25, fy: 18.42, fz: -0.81, allowable: 25 },
  { id: "S-02", type: "Guide", node: "N-118",
    pos: [-1, 3.45, 1],   fx: -2.10, fy: 12.88, fz:  1.44, allowable: 25 },
  { id: "S-03", type: "Spring Hanger", node: "N-127",
    pos: [ 4, 3.45, 1],   fx:  4.72, fy:  9.15, fz: -3.20, allowable: 12 },
  { id: "S-04", type: "Rest", node: "N-140",
    pos: [-3.5, 3.45,  3], fx:  0.88, fy: 22.60, fz:  0.33, allowable: 30 },
  { id: "S-05", type: "Strut", node: "N-156",
    pos: [ 1.5, 3.45,  3], fx: -1.44, fy:  7.94, fz:  2.11, allowable: 15 },
];

/* ------------------- LOAD CASES (#23) ------------------- */
export type LoadCase = "Operating" | "Cold" | "Thermal" | "Seismic" | "Wind";
export const LOAD_CASES: readonly LoadCase[] = ["Operating", "Cold", "Thermal", "Seismic", "Wind"];
export const LOAD_MULTIPLIERS: Record<LoadCase, number> = {
  Operating: 1.0,
  Cold:      0.45,
  Thermal:   0.9,
  Seismic:   1.35,
  Wind:      0.7,
};

/* ------------------- NATURAL FREQUENCIES (#26) ------------------- */
export const NATURAL_FREQUENCIES = [
  { mode: 1, freq: 4.82, participation: "61%" },
  { mode: 2, freq: 7.15, participation: "22%" },
  { mode: 3, freq: 11.40, participation: "9%" },
];
