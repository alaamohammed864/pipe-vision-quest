import { useDashboard } from "@/lib/dashboard/store";
import { LOAD_CASES, PIPES, SUPPORTS } from "@/data/plantModel";
import { exportPipesCsv, exportSupportsCsv } from "@/lib/dashboard/csv";
import { toast } from "sonner";

const TABS = ["Input", "Calculate", "Results", "Isometry"] as const;
const RESULTS = ["Stresses", "Displacements", "Reactions", "Forces"] as const;

export function Toolbar() {
  const s = useDashboard();
  return (
    <div className="flex items-center gap-2 px-3 py-1 bg-[#060c1a] border-b border-[var(--hmi-border)] shrink-0 overflow-x-auto">
      {TABS.map((t) => (
        <button key={t} onClick={() => s.set("tab", t)} className={"hmi-tab " + (s.tab === t ? "active" : "")}>
          {t}
        </button>
      ))}

      <div className="w-px h-6 bg-[var(--hmi-border)] mx-1" />

      <label htmlFor="hmi-load-case" className="hmi-mono text-[10px] text-[var(--hmi-text-2)]">LOAD CASE</label>
      <select
        id="hmi-load-case"
        className="hmi-select"
        value={s.loadCase}
        onChange={(e) => s.set("loadCase", e.target.value as typeof s.loadCase)}
      >
        {LOAD_CASES.map((lc) => <option key={lc} value={lc}>{lc}</option>)}
      </select>

      <label htmlFor="hmi-result" className="hmi-mono text-[10px] text-[var(--hmi-text-2)]">RESULT</label>
      <select
        id="hmi-result"
        className="hmi-select"
        value={s.result}
        onChange={(e) => s.set("result", e.target.value as typeof s.result)}
      >
        {RESULTS.map((r) => <option key={r} value={r}>{r}</option>)}
      </select>

      <div className="w-px h-6 bg-[var(--hmi-border)] mx-1" />

      <button aria-label="Toggle auto-rotation" className={"hmi-tool " + (s.autoRotate ? "active" : "")} title="Auto-rotate (R)" onClick={() => s.toggle("autoRotate")}>↻</button>
      <button aria-label="Play or pause animation" className={"hmi-tool " + (s.animPlaying ? "active" : "")} title="Animate (Space)" onClick={() => s.toggle("animPlaying")}>▶</button>
      <button aria-label="Toggle wireframe rendering" className={"hmi-tool " + (s.wireframe ? "active" : "")} title="Wireframe" onClick={() => s.toggle("wireframe")}>▦</button>
      <button aria-label="Toggle shadows" className={"hmi-tool " + (s.shadows ? "active" : "")} title="Shadows" onClick={() => s.toggle("shadows")}>☼</button>
      <button aria-label="Toggle equipment labels" className={"hmi-tool " + (s.labels ? "active" : "")} title="Labels (L)" onClick={() => s.toggle("labels")}>🏷</button>
      <button aria-label="Toggle X-Ray view" className={"hmi-tool " + (s.xrayMode ? "active" : "")} title="X-Ray (X)" onClick={() => s.toggle("xrayMode")}>👁</button>

      <div className="w-px h-6 bg-[var(--hmi-border)] mx-1" />

      {/* View mode 3D / P&ID */}
      <button
        aria-label="Show 3D plant model view"
        aria-pressed={s.view === "3d"}
        className={"hmi-tool " + (s.view === "3d" ? "active" : "")}
        title="3D Plant Model"
        onClick={() => s.set("view", "3d")}
      >3D</button>
      <button
        aria-label="Show P and ID schematic view"
        aria-pressed={s.view === "pid"}
        className={"hmi-tool " + (s.view === "pid" ? "active" : "")}
        title="P&ID Schematic View"
        onClick={() => s.set("view", "pid")}
      >P&amp;ID</button>

      <div className="w-px h-6 bg-[var(--hmi-border)] mx-1" />

      {/* Annotation tools */}
      <button
        aria-label={s.annotationMode ? "Exit annotation mode" : "Add 3D annotation"}
        aria-pressed={s.annotationMode}
        className={"hmi-tool " + (s.annotationMode ? "active" : "")}
        title={s.annotationMode ? "Exit annotation mode (Esc)" : "Add 3D annotation — click any point in the scene"}
        onClick={() => {
          const next = !s.annotationMode;
          s.set("annotationMode", next);
          if (next) {
            s.set("view", "3d");
            toast("Annotation mode ON — click any point in the 3D scene");
          }
        }}
      >📍</button>
      {s.annotations.length > 0 && (
        <button
          aria-label={`Clear ${s.annotations.length} annotation(s)`}
          className="hmi-tool"
          title={`Clear ${s.annotations.length} annotation(s)`}
          onClick={() => { s.clearAnnotations(); toast.success("Annotations cleared"); }}
        >🗑</button>
      )}

      <div className="w-px h-6 bg-[var(--hmi-border)] mx-1" />

      <button aria-label="Export pipes data as CSV" className="hmi-tool" title="Export pipes CSV"
        onClick={() => { exportPipesCsv(PIPES, s.loadCase); toast.success("Pipes CSV exported"); }}>⤓</button>
      <button aria-label="Export supports data as CSV" className="hmi-tool" title="Export supports CSV"
        onClick={() => { exportSupportsCsv(SUPPORTS); toast.success("Supports CSV exported"); }}>⇩</button>
      <button aria-label="Show keyboard shortcuts" className="hmi-tool" title="Keyboard shortcuts (?)" onClick={() => s.set("showShortcuts", true)}>?</button>
      <button aria-label="Toggle fullscreen" className="hmi-tool" title="Fullscreen (F)" onClick={() => {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
        else document.exitFullscreen?.();
      }}>⛶</button>

      <div className="ml-auto flex items-center gap-2">
        <label htmlFor="hmi-deform" className="hmi-mono text-[10px] text-[var(--hmi-text-2)]">DEFORM</label>
        <input
          id="hmi-deform"
          type="range" min={1} max={50} value={s.deformScale}
          onChange={(e) => s.set("deformScale", +e.target.value)}
          aria-label="Displacement deformation scale multiplier"
          className="hmi-range w-24"
        />
        <span className="hmi-mono text-[10px] text-[var(--hmi-cyan)] w-8">×{s.deformScale}</span>
      </div>
    </div>
  );
}
