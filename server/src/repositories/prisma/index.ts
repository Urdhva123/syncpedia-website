/**
 * Prisma repository stubs — activated only after `prisma db pull` succeeds
 * and matching Neon tables are confirmed. JSON store remains the live path.
 *
 * Expected entity mapping (when tables exist):
 * - applications
 * - leads / pageviews
 * - jobs
 * - reels
 * - purchases
 * - seo page records
 */

export const PRISMA_REPO_STATUS = "inactive-awaiting-introspection" as const;

export function assertPrismaReposReady(): never {
  throw new Error(
    "Prisma repositories are not active. Run npm run db:introspect with a real DATABASE_URL first. JSON repositories remain in use.",
  );
}
