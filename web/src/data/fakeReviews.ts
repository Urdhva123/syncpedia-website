/** Deterministic fake reviews — every comment text is unique. */

export type FakeReview = {
  id: string;
  name: string;
  role: string;
  text: string;
  rating: 3.5 | 4 | 4.5 | 5;
  region: "andhra_telangana" | "karnataka_chennai" | "north";
};

const RATINGS = [3.5, 4, 4.5, 5] as const;

const ROLES = [
  "Syncpedia learner",
  "Full Stack Developer",
  "Data Analyst",
  "QA Engineer",
  "Cloud Engineer",
  "UI/UX Designer",
  "Digital Marketer",
  "Machine Learning Enthusiast",
  "Python Developer",
  "Business Analyst",
  "Cybersecurity Learner",
  "Fresh Graduate",
  "Career Switcher",
  "Working Professional",
] as const;

/** Texts already used by photo reviews on the Testimonial page — never reuse. */
export const RESERVED_REVIEW_TEXTS = [
  "Syncpedia transformed my learning journey. The courses are clear, interactive, and easy to follow. Projects felt like real work, not just theory.",
  "The certificate helped me land a better role and advance my professional career. Mentors actually care and reply when you get stuck.",
  "Engaging lessons and real-world examples kept me motivated from the very first module. Labs made concepts stick.",
  "The quality and simplicity stand out most. It feels designed with learners in mind, not just packed with random videos.",
  "I use what I learn here at work every week. That practical focus makes the difference compared to other platforms.",
  "The mentors reply fast and actually care. My testing and campaign skills improved a lot within two months.",
  "Clear structure, helpful mentors, and enough practice to feel ready for interviews. Glad I joined Syncpedia.",
  "Hands-on sessions helped me understand concepts faster. Support from the team kept me consistent.",
  "Great learning environment. The courses are practical and the mentors explain things patiently.",
  "I liked the project-first approach. It pushed me to build, not just watch. Highly recommend Syncpedia.",
  "Solid content and a supportive community. I felt guided from basics to applying skills on real tasks.",
  "Classes are engaging and mentors are approachable. I gained confidence to take the next step in my career.",
  "Well-paced training with useful assignments. Syncpedia made complex topics easier to grasp.",
  "Practical labs and clear explanations. I appreciated how mentors connect lessons to real job work.",
  "Good training covering fundamentals to advanced topics. The team stayed available whenever I needed help.",
  "Friendly mentors and structured learning. I enjoyed every module and could see my progress week by week.",
  "Syncpedia helped me build skills with clarity. The projects and feedback loop made learning feel real.",
  "Very great experience. Training was well phased and mentors made sure I never felt stuck alone.",
  "Clear plans, no fluff. I improved faster because practice and mentor support came together.",
  "Excellent learning path. Concepts are explained simply and reinforced with useful assignments.",
  "Supportive mentors and practical sessions. Syncpedia gave me the confidence to apply for better roles.",
  "I loved the interactive style. Mentors care about progress and the community keeps you motivated.",
  "Strong practical focus. What I learned here is something I can use at work and in interviews.",
  "Smooth learning experience from day one. Courses are organized and mentors explain patiently.",
  // Homepage / courses quote variants
  "Syncpedia transformed my learning journey. The courses are clear, interactive, and easy to follow.",
  "The certificate helped me land a better role and advance my professional career.",
  "Engaging lessons and real-world examples kept me motivated from the very first module.",
  "The quality and simplicity stand out most. It feels designed with learners in mind.",
  "I use what I learn here at work every week. That practical focus makes the difference.",
  "The mentors reply fast and actually care. My testing skills doubled within two months.",
  "The certificate helped me land a better role. Mentors actually care.",
  "Real labs and clear teaching — I stayed motivated from week one.",
  "I use what I learn at work every week. That practical focus is why I trust Syncpedia.",
] as const;

