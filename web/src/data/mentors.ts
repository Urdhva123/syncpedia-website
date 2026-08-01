export type Mentor = {
  id: string;
  name: string;
  role: string;
  /** Real portrait path under /public/assets */
  photo: string;
  bio: string;
  focus: string;
  exp: string;
  blurb: string;
  icon: "shield" | "code" | "star";
};

/** The only Syncpedia mentors — Chandra, Tejasree, Akhil. */
export const FEATURED_MENTOR_IDS = ["chandra", "tejasree", "akhil"] as const;

export function isFeaturedMentor(id: string): boolean {
  return (FEATURED_MENTOR_IDS as readonly string[]).includes(id);
}

export const MENTORS: Mentor[] = [
  {
    id: "chandra",
    name: "Chandra Hasa Gunisetty",
    role: "QA Lead, Syncpedia",
    photo: "/assets/mentor-chandra.png",
    bio: "Chandra brings years of quality engineering experience to Syncpedia. He mentors learners through practical testing workflows, automation foundations, and career-ready project reviews.",
    focus: "Software Testing, QA Strategy, Automation",
    exp: "10+ years in product quality",
    blurb: "Guides practical QA workflows, automation foundations, and career-ready project reviews.",
    icon: "shield",
  },
  {
    id: "tejasree",
    name: "Tejasree Desamsetty",
    role: "Full Stack Developer",
    photo: "/assets/mentor-tejasree.png",
    bio: "Tejasree guides learners across modern web stacks, from clean front-end craft to reliable back-end systems, with projects that mirror real product work.",
    focus: "Full Stack Web, JavaScript, Product Builds",
    exp: "Full-stack delivery & mentoring",
    blurb: "Mentors end-to-end builds, clean code habits, and shipping full-stack projects with confidence.",
    icon: "code",
  },
  {
    id: "akhil",
    name: "Akhil Gunisetty",
    role: "Career Mentorship Mentor",
    photo: "/assets/mentor-akhil.png",
    bio: "Akhil helps learners map skills to careers: resumes, mock interviews, and growth plans that turn courses into confident next steps.",
    focus: "Career Guidance, Interviews, Growth Plans",
    exp: "Mentorship across tech career paths",
    blurb: "Supports career direction, interview readiness, and growth plans for every learner.",
    icon: "star",
  },
  {
    id: "rajesh-kumar",
    name: "Rajesh Kumar",
    role: "Cybersecurity & Ethical Hacking Mentor",
    photo: "/assets/mentor-placeholder.png",
    bio: "Rajesh brings Amazon-scale security experience into Syncpedia labs — teaching how real teams defend systems and how ethical hackers find gaps safely. Sessions emphasise methodology, clear evidence, and career-ready reporting.",
    focus: "Cybersecurity, Ethical Hacking, Pentest Reporting",
    exp: "Ex-Amazon · Security practice",
    blurb: "Ex-Amazon mentor for cybersecurity foundations and ethical hacking labs.",
    icon: "shield",
  },
];

export const MENTORS_BY_ID = Object.fromEntries(MENTORS.map((m) => [m.id, m])) as Record<
  string,
  Mentor
>;

export function getMentor(id: string): Mentor | undefined {
  return MENTORS_BY_ID[id];
}

/**
 * One fictional mentor per course domain — used on catalog + detail pages only.
 * Featured mentors (Chandra / Tejasree / Akhil) stay on the Teachers home section.
 */
export type DomainMentor = {
  id: string;
  name: string;
  role: string;
  photo: string;
  blurb: string;
};

