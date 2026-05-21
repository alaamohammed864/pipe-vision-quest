import { useDashboard } from "@/lib/dashboard/store";

const ROWS: Array<[string, string]> = [
  ["R", "Reset to ISO view"],
  ["Space", "Toggle animation"],
  ["X", "Toggle X-Ray mode"],
  ["L", "Toggle 3-D labels"],
  ["F", "Fullscreen"],
  ["?", "Open this panel"],
  ["Esc", "Close info / exit isolate"],
  ["Click", "Select component"],
  ["Double-click", "Isolate component"],
  ["Wheel / drag", "Zoom and orbit"],
];

export function ShortcutsModal() {
  const s = useDashboard();
  if (!s.showShortcuts) return null;
  return (
    <div
      className="fixed inset-0 z-[1500] bg-black/70 backdrop-blur-sm flex items-center justify-center"
      onClick={() => s.set("showShortcuts", false)}
    >
      <div
        className="bg-[var(--hmi-panel)] border border-[var(--hmi-cyan)] rounded-lg p-5 min-w-[360px] max-w-[460px] shadow-[0_0_40px_rgba(0,212,255,0.25)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="hmi-display text-[13px] text-[var(--hmi-cyan)] mb-3 tracking-wider">KEYBOARD SHORTCUTS</div>
        <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 hmi-mono text-[12px]">
          {ROWS.map(([k, v]) => (
            <div key={k} className="contents">
              <kbd className="px-2 py-0.5 bg-[var(--hmi-card-2)] border border-[var(--hmi-border)] rounded text-[var(--hmi-cyan)] text-[10px] text-center">{k}</kbd>
              <span className="text-[var(--hmi-text-2)]">{v}</span>
            </div>
          ))}
        </div>
        <button className="hmi-btn mt-5" onClick={() => s.set("showShortcuts", false)}>CLOSE ✕</button>
      </div>
    </div>
  );
}
