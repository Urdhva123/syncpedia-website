/**
 * Roadmap chat / progress / notifications — Prisma when configured, JSON otherwise.
 */
import { getPrisma, isPrismaConfigured } from "../db/prisma.js";
import * as json from "./json-store.js";

function iso(d: Date | string | null | undefined): string {
  if (!d) return new Date().toISOString();
  return d instanceof Date ? d.toISOString() : String(d);
}

export type ConversationRow = {
  id: string;
  studentEmail: string;
  createdAt: string;
  updatedAt: string;
};

export type MessageRow = {
  id: string;
  conversationId: string;
  role: "user" | "assistant" | "system";
  content: Record<string, unknown>;
  createdAt: string;
};

export type EnrollmentRow = {
  id: string;
  studentEmail: string;
  trackId: string;
  selfLevel: string;
  selectedAt: string;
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

export type NotificationRow = {
  id: string;
  studentEmail: string;
  type: string;
  title: string;
  body: string;
  href: string;
  read: boolean;
  createdAt: string;
};

export type MockAttemptRow = {
  id: string;
  studentEmail: string;
  trackId: string;
  levelId: string;
  mockId: string;
  score: number;
  passed: boolean;
  answers: { questionId: string; selectedIndex: number }[];
  createdAt: string;
};

type RoadmapJsonDb = {
  conversations: ConversationRow[];
  messages: MessageRow[];
  enrollments: EnrollmentRow[];
  progress: ProgressRow[];
  certificates: CertificateRow[];
  notifications: NotificationRow[];
  mockAttempts: MockAttemptRow[];
};

const STORE = "roadmap.json";

function emptyDb(): RoadmapJsonDb {
  return {
    conversations: [],
    messages: [],
    enrollments: [],
    progress: [],
    certificates: [],
    notifications: [],
    mockAttempts: [],
  };
}

function readDb(): RoadmapJsonDb {
  const raw = json.readJson<Partial<RoadmapJsonDb>>(STORE, emptyDb());
  return {
    conversations: raw.conversations || [],
    messages: raw.messages || [],
    enrollments: raw.enrollments || [],
    progress: raw.progress || [],
    certificates: raw.certificates || [],
    notifications: raw.notifications || [],
    mockAttempts: raw.mockAttempts || [],
  };
}

function writeDb(db: RoadmapJsonDb) {
  json.writeJson(STORE, db);
}

function emailKey(email: string) {
  return String(email || "")
    .trim()
    .toLowerCase();
}

/* ---------- Conversations ---------- */

export async function listConversations(studentEmail: string): Promise<ConversationRow[]> {
  const email = emailKey(studentEmail);
  if (isPrismaConfigured()) {
    try {
      const rows = await getPrisma().roadmapConversation.findMany({
        where: { studentEmail: email },
        orderBy: { updatedAt: "desc" },
      });
      return rows.map((r) => ({
        id: r.id,
        studentEmail: r.studentEmail,
        createdAt: iso(r.createdAt),
        updatedAt: iso(r.updatedAt),
      }));
    } catch (err) {
      console.error("[roadmap] listConversations prisma", err);
    }
  }
  return readDb()
    .conversations.filter((c) => c.studentEmail === email)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function createConversation(studentEmail: string): Promise<ConversationRow> {
  const email = emailKey(studentEmail);
  const now = new Date().toISOString();
  const row: ConversationRow = {
    id: json.newId(),
    studentEmail: email,
    createdAt: now,
    updatedAt: now,
  };

  if (isPrismaConfigured()) {
    try {
      const created = await getPrisma().roadmapConversation.create({
        data: {
          id: row.id,
          studentEmail: email,
          createdAt: new Date(now),
          updatedAt: new Date(now),
        },
      });
      return {
        id: created.id,
        studentEmail: created.studentEmail,
        createdAt: iso(created.createdAt),
        updatedAt: iso(created.updatedAt),
      };
    } catch (err) {
      console.error("[roadmap] createConversation prisma", err);
    }
  }

  const db = readDb();
  db.conversations.unshift(row);
  writeDb(db);
  return row;
}

export async function getConversation(
  id: string,
  studentEmail: string,
): Promise<(ConversationRow & { messages: MessageRow[] }) | null> {
  const email = emailKey(studentEmail);
  if (isPrismaConfigured()) {
    try {
      const row = await getPrisma().roadmapConversation.findFirst({
        where: { id, studentEmail: email },
        include: { messages: { orderBy: { createdAt: "asc" } } },
      });
      if (!row) return null;
      return {
        id: row.id,
        studentEmail: row.studentEmail,
        createdAt: iso(row.createdAt),
        updatedAt: iso(row.updatedAt),
        messages: row.messages.map((m) => ({
          id: m.id,
          conversationId: m.conversationId,
          role: m.role as MessageRow["role"],
          content: (m.content as Record<string, unknown>) || {},
          createdAt: iso(m.createdAt),
        })),
      };
    } catch (err) {
      console.error("[roadmap] getConversation prisma", err);
    }
  }

  const db = readDb();
  const conv = db.conversations.find((c) => c.id === id && c.studentEmail === email);
  if (!conv) return null;
  const messages = db.messages
    .filter((m) => m.conversationId === id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return { ...conv, messages };
}

export async function appendMessage(
  conversationId: string,
  studentEmail: string,
  role: MessageRow["role"],
  content: Record<string, unknown>,
): Promise<MessageRow | null> {
  const email = emailKey(studentEmail);
  const now = new Date().toISOString();
  const msg: MessageRow = {
    id: json.newId(),
    conversationId,
    role,
    content,
    createdAt: now,
  };

  if (isPrismaConfigured()) {
    try {
      const conv = await getPrisma().roadmapConversation.findFirst({
        where: { id: conversationId, studentEmail: email },
      });
      if (!conv) return null;
      const created = await getPrisma().roadmapMessage.create({
        data: {
          id: msg.id,
          conversationId,
          role,
          content: content as object,
          createdAt: new Date(now),
        },
      });
      await getPrisma().roadmapConversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date(now) },
      });
      return {
        id: created.id,
        conversationId: created.conversationId,
        role: created.role as MessageRow["role"],
        content: (created.content as Record<string, unknown>) || {},
        createdAt: iso(created.createdAt),
      };
    } catch (err) {
      console.error("[roadmap] appendMessage prisma", err);
    }
  }

  const db = readDb();
  const conv = db.conversations.find((c) => c.id === conversationId && c.studentEmail === email);
  if (!conv) return null;
  db.messages.push(msg);
  conv.updatedAt = now;
  writeDb(db);
  return msg;
}

