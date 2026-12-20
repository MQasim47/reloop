# ReLoop design system — "Ink & Copper"

Premium, warm, creative. Deliberately **not** the green-and-white look of other recycling apps.
The feeling to aim for is a well-made ledger crossed with a craft workshop: warm paper, deep ink,
a copper accent that marks the action, and one electric lime that only appears when the loop closes.

## 1. Colour

| Token | Hex | Use |
|---|---|---|
| Ink | `#15142B` | Text, dark surfaces, dark theme background |
| Bone | `#F4EFE6` | Light background. **Never pure white.** |
| Bone raised | `#FAF7F1` | Raised cards on Bone (dialogs, popovers) |
| Mist | `#E4DDD0` | Cards, borders, quiet fills |
| Mist strong | `#D3CABA` | Dividers on Mist |
| Stone | `#8A8070` | Form-field borders (3:1 on Bone) |
| Copper 500 | `#C8652F` | Brand, primary actions (fill) — use **Ink** text on it |
| Copper 700 | `#9A4A1D` | Copper as **text/links** on light backgrounds |
| Copper 300 | `#E08A55` | Copper on dark backgrounds (text and fills) |
| Spark | `#C9F26B` | **Only** success, rewards, "loop closed". Ink text on it. |
| Spark deep | `#3D6B1A` | Success text on light backgrounds |
| Danger | `#A3302A` / dark `#F2938C` | Errors, disputes, mismatch |
| Warning | `#85550E` / dark `#E9B45C` | Pending, waiting states |
| Info | `#3E4C9B` / dark `#9DB0F0` | Neutral info |

Material colours (category tiles and charts) are distinct hues that are never Spark or Copper. In chart order:

| Material | Light | Dark |
|---|---|---|
| Plastic | `#2F74C0` blue | `#4C8FE0` |
| Paper & cardboard | `#B07A12` ochre | `#C98F22` |
| Metal | `#6A55C8` violet | `#9887EF` |
| Glass | `#13896F` sea-green | `#13866A` |
| E-waste | `#8E2A64` plum | `#E46CA6` |

Both sets pass a colour-vision check in this order (lightness band, chroma floor, adjacent-pair
colour-blind separation ΔE ≥ 8, normal-vision ΔE ≥ 15, ≥ 3:1 on the raised card surface). Charts
also label materials in a legend and tooltip, so colour is never the only cue.

### Contrast (WCAG AA) — checked in `web/lib/design/contrast.test.ts`
- Ink on Bone 16.7:1, Muted `#5E5A6E` on Bone 5.8:1, on Mist 4.9:1.
- Copper 500 on Bone is **3.4:1**: allowed only for large text, icons and fills. Text uses Copper 700 (5.4:1).
- Ink on Copper 500 4.6:1: primary button text is Ink, not white.
- Spark is never text on light backgrounds; success text uses Spark deep.
- Dark theme: Bone on Ink 16.7:1, muted `#A9A4B5` 7.2:1, Copper 300 6.8:1.

## 2. Type
- **Fraunces** (variable, optical size): display headlines, big numbers (kg, PKR, points). Tight tracking, weight 500–600.
- **Plus Jakarta Sans**: all UI text. 14/16 px body, 600 for labels.
- **Noto Nastaliq Urdu**: everything when the language is Urdu. Nastaliq needs ~1.9–2.1 line-height;
  never set Urdu in uppercase/tracking. Numbers stay Western digits (as on Pakistani receipts and apps).
- Numbers use tabular figures (`tabular-nums`) in tables and weight displays.

## 3. Shape, space, depth
- 4 px base. Radii: 8 (chips, inputs), 14 (cards), 20 (large cards), 28 (hero panels), pill.
- Light theme: soft ink shadows (e1 `0 8px 24px ink/8%`, e2 `0 16px 40px ink/14%`). Dark: hairline borders, no shadows.
- Paper grain: a very subtle noise texture on hero surfaces only.

## 4. Signature: the Loop
A pickup is drawn as a ring with six stations — Requested, Accepted, Collected, Confirmed, In batch, Delivered.
The arc draws in Copper as the pickup advances; the unfinished part is a dashed Mist track.
When waste reaches the recycler, the gap closes, the ring turns **Spark**, and a single soft pulse plays.
The logo is the same ring with a gap. Use the loop for tracking only — not as decoration everywhere.

## 5. Motion
- Durations 150–350 ms, ease `[0.2, 0.8, 0.2, 1]`. The loop-closing moment may run 900 ms.
- Motion explains change (step transitions, list items entering, the ring drawing). No idle animations.
- `prefers-reduced-motion`: no transforms or path drawing; instant state changes with opacity only.

## 6. Components
Buttons (primary copper, secondary ink, outline, ghost, danger; sizes sm/md/lg/xl — xl = 64 px for collectors),
inputs, selects, textareas, cards, status chips (one colour per status), category tiles, loop tracker,
weight display, stat tiles, tables, dialogs, sheets, toasts, skeletons, empty and error states, number pad.

Status chip colours: Requested=info, Accepted=copper, Collected=warning, Confirmed=ink,
In batch=plum, Delivered=spark-deep, Rewarded=spark (filled), Cancelled=muted, Disputed=danger.

## 7. Layout
- Public site: max width 1200, generous whitespace, editorial headlines.
- Household/Recycler/Admin: sidebar (Ink) on desktop, top bar + bottom tabs below 1024 px.
- Collector: mobile-first single column (max 560 px), 56 px minimum touch targets, xl buttons for primary actions.
- Supported widths: 360 px to desktop. Logical properties everywhere for RTL.

## 8. Voice
Plain, respectful, specific. "Weighed 4.2 kg plastic" not "Great job!". Numbers have units (kg, PKR).
Estimates are always labelled as estimates; pilot targets are labelled as targets.
