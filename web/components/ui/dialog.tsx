"use client";

import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

const overlay =
  "fixed inset-0 z-50 bg-ink/55 backdrop-blur-[2px] data-[state=open]:animate-[fade-in_160ms_ease-out] data-[state=closed]:animate-[fade-out_120ms_ease-in]";

/** Centered dialog on desktop; bottom sheet on small screens. */
export function DialogContent({
  className,
  children,
  title,
  description,
  closeLabel = "Close",
  hideClose,
  ...props
}: ComponentProps<typeof D.Content> & { title: ReactNode; description?: ReactNode; closeLabel?: string; hideClose?: boolean }) {
  return (
    <D.Portal>
      <D.Overlay className={overlay} />
      <D.Content
        className={cn(
          "fixed z-50 flex max-h-[92dvh] w-full flex-col overflow-hidden bg-raised text-fg shadow-e2 outline-none",
          "inset-x-0 bottom-0 rounded-t-xl pb-[env(safe-area-inset-bottom)] data-[state=open]:animate-[sheet-up_260ms_var(--ease-loop)]",
          "sm:inset-auto sm:start-1/2 sm:top-1/2 sm:bottom-auto sm:max-w-lg sm:-translate-y-1/2 sm:rounded-xl sm:pb-0 sm:ltr:-translate-x-1/2 sm:rtl:translate-x-1/2 sm:data-[state=open]:animate-[dialog-in_200ms_var(--ease-loop)]",
          className,
        )}
        {...props}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line-strong sm:hidden" aria-hidden />
        <div className="flex items-start justify-between gap-4 px-5 pt-4 sm:px-6 sm:pt-6">
          <div className="min-w-0">
            <D.Title className="font-display text-xl font-medium tracking-tight">{title}</D.Title>
            {description ? (
              <D.Description className="mt-1 text-sm text-muted">{description}</D.Description>
            ) : (
              <D.Description className="sr-only">{typeof title === "string" ? title : ""}</D.Description>
            )}
          </div>
          {!hideClose && (
            <D.Close className="-me-2 -mt-1 rounded-md p-2 text-muted transition-colors hover:bg-fg/5 hover:text-fg" aria-label={closeLabel}>
              <X className="size-5" />
            </D.Close>
          )}
        </div>
        <div className="overflow-y-auto px-5 pt-4 pb-5 sm:px-6 sm:pb-6">{children}</div>
      </D.Content>
    </D.Portal>
  );
}

export function DialogFooter({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)} {...props} />;
}

/** Side panel (mobile navigation). */
export function SheetContent({ className, children, label, ...props }: ComponentProps<typeof D.Content> & { label: string }) {
  return (
    <D.Portal>
      <D.Overlay className={overlay} />
      <D.Content
        className={cn(
          "fixed inset-y-0 start-0 z-50 flex w-[86vw] max-w-xs flex-col bg-panel text-on-panel shadow-e2 outline-none ltr:data-[state=open]:animate-[slide-in-left_240ms_var(--ease-loop)] rtl:data-[state=open]:animate-[slide-in-right_240ms_var(--ease-loop)]",
          className,
        )}
        {...props}
      >
        <D.Title className="sr-only">{label}</D.Title>
        <D.Description className="sr-only">{label}</D.Description>
        {children}
      </D.Content>
    </D.Portal>
  );
}
