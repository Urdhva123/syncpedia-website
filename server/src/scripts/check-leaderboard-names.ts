import { getLeaderboard } from "../repositories/cybersync-store.js";

const b = getLeaderboard({ limit: 20 });
const top = (b.thisMonth?.top6 || []).map((s) => ({
  rank: s.rank,
  name: s.displayName,
  publicId: (s as { publicId?: string }).publicId,
  seed: s.isSeed,
  score: s.score,
}));
const rest = (b.thisMonth?.rest || []).slice(0, 8).map((s) => ({
  rank: s.rank,
  name: s.displayName,
  seed: s.isSeed,
}));
console.log(
  JSON.stringify(
    {
      cycle: b.cycle,
      blend: b.blend,
      thisMonthTop6: top,
      thisMonthRest: rest,
    },
    null,
    2,
  ),
);
