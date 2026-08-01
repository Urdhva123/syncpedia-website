/** Flagship Syncpedia major programs — separate from the standard course catalogue. */

export type MajorModule = {
  title: string;
  bullets: string[];
};

export type MajorWeek = {
  title: string;
  modules?: MajorModule[];
  bullets?: string[];
  labs?: string[];
  projects?: string[];
  deliverables?: string[];
};

export type MajorMonth = {
  title: string;
  weeks: MajorWeek[];
};

export type MajorCurriculum = {
  id: string;
  label: string;
  subtitle: string;
  duration: string;
  schedule: string;
  liveLabs: string;
  projectsCount: string;
  capstone: string;
  mode: string;
  level: string;
  prerequisites: string;
  /** Used for Razorpay amount calculation + purchase record. */
  paymentSlug: string;
  listPrice: string;
  salePrice: string;
  listPriceInr: number;
  salePriceInr: number;
  /** Track-specific marketing visual (shown when this program is selected). */
  visualPhoto?: string;
  months: MajorMonth[];
  handsOnLabs?: string[];
  handsOnProjects?: string[];
  toolsCovered?: string[];
  whatYouReceive?: string[];
  suggestedProgramName?: string;
};

export type MajorInstructor = {
  id: string;
  name: string;
  role: string;
  company: string;
  bio: string;
  photo: string;
};

export type MajorProgram = {
  slug: string;
  title: string;
  shortTitle: string;
  field: string;
  topic: string;
  tagline: string;
  overview: string;
  blurb: string;
  learn: string[];
  outcomes: string[];
  level: string;
  duration: string;
  hours: string;
  enrolled: string;
  listPrice: string;
  salePrice: string;
  listPriceInr: number;
  salePriceInr: number;
  hurryLabel: string;
  heroPhoto: string;
  accent: string;
  instructor: MajorInstructor;
  curricula: MajorCurriculum[];
  audience: { title: string; text: string }[];
  includes: { label: string; value: string }[];
};

