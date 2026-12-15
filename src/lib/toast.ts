import type { ReactNode } from "react";
import { toast as sonner } from "sonner";

/**
 * Application toast API.
 *
 * shadcn/ui ships sonner as its toast layer; this module is the single import
 * every feature uses, so a message never reaches for a component library's
 * static singleton. The optional second argument accepts either the legacy
 * seconds form or a sonner options object.
 */
type ToastOptions = {
  description?: ReactNode;
  duration?: number;
  id?: string;
};

type ToastArg = number | ToastOptions | undefined;

function toOptions(value?: ToastArg): ToastOptions | undefined {
  if (value === undefined) return undefined;
  return typeof value === "number" ? { duration: value * 1000 } : value;
}

export const toast = {
  success(content: ReactNode, options?: ToastArg) {
    return sonner.success(content, toOptions(options));
  },
  error(content: ReactNode, options?: ToastArg) {
    return sonner.error(content, toOptions(options));
  },
  info(content: ReactNode, options?: ToastArg) {
    return sonner.info(content, toOptions(options));
  },
  warning(content: ReactNode, options?: ToastArg) {
    return sonner.warning(content, toOptions(options));
  },
  loading(content: ReactNode, options?: ToastArg) {
    return sonner.loading(content, toOptions(options));
  },
  message(content: ReactNode, options?: ToastArg) {
    return sonner(content, toOptions(options));
  },
  destroy(id?: string | number) {
    sonner.dismiss(id);
  },
};