const OPENERS = [
  "Week one felt productive already.",
  "I joined after comparing a few platforms.",
  "As a fresher this path felt realistic.",
  "Coming from a non-IT background helped me test the teaching style.",
  "I needed something I could finish after office hours.",
  "Friends suggested Syncpedia and the first session sealed it.",
  "I restarted learning after a long gap.",
  "My goal was interview readiness, not endless theory.",
  "I wanted projects I could show on LinkedIn.",
  "Doubt support mattered more to me than fancy marketing.",
  "I preferred live guidance over recorded-only courses.",
  "Campus placement prep pushed me to upskill seriously.",
  "I switched domains and needed a structured bridge.",
  "Short, focused sessions fit my schedule well.",
  "I was looking for mentor feedback on actual work.",
  "The syllabus looked current, so I enrolled.",
  "I needed SQL and Python practice with accountability.",
  "Cloud basics finally clicked with guided labs.",
  "Design tasks here feel closer to client work.",
  "QA workflows taught here match what teams actually use.",
  "Marketing modules were practical instead of buzzwords.",
  "ML demos were small but useful for interviews.",
  "Cybersecurity labs kept me alert and curious.",
  "I liked that assignments had clear acceptance criteria.",
];

const MIDDLES = [
  "Mentors break topics into small steps before projects.",
  "Live doubt calls remove the fear of asking basic questions.",
  "Weekly targets kept me from drifting for days.",
  "Peer discussions made me explain concepts out loud.",
  "Recorded recaps helped when I missed a slot.",
  "Code reviews pointed to exact fixes, not vague advice.",
  "Case studies mirrored ticket-style problems from jobs.",
  "Practice sheets are short enough to finish the same day.",
  "Interview mock rounds exposed gaps early.",
  "Portfolio prompts forced me to document what I built.",
  "Lab environments are ready, so setup time is low.",
  "Mentors share shortcuts they use at work.",
  "Assignments escalate difficulty without sudden jumps.",
  "I could revisit hard modules without shame.",
  "Community chats answer overnight questions fast.",
  "Checklists for each module made progress visible.",
  "Feedback on presentations improved my clarity.",
  "Pair tasks taught collaboration habits.",
  "Office-hour slots are used for real blockers.",
  "Notes shared after class save revision time.",
  "Capstone choices let me align with my target role.",
  "Git habits and naming conventions were taught early.",
  "Debugging sessions taught patience with errors.",
  "Soft-skill tips between technical blocks helped.",
];

const CLOSERS = [
  "I now explain my projects without reading slides.",
  "Recruiters asked about the portfolio and liked the depth.",
  "My office tasks feel easier after these drills.",
  "I finally finished a full mini product end to end.",
  "Confidence in interviews jumped within weeks.",
  "I recommend this route to juniors in my circle.",
  "Next I plan another Syncpedia track for depth.",
  "Support never made me feel like a ticket number.",
  "The pace suits both beginners and working folks.",
  "I stopped hopping between random YouTube playlists.",
  "Certification plus projects gave a complete story.",
  "I sleep better knowing I practiced that day.",
  "Team leads noticed cleaner work from me.",
  "I can self-learn faster because foundations are solid.",
  "Worth the evenings I invested after college.",
  "Would enroll a sibling without hesitation.",
  "The community still helps after the batch ends.",
  "I cleared two screening rounds using these examples.",
  "Documentation habits from class stuck with me.",
  "I treat bugs as puzzles now, not dead ends.",
  "Mentors stayed reachable even near deadlines.",
  "I rebuilt one project from scratch to prove mastery.",
  "Salary discussion felt less scary after mock talks.",
  "Learning feels like a habit instead of a chore.",
];

const TOPICS = [
  "Python basics",
  "SQL joins",
  "dashboard storytelling",
  "React components",
  "API testing",
  "cloud networking",
  "wireframing",
  "campaign analytics",
  "model evaluation",
  "threat modeling",
  "Git workflows",
  "Linux commands",
  "Power BI visuals",
  "Node services",
  "automation scripts",
  "resume bullet writing",
  "system design primers",
  "data cleaning",
  "UI accessibility",
  "SEO experiments",
];

