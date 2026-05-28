import { useMemo, useState } from "react";
import { EQUIPMENT, PIPES, SUPPORTS, type EquipmentDef, type PipeDef } from "@/data/plantModel";
import { calcStress, stressColorCss } from "@/lib/dashboard/stress";
import { useDashboard } from "@/lib/dashboard/store";

/**
 * P&ID View — flat 2D schematic projection of the plant (top-down X/Z plane
 * remapped to screen).  Pipes are coloured by stress ratio for the active
 * load case; equipment uses ISA-style symbols.
 */
const PAD = 60;
const W = 1600;
const H = 900;

function bounds() {
  const xs: number[] = [], zs: number[] = [];
  EQUIPMENT.forEach((e) => { xs.push(e.pos[0]); zs.push(e.pos[2]); });
  PIPES.forEach((p) => { xs.push(p.p1[0], p.p2[0]); zs.push(p.p1[2], p.p2[2]); });
  return {
    minX: Math.min(...xs), maxX: Math.max(...xs),
    minZ: Math.min(...zs), maxZ: Math.max(...zs),
  };
}

export function PIDView() {
  const s = useDashboard();
  const [hover, setHover] = useState<string | null>(null);
  const b = useMemo(() => bounds(), []);
  const sx = (W - PAD * 2) / (b.maxX - b.minX);
  const sz = (H - PAD * 2) / (b.maxZ - b.minZ);
  const scale = Math.min(sx, sz);
  const fx = (x: number) => PAD + (x - b.minX) * scale;
  const fz = (z: number) => PAD + (z - b.minZ) * scale;

  function pipeColor(p: PipeDef) {
    const { ratio } = calcStress(p, s.loadCase);
    return ratio >= s.stressThreshold - 0.001 ? stressColorCss(ratio) : "#37536f";
  }

  function eqSymbol(e: EquipmentDef) {
    const cx = fx(e.pos[0]);
    const cy = fz(e.pos[2]);
    const isSel = s.selectedId === e.id;
    const stroke = isSel ? "var(--hmi-cyan)" : "#5b7895";
    const fill = isSel ? "rgba(0,229,255,0.08)" : "rgba(20,32,48,0.85)";
    const sw = isSel ? 2.5 : 1.4;
    const common = { stroke, fill, strokeWidth: sw } as const;
    switch (e.kind) {
      case "tower":
        return (
          <g key={e.id} onClick={() => s.set("selectedId", e.id)} onMouseEnter={() => setHover(e.id)} onMouseLeave={() => setHover(null)} style={{ cursor: "pointer" }}>
            <rect x={cx - 18} y={cy - 38} width={36} height={76} rx={18} {...common} />
            <line x1={cx - 14} y1={cy - 20} x2={cx + 14} y2={cy - 20} stroke="#3e5b76" />
            <line x1={cx - 14} y1={cy}     x2={cx + 14} y2={cy}     stroke="#3e5b76" />
            <line x1={cx - 14} y1={cy + 20} x2={cx + 14} y2={cy + 20} stroke="#3e5b76" />
            <text x={cx} y={cy + 56} textAnchor="middle" className="hmi-mono" fontSize="11" fill="var(--hmi-cyan)">{e.id}</text>
          </g>
        );
      case "hex":
        return (
          <g key={e.id} onClick={() => s.set("selectedId", e.id)} onMouseEnter={() => setHover(e.id)} onMouseLeave={() => setHover(null)} style={{ cursor: "pointer" }}>
            <ellipse cx={cx} cy={cy} rx={42} ry={14} {...common} />
            <line x1={cx - 30} y1={cy - 14} x2={cx - 30} y2={cy + 14} stroke="#3e5b76" />
            <line x1={cx + 30} y1={cy - 14} x2={cx + 30} y2={cy + 14} stroke="#3e5b76" />
            <text x={cx} y={cy + 32} textAnchor="middle" className="hmi-mono" fontSize="11" fill="var(--hmi-cyan)">{e.id}</text>
          </g>
        );
      case "tank":
        return (
          <g key={e.id} onClick={() => s.set("selectedId", e.id)} onMouseEnter={() => setHover(e.id)} onMouseLeave={() => setHover(null)} style={{ cursor: "pointer" }}>
            <rect x={cx - 26} y={cy - 26} width={52} height={52} rx={4} {...common} />
            <path d={`M ${cx - 26} ${cy - 18} L ${cx + 26} ${cy - 18}`} stroke="#3e5b76" />
            <text x={cx} y={cy + 44} textAnchor="middle" className="hmi-mono" fontSize="11" fill="var(--hmi-cyan)">{e.id}</text>
          </g>
        );
      case "vessel":
        return (
          <g key={e.id} onClick={() => s.set("selectedId", e.id)} onMouseEnter={() => setHover(e.id)} onMouseLeave={() => setHover(null)} style={{ cursor: "pointer" }}>
            <rect x={cx - 24} y={cy - 12} width={48} height={24} rx={12} {...common} />
            <text x={cx} y={cy + 30} textAnchor="middle" className="hmi-mono" fontSize="11" fill="var(--hmi-cyan)">{e.id}</text>
          </g>
        );
    }
  }

  const stats = useMemo(() => {
    let crit = 0, warn = 0, ok = 0;
    PIPES.forEach((p) => {
      const { ratio } = calcStress(p, s.loadCase);
      if (ratio >= 0.9) crit++; else if (ratio >= 0.75) warn++; else ok++;
    });
    return { crit, warn, ok };
  }, [s.loadCase]);

  return (
    <div className="absolute inset-0 flex flex-col bg-[#040a14] overflow-hidden">
      {/* P&ID title block */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-[var(--hmi-border)] bg-[#060c1a] shrink-0">
        <div>
          <div className="hmi-display text-white text-[12px]">PIPING &amp; INSTRUMENTATION DIAGRAM</div>
          <div className="hmi-mono text-[10px] text-[var(--hmi-text-2)]">
            DWG · MEC-S2-PID-001 · REV B · LOAD CASE {s.loadCase.toUpperCase()}
          </div>
        </div>
        <div className="flex items-center gap-3 hmi-mono text-[10px]">
          <span className="text-[var(--hmi-red)]">● CRITICAL {stats.crit}</span>
          <span className="text-[var(--hmi-yellow)]">● WARN {stats.warn}</span>
          <span className="text-[var(--hmi-green)]">● OK {stats.ok}</span>
        </div>
      </div>

      <div className="flex-1 overflow-auto relative">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="w-full h-full">
          <defs>
            <pattern id="pidGrid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#0d1a2c" strokeWidth="1" />
            </pattern>
            <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--hmi-cyan)" />
            </marker>
          </defs>
          <rect x="0" y="0" width={W} height={H} fill="url(#pidGrid)" />

          {/* Title block frame */}
          <rect x="20" y="20" width={W - 40} height={H - 40} fill="none" stroke="#1e3252" strokeWidth="2" />

          {/* Pipes */}
          {PIPES.map((p) => {
            const x1 = fx(p.p1[0]), y1 = fz(p.p1[2]);
            const x2 = fx(p.p2[0]), y2 = fz(p.p2[2]);
            const color = pipeColor(p);
            const sel = s.selectedId === p.id;
            return (
              <g key={p.id}
                 onClick={() => s.set("selectedId", p.id)}
                 onMouseEnter={() => setHover(p.id)}
                 onMouseLeave={() => setHover(null)}
                 style={{ cursor: "pointer" }}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color}
                      strokeWidth={sel ? 6 : Math.max(2, p.radius * 24)}
                      strokeLinecap="round" />
                {s.labels && (
                  <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 6}
                        textAnchor="middle" className="hmi-mono" fontSize="9"
                        fill="#9ab4cc">{p.id}</text>
                )}
              </g>
            );
          })}

          {/* Supports */}
          {SUPPORTS.map((sp) => {
            const cx = fx(sp.pos[0]);
            const cy = fz(sp.pos[2]);
            const sel = s.selectedSupport === sp.id;
            return (
              <g key={sp.id}
                 onClick={() => s.set("selectedSupport", sp.id)}
                 style={{ cursor: "pointer" }}>
                <rect x={cx - 6} y={cy - 6} width={12} height={12}
                      fill={sel ? "var(--hmi-cyan)" : "#ff66aa"}
                      stroke="#fff" strokeWidth="1" transform={`rotate(45 ${cx} ${cy})`} />
                {s.labels && (
                  <text x={cx + 10} y={cy + 3} fontSize="9" className="hmi-mono"
                        fill="#ff99cc">{sp.id}</text>
                )}
              </g>
            );
          })}

          {/* Equipment symbols */}
          {EQUIPMENT.map(eqSymbol)}

          {/* Legend */}
          <g transform={`translate(${W - 230}, ${H - 130})`}>
            <rect width="210" height="110" fill="rgba(6,12,26,0.95)" stroke="#1e3252" />
            <text x="10" y="18" fontSize="11" className="hmi-display" fill="white">LEGEND</text>
            <line x1="10" y1="35" x2="40" y2="35" stroke="#37536f" strokeWidth="4" />
            <text x="48" y="38" fontSize="10" className="hmi-mono" fill="#9ab4cc">Below threshold</text>
            <line x1="10" y1="55" x2="40" y2="55" stroke="var(--hmi-yellow)" strokeWidth="4" />
            <text x="48" y="58" fontSize="10" className="hmi-mono" fill="#9ab4cc">Warning ≥ 75%</text>
            <line x1="10" y1="75" x2="40" y2="75" stroke="var(--hmi-red)" strokeWidth="4" />
            <text x="48" y="78" fontSize="10" className="hmi-mono" fill="#9ab4cc">Critical ≥ 90%</text>
            <rect x="18" y="88" width="12" height="12" fill="#ff66aa" transform="rotate(45 24 94)" />
            <text x="48" y="98" fontSize="10" className="hmi-mono" fill="#9ab4cc">Support</text>
          </g>

          {/* Title corner */}
          <g transform={`translate(40, ${H - 80})`}>
            <rect width="320" height="60" fill="rgba(6,12,26,0.95)" stroke="#1e3252" />
            <text x="10" y="18" fontSize="10" className="hmi-mono" fill="#9ab4cc">PROJECT</text>
            <text x="10" y="36" fontSize="13" className="hmi-display" fill="white">MEC-S2 · PIPE STRESS</text>
            <text x="10" y="52" fontSize="9" className="hmi-mono" fill="#7993b0">ASME B31.3 · CONFIDENTIAL</text>
          </g>
        </svg>

        {hover && (
          <div className="absolute top-2 right-3 hmi-mono text-[11px] bg-[#06101e]/95 border border-[var(--hmi-cyan)] px-2 py-1">
            HOVER · {hover}
          </div>
        )}
      </div>
    </div>
  );
}
