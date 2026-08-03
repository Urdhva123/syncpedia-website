import type { DbEvent, DbGig } from "./communities.functions";
import type { HotItem } from "./hot.functions";
import type { DbQuestion } from "./questions.functions";

/** When the database has no rows yet, show rich demo content on member-facing pages. */
export function withDemoFallback<T>(rows: T[], demo: readonly T[]): T[] {
  return rows.length > 0 ? rows : [...demo];
}

const AT = "2026-06-15T10:00:00.000Z";

export const DEMO_EVENTS: DbEvent[] = [
  {
    id: "demo-ev-1",
    community_slug: "ai",
    title: "Build Night: RAG on a Budget",
    description: "Live build session — on-device embeddings, chunking strategies, and eval sets.",
    image_url: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&q=80",
    location: "HITEC City, Hyderabad",
    starts_at: "Sat, Jul 12 · 5:00 PM IST",
    price: 0,
    coins: 40,
    hosted_by: "Syncpedia",
    map_url: "",
    created_at: AT,
  },
  {
    id: "demo-ev-2",
    community_slug: "startup",
    title: "Founder Office Hours",
    description: "15-minute slots with operators who've raised seed in India.",
    image_url: "https://images.unsplash.com/photo-1515187024625-57bc888de439?w=800&q=80",
    location: "Online",
    starts_at: "Wed, Jul 9 · 7:30 PM IST",
    price: 0,
    coins: 25,
    hosted_by: "Syncpedia",
    map_url: "",
    created_at: AT,
  },
  {
    id: "demo-ev-3",
    community_slug: "programming",
    title: "Open Source Contribution Sprint",
    description: "Pair with maintainers on good-first issues across TS and Rust repos.",
    image_url: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&q=80",
    location: "IIIT Hyderabad",
    starts_at: "Sun, Jul 20 · 10:00 AM IST",
    price: 99,
    coins: 30,
    hosted_by: "Syncpedia",
    map_url: "",
    created_at: AT,
  },
];

export const DEMO_GIGS: DbGig[] = [
  {
    id: "demo-gig-1",
    community_slug: "design",
    title: "Redesign a landing page",
    poster: "SP-MIRA01",
    description: "Figma delivery for a B2B SaaS hero + pricing section. 3-day turnaround.",
    image_url: "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=800&q=80",
    location: "Remote",
    duration: "3 days",
    pay: 2500,
    coins: 150,
    created_at: AT,
  },
  {
    id: "demo-gig-2",
    community_slug: "programming",
    title: "Fix flaky CI pipeline",
    poster: "SP-DANP02",
    description: "GitHub Actions + Vitest — stabilize PR checks for a 12-person team.",
    image_url: "https://images.unsplash.com/photo-1618477388954-7852f7256503?w=800&q=80",
    location: "Remote",
    duration: "1 week",
    pay: 4000,
    coins: 200,
    created_at: AT,
  },
  {
    id: "demo-gig-3",
    community_slug: "marketing",
    title: "Write 5 LinkedIn carousels",
    poster: "SP-ANIR04",
    description: "Ed-tech brand voice. Hooks + design notes included.",
    image_url: "https://images.unsplash.com/photo-1432888498266-38ffec3eaf0a?w=800&q=80",
    location: "Remote",
    duration: "5 days",
    pay: 1800,
    coins: 90,
    created_at: AT,
  },
];

export const DEMO_THREADS = [
  {
    id: "demo-thread-1",
    otherId: "SP-MIRA01",
    lastMessageAt: "2026-06-28T14:22:00.000Z",
    preview: "Your RAG write-up was super helpful — mind if I ask one follow-up?",
  },
  {
    id: "demo-thread-2",
    otherId: "SP-DANP02",
    lastMessageAt: "2026-06-27T09:10:00.000Z",
    preview: "Thanks for the intro to the Rust study group!",
  },
];

export const DEMO_FOLLOW_REQUESTS = [
  { id: "demo-req-1", requesterId: "SP-JONL03", createdAt: "2026-06-29T08:00:00.000Z" },
];

export const DEMO_MESSAGE_THREADS: Record<
  string,
  { otherId: string; messages: { id: string; senderId: string; body: string; createdAt: string }[] }