const DOMAIN_MENTOR_POOL: Record<string, DomainMentor> = {
  AI: {
    id: "domain-ai",
    name: "Rohan Mehta",
    role: "AI / ML Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Guides applied AI, ML workflows, and GenAI projects for industry roles.",
  },
  DATA: {
    id: "domain-data",
    name: "Ananya Krishnan",
    role: "Data Science Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Helps learners turn raw data into dashboards, models, and clear insights.",
  },
  DEV: {
    id: "domain-dev",
    name: "Vikram Rao",
    role: "Software Engineering Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Mentors coding foundations, full-stack builds, and shipping portfolio projects.",
  },
  DESIGN: {
    id: "domain-design",
    name: "Meera Nair",
    role: "Product Design Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Coaches Figma craft, UX flows, and portfolio-ready design case studies.",
  },
  CLOUD: {
    id: "domain-cloud",
    name: "Siddharth Iyer",
    role: "Cloud / DevOps Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Focuses on cloud labs, CI/CD, and reliable deploy practices.",
  },
  SECURITY: {
    id: "rajesh-kumar",
    name: "Rajesh Kumar",
    role: "Cybersecurity & Ethical Hacking Mentor · Ex-Amazon",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Ex-Amazon mentor for cybersecurity foundations and ethical hacking labs.",
  },
  HARDWARE: {
    id: "domain-hardware",
    name: "Arjun Patel",
    role: "Embedded Systems Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Supports VLSI, IoT, and hardware projects with hands-on lab guidance.",
  },
  SCIENCE: {
    id: "domain-science",
    name: "Nisha Reddy",
    role: "Applied Science Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Connects science topics to practical projects and clear learning paths.",
  },
  BUSINESS: {
    id: "domain-business",
    name: "Priya Menon",
    role: "Business Skills Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Guides BA, HR, finance, and PM learners through workplace-ready skills.",
  },
  MARKETING: {
    id: "domain-marketing",
    name: "Kabir Desai",
    role: "Digital Marketing Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Covers SEO, campaigns, social, and analytics for growth roles.",
  },
};

export function getDomainMentor(field: string): DomainMentor {
  const key = String(field || "")
    .trim()
    .toUpperCase();
  return DOMAIN_MENTOR_POOL[key] || DOMAIN_MENTOR_POOL.DEV!;
}

/**
 * One unique mentor name per course slug — no shared/duplicate names across programs.
 * Hidden payment/legacy slugs are omitted (catalog uses the combo / redirects).
 */
