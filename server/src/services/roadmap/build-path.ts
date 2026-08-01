import {
  getTrack,
  publicMockTest,
  type RoadmapLevelDef,
  type RoadmapTaskDef,
  type SelfLevel,
} from "./taxonomy.js";

export type BuiltTask = RoadmapTaskDef & {
  skipped: boolean;
  reason?: string;
};

export type PublicMockTest = ReturnType<typeof publicMockTest>;

export type BuiltLevel = Omit<RoadmapLevelDef, "tasks" | "mockTest"> & {
  tasks: BuiltTask[];
  courseSlugsRecommended: string[];
  mockTest: PublicMockTest;
};

export type BuiltPath = {
  trackId: string;
  title: string;
  tagline: string;
  selfLevel: SelfLevel;
  levels: BuiltLevel[];
  relatedTrackIds: string[];
  recommendedCourseSlugs: string[];
  ownedCourseSlugs: string[];
};

/** Filter levels/tasks by self-assessment and purchased course slugs. */
export function buildPath(
  trackId: string,
  selfLevel: SelfLevel,
  purchasedSlugs: string[],
): BuiltPath | null {
  const track = getTrack(trackId);
  if (!track) return null;

  const owned = new Set(
    (purchasedSlugs || []).map((s) => String(s || "").trim().toLowerCase()).filter(Boolean),
  );
  // Beginner: full ladder. Some experience: Core+. Advanced: Advanced+.
  const minOrder = selfLevel === "beginner" ? 1 : selfLevel === "some" ? 2 : 3;

  const levels: BuiltLevel[] = track.levels
    .filter((lvl) => lvl.order >= minOrder)
    .map((lvl) => {
      const tasks: BuiltTask[] = lvl.tasks.map((task) => {
        const skips = (task.skipIfPurchasedSlugs || []).map((s) => s.toLowerCase());
        const hit = skips.find((s) => owned.has(s));
        if (hit) {
          return {
            ...task,
            skipped: true,
            reason: "You already own a related Syncpedia course — this task is optional.",
          };
        }
        return { ...task, skipped: false };
      });

      const courseSlugsRecommended = lvl.courseSlugs.filter((slug) => !owned.has(slug.toLowerCase()));

      return {
        ...lvl,
        tasks,
        courseSlugsRecommended,
        mockTest: publicMockTest(lvl),
      };
    });

  // If advanced filtered everything oddly, still show last two levels
  const effectiveLevels =
    levels.length > 0
      ? levels
      : track.levels.slice(-2).map((lvl) => ({
          ...lvl,
          tasks: lvl.tasks.map((t) => ({ ...t, skipped: false })),
          courseSlugsRecommended: lvl.courseSlugs.filter((s) => !owned.has(s.toLowerCase())),
          mockTest: publicMockTest(lvl),
        }));

  const recommendedCourseSlugs = [
    ...new Set(effectiveLevels.flatMap((l) => l.courseSlugsRecommended)),
  ];

  return {
    trackId: track.id,
    title: track.title,
    tagline: track.tagline,
    selfLevel,
    levels: effectiveLevels,
    relatedTrackIds: track.relatedTrackIds,
    recommendedCourseSlugs,
    ownedCourseSlugs: [...owned],
  };
}

export function levelComplete(
  level: BuiltLevel,
  progress: { taskId: string; done: boolean }[],
): boolean {
  const required = level.tasks.filter((t) => !t.skipped);
  if (required.length === 0) return true;
  const doneSet = new Set(progress.filter((p) => p.done).map((p) => p.taskId));
  return required.every((t) => doneSet.has(t.id));
}

export function hasPurchasedGate(level: BuiltLevel, ownedSlugs: string[]): boolean {
  const owned = new Set(ownedSlugs.map((s) => s.toLowerCase()));
  // Cert gate: at least one linked course purchased (or no courses linked)
  if (!level.courseSlugs.length) return true;
  return level.courseSlugs.some((s) => owned.has(s.toLowerCase()));
}