> = {
  "demo-thread-1": {
    otherId: "SP-MIRA01",
    messages: [
      {
        id: "demo-m1",
        senderId: "SP-MIRA01",
        body: "Hey! Loved your question on evals — are you building agents at work or for a side project?",
        createdAt: "2026-06-28T14:18:00.000Z",
      },
      {
        id: "demo-m2",
        senderId: "SP-YOU",
        body: "Side project for now — trying to ship a community app with real users.",
        createdAt: "2026-06-28T14:20:00.000Z",
      },
      {
        id: "demo-m3",
        senderId: "SP-MIRA01",
        body: "Your RAG write-up was super helpful — mind if I ask one follow-up?",
        createdAt: "2026-06-28T14:22:00.000Z",
      },
    ],
  },
  "demo-thread-2": {
    otherId: "SP-DANP02",
    messages: [
      {
        id: "demo-m4",
        senderId: "SP-DANP02",
        body: "Thanks for the intro to the Rust study group!",
        createdAt: "2026-06-27T09:10:00.000Z",
      },
    ],
  },
};

export function demoProfileQuestions(uniqueId: string): DbQuestion[] {
  return [
    {
      id: "demo-pq-1",
      author: uniqueId,
      initials: uniqueId.slice(-2),
      unique_id: uniqueId,
      community_slug: "programming",
      title: "Best way to learn system design as a student?",
      body: "Second year B.Tech — finished DSA basics. What would you do for the next 90 days?",
      tag: "Question",
      votes: 24,
      comments: 8,
      created_at: "2026-06-20T11:00:00.000Z",
      hidden: false,
    },
    {
      id: "demo-pq-2",
      author: uniqueId,
      initials: uniqueId.slice(-2),
      unique_id: uniqueId,
      community_slug: "startup",
      title: "Looking for a co-founder for an ed-tech idea",
      body: "Community + coins for students. DM if you've shipped before.",
      tag: "Discussion",
      votes: 41,
      comments: 12,
      created_at: "2026-06-10T16:30:00.000Z",
      hidden: false,
    },
  ];
}

export const DEMO_HOT: HotItem[] = [
  {
    id: "demo-hot-1",
    title: "India's AI startups are hiring faster than they can onboard mentors",
    url: "https://app.syncpedia.in",
    source: "Syncpedia Editorial",
    bucket: "tech",
    score: 842,
    comments: 56,
    thumbnail: "https://images.unsplash.com/photo-1677440866019-21743ecad50a?w=400&q=80",
    summary: "Campus communities are becoming the top funnel for early-career roles.",
    pinned: true,
    createdAt: Date.now() - 3600_000,
  },
  {
    id: "demo-hot-2",
    title: "NASA Artemis updates: what students should know about the next Moon missions",
    url: "https://app.syncpedia.in",
    source: "Space Desk",
    bucket: "nasa",
    score: 720,
    comments: 41,
    thumbnail: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=400&q=80",
    summary: "A short briefing on Artemis timelines, STEM careers, and open NASA learning resources.",
    pinned: false,
    createdAt: Date.now() - 5400_000,
  },
  {
    id: "demo-hot-3",
    title: "Sensex & Nasdaq in plain English: how students can follow markets without FOMO",
    url: "https://app.syncpedia.in",
    source: "Markets 101",
    bucket: "markets",
    score: 612,
    comments: 34,
    thumbnail: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=400&q=80",
    summary: "Indexes, IPOs, and mutual funds — vocabulary that helps in interviews and money basics.",
    pinned: false,
    createdAt: Date.now() - 7200_000,
  },
  {
    id: "demo-hot-4",
    title: "Game development careers: why indie studios are hiring student builders",
    url: "https://app.syncpedia.in",
    source: "Games Wire",
    bucket: "games",
    score: 540,
    comments: 28,
    thumbnail: "https://images.unsplash.com/photo-1511512578047-dfb367046420?w=400&q=80",
    summary: "Unity, Unreal, and portfolio tips that turn weekend projects into interview stories.",
    pinned: false,
    createdAt: Date.now() - 9000_000,
  },
  {
    id: "demo-hot-5",
    title: "Scholarship wins and internship stories that students can copy this semester",
    url: "https://app.syncpedia.in",
    source: "Campus Signal",
    bucket: "motivation",
    score: 498,
    comments: 22,
    thumbnail: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=400&q=80",
    summary: "Practical habits, application checklists, and encouragement — not empty hustle talk.",
    pinned: false,
    createdAt: Date.now() - 10_800_000,
  },
];

export function isDemoThreadId(threadId: string) {
  return threadId.startsWith("demo-thread-");
}
