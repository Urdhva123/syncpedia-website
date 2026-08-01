import { Router } from "express";
import { rateLimiters } from "../middleware/rate-limit.js";
import { fetchInstagramThumbnail } from "../services/instagram.service.js";

export const instagramRoutes = Router();

instagramRoutes.get("/instagram/thumbnail", rateLimiters.thumbnail, async (req, res, next) => {
  try {
    const igUrl = String(req.query.url || "");
    res.json(await fetchInstagramThumbnail(igUrl));
  } catch (err) {
    next(err);
  }
});