const FOUNDATION_PROGRAM: MajorCurriculum = {
  id: "foundation",
  label: "Foundation Level Cybersecurity Program",
  subtitle: "SYNCPedia Foundation Level Cybersecurity Program — defence-first labs, projects, and career prep.",
  duration: "Duration: 12 Weeks (144 Hours)",
  schedule: "Schedule: 3 Days/Week × 4 Hours/Class · Hybrid (Online or Offline)",
  liveLabs: "Live Labs: 50+",
  projectsCount: "Projects: 10+",
  capstone: "Capstone: 1 Industry Project",
  mode: "Mode: Hybrid — learn online or offline",
  level: "Level: Foundation Level Cybersecurity Program",
  prerequisites: "Prerequisites: Basic computer knowledge.",
  paymentSlug: "cybersecurity-ethical-hacking-pro-foundation",
  listPrice: "₹49,999",
  salePrice: "₹35,999",
  listPriceInr: 49999,
  salePriceInr: 35999,
  visualPhoto: "/assets/major-program-cyber-ethical-art.png",
  suggestedProgramName: "SYNCPedia Foundation Level Cybersecurity Program",
  months: [
    {
      title: "Month 1 — Build Strong Foundations",
      weeks: [
        {
          title: "Week 1 — Computer & Networking Fundamentals",
          modules: [
            {
              title: "Module 1: Computer Fundamentals",
              bullets: [
                "Computer Architecture",
                "Operating Systems",
                "BIOS & UEFI",
                "Virtual Machines",
                "VirtualBox Setup",
                "Windows & Ubuntu Installation",
              ],
            },
            {
              title: "Module 2: Networking",
              bullets: [
                "OSI Model",
                "TCP/IP",
                "IPv4 & IPv6",
                "DNS",
                "DHCP",
                "NAT",
                "Routing",
                "Switching",
                "VPN",
                "Firewalls",
                "HTTP & HTTPS",
              ],
            },
          ],
          labs: ["Build a Virtual Lab", "Configure a Small Network", "Analyze Traffic with Wireshark"],
        },
        {
          title: "Week 2 — Linux & Windows",
          modules: [
            {
              title: "Linux",
              bullets: [
                "Terminal Commands",
                "File System",
                "Users & Groups",
                "Permissions",
                "SSH",
                "Networking",
                "Bash Scripting Basics",
              ],
            },
            {
              title: "Windows",
              bullets: [
                "File Permissions",
                "Registry",
                "Event Viewer",
                "Windows Defender",
                "PowerShell Basics",
              ],
            },
          ],
          projects: ["Secure a Windows and Linux machine using security best practices."],
        },
        {
          title: "Week 3 — Python for Security",
          bullets: [
            "Python Basics",
            "Variables",
            "Functions",
            "Loops",
            "Files",
            "JSON",
            "APIs",
            "Regular Expressions",
            "HTTP Requests",
          ],
          projects: ["Password Generator", "Port Scanner", "Log Analyzer"],
        },
        {
          title: "Week 4 — Cybersecurity Foundations",
          bullets: [
            "CIA Triad",
            "Threat Landscape",
            "Malware",
            "Social Engineering",
            "Authentication",
            "MFA",
            "Cryptography Basics",
            "Hashing",
            "Digital Certificates",
            "Security Policies",
          ],
          labs: ["Analyze phishing emails and create a basic security awareness checklist."],
        },
      ],
    },
    {
      title: "Month 2 — Web & Application Security",
      weeks: [
        {
          title: "Week 5 — Web Technologies",
          bullets: [
            "HTML",
            "CSS",
            "JavaScript Basics",
            "HTTP Methods",
            "Cookies",
            "Sessions",
            "Browser Security",
            "REST APIs",
            "JWT Basics",
          ],
          projects: [
            "Build a simple login application and understand client-server communication.",
          ],
        },
        {
          title: "Week 6 — Web Application Security",
          bullets: [
            "Based on the latest OWASP Top 10",
            "Broken Access Control",
            "Cryptographic Failures",
            "Injection",
            "Insecure Design",
            "Security Misconfiguration",
            "Authentication Failures",
            "Software & Data Integrity Failures",
            "SSRF",
            "Logging & Monitoring",
          ],
          labs: [
            "Practice in intentionally vulnerable training environments and document findings responsibly.",
          ],
        },
        {
          title: "Week 7 — API Security & Network Security",
          modules: [
            {
              title: "API Security",
              bullets: [
                "REST APIs",
                "Authentication",
                "Authorization",
                "Rate Limiting",
                "API Security Concepts",
              ],
            },
            {
              title: "Network Security",
              bullets: [
                "Firewalls",
                "IDS/IPS Concepts",
                "Wireless Security",
                "VPN Security",
                "Network Monitoring",
              ],
            },
          ],
          labs: ["Review a sample API and analyze network traffic."],
        },
        {
          title: "Week 8 — Security Operations",
          bullets: [
            "SOC Fundamentals",
            "SIEM Concepts",
            "Log Analysis",
            "Incident Response Lifecycle",
            "Threat Intelligence",
            "MITRE ATT&CK Overview",
          ],
          projects: ["Investigate a simulated security alert and prepare an incident report."],
        },
      ],
    },
    {
      title: "Month 3 — Modern Security & Career Preparation",
      weeks: [
        {
          title: "Week 9 — Cloud & AI Security",
          modules: [
            {
              title: "Cloud",
              bullets: [
                "AWS & Azure Fundamentals",
                "IAM",
                "Storage Security",
                "Shared Responsibility Model",
              ],
            },
            {
              title: "AI",
              bullets: [
                "AI for Security Analysts",
                "Prompt Engineering",
                "Responsible AI Usage",
              ],
            },
          ],
          projects: [
            "Secure a basic cloud deployment and use AI to summarize security logs.",
          ],
        },
        {
          title: "Week 10 — Enterprise Security",
          bullets: [
            "Active Directory Concepts",
            "Identity & Access Management",
            "Least Privilege",
            "Security Policies",
            "Risk Assessment",
          ],
          labs: [
            "Configure user permissions and review access controls in a lab environment.",
          ],
        },
        {
          title: "Week 11 — Professional Skills",
          bullets: [
            "Resume Building",
            "LinkedIn Optimization",
            "GitHub Portfolio",
            "Technical Report Writing",
            "Interview Preparation",
            "Mock Interviews",
          ],
          deliverables: ["Updated Resume", "GitHub Portfolio", "LinkedIn Profile"],
        },
        {
          title: "Week 12 — Capstone Project",
          bullets: [
            "Students work in teams to complete a supervised assessment in a controlled environment.",
          ],
          deliverables: [
            "Scope Definition",
            "Risk Assessment",
            "Security Review",
            "Mitigation Recommendations",
            "Professional Report",
            "Final Presentation",
          ],
        },
      ],
    },
  ],
  handsOnLabs: [
    "Virtual Lab Setup",
    "Network Packet Analysis",
    "Linux Administration",
    "Windows Security",
    "Python Automation",
    "Web Application Testing Labs",
    "API Security Labs",
    "Log Analysis",
    "Cloud Security Basics",
    "Incident Response Exercise",
  ],
  handsOnProjects: [
    "Virtual Home Lab",
    "Secure Linux Server",
    "Secure Windows Workstation",
    "Python Security Toolkit",
    "Network Traffic Analysis",
    "Web Security Review",
    "API Security Assessment",
    "Security Log Investigation",
    "Cloud Security Mini Project",
    "Final Capstone Security Assessment",
  ],
  toolsCovered: [
    "VirtualBox",
    "Ubuntu",
    "Kali Linux",
    "Windows 11",
    "Wireshark",
    "Nmap",
    "Burp Suite Community Edition",
    "OWASP ZAP",
    "Visual Studio Code",
    "Git & GitHub",
    "Docker (Introduction)",
  ],
  whatYouReceive: [
    "144+ Hours of Live Training",
    "50+ Hands-on Labs",
    "10+ Portfolio Projects",
    "Internship Experience",
    "Capstone Project",
    "Resume & LinkedIn Review",
    "Mock Interviews",
    "Career Mentorship",
    "Program Completion Certificate",
  ],
};

