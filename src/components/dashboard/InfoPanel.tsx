import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { useDashboard } from "@/lib/dashboard/store";
import { EQUIPMENT, PIPES, SUPPORTS } from "@/data/plantModel";
import { calcStress } from "@/lib/dashboard/stress";
import type { SceneHandles } from "@/lib/dashboard/sceneBuilder";

/**
 * Floating info panel — selection-driven.
 * Improvements: pinned + draggable (#16 / #60), real data (no random #62).
 */
export function InfoPanel({ sceneRef }: { sceneRef: MutableRefObject<SceneHandles | null> }) {
  const s = useDashboard();
  const [pos, setPos] = useState({ x: 16, y: 16 });
  const dragging = useRef<{ dx: number; dy: number } | null>(null);

  const id = s.selectedId;
  if (!id) return null;

  const eq = EQUIPMENT.find((e) => e.id === id);
  const pipe = PIPES.find((p) => p.id === id);
  const support = SUPPORTS.find((sp) => sp.id === id);

  function onDown(e: React.MouseEvent) {
    dragging.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
  }
  useEffect(() => {
    function move(e: MouseEvent) {
      if (!dragging.current) return;
      setPos({ x: e.clientX - dragging.current.dx, y: e.clientY - dragging.current.dy });
    }
    function up() { dragging.current = null; }
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    return () => { window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); };
  }, []);

  let rows: Array<[string, string, "ok" | "warn" | undefined]> = [];
  let title = id;

  if (eq) {
    title = eq.name;
    rows.push(["TYPE", eq.kind.toUpperCase(), undefined]);
    rows.push(["TAG", eq.id, undefined]);
    Object.entries(eq.meta).forEach(([k, v]) => rows.push([k.toUpperCase(), String(v), undefined]));
  } else if (pipe) {
    title = `Pipe ${pipe.id}`;
    const { stress, ratio, hoop, bend } = calcStress(pipe, s.loadCase);
    rows = [
      ["FROM → TO", `${pipe.from} → ${pipe.to}`, undefined],
      ["SERVICE", pipe.service, undefined],
      ["OD", `${(pipe.radius * 2000).toFixed(0)} mm`, undefined],
      ["WALL t", `${pipe.thickness.toFixed(1)} mm`, undefined],
      ["SIF", pipe.sif.toFixed(2), undefined],
      ["PRESSURE", `${pipe.pressure} bar`, undefined],
      ["HOOP STRESS", `${hoop.toFixed(1)} MPa`, undefined],
      ["BENDING", `${bend.toFixed(1)} MPa`, undefined],
      ["COMBINED", `${stress.toFixed(1)} MPa`, ratio >= 0.9 ? "warn" : "ok"],
      ["ALLOWABLE", `${pipe.allowable.toFixed(1)} MPa`, undefined],
      ["RATIO", `${(ratio * 100).toFixed(1)} %`, ratio >= 0.9 ? "warn" : "ok"],
    ];
  } else if (support) {
    title = `Support ${support.id}`;
    const R = Math.hypot(support.fx, support.fy, support.fz);
    const pct = (R / support.allowable) * 100;
    rows = [
      ["TYPE", support.type, undefined],
      ["NODE", support.node, undefined],
      ["FX", `${support.fx.toFixed(2)} kN`, undefined],
      ["FY", `${support.fy.toFixed(2)} kN`, undefined],
      ["FZ", `${support.fz.toFixed(2)} kN`, undefined],
      ["RESULTANT", `${R.toFixed(2)} kN`, undefined],
      ["ALLOWABLE", `${support.allowable.toFixed(1)} kN`, undefined],
      ["% ALLOWABLE", `${pct.toFixed(1)} %`, pct >= 80 ? "warn" : "ok"],
    ];
  } else {
    return null;
  }

  return (
    <div
      className="absolute z-30 min-w-[240px] max-w-[290px] bg-[var(--hmi-bg)]/95 border border-[var(--hmi-cyan)] rounded-md p-3 backdrop-blur-md shadow-[0_4px_24px_rgba(0,212,255,0.2)]"
      style={{ top: pos.y, left: pos.x }}
    >
      <div
        className="flex items-center justify-between mb-2 pb-1.5 border-b border-[var(--hmi-border)] cursor-move"
        onMouseDown={onDown}
      >
        <div className="hmi-display text-[11px] text-[var(--hmi-cyan)] uppercase">{title}</div>
        <div className="flex gap-2 items-center">
          <button
            className="text-[10px] text-[var(--hmi-text-2)] hover:text-[var(--hmi-cyan)]"
            onClick={() => s.toggle("pinnedInfo")}
            title="Pin"
          >📌</button>
          <button
            className="text-[14px] text-[var(--hmi-text-dim)] hover:text-[var(--hmi-red)] leading-none"
            onClick={() => s.set("selectedId", null)}
          >✕</button>
        </div>
      </div>
      <div className="hmi-mono text-[11px] space-y-1">
        {rows.map(([k, v, cls]) => (
          <div key={k} className="flex justify-between gap-3">
            <span className="text-[var(--hmi-text-2)]">{k}</span>
            <span className={
              "font-bold " +
              (cls === "warn" ? "text-[var(--hmi-orange)]" :
               cls === "ok" ? "text-[var(--hmi-green)]" : "text-white")
            }>{v}</span>
          </div>
        ))}
      </div>
      {pipe && (
        <div className="mt-2 h-1.5 rounded bg-[var(--hmi-card-2)] overflow-hidden">
          <div
            className="h-full transition-[width] duration-500"
            style={{
              width: `${Math.min(100, calcStress(pipe, s.loadCase).ratio * 100)}%`,
              background: calcStress(pipe, s.loadCase).ratio >= 0.9 ? "var(--hmi-orange)" : "var(--hmi-green)",
            }}
          />
        </div>
      )}
      {(eq || support) && sceneRef.current && (
        <button
          onClick={() => s.set("isolateId", s.isolateId === id ? null : id)}
          className="hmi-btn mt-3 w-full !text-[10px]"
        >{s.isolateId === id ? "EXIT ISOLATE" : "ISOLATE THIS"}</button>
      )}
    </div>
  );
}
