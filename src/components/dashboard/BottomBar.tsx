import { useDashboard } from "@/lib/dashboard/store";

export function BottomBar() {
  const s = useDashboard();
  return (
    <div className="flex items-stretch bg-[#040810] border-t border-[var(--hmi-border)] shrink-0 h-[var(--bottombar-h)]">
      <div className="flex flex-col px-3 py-1.5 border-r border-[var(--hmi-border)] min-w-[200px] gap-0.5">
        <div className="hmi-display text-[9px] text-[var(--hmi-cyan)]">PROJECT · REFINERY UNIT 3</div>
        <div className="text-[11px] text-[var(--hmi-text-2)]">MEC-S2-ISO-001 · ASME B31.3</div>
        <div className="hmi-mono text-[9px] text-[var(--hmi-text-dim)] flex gap-2">
          <span>REV B</span><span>2024-11-15</span><span>Eng: A. Hassan</span>
        </div>
      </div>

      <Item icon="🔩" label="PIPE SPEC" v={'NPS 6" SCH40'} sub="CS A106-B" />
      <Item icon="💧" label="FLUID" v="50 bar · 320°C" sub="PROCESS LIQ." />
      <Item icon="🧱" label="MATERIAL" v="CS A106-B" sub="E=200 GPa" />
      <Item icon="📋" label="CODE" v="ASME B31.3" sub="132.5 MPa" />
      <Item icon="🟢" label="STATUS" v={s.loadCase.toUpperCase()} sub="4.2 s solve" emphasis />
      <Item icon="📍" label="ACTIVE" v={s.selectedId ?? "—"} sub={s.isolateId ? "ISOLATED" : "FULL VIEW"} />
    </div>
  );
}

function Item({ icon, label, v, sub, emphasis }:
  { icon: string; label: string; v: string; sub: string; emphasis?: boolean }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-2 py-1 border-r border-[var(--hmi-border)] cursor-default hover:bg-[color-mix(in_oklab,var(--hmi-cyan)_5%,transparent)]">
      <div className="text-[16px] opacity-80 leading-none">{icon}</div>
      <div className="hmi-display text-[7px] tracking-wider text-[var(--hmi-text-2)] mt-0.5">{label}</div>
      <div className={"hmi-mono text-[10px] " + (emphasis ? "text-[var(--hmi-green)]" : "text-[var(--hmi-cyan)]")}>{v}</div>
      <div className="hmi-mono text-[9px] text-[var(--hmi-text-2)]">{sub}</div>
    </div>
  );
}
