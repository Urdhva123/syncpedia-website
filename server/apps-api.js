/**
 * Syncpedia Applications + Admin API
 * Site: www.syncpedia.in  |  Admin: www.admin.syncpedia.in (serve /admin)
 *
 * Start: npm run apps:api
 * POST /api/applications           -  submit job application (rate-limited)
 * GET  /api/admin/login            -  not used; POST login
 * POST /api/admin/login            -  { email, password }
 * GET  /api/admin/applications     -  Bearer admin session token
 * PATCH /api/admin/applications/:id  -  { status }
 *
 * Env:
 *   APPS_API_PORT=8790
 *   ADMIN_EMAIL=admin@syncpedia.in
 *   ADMIN_PASSWORD=change-me-strong
 *   APPS_CORS_ORIGIN=https://syncpedia.in,https://www.syncpedia.in,https://admin.syncpedia.in,https://www.admin.syncpedia.in,https://students.syncpedia.in
 */
const fs = require("fs");
const path = require("path");
const http = require("http");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");

// Load /var/www/syncpedia/.env (or local .env) into process.env
(() => {
  const envPath = path.join(ROOT, ".env");
  try {
    const text = fs.readFileSync(envPath, "utf8");
    for (const raw of text.split("\n")) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq < 1) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      process.env[key] = val;
    }
  } catch (_) {}
})();

const store = require("./app-store");
const { amountPaise, isKnownCourseSlug } = require("./course-prices");
const { trackMetaCapi, EVENT_MAP } = require("./meta-capi");

const PORT = Number(process.env.APPS_API_PORT || 8790);
const DATA_DIR = path.join(ROOT, "data", "private");
const APPS_FILE = path.join(DATA_DIR, "applications.json");
const PURCHASES_FILE = path.join(DATA_DIR, "purchases.json");
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@syncpedia.in").toLowerCase();
const ADMIN_EMAILS = new Set(
  [ADMIN_EMAIL, ...(process.env.ADMIN_EMAILS || "").split(",")]
    .map((s) => String(s || "").trim().toLowerCase())
    .filter((e) => e.includes("@")),
);
const GOOGLE_CLIENT_ID = (process.env.GOOGLE_CLIENT_ID || "").trim();
const RAZORPAY_KEY_ID = (process.env.RAZORPAY_KEY_ID || "").trim();
const RAZORPAY_KEY_SECRET = (process.env.RAZORPAY_KEY_SECRET || "").trim();

const sessions = new Map(); // token -> { email, exp }
const rateMap = new Map(); // ip -> timestamps

fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(APPS_FILE)) fs.writeFileSync(APPS_FILE, "[]");
if (!fs.existsSync(PURCHASES_FILE)) fs.writeFileSync(PURCHASES_FILE, "[]");

function readPurchases() {
  try {
    return JSON.parse(fs.readFileSync(PURCHASES_FILE, "utf8"));
  } catch {
    return [];
  }
}

function writePurchases(list) {
  fs.writeFileSync(PURCHASES_FILE, JSON.stringify(list, null, 2));
}

function razorpayAuthHeader() {
  return `Basic ${Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString("base64")}`;
}

function readApps() {
  try {
    return JSON.parse(fs.readFileSync(APPS_FILE, "utf8"));
  } catch {
    return [];
  }
}

function writeApps(list) {
  fs.writeFileSync(APPS_FILE, JSON.stringify(list, null, 2));
}

function json(res, code, body, origin) {
  const headers = {
    "Content-Type": "application/json",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Applicant-Token",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS"
  };
  if (origin) headers["Access-Control-Allow-Origin"] = origin;
  res.writeHead(code, headers);
  res.end(JSON.stringify(body));
}

function allowOrigin(req) {
  const origin = req.headers.origin || "";
  const allowed = (process.env.APPS_CORS_ORIGIN || "*").split(",").map((s) => s.trim());
  if (allowed.includes("*")) return origin || "*";
  if (!origin) return allowed[0] || "*";
  return allowed.includes(origin) ? origin : null;
}