/* ---------- Enrollment ---------- */

export async function upsertEnrollment(
  studentEmail: string,
  trackId: string,
  selfLevel: string,
): Promise<EnrollmentRow> {
  const email = emailKey(studentEmail);
  const now = new Date().toISOString();
  const row: EnrollmentRow = {
    id: json.newId(),
    studentEmail: email,
    trackId,
    selfLevel,
    selectedAt: now,
  };

  if (isPrismaConfigured()) {
    try {
      const created = await getPrisma().roadmapEnrollment.upsert({
        where: { studentEmail_trackId: { studentEmail: email, trackId } },
        create: {
          id: row.id,
          studentEmail: email,
          trackId,
          selfLevel,
          selectedAt: new Date(now),
        },
        update: { selfLevel, selectedAt: new Date(now) },
      });
      return {
        id: created.id,
        studentEmail: created.studentEmail,
        trackId: created.trackId,
        selfLevel: created.selfLevel,
        selectedAt: iso(created.selectedAt),
      };
    } catch (err) {
      console.error("[roadmap] upsertEnrollment prisma", err);
    }
  }

  const db = readDb();
  const idx = db.enrollments.findIndex((e) => e.studentEmail === email && e.trackId === trackId);
  if (idx >= 0) {
    db.enrollments[idx] = { ...db.enrollments[idx]!, selfLevel, selectedAt: now };
    writeDb(db);
    return db.enrollments[idx]!;
  }
  db.enrollments.unshift(row);
  writeDb(db);
  return row;
}

/* ---------- Progress ---------- */

export async function listProgress(studentEmail: string, trackId: string): Promise<ProgressRow[]> {
  const email = emailKey(studentEmail);
  if (isPrismaConfigured()) {
    try {
      const rows = await getPrisma().roadmapProgress.findMany({
        where: { studentEmail: email, trackId },
      });
      return rows.map((r) => ({
        id: r.id,
        studentEmail: r.studentEmail,
        trackId: r.trackId,
        levelId: r.levelId,
        taskId: r.taskId,
        done: r.done,
        updatedAt: iso(r.updatedAt),
      }));
    } catch (err) {
      console.error("[roadmap] listProgress prisma", err);
    }
  }
  return readDb().progress.filter((p) => p.studentEmail === email && p.trackId === trackId);
}