const COURSE_MENTOR_BY_SLUG: Record<string, DomainMentor> = {
  "artificial-intelligence": {
    id: "course-ai",
    name: "Rohan Mehta",
    role: "AI Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Guides applied AI projects for industry roles.",
  },
  "machine-learning": {
    id: "course-ml",
    name: "Ananya Krishnan",
    role: "ML Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Helps learners ship ML models with clear evaluation.",
  },
  "data-science": {
    id: "course-ds",
    name: "Karthik Subramanian",
    role: "Data Science Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Connects statistics, ML, and storytelling with data.",
  },
  "data-analysis": {
    id: "course-da",
    name: "Sneha Iyer",
    role: "Data Analytics Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Focuses on dashboards, SQL, and decision-ready insights.",
  },
  "data-science-analytics": {
    id: "course-dsa-analytics",
    name: "Aditya Nair",
    role: "Analytics Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Blends data science craft with business analytics.",
  },
  "python-programming": {
    id: "course-python",
    name: "Neha Kapoor",
    role: "Python Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Builds strong Python foundations for real projects.",
  },
  "java-programming": {
    id: "course-java",
    name: "Vikram Rao",
    role: "Java Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Mentors core Java and object-oriented design.",
  },
  "full-stack-web": {
    id: "tejasree",
    name: "Tejasree Desamsetty",
    role: "Full Stack Mentor",
    photo: "/assets/mentor-tejasree.png",
    blurb: "Mentors end-to-end web builds and shipping habits.",
  },
  "android-development": {
    id: "course-android",
    name: "Harish Reddy",
    role: "Android Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Guides Kotlin apps and mobile product craft.",
  },
  "ui-ux-design": {
    id: "course-uiux",
    name: "Meera Nair",
    role: "UI/UX Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Coaches Figma craft and portfolio case studies.",
  },
  "graphic-design": {
    id: "course-graphic",
    name: "Ishita Bose",
    role: "Graphic Design Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Helps learners build brand-ready visual systems.",
  },
  "software-testing": {
    id: "chandra",
    name: "Chandra Hasa Gunisetty",
    role: "QA Lead, Syncpedia",
    photo: "/assets/mentor-chandra.png",
    blurb: "Guides practical QA workflows and automation foundations.",
  },
  devops: {
    id: "course-devops",
    name: "Siddharth Iyer",
    role: "DevOps Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Focuses on CI/CD, containers, and reliable deploys.",
  },
  "cloud-computing": {
    id: "course-cloud",
    name: "Pooja Malhotra",
    role: "Cloud Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Covers cloud fundamentals and hands-on labs.",
  },
  aws: {
    id: "course-aws",
    name: "Nikhil Joshi",
    role: "AWS Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Prepares learners for AWS services and certifications.",
  },
  salesforce: {
    id: "course-salesforce",
    name: "Divya Menon",
    role: "Salesforce Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Guides Salesforce admin and customization skills.",
  },
  "cybersecurity-ethical-hacking-pro": {
    id: "rajesh-kumar",
    name: "Rajesh Kumar",
    role: "Cybersecurity & Ethical Hacking Mentor · Ex-Amazon",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Ex-Amazon mentor for cybersecurity and ethical hacking labs.",
  },
  "cybersecurity-ethical-hacking-pro-foundation": {
    id: "rajesh-kumar",
    name: "Rajesh Kumar",
    role: "Cybersecurity & Ethical Hacking Mentor · Ex-Amazon",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Ex-Amazon mentor for cybersecurity and ethical hacking labs.",
  },
  "cybersecurity-ethical-hacking-pro-cehp": {
    id: "rajesh-kumar",
    name: "Rajesh Kumar",
    role: "Cybersecurity & Ethical Hacking Mentor · Ex-Amazon",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Ex-Amazon mentor for cybersecurity and ethical hacking labs.",
  },
  "vlsi-design": {
    id: "course-vlsi",
    name: "Arjun Patel",
    role: "VLSI Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Supports RTL-to-layout learning with lab guidance.",
  },
  "embedded-systems": {
    id: "course-embedded",
    name: "Lakshmi Narayan",
    role: "Embedded Systems Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Mentors microcontroller projects and embedded C.",
  },
  iot: {
    id: "course-iot",
    name: "Ritu Sharma",
    role: "IoT Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Connects sensors, networks, and connected-device builds.",
  },
  robotics: {
    id: "course-robotics",
    name: "Aman Gupta",
    role: "Robotics Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Guides robotics kits, control, and project demos.",
  },
  nanotechnology: {
    id: "course-nano",
    name: "Nisha Reddy",
    role: "Nanotechnology Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Explains nano concepts with applied learning paths.",
  },
  autocad: {
    id: "course-autocad",
    name: "Suresh Pillai",
    role: "AutoCAD Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Coaches drafting precision and CAD workflows.",
  },
  "dsa-python": {
    id: "course-dsa",
    name: "Kavya Sharma",
    role: "DSA Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Builds interview-ready algorithms with Python.",
  },
  "medical-coding": {
    id: "course-medical",
    name: "Dr. Farah Khan",
    role: "Medical Coding Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Guides medical coding practice for healthcare roles.",
  },
  "hr-management": {
    id: "akhil",
    name: "Akhil Gunisetty",
    role: "Career Mentorship Mentor",
    photo: "/assets/mentor-akhil.png",
    blurb: "Supports career direction and workplace-ready skills.",
  },
  "digital-marketing": {
    id: "course-marketing",
    name: "Kabir Desai",
    role: "Digital Marketing Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Covers SEO, campaigns, social, and analytics.",
  },
  "business-analysis": {
    id: "course-ba",
    name: "Priya Menon",
    role: "Business Analysis Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Helps learners map requirements to clear delivery.",
  },
  finance: {
    id: "course-finance",
    name: "Rahul Banerjee",
    role: "Finance Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Connects finance fundamentals to practical cases.",
  },
  "project-management": {
    id: "course-pm",
    name: "Shalini Verma",
    role: "Project Management Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Coaches delivery planning, risk, and stakeholder skills.",
  },
  psychology: {
    id: "course-psych",
    name: "Dr. Anika Joshi",
    role: "Psychology Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Links psychology concepts to applied learning.",
  },
  blockchain: {
    id: "course-chain",
    name: "Mohit Saxena",
    role: "Blockchain Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Guides smart contracts and blockchain fundamentals.",
  },
  "chatbot-development": {
    id: "course-chatbot",
    name: "Tanvi Agarwal",
    role: "GenAI / Chatbot Mentor",
    photo: "/assets/mentor-placeholder.png",
    blurb: "Helps learners ship assistants and agent workflows.",
  },
};

export function getCourseMentor(slug: string): DomainMentor | undefined {
  return COURSE_MENTOR_BY_SLUG[slug];
}

/** Dev/safety: ensure visible course mentors never reuse a display name (except same program aliases). */
export function assertUniqueCourseMentorNames(): void {
  const seen = new Map<string, string>();
  const sharedCyber =
    /^(cybersecurity-ethical-hacking-pro|cybersecurity-ethical-hacking-pro-foundation|cybersecurity-ethical-hacking-pro-cehp)$/;
  for (const [slug, mentor] of Object.entries(COURSE_MENTOR_BY_SLUG)) {
    // Same major family may share Rajesh Kumar across payment/track slugs.
    if (sharedCyber.test(slug) && mentor.name === "Rajesh Kumar") {
      continue;
    }
    const prev = seen.get(mentor.name);
    if (prev) {
      throw new Error(`Duplicate mentor name "${mentor.name}" on ${prev} and ${slug}`);
    }
    seen.set(mentor.name, slug);
  }
}
