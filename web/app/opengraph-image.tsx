import { ImageResponse } from "next/og";
import { PRODUCT } from "@/lib/config";
import { palette } from "@/lib/design/tokens";

export const alt = `${PRODUCT.name} — ${PRODUCT.tagline.en}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Share card: Ink background, the open copper loop closing in Spark, name and tagline. */
export default function OpengraphImage() {
  const r = 150;
  const c = 2 * Math.PI * r;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", background: palette.ink900, color: palette.bone, padding: "0 90px", gap: 80 }}>
        <svg width="360" height="360" viewBox="0 0 360 360">
          <circle cx="180" cy="180" r={r} fill="none" stroke={palette.ink700} strokeWidth="26" />
          <circle
            cx="180"
            cy="180"
            r={r}
            fill="none"
            stroke={palette.copper500}
            strokeWidth="26"
            strokeLinecap="round"
            strokeDasharray={`${c * 0.78} ${c}`}
            transform="rotate(-90 180 180)"
          />
          <circle cx="180" cy="30" r="20" fill={palette.spark} />
        </svg>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 108, fontWeight: 700, letterSpacing: -3 }}>
            <span>{PRODUCT.logoText.lead}</span>
            <span style={{ color: palette.copper300 }}>{PRODUCT.logoText.tail}</span>
          </div>
          <div style={{ fontSize: 40, marginTop: 18, color: palette.mist, lineHeight: 1.25 }}>{PRODUCT.tagline.en}</div>
          <div style={{ display: "flex", marginTop: 40, fontSize: 26, color: palette.ink300 }}>
            Households · Collectors · Recyclers — {PRODUCT.pilotCity.en}, {PRODUCT.province.en}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
