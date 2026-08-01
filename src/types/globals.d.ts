/**
 * Ambient types for browser globals used across Syncpedia pages.
 */

export {};

type SyncpediaCourse = {
  slug: string;
  title: string;
  field: string;
  topic: string;
  price: string;
  level?: string;
  lectures?: string;
  duration?: string;
  enrolled?: string;
  blurb: string;
  overview?: string;
  learn?: string[];
  syllabus?: string[];
  accent?: string;
  author?: string;
  authorRole?: string;
  authorPhoto?: string;
  authorId?: string;
  photo?: string;
  [key: string]: unknown;
};

type SyncpediaFaculty = {
  id: string;
  name: string;
  role: string;
  photo: string;
  blurb?: string;
  [key: string]: unknown;
};

type SyncpediaReel = {
  name?: string;
  handle?: string;
  url: string;
  thumbnail?: string;
  [key: string]: unknown;
};

type SyncpediaJob = {
  id: string;
  title: string;
  type: string;
  openings: number;
  pay: string;
  incentives: string;
  duration: string;
  location: string;
  badge: string;
  accent: string;
  highlights: string[];
  about: string;
  requirements: string[];
  perks: string[];
  [key: string]: unknown;
};

type SyncpediaTracking = {
  siteUrl?: string;
  appsApi?: string;
  organization?: {
    name?: string;
    legalName?: string;
    email?: string;
    phone?: string;
    sameAs?: string[];
    address?: Record<string, string>;
  };
  [key: string]: unknown;
};

type SeoEntry = {
  title?: string;
  description?: string;
  keywords?: string;
  robots?: string;
  canonical?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogUrl?: string;
  ogType?: string;
  jsonLd?: unknown;
  [key: string]: unknown;
};

type SyncpediaSession = {
  name?: string;
  email: string;
  phone?: string;
  token: string;
  role?: string;
  picture?: string;
  provider?: string;
  method?: string;
  createdAt?: string;
  [key: string]: unknown;
};

type SyncpediaAuthApi = {
  read: () => SyncpediaSession | null;
  write: (session: SyncpediaSession) => void;
  clear: () => void;
  requireAuth: (redirectTo?: string) => SyncpediaSession | null;
  saveFromForm: (form: HTMLFormElement, extra?: Record<string, unknown>) => Promise<SyncpediaSession>;
  sha256: (text: string) => Promise<string>;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    SYNCPEDIA_COURSES?: SyncpediaCourse[];
    SYNCPEDIA_COURSES_BY_SLUG?: Record<string, SyncpediaCourse>;
    SYNCPEDIA_FACULTY?: SyncpediaFaculty[];
    SYNCPEDIA_REELS?: SyncpediaReel[];
    SYNCPEDIA_JOBS?: SyncpediaJob[];
    SYNCPEDIA_TRACKING?: SyncpediaTracking;
    SYNCPEDIA_APPS_API?: string;
    SyncpediaAuth?: SyncpediaAuthApi;
    SyncSafe?: {
      SAFE: Record<string, string>;
      friendly: (err: unknown, fallback?: string) => string;
      setStatus: (el: Element | null, message: string, isError?: boolean) => void;
      logTech: (label: string, err: unknown) => void;
      isTechnical?: (msg: unknown) => boolean;
      [key: string]: unknown;
    };
    TROY_API?: string;
    TrackingConfig?: unknown;
    Razorpay?: new (options: Record<string, any>) => {
      open: () => void;
      on: (event: string, handler: (resp: any) => void) => void;
    };
    google?: {
      accounts?: {
        id?: {
          initialize: (opts: Record<string, any>) => void;
          renderButton: (parent: HTMLElement, opts: Record<string, any>) => void;
        };
      };
    };
    fbq?: ((...args: unknown[]) => void) & { queue?: unknown[]; loaded?: boolean; version?: string };
    _fbq?: unknown;
    SyncpediaTrack?: (eventName: string, params?: Record<string, any>) => void;
    SyncpediaLead?: { send: (payload: Record<string, any>) => void | Promise<void> };
    SyncpediaTurnstile?: {
      ready: () => Promise<boolean>;
      getToken: (action?: string) => Promise<string | null>;
      isEnabled: () => boolean;
    };
    SyncpediaPay?: {
      buyCourse: (opts: { slug: string; title?: string; button?: HTMLButtonElement | null }) => Promise<void>;
    };
    SyncpediaStudentGoogle?: {
      bootStudentGoogle: (buttonMountId?: string) => Promise<void>;
      handleStudentGoogle: (response: { credential: string }) => Promise<void>;
    };
    handleStudentGoogle?: (response: { credential: string }) => Promise<void>;
    TroyChat?: { open: () => void; close: () => void; send: (text: string) => void };
    TroyAsk?: (prompt: string) => Promise<string>;
  }

  function gtag(...args: unknown[]): void;
  const google: Window["google"];
}

export type {
  SyncpediaCourse,
  SyncpediaFaculty,
  SyncpediaReel,
  SyncpediaJob,
  SyncpediaTracking,
  SyncpediaSession,
  SeoEntry,
};
