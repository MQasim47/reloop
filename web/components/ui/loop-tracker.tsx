"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { LOOP_STAGES, loopProgress } from "@/lib/domain/status";
import type { Pickup } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

const N = LOOP_STAGES.length;
const EASE = [0.2, 0.8, 0.2, 1] as const;

/**
 * The signature element: a pickup drawn as a ring with six stations. The copper
 * arc grows as the pickup advances; when the material reaches the recycler the
 * gap closes, the ring turns Spark and a single pulse plays.
 */
export function LoopTracker({
  pickup,
  size = "lg",
  children,
  className,
}: {
  pickup: Pick<Pickup, "status" | "events">;
  size?: "sm" | "md" | "lg";
  children?: ReactNode;
  className?: string;
}) {
  const { t, dir } = useT();
  const reduce = useReducedMotion();
  const progress = loopProgress(pickup);
  const { stage, closed, halted } = progress;
  const showStations = size !== "sm";
  const showLabels = size === "lg";
  const R = showLabels ? 31 : size === "md" ? 42 : 40;
  const stroke = size === "sm" ? 9 : showLabels ? 3.4 : 4.2;
  const fraction = closed ? 1 : stage / N;
  const rtl = dir === "rtl";

  const arcColor = closed ? "var(--spark)" : halted === "disputed" ? "var(--danger)" : halted === "cancelled" ? "var(--muted)" : "var(--copper)";
  const pos = (i: number, radius = R) => {
    const a = (-90 + (360 / N) * i) * (Math.PI / 180);
    const x = Math.cos(a) * radius;
    return { x: 50 + (rtl ? -x : x), y: 50 + Math.sin(a) * radius };
  };

  const label = halted === "disputed" ? t("loop.disputed") : halted === "cancelled" ? t("loop.cancelled") : closed ? t("loop.closed") : t("loop.open");
  const aria = t("loop.ariaLabel", { status: t(`status.${pickup.status}`), n: stage + 1 });
  const transition = reduce ? { duration: 0 } : { duration: closed ? 0.9 : 0.6, ease: EASE };

  return (
    <div
      role="img"
      aria-label={`${aria}. ${label}`}
      className={cn(
        "relative aspect-square",
        size === "lg" && "w-full max-w-[380px]",
        size === "md" && "w-full max-w-[220px]",
        size === "sm" && "size-11 shrink-0",
        className,
      )}
      data-loop-closed={closed || undefined}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full overflow-visible">
        {/* Halo when the loop closes */}
        {closed && showStations && (
          <motion.circle
            cx="50"
            cy="50"
            r={R}
            fill="none"
            stroke="var(--spark)"
            strokeWidth={stroke * 3.2}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.35, 0.16] }}
            transition={reduce ? { duration: 0 } : { duration: 1.4, delay: 0.6, ease: "easeOut" }}
          />
        )}
        {/* Track */}
        <circle
          cx="50"
          cy="50"
          r={R}
          fill="none"
          stroke="var(--track)"
          strokeWidth={size === "sm" ? stroke : stroke * 0.55}
          strokeDasharray={size === "sm" ? undefined : "1.2 2.2"}
          strokeLinecap="round"
          opacity={size === "sm" ? 0.55 : 1}
        />
        {/* Progress arc */}
        <g transform={rtl ? "matrix(-1 0 0 1 100 0)" : undefined}>
          <motion.circle
            cx="50"
            cy="50"
            r={R}
            fill="none"
            stroke={arcColor}
            strokeWidth={stroke}
            strokeLinecap="round"
            transform="rotate(-90 50 50)"
            initial={{ pathLength: reduce ? fraction : Math.max(0, fraction - 1 / N) }}
            animate={{ pathLength: fraction }}
            transition={transition}
          />
        </g>
        {/* Stations */}
        {showStations &&
          LOOP_STAGES.map((s, i) => {
            const p = pos(i);
            const reached = closed || i <= stage;
            const current = !closed && i === stage;
            const fill = !reached ? "var(--bg)" : closed ? "var(--spark)" : halted && current ? arcColor : "var(--copper)";
            const r = current ? (showLabels ? 4.4 : 5.2) : showLabels ? 3 : 3.6;
            return (
              <g key={s}>
                {current && !halted && !reduce && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={r + 2}
                    fill="none"
                    stroke="var(--copper)"
                    strokeWidth="1"
                    style={{ transformBox: "fill-box", transformOrigin: "center", animation: "ring-pulse 1.6s ease-out 2" }}
                  />
                )}
                <motion.circle
                  cx={p.x}
                  cy={p.y}
                  r={r}
                  fill={fill}
                  stroke={reached ? fill : "var(--track)"}
                  strokeWidth={reached ? 0 : 1.1}
                  initial={false}
                  animate={{ r }}
                  transition={transition}
                />
                {reached && !current && (
                  <path
                    d={`M ${p.x - r * 0.45} ${p.y + r * 0.02} l ${r * 0.32} ${r * 0.32} l ${r * 0.6} ${-r * 0.62}`}
                    fill="none"
                    stroke="var(--on-copper)"
                    strokeWidth={showLabels ? 0.9 : 1.1}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
              </g>
            );
          })}
      </svg>

      {showLabels &&
        LOOP_STAGES.map((s, i) => {
          const p = pos(i, R + 9.5);
          const reached = closed || i <= stage;
          const alignX = Math.abs(p.x - 50) < 4 ? "-50%" : p.x > 50 ? "0%" : "-100%";
          const alignY = Math.abs(p.y - 50) < 4 ? "-50%" : p.y > 50 ? "-10%" : "-90%";
          return (
            <span
              key={s}
              className={cn(
                "absolute max-w-[30%] text-[11px] leading-tight font-semibold whitespace-nowrap sm:text-xs",
                reached ? "text-fg" : "text-muted",
                !closed && i === stage && (halted === "disputed" ? "text-danger" : "text-copper-fg"),
              )}
              style={{ left: `${p.x}%`, top: `${p.y}%`, transform: `translate(${alignX}, ${alignY})` }}
            >
              {t(`loop.stations.${s}`)}
            </span>
          );
        })}

      {children && (
        <div className={cn("absolute inset-0 flex flex-col items-center justify-center text-center", showLabels ? "p-[24%]" : "p-[16%]")}>{children}</div>
      )}
    </div>
  );
}

/** Text block for the ring's centre. */
export function LoopCenter({ pickup, primary, secondary }: { pickup: Pick<Pickup, "status" | "events">; primary?: ReactNode; secondary?: ReactNode }) {
  const { t } = useT();
  const { stage, closed, halted } = loopProgress(pickup);
  return (
    <>
      <span
        className={cn(
          "mb-1 text-[11px] font-semibold tracking-wider uppercase",
          closed ? "rounded-full bg-spark px-2 py-0.5 text-on-spark" : halted === "disputed" ? "text-danger" : "text-muted",
        )}
      >
        {closed ? t("loop.closed") : halted ? t(halted === "disputed" ? "loop.disputed" : "loop.cancelled") : t("loop.stepOf", { n: stage + 1 })}
      </span>
      <span className="font-display text-xl leading-tight font-medium text-fg sm:text-2xl">{primary ?? t(`status.${pickup.status}`)}</span>
      {secondary && <span className="mt-1 text-xs text-muted sm:text-sm">{secondary}</span>}
    </>
  );
}
