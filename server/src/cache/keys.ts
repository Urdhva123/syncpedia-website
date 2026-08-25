export const keys = {
  adminSession: (token: string) => `syncpedia:session:admin:${token}`,
  studentSession: (token: string) => `syncpedia:session:student:${token}`,
  rateLimit: (name: string, ip: string) => `syncpedia:rl:${name}:${ip}`,
  jobsPublic: () => "syncpedia:cache:jobs:public",
  jobsAdmin: () => "syncpedia:cache:jobs:admin",
  gigsPublic: () => "syncpedia:cache:gigs:public",
  gigsAdmin: () => "syncpedia:cache:gigs:admin",
  reelsPublic: () => "syncpedia:cache:reels:public",
  reelsAdmin: () => "syncpedia:cache:reels:admin",
  paymentsConfig: () => "syncpedia:cache:payments:config",
  marketing: () => "syncpedia:cache:admin:marketing",
  analytics: (days: number) => `syncpedia:cache:admin:analytics:${days}`,
} as const;

export const jobCacheKeys = [keys.jobsPublic(), keys.jobsAdmin(), keys.marketing()];
export const gigCacheKeys = [keys.gigsPublic(), keys.gigsAdmin(), keys.marketing()];
export const reelCacheKeys = [keys.reelsPublic(), keys.reelsAdmin(), keys.marketing()];
