"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { LoaderCircle } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "relative inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-[background-color,color,box-shadow,transform,border-color] duration-150 ease-[var(--ease-loop)] select-none disabled:pointer-events-none disabled:opacity-45 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-copper text-on-copper shadow-[inset_0_-2px_0_rgb(0_0_0/0.12)] hover:brightness-[1.06]",
        ink: "bg-fg text-bg hover:bg-fg/90",
        outline: "border border-field/70 bg-transparent text-fg hover:border-fg hover:bg-fg/[0.04]",
        soft: "bg-surface text-fg hover:bg-line-strong/70",
        ghost: "bg-transparent text-fg hover:bg-fg/[0.06]",
        danger: "bg-danger text-bg hover:bg-danger/90",
        "danger-outline": "border border-danger/60 text-danger hover:bg-danger-soft",
        spark: "bg-spark text-on-spark shadow-[inset_0_-2px_0_rgb(0_0_0/0.10)] hover:brightness-[1.04]",
        link: "h-auto p-0 text-copper-fg underline-offset-4 hover:underline",
        panel: "bg-on-panel/10 text-on-panel hover:bg-on-panel/15",
      },
      size: {
        sm: "h-9 rounded-sm px-3 text-sm [&_svg]:size-4",
        md: "h-11 rounded-md px-4 text-[15px] [&_svg]:size-[18px]",
        lg: "h-12 rounded-md px-5 text-base [&_svg]:size-5",
        /** Collector primary actions: 64 px tall, full width. */
        xl: "h-16 w-full rounded-lg px-6 text-lg [&_svg]:size-6",
        icon: "size-10 rounded-md [&_svg]:size-5",
        "icon-sm": "size-8 rounded-sm [&_svg]:size-4",
      },
    },
    compoundVariants: [{ variant: "link", className: "h-auto px-0" }],
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    loading?: boolean;
  };

export function Button({ className, variant, size, asChild, loading, disabled, children, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading && <LoaderCircle className="animate-spin" aria-hidden />}
          {children}
        </>
      )}
    </Comp>
  );
}
