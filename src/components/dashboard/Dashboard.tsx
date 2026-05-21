import { TitleBar } from "./TitleBar";
import { Toolbar } from "./Toolbar";
import { LeftPanel } from "./LeftPanel";
import { RightPanel } from "./RightPanel";
import { BottomCharts } from "./BottomCharts";
import { BottomBar } from "./BottomBar";
import { Scene3D } from "./Scene3D";
import { ShortcutsModal } from "./ShortcutsModal";

/**
 * Dashboard shell — CSS grid layout, responsive panel widths via custom props.
 */
export function Dashboard() {
  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[var(--hmi-bg)] text-[var(--hmi-text)]">
      <div className="hmi-scanline" />
      <TitleBar />
      <Toolbar />
      <div className="flex-1 grid gap-1 p-1 overflow-hidden"
           style={{ gridTemplateColumns: "var(--panel-left) 1fr var(--panel-right)",
                    gridTemplateRows: "1fr var(--bottom-height)" }}>
        <div className="row-span-2 overflow-y-auto"><LeftPanel /></div>
        <div className="hmi-panel relative overflow-hidden"><Scene3D /></div>
        <div className="row-span-2 overflow-y-auto"><RightPanel /></div>
        <div className="col-start-2 overflow-hidden"><BottomCharts /></div>
      </div>
      <BottomBar />
      <ShortcutsModal />
    </div>
  );
}
