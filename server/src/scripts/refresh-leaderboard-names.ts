import {
  ensureLeaderboardAtmosphere,
  getLeaderboard,
  rebuildSnapshot,
  ensureCurrentCycle,
} from "../repositories/cybersync-store.js";

ensureLeaderboardAtmosphere();
const cycle = ensureCurrentCycle();
rebuildSnapshot(cycle.id, "script:refresh-names");
const b = getLeaderboard({ limit: 12 });
console.log(
  JSON.stringify(
    {
      cycle: b.cycle,
      blend: b.blend,
      top6: (b.thisMonth?.top6 || []).map((s) => ({
        rank: s.rank,
        displayName: s.displayName,
        college: s.collegeName,
        city: s.city,
        state: s.state,
        seed: s.isSeed,
      })),
    },
    null,
    2,
  ),
);
