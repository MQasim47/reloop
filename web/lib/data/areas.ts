/** Pilot service areas in Nawabshah (Shaheed Benazirabad) with approximate centres. */
export const AREAS = {
  "Housing Society": { lat: 26.2442, lng: 68.41, ur: "ہاؤسنگ سوسائٹی" },
  "Gulshan-e-Ali Colony": { lat: 26.251, lng: 68.4155, ur: "گلشنِ علی کالونی" },
  "Muslim Colony": { lat: 26.238, lng: 68.418, ur: "مسلم کالونی" },
  "Ghanghra Mohalla": { lat: 26.2422, lng: 68.4013, ur: "گھانگھرا محلہ" },
  "Kehkashan Colony": { lat: 26.2391, lng: 68.4032, ur: "کہکشاں کالونی" },
  "Sakrand Road": { lat: 26.2475, lng: 68.4221, ur: "سکرنڈ روڈ" },
  "Qazi Ahmed Road": { lat: 26.235, lng: 68.409, ur: "قاضی احمد روڈ" },
  "Station Road": { lat: 26.249, lng: 68.4065, ur: "اسٹیشن روڈ" },
  "Mohni Bazar": { lat: 26.2468, lng: 68.4042, ur: "موہنی بازار" },
  "QUEST Colony": { lat: 26.2605, lng: 68.3961, ur: "QUEST کالونی" },
  "Bilawal Colony": { lat: 26.2551, lng: 68.4232, ur: "بلاول کالونی" },
} as const;

export type AreaName = keyof typeof AREAS;
export const AREA_NAMES = Object.keys(AREAS) as AreaName[];

export function areaLabel(area: string, locale: "en" | "ur"): string {
  if (locale === "ur" && area in AREAS) return AREAS[area as AreaName].ur;
  return area;
}

/** Great-circle distance in km between two areas (0 if unknown). */
export function distanceKm(a: string, b: string): number {
  const pa = AREAS[a as AreaName];
  const pb = AREAS[b as AreaName];
  if (!pa || !pb) return 0;
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(pb.lat - pa.lat);
  const dLng = toRad(pb.lng - pa.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(pa.lat)) * Math.cos(toRad(pb.lat)) * Math.sin(dLng / 2) ** 2;
  // Road distance is roughly 1.3× straight-line in dense mohallas; minimum 0.4 km within an area.
  return Math.max(0.4, Math.round(2 * R * Math.asin(Math.sqrt(h)) * 1.3 * 10) / 10);
}

export const VEHICLES = ["Loader rickshaw", "Donkey cart", "Motorcycle with cart", "Handcart"] as const;
export const VEHICLES_UR: Record<string, string> = {
  "Loader rickshaw": "لوڈر رکشہ",
  "Donkey cart": "گدھا گاڑی",
  "Motorcycle with cart": "موٹر سائیکل ٹرالی",
  Handcart: "ہاتھ گاڑی",
};
