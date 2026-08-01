import { appsApiBase } from "@/lib/api";
import type { StudentSession } from "@/lib/session";

export type SelfLevel = "beginner" | "some" | "advanced";

export type RankedTrack = {
  id: string;
  title: string;
  tagline: string;
  score: number;
  relatedTrackIds: string[];
  exact: boolean;
};

export type RoadmapTask = {
  id: string;
  title: string;
  skipped?: boolean;
  reason?: string;
};

export type RoadmapDesignation = {
  title: string;
  packageInr: string;
  years?: string;
};

export type RoadmapVideo = {
  id: string;
  title: string;
  youtubeId: string;
  minutes?: number;
};

export type PublicMockQuestion = {
  id: string;
  prompt: string;
  options: string[];
};

export type PublicMockTest = {
  id: string;
  title: string;
  passScore: number;
  questionCount: number;
  questions: PublicMockQuestion[];
};

export type RoadmapLevel = {
  id: string;
  title: string;
  order: number;
  description: string;
  jobTitles: string[];
  packageInr: string;
  designations?: RoadmapDesignation[];
  skills: string[];
  tasks: RoadmapTask[];
  courseSlugs: string[];
  courseSlugsRecommended: string[];
  videos?: RoadmapVideo[];
  mockTest?: PublicMockTest;
};

export type BuiltRoadmapPath = {
  trackId: string;
  title: string;
  tagline: string;
  selfLevel: SelfLevel;
  levels: RoadmapLevel[];
  relatedTrackIds: string[];
  recommendedCourseSlugs: string[];
  ownedCourseSlugs: string[];
};

export type RoadmapMessageContent = {
  text?: string;
  kind?: string;
  tracks?: RankedTrack[];
  exact?: boolean;
  roadmap?: BuiltRoadmapPath;
  progress?: ProgressRow[];
  certificates?: CertificateRow[];
  trackId?: string;
  selfLevel?: SelfLevel;
};

export type RoadmapMessage = {
  id: string;
  conversationId: string;
  role: "user" | "assistant" | "system";
  content: RoadmapMessageContent;
  createdAt: string;
};

export type ProgressRow = {
  id: string;
  studentEmail: string;
  trackId: string;
  levelId: string;
  taskId: string;
  done: boolean;
  updatedAt: string;
};

export type CertificateRow = {
  id: string;
  studentEmail: string;
  trackId: string;
  levelId: string;
  title: string;
  issuedAt: string;
};

export type StudentNotification = {
  id: string;
  studentEmail: string;
  type: string;
  title: string;
  body: string;
  href: string;
  read: boolean;
  createdAt: string;
};

function authHeaders(session: StudentSession): HeadersInit {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${session.token}`,
    "X-Student-Email": session.email,
  };
}

async function parseJson<T>(res: Response): Promise<T & { ok?: boolean; error?: string }> {
  const data = (await res.json().catch(() => ({}))) as T & { ok?: boolean; error?: string };
  if (!res.ok) {
    const err = new Error(
      typeof data.error === "string" && data.error
        ? data.error
        : "Something went wrong. Please try again shortly.",
    );
    throw err;
  }
  return data;
}

export async function roadmapMatch(session: StudentSession, query: string, conversationId?: string) {
  const res = await fetch(`${appsApiBase()}/api/roadmap/match`, {
    method: "POST",
    headers: authHeaders(session),
    body: JSON.stringify({ query, conversationId }),
  });
  return parseJson<{
    conversationId: string;
    message: RoadmapMessage;
    tracks: RankedTrack[];
    exact: boolean;
    messageText: string;
  }>(res);
}

export async function roadmapSelect(
  session: StudentSession,
  input: { trackId: string; selfLevel: SelfLevel; conversationId?: string },
) {
  const res = await fetch(`${appsApiBase()}/api/roadmap/select`, {
    method: "POST",
    headers: authHeaders(session),
    body: JSON.stringify(input),
  });
  return parseJson<{
    conversationId: string;
    message: RoadmapMessage;
    roadmap: BuiltRoadmapPath;
    progress: ProgressRow[];
    certificates: CertificateRow[];
    messageText: string;
  }>(res);
}

export async function roadmapProgress(
  session: StudentSession,
  input: {
    trackId: string;
    levelId: string;
    taskId: string;
    done: boolean;
    selfLevel?: SelfLevel;
  },
) {
  const res = await fetch(`${appsApiBase()}/api/roadmap/progress`, {
    method: "POST",
    headers: authHeaders(session),
    body: JSON.stringify(input),
  });
  return parseJson<{
    progress: ProgressRow;
    allProgress: ProgressRow[];
    certificate: CertificateRow | null;
    certificates: CertificateRow[];
    messageText: string;
  }>(res);
}

export async function listRoadmapNotifications(session: StudentSession) {
  const res = await fetch(`${appsApiBase()}/api/roadmap/notifications`, {
    headers: authHeaders(session),
  });
  return parseJson<{ notifications: StudentNotification[]; unread: number }>(res);
}

export async function markRoadmapNotificationsRead(session: StudentSession, ids?: string[]) {
  const res = await fetch(`${appsApiBase()}/api/roadmap/notifications`, {
    method: "PATCH",
    headers: authHeaders(session),
    body: JSON.stringify({ ids }),
  });
  return parseJson<{ notifications: StudentNotification[]; unread: number; marked: number }>(res);
}

export async function fetchMyCourseSlugs(session: StudentSession): Promise<string[]> {
  try {
    const res = await fetch(`${appsApiBase()}/api/payments/my-courses`, {
      headers: authHeaders(session),
    });
    const data = await parseJson<{ purchases?: { slug?: string; course?: string }[] }>(res);
    return (data.purchases || [])
      .map((p) => String(p.slug || p.course || "").trim().toLowerCase())
      .filter(Boolean);
  } catch {
    return [];
  }
}

export async function fetchRoadmapMock(
  session: StudentSession,
  trackId: string,
  levelId: string,
) {
  const res = await fetch(
    `${appsApiBase()}/api/roadmap/mock/${encodeURIComponent(trackId)}/${encodeURIComponent(levelId)}`,
    { headers: authHeaders(session) },
  );
  return parseJson<{
    mock: PublicMockTest;
    bestScore: { score: number; passed: boolean; createdAt: string } | null;
  }>(res);
}

export async function submitRoadmapMock(
  session: StudentSession,
  trackId: string,
  levelId: string,
  answers: { questionId: string; selectedIndex: number }[],
) {
  const res = await fetch(
    `${appsApiBase()}/api/roadmap/mock/${encodeURIComponent(trackId)}/${encodeURIComponent(levelId)}`,
    {
      method: "POST",
      headers: authHeaders(session),
      body: JSON.stringify({ answers }),
    },
  );
  return parseJson<{
    score: number;
    passed: boolean;
    correctCount: number;
    total: number;
    attemptId: string;
    bestScore: { score: number; passed: boolean; createdAt: string } | null;
  }>(res);
}
