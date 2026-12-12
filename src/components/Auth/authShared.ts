import type { Route } from "next";

export const AUTH_FIELD_LABEL_CLASS =
  "text-[14px] leading-none font-normal tracking-[0.14px] text-foreground lg:text-[16px] lg:tracking-[0.16px]";

export const AUTH_INPUT_CLASS =
  "h-[42px] rounded-[8px] border-border bg-card/85 px-4 text-[14px] tracking-[0.14px] text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/20 dark:bg-input/60 lg:h-[48px] lg:rounded-[12px] lg:text-[16px] lg:tracking-[0.16px]";

export const AUTH_PRIMARY_BUTTON_CLASS =
  "h-[44px] w-full rounded-[12px] bg-primary text-[16px] font-medium tracking-[0.16px] text-primary-foreground shadow-sm hover:bg-primary/90 active:bg-primary/80 lg:h-[52px] lg:text-[20px] lg:tracking-[0.2px]";

export const isSafeCallbackUrl = (value: string | null): value is Route => {
  if (!value) return false;
  if (/[\u0000-\u001F\u007F\\]/.test(value)) return false;
  if (!value.startsWith("/") || value.startsWith("//")) return false;
  if (value.startsWith("/api")) return false;
  try {
    const parsed = new URL(value, "https://lumiwalls.invalid");
    return parsed.origin === "https://lumiwalls.invalid";
  } catch {
    return false;
  }
};
