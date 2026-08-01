/* Syncpedia course catalogue - ESM for Next.js */
import { assertUniqueCourseMentorNames, getCourseMentor, MENTORS } from "./mentors";

assertUniqueCourseMentorNames();

export type Faculty = {
  id: string;
  name: string;
  role: string;
  photo: string;
  blurb: string;
};

export type Course = {
  slug: string;
  title: string;
  field: string;
  topic: string;
  price: string;
  level: string;
  lectures: string;
  duration: string;
  enrolled: string;
  blurb: string;
  overview: string;
  learn: string[];
  syllabus: string[];
  accent: string;
  author: string;
  authorRole: string;
  authorPhoto: string;
  authorId: string;
  photo: string;
  /** Flagship major — home banner + courses combo page. */
  isMajor?: boolean;
  /** Hidden from All Courses / marketing grids (redirects or payment-only). */
  catalogHidden?: boolean;
};

const accents = ["accent-orange", "accent-green", "accent-lime", "accent-blue"];

  /* Featured mentors kept for home Teachers section — courses use domain mentors. */
  const faculty = MENTORS.map((m) => ({
    id: m.id,
    name: m.name,
    role: m.role,
    photo: m.photo,
    blurb: m.blurb,
  }));

  const photos = [
    "/assets/login-team.jpg", "/assets/course-hero-collage.jpg", "/assets/person-course.jpg",
    "/assets/person-blue.jpg", "/assets/person-quality.jpg", "/assets/person-green.jpg",
    "/assets/person-hero.jpg"
  ];

  /* Custom course thumbnails provided for the catalog cards + detail heroes. */
  const thumbnails = {
    "artificial-intelligence": "/assets/courses/artificial-intelligence.png",
    "machine-learning": "/assets/courses/machine-learning.png",
    "data-science": "/assets/courses/data-science.png",
    "data-analysis": "/assets/courses/data-analysis.png",
    "data-science-analytics": "/assets/courses/data-science-analytics.png",
    "python-programming": "/assets/courses/python-programming.png",
    "java-programming": "/assets/courses/java-programming.png",
    "full-stack-web": "/assets/courses/full-stack-web.png",
    "android-development": "/assets/courses/android-development.png",
    "ui-ux-design": "/assets/courses/ui-ux-design.png",
    "graphic-design": "/assets/courses/graphic-design.png",
    "software-testing": "/assets/courses/software-testing.png",
    "devops": "/assets/courses/devops.png",
    "cloud-computing": "/assets/courses/cloud-computing.png",
    "aws": "/assets/courses/aws.png",
    "salesforce": "/assets/courses/salesforce.png",
    "cyber-security": "/assets/courses/cyber-security.png",
    "ethical-hacking": "/assets/courses/ethical-hacking.png",
    "cybersecurity-ethical-hacking-pro": "/assets/major-program-cyber-ethical-art.png",
    "cybersecurity-ethical-hacking-pro-foundation": "/assets/major-program-cyber-ethical-art.png",
    "cybersecurity-ethical-hacking-pro-cehp": "/assets/major-program-cyber-ethical-art.png",
    "vlsi-design": "/assets/courses/vlsi-design.png",
    "embedded-systems": "/assets/courses/embedded-systems.png",
    "iot": "/assets/courses/iot.png",
    "robotics": "/assets/courses/robotics.png",
    "nanotechnology": "/assets/courses/nanotechnology.png",
    "autocad": "/assets/courses/autocad.png",
    "dsa-python": "/assets/courses/dsa-python.png",
    "medical-coding": "/assets/courses/medical-coding.png",
    "hr-management": "/assets/courses/hr-management.png",
    "digital-marketing": "/assets/courses/digital-marketing.png",
    "business-analysis": "/assets/courses/business-analysis.png",
    "finance": "/assets/courses/finance.png",
    "project-management": "/assets/courses/project-management.png",
    "psychology": "/assets/courses/psychology.png",
    "blockchain": "/assets/courses/blockchain.png",
    "chatbot-development": "/assets/courses/chatbot-development.png"
  };

  const raw = [
    {
      slug: "artificial-intelligence",
      title: "Artificial Intelligence & Applied Machine Learning",
      field: "AI", topic: "APPLIED AI + ML",
      price: "$299", level: "Intermediate", lectures: "38 Lectures", duration: "10 Weeks", enrolled: "420+ Students",
      blurb: "Learn. Build. Apply. Deploy. — industry-oriented AI & applied ML.",
      overview: "A 3-month industry-oriented program: 12 weeks, 2–3 live classes per week, hands-on projects, an industry capstone, and professional certification. Build AI systems you can ship — from foundations through applied machine learning.",
      learn: ["AI & ML foundations for industry roles", "Learn → Build → Apply → Deploy workflow", "Hands-on projects every module", "Industry capstone with mentor review", "Career paths: AI/ML Engineer, Data Scientist, GenAI roles", "Professional certification on completion"],
      syllabus: ["Python for AI", "Real-World Python", "Data Analysis", "Visualization & Statistics", "ML Foundations", "Regression Systems", "Classification", "Advanced ML", "Neural Networks", "Generative AI & LLMs", "SQL & Business Intelligence", "Deployment & Capstone"]
    },
    {
      slug: "machine-learning",
      title: "Machine Learning",
      field: "AI", topic: "ML ENGINEERING",
      price: "$279", level: "Intermediate", lectures: "34 Lectures", duration: "9 Weeks", enrolled: "510+ Students",
      blurb: "Train models that learn from data and predict real outcomes.",
      overview: "Learn how machines find patterns in data and turn them into predictions. From regression to ensemble models and neural networks, you will build, evaluate, and tune real models using Python and scikit-learn.",
      learn: ["Supervised and unsupervised learning", "Regression, classification & clustering", "Feature engineering and model evaluation", "Decision trees, random forests & boosting", "Intro to neural networks", "Deploying models to production"],
      syllabus: ["ML Foundations & Workflow", "Data Preprocessing & Features", "Regression Models", "Classification Models", "Clustering & Dimensionality Reduction", "Ensemble Methods", "Neural Networks Intro", "Model Deployment Project"]
    },
    {
      slug: "data-science",
      title: "Data Science",
      field: "DATA", topic: "DATA SCIENCE",
      price: "$289", level: "Intermediate", lectures: "36 Lectures", duration: "10 Weeks", enrolled: "480+ Students",
      blurb: "Turn raw data into insight, models, and business decisions.",
      overview: "A complete data science journey covering Python, statistics, data wrangling, visualisation, and machine learning. You will work through real datasets to build a portfolio that proves you can deliver insight end to end.",
      learn: ["Python for data science", "Statistics and probability essentials", "Data cleaning and wrangling", "Exploratory data analysis & visualisation", "Building predictive models", "Communicating results to stakeholders"],
      syllabus: ["Python & Tools Setup", "Statistics for Data Science", "Data Wrangling with Pandas", "Exploratory Data Analysis", "Data Visualisation", "Machine Learning Basics", "Model Evaluation", "End-to-End Data Project"]
    },
    {
      slug: "data-analysis",
      title: "Data Analysis",
      field: "DATA", topic: "ANALYTICS · ML · BI",
      price: "$189", level: "Beginner", lectures: "28 Lectures", duration: "7 Weeks", enrolled: "620+ Students",
      blurb: "From raw data to business decisions — Python, SQL, ML & Power BI.",
      overview: "A 3-month professional program (12 weeks, 2–3 live classes/week). Path: Python → Data Analysis → Statistics → Machine Learning → SQL → Power BI. Hands-on labs with real datasets and an industry capstone.",
      learn: ["Python for analytics (Pandas, NumPy)", "Data analysis & statistics", "Machine learning for analysts", "SQL & ETL pipelines", "Power BI dashboards", "Career paths: Data Analyst, BI Analyst, ML Analyst, Power BI Developer"],
      syllabus: ["Python Foundations", "Data Structures", "File Handling", "NumPy & Pandas", "EDA & Visualization", "Statistics", "Data Preprocessing", "ML & Regression", "Classification", "Tree-Based Models", "SQL for Analysis", "Power BI & BI"]
    },
    {
      slug: "data-science-analytics",
      title: "Data Science & Analytics",
      field: "DATA", topic: "SCIENCE + ANALYTICS",
      price: "$319", level: "Advanced", lectures: "42 Lectures", duration: "12 Weeks", enrolled: "360+ Students",
      blurb: "The complete path from analytics fundamentals to predictive modelling.",
      overview: "A comprehensive track combining data analytics and data science. Start with analysis and visualisation, then advance into statistical modelling, machine learning, and deploying data products that create measurable impact.",
      learn: ["End-to-end analytics workflow", "SQL, Python & visualisation", "Statistical inference and testing", "Predictive machine learning models", "Big data tools overview", "Building a full data product"],
      syllabus: ["Analytics Foundations", "SQL & Data Wrangling", "Visualisation & BI Tools", "Statistical Modelling", "Machine Learning", "Time Series & Forecasting", "Big Data Overview", "Capstone Data Product"]
    },
    {
      slug: "python-programming",
      title: "Python Programming",
      field: "DEV", topic: "PYTHON",
      price: "$149", level: "Beginner", lectures: "30 Lectures", duration: "8 Weeks", enrolled: "900+ Students",
      blurb: "Master Python from basics to building real applications.",
      overview: "Start coding in one of the world's most popular languages. This course covers syntax, data structures, object-oriented programming, and practical projects like automation scripts and small apps.",
      learn: ["Python syntax and fundamentals", "Data structures and algorithms basics", "Functions and object-oriented programming", "File handling and modules", "Working with APIs and libraries", "Building real Python projects"],
      syllabus: ["Getting Started with Python", "Variables, Types & Operators", "Control Flow & Loops", "Functions & Modules", "Data Structures", "Object-Oriented Programming", "Files, APIs & Libraries", "Final Python Project"]
    },
    {
      slug: "java-programming",
      title: "Programming in Java",
      field: "DEV", topic: "JAVA",
      price: "$159", level: "Beginner", lectures: "32 Lectures", duration: "9 Weeks", enrolled: "540+ Students",
      blurb: "Learn Java and object-oriented programming from the ground up.",
      overview: "Build a strong foundation in Java, one of the most in-demand programming languages. Learn core syntax, object-oriented design, collections, and build console and small GUI applications.",
      learn: ["Java syntax and fundamentals", "Object-oriented programming principles", "Collections and generics", "Exception handling", "File I/O and multithreading basics", "Building Java applications"],
      syllabus: ["Introduction to Java", "Data Types & Control Flow", "Methods & Arrays", "Classes & Objects", "Inheritance & Polymorphism", "Collections Framework", "Exceptions & File I/O", "Java Project Build"]
    },
    {
      slug: "full-stack-web",
      title: "Full-Stack Web Development",
      field: "DEV", topic: "FRONTEND · REACT · BACKEND · DB · DEPLOY",
      price: "$329", level: "Intermediate", lectures: "48 Lectures", duration: "14 Weeks", enrolled: "700+ Students",
      blurb: "Don't just learn to code — build complete web applications.",
      overview: "A 3-month professional program (12 weeks, 2–3 live classes/week). Frontend + React + Backend + Databases + Deployment — from your first line of HTML to a live full-stack app.",
      learn: ["Frontend: HTML, CSS, JavaScript, React", "Backend: Node.js, Express, REST APIs", "Databases: MySQL, MongoDB, CRUD", "Deploy: Git, GitHub, live deployment", "Ship portfolio-ready full-stack projects", "Industry-style code reviews"],
      syllabus: ["Web Tech Intro", "HTML5", "CSS3", "Bootstrap", "JavaScript", "Advanced JS + DOM", "React Basics", "Advanced React", "Databases", "Node.js + Express", "Auth + Full-Stack", "Deploy"]
    },
    {
      slug: "android-development",
      title: "Android App Development",
      field: "DEV", topic: "MOBILE",
      price: "$259", level: "Intermediate", lectures: "34 Lectures", duration: "10 Weeks", enrolled: "410+ Students",
      blurb: "Design and publish native Android apps with Kotlin.",
      overview: "Learn to build modern Android applications using Kotlin and Jetpack. From UI layouts to data storage and publishing on the Play Store, you will ship a real app you can showcase.",
      learn: ["Kotlin programming basics", "Building Android UI with Jetpack", "Navigation and app architecture", "Local and remote data storage", "Working with APIs", "Publishing to the Play Store"],
      syllabus: ["Android & Kotlin Basics", "Layouts & UI Components", "Activities & Navigation", "Data & Storage", "Networking & APIs", "App Architecture (MVVM)", "Testing & Debugging", "Publish Your App"]
    },
    {
      slug: "ui-ux-design",
      title: "UI/UX Design",
      field: "DESIGN", topic: "PRODUCT DESIGN",
      price: "$199", level: "Beginner", lectures: "30 Lectures", duration: "8 Weeks", enrolled: "780+ Students",
      blurb: "Design intuitive, beautiful digital experiences users love.",
      overview: "Learn the full UI/UX process from research to polished interface. Master Figma, wireframing, prototyping, and design systems while building a portfolio of real product designs.",
      learn: ["UX research and user personas", "Wireframing and information architecture", "Visual and interface design", "Prototyping in Figma", "Design systems and components", "Usability testing"],
      syllabus: ["Foundations of UX", "User Research & Personas", "Wireframing & Flows", "Visual & UI Design", "Prototyping in Figma", "Design Systems", "Usability Testing", "Portfolio Project"]
    },
    {
      slug: "graphic-design",
      title: "Graphic Designing",
      field: "DESIGN", topic: "GRAPHICS",
      price: "$169", level: "Beginner", lectures: "28 Lectures", duration: "7 Weeks", enrolled: "650+ Students",
      blurb: "Create stunning visuals, branding, and marketing graphics.",
      overview: "Develop a designer's eye and the tools to match. Learn colour, typography, layout, and branding while creating logos, posters, and social media graphics using industry-standard software.",
      learn: ["Design principles and colour theory", "Typography and layout", "Logo and brand identity design", "Working with Photoshop & Illustrator", "Social media and marketing graphics", "Building a design portfolio"],
      syllabus: ["Design Principles", "Colour & Typography", "Tools: Photoshop & Illustrator", "Logo & Branding", "Layout & Composition", "Marketing Graphics", "Print & Digital Assets", "Design Portfolio"]
    },
    {
      slug: "software-testing",
      title: "Software Testing",
      field: "DEV", topic: "QA",
      price: "$179", level: "Beginner", lectures: "26 Lectures", duration: "7 Weeks", enrolled: "390+ Students",
      blurb: "Ensure software quality with manual and automated testing.",
      overview: "Learn how quality assurance works in modern teams. Cover manual testing, test case design, bug tracking, and automation with Selenium to launch a career in QA.",
      learn: ["Software testing fundamentals", "Writing test cases and plans", "Manual and exploratory testing", "Bug tracking and reporting", "Automation with Selenium", "API and performance testing basics"],
      syllabus: ["Testing Fundamentals", "SDLC & STLC", "Test Case Design", "Manual Testing", "Bug Tracking Tools", "Automation with Selenium", "API Testing Basics", "QA Project"]
    },
    {
      slug: "devops",
      title: "DevOps",
      field: "CLOUD", topic: "DEVOPS",
      price: "$289", level: "Advanced", lectures: "36 Lectures", duration: "10 Weeks", enrolled: "340+ Students",
      blurb: "Automate delivery with CI/CD, containers, and cloud tooling.",
      overview: "Bridge development and operations with modern DevOps practices. Learn Git, CI/CD pipelines, Docker, Kubernetes, and infrastructure as code to ship software faster and more reliably.",
      learn: ["Version control and Git workflows", "CI/CD pipeline design", "Containerisation with Docker", "Orchestration with Kubernetes", "Infrastructure as code", "Monitoring and logging"],
      syllabus: ["DevOps Culture & Git", "CI/CD Pipelines", "Docker & Containers", "Kubernetes Basics", "Infrastructure as Code", "Cloud Deployment", "Monitoring & Logging", "DevOps Capstone"]
    },
    {
      slug: "cloud-computing",
      title: "Cloud Computing",
      field: "CLOUD", topic: "CLOUD",
      price: "$249", level: "Intermediate", lectures: "32 Lectures", duration: "9 Weeks", enrolled: "460+ Students",
      blurb: "Design, deploy, and scale applications in the cloud.",
      overview: "Understand how the cloud powers modern software. Learn core cloud concepts, compute, storage, networking, and security across major providers, and deploy scalable applications.",
      learn: ["Cloud computing fundamentals", "Compute, storage and networking", "Cloud security basics", "Deploying scalable apps", "Cost management", "Multi-cloud concepts"],
      syllabus: ["Intro to Cloud Computing", "Compute & Virtual Machines", "Storage & Databases", "Networking in the Cloud", "Security & IAM", "Scaling & Load Balancing", "Cost Optimisation", "Cloud Deployment Project"]
    },
    {
      slug: "aws",
      title: "AWS",
      field: "CLOUD", topic: "AMAZON WEB SERVICES",
      price: "$269", level: "Intermediate", lectures: "34 Lectures", duration: "9 Weeks", enrolled: "520+ Students",
      blurb: "Master Amazon Web Services and prep for certification.",
      overview: "Get hands-on with the world's leading cloud platform. Learn EC2, S3, VPC, IAM, and serverless services while preparing for the AWS Certified Cloud Practitioner and Solutions Architect exams.",
      learn: ["AWS core services", "EC2, S3 and VPC", "IAM and security", "Serverless with Lambda", "Databases on AWS", "Certification exam prep"],
      syllabus: ["AWS Global Infrastructure", "Compute: EC2 & Lambda", "Storage: S3 & EBS", "Networking: VPC", "IAM & Security", "Databases: RDS & DynamoDB", "Monitoring & Cost", "Certification Prep"]
    },
    {
      slug: "salesforce",
      title: "Salesforce",
      field: "CLOUD", topic: "CRM",
      price: "$259", level: "Intermediate", lectures: "30 Lectures", duration: "8 Weeks", enrolled: "300+ Students",
      blurb: "Administer and customise the world's #1 CRM platform.",
      overview: "Launch a Salesforce career as an administrator or developer. Learn to configure objects, automate processes, build reports, and customise the platform for real business needs.",
      learn: ["Salesforce platform basics", "Objects, fields and relationships", "Process automation with Flow", "Reports and dashboards", "Security and access", "Intro to Apex development"],
      syllabus: ["Salesforce Fundamentals", "Data Model & Objects", "Automation & Flows", "Reports & Dashboards", "Security & Sharing", "Apex Programming Intro", "App Customisation", "Admin Certification Prep"]
    },
    {
      slug: "cyber-security",
      title: "Cyber Security",
      field: "SECURITY", topic: "SECURITY",
      price: "$279", level: "Intermediate", lectures: "34 Lectures", duration: "10 Weeks", enrolled: "430+ Students",
      blurb: "Defend systems, networks, and data from modern threats.",
      overview: "Learn to protect organisations from cyber attacks. Cover network security, cryptography, threat detection, and incident response with hands-on labs that build real defensive skills.",
      learn: ["Security fundamentals and threats", "Network and endpoint security", "Cryptography basics", "Threat detection and monitoring", "Incident response", "Security best practices"],
      syllabus: ["Security Foundations", "Networking & Protocols", "Cryptography Basics", "Threats & Vulnerabilities", "Network Defence", "Threat Detection & SIEM", "Incident Response", "Security Project"],
      catalogHidden: true,
    },
    {
      slug: "ethical-hacking",
      title: "Cyber Security & Ethical Hacking",
      field: "SECURITY", topic: "ETHICAL HACKING",
      price: "$319", level: "Advanced", lectures: "40 Lectures", duration: "12 Weeks", enrolled: "380+ Students",
      blurb: "Think like a hacker to find and fix vulnerabilities.",
      overview: "Go beyond defence and learn offensive security. Master penetration testing, reconnaissance, exploitation, and reporting using industry tools in safe, legal lab environments.",
      learn: ["Ethical hacking methodology", "Footprinting and reconnaissance", "Scanning and enumeration", "Exploitation and privilege escalation", "Web application attacks", "Penetration test reporting"],
      syllabus: ["Ethical Hacking Overview", "Footprinting & Recon", "Scanning & Enumeration", "System Hacking", "Web App Penetration Testing", "Wireless & Network Attacks", "Reporting & Remediation", "Pen-Test Capstone"],
      catalogHidden: true,
    },
    {
      slug: "cybersecurity-ethical-hacking-pro",
      title: "Cybersecurity & Ethical Hacking",
      field: "SECURITY", topic: "COMBO PROGRAM",
      price: "₹35,999/-", level: "Foundation + CEHP", lectures: "144 Hours", duration: "3 Months", enrolled: "220+ Learners",
      blurb: "Two special programs — Foundation Level Cybersecurity Program & CEHP · hybrid online or offline · taught by Rajesh Kumar, ex-Amazon.",
      overview: "Two Syncpedia special programs: Foundation Level Cybersecurity Program (₹35,999 / MRP ₹49,999) and CEHP ethical hacking (₹38,999 / MRP ₹53,999). Hybrid online or offline.",
      learn: ["Networking & OS foundations", "Python for security", "OWASP web & API security", "Ethical hacking methodology (CEHP)", "Hybrid online or offline", "Portfolio + interview prep"],
      syllabus: ["Foundation Level Cybersecurity Program", "CEHP", "12-week labs", "Capstone"],
      isMajor: true,
      accent: "accent-green",
    },
    {
      slug: "cybersecurity-ethical-hacking-pro-foundation",
      title: "Foundation Level Cybersecurity Program",
      field: "SECURITY",
      topic: "COMBO PROGRAM",
      price: "₹35,999/-",
      level: "Foundation Level Cybersecurity Program",
      lectures: "144 Hours",
      duration: "3 Months",
      enrolled: "220+ Learners",
      blurb: "SYNCPedia Foundation Level Cybersecurity Program · hybrid online or offline · taught by Rajesh Kumar, ex-Amazon.",
      overview: "Foundation Level Cybersecurity Program with 50+ live labs, 10+ projects, hybrid online or offline, ₹35,999 (MRP ₹49,999).",
      learn: ["Computer & networking fundamentals", "Linux/Windows hardening", "Python security toolkit", "Web & API security labs", "Hybrid online or offline"],
      syllabus: [
        "Month 1 — Foundations",
        "Month 2 — Web & Application Security",
        "Month 3 — Modern Security & Career Prep",
        "Capstone Project",
      ],
      isMajor: true,
      catalogHidden: true,
      accent: "accent-green",
    },
    {
      slug: "cybersecurity-ethical-hacking-pro-cehp",
      title: "Certified Ethical Hacking Professional (CEHP)",
      field: "SECURITY",
      topic: "COMBO PROGRAM",
      price: "₹38,999/-",
      level: "Ethical Hacking Professional (CEHP)",
      lectures: "144 Hours",
      duration: "3 Months",
      enrolled: "220+ Learners",
      blurb: "3-month hands-on ethical hacking · hybrid online or offline · taught by Rajesh Kumar, ex-Amazon.",
      overview: "SYNCPedia CEHP: 12 weeks, 144 hours, 80+ lab hours, 15+ projects, hybrid online or offline, ₹38,999 (MRP ₹53,999).",
      learn: ["Ethical hacking fundamentals", "Networking & Linux for hackers", "OWASP web & API security", "Recon & vulnerability assessment", "Hybrid online or offline"],
      syllabus: [
        "Month 1 — Core Foundations",
        "Month 2 — Web & Application Security",
        "Month 3 — Enterprise Skills",
        "Capstone Assessment",
      ],
      isMajor: true,
      catalogHidden: true,
      accent: "accent-green",
    },
    {
      slug: "vlsi-design",
      title: "VLSI Design",
      field: "HARDWARE", topic: "CHIP DESIGN",
      price: "$299", level: "Advanced", lectures: "32 Lectures", duration: "10 Weeks", enrolled: "210+ Students",
      blurb: "Design integrated circuits from RTL to physical layout.",
      overview: "Enter the world of semiconductor design. Learn digital design, Verilog, and the VLSI flow from RTL coding through synthesis to physical design of modern chips.",
      learn: ["Digital design fundamentals", "Verilog HDL coding", "RTL design and simulation", "Logic synthesis", "Physical design flow", "Timing and verification"],
      syllabus: ["Digital Design Basics", "Verilog HDL", "RTL Design", "Simulation & Verification", "Logic Synthesis", "Physical Design Flow", "Timing Analysis", "VLSI Project"]
    },
    {
      slug: "embedded-systems",
      title: "Embedded Systems",
      field: "HARDWARE", topic: "EMBEDDED",
      price: "$249", level: "Intermediate", lectures: "30 Lectures", duration: "9 Weeks", enrolled: "260+ Students",
      blurb: "Program microcontrollers that power smart devices.",
      overview: "Learn how software meets hardware in embedded systems. Program microcontrollers in C, interface sensors and actuators, and build real-time embedded applications.",
      learn: ["Embedded C programming", "Microcontroller architecture", "GPIO, timers and interrupts", "Sensor and actuator interfacing", "Serial communication protocols", "Real-time systems basics"],
      syllabus: ["Embedded Systems Intro", "Embedded C", "Microcontroller Architecture", "GPIO & Interrupts", "Timers & PWM", "Communication Protocols", "Sensor Interfacing", "Embedded Project"]
    },
    {
      slug: "iot",
      title: "Internet of Things (IoT)",
      field: "HARDWARE", topic: "IOT",
      price: "$259", level: "Intermediate", lectures: "30 Lectures", duration: "9 Weeks", enrolled: "340+ Students",
      blurb: "Connect devices and build smart, data-driven products.",
      overview: "Build connected products from sensor to cloud. Learn IoT architecture, microcontrollers, communication protocols, and cloud dashboards to create smart devices.",
      learn: ["IoT architecture and concepts", "Sensors and microcontrollers", "Connectivity: WiFi, BLE, MQTT", "Cloud integration", "Data dashboards", "IoT security basics"],
      syllabus: ["IoT Fundamentals", "Sensors & Microcontrollers", "Connectivity & Protocols", "MQTT & Messaging", "Cloud Platforms", "Dashboards & Analytics", "IoT Security", "Smart Device Project"]
    },
    {
      slug: "robotics",
      title: "Robotics",
      field: "HARDWARE", topic: "ROBOTICS",
      price: "$289", level: "Intermediate", lectures: "32 Lectures", duration: "10 Weeks", enrolled: "290+ Students",
      blurb: "Design, build, and program robots that sense and move.",
      overview: "Combine mechanics, electronics, and code to build robots. Learn kinematics, sensors, actuators, and control systems while programming robots to perceive and act.",
      learn: ["Robotics fundamentals", "Sensors and actuators", "Kinematics and motion", "Control systems basics", "Robot programming", "Intro to ROS"],
      syllabus: ["Intro to Robotics", "Sensors & Actuators", "Motors & Motion Control", "Kinematics", "Control Systems", "Robot Programming", "ROS Basics", "Robotics Project"]
    },
    {
      slug: "nanotechnology",
      title: "Nanotechnology",
      field: "SCIENCE", topic: "NANOTECH",
      price: "$269", level: "Advanced", lectures: "28 Lectures", duration: "9 Weeks", enrolled: "180+ Students",
      blurb: "Explore the science of engineering at the atomic scale.",
      overview: "Discover the emerging field of nanotechnology. Study nanomaterials, fabrication techniques, and applications across medicine, electronics, and energy.",
      learn: ["Nanoscience fundamentals", "Nanomaterials and properties", "Fabrication and characterisation", "Nanoelectronics", "Applications in medicine & energy", "Safety and ethics"],
      syllabus: ["Intro to Nanotechnology", "Nanomaterials", "Quantum Effects at Nanoscale", "Fabrication Techniques", "Characterisation Methods", "Nanoelectronics", "Applications & Case Studies", "Research Project"]
    },
    {
      slug: "autocad",
      title: "AutoCAD",
      field: "DESIGN", topic: "CAD",
      price: "$179", level: "Beginner", lectures: "26 Lectures", duration: "7 Weeks", enrolled: "400+ Students",
      blurb: "Create precise 2D and 3D technical drawings and models.",
      overview: "Master AutoCAD, the industry standard for design and drafting. Learn to create accurate 2D drawings and 3D models used in engineering, architecture, and manufacturing.",
      learn: ["AutoCAD interface and setup", "2D drawing and editing", "Layers, dimensions and annotations", "Blocks and templates", "3D modelling basics", "Printing and plotting"],
      syllabus: ["AutoCAD Basics", "Drawing Tools", "Editing & Modifying", "Layers & Properties", "Dimensioning & Text", "Blocks & Templates", "Intro to 3D Modelling", "CAD Project"]
    },
    {
      slug: "dsa-python",
      title: "DSA with Python",
      field: "DEV", topic: "ALGORITHMS",
      price: "$199", level: "Intermediate", lectures: "34 Lectures", duration: "10 Weeks", enrolled: "680+ Students",
      blurb: "Ace coding interviews with data structures and algorithms.",
      overview: "Build strong problem-solving skills with data structures and algorithms in Python. Practise patterns and problems that appear in top tech interviews.",
      learn: ["Time and space complexity", "Arrays, strings and hashing", "Linked lists, stacks and queues", "Trees and graphs", "Sorting and searching", "Dynamic programming & interview patterns"],
      syllabus: ["Complexity Analysis", "Arrays & Strings", "Hashing", "Linked Lists, Stacks & Queues", "Recursion & Backtracking", "Trees & Graphs", "Sorting & Searching", "Dynamic Programming"]
    },
    {
      slug: "medical-coding",
      title: "Medical Coding",
      field: "BUSINESS", topic: "HEALTHCARE",
      price: "$219", level: "Beginner", lectures: "28 Lectures", duration: "8 Weeks", enrolled: "350+ Students",
      blurb: "Translate healthcare records into standardised codes.",
      overview: "Start a healthcare career in medical coding. Learn anatomy basics, ICD-10, CPT, and HCPCS coding systems, and the compliance rules that keep billing accurate.",
      learn: ["Medical terminology and anatomy", "ICD-10-CM diagnosis coding", "CPT procedure coding", "HCPCS coding", "Compliance and documentation", "Coding for reimbursement"],
      syllabus: ["Healthcare & Terminology", "Anatomy Basics", "ICD-10-CM Coding", "CPT Coding", "HCPCS Coding", "Compliance & Ethics", "Billing & Reimbursement", "Coding Practice Set"]
    },
    {
      slug: "hr-management",
      title: "Human Resources & Management",
      field: "BUSINESS", topic: "HR",
      price: "$189", level: "Beginner", lectures: "26 Lectures", duration: "7 Weeks", enrolled: "420+ Students",
      blurb: "Lead people, hiring, and culture in modern organisations.",
      overview: "Learn the essentials of human resource management. Cover recruitment, onboarding, performance, employee relations, and people analytics to build effective teams.",
      learn: ["HR fundamentals and functions", "Recruitment and selection", "Onboarding and training", "Performance management", "Employee relations and law basics", "People analytics"],
      syllabus: ["Intro to HRM", "Recruitment & Selection", "Onboarding & Training", "Performance Management", "Compensation & Benefits", "Employee Relations", "HR Analytics", "HR Case Study"]
    },
    {
      slug: "digital-marketing",
      title: "Digital Marketing",
      field: "MARKETING", topic: "PERFORMANCE · SEO · SOCIAL · ANALYTICS",
      price: "$199", level: "Beginner", lectures: "32 Lectures", duration: "8 Weeks", enrolled: "820+ Students",
      blurb: "Don't just learn marketing — generate attention, leads & growth.",
      overview: "A 3-month professional program (12 weeks, 2–3 live classes/week) with campaign labs and an industry capstone. Path: Strategy → Brand → Content → SEO → Paid Ads → Social → Analytics → Growth.",
      learn: ["Performance marketing foundations", "Brand & content systems", "SEO that ranks and converts", "Paid ads that scale", "Social media growth loops", "Analytics for measurable growth"],
      syllabus: ["Fundamentals", "Branding", "SEO Basics", "Advanced SEO", "Content", "Social Media", "Google Ads", "Meta Ads", "Funnels", "Analytics", "Email & CRM", "Growth Strategy"]
    },
    {
      slug: "business-analysis",
      title: "Business Analysis",
      field: "BUSINESS", topic: "ANALYSIS",
      price: "$229", level: "Intermediate", lectures: "30 Lectures", duration: "9 Weeks", enrolled: "310+ Students",
      blurb: "Bridge business needs and solutions with clear analysis.",
      overview: "Become the link between stakeholders and delivery teams. Learn requirements gathering, process modelling, documentation, and stakeholder management to deliver the right solutions.",
      learn: ["Business analysis fundamentals", "Requirements elicitation", "Process modelling (BPMN)", "Documentation and use cases", "Stakeholder management", "Agile business analysis"],
      syllabus: ["Intro to Business Analysis", "Requirements Gathering", "Process Modelling", "Documentation & Use Cases", "Data & Decision Analysis", "Stakeholder Management", "Agile & Scrum for BA", "BA Case Project"]
    },
    {
      slug: "finance",
      title: "Finance",
      field: "BUSINESS", topic: "FINANCE",
      price: "$239", level: "Beginner", lectures: "30 Lectures", duration: "9 Weeks", enrolled: "480+ Students",
      blurb: "Understand accounting, investing, and financial decisions.",
      overview: "Build financial literacy and analysis skills. Cover accounting basics, financial statements, valuation, and investment fundamentals used in business and personal finance.",
      learn: ["Financial accounting basics", "Reading financial statements", "Budgeting and forecasting", "Time value of money", "Valuation fundamentals", "Investment and risk basics"],
      syllabus: ["Foundations of Finance", "Accounting Basics", "Financial Statements", "Budgeting & Forecasting", "Time Value of Money", "Valuation Methods", "Investments & Risk", "Finance Case Study"]
    },
    {
      slug: "project-management",
      title: "Project Management",
      field: "BUSINESS", topic: "PM",
      price: "$219", level: "Beginner", lectures: "28 Lectures", duration: "8 Weeks", enrolled: "560+ Students",
      blurb: "Plan, lead, and deliver projects on time and on budget.",
      overview: "Learn to manage projects from initiation to closure. Cover planning, scheduling, risk, budgets, and both waterfall and Agile methods while preparing for PMP/CAPM concepts.",
      learn: ["Project management lifecycle", "Scope, schedule and budget", "Risk and stakeholder management", "Agile and Scrum", "Tools like Gantt and Kanban", "PMP/CAPM concepts"],
      syllabus: ["PM Foundations", "Project Initiation", "Planning & Scheduling", "Budget & Resources", "Risk Management", "Agile & Scrum", "Monitoring & Closing", "PM Simulation Project"]
    },
    {
      slug: "psychology",
      title: "Psychology",
      field: "SCIENCE", topic: "PSYCHOLOGY",
      price: "$179", level: "Beginner", lectures: "28 Lectures", duration: "8 Weeks", enrolled: "610+ Students",
      blurb: "Understand the mind, behaviour, and human motivation.",
      overview: "Explore how people think, feel, and behave. This course introduces the major branches of psychology, from cognition and development to social and clinical perspectives.",
      learn: ["Foundations of psychology", "Biological basis of behaviour", "Cognition, memory and learning", "Human development", "Social and personality psychology", "Intro to clinical psychology"],
      syllabus: ["Intro to Psychology", "Biological Psychology", "Sensation & Perception", "Learning & Memory", "Cognition & Intelligence", "Developmental Psychology", "Social Psychology", "Clinical & Applied Psychology"]
    },
    {
      slug: "blockchain",
      title: "Blockchain Technology",
      field: "DEV", topic: "BLOCKCHAIN",
      price: "$269", level: "Intermediate", lectures: "32 Lectures", duration: "9 Weeks", enrolled: "340+ Students",
      blurb: "Learn distributed ledgers, smart contracts, and decentralized apps.",
      overview: "Understand how blockchain works under the hood, then build practical skills across cryptography basics, consensus, smart contracts, and real-world use cases from finance to supply chain.",
      learn: ["Blockchain fundamentals and cryptography", "Consensus mechanisms", "Smart contracts and dApps", "Wallets, tokens, and transactions", "Security and best practices", "Building a mini blockchain project"],
      syllabus: ["Intro to Blockchain", "Cryptography Basics", "Consensus & Networks", "Smart Contracts", "Tokens & Wallets", "dApp Development", "Security & Auditing", "Capstone Project"]
    },
    {
      slug: "chatbot-development",
      title: "Generative AI + Agentic AI",
      field: "AI", topic: "GENERATIVE · AGENTIC",
      price: "$229", level: "Intermediate", lectures: "30 Lectures", duration: "8 Weeks", enrolled: "390+ Students",
      blurb: "From AI foundations to LLMs and agentic systems you can ship.",
      overview: "Program Curriculum 2026 Edition — 3-month professional program (12 weeks, 2–3 classes/week). Path: AI Foundations → Intelligent Systems → Machine Intelligence → Generative AI → LLMs → Agentic AI. Instructor-led labs plus an industry capstone.",
      learn: ["AI foundations for modern builders", "Generative AI systems & prompting", "Large language models in practice", "Agentic AI workflows", "Ship assistants and automation agents", "Roles: AI Engineer, GenAI Engineer, LLM Developer, Agentic AI Developer"],
      syllabus: ["Overview of Artificial Intelligence", "Intelligent Agents & Rational Decision Making", "Problem Solving & State Space Search", "Informed & Adversarial Search", "Knowledge Representation & Automated Reasoning", "Planning & Reasoning Under Uncertainty", "Probabilistic Models & Decision Systems", "Reinforcement Learning & Neural Networks", "Deep Learning & Generative AI Foundations", "Transformers & Large Language Models", "Advanced Generative AI & Agentic AI", "Agent Architectures & Autonomous AI Systems"]
    }
  ];

  // Single selling price for every course.
  const SELLING_PRICE = "₹16,000/-";
  const COURSE_DURATION = "3 Months";
  const HOUR_OPTIONS = [
    "30 Hours+",
    "32 Hours+",
    "34 Hours+",
    "36 Hours+",
    "38 Hours+",
    "40 Hours+",
    "42 Hours+",
    "45 Hours+",
  ];

  const courses = raw.map((c: Record<string, unknown>, i: number) => {
    const field = String(c.field || "");
    const slug = String(c.slug || "");
    const isMajor = Boolean(c.isMajor);
    const catalogHidden = Boolean(c.catalogHidden);
    const isCyberCombo =
      slug === "cybersecurity-ethical-hacking-pro" ||
      slug === "cybersecurity-ethical-hacking-pro-foundation" ||
      slug === "cybersecurity-ethical-hacking-pro-cehp";
    const assigned = getCourseMentor(slug);
    const mentor = assigned
      ? {
          name: assigned.name,
          role: assigned.role,
          photo: assigned.photo,
          id: assigned.id,
        }
      : { name: "", role: "", photo: "", id: "" };
    const base = {
      ...c,
      slug,
      title: String(c.title || ""),
      field,
      topic: String(c.topic || ""),
      blurb: String(c.blurb || ""),
      price: isMajor ? String(c.price || SELLING_PRICE) : SELLING_PRICE,
      duration: isMajor ? String(c.duration || COURSE_DURATION) : COURSE_DURATION,
      lectures: isMajor
        ? String(c.lectures || HOUR_OPTIONS[i % HOUR_OPTIONS.length])
        : HOUR_OPTIONS[i % HOUR_OPTIONS.length],
      level: String(c.level || ""),
      enrolled: String(c.enrolled || ""),
      accent: String(c.accent || accents[i % accents.length]),
      author: mentor.name,
      authorRole: mentor.role,
      authorPhoto: mentor.photo,
      authorId: mentor.id,
      photo: String(c.photo || (thumbnails as Record<string, string>)[slug] || photos[i % photos.length]),
      isMajor,
      catalogHidden,
    };
    if (isCyberCombo) {
      return {
        ...base,
        price: slug === "cybersecurity-ethical-hacking-pro-cehp" ? "₹38,999/-" : "₹35,999/-",
      };
    }
    return base;
  });

  const bySlug: Record<string, (typeof courses)[number]> = {};
  courses.forEach((c) => { bySlug[c.slug] = c; });

  
export const FACULTY = faculty as Faculty[];
export const COURSES = courses as Course[];
export const COURSES_BY_SLUG = bySlug as Record<string, Course>;

export function getCourse(slug: string): Course | undefined {
  return COURSES_BY_SLUG[slug];
}

/** Courses shown in marketing grids + student All courses. */
export function listCatalogCourses(): Course[] {
  const visible = COURSES.filter((c) => !c.catalogHidden);
  const major = visible.filter((c) => c.isMajor);
  const rest = visible.filter((c) => !c.isMajor);
  return [...major, ...rest];
}

export function courseFields(): string[] {
  return Array.from(new Set(listCatalogCourses().map((c) => c.field)));
}

export function relatedCourses(slug: string, limit = 4): Course[] {
  const current = getCourse(slug);
  const pool = listCatalogCourses().filter((c) => !c.isMajor);
  if (!current) return pool.slice(0, limit);
  const same = pool.filter((c) => c.slug !== slug && c.field === current.field);
  const rest = pool.filter((c) => c.slug !== slug && c.field !== current.field);
  return [...same, ...rest].slice(0, limit);
}
