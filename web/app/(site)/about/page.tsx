import type { Metadata } from "next";
import { AboutView } from "@/components/site/pages";

export const metadata: Metadata = {
  title: "About",
  description: "Why ReLoop is building the trust layer for Pakistan's recycling economy, starting with a pilot in Nawabshah.",
};

export default function AboutPage() {
  return <AboutView />;
}
