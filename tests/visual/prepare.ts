import type { Page } from "playwright";

/** Prepare a page exactly like the Stage 0 baseline capture. */
export async function prepareForVisualCapture(page: Page): Promise<void> {
  await page.evaluate(async () => {
    try {
      await document.fonts.ready;
    } catch {
      /* ignore */
    }
  });
  await page.waitForTimeout(800);
  await page.evaluate(async () => {
    const step = Math.max(500, Math.floor(innerHeight * 0.8));
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 20));
    }
    scrollTo(0, 0);
  });
  await page.waitForTimeout(300);
  await page.addStyleTag({
    content:
      "*,*::before,*::after{animation-play-state:paused!important;caret-color:transparent!important}",
  });
}

export type DesignSnapshot = {
  title: string;
  finalUrl: string;
  documentSize: { width: number; height: number };
  colors: string[];
  fonts: {
    fontFamily: string;
    fontSize: string;
    fontWeight: string;
    lineHeight: string;
    letterSpacing: string;
    count: number;
  }[];
  borderRadii: string[];
  boxShadows: string[];
  transitions: string[];
  animations: string[];
  keyframes: string[];
  majorBlocks: {
    element: string;
    id: string | null;
    className: string;
    margin: string[];
    padding: string[];
    width: number;
    height: number;
    borderRadius: string[];
    boxShadow: string;
    display: string;
    position: string;
  }[];
};

export async function extractDesign(page: Page): Promise<DesignSnapshot> {
  return page.evaluate(() => {
    const colorProps = [
      "color",
      "backgroundColor",
      "borderTopColor",
      "borderRightColor",
      "borderBottomColor",
      "borderLeftColor",
      "outlineColor",
      "textDecorationColor",
      "fill",
      "stroke",
    ] as const;
    const colors = new Set<string>();
    const fonts = new Map<
      string,
      {
        fontFamily: string;
        fontSize: string;
        fontWeight: string;
        lineHeight: string;
        letterSpacing: string;
        count: number;
      }
    >();
    const radii = new Set<string>();
    const shadows = new Set<string>();
    const transitions = new Set<string>();
    const animations = new Set<string>();
    const majorSelector =
      'header, main > section, footer, form, article, .section, .hero, .nav-pill, [class*="card"]';
    const major: DesignSnapshot["majorBlocks"] = [];
    const els = [...document.querySelectorAll("*")];
    for (const el of els) {
      const cs = getComputedStyle(el);
      for (const prop of colorProps) {
        const val = cs[prop];
        if (val && val !== "rgba(0, 0, 0, 0)" && val !== "none" && val !== "transparent") {
          colors.add(val);
        }
      }
      const key = [cs.fontFamily, cs.fontSize, cs.fontWeight, cs.lineHeight, cs.letterSpacing].join(
        " | ",
      );
      if (!fonts.has(key)) {
        fonts.set(key, {
          fontFamily: cs.fontFamily,
          fontSize: cs.fontSize,
          fontWeight: cs.fontWeight,
          lineHeight: cs.lineHeight,
          letterSpacing: cs.letterSpacing,
          count: 0,
        });
      }
      fonts.get(key)!.count++;
      for (const r of [
        cs.borderTopLeftRadius,
        cs.borderTopRightRadius,
        cs.borderBottomRightRadius,
        cs.borderBottomLeftRadius,
      ]) {
        if (r !== "0px") radii.add(r);
      }
      if (cs.boxShadow && cs.boxShadow !== "none") shadows.add(cs.boxShadow);
      if (
        cs.transitionProperty &&
        cs.transitionProperty !== "all 0s ease 0s" &&
        cs.transitionDuration !== "0s"
      ) {
        transitions.add(
          [
            cs.transitionProperty,
            cs.transitionDuration,
            cs.transitionTimingFunction,
            cs.transitionDelay,
          ].join(" | "),
        );
      }
      if (cs.animationName && cs.animationName !== "none") {
        animations.add(
          [
            cs.animationName,
            cs.animationDuration,
            cs.animationTimingFunction,
            cs.animationDelay,
            cs.animationIterationCount,
            cs.animationDirection,
            cs.animationFillMode,
          ].join(" | "),
        );
      }
    }
    for (const el of document.querySelectorAll(majorSelector)) {
      const cs = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      major.push({
        element: el.tagName.toLowerCase(),
        id: el.id || null,
        className:
          typeof el.className === "string" ? el.className.trim().replace(/\s+/g, " ") : "",
        margin: [cs.marginTop, cs.marginRight, cs.marginBottom, cs.marginLeft],
        padding: [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft],
        width: Math.round(rect.width * 100) / 100,
        height: Math.round(rect.height * 100) / 100,
        borderRadius: [
          cs.borderTopLeftRadius,
          cs.borderTopRightRadius,
          cs.borderBottomRightRadius,
          cs.borderBottomLeftRadius,
        ],
        boxShadow: cs.boxShadow,
        display: cs.display,
        position: cs.position,
      });
    }
    const keyframes: string[] = [];
    for (const sheet of [...document.styleSheets]) {
      try {
        for (const rule of [...sheet.cssRules]) {
          if (rule.type === CSSRule.KEYFRAMES_RULE) keyframes.push(rule.cssText);
        }
      } catch {
        /* cross-origin sheets */
      }
    }
    return {
      title: document.title,
      finalUrl: location.href,
      documentSize: {
        width: document.documentElement.scrollWidth,
        height: document.documentElement.scrollHeight,
      },
      colors: [...colors].sort(),
      fonts: [...fonts.values()].sort((a, b) => b.count - a.count),
      borderRadii: [...radii].sort(),
      boxShadows: [...shadows].sort(),
      transitions: [...transitions].sort(),
      animations: [...animations].sort(),
      keyframes: [...new Set(keyframes)].sort(),
      majorBlocks: major,
    };
  });
}
