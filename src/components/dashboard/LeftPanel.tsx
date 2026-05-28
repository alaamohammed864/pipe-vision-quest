import { useDashboard } from "@/lib/dashboard/store";
import { stressColorCss } from "@/lib/dashboard/stress";

const BANDS = [
  { id: "high", label: "OVERSTRESS",  ratio: 1.00, hint: "> 95% allowable" },
  { id: "warn", label: "WARNING",     ratio: 0.85, hint: "75–95%" },
  { id: "mid",  label: "MODERATE",    ratio: 0.60, hint: "50–75%" },
  { id: "low",  label: "LOW",         ratio: 0.35, hint: "25–50%" },
  { id: "ok",   label: "OK",          ratio: 0.10, hint: "< 25%" },
];

const VIS = [
  ["tower", "Towers"], ["hex", "Heat Exch."], ["tank", "Tanks"], ["vessel", "Vessels"],
  ["pipes", "Pipes"], ["support", "Supports"], ["structure", "Structure"],
] as const;

export function LeftPanel() {
  const s = useDashboard();
  return (
    <div className="hmi-panel h-full">
      <h2 className="hmi-panel-header"><span className="hmi-dot" aria-hidden="true" />STRESS LEGEND</h2>
      <div className="p-2.5 flex flex-col gap-1">
        {BANDS.map((b) => (
          <button key={b.id}
            onClick={() => s.set("highlightStressBand", s.highlightStressBand === b.id ? null : b.id)}
            className={"flex items-center gap-2 px-1.5 py-1 rounded text-left transition border " +
              (s.highlightStressBand === b.id
                ? "border-[var(--hmi-cyan)] bg-[color-mix(in_oklab,var(--hmi-cyan)_10%,transparent)]"
                : "border-transparent hover:bg-[color-mix(in_oklab,var(--hmi-cyan)_6%,transparent)]")}
          >
            <span className="w-5 h-3.5 rounded-sm border border-white/10 shrink-0"
                  style={{ background: stressColorCss(b.ratio) }} />
            <span className="hmi-mono text-[11px] text-[var(--hmi-text)] flex-1">{b.label}</span>
            <span className="hmi-mono text-[9px] text-[var(--hmi-text-dim)]">{b.hint}</span>
          </button>
        ))}
      </div>

      <h2 className="hmi-panel-header"><span className="hmi-dot" style={{ background: "var(--hmi-orange)" }} aria-hidden="true" />STRESS THRESHOLD</h2>
      <div className="p-2.5 flex flex-col gap-2">
        <div className="flex justify-between hmi-mono text-[10px]">
          <span className="text-[var(--hmi-text-2)]">Show ≥</span>
          <span className="text-[var(--hmi-cyan)]">{(s.stressThreshold * 100).toFixed(0)}%</span>
        </div>
        <input
          type="range" min={0} max={100} value={Math.round(s.stressThreshold * 100)}
          onChange={(e) => s.set("stressThreshold", +e.target.value / 100)}
          aria-label="Stress threshold percentage — only show pipes at or above this stress ratio"
          className="hmi-range"
        />
        <div className="h-2 rounded overflow-hidden" aria-hidden="true"
             style={{ background: "linear-gradient(90deg, #1a6bff, #00cc66, #ffcc00, #ff6b00, #ff2244)" }} />
      </div>

      <h2 className="hmi-panel-header"><span className="hmi-dot" style={{ background: "var(--hmi-green)" }} aria-hidden="true" />VISIBILITY</h2>
      <div className="p-2.5 flex flex-col gap-1">
        {VIS.map(([g, label]) => (
          <label key={g} className="flex items-center gap-2 cursor-pointer hmi-mono text-[11px] px-1 py-0.5 rounded hover:bg-[color-mix(in_oklab,var(--hmi-cyan)_5%,transparent)]">
            <input type="checkbox" checked={s.visibility[g]} onChange={() => s.toggleVisibility(g)}
                   className="accent-[var(--hmi-cyan)]" />
            <span className="flex-1">{label}</span>
            <span className={s.visibility[g] ? "text-[var(--hmi-green)]" : "text-[var(--hmi-text-dim)]"}>
              {s.visibility[g] ? "●" : "○"}
            </span>
          </label>
        ))}
      </div>

      <h2 className="hmi-panel-header"><span className="hmi-dot" aria-hidden="true" />CAMERA</h2>
      <div className="p-2.5 flex flex-col gap-2 hmi-mono text-[10px]">
        <div className="flex justify-between text-[var(--hmi-text-2)]">
          <span>Rotation</span><span className="text-[var(--hmi-cyan)]">{(s.rotSpeed * 1000).toFixed(2)}</span>
        </div>
        <input
          type="range" min={0} max={50} value={Math.round(s.rotSpeed * 10000)}
          onChange={(e) => s.set("rotSpeed", +e.target.value / 10000)}
          aria-label="Camera auto-rotation speed"
          className="hmi-range"
        />
      </div>
    </div>
  );
}
