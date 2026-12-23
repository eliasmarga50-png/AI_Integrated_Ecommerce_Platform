/** Marketplace typography scale and font-family tokens. */
export const TYPOGRAPHY_TOKENS = {
  fontFamily: {
    sans: "var(--font-sans), system-ui, -apple-system, sans-serif",
    mono: "var(--font-mono), ui-monospace, SFMono-Regular, monospace",
  },
  scale: {
    xs: { size: "0.75rem", lineHeight: "1rem" },
    sm: { size: "0.875rem", lineHeight: "1.25rem" },
    base: { size: "1rem", lineHeight: "1.5rem" },
    lg: { size: "1.125rem", lineHeight: "1.75rem" },
    xl: { size: "1.25rem", lineHeight: "1.75rem" },
    "2xl": { size: "1.5rem", lineHeight: "2rem" },
    "3xl": { size: "1.875rem", lineHeight: "2.25rem" },
  },
} as const;
