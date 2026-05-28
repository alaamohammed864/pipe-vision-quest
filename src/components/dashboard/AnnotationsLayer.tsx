import { useEffect, useRef, type MutableRefObject } from "react";
import { useDashboard } from "@/lib/dashboard/store";
import type { SceneHandles } from "@/lib/dashboard/sceneBuilder";

/**
 * 3D Annotations overlay — DOM pins anchored to world coords via the
 * scene's projectToScreen helper. Positions are recomputed each rAF tick
 * without React re-renders, keeping perf flat as the camera orbits.
 */
export function AnnotationsLayer({
  sceneRef,
}: {
  sceneRef: MutableRefObject<SceneHandles | null>;
}) {
  const annotations = useDashboard((s) => s.annotations);
  const removeAnnotation = useDashboard((s) => s.removeAnnotation);
  const updateAnnotation = useDashboard((s) => s.updateAnnotation);
  const pinRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    let raf = 0;
    function tick() {
      const h = sceneRef.current;
      if (h) {
        for (const a of annotations) {
          const el = pinRefs.current[a.id];
          if (!el) continue;
          const p = h.projectToScreen(a.pos);
          el.style.transform = `translate(-50%, -100%) translate(${p.x}px, ${p.y}px)`;
          el.style.opacity = p.visible ? "1" : "0";
          el.style.pointerEvents = p.visible ? "auto" : "none";
        }
      }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [annotations, sceneRef]);

  return (
    <div className="absolute inset-0 pointer-events-none z-30">
      {annotations.map((a) => (
        <div
          key={a.id}
          ref={(el) => { pinRefs.current[a.id] = el; }}
          className="absolute top-0 left-0 select-none"
          style={{ transition: "opacity 120ms" }}
        >
          <div className="flex flex-col items-center">
            <div
              className="hmi-mono text-[10px] px-2 py-1 rounded border bg-[#06101e]/95 backdrop-blur-sm shadow-lg flex items-center gap-1.5 max-w-[220px]"
              style={{ borderColor: a.color, color: a.color, pointerEvents: "auto" }}
            >
              <span className="font-bold">{a.id}</span>
              <span className="text-[var(--hmi-text)] truncate" title={a.text}>{a.text}</span>
              <button
                className="ml-1 text-[var(--hmi-text-2)] hover:text-[var(--hmi-red)]"
                onClick={(e) => { e.stopPropagation(); removeAnnotation(a.id); }}
                title="Delete annotation"
              >×</button>
              <button
                className="text-[var(--hmi-text-2)] hover:text-[var(--hmi-cyan)]"
                onClick={(e) => {
                  e.stopPropagation();
                  const t = prompt("Edit annotation:", a.text);
                  if (t !== null) updateAnnotation(a.id, { text: t });
                }}
                title="Edit"
              >✎</button>
            </div>
            <svg width="14" height="16" viewBox="0 0 14 16" style={{ pointerEvents: "none" }}>
              <path d="M 7 16 L 0 0 L 14 0 Z" fill={a.color} opacity="0.85" />
            </svg>
          </div>
        </div>
      ))}
    </div>
  );
}
