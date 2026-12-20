import type { Metadata } from "next";
import { PrivacyView } from "@/components/site/pages";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What ReLoop collects, why, who sees it and how long it is kept.",
};

export default function PrivacyPage() {
  return <PrivacyView />;
}
