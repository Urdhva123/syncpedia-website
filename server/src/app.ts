import express, { type Express, type Request, type Response, type NextFunction } from "express";
import { allowOrigin } from "./config/cors.js";
import { securityHeaders } from "./middleware/security.js";
import { requestId } from "./middleware/request-id.js";
import { errorHandler, notFound } from "./middleware/error-handler.js";
import { appWaf } from "./security/app-waf.js";
import { healthRoutes } from "./routes/health.routes.js";
import { instagramRoutes } from "./routes/instagram.routes.js";
import { applicationsRoutes } from "./routes/applications.routes.js";
import { authRoutes } from "./routes/auth.routes.js";
import { leadsRoutes } from "./routes/leads.routes.js";
import { jobsRoutes } from "./routes/jobs.routes.js";
import { gigsRoutes } from "./routes/gigs.routes.js";
import { jobSourcesRoutes } from "./routes/job-sources.routes.js";
import { reelsRoutes } from "./routes/reels.routes.js";
import { adminRoutes } from "./routes/admin.routes.js";
import { paymentsRoutes } from "./routes/payments.routes.js";
import { paymentsWebhookRoutes } from "./routes/payments-webhook.routes.js";
import { seoRoutes } from "./routes/seo.routes.js";
import { turnstileRoutes } from "./routes/turnstile.routes.js";
import { studentsRoutes } from "./routes/students.routes.js";
import { roadmapRoutes } from "./routes/roadmap.routes.js";
import { agentsRoutes } from "./routes/agents.routes.js";
import { cybersyncRoutes } from "./routes/cybersync.routes.js";

/** Apps API Express app (port APPS_API_PORT). */
export function createAppsApp(): Express {
  const app = express();
  app.set("trust proxy", 1);

  app.use(requestId);
  app.use(securityHeaders);
  app.use(appWaf);

  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = allowOrigin(req);
    if (origin === null) {
      res.setHeader("Access-Control-Allow-Origin", "");
      return res.status(403).json({ ok: false, error: "Origin not allowed" });
    }
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization, X-Applicant-Token, X-Student-Email, X-API-Key",
    );
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,PUT,DELETE,OPTIONS");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    if (req.method === "OPTIONS") return res.status(204).end();
    next();
  });

  // Capture raw body for Razorpay webhook signature verification
  app.use(
    express.json({
      limit: "8mb",
      verify: (req, _res, buf) => {
        (req as Request).rawBody = buf;
      },
    }),
  );

  app.use("/api", healthRoutes);
  app.use("/api", turnstileRoutes);
  app.use("/api", instagramRoutes);
  app.use("/api", applicationsRoutes);
  app.use("/api", authRoutes);
  app.use("/api", studentsRoutes);
  app.use("/api", roadmapRoutes);
  app.use("/api", agentsRoutes);
  app.use("/api", cybersyncRoutes);
  app.use("/api", leadsRoutes);
  app.use("/api", jobsRoutes);
  app.use("/api", gigsRoutes);
  app.use("/api", jobSourcesRoutes);
  app.use("/api", reelsRoutes);
  app.use("/api", adminRoutes);
  app.use("/api", paymentsRoutes);
  app.use("/api", paymentsWebhookRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

/** SEO API Express app (port SEO_API_PORT) — CORS * to match legacy. */
export function createSeoApp(): Express {
  const app = express();
  app.set("trust proxy", 1);
  app.use(requestId);
  app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-SEO-TOKEN");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    if (req.method === "OPTIONS") return res.status(204).end();
    next();
  });
  app.use(express.json());
  app.use("/api", seoRoutes);
  app.use((_req, res) => res.status(404).json({ ok: false, error: "Not found" }));
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    console.error("SEO API error:", err);
    res.status(500).json({ ok: false, error: "Something went wrong. Please try again shortly." });
  });
  return app;
}
