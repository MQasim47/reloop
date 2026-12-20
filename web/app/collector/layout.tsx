import type { Metadata } from "next";
import { AppShell } from "@/components/shell/app-shell";

export const metadata: Metadata = { title: "Collector", robots: { index: false } };

export default function CollectorLayout({ children }: LayoutProps<"/collector">) {
  return <AppShell role="collector">{children}</AppShell>;
}