export async function setProgress(input: {
  studentEmail: string;
  trackId: string;
  levelId: string;
  taskId: string;
  done: boolean;
}): Promise<ProgressRow> {
  const email = emailKey(input.studentEmail);
  const now = new Date().toISOString();
  const row: ProgressRow = {
    id: json.newId(),
    studentEmail: email,
    trackId: input.trackId,
    levelId: input.levelId,
    taskId: input.taskId,
    done: Boolean(input.done),
    updatedAt: now,
  };

  if (isPrismaConfigured()) {
    try {
      const created = await getPrisma().roadmapProgress.upsert({
        where: {
          studentEmail_trackId_levelId_taskId: {
            studentEmail: email,
            trackId: input.trackId,
            levelId: input.levelId,
            taskId: input.taskId,
          },
        },
        create: {
          id: row.id,
          studentEmail: email,
          trackId: input.trackId,
          levelId: input.levelId,
          taskId: input.taskId,
          done: row.done,
          updatedAt: new Date(now),
        },
        update: { done: row.done, updatedAt: new Date(now) },
      });
      return {
        id: created.id,
        studentEmail: created.studentEmail,
        trackId: created.trackId,
        levelId: created.levelId,
        taskId: created.taskId,
        done: created.done,
        updatedAt: iso(created.updatedAt),
      };
    } catch (err) {
      console.error("[roadmap] setProgress prisma", err);
    }
  }

  const db = readDb();
  const idx = db.progress.findIndex(
    (p) =>
      p.studentEmail === email &&
      p.trackId === input.trackId &&
      p.levelId === input.levelId &&
      p.taskId === input.taskId,
  );
  if (idx >= 0) {
    db.progress[idx] = { ...db.progress[idx]!, done: row.done, updatedAt: now };
    writeDb(db);
    return db.progress[idx]!;
  }
  db.progress.push(row);
  writeDb(db);
  return row;
}

/* ---------- Certificates ---------- */

export async function listCertificates(studentEmail: string, trackId?: string): Promise<CertificateRow[]> {
  const email = emailKey(studentEmail);
  if (isPrismaConfigured()) {
    try {
      const rows = await getPrisma().roadmapCertificate.findMany({
        where: trackId ? { studentEmail: email, trackId } : { studentEmail: email },
        orderBy: { issuedAt: "desc" },
      });
      return rows.map((r) => ({
        id: r.id,
        studentEmail: r.studentEmail,
        trackId: r.trackId,
        levelId: r.levelId,
        title: r.title,
        issuedAt: iso(r.issuedAt),
      }));
    } catch (err) {
      console.error("[roadmap] listCertificates prisma", err);
    }
  }
  return readDb()
    .certificates.filter((c) => c.studentEmail === email && (!trackId || c.trackId === trackId))
    .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
}

export async function issueCertificate(input: {
  studentEmail: string;
  trackId: string;
  levelId: string;
  title: string;
}): Promise<CertificateRow | null> {
  const email = emailKey(input.studentEmail);
  const now = new Date().toISOString();
  const row: CertificateRow = {
    id: json.newId(),
    studentEmail: email,
    trackId: input.trackId,
    levelId: input.levelId,
    title: input.title,
    issuedAt: now,
  };

  if (isPrismaConfigured()) {
    try {
      const existing = await getPrisma().roadmapCertificate.findUnique({
        where: {
          studentEmail_trackId_levelId: {
            studentEmail: email,
            trackId: input.trackId,
            levelId: input.levelId,
          },
        },
      });
      if (existing) {
        return {
          id: existing.id,
          studentEmail: existing.studentEmail,
          trackId: existing.trackId,
          levelId: existing.levelId,
          title: existing.title,
          issuedAt: iso(existing.issuedAt),
        };
      }
      const created = await getPrisma().roadmapCertificate.create({
        data: {
          id: row.id,
          studentEmail: email,
          trackId: input.trackId,
          levelId: input.levelId,
          title: input.title,
          issuedAt: new Date(now),
        },
      });
      return {
        id: created.id,
        studentEmail: created.studentEmail,
        trackId: created.trackId,
        levelId: created.levelId,
        title: created.title,
        issuedAt: iso(created.issuedAt),
      };
    } catch (err) {
      console.error("[roadmap] issueCertificate prisma", err);
    }
  }

  const db = readDb();
  const existing = db.certificates.find(
    (c) => c.studentEmail === email && c.trackId === input.trackId && c.levelId === input.levelId,
  );
  if (existing) return existing;
  db.certificates.unshift(row);
  writeDb(db);
  return row;
}

