import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/dashboard/Dashboard";

export const Route = createFileRoute("/")({
  component: () => <Dashboard />,
  head: () => ({
    meta: [
      { title: "ROHR2 3D Pro · Pipe Stress Analysis Dashboard" },
      { name: "description", content: "Professional ASME B31.3 pipe stress analysis HMI — 3D plant model, live load cases, support reactions and stress histograms." },
    ],
  }),
});
