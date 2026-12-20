import { describe, expect, it } from "vitest";
import { categoryColors, contrast, palette as p } from "./tokens";

/** WCAG AA: 4.5 for body text, 3 for large text and UI components. */
const TEXT = 4.5;
const UI = 3;

describe("light theme contrast", () => {
  it.each([
    ["ink on bone", p.ink900, p.bone, TEXT],
    ["muted on bone", p.ink500, p.bone, TEXT],
    ["muted on mist", p.ink500, p.mist, TEXT],
    ["ink on mist", p.ink900, p.mist, TEXT],
    ["copper text on bone", p.copper700, p.bone, TEXT],
    ["ink on copper button", p.ink900, p.copper500, TEXT],
    ["copper fill/icon on bone", p.copper500, p.bone, UI],
    ["success text on bone", p.sparkDeep, p.bone, TEXT],
    ["ink on spark", p.ink900, p.spark, TEXT],
    ["danger on bone", p.danger, p.bone, TEXT],
    ["warning on bone", p.warning, p.bone, TEXT],
    ["info on bone", p.info, p.bone, TEXT],
    ["field border on bone", p.stone, p.bone, UI],
    ["bone on ink sidebar", p.bone, p.ink900, TEXT],
    ["muted on ink sidebar", p.ink300, p.ink900, TEXT],
  ])("%s", (_name, fg, bg, min) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(min);
  });
});

describe("dark theme contrast", () => {
  it.each([
    ["bone on ink", p.bone, p.ink900, TEXT],
    ["muted on ink", p.ink300, p.ink900, TEXT],
    ["muted on ink card", p.ink300, p.ink800, TEXT],
    ["copper on ink", p.copper300, p.ink900, TEXT],
    ["ink on copper button", p.ink900, p.copper300, TEXT],
    ["spark on ink", p.spark, p.ink900, TEXT],
    ["danger on ink", p.dangerDark, p.ink900, TEXT],
    ["warning on ink", p.warningDark, p.ink900, TEXT],
    ["info on ink", p.infoDark, p.ink900, TEXT],
  ])("%s", (_name, fg, bg, min) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(min);
  });
});

describe("material colours are usable as icons and chart marks", () => {
  it.each(Object.entries(categoryColors))("%s", (_c, { light, dark }) => {
    expect(contrast(light, p.bone)).toBeGreaterThanOrEqual(UI);
    expect(contrast(dark, p.ink900)).toBeGreaterThanOrEqual(UI);
  });
});