/* ---------- Notifications ---------- */

export async function createNotification(input: {
  studentEmail: string;
  type: string;
  title: string;
  body?: string;
  href?: string;
}): Promise<NotificationRow> {
  const email = emailKey(input.studentEmail);
  const now = new Date().toISOString();
  const row: NotificationRow = {
    id: json.newId(),
    studentEmail: email,
    type: input.type,
    title: input.title,
    body: input.body || "",
    href: input.href || "",
    read: false,
    createdAt: now,
  };

  if (isPrismaConfigured()) {
    try {
      const created = await getPrisma().studentNotification.create({
        data: {
          id: row.id,
          studentEmail: email,
          type: row.type,
          title: row.title,
          body: row.body,
          href: row.href,
          read: false,
          createdAt: new Date(now),
        },
      });
      return {
        id: created.id,
        studentEmail: created.studentEmail,
        type: created.type,
        title: created.title,
        body: created.body,
        href: created.href,
        read: created.read,
        createdAt: iso(created.createdAt),
      };
    } catch (err) {
      console.error("[roadmap] createNotification prisma", err);
    }
  }

  const db = readDb();
  db.notifications.unshift(row);
  writeDb(db);
  return row;
}

export async function listNotifications(
  studentEmail: string,
  limit = 40,
): Promise<NotificationRow[]> {
  const email = emailKey(studentEmail);
  if (isPrismaConfigured()) {
    try {
      const rows = await getPrisma().studentNotification.findMany({
        where: { studentEmail: email },
        orderBy: { createdAt: "desc" },
        take: limit,
      });
      return rows.map((r) => ({
        id: r.id,
        studentEmail: r.studentEmail,
        type: r.type,
        title: r.title,
        body: r.body,
        href: r.href,
        read: r.read,
        createdAt: iso(r.createdAt),
      }));
    } catch (err) {
      console.error("[roadmap] listNotifications prisma", err);
    }
  }
  return readDb()
    .notifications.filter((n) => n.studentEmail === email)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}

export async function markNotificationsRead(
  studentEmail: string,
  ids?: string[],
): Promise<number> {
  const email = emailKey(studentEmail);
  if (isPrismaConfigured()) {
    try {
      const where =
        ids && ids.length
          ? { studentEmail: email, id: { in: ids } }
          : { studentEmail: email, read: false };
      const result = await getPrisma().studentNotification.updateMany({
        where,
        data: { read: true },
      });
      return result.count;
    } catch (err) {
      console.error("[roadmap] markNotificationsRead prisma", err);
    }
  }

  const db = readDb();
  let n = 0;
  for (const row of db.notifications) {
    if (row.studentEmail !== email) continue;
    if (ids && ids.length && !ids.includes(row.id)) continue;
    if (!row.read) {
      row.read = true;
      n += 1;
    }
  }
  writeDb(db);
  return n;
}

/* ---------- Mock attempts ---------- */

function mapMockAttempt(r: {
  id: string;
  studentEmail: string;
  trackId: string;
  levelId: string;
  mockId: string;
  score: number;
  passed: boolean;
  answers: unknown;
  createdAt: Date | string;
}): MockAttemptRow {
  const answers = Array.isArray(r.answers)
    ? (r.answers as { questionId: string; selectedIndex: number }[])
    : [];
  return {
    id: r.id,
    studentEmail: r.studentEmail,
    trackId: r.trackId,
    levelId: r.levelId,
    mockId: r.mockId,
    score: r.score,
    passed: r.passed,
    answers,
    createdAt: iso(r.createdAt),
  };
}

