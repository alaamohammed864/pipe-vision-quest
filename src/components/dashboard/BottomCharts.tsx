import { useEffect, useMemo, useRef, useState } from "react";
import { useDashboard } from "@/lib/dashboard/store";
import { PIPES } from "@/data/plantModel";
import { calcStress, stressColorCss } from "@/lib/dashboard/stress";

/**
 * Bottom charts — Displacement profile + Stress distribution.
 * Improvements: isDirty-based redraw (#7), crosshair on hover (#30),
 * histogram of pipe stress distribution (#73).
 */
export function BottomCharts() {
  const s = useDashboard();
  const dispRef = useRef<HTMLCanvasElement>(null);
  const stressRef = useRef<HTMLCanvasElement>(null);
  const [hover, setHover] = useState<{ chart: "disp" | "stress"; x: number; v: number; idx: number } | null>(null);

  const dispData = useMemo(
    () => Array.from({ length: 41 }, (_, i) => {
      const t = i / 40;
      const m = ({ Operating: 1, Cold: 0.4, Thermal: 0.9, Seismic: 1.3, Wind: 0.7 } as const)[s.loadCase];
      return 4.72 * m * Math.sin(t * Math.PI) * Math.exp(-t * 0.3) + Math.sin(t * 8) * 0.15 + 0.2;
    }),
    [s.loadCase],
  );

  // Histogram bins of pipe stress
  const stressHist = useMemo(() => {
    const bins = new Array(8).fill(0);
    PIPES.forEach((p) => {
      const r = Math.min(0.999, calcStress(p, s.loadCase).ratio);
      bins[Math.floor(r * bins.length)]++;
    });
    return bins;
  }, [s.loadCase]);

  useEffect(() => { drawLine(dispRef.current, dispData, "#00d4ff", 6, null, hover?.chart === "disp" ? hover.idx : null); },
    [dispData, hover]);
  useEffect(() => { drawHistogram(stressRef.current, stressHist, hover?.chart === "stress" ? hover.idx : null); },
    [stressHist, hover]);

  function onMove(kind: "disp" | "stress", canvas: HTMLCanvasElement | null) {
    return (e: React.MouseEvent) => {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const arr = kind === "disp" ? dispData : stressHist;
      const idx = Math.max(0, Math.min(arr.length - 1, Math.round((x / rect.width) * (arr.length - 1))));
      setHover({ chart: kind, x, v: arr[idx], idx });
    };
  }

  return (
    <div className="grid grid-cols-2 gap-1 h-full">
      <div className="hmi-panel">
        <h2 className="hmi-panel-header">
          <span className="hmi-dot" aria-hidden="true" />DISPLACEMENT PROFILE — {s.loadCase}
          {hover?.chart === "disp" && (
            <span className="ml-auto hmi-mono text-[10px] text-[var(--hmi-cyan)]">
              idx {hover.idx} · {hover.v.toFixed(2)} mm
            </span>
          )}
        </h2>
        <div className="flex-1 relative">
          <canvas ref={dispRef} className="w-full h-full block"
                  onMouseMove={onMove("disp", dispRef.current)}
                  onMouseLeave={() => setHover(null)} />
        </div>
      </div>

      <div className="hmi-panel">
        <h2 className="hmi-panel-header">
          <span className="hmi-dot" style={{ background: "var(--hmi-orange)" }} aria-hidden="true" />
          STRESS HISTOGRAM (lines per band)
          {hover?.chart === "stress" && (
            <span className="ml-auto hmi-mono text-[10px] text-[var(--hmi-orange)]">
              {(hover.idx * 12.5).toFixed(0)}-{((hover.idx + 1) * 12.5).toFixed(0)}% · {hover.v} lines
            </span>
          )}
        </h2>
        <div className="flex-1 relative">
          <canvas ref={stressRef} className="w-full h-full block"
                  onMouseMove={onMove("stress", stressRef.current)}
                  onMouseLeave={() => setHover(null)} />
        </div>
      </div>
    </div>
  );
}