async function body(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function rateLimit(ip, limit = 8, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const arr = (rateMap.get(ip) || []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) return false;
  arr.push(now);
  rateMap.set(ip, arr);
  return true;
}

function clean(str, max = 200) {
  return String(str || "").trim().slice(0, max);
}

function validateApplication(data) {
  const required = [
    "jobId", "jobTitle", "fullName", "phone", "email", "city", "dob", "gender",
    "qualification", "college", "availableFrom", "durationPref", "workMode",
    "motivation", "emergency"
  ];
  for (const key of required) {
    if (!clean(data[key], 1000)) return `${key} is required`;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return "Invalid email";
  if (!/^[0-9+\-\s]{10,15}$/.test(data.phone)) return "Invalid phone";
  if (!data.consent) return "Consent required";
  if (data.honeypot) return "Rejected";
  return null;
}

function adminFromReq(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const session = sessions.get(token);
  if (!session || session.exp < Date.now()) {
    if (token) sessions.delete(token);
    return null;
  }
  return session;
}

const server = http.createServer(async (req, res) => {
  const origin = allowOrigin(req);
  if (origin === null) return json(res, 403, { ok: false, error: "Origin not allowed" }, "");

  if (req.method === "OPTIONS") return json(res, 204, {}, origin);

  const url = new URL(req.url, `http://localhost:${PORT}`);
  const ip = req.socket.remoteAddress || "unknown";

  try {
    if (req.method === "GET" && url.pathname === "/api/health") {
      return json(res, 200, { ok: true, service: "syncpedia-apps" }, origin);
    }

    if (req.method === "GET" && url.pathname === "/api/instagram/thumbnail") {
      if (!rateLimit(ip, 30, 10 * 60 * 1000)) {
        return json(res, 429, { ok: false, error: "Too many thumbnail requests." }, origin);
      }
      const igUrl = url.searchParams.get("url") || "";
      if (!/^https?:\/\/(www\.)?instagram\.com\/(reel|p|tv)\//i.test(igUrl)) {
        return json(res, 400, { ok: false, error: "Valid Instagram reel/post URL required" }, origin);
      }
      const codeMatch = igUrl.match(/instagram\.com\/(?:reel|p|tv)\/([A-Za-z0-9_-]+)/i);
      const code = codeMatch ? codeMatch[1] : "";
      const cacheDir = path.join(ROOT, "assets", "reels");
      fs.mkdirSync(cacheDir, { recursive: true });
      const cacheFile = path.join(cacheDir, `${code}.jpg`);
      if (code && fs.existsSync(cacheFile)) {
        return json(res, 200, { ok: true, thumbnail: `assets/reels/${code}.jpg`, cached: true }, origin);
      }

      try {
        const oembed = `https://www.instagram.com/api/v1/oembed/?url=${encodeURIComponent(igUrl)}&omitscript=true`;
        const igRes = await fetch(oembed, {
          headers: { "User-Agent": "Mozilla/5.0 (compatible; SyncpediaBot/1.0)" }
        });
        if (!igRes.ok) {
          return json(res, 502, { ok: false, error: "Instagram oEmbed unavailable. Add thumbnail manually." }, origin);
        }
        const igData = await igRes.json();
        const thumb = igData.thumbnail_url;
        if (!thumb) {
          return json(res, 404, { ok: false, error: "No thumbnail in oEmbed response" }, origin);
        }

        // Best-effort cache download
        if (code) {
          try {
            const imgRes = await fetch(thumb);
            if (imgRes.ok) {
              const buf = Buffer.from(await imgRes.arrayBuffer());
              fs.writeFileSync(cacheFile, buf);
              return json(res, 200, { ok: true, thumbnail: `assets/reels/${code}.jpg`, cached: true }, origin);
            }
          } catch (_) {}
        }
        return json(res, 200, { ok: true, thumbnail: thumb, cached: false }, origin);
      } catch (err) {
        return json(res, 502, { ok: false, error: "Could not fetch Instagram thumbnail" }, origin);
      }
    }

    if (req.method === "POST" && url.pathname === "/api/applications") {
      if (!rateLimit(ip)) return json(res, 429, { ok: false, error: "Too many applications. Try later." }, origin);
      const data = await body(req);
      const error = validateApplication(data);
      if (error) return json(res, 400, { ok: false, error }, origin);

      const apps = readApps();
      const duplicate = apps.find((a) =>
        a.email.toLowerCase() === clean(data.email).toLowerCase() &&
        a.jobId === clean(data.jobId, 80) &&
        Date.now() - new Date(a.createdAt).getTime() < 24 * 60 * 60 * 1000
      );
      if (duplicate) {
        return json(res, 409, { ok: false, error: "You already applied for this role today." }, origin);
      }

      const record = {
        id: crypto.randomBytes(12).toString("hex"),
        jobId: clean(data.jobId, 80),
        jobTitle: clean(data.jobTitle, 120),
        fullName: clean(data.fullName, 80),
        phone: clean(data.phone, 20),
        email: clean(data.email, 120).toLowerCase(),
        city: clean(data.city, 60),
        dob: clean(data.dob, 20),
        gender: clean(data.gender, 40),
        qualification: clean(data.qualification, 80),
        college: clean(data.college, 120),
        year: clean(data.year, 40),
        availableFrom: clean(data.availableFrom, 20),
        durationPref: clean(data.durationPref, 40),
        workMode: clean(data.workMode, 40),
        motivation: clean(data.motivation, 800),
        experience: clean(data.experience, 800),
        portfolio: clean(data.portfolio, 200),
        emergency: clean(data.emergency, 120),
        relocate: Boolean(data.relocate),
        consent: true,
        status: "New",
        createdAt: new Date().toISOString(),
        ipHash: crypto.createHash("sha256").update(ip).digest("hex").slice(0, 16)
      };

      apps.unshift(record);
      writeApps(apps);

      // Mirror into unified leads inbox
      const leads = store.readJson("leads.json", []);
      leads.unshift({
        id: store.id(),
        type: "job_apply",
        source: clean(data.sourcePage || "job-apply.html", 200),
        name: record.fullName,
        email: record.email,
        phone: record.phone,
        jobId: record.jobId,
        jobTitle: record.jobTitle,
        details: record,
        createdAt: record.createdAt
      });
      store.writeJson("leads.json", leads.slice(0, 5000));

      trackMetaCapi({
        eventName: "job_apply",
        eventId: clean(data.eventId || record.id, 100),
        eventSourceUrl: clean(
          data.eventSourceUrl || data.sourcePage || "https://www.syncpedia.in/students",
          1000,
        ),
        clientUserAgent: clean(data.userAgent || req.headers["user-agent"], 300),
        clientIp: ip,
        email: record.email,
        phone: record.phone,
        fbp: clean(data.fbp, 200),
        fbc: clean(data.fbc, 200),
        customData: {
          content_name: record.jobTitle,
          content_ids: [record.jobId],
          content_category: "job",
        },
      });

      return json(res, 201, { ok: true, id: record.id, status: record.status }, origin);
    }

    if (req.method === "GET" && url.pathname === "/api/admin/auth-config") {
      return json(res, 200, {
        ok: true,
        googleClientId: GOOGLE_CLIENT_ID,
        adminEmail: ADMIN_EMAIL,
        method: "google"
      }, origin);
    }

    if (req.method === "GET" && url.pathname === "/api/students/auth-config") {
      return json(res, 200, {
        ok: true,
        googleClientId: GOOGLE_CLIENT_ID,
        method: "google"
      }, origin);
    }

    if (req.method === "POST" && url.pathname === "/api/admin/google") {
      if (!rateLimit(ip, 8, 15 * 60 * 1000)) {
        return json(res, 429, { ok: false, error: "Too many login attempts." }, origin);
      }
      if (!GOOGLE_CLIENT_ID) {
        console.error("Admin Google login blocked: GOOGLE_CLIENT_ID missing");
        return json(res, 503, { ok: false, error: "Sign-in is temporarily unavailable. Please try again shortly." }, origin);
      }
      const data = await body(req);
      const credential = String(data.credential || "").trim();
      if (!credential) return json(res, 400, { ok: false, error: "Sign-in failed. Please try again." }, origin);

      const gRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
      if (!gRes.ok) return json(res, 401, { ok: false, error: "Sign-in failed. Please try again." }, origin);
      const g = await gRes.json();
      const email = String(g.email || "").toLowerCase();
      const verified = String(g.email_verified) === "true" || g.email_verified === true;
      const audOk = g.aud === GOOGLE_CLIENT_ID;
      if (!audOk || !verified || !ADMIN_EMAILS.has(email)) {
        return json(res, 401, { ok: false, error: "Only the authorized Syncpedia Gmail can access admin." }, origin);
      }

      const token = crypto.randomBytes(24).toString("hex");
      sessions.set(token, { email, exp: Date.now() + 8 * 60 * 60 * 1000, role: "admin" });
      return json(res, 200, { ok: true, token, email, name: g.name || "" }, origin);
    }

    if (req.method === "POST" && url.pathname === "/api/students/google") {
      if (!rateLimit(ip, 20, 15 * 60 * 1000)) {
        return json(res, 429, { ok: false, error: "Too many login attempts." }, origin);
      }
      if (!GOOGLE_CLIENT_ID) {
        console.error("Student Google login blocked: GOOGLE_CLIENT_ID missing");
        return json(res, 503, { ok: false, error: "Sign-in is temporarily unavailable. Please try again shortly." }, origin);
      }
      const data = await body(req);
      const credential = String(data.credential || "").trim();
      if (!credential) return json(res, 400, { ok: false, error: "Sign-in failed. Please try again." }, origin);

      const gRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
      if (!gRes.ok) return json(res, 401, { ok: false, error: "Sign-in failed. Please try again." }, origin);
      const g = await gRes.json();
      const email = String(g.email || "").toLowerCase();
      const verified = String(g.email_verified) === "true" || g.email_verified === true;
      const audOk = g.aud === GOOGLE_CLIENT_ID;
      if (!audOk || !verified || !email) {
        return json(res, 401, { ok: false, error: "Gmail login failed. Use a verified Google account." }, origin);
      }

      const token = crypto.createHash("sha256").update(`${email}::google::syncpedia-student`).digest("hex");
      const name = clean(g.name, 120) || email.split("@")[0];
      const picture = clean(g.picture, 500);

      try {
        const leads = store.readJson("leads.json", []);
        const exists = leads.some((l) => l.type === "student_google" && l.email === email);
        if (!exists) {
          leads.unshift({
            id: store.id(),
            type: "student_google",
            name,
            email,
            phone: "",
            source: "students.syncpedia.in",
            status: "signed_in",
            createdAt: new Date().toISOString()
          });
          store.writeJson("leads.json", leads.slice(0, 5000));
        }
      } catch (_) {}

      return json(res, 200, {
        ok: true,
        token,
        email,
        name,
        picture,
        role: "student"
      }, origin);
    }

    if (req.method === "POST" && (url.pathname === "/api/admin/login" || url.pathname.startsWith("/api/admin/otp/"))) {
      return json(res, 410, {
        ok: false,
        error: "Use Continue with Gmail on the admin login page."
      }, origin);
    }

    if (req.method === "GET" && url.pathname === "/api/admin/applications") {
      const admin = adminFromReq(req);
      if (!admin) return json(res, 401, { ok: false, error: "Unauthorized" }, origin);
      return json(res, 200, { ok: true, applications: readApps() }, origin);
    }

    if (req.method === "PATCH" && url.pathname.startsWith("/api/admin/applications/")) {
      const admin = adminFromReq(req);
      if (!admin) return json(res, 401, { ok: false, error: "Unauthorized" }, origin);
      const id = url.pathname.split("/").pop();
      const data = await body(req);
      const apps = readApps();
      const idx = apps.findIndex((a) => a.id === id);
      if (idx < 0) return json(res, 404, { ok: false, error: "Not found" }, origin);
      const status = clean(data.status, 40);
      if (!status) return json(res, 400, { ok: false, error: "status required" }, origin);
      apps[idx].status = status;
      apps[idx].updatedAt = new Date().toISOString();
      apps[idx].updatedBy = admin.email;
      writeApps(apps);
      return json(res, 200, { ok: true, application: apps[idx] }, origin);
    }

    /* ---------- Unified leads ---------- */
    if (req.method === "POST" && url.pathname === "/api/leads") {
      if (!rateLimit(ip, 40, 10 * 60 * 1000)) {
        return json(res, 429, { ok: false, error: "Too many events" }, origin);
      }
      const data = await body(req);
      const type = clean(data.type, 40);
      const allowed = ["signup", "login", "contact", "job_apply", "whatsapp", "call", "troy", "pageview", "newsletter", "mentor_apply", "purchase", "start_trial", "search", "view_content", "initiate_checkout", "add_payment_info", "course_interest"];
      if (!allowed.includes(type)) return json(res, 400, { ok: false, error: "Invalid lead type" }, origin);

      if (type === "pageview") {
        const pages = store.readJson("pageviews.json", {});
        const page = clean(data.page || data.source || "/", 200) || "/";
        pages[page] = pages[page] || { page, views: 0, lastSeen: null };
        pages[page].views += 1;
        pages[page].lastSeen = new Date().toISOString();
        store.writeJson("pageviews.json", pages);
        return json(res, 201, { ok: true }, origin);
      }

      const lead = {
        id: store.id(),
        type,
        source: clean(data.source || data.page || "", 200),
        name: clean(data.name, 80),
        email: clean(data.email, 120).toLowerCase(),
        phone: clean(data.phone, 20),
        jobId: clean(data.jobId, 80),
        jobTitle: clean(data.jobTitle, 120),
        intent: clean(data.intent, 40),
        course: clean(data.course, 80),
        details: data.details || {},
        utm: data.utm || {},
        referrer: clean(data.referrer, 300),
        userAgent: clean(data.userAgent, 300),
        createdAt: new Date().toISOString()
      };
      const leads = store.readJson("leads.json", []);
      leads.unshift(lead);
      store.writeJson("leads.json", leads.slice(0, 5000));

      // Meta Conversions API (server) — maps lead types to standard events
      if (EVENT_MAP[type]) {
        const details = data.details && typeof data.details === "object" ? data.details : {};
        trackMetaCapi({
          eventName: type,
          eventId: clean(data.eventId || details.eventId || lead.id, 100),
          eventSourceUrl: clean(
            data.eventSourceUrl || details.pageUrl || data.source || "https://www.syncpedia.in",
            1000,
          ),
          clientUserAgent: lead.userAgent || clean(req.headers["user-agent"], 300),
          clientIp: ip,
          email: lead.email,
          phone: lead.phone,
          fbp: clean(data.fbp || details.fbp, 200),
          fbc: clean(data.fbc || details.fbc, 200),
        });
      }

      return json(res, 201, { ok: true, id: lead.id }, origin);
    }

    if (req.method === "GET" && url.pathname === "/api/admin/leads") {
      const admin = adminFromReq(req);
      if (!admin) return json(res, 401, { ok: false, error: "Unauthorized" }, origin);
      let leads = store.readJson("leads.json", []);
      const type = url.searchParams.get("type") || "";
      const q = (url.searchParams.get("q") || "").toLowerCase();
      if (type) leads = leads.filter((l) => l.type === type);
      if (q) {
        leads = leads.filter((l) =>
          `${l.name} ${l.email} ${l.phone} ${l.source} ${l.jobTitle} ${l.type}`.toLowerCase().includes(q)
        );
      }
      return json(res, 200, { ok: true, leads }, origin);
    }

    if (req.method === "GET" && url.pathname === "/api/admin/leads/export") {
      const admin = adminFromReq(req);
      if (!admin) return json(res, 401, { ok: false, error: "Unauthorized" }, origin);
      let leads = store.readJson("leads.json", []);
      const type = url.searchParams.get("type") || "";
      if (type) leads = leads.filter((l) => l.type === type);
      const csv = store.toCsv(leads, [
        { label: "ID", key: "id" },
        { label: "Type", key: "type" },
        { label: "Source", key: "source" },
        { label: "Name", key: "name" },
        { label: "Email", key: "email" },
        { label: "Phone", key: "phone" },
        { label: "Job", key: "jobTitle" },
        { label: "Intent", key: "intent" },
        { label: "Course", key: "course" },
        { label: "Referrer", key: "referrer" },
        { label: "Created At", key: "createdAt" }
      ]);
      res.writeHead(200, {
        "Content-Type": "application/vnd.ms-excel; charset=utf-8",
        "Content-Disposition": `attachment; filename="syncpedia-leads${type ? "-" + type : ""}.csv"`,
        "Access-Control-Allow-Origin": origin || "*",
        "Access-Control-Expose-Headers": "Content-Disposition"
      });
      return res.end(csv);
    }

    /* ---------- Jobs public + admin CRUD ---------- */
    if (req.method === "GET" && url.pathname === "/api/jobs") {
      const jobs = store.seedJobs().filter((j) => j.active !== false);
      return json(res, 200, { ok: true, jobs }, origin);
    }

    if (req.method === "GET" && url.pathname === "/api/admin/jobs") {
      const admin = adminFromReq(req);
      if (!admin) return json(res, 401, { ok: false, error: "Unauthorized" }, origin);
      return json(res, 200, { ok: true, jobs: store.seedJobs() }, origin);
    }

    if (req.method === "POST" && url.pathname === "/api/admin/jobs") {
      const admin = adminFromReq(req);
      if (!admin) return json(res, 401, { ok: false, error: "Unauthorized" }, origin);
      const data = await body(req);
      const jobs = store.seedJobs();
      const job = {
        id: clean(data.id || `job-${store.id()}`, 80),
        title: clean(data.title, 120),
        type: clean(data.type, 60),
        openings: Number(data.openings) || 1,
        pay: clean(data.pay, 80),
        incentives: clean(data.incentives, 120),
        duration: clean(data.duration, 80),
        location: clean(data.location || "Madhapur, Hyderabad · Syncpedia", 120),
        badge: clean(data.badge || "Open", 40),
        accent: clean(data.accent || "orange", 20),
        active: data.active !== false,
        highlights: Array.isArray(data.highlights) ? data.highlights.map((h) => clean(h, 200)).filter(Boolean) : [],
        about: clean(data.about, 800),
        requirements: Array.isArray(data.requirements) ? data.requirements.map((h) => clean(h, 200)).filter(Boolean) : [],
        perks: Array.isArray(data.perks) ? data.perks.map((h) => clean(h, 200)).filter(Boolean) : [],
        updatedAt: new Date().toISOString()
      };
      if (!job.title) return json(res, 400, { ok: false, error: "title required" }, origin);
      jobs.unshift(job);
      store.writeJson("jobs.json", jobs);
      return json(res, 201, { ok: true, job }, origin);
    }

    if (req.method === "PUT" && url.pathname.startsWith("/api/admin/jobs/")) {
      const admin = adminFromReq(req);
      if (!admin) return json(res, 401, { ok: false, error: "Unauthorized" }, origin);
      const jobId = decodeURIComponent(url.pathname.split("/").pop());
      const data = await body(req);
      const jobs = store.seedJobs();
      const idx = jobs.findIndex((j) => j.id === jobId);
      if (idx < 0) return json(res, 404, { ok: false, error: "Not found" }, origin);
      jobs[idx] = {
        ...jobs[idx],
        ...data,
        id: jobId,
        title: clean(data.title ?? jobs[idx].title, 120),
        updatedAt: new Date().toISOString()
      };
      store.writeJson("jobs.json", jobs);
      return json(res, 200, { ok: true, job: jobs[idx] }, origin);
    }

    if (req.method === "DELETE" && url.pathname.startsWith("/api/admin/jobs/")) {
      const admin = adminFromReq(req);
      if (!admin) return json(res, 401, { ok: false, error: "Unauthorized" }, origin);
      const jobId = decodeURIComponent(url.pathname.split("/").pop());
      const jobs = store.seedJobs().filter((j) => j.id !== jobId);
      store.writeJson("jobs.json", jobs);
      return json(res, 200, { ok: true }, origin);
    }

    /* ---------- Reels public + admin CRUD ---------- */
    if (req.method === "GET" && url.pathname === "/api/reels") {
      const reels = store.seedReels().filter((r) => r.active !== false);
      return json(res, 200, { ok: true, reels }, origin);
    }

    if (req.method === "GET" && url.pathname === "/api/admin/reels") {
      const admin = adminFromReq(req);
      if (!admin) return json(res, 401, { ok: false, error: "Unauthorized" }, origin);
      return json(res, 200, { ok: true, reels: store.seedReels() }, origin);
    }

    if (req.method === "POST" && url.pathname === "/api/admin/reels") {
      const admin = adminFromReq(req);
      if (!admin) return json(res, 401, { ok: false, error: "Unauthorized" }, origin);
      const data = await body(req);
      const reels = store.seedReels();
      const reel = {
        id: store.id(),
        name: clean(data.name, 80),
        handle: clean(data.handle || "@syncpedia.technologies", 80),
        url: clean(data.url, 300),
        thumbnail: clean(data.thumbnail, 300),
        active: data.active !== false,
        updatedAt: new Date().toISOString()
      };
      if (!reel.name) return json(res, 400, { ok: false, error: "name required" }, origin);
      reels.unshift(reel);
      store.writeJson("reels.json", reels);
      return json(res, 201, { ok: true, reel }, origin);
    }

    if (req.method === "PUT" && url.pathname.startsWith("/api/admin/reels/")) {
      const admin = adminFromReq(req);
      if (!admin) return json(res, 401, { ok: false, error: "Unauthorized" }, origin);
      const reelId = url.pathname.split("/").pop();
      const data = await body(req);
      const reels = store.seedReels();
      const idx = reels.findIndex((r) => r.id === reelId);
      if (idx < 0) return json(res, 404, { ok: false, error: "Not found" }, origin);
      reels[idx] = { ...reels[idx], ...data, id: reelId, updatedAt: new Date().toISOString() };
      store.writeJson("reels.json", reels);
      return json(res, 200, { ok: true, reel: reels[idx] }, origin);
    }

    if (req.method === "DELETE" && url.pathname.startsWith("/api/admin/reels/")) {
      const admin = adminFromReq(req);
      if (!admin) return json(res, 401, { ok: false, error: "Unauthorized" }, origin);
      const reelId = url.pathname.split("/").pop();
      store.writeJson("reels.json", store.seedReels().filter((r) => r.id !== reelId));
      return json(res, 200, { ok: true }, origin);
    }

    /* ---------- Marketing ---------- */
    if (req.method === "GET" && url.pathname === "/api/admin/marketing") {
      const admin = adminFromReq(req);
      if (!admin) return json(res, 401, { ok: false, error: "Unauthorized" }, origin);
      const leads = store.readJson("leads.json", []);
      const pages = Object.values(store.readJson("pageviews.json", {}));
      const byType = leads.reduce((acc, l) => {
        acc[l.type] = (acc[l.type] || 0) + 1;
        return acc;
      }, {});
      const topPages = pages.sort((a, b) => b.views - a.views).slice(0, 20);
      const lowPages = pages.filter((p) => p.views > 0).sort((a, b) => a.views - b.views).slice(0, 10);
      const tips = [];
      if ((byType.signup || 0) > (byType.job_apply || 0) * 2) {
        tips.push("Many signups vs job applies  -  surface Apply Jobs earlier in the dashboard.");
      }
      if ((byType.contact || 0) < 5) {
        tips.push("Contact leads are low  -  push Troy + WhatsApp CTAs on course pages.");
      }
      if (topPages[0]) {
        tips.push(`Highest traffic: ${topPages[0].page} (${topPages[0].views} views). Improve CTA conversion there.`);
      }
      if (lowPages[0]) {
        tips.push(`Low traffic page: ${lowPages[0].page}. Consider internal links or Instagram promotion.`);
      }
      if (!tips.length) tips.push("Keep feeding Instagram reels and track which job posts convert best.");
      return json(res, 200, {
        ok: true,
        summary: {
          leads: leads.length,
          applications: readApps().length,
          jobs: store.seedJobs().filter((j) => j.active !== false).length,
          reels: store.seedReels().filter((r) => r.active !== false).length,
          byType
        },
        topPages,
        lowPages,
        tips
      }, origin);
    }

    if (req.method === "GET" && url.pathname === "/api/payments/config") {
      return json(res, 200, {
        ok: true,
        enabled: Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET),
        keyId: RAZORPAY_KEY_ID || "",
        currency: "INR"
      }, origin);
    }

    if (req.method === "POST" && url.pathname === "/api/payments/create-order") {
      if (!rateLimit(ip, 12, 10 * 60 * 1000)) {
        return json(res, 429, { ok: false, error: "Too many payment attempts." }, origin);
      }
      if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
        console.error("create-order blocked: Razorpay keys missing");
        return json(res, 503, { ok: false, error: "Payment could not be started. Please try again shortly." }, origin);
      }
      const data = await body(req);
      const slug = clean(data.slug, 120).toLowerCase();
      const title = clean(data.title, 200).replace(/[<>`]/g, "").slice(0, 200) || slug;
      const email = clean(data.email, 120).toLowerCase();
      const name = clean(data.name, 120).replace(/[<>`\r\n]/g, "").slice(0, 120);
      if (!slug || !email) return json(res, 400, { ok: false, error: "Course and email required" }, origin);
      if (!isKnownCourseSlug(slug)) {
        return json(res, 400, { ok: false, error: "Unknown course. Choose a listed Syncpedia course." }, origin);
      }
      const amount = amountPaise(slug);
      if (amount == null || !(amount > 0)) {
        return json(res, 400, { ok: false, error: "Unknown course. Choose a listed Syncpedia course." }, origin);
      }
      const receipt = `sp_${slug.slice(0, 20)}_${Date.now()}`.slice(0, 40);
      const rzRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: razorpayAuthHeader(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          amount,
          currency: "INR",
          receipt,
          notes: { slug, title, email, name, phone: clean(data.phone, 40) }
        })
      });
      const rz = await rzRes.json();
      if (!rzRes.ok) {
        console.error("Razorpay order failed:", rz.error || rz);
        return json(res, 502, { ok: false, error: "Payment could not be started. Please try again shortly." }, origin);
      }
      trackMetaCapi({
        eventName: "initiate_checkout",
        eventId: rz.id,
        eventSourceUrl: clean(
          data.eventSourceUrl || "https://www.syncpedia.in/students",
          1000,
        ),
        clientUserAgent: clean(req.headers["user-agent"], 300),
        clientIp: ip,
        email,
        phone: clean(data.phone, 40),
        fbp: clean(data.fbp, 200),
        fbc: clean(data.fbc, 200),
        value: amount / 100,
        currency: "INR",
        customData: { content_ids: [slug], content_type: "product", content_name: title },
      });
      return json(res, 200, {
        ok: true,
        orderId: rz.id,
        amount: rz.amount,
        currency: rz.currency,
        slug,
        title
      }, origin);
    }

    if (req.method === "POST" && url.pathname === "/api/payments/verify") {
      if (!RAZORPAY_KEY_SECRET) {
        console.error("verify blocked: Razorpay secret missing");
        return json(res, 503, { ok: false, error: "Payment could not be verified. Please try again shortly." }, origin);
      }
      const data = await body(req);
      const orderId = clean(data.razorpay_order_id, 80);
      const paymentId = clean(data.razorpay_payment_id, 80);
      const signature = clean(data.razorpay_signature, 200);
      if (!orderId || !paymentId || !signature) {
        return json(res, 400, { ok: false, error: "Missing payment fields" }, origin);
      }
      const expected = crypto
        .createHmac("sha256", RAZORPAY_KEY_SECRET)
        .update(`${orderId}|${paymentId}`)
        .digest("hex");
      const a = Buffer.from(expected);
      const b = Buffer.from(signature);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return json(res, 401, { ok: false, error: "Invalid payment signature" }, origin);
      }
      const purchases = readPurchases();
      const already = purchases.find((p) => p.paymentId === paymentId);
      if (already) {
        return json(res, 200, { ok: true, purchase: already }, origin);
      }
      // Grant from Razorpay order notes only — never trust client slug/email.
      const ordRes = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}`, {
        headers: { Authorization: razorpayAuthHeader() },
      });
      const ord = await ordRes.json();
      if (!ordRes.ok) {
        return json(res, 502, { ok: false, error: "Payment could not be verified. Please try again shortly." }, origin);
      }
      const notes = ord.notes || {};
      const slug = clean(notes.slug, 120).toLowerCase();
      const email = clean(notes.email, 120).toLowerCase();
      const title = clean(notes.title, 200).replace(/[<>`]/g, "").slice(0, 200) || slug;
      const name = clean(notes.name, 120).replace(/[<>`\r\n]/g, "").slice(0, 120);
      if (!slug || !email || !isKnownCourseSlug(slug)) {
        return json(res, 400, { ok: false, error: "Order is missing course or email" }, origin);
      }
      const amount = amountPaise(slug);
      if (amount == null || Number(ord.amount) !== amount) {
        return json(res, 400, { ok: false, error: "Payment amount mismatch" }, origin);
      }
      const record = {
        id: store.id(),
        email,
        name,
        slug,
        title,
        orderId,
        paymentId,
        amount,
        currency: "INR",
        status: "paid",
        createdAt: new Date().toISOString()
      };
      purchases.unshift(record);
      writePurchases(purchases.slice(0, 10000));
      try {
        const leads = store.readJson("leads.json", []);
        leads.unshift({
          id: store.id(),
          type: "purchase",
          name: record.name,
          email,
          phone: "",
          course: slug,
          source: "razorpay",
          status: "paid",
          paymentId,
          createdAt: record.createdAt
        });
        store.writeJson("leads.json", leads.slice(0, 5000));
      } catch (_) {}
      trackMetaCapi({
        eventName: "purchase",
        eventId: paymentId || record.id,
        eventSourceUrl: clean(
          data.eventSourceUrl || "https://www.syncpedia.in/students",
          1000,
        ),
        clientUserAgent: clean(req.headers["user-agent"], 300),
        clientIp: ip,
        email,
        fbp: clean(data.fbp, 200),
        fbc: clean(data.fbc, 200),
        value: (record.amount || 0) / 100,
        currency: "INR",
        customData: { content_ids: [slug], content_type: "product" },
      });
      return json(res, 200, { ok: true, purchase: record }, origin);
    }

    if (req.method === "GET" && url.pathname === "/api/payments/my-courses") {
      const email = clean(url.searchParams.get("email"), 120).toLowerCase();
      if (!email) return json(res, 400, { ok: false, error: "email required" }, origin);
      const mine = readPurchases().filter((p) => p.email === email && p.status === "paid");
      return json(res, 200, { ok: true, purchases: mine }, origin);
    }

    return json(res, 404, { ok: false, error: "Not found" }, origin);
  } catch (err) {
    return json(res, 500, { ok: false, error: "Server error" }, origin);
  }
});

server.listen(PORT, () => {
  console.log(`Syncpedia Apps API http://localhost:${PORT}`);
  console.log(`Admin Gmail allowlist (${ADMIN_EMAILS.size}): ${[...ADMIN_EMAILS].join(", ")}`);
  console.log(GOOGLE_CLIENT_ID ? "Google Client ID loaded." : "Set GOOGLE_CLIENT_ID in .env for admin Gmail login.");
  console.log(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET ? "Razorpay enabled." : "Set RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET for course payments.");
});
