import { useEffect, useRef, useState } from "react";
import { buildScene, type SceneHandles } from "@/lib/dashboard/sceneBuilder";
import { useDashboard } from "@/lib/dashboard/store";
import { toast } from "sonner";
import { InfoPanel } from "./InfoPanel";
import { AnnotationsLayer } from "./AnnotationsLayer";

/**
 * Scene3D — owns the Three.js lifecycle and reacts to store changes.
 * Improvements: error boundary (#37), real loader (#39),
 * raycast throttled by mousemove rAF (#6), double-click isolate (#58).
 */
export function Scene3D() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const handlesRef = useRef<SceneHandles | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [hoverTip, setHoverTip] = useState<{ x: number; y: number; text: string } | null>(null);

  const s = useDashboard();

  /* Init once */
  useEffect(() => {
    if (!wrapRef.current) return;
    try {
      const h = buildScene(wrapRef.current);
      handlesRef.current = h;
      setLoading(false);
      toast.success("3D plant model loaded — click any equipment for details");
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg);
    }
    return () => { handlesRef.current?.dispose(); handlesRef.current = null; };
  }, []);

  /* React-driven updates */
  useEffect(() => { handlesRef.current?.setLoadCase(s.loadCase); }, [s.loadCase]);
  useEffect(() => { handlesRef.current?.setDeformScale(s.deformScale); }, [s.deformScale]);
  useEffect(() => { handlesRef.current?.setStressThreshold(s.stressThreshold); }, [s.stressThreshold]);
  useEffect(() => { handlesRef.current?.setXray(s.xrayMode); }, [s.xrayMode]);
  useEffect(() => { handlesRef.current?.setWireframe(s.wireframe); }, [s.wireframe]);
  useEffect(() => { handlesRef.current?.isolate(s.isolateId); }, [s.isolateId]);
  useEffect(() => { handlesRef.current?.highlightSupport(s.selectedSupport); }, [s.selectedSupport]);
  useEffect(() => {
    const h = handlesRef.current; if (!h) return;
    Object.entries(s.visibility).forEach(([g, v]) => h.setVisibility(g, v));
  }, [s.visibility]);
  useEffect(() => {
    const h = handlesRef.current; if (!h) return;
    h.controls.autoRotate = s.autoRotate;
    h.controls.autoRotateSpeed = s.rotSpeed * 600;
  }, [s.autoRotate, s.rotSpeed]);

  /* View presets */
  function preset(p: "iso" | "top" | "front" | "side") {
    const h = handlesRef.current; if (!h) return;
    const map = {
      iso:   { pos: [14, 9, 16] as const,  look: [0, 2, 0] as const },
      top:   { pos: [0, 24, 0.01] as const, look: [0, 0, 0] as const },
      front: { pos: [0, 5, 22] as const,    look: [0, 3, 0] as const },
      side:  { pos: [22, 5, 0] as const,    look: [0, 3, 0] as const },
    };
    const m = map[p];
    h.camera.position.set(m.pos[0], m.pos[1], m.pos[2]);
    h.camera.lookAt(m.look[0], m.look[1], m.look[2]);
    h.controls.target.set(m.look[0], m.look[1], m.look[2]);
    h.controls.update();
    toast(`View · ${p.toUpperCase()}`);
  }

  /* Raycast — rAF-throttled (#6) */
  const lastMove = useRef(0);
  function onMove(e: React.MouseEvent) {
    const h = handlesRef.current; if (!h) return;
    const now = performance.now();
    if (now - lastMove.current < 50) return;
    lastMove.current = now;
    const hit = h.raycastAt(e.clientX, e.clientY);
    if (hit) {
      setHoverTip({ x: e.clientX, y: e.clientY, text: `${hit.kind} · ${hit.id}` });
      h.renderer.domElement.style.cursor = "pointer";
    } else {
      setHoverTip(null);
      h.renderer.domElement.style.cursor = "crosshair";
    }
  }

  function onClick(e: React.MouseEvent) {
    const h = handlesRef.current; if (!h) return;
    /* Annotation placement mode */
    if (s.annotationMode) {
      const hit = h.raycastWorld(e.clientX, e.clientY);
      if (!hit) { toast.error("Click on a point in the scene"); return; }
      const text = window.prompt("Annotation note:", "Inspection point");
      if (text === null) return;
      const COLORS = ["#00e5ff", "#ffcc00", "#ff4477", "#73ffb8", "#a78bfa"];
      const color = COLORS[s.annotations.length % COLORS.length];
      s.addAnnotation({ pos: hit.point, text: text || "—", color });
      toast.success("Annotation added");
      return;
    }
    const hit = h.raycastAt(e.clientX, e.clientY);
    if (!hit) { s.set("selectedId", null); return; }
    if (hit.kind === "support") s.set("selectedSupport", hit.id);
    s.set("selectedId", hit.id);
  }

  function onDouble(e: React.MouseEvent) {
    const h = handlesRef.current; if (!h) return;
    const hit = h.raycastAt(e.clientX, e.clientY);
    if (hit) {
      s.set("isolateId", hit.id);
      toast(`Isolated · ${hit.id} — press Esc to exit`);
    }
  }

  /* Keyboard shortcuts (#15) */
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        s.set("isolateId", null);
        s.set("selectedId", null);
        if (s.annotationMode) s.set("annotationMode", false);
      }
      if (e.key === "r" || e.key === "R") preset("iso");
      if (e.key === "?") s.set("showShortcuts", true);
      if (e.key === " ") { e.preventDefault(); s.toggle("animPlaying"); }
      if (e.key === "x" || e.key === "X") s.toggle("xrayMode");
      if (e.key === "l" || e.key === "L") s.toggle("labels");
      if (e.key === "f" || e.key === "F") {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
        else document.exitFullscreen?.();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [s]);

  if (error) {
    return (
      <div className="absolute inset-0 flex items-center justify-center text-center p-6">
        <div>
          <div className="hmi-display text-[var(--hmi-red)] text-sm mb-2">⚠ WebGL Error</div>
          <div className="hmi-mono text-xs text-[var(--hmi-text-2)]">{error}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <div
        ref={wrapRef}
        className="absolute inset-0"
        style={{ cursor: s.annotationMode ? "crosshair" : undefined }}
        onMouseMove={onMove}
        onClick={onClick}
        onDoubleClick={onDouble}
      />

      {/* Annotations overlay (always rendered, hides itself when empty) */}
      <AnnotationsLayer sceneRef={handlesRef} />

      {/* Annotation-mode banner */}
      {s.annotationMode && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-40 hmi-display text-[11px] px-3 py-1.5 bg-[var(--hmi-cyan)]/15 border border-[var(--hmi-cyan)] text-[var(--hmi-cyan)] hmi-blink">
          📍 ANNOTATION MODE — CLICK A POINT IN THE SCENE · ESC TO EXIT
        </div>
      )}

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-[var(--hmi-bg)]/60 backdrop-blur-sm z-20">
          <div className="hmi-display text-[var(--hmi-cyan)] text-sm">
            <div className="hmi-blink">⟳ INITIALISING WEBGL · BUILDING PLANT MODEL …</div>
          </div>
        </div>
      )}

      {/* Top overlay label */}
      <div className="absolute top-2 left-3 pointer-events-none">
        <div className="hmi-display text-white text-[11px]">3D PLANT MODEL · {s.loadCase.toUpperCase()}</div>
        <div className="hmi-mono text-[10px] text-[var(--hmi-cyan)]">{s.result.toUpperCase()} · Three.js WebGL · {s.theme.toUpperCase()}</div>
      </div>

      {/* View presets */}
      <div className="absolute bottom-2 right-2 flex gap-1 z-10">
        {(["iso", "top", "front", "side"] as const).map((v) => (
          <button key={v} onClick={() => preset(v)} className="hmi-btn !py-1 !px-2 !text-[9px]">
            {v.toUpperCase()}
          </button>
        ))}
      </div>

      {/* hover tooltip */}
      {hoverTip && (
        <div
          className="fixed pointer-events-none z-50 hmi-mono text-[11px] bg-[var(--hmi-bg)]/95 border border-[var(--hmi-cyan)] px-2 py-1 rounded backdrop-blur-sm"
          style={{ left: hoverTip.x + 12, top: hoverTip.y + 12 }}
        >
          {hoverTip.text}
        </div>
      )}

      {/* Info panel */}
      <InfoPanel sceneRef={handlesRef} />
    </div>
  );
}
