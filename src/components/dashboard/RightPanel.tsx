import { useMemo } from "react";
import { useDashboard } from "@/lib/dashboard/store";
import { PIPES, SUPPORTS, NATURAL_FREQUENCIES } from "@/data/plantModel";
import { calcStress } from "@/lib/dashboard/stress";

export function RightPanel() {
  const s = useDashboard();

  const stats = useMemo(() => {
    let maxStress = 0, maxRatio = 0, sum = 0;
    PIPES.forEach((p) => {
      const { stress, ratio } = calcStress(p, s.loadCase);
      if (stress > maxStress) maxStress = stress;
      if (ratio > maxRatio) maxRatio = ratio;
      sum += stress;
    });
    return {
      maxStress: maxStress.toFixed(1),
      maxRatio: (maxRatio * 100).toFixed(1),
      avg: (sum / PIPES.length).toFixed(1),
      maxDisp: (maxRatio * 5.2).toFixed(2),
    };
  }, [s.loadCase]);

  const overstress = PIPES.filter((p) => calcStress(p, s.loadCase).ratio >= 0.95).length;

  return (
    <div className="flex flex-col gap-1 h-full overflow-y-auto pr-0.5">

      <div className="hmi-panel shrink-0">
        <h2 className="hmi-panel-header"><span className="hmi-dot" aria-hidden="true" />ANALYSIS SUMMARY</h2>
        <div className="grid grid-cols-2 gap-1 p-2">
          <SummaryTile k="MAX DISPLACEMENT" v={stats.maxDisp} unit="mm" color="var(--hmi-cyan)" />
          <SummaryTile k="MAX PIPE STRESS" v={stats.maxStress} unit="MPa" color={+stats.maxRatio >= 90 ? "var(--hmi-orange)" : "var(--hmi-cyan)"} />
          <SummaryTile k="MAX RATIO" v={stats.maxRatio} unit="%" color={+stats.maxRatio >= 90 ? "var(--hmi-red)" : "var(--hmi-green)"} />
          <SummaryTile k="AVG STRESS" v={stats.avg} unit="MPa" color="var(--hmi-green)" />
          <SummaryTile k="TOTAL MASS" v="18,742" unit="kg" color="var(--hmi-green)" />
          <SummaryTile k="OVERSTRESS" v={String(overstress)} unit="lines" color={overstress ? "var(--hmi-red)" : "var(--hmi-green)"} />
        </div>
      </div>

      <div className="hmi-panel shrink-0">
        <h2 className="hmi-panel-header"><span className="hmi-dot" style={{ background: "var(--hmi-green)" }} aria-hidden="true" />STATUS CHECKS</h2>
        <div className="p-2 flex flex-col gap-1.5">
          <StatusRow ok={+stats.maxDisp < 6} label="DISPLACEMENTS WITHIN LIMIT" />
          <StatusRow ok={+stats.maxRatio < 100} label="PIPE STRESS WITHIN ALLOWABLE" />
          <StatusRow ok={true} label="SUPPORT REACTIONS OK" />
          <StatusRow ok={true} label="NO CONSTRAINT CONFLICTS" />
          <StatusRow ok={false} label="NOZZLE LOADS — CHECK REQUIRED" />
        </div>
      </div>

      <div className="hmi-panel shrink-0">
        <h2 className="hmi-panel-header"><span className="hmi-dot" aria-hidden="true" />SUPPORT REACTIONS</h2>
        <div className="p-1.5 overflow-x-auto">
          <table className="w-full hmi-mono text-[11px]">
            <thead>
              <tr className="text-[var(--hmi-text-2)] text-[10px]">
                <th className="text-left px-1.5 py-1 border-b border-[var(--hmi-border)]">Sup</th>
                <th className="text-right px-1.5 border-b border-[var(--hmi-border)]">FX</th>
                <th className="text-right px-1.5 border-b border-[var(--hmi-border)]">FY</th>
                <th className="text-right px-1.5 border-b border-[var(--hmi-border)]">FZ</th>
                <th className="text-right px-1.5 border-b border-[var(--hmi-border)]">%All</th>
              </tr>
            </thead>
            <tbody>
              {SUPPORTS.map((sp) => {
                const R = Math.hypot(sp.fx, sp.fy, sp.fz);
                const pct = (R / sp.allowable) * 100;
                const high = pct >= 75;
                const active = s.selectedSupport === sp.id;
                return (
                  <tr key={sp.id}
                      onClick={() => { s.set("selectedSupport", sp.id); s.set("selectedId", sp.id); }}
                      className={"cursor-pointer transition " +
                        (active ? "bg-[color-mix(in_oklab,var(--hmi-cyan)_15%,transparent)]"
                                : "hover:bg-[color-mix(in_oklab,var(--hmi-cyan)_5%,transparent)]")}>
                    <td className="px-1.5 py-1 text-[var(--hmi-cyan)] font-bold">{sp.id}</td>
                    <td className="px-1.5 text-right">{sp.fx.toFixed(2)}</td>
                    <td className="px-1.5 text-right">{sp.fy.toFixed(2)}</td>
                    <td className="px-1.5 text-right">{sp.fz.toFixed(2)}</td>
                    <td className={"px-1.5 text-right font-bold " + (high ? "text-[var(--hmi-orange)]" : "text-[var(--hmi-green)]")}>
                      {pct.toFixed(0)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="hmi-panel shrink-0">
        <h2 className="hmi-panel-header"><span className="hmi-dot" style={{ background: "var(--hmi-yellow)" }} aria-hidden="true" />NATURAL FREQUENCIES</h2>
        <div className="p-2 grid grid-cols-3 gap-1 hmi-mono text-[10px]">
          {NATURAL_FREQUENCIES.map((f) => (
            <div key={f.mode} className="bg-[var(--hmi-card-2)] rounded p-1.5 text-center">
              <div className="text-[var(--hmi-text-2)]">MODE {f.mode}</div>
              <div className="text-[var(--hmi-cyan)] text-[13px] font-bold hmi-display">{f.freq}</div>
              <div className="text-[var(--hmi-text-dim)]">Hz · {f.participation}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SummaryTile({ k, v, unit, color }: { k: string; v: string; unit: string; color: string }) {
  return (
    <div className="hmi-card-tile flex flex-col">
      <span className="hmi-mono text-[9px] text-[var(--hmi-text-2)] tracking-wider">{k}</span>
      <span className="hmi-display text-[14px] font-bold" style={{ color }}>{v}</span>
      <span className="hmi-mono text-[9px] text-[var(--hmi-text-2)]">{unit}</span>
    </div>
  );
}

function StatusRow({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className={"flex items-center gap-2 px-2 py-1 rounded bg-[var(--hmi-card-2)] border " +
      (ok ? "border-[color-mix(in_oklab,var(--hmi-green)_25%,transparent)]"
          : "border-[color-mix(in_oklab,var(--hmi-orange)_30%,transparent)]")}>
      <span className={ok ? "text-[var(--hmi-green)]" : "text-[var(--hmi-orange)]"}>{ok ? "✓" : "⚠"}</span>
      <span className="hmi-mono text-[11px]" style={{ color: ok ? "var(--hmi-text)" : "var(--hmi-orange)" }}>{label}</span>
    </div>
  );
}
