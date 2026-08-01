/**
 * Syncpedia private JSON store helpers
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT, "data", "private");

function ensure() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function filePath(name) {
  return path.join(DATA_DIR, name);
}

function readJson(name, fallback) {
  ensure();
  const p = filePath(name);
  if (!fs.existsSync(p)) {
    fs.writeFileSync(p, JSON.stringify(fallback, null, 2));
    return structuredClone(fallback);
  }
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {
    return structuredClone(fallback);
  }
}

function writeJson(name, data) {
  ensure();
  fs.writeFileSync(filePath(name), JSON.stringify(data, null, 2));
}

function id() {
  return crypto.randomBytes(10).toString("hex");
}

function seedJobs() {
  const existing = readJson("jobs.json", null);
  if (existing && Array.isArray(existing) && existing.length) return existing;
  // pull from public jobs-data via eval-less copy of defaults
  const defaults = [
    {
      id: "bda-fulltime",
      title: "Business Development Associate",
      type: "Full-time",
      openings: 30,
      pay: "₹15,000 / month",
      incentives: "Up to ₹20,000 incentives",
      duration: "Full-time role",
      location: "Madhapur, Hyderabad · Syncpedia",
      badge: "Hiring now",
      accent: "orange",
      active: true,
      highlights: [
        "30 open roles across Syncpedia growth teams",
        "Base ₹15,000 + performance incentives up to ₹20,000",
        "Free certificate in IT and AI/ML included"
      ],
      about: "Drive student and institutional enrollments for Syncpedia courses.",
      requirements: ["Strong communication", "Target-driven", "Graduate preferred"],
      perks: ["Free IT certificate", "Free AI/ML certificate", "Incentive plan"]
    },
    {
      id: "internship-general",
      title: "Syncpedia Internship Program",
      type: "Internship",
      openings: 22,
      pay: "Role-based",
      incentives: "Certificate + mentorship",
      duration: "Flexible · project based",
      location: "Madhapur, Hyderabad · Syncpedia",
      badge: "22 seats",
      accent: "green",
      active: true,
      highlights: ["22 internship seats", "Mentor check-ins", "Completion certificate"],
      about: "Hands-on internship across Syncpedia teams.",
      requirements: ["College student or recent graduate"],
      perks: ["Certificate", "Mentorship"]
    },
    {
      id: "bda-paid-internship",
      title: "Business Development Associate | Paid Internship",
      type: "Paid Internship",
      openings: 12,
      pay: "₹5,000 / month",
      incentives: "Performance bonus eligible",
      duration: "2–3 months",
      location: "Madhapur, Hyderabad · Syncpedia",
      badge: "College students",
      accent: "blue",
      active: true,
      highlights: ["Paid internship for college students", "₹5,000 / month", "2–3 months"],
      about: "Structured paid internship supporting BDA teams.",
      requirements: ["College student"],
      perks: ["Stipend", "LOR"]
    },
    {
      id: "hr-internship",
      title: "HR Internship",
      type: "Unpaid Internship",
      openings: 6,
      pay: "Unpaid",
      incentives: "Certificate + LOR",
      duration: "2–6 months",
      location: "Madhapur, Hyderabad · Syncpedia",
      badge: "6 seats",
      accent: "lime",
      active: true,
      highlights: ["6 HR seats", "Unpaid", "2–6 months"],
      about: "Support Syncpedia People Ops.",
      requirements: ["Interest in HR"],
      perks: ["Certificate", "LOR"]
    }
  ];
  writeJson("jobs.json", defaults);
  return defaults;
}

function seedReels() {
  const existing = readJson("reels.json", null);
  if (existing && Array.isArray(existing) && existing.length) return existing;
  const defaults = [
    { id: id(), name: "Karthikeya", handle: "@syncpedia.learner", url: "", thumbnail: "assets/students/01-b-karthikeya-student.png", active: true },
    { id: id(), name: "Druthi", handle: "@syncpedia.learner", url: "", thumbnail: "assets/students/12-kunnuru-druthi-lady-student.png", active: true },
    { id: id(), name: "Akash", handle: "@syncpedia.learner", url: "", thumbnail: "assets/students/03-c-akash-student1.png", active: true },
    { id: id(), name: "Shivani", handle: "@syncpedia.learner", url: "", thumbnail: "assets/students/16-m-shivani-lady-student.png", active: true },
    { id: id(), name: "Dileep", handle: "@syncpedia.learner", url: "", thumbnail: "assets/students/06-dileep-student.png", active: true },
    { id: id(), name: "Mallika", handle: "@syncpedia.learner", url: "", thumbnail: "assets/students/17-mallika-lady-student1.png", active: true },
    { id: id(), name: "Gowtham", handle: "@syncpedia.learner", url: "", thumbnail: "assets/students/09-gowtham-student.png", active: true },
    { id: id(), name: "Vinutha", handle: "@syncpedia.learner", url: "", thumbnail: "assets/students/31-y-vinutha-lady-student1.png", active: true }
  ];
  writeJson("reels.json", defaults);
  return defaults;
}

function toCsv(rows, columns) {
  const esc = (v) => {
    const s = String(v ?? "");
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const header = columns.map((c) => esc(c.label)).join(",");
  const body = rows.map((row) => columns.map((c) => esc(typeof c.value === "function" ? c.value(row) : row[c.key])).join(",")).join("\n");
  return `\uFEFF${header}\n${body}\n`;
}

module.exports = {
  ROOT,
  DATA_DIR,
  readJson,
  writeJson,
  id,
  seedJobs,
  seedReels,
  toCsv,
  ensure
};
