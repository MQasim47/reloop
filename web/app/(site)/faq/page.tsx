import type { Metadata } from "next";
import { FaqView } from "@/components/site/pages";

export const metadata: Metadata = {
  title: "FAQ",
  description: "How ReLoop pickups, weights, payments, disputes and reward points work for households, collectors, recyclers and businesses.",
};

export default function FaqPage() {
  return <FaqView />;
}