const CEHP_PROGRAM: MajorCurriculum = {
  id: "cehp",
  label: "Certified Ethical Hacking Professional (CEHP)",
  subtitle: "SYNCPedia Certified Ethical Hacking Professional (CEHP) — 3-Month Hands-on Ethical Hacking Program (2026)",
  duration: "Duration: 12 Weeks (144 Hours)",
  schedule: "Mode: Hybrid — learn online or offline",
  liveLabs: "Lab Hours: 80+",
  projectsCount: "Projects: 15+",
  capstone: "Capstone: Enterprise Security Assessment (Authorized Lab)",
  mode: "Mode: Hybrid — learn online or offline",
  level: "Level: Ethical Hacking Professional (CEHP)",
  prerequisites: "Prerequisites: Basic computer and networking familiarity recommended.",
  paymentSlug: "cybersecurity-ethical-hacking-pro-cehp",
  listPrice: "₹53,999",
  salePrice: "₹38,999",
  listPriceInr: 53999,
  salePriceInr: 38999,
  visualPhoto: "/assets/major-program-cyber-ethical-art.png",
  suggestedProgramName: "SYNCPedia Certified Ethical Hacking Professional (CEHP)",
  months: [
    {
      title: "Month 1 — Core Foundations",
      weeks: [
        {
          title: "Week 1 — Ethical Hacking Fundamentals",
          modules: [
            {
              title: "Topics",
              bullets: [
                "Cybersecurity Landscape",
                "Hacker Mindset vs Ethical Hacking",
                "White Hat, Red Team, Blue Team, Purple Team",
                "Security Domains",
                "Attack Surface",
                "Threat Modeling Basics",
                "Cyber Kill Chain",
                "MITRE ATT&CK Framework",
                "Responsible Disclosure",
                "Rules of Engagement",
                "Building a Home Lab",
              ],
            },
          ],
          labs: [
            "Install VirtualBox",
            "Install Kali Linux",
            "Install Ubuntu",
            "Build a Virtual Lab",
            "Configure NAT & Host-only Networks",
            "Snapshot Management",
          ],
        },
        {
          title: "Week 2 — Networking for Hackers",
          modules: [
            {
              title: "Topics",
              bullets: [
                "OSI Model",
                "TCP/IP Stack",
                "IPv4 & IPv6",
                "CIDR & Subnetting",
                "DNS",
                "DHCP",
                "ARP",
                "ICMP",
                "TCP",
                "UDP",
                "HTTP/HTTPS",
                "SSH",
                "FTP",
                "SMTP",
                "Routing",
                "VLAN Basics",
                "VPN Concepts",
                "Firewalls",
              ],
            },
          ],
          labs: [
            "Wireshark Packet Analysis",
            "DNS Resolution",
            "HTTP Request Analysis",
            "Traffic Capture",
            "Packet Filtering",
            "Network Mapping (Authorized Lab)",
          ],
        },
        {
          title: "Week 3 — Linux for Ethical Hackers",
          modules: [
            {
              title: "Topics",
              bullets: [
                "Linux File System",
                "Shell Navigation",
                "Permissions",
                "Users & Groups",
                "Process Management",
                "Services",
                "SSH",
                "Cron Jobs",
                "Bash Scripting",
                "Logs",
                "Package Management",
              ],
            },
          ],
          labs: ["Linux Hardening", "Bash Automation", "Log Analysis", "SSH Configuration"],
        },
        {
          title: "Week 4 — Python for Security Automation",
          modules: [
            {
              title: "Topics",
              bullets: [
                "Variables",
                "Loops",
                "Functions",
                "File Handling",
                "Requests",
                "JSON",
                "APIs",
                "Regular Expressions",
                "Exception Handling",
              ],
            },
          ],
          projects: [
            "Password Generator",
            "Log Parser",
            "File Integrity Checker",
            "HTTP Automation Script",
          ],
        },
      ],
    },
    {
      title: "Month 2 — Web & Application Security",
      weeks: [
        {
          title: "Week 5 — Web Technologies",
          modules: [
            {
              title: "Topics",
              bullets: [
                "HTML",
                "CSS",
                "JavaScript Basics",
                "DOM",
                "HTTP Methods",
                "Cookies",
                "Sessions",
                "Browser Security",
                "REST APIs",
                "JWT Basics",
              ],
            },
          ],
          projects: ["Build and understand a simple web application architecture."],
        },
        {
          title: "Week 6 — Web Application Security",
          modules: [
            {
              title: "Topics (OWASP Top 10)",
              bullets: [
                "Broken Access Control",
                "Cryptographic Failures",
                "Injection Concepts",
                "Insecure Design",
                "Security Misconfiguration",
                "Identification & Authentication Failures",
                "Software & Data Integrity Failures",
                "SSRF",
                "Logging & Monitoring",
              ],
            },
          ],
          labs: [
            "Students assess intentionally vulnerable web applications and document findings, focusing on understanding the issue and recommending mitigations.",
          ],
        },
        {
          title: "Week 7 — API Security",
          modules: [
            {
              title: "Topics",
              bullets: [
                "REST APIs",
                "Authentication",
                "Authorization",
                "JWT",
                "OAuth Concepts",
                "OpenID Connect Overview",
                "Rate Limiting",
                "API Security Best Practices",
                "OWASP API Top 10",
              ],
            },
          ],
          labs: [
            "API Testing",
            "JWT Inspection",
            "Authorization Checks",
            "API Documentation Review",
          ],
        },
        {
          title: "Week 8 — Reconnaissance & Vulnerability Assessment",
          modules: [
            {
              title: "Topics",
              bullets: [
                "Passive Reconnaissance",
                "Active Reconnaissance",
                "Asset Discovery",
                "Port Discovery Concepts",
                "Service Enumeration",
                "Vulnerability Assessment Methodology",
                "CVSS Basics",
                "Risk Prioritization",
              ],
            },
          ],
          labs: [
            "Perform reconnaissance and vulnerability assessments within authorized lab environments.",
          ],
        },
      ],
    },
    {
      title: "Month 3 — Enterprise Skills",
      weeks: [
        {
          title: "Week 9 — Active Directory & Enterprise Security",
          modules: [
            {
              title: "Topics",
              bullets: [
                "Windows Domains",
                "Active Directory Concepts",
                "Kerberos Overview",
                "LDAP Basics",
                "Group Policy",
                "Identity & Access Management",
                "Least Privilege",
                "Enterprise Architecture",
              ],
            },
          ],
          labs: [
            "Build a Small Domain",
            "User & Group Management",
            "Group Policy Practice",
          ],
        },
        {
          title: "Week 10 — Cloud & Container Security",
          modules: [
            {
              title: "Topics",
              bullets: [
                "AWS Fundamentals",
                "IAM",
                "Cloud Storage Security",
                "Shared Responsibility Model",
                "Docker Basics",
                "Container Security Concepts",
                "Secrets Management",
              ],
            },
          ],
          labs: [
            "IAM Policy Configuration",
            "Secure Cloud Storage",
            "Docker Security Basics",
          ],
        },
        {
          title: "Week 11 — Reporting & Professional Skills",
          modules: [
            {
              title: "Topics",
              bullets: [
                "Vulnerability Report Writing",
                "Executive Summary",
                "Technical Findings",
                "Risk Rating",
                "Evidence Collection",
                "Remediation Recommendations",
                "Client Communication",
                "Resume",
                "LinkedIn",
                "GitHub Portfolio",
                "Interview Preparation",
              ],
            },
          ],
          deliverables: [
            "Professional Security Report",
            "Portfolio Repository",
            "Resume",
            "LinkedIn Profile",
          ],
        },
        {
          title: "Week 12 — Capstone Project",
          bullets: [
            "Students work in teams to conduct a supervised security assessment in a controlled training environment.",
          ],
          deliverables: [
            "Scope Document",
            "Asset Inventory",
            "Security Findings",
            "Risk Ratings",
            "Mitigation Plan",
            "Professional Report",
            "Presentation",
          ],
        },
      ],
    },
  ],
  handsOnLabs: [
    "Virtual Lab Setup",
    "Network Traffic Analysis",
    "Linux Administration",
    "Bash Scripting",
    "Python Security Automation",
    "Web Application Security Labs",
    "API Security Labs",
    "Active Directory Labs",
    "Cloud Security Basics",
    "Docker Security",
    "Log Analysis",
    "Report Writing",
  ],
  handsOnProjects: [
    "Virtual Cyber Lab",
    "Network Traffic Analyzer",
    "Linux Hardening Guide",
    "Python Password Generator",
    "Log Analyzer",
    "File Integrity Monitor",
    "Web Application Security Review",
    "API Security Assessment",
    "Network Vulnerability Assessment",
    "Secure Docker Deployment",
    "Cloud IAM Review",
    "Active Directory Lab",
    "Security Audit Checklist",
    "Professional Vulnerability Report",
    "Final Enterprise Security Assessment",
  ],
  toolsCovered: [
    "Kali Linux",
    "Ubuntu",
    "VirtualBox",
    "Wireshark",
    "Burp Suite Community Edition",
    "OWASP ZAP",
    "Nmap",
    "Visual Studio Code",
    "Python",
    "Git & GitHub",
    "Docker",
  ],
  whatYouReceive: [
    "144 Hours of Live + Lab Training",
    "80+ Lab Hours",
    "15+ Portfolio Projects",
    "Enterprise Capstone Assessment",
    "Professional Vulnerability Report Practice",
    "Resume & LinkedIn Review",
    "CEHP Program Completion Certificate",
  ],
};

