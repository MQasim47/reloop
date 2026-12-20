import type { Metadata } from "next";
import { AppShell } from "@/components/shell/app-shell";

export const metadata: Metadata = { title: "Recycler", robots: { index: false } };

export default function RecyclerLayout({ children }: LayoutProps<"/recycler">) {
  return <AppShell role="recycler">{children}</AppShell>;
}
