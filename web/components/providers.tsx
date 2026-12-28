"use client";

import { MotionConfig } from "framer-motion";
import { Direction } from "radix-ui";
import { Toaster } from "sonner";
import type { ReactNode } from "react";
import { DataProvider } from "@/lib/data/queries";
import type { PublicConfig } from "@/lib/mode";
import { ModeBanner } from "@/components/shell/mode-banner";
import type { Locale } from "@/lib/i18n/core";
import { I18nProvider, useT } from "@/lib/i18n/provider";
import { ThemeProvider, useTheme } from "@/lib/theme";

function Inner({ children }: { children: ReactNode }) {
  const { dir } = useT();
  const { resolved } = useTheme();
  return (
    <Direction.Provider dir={dir}>
      {children}
      <Toaster
        dir={dir}
        theme={resolved}
        position="top-center"
        offset={16}
        gap={8}
        toastOptions={{
          classNames: {
            toast: "!rounded-md !border !border-line !bg-panel !text-on-panel !shadow-e2 !font-sans !text-[14px] !gap-3 !px-4 !py-3",
            description: "!text-on-panel-muted",
            success: "[&_[data-icon]]:!text-[var(--color-brand-spark)]",
            error: "[&_[data-icon]]:!text-[#F2938C]",
            actionButton: "!bg-copper !text-on-copper !font-semibold",
          },
        }}
      />
    </Direction.Provider>
  );
}

export function Providers({ locale, config, children }: { locale: Locale; config: PublicConfig; children: ReactNode }) {
  return (
    <ThemeProvider>
      <I18nProvider initialLocale={locale}>
        <DataProvider config={config}>
          <MotionConfig reducedMotion="user">
            <Inner>
              {config.fallback && <ModeBanner />}
              {children}
            </Inner>
          </MotionConfig>
        </DataProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