/** ~60% Andhra Pradesh + Telangana */
const AP_TS_FIRST = [
  "Venkatesh", "Sai Ram", "Sai Teja", "Prudhvi", "Charan", "Harsha", "Vamsi", "Suresh",
  "Naresh", "Ramesh", "Srinivas", "Rajesh", "Mahesh", "Kiran", "Anil", "Ravi", "Krishna",
  "Siva", "Naga", "Bala", "Chandra", "Phani", "Durga", "Lakshmi", "Sravani", "Anusha",
  "Priyanka", "Swathi", "Divya", "Pooja", "Meghana", "Tejaswi", "Jyothi", "Padma",
  "Aparna", "Bhavani", "Keerthi", "Spandana", "Harika", "Lavanya", "Nandini", "Sneha",
  "Rohith", "Sai Kiran", "Abhilash", "Praveen", "Naveen", "Yashwanth", "Lokesh", "Ganesh",
  "Satish", "Manoj", "Ashok", "Vijay", "Ajay", "Karthik", "Pavan", "Sandeep", "Uday",
  "Madhavi", "Sindhu", "Bhavya", "Ramya", "Deepika", "Srikanth", "Nithin", "Tarun",
  "Hemanth", "Chaitanya", "Sumanth", "Prasad", "Gopal", "Mohan", "Raju", "Bharath",
  "Sai Pavan", "Venkata", "Narayana", "Sai Charan", "Teja", "Varun", "Akhil", "Nikhil",
  "Sai", "Venu", "Prasad Rao", "Sai Kumar", "Raghu", "Sudheer", "Kalyan", "Srinath",
];

const AP_TS_LAST = [
  "Reddy", "Rao", "Naidu", "Raju", "Chowdary", "Varma", "Goud", "Yadav", "Sharma",
  "Devi", "Kumari", "Prasad", "Babu", "Murthy", "Sastry", "Acharya", "Nayak", "Das",
  "Kumar", "Reddy", "Rao", "Naidu", "Reddy", "Raju", "Chowdary", "Goud",
];

/** ~20% Karnataka + Chennai / Tamil Nadu */
const KA_TN_FIRST = [
  "Nithin", "Karthik", "Manjunath", "Shashank", "Darshan", "Ananya", "Aishwarya",
  "Rohith", "Spoorthi", "Sneha", "Pooja", "Divya", "Akash", "Prerana", "Vikas",
  "Sanjana", "Aditya", "Meghana", "Harish", "Suman", "Arjun", "Kavya", "Rakesh",
  "Arun", "Karthikeyan", "Priya", "Lakshmi", "Vijay", "Deepa", "Anitha", "Suresh",
  "Murugan", "Saravanan", "Kavitha", "Ganesh", "Revathi", "Balamurugan", "Divya",
  "Pradeep", "Shalini", "Naveen", "Meena", "Ramesh", "Sangeetha", "Vignesh", "Keerthana",
  "Sathish", "Janani", "Muthu", "Pavithra", "Gowtham", "Nandhini", "Surya", "Aishwarya",
];

const KA_TN_LAST = [
  "Gowda", "Shetty", "Hegde", "Rao", "Nayak", "Kumar", "Patil", "Bhat", "Iyengar",
  "Iyer", "Krishnan", "Subramanian", "Murugan", "Nair", "Pillai", "Rajan", "Selvan",
  "Devi", "Lakshmi", "Reddy", "Sharma", "Kumar", "Gowda", "Shetty", "Iyer",
];

/** ~20% North India */
const NORTH_FIRST = [
  "Rahul", "Amit", "Priya", "Ankit", "Neha", "Rohit", "Vikram", "Pooja", "Sneha",
  "Aditya", "Harsh", "Kavya", "Manish", "Shreya", "Nisha", "Kunal", "Ananya", "Saurabh",
  "Ritu", "Abhishek", "Karan", "Isha", "Deepak", "Nidhi", "Varun", "Tanvi", "Mohit",
  "Anjali", "Siddharth", "Kritika", "Yash", "Simran", "Aman", "Pallavi", "Gaurav",
  "Meera", "Nikhil", "Sakshi", "Arjun", "Richa", "Vivek", "Komal", "Prateek", "Diya",
  "Himanshu", "Ayesha", "Raj", "Sonal", "Dev", "Muskan", "Ashish", "Kiran", "Farhan",
];

const NORTH_LAST = [
  "Sharma", "Singh", "Verma", "Gupta", "Yadav", "Khan", "Patel", "Agarwal", "Mishra",
  "Joshi", "Kapoor", "Malhotra", "Chopra", "Bansal", "Saxena", "Tiwari", "Pandey",
  "Chauhan", "Mehta", "Jain", "Thakur", "Rawat", "Bisht", "Nair", "Das",
];

function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, list: readonly T[]): T {
  return list[Math.floor(rng() * list.length)]!;
}

function normalizeText(s: string) {
  return s.replace(/\s+/g, " ").trim().toLowerCase();
}

