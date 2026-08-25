/** Theme-aware Syncpedia brand assets (fist + lockups). */
export const BRAND_LOGOS = {
  /** Orange fist, transparent — works on light or dark */
  mark: "/assets/brand/mark.png",
  /** Orange fist on black square — favicons / app icon */
  markOnBlack: "/assets/brand/mark-orange-on-black.png",
  /** Orange fist + dark SYNCPEDIA — cream / light headers */
  lockupLight: "/assets/brand/lockup-orange-dark.png",
  /** Orange fist + white SYNCPEDIA — dark headers */
  lockupDark: "/assets/brand/lockup-orange-white.png",
  /** Orange fist + orange SYNCPEDIA on black */
  lockupOrangeOnBlack: "/assets/brand/lockup-orange-on-black.png",
  /** White fist + white SYNCPEDIA — dark mono / on photo */
  lockupMono: "/assets/brand/lockup-white.png",
} as const;

export type BrandTheme = "light" | "dark" | "mono";

export function brandLockup(theme: BrandTheme = "light"): string {
  if (theme === "dark") return BRAND_LOGOS.lockupDark;
  if (theme === "mono") return BRAND_LOGOS.lockupMono;
  return BRAND_LOGOS.lockupLight;
}

export function brandMark(onBlack = false): string {
  return onBlack ? BRAND_LOGOS.markOnBlack : BRAND_LOGOS.mark;
}
