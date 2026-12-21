import type { MetadataRoute } from "next";
import { PRODUCT } from "@/lib/config";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/about", "/faq", "/privacy", "/sign-in"].map((path) => ({
    url: `${PRODUCT.siteUrl}${path}`,
    changeFrequency: "monthly",
    priority: path === "" ? 1 : 0.6,
  }));
}
