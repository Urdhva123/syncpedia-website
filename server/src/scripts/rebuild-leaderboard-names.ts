import { ensureCurrentCycle, rebuildSnapshot, getLeaderboard } from "../repositories/cybersync-store.js";

const cycle = ensureCurrentCycle();
rebuildSnapshot(cycle.id, "script:rebuild-leaderboard-names");
const b = getLeaderboard({ limit: 20 });
console.log(
  JSON.stringify(
    {
      cycle: { slug: b.cycle?.slug, label: b.cycle?.label },
      blend: b.blend,
      top6: (b.thisMonth?.top6 || []).map((s) => ({
        rank: s.rank,
        displayName: s.displayName,
        seed: s.isSeed,
        score: s.score,
      })),
    },
    null,
    2,
  ),
);
