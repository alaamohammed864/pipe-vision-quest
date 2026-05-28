import { TitleBar } from "./TitleBar";
import { Toolbar } from "./Toolbar";
import { LeftPanel } from "./LeftPanel";
import { RightPanel } from "./RightPanel";
import { BottomCharts } from "./BottomCharts";
import { BottomBar } from "./BottomBar";
import { Scene3D } from "./Scene3D";
import { PIDView } from "./PIDView";
import { ShortcutsModal } from "./ShortcutsModal";
import { useDashboard } from "@/lib/dashboard/store";

export function Dashboard() {
  const view = useDashboard((s) => s.view);
  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[var(--hmi-bg)] text-[var(--hmi-text)]">
      <div className="hmi-scanline" />
      <TitleBar />
      <Toolbar />
      <main className="flex-1 grid gap-1 p-1 overflow-hidden" aria-label="Pipe stress analysis workspace"
           style={{ gridTemplateColumns: "var(--panel-left) 1fr var(--panel-right)",
                    gridTemplateRows: "1fr var(--bottom-height)" }}>
        <aside className="row-span-2 overflow-y-auto" aria-label="Legend, threshold and visibility controls"><LeftPanel /></aside>
        <section className="hmi-panel relative overflow-hidden" aria-label="Plant model viewport">
          {/* Always mount Scene3D so the WebGL context survives view toggling;
              hide it visually when the P&ID view is active. */}
          <div className="absolute inset-0" style={{ visibility: view === "3d" ? "visible" : "hidden" }}>
            <Scene3D />
          </div>
          {view === "pid" && <PIDView />}
        </section>
        <aside className="row-span-2 overflow-y-auto" aria-label="Analysis summary and support reactions"><RightPanel /></aside>
        <section className="col-start-2 overflow-hidden" aria-label="Displacement and stress charts"><BottomCharts /></section>
      </main>
      <BottomBar />
      <ShortcutsModal />
    </div>
  );
}
