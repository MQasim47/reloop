"use client";

import { useReducedMotion } from "framer-motion";
import { useState, type ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";

type TipProps = TooltipContentProps<ValueType, NameType>;
import { CATEGORY_IDS, type CategoryId } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { CategoryDot } from "./category";
import { Table, TD, TH, THead, TR } from "./data-display";

/* Every colour is a CSS variable, so light/dark swap without re-rendering. */
const AXIS = { fontSize: 12, fill: "var(--muted)" };
const catFill = (c: CategoryId) => `var(--cat-${c})`;

/** Short grow-in, or none when the user prefers reduced motion. */
function useAnim() {
  const reduce = useReducedMotion();
  return { isAnimationActive: !reduce, animationDuration: 450 };
}

export interface ChartRow {
  label: string;
  value?: number;
  byCategory?: Record<CategoryId, number>;
}

function TooltipCard({ title, rows }: { title: string; rows: { key: string; label: ReactNode; value: string; dot?: CategoryId }[] }) {
  return (
    <div className="min-w-40 rounded-md border border-line bg-raised px-3 py-2 text-sm text-fg shadow-e2">
      <div className="mb-1 text-xs font-semibold text-muted">{title}</div>
      {rows.map((r) => (
        <div key={r.key} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-2">
            {r.dot && <CategoryDot category={r.dot} />}
            {r.label}
          </span>
          <span className="num" dir="ltr">
            {r.value}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Wrapper with a title, an optional legend and a table view toggle. */
export function ChartFrame({
  title,
  legend,
  table,
  children,
  className,
}: {
  title: ReactNode;
  legend?: ReactNode;
  table: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const { t } = useT();
  const [showTable, setShowTable] = useState(false);
  return (
    <figure className={cn("flex flex-col gap-3", className)}>
      <figcaption className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold">{title}</span>
        <button type="button" onClick={() => setShowTable((v) => !v)} className="text-xs font-medium text-muted underline-offset-4 hover:text-fg hover:underline">
          {showTable ? t("common.hideTable") : t("common.showTable")}
        </button>
      </figcaption>
      {legend}
      {showTable ? <div className="max-h-72 overflow-auto">{table}</div> : <div dir="ltr">{children}</div>}
    </figure>
  );
}

export function MaterialLegend({ categories = CATEGORY_IDS }: { categories?: readonly CategoryId[] }) {
  const { fmt } = useT();
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      {categories.map((c) => (
        <li key={c} className="flex items-center gap-1.5">
          <CategoryDot category={c} />
          {fmt.category(c)}
        </li>
      ))}
    </ul>
  );
}

/** One series per period (e.g. kg per week). */
export function SimpleBars({
  title,
  rows,
  format,
  valueLabel,
  height = 220,
}: {
  title: ReactNode;
  rows: ChartRow[];
  format: (n: number) => string;
  valueLabel: string;
  height?: number;
}) {
  const { t } = useT();
  const anim = useAnim();
  return (
    <ChartFrame
      title={title}
      table={
        <Table>
          <THead>
            <TR>
              <TH>{t("common.date")}</TH>
              <TH className="text-end">{valueLabel}</TH>
            </TR>
          </THead>
          <tbody>
            {rows.map((r) => (
              <TR key={r.label}>
                <TD>{r.label}</TD>
                <TD className="num text-end">{format(r.value ?? 0)}</TD>
              </TR>
            ))}
          </tbody>
        </Table>
      }
    >
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={rows} margin={{ top: 8, right: 4, left: -12, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} tickFormatter={(v: number) => format(v)} />
          <Tooltip
            cursor={{ fill: "var(--fg)", fillOpacity: 0.05 }}
            content={({ active, payload, label }: TipProps) =>
              active && payload?.length ? (
                <TooltipCard title={String(label)} rows={[{ key: "v", label: valueLabel, value: format(Number(payload[0].value)) }]} />
              ) : null
            }
          />
          <Bar dataKey="value" fill="var(--copper)" radius={[4, 4, 0, 0]} maxBarSize={36} {...anim} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

/** Stacked bars of kilos by material per period. */
export function MaterialStack({
  title,
  rows,
  format,
  height = 260,
}: {
  title: ReactNode;
  rows: ChartRow[];
  format: (n: number) => string;
  height?: number;
}) {
  const { t, fmt } = useT();
  const anim = useAnim();
  const data = rows.map((r) => ({ label: r.label, ...r.byCategory }));
  const present = CATEGORY_IDS.filter((c) => rows.some((r) => (r.byCategory?.[c] ?? 0) > 0));
  return (
    <ChartFrame
      title={title}
      legend={<MaterialLegend categories={present} />}
      table={
        <Table>
          <THead>
            <TR>
              <TH>{t("common.date")}</TH>
              {present.map((c) => (
                <TH key={c} className="text-end">
                  {fmt.category(c)}
                </TH>
              ))}
            </TR>
          </THead>
          <tbody>
            {rows.map((r) => (
              <TR key={r.label}>
                <TD>{r.label}</TD>
                {present.map((c) => (
                  <TD key={c} className="num text-end">
                    {format(r.byCategory?.[c] ?? 0)}
                  </TD>
                ))}
              </TR>
            ))}
          </tbody>
        </Table>
      }
    >
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 8, right: 4, left: -12, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} tickFormatter={(v: number) => format(v)} />
          <Tooltip
            cursor={{ fill: "var(--fg)", fillOpacity: 0.05 }}
            content={({ active, payload, label }: TipProps) =>
              active && payload?.length ? (
                <TooltipCard
                  title={String(label)}
                  rows={[...payload]
                    .reverse()
                    .filter((p) => Number(p.value) > 0)
                    .map((p) => ({ key: String(p.dataKey), dot: p.dataKey as CategoryId, label: fmt.category(p.dataKey as CategoryId), value: format(Number(p.value)) }))}
                />
              ) : null
            }
          />
          {present.map((c, i) => (
            <Bar
              key={c}
              dataKey={c}
              stackId="kg"
              fill={catFill(c)}
              stroke="var(--raised)"
              strokeWidth={2}
              maxBarSize={36}
              radius={i === present.length - 1 ? [4, 4, 0, 0] : 0}
              {...anim}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

/** Share of kilos by material: donut plus a labelled list (identity never colour-alone). */
export function MaterialShare({ title, totals, format }: { title: ReactNode; totals: Record<CategoryId, number>; format: (n: number) => string }) {
  const { t, fmt } = useT();
  const data = CATEGORY_IDS.map((c) => ({ c, v: totals[c] })).filter((d) => d.v > 0);
  const sum = data.reduce((s, d) => s + d.v, 0);
  const list = (
    <ul className="flex flex-col gap-2 text-sm">
      {data.map((d) => (
        <li key={d.c} className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <CategoryDot category={d.c} />
            {fmt.category(d.c)}
          </span>
          <span className="num text-muted" dir="ltr">
            {format(d.v)} · {fmt.percent(sum ? d.v / sum : 0, 0)}
          </span>
        </li>
      ))}
    </ul>
  );
  return (
    <ChartFrame title={title} table={list}>
      <div className="grid items-center gap-4 sm:grid-cols-[160px_1fr]">
        <ResponsiveContainer width="100%" height={160}>
          <PieChart>
            <Pie data={data} dataKey="v" nameKey="c" innerRadius={48} outerRadius={76} paddingAngle={1} stroke="var(--raised)" strokeWidth={2} isAnimationActive={false}>
              {data.map((d) => (
                <Cell key={d.c} fill={catFill(d.c)} />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }: TipProps) =>
                active && payload?.length ? (
                  <TooltipCard
                    title={t("common.material")}
                    rows={[{ key: "v", dot: payload[0].name as CategoryId, label: fmt.category(payload[0].name as CategoryId), value: format(Number(payload[0].value)) }]}
                  />
                ) : null
              }
            />
          </PieChart>
        </ResponsiveContainer>
        <div dir="auto">{list}</div>
      </div>
    </ChartFrame>
  );
}