export async function saveMockAttempt(input: {
  studentEmail: string;
  trackId: string;
  levelId: string;
  mockId: string;
  score: number;
  passed: boolean;
  answers: { questionId: string; selectedIndex: number }[];
}): Promise<MockAttemptRow> {
  const email = emailKey(input.studentEmail);
  const now = new Date().toISOString();
  const row: MockAttemptRow = {
    id: json.newId(),
    studentEmail: email,
    trackId: input.trackId,
    levelId: input.levelId,
    mockId: input.mockId,
    score: input.score,
    passed: input.passed,
    answers: input.answers,
    createdAt: now,
  };

  if (isPrismaConfigured()) {
    try {
      const created = await getPrisma().roadmapMockAttempt.create({
        data: {
          id: row.id,
          studentEmail: email,
          trackId: row.trackId,
          levelId: row.levelId,
          mockId: row.mockId,
          score: row.score,
          passed: row.passed,
          answers: row.answers,
          createdAt: new Date(now),
        },
      });
      return mapMockAttempt(created);
    } catch (err) {
      console.error("[roadmap] saveMockAttempt prisma", err);
    }
  }

  const db = readDb();
  db.mockAttempts.unshift(row);
  writeDb(db);
  return row;
}

export async function bestMockScore(
  studentEmail: string,
  trackId: string,
  levelId: string,
): Promise<{ score: number; passed: boolean; createdAt: string } | null> {
  const email = emailKey(studentEmail);
  if (isPrismaConfigured()) {
    try {
      const rows = await getPrisma().roadmapMockAttempt.findMany({
        where: { studentEmail: email, trackId, levelId },
        orderBy: [{ score: "desc" }, { createdAt: "desc" }],
        take: 1,
      });
      const best = rows[0];
      if (!best) return null;
      return { score: best.score, passed: best.passed, createdAt: iso(best.createdAt) };
    } catch (err) {
      console.error("[roadmap] bestMockScore prisma", err);
    }
  }
  const rows = readDb()
    .mockAttempts.filter(
      (a) => a.studentEmail === email && a.trackId === trackId && a.levelId === levelId,
    )
    .sort((a, b) => b.score - a.score || b.createdAt.localeCompare(a.createdAt));
  const best = rows[0];
  if (!best) return null;
  return { score: best.score, passed: best.passed, createdAt: best.createdAt };
}

export async function listMockAttemptsForStudent(
  studentEmail: string,
  trackId?: string,
): Promise<MockAttemptRow[]> {
  const email = emailKey(studentEmail);
  if (isPrismaConfigured()) {
    try {
      const rows = await getPrisma().roadmapMockAttempt.findMany({
        where: trackId ? { studentEmail: email, trackId } : { studentEmail: email },
        orderBy: { createdAt: "desc" },
      });
      return rows.map(mapMockAttempt);
    } catch (err) {
      console.error("[roadmap] listMockAttemptsForStudent prisma", err);
    }
  }
  return readDb()
    .mockAttempts.filter((a) => a.studentEmail === email && (!trackId || a.trackId === trackId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listAllEnrollments(limit = 500): Promise<EnrollmentRow[]> {
  if (isPrismaConfigured()) {
    try {
      const rows = await getPrisma().roadmapEnrollment.findMany({
        orderBy: { selectedAt: "desc" },
        take: limit,
      });
      return rows.map((r) => ({
        id: r.id,
        studentEmail: r.studentEmail,
        trackId: r.trackId,
        selfLevel: r.selfLevel,
        selectedAt: iso(r.selectedAt),
      }));
    } catch (err) {
      console.error("[roadmap] listAllEnrollments prisma", err);
    }
  }
  return [...readDb().enrollments]
    .sort((a, b) => b.selectedAt.localeCompare(a.selectedAt))
    .slice(0, limit);
}

export async function listAllProgress(limit = 5000): Promise<ProgressRow[]> {
  if (isPrismaConfigured()) {
    try {
      const rows = await getPrisma().roadmapProgress.findMany({ take: limit });
      return rows.map((r) => ({
        id: r.id,
        studentEmail: r.studentEmail,
        trackId: r.trackId,
        levelId: r.levelId,
        taskId: r.taskId,
        done: r.done,
        updatedAt: iso(r.updatedAt),
      }));
    } catch (err) {
      console.error("[roadmap] listAllProgress prisma", err);
    }
  }
  return readDb().progress.slice(0, limit);
}

export async function listRecentMockAttempts(limit = 50): Promise<MockAttemptRow[]> {
  if (isPrismaConfigured()) {
    try {
      const rows = await getPrisma().roadmapMockAttempt.findMany({
        orderBy: { createdAt: "desc" },
        take: limit,
      });
      return rows.map(mapMockAttempt);
    } catch (err) {
      console.error("[roadmap] listRecentMockAttempts prisma", err);
    }
  }
  return [...readDb().mockAttempts]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}