function drawLine(
  canvas: HTMLCanvasElement | null, data: number[], color: string, yMax: number,
  refLine: number | null, crosshairIdx: number | null,
) {
  if (!canvas) return;
  const par = canvas.parentElement; if (!par) return;
  const dpr = Math.min(window.devicePixelRatio, 2);
  const W = par.clientWidth, H = par.clientHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  canvas.style.width = W + "px"; canvas.style.height = H + "px";
  const c = canvas.getContext("2d"); if (!c) return;
  c.scale(dpr, dpr);
  c.clearRect(0, 0, W, H);

  const px = 32, py = 8, pw = W - px - 10, ph = H - py - 20;
  c.strokeStyle = "rgba(26,45,74,0.6)"; c.lineWidth = 0.5; c.font = "9px 'Share Tech Mono'";
  c.fillStyle = "rgba(122,156,192,0.75)";
  for (let i = 0; i <= 4; i++) {
    const y = py + ph * (i / 4);
    c.beginPath(); c.moveTo(px, y); c.lineTo(px + pw, y); c.stroke();
    c.fillText((yMax * (1 - i / 4)).toFixed(1), 2, y + 3);
  }
  if (refLine !== null) {
    const ry = py + ph * (1 - refLine / yMax);
    c.strokeStyle = "rgba(255,34,68,0.4)"; c.setLineDash([4, 3]);
    c.beginPath(); c.moveTo(px, ry); c.lineTo(px + pw, ry); c.stroke(); c.setLineDash([]);
  }
  const grad = c.createLinearGradient(0, py, 0, py + ph);
  grad.addColorStop(0, hexToRgba(color, 0.35));
  grad.addColorStop(1, "rgba(0,0,0,0)");
  c.beginPath();
  data.forEach((v, i) => {
    const x = px + pw * (i / (data.length - 1));
    const y = py + ph * (1 - v / yMax);
    if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
  });
  c.lineTo(px + pw, py + ph); c.lineTo(px, py + ph); c.closePath();
  c.fillStyle = grad; c.fill();
  c.strokeStyle = color; c.lineWidth = 1.5;
  c.beginPath();
  data.forEach((v, i) => {
    const x = px + pw * (i / (data.length - 1));
    const y = py + ph * (1 - v / yMax);
    if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
  });
  c.stroke();

  if (crosshairIdx !== null) {
    const x = px + pw * (crosshairIdx / (data.length - 1));
    c.strokeStyle = "rgba(0,212,255,0.6)";
    c.beginPath(); c.moveTo(x, py); c.lineTo(x, py + ph); c.stroke();
    c.fillStyle = color;
    c.beginPath(); c.arc(x, py + ph * (1 - data[crosshairIdx] / yMax), 3, 0, Math.PI * 2); c.fill();
  }
}

function drawHistogram(canvas: HTMLCanvasElement | null, bins: number[], crosshairIdx: number | null) {
  if (!canvas) return;
  const par = canvas.parentElement; if (!par) return;
  const dpr = Math.min(window.devicePixelRatio, 2);
  const W = par.clientWidth, H = par.clientHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  canvas.style.width = W + "px"; canvas.style.height = H + "px";
  const c = canvas.getContext("2d"); if (!c) return;
  c.scale(dpr, dpr);
  c.clearRect(0, 0, W, H);
  const px = 32, py = 8, pw = W - px - 10, ph = H - py - 20;
  const yMax = Math.max(1, ...bins) + 1;
  c.strokeStyle = "rgba(26,45,74,0.6)"; c.font = "9px 'Share Tech Mono'";
  c.fillStyle = "rgba(122,156,192,0.75)";
  for (let i = 0; i <= 4; i++) {
    const y = py + ph * (i / 4);
    c.beginPath(); c.moveTo(px, y); c.lineTo(px + pw, y); c.stroke();
    c.fillText(Math.round(yMax * (1 - i / 4)).toString(), 2, y + 3);
  }
  const bw = pw / bins.length;
  bins.forEach((v, i) => {
    const ratio = i / bins.length;
    const color = stressColorCss(ratio);
    const h = ph * (v / yMax);
    const x = px + i * bw;
    const y = py + ph - h;
    const grad = c.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, hexToRgba(color, 0.95));
    grad.addColorStop(1, hexToRgba(color, 0.4));
    c.fillStyle = grad;
    c.fillRect(x + 2, y, bw - 4, h);
    if (crosshairIdx === i) {
      c.strokeStyle = "#fff"; c.lineWidth = 1.5;
      c.strokeRect(x + 2, y, bw - 4, h);
    }
    c.fillStyle = "rgba(122,156,192,0.7)";
    c.fillText(`${Math.round(ratio * 100)}%`, x + 3, py + ph + 11);
  });
}

function hexToRgba(hex: string, a: number) {
  const n = parseInt(hex.replace("#", ""), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