export const MAJOR_PROGRAMS: MajorProgram[] = [
  {
    slug: "cybersecurity-ethical-hacking-pro",
    title: "Cybersecurity & Ethical Hacking",
    shortTitle: "Cyber + Ethical Hacking Pro",
    field: "SECURITY",
    topic: "COMBO PROGRAM",
    tagline: "Two special programs — Foundation Level Cybersecurity Program and CEHP. Hybrid online or offline.",
    blurb:
      "Two Syncpedia special programs: Foundation Level Cybersecurity Program and Certified Ethical Hacking Professional (CEHP) — hybrid online or offline, taught by Rajesh Kumar, ex-Amazon.",
    overview:
      "SYNCPedia special programs on one page: Foundation Level Cybersecurity Program (₹35,999 / MRP ₹49,999) and Certified Ethical Hacking Professional — CEHP (₹38,999 / MRP ₹53,999). Both hybrid online or offline, 12 weeks / 144 hours.",
    learn: [
      "Foundation Level Cybersecurity Program or ethical hacking methodology",
      "Networking, Linux, and Python for security",
      "Web, API, and OWASP application security",
      "Recon, vulnerability assessment, and reporting",
      "Enterprise, cloud, and container security (CEHP)",
      "Hybrid learning — online or offline",
    ],
    outcomes: [
      "A portfolio of hands-on security projects",
      "Capstone security assessment with professional report",
      "Program completion certificate (Foundation or CEHP)",
      "Mentor feedback from an ex-Amazon security practitioner",
    ],
    level: "Foundation Level Cybersecurity Program + CEHP",
    duration: "3 Months",
    hours: "144 Hours",
    enrolled: "220+ Learners",
    listPrice: "₹53,999",
    salePrice: "₹35,999",
    listPriceInr: 53999,
    salePriceInr: 35999,
    hurryLabel: "Hurry offer",
    heroPhoto: "/assets/major-program-cyber-ethical-art.png",
    accent: "accent-green",
    instructor: {
      id: "rajesh-kumar",
      name: "Rajesh Kumar",
      role: "Cybersecurity & Ethical Hacking Mentor",
      company: "Ex-Amazon",
      bio: "Rajesh brings Amazon-scale security experience into Syncpedia labs — teaching learners how real teams defend systems and how ethical hackers find gaps safely. Sessions emphasise methodology, clear evidence, and career-ready reporting.",
      photo: "/assets/mentor-placeholder.png",
    },
    curricula: [FOUNDATION_PROGRAM, CEHP_PROGRAM],
    audience: [
      {
        title: "Students & career switchers",
        text: "Start with Foundation Level Cybersecurity Program, or go deeper with CEHP.",
      },
      {
        title: "IT & developers",
        text: "Add defence and ethical hacking depth without guessing what to study next.",
      },
      {
        title: "Aspiring ethical hackers",
        text: "Build authorized-lab experience and professional assessment reports.",
      },
    ],
    includes: [
      { label: "Programs", value: "Foundation · CEHP" },
      { label: "Format", value: "Hybrid · Online or Offline" },
      { label: "Duration", value: "12 Weeks" },
      { label: "Hours", value: "144 Hours" },
      { label: "Foundation Level Cybersecurity Program", value: "₹35,999 (MRP ₹49,999)" },
      { label: "CEHP", value: "₹38,999 (MRP ₹53,999)" },
      { label: "Mentor", value: "Rajesh Kumar · Ex-Amazon" },
      { label: "Certificate", value: "Program completion" },
    ],
  },
];

const BY_SLUG = Object.fromEntries(MAJOR_PROGRAMS.map((p) => [p.slug, p])) as Record<
  string,
  MajorProgram
>;

export function getMajorProgram(slug: string): MajorProgram | undefined {
  return BY_SLUG[slug];
}

export function isMajorProgramSlug(slug: string): boolean {
  return Boolean(BY_SLUG[slug]);
}

export function getMajorProgramStage(
  slug: string,
): { program: MajorProgram; initialCurriculumId: string; landOnDetail: boolean } | undefined {
  const base = BY_SLUG[slug];
  if (base) {
    const first = base.curricula[0]?.id;
    return first
      ? {
          program: base,
          initialCurriculumId: first,
          landOnDetail: true,
        }
      : undefined;
  }

  for (const p of MAJOR_PROGRAMS) {
    const match = p.curricula.find((c) => c.paymentSlug === slug);
    if (match) return { program: p, initialCurriculumId: match.id, landOnDetail: true };
  }

  return undefined;
}
