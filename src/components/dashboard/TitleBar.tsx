import { useDashboard } from "@/lib/dashboard/store";
import { I18N } from "@/lib/dashboard/i18n";

export function TitleBar() {
  const s = useDashboard();
  const t = I18N[s.lang];
  return (
    <div className="flex items-center gap-3 px-3 py-1 bg-gradient-to-r from-[#020810] via-[#051020] to-[#020810] border-b border-[var(--hmi-border)] hmi-mono text-[11px] text-[var(--hmi-cyan)] shrink-0">
      <div className="hmi-display font-bold text-[13px] text-white tracking-[2px]">ROHR2</div>
      <span className="text-[var(--hmi-cyan)]">31.1 · Dynamic</span>
      <span className="text-[var(--hmi-border)]">|</span>
      <span className="text-[var(--hmi-text-2)]">[ {t.title} ]</span>
      <div className="ml-auto text-[var(--hmi-text-2)]">MEC-S2-ISO-001 · REV. B</div>
      <button
        className="ml-3 hmi-btn !py-0.5 !px-2 !text-[10px]"
        onClick={() => s.set("lang", s.lang === "en" ? "ar" : "en")}
      >{s.lang === "en" ? "العربية" : "EN"}</button>
      <button
        className="hmi-btn !py-0.5 !px-2 !text-[10px]"
        onClick={() => s.set("theme", s.theme === "dark" ? "light" : "dark")}
      >{s.theme === "dark" ? "☀" : "🌙"}</button>
      <div className="flex gap-1 ml-2">
        <button title="Minimize" className="w-3 h-3 rounded-full bg-[#febc2e] hover:brightness-125" />
        <button
          title="Fullscreen"
          className="w-3 h-3 rounded-full bg-[#27c93f] hover:brightness-125"
          onClick={() => {
            if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
            else document.exitFullscreen?.();
          }}
        />
        <button
          title="Close"
          className="w-3 h-3 rounded-full bg-[#ff5f56] hover:brightness-125"
          onClick={() => window.confirm("Close ROHR2?") && window.close()}
        />
      </div>
    </div>
  );
}
