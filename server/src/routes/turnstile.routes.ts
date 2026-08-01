import { Router } from "express";
import { turnstilePublicConfig } from "../services/turnstile.service.js";

export const turnstileRoutes = Router();

/** Public site key for invisible Turnstile widgets (no secret). */
turnstileRoutes.get("/turnstile/config", (_req, res) => {
  res.json({ ok: true, ...turnstilePublicConfig() });
});
