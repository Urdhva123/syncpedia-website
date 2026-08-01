export type Job = {
  id: string;
  title: string;
  type: string;
  openings: number;
  pay: string;
  incentives: string;
  duration: string;
  location: string;
  badge: string;
  accent: string;
  highlights: string[];
  about: string;
  requirements: string[];
  perks: string[];
};

export const JOBS = [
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
    highlights: [
      "30 open roles across Syncpedia growth teams",
      "Base ₹15,000 + performance incentives up to ₹20,000",
      "Free certificate in IT and AI/ML included",
      "Field + inside sales mentorship from Syncpedia leads"
    ],
    about: "Drive student and institutional enrollments for Syncpedia courses. You will own outreach, demos, follow-ups, and closing - with clear targets and incentive upside.",
    requirements: [
      "Strong communication in English and Telugu/Hindi",
      "Comfortable with targets and field work",
      "Graduate or final-year student preferred",
      "Laptop + smartphone with internet"
    ],
    perks: ["Free IT certificate", "Free AI/ML certificate", "Incentive plan", "Career path into sales leadership"]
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
    highlights: [
      "22 internship seats across Syncpedia teams",
      "Hands-on exposure to real operations and learning products",
      "Mentor check-ins and completion certificate",
      "Pathway to paid roles for top performers"
    ],
    about: "Join Syncpedia’s internship bench supporting growth, content, operations, and learner success. Ideal for students who want real workplace experience inside an edtech company.",
    requirements: [
      "Currently enrolled in college or recent graduate",
      "Reliable for scheduled shifts / deliverables",
      "Basic computer skills",
      "Willingness to learn fast"
    ],
    perks: ["Completion certificate", "Mentor feedback", "Office exposure", "Conversion opportunity"]
  },
  {
    id: "bda-paid-internship",
    title: "Business Development Associate | Paid Internship",
    type: "Paid Internship",
    openings: 12,
    pay: "₹5,000 / month",
    incentives: "Performance bonus eligible",
    duration: "2-3 months",
    location: "Madhapur, Hyderabad · Syncpedia",
    badge: "College students",
    accent: "blue",
    highlights: [
      "Paid internship designed for college students",
      "Stipend ₹5,000 / month for 2-3 months",
      "Learn Syncpedia sales playbooks on live leads",
      "Strong conversion track into full-time BDA"
    ],
    about: "A structured paid internship for college students who want sales experience with Syncpedia. You will support Business Development Associates on outreach, CRM hygiene, and follow-ups.",
    requirements: [
      "College student (any degree)",
      "Available 2-3 months full or part-time as agreed",
      "Confident communicator",
      "Local to Hyderabad preferred"
    ],
    perks: ["Monthly stipend", "Sales training", "Letter of recommendation", "Full-time interview priority"]
  },
  {
    id: "hr-internship",
    title: "HR Internship",
    type: "Unpaid Internship",
    openings: 6,
    pay: "Unpaid",
    incentives: "Certificate + LOR",
    duration: "2-6 months",
    location: "Madhapur, Hyderabad · Syncpedia",
    badge: "6 seats",
    accent: "lime",
    highlights: [
      "6 HR internship seats at Syncpedia",
      "Unpaid · 2 to 6 months flexible commitment",
      "Recruitment coordination, screening support, onboarding docs",
      "Ideal for HR / psychology / management students"
    ],
    about: "Support Syncpedia People Ops with hiring coordination, candidate screening schedules, internship onboarding packs, and culture rituals. Unpaid internship with strong learning outcomes.",
    requirements: [
      "Interest in HR / people operations",
      "Organized and discreet with candidate data",
      "Available 2-6 months",
      "Good written communication"
    ],
    perks: ["HR experience certificate", "Letter of recommendation", "Flexible duration", "Office mentorship"]
  }
];


export function getJob(id: string): Job | undefined {
  return JOBS.find((j) => j.id === id);
}
