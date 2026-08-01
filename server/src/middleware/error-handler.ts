import type { ErrorRequestHandler, RequestHandler } from "express";
import { CustomerSafeError, SAFE } from "../utils/customer-safe-error.js";

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ ok: false, error: "Not found" });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof CustomerSafeError) {
    return res.status(err.status).json({ ok: false, error: err.message });
  }
  if (err?.type === "entity.parse.failed" || err instanceof SyntaxError) {
    return res.status(400).json({ ok: false, error: "Invalid JSON body" });
  }
  console.error("[syncpedia-api]", err);
  const status = Number(err?.status || err?.statusCode) || 500;
  res.status(status >= 400 && status < 600 ? status : 500).json({
    ok: false,
    error: status === 500 ? SAFE.server : SAFE.server,
  });
};
