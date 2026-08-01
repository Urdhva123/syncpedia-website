import fs from "node:fs";
import { PAGE_INVENTORY } from "./settings";

export type PageDef = {
  id: string;
  file: string;
  url: string;
  group: string;
};

type Inventory = {
  pages: PageDef[];
  viewports: { name: string; width: number; height: number }[];
};

const inventory = JSON.parse(fs.readFileSync(PAGE_INVENTORY, "utf8")) as Inventory;

/** Canonical 51-page URL/route inventory from the approved baseline. */
export const PAGES: PageDef[] = inventory.pages;

export function resolvePageUrl(page: PageDef, baseOverride?: string): string {
  if (!baseOverride) return page.url;
  const base = baseOverride.replace(/\/$/, "");
  if (page.group === "www" || page.group === "blogs") {
    if (page.file === "index.html") return `${base}/`;
    return `${base}/${page.file}`;
  }
  if (page.group === "students") {
    const name = page.file.replace(/^students\//, "");
    if (name === "index.html") return `${base}/students/`;
    return `${base}/${page.file}`;
  }
  if (page.group === "admin") {
    const name = page.file.replace(/^admin\//, "");
    if (name === "index.html") return `${base}/admin/`;
    return `${base}/${page.file}`;
  }
  return `${base}/${page.file}`;
}