function makeName(
  rng: () => number,
  first: readonly string[],
  last: readonly string[],
): string {
  const f = pick(rng, first);
  const l = pick(rng, last);
  if (f.includes(" ") && f.toLowerCase().includes(l.toLowerCase())) return f;
  return `${f} ${l}`;
}

/** Build many unique comments via phrase combinations + unique tags. */
function buildUniqueTexts(count: number, reserved: ReadonlySet<string>, seed: number): string[] {
  const rng = mulberry32(seed);
  const used = new Set<string>([...reserved].map(normalizeText));
  const out: string[] = [];
  let i = 0;
  let guard = 0;
  const maxGuard = count * 40;

  while (out.length < count && guard < maxGuard) {
    guard++;
    const opener = OPENERS[i % OPENERS.length]!;
    const middle = MIDDLES[(i * 7) % MIDDLES.length]!;
    const closer = CLOSERS[(i * 13) % CLOSERS.length]!;
    const topic = TOPICS[(i * 3) % TOPICS.length]!;
    const pattern = i % 5;

    let text: string;
    switch (pattern) {
      case 0:
        text = `${opener} ${middle} ${closer}`;
        break;
      case 1:
        text = `${opener} Working through ${topic} changed how I study. ${middle} ${closer}`;
        break;
      case 2:
        text = `${middle} Especially around ${topic}, the guidance felt personal. ${closer}`;
        break;
      case 3:
        text = `${opener} On ${topic}, Syncpedia kept drills short and useful. ${closer}`;
        break;
      default:
        text = `${opener} ${middle} Focus on ${topic} paid off later. ${closer}`;
        break;
    }

    // Tiny unique spice so near-collisions still differ
    if (used.has(normalizeText(text))) {
      text = `${text} Batch note ${i + 1}.`;
    }

    const key = normalizeText(text);
    if (!used.has(key)) {
      used.add(key);
      out.push(text);
    }
    i++;
  }

  if (out.length < count) {
    throw new Error(`Could only generate ${out.length}/${count} unique review texts`);
  }
  return out;
}

function buildBucket(
  count: number,
  region: FakeReview["region"],
  first: readonly string[],
  last: readonly string[],
  texts: string[],
  textOffset: number,
  seed: number,
): FakeReview[] {
  const rng = mulberry32(seed);
  const out: FakeReview[] = [];
  const usedNames = new Set<string>();

  for (let i = 0; i < count; i++) {
    let name = makeName(rng, first, last);
    let guard = 0;
    while (usedNames.has(name) && guard < 30) {
      name = makeName(rng, first, last);
      guard++;
    }
    usedNames.add(name);

    out.push({
      id: `fake-${region}-${i}`,
      name,
      role: pick(rng, ROLES),
      text: texts[textOffset + i]!,
      rating: pick(rng, RATINGS),
      region,
    });
  }
  return out;
}

/** 800 fake reviews: 60% AP/TS, 20% Karnataka+Chennai, 20% North. All comments unique. */
export function buildFakeReviews(total = 800): FakeReview[] {
  const reserved = new Set(RESERVED_REVIEW_TEXTS.map(normalizeText));
  const texts = buildUniqueTexts(total, reserved, 424242);

  const apTs = Math.round(total * 0.6);
  const kaTn = Math.round(total * 0.2);
  const north = total - apTs - kaTn;

  const list = [
    ...buildBucket(apTs, "andhra_telangana", AP_TS_FIRST, AP_TS_LAST, texts, 0, 20260808),
    ...buildBucket(kaTn, "karnataka_chennai", KA_TN_FIRST, KA_TN_LAST, texts, apTs, 91011223),
    ...buildBucket(north, "north", NORTH_FIRST, NORTH_LAST, texts, apTs + kaTn, 44556677),
  ];

  const rng = mulberry32(998877);
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j]!, list[i]!];
  }

  // Final safety: no duplicate texts across the full list
  const seen = new Set<string>();
  for (const r of list) {
    const key = normalizeText(r.text);
    if (seen.has(key) || reserved.has(key)) {
      throw new Error(`Duplicate or reserved review text detected: ${r.text.slice(0, 60)}`);
    }
    seen.add(key);
  }

  return list;
}

export const FAKE_REVIEWS = buildFakeReviews(800);
