/**
 * CSV exporter (#22) + PNG screenshot helper (#47).
 */
import type { PipeDef, SupportDef, LoadCase } from "@/data/plantModel";
import { calcStress } from "./stress";

export function exportPipesCsv(pipes: PipeDef[], lc: LoadCase) {
  const rows = [
    ["Line ID", "From", "To", "Service", "OD (mm)", "t (mm)", "P (bar)", "M (N·m)",
     "SIF", "Stress (MPa)", "Allowable (MPa)", "Ratio", "% Allowable", "Status"],
  ];
  pipes.forEach((p) => {
    const { stress, ratio } = calcStress(p, lc);
    rows.push([
      p.id, p.from, p.to, p.service,
      (p.radius * 2000).toFixed(1), p.thickness.toFixed(1),
      p.pressure.toFixed(0), p.moment.toFixed(0),
      p.sif.toFixed(2), stress.toFixed(1),
      p.allowable.toFixed(1), ratio.toFixed(3),
      (ratio * 100).toFixed(1) + "%",
      ratio >= 1 ? "OVERSTRESS" : ratio >= 0.75 ? "WARN" : "OK",
    ]);
  });
  download("ROHR2_pipes_" + lc + ".csv", toCsv(rows));
}

export function exportSupportsCsv(supports: SupportDef[]) {
  const rows = [["Support", "Type", "Node", "FX (kN)", "FY (kN)", "FZ (kN)",
                 "Resultant (kN)", "Allowable (kN)", "% Allowable", "Status"]];
  supports.forEach((s) => {
    const R = Math.hypot(s.fx, s.fy, s.fz);
    const pct = (R / s.allowable) * 100;
    rows.push([s.id, s.type, s.node,
      s.fx.toFixed(2), s.fy.toFixed(2), s.fz.toFixed(2),
      R.toFixed(2), s.allowable.toFixed(1),
      pct.toFixed(1) + "%",
      pct >= 90 ? "WARN" : "OK"]);
  });
  download("ROHR2_supports.csv", toCsv(rows));
}

function toCsv(rows: (string | number)[][]) {
  return rows.map((r) => r.map((c) => {
    const s = String(c);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(",")).join("\n");
}

function download(name: string, content: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadCanvasPng(canvas: HTMLCanvasElement, name = "ROHR2_view.png") {
  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = name;
  a.click();
}
