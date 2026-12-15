"use client";

import { Toaster as SonnerToaster } from "sonner";

interface ToasterProps {
  theme: "light" | "dark";
}

/**
 * The one toast viewport in the application. ThemeProvider mounts it so toasts
 * follow the active data-theme attribute, and any feature can call toast()
 * without a provider.
 */
export function Toaster({ theme }: ToasterProps) {
  return (
    <SonnerToaster
      theme={theme}
      position="top-right"
      closeButton
      richColors
      toastOptions={{
        classNames: {
          toast:
            "!rounded-lg !border !border-[var(--color-border)] !bg-[var(--color-bg-elevated)] !text-[var(--color-text)]",
          description: "!text-[var(--color-text-secondary)]",
          actionButton: "!bg-[var(--color-primary)] !text-[var(--color-primary-on)]",
          cancelButton: "!bg-[var(--color-bg-sunken)] !text-[var(--color-text-secondary)]",
        },
      }}
    />
  );
}
