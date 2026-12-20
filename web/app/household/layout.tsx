import type { Metadata } from "next";
import { AppShell } from "@/components/shell/app-shell";

export const metadata: Metadata = { title: "Household", robots: { index: false } };

export default function HouseholdLayout({ children }: LayoutProps<"/household">) {
  return <AppShell role="household">{children}</AppShell>;
}
