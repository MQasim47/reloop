import type { CategoryId } from "@/lib/domain/types";

/** Raw palette (docs/DESIGN.md §1). Components use CSS variables; this mirror feeds charts, OG images and tests. */
export const palette = {
  ink900: "#15142B",
  ink800: "#1E1C38",
  ink750: "#2A2846",
  ink700: "#34314F",
  ink600: "#4A4664",
  ink500: "#5E5A6E",
  ink300: "#A9A4B5",
  bone: "#F4EFE6",
  boneRaised: "#FAF7F1",
  mist: "#E4DDD0",
  mistStrong: "#D3CABA",
  stone: "#8A8070",
  copper100: "#F6E3D6",
  copper300: "#E08A55",
  copper500: "#C8652F",
  copper700: "#9A4A1D",
  spark: "#C9F26B",
  sparkDeep: "#3D6B1A",
  danger: "#A3302A",
  dangerDark: "#F2938C",
  warning: "#85550E",
  warningDark: "#E9B45C",
  info: "#3E4C9B",
  infoDark: "#9DB0F0",
} as const;

export const categoryColors: Record<CategoryId, { light: string; dark: string }> = {
  plastic: { light: "#2F74C0", dark: "#4C8FE0" },
  paper: { light: "#B07A12", dark: "#C98F22" },
  metal: { light: "#6A55C8", dark: "#9887EF" },
  glass: { light: "#13896F", dark: "#13866A" },
  ewaste: { light: "#8E2A64", dark: "#E46CA6" },
};

/** WCAG relative luminance of a #RRGGBB colour. */
export function luminance(hex: string): number {
  const n = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(n.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
