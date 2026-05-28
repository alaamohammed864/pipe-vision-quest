import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/dashboard/Dashboard";

export const Route = createFileRoute("/")({
  component: () => <Dashboard />,
  head: () => ({
    meta: [
      { title: "ROHR2 3D Pro · Pipe Stress Analysis Dashboard" },
      { name: "description", content: "Professional ASME B31.3 pipe stress analysis HMI — interactive 3D plant model, live load cases, support reactions, P&ID schematic, and stress histograms." },
      { property: "og:title", content: "ROHR2 3D Pro · Pipe Stress Analysis Dashboard" },
      { property: "og:description", content: "Interactive 3D plant model, ASME B31.3 stress results, support reactions, and P&ID view for piping engineers." },
      { property: "og:url", content: "https://pipe-vision-quest.lovable.app/" },
      { name: "twitter:title", content: "ROHR2 3D Pro · Pipe Stress Analysis Dashboard" },
      { name: "twitter:description", content: "Interactive 3D plant model, ASME B31.3 stress results, support reactions, and P&ID view for piping engineers." },
    ],
    links: [
      { rel: "canonical", href: "https://pipe-vision-quest.lovable.app/" },
    ],
  }),
});
