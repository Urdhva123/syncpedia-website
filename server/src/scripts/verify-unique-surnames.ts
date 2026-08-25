import { SEED_LAYOUT_VERSION } from "../repositories/cybersync-seed.js";
import {
  ensureLeaderboardAtmosphere,
  ensureCurrentCycle,
  rebuildSnapshot,
  getLeaderboard,
} from "../repositories/cybersync-store.js";

console.log("version", SEED_LAYOUT_VERSION);
ensureLeaderboardAtmosphere();
const c = ensureCurrentCycle();
rebuildSnapshot(c.id, "force-unique-surnames");
const b = getLeaderboard({ limit: 12 });
const top = b.thisMonth?.top6 || [];
const names = top.map((s) => s.displayName);
const lasts = names.map((n) => n.split(/\s+/).slice(-1)[0] || "");
console.log(JSON.stringify({ names, lasts, uniqueLasts: new Set(lasts).size }, null, 2));
