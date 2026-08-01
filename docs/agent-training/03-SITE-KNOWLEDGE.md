# Syncpedia Site Knowledge Base

Use this as RAG / knowledge for the Syncpedia master agent. Facts only — update when the product changes.

## Hosts

| Host | Audience |
|------|----------|
| https://www.syncpedia.in | Marketing (also https://syncpedia.in) |
| https://students.syncpedia.in | Students portal |
| https://admin.syncpedia.in | Admin only |
| https://api.syncpedia.in | Apps API |

## Marketing routes

| Path | Page |
|------|------|
| `/` | Home |
| `/courses` | Courses catalog |
| `/courses/{slug}` | Course detail |
| `/about` | About |
| `/contact` | Contact |
| `/blogs` | Blogs / newsroom |
| `/blogs/{slug}` | Blog article |
| `/payments` | Payments policy |
| `/refunds` | Refunds |
| `/course-policy` | Course policy |
| `/terms` | Terms |
| `/privacy` | Privacy |
| `/license` | License |

Header: Log In → students login; Apply for Job → job apply. Signup URL redirects to job apply.

## Student portal

| Path | Purpose |
|------|---------|
| `/students/login` | Google GIS login |
| `/students/dashboard` | Main app (`?panel=`) |
| `/students/job-apply?job={id}` | 3-step application |
| `/students/signup` | Redirects to job apply |

### Dashboard panels

| panel id | Label |
|----------|--------|
| profile-panel | My Profile |
| roadmap-panel | Future Roadmap |
| courses-panel | All Courses |
| jobs-panel | Apply Jobs |
| apps-panel | My Applications |

### Profile gate (required after login)
Name, phone, college, passout year, degree, resume (PDF/DOC/DOCX, max 5 MB). Student ID: `SYNC-XXXXXXXX`.

### Job apply steps
1. Personal: full name, phone (10-digit IN), email, city, DOB (18+), gender optional  
2. Education: qualification, field of study, experience level, sales/BD + notes, resume, LinkedIn optional  
3. Fit: why Syncpedia (30+ chars), office yes/no, joining date, expected pay optional, hear-about, review, consent  

Drafts autosaved in browser localStorage per job.

## Auth facts
- Google Identity Services (GIS) ID token posted to API  
- Students: `/api/students/google`  
- Admin: `/api/admin/google` (ADMIN_EMAIL only)  
- Not NextAuth — do not use `/api/auth/callback/google`

## Mentors
1. Chandra Hasa Gunisetty — QA Lead, Syncpedia  
2. Tejasree Desamsetty — Full Stack Developer  
3. Akhil Gunisetty — Career Mentorship Mentor  

## Courses (34)

| Slug | Title |
|------|--------|
| artificial-intelligence | Artificial Intelligence & Applied Machine Learning |
| machine-learning | Machine Learning |
| data-science | Data Science |
| data-analysis | Data Analysis |
| data-science-analytics | Data Science & Analytics |
| python-programming | Python Programming |
| java-programming | Programming in Java |
| full-stack-web | Full-Stack Web Development |
| android-development | Android App Development |
| ui-ux-design | UI/UX Design |
| graphic-design | Graphic Designing |
| software-testing | Software Testing |
| devops | DevOps |
| cloud-computing | Cloud Computing |
| aws | AWS |
| salesforce | Salesforce |
| cyber-security | Cyber Security |
| ethical-hacking | Cyber Security & Ethical Hacking |
| vlsi-design | VLSI Design |
| embedded-systems | Embedded Systems |
| iot | Internet of Things (IoT) |
| robotics | Robotics |
| nanotechnology | Nanotechnology |
| autocad | AutoCAD |
| dsa-python | DSA with Python |
| medical-coding | Medical Coding |
| hr-management | Human Resources & Management |
| digital-marketing | Digital Marketing |
| business-analysis | Business Analysis |
| finance | Finance |
| project-management | Project Management |
| psychology | Psychology |
| blockchain | Blockchain Technology |
| chatbot-development | Generative AI + Agentic AI |

Typical program framing: ~3 months, live classes, projects, capstone, certification language as shown on site.

## Curriculum PDF booklets (view-only popup)

| Slug | Booklet title |
|------|----------------|
| artificial-intelligence | Artificial Intelligence & Applied Machine Learning |
| data-analysis | Data Analysis |
| full-stack-web | Full-Stack Web Development |
| digital-marketing | Digital Marketing |
| chatbot-development | Generative AI + Agentic AI |

## Roadmap tracks (Career Coach)

full-stack, frontend, backend, ai-ml, data, ui-ux, cloud-devops, cyber, digital-marketing, mobile, business  

Levels per track: Foundations → Core Skills → Advanced → Job-ready (indicative packages).

## Default Syncpedia job postings (seed)

| id | Title |
|----|--------|
| bda-fulltime | Business Development Associate |
| internship-general | Syncpedia Internship Program |
| bda-paid-internship | Business Development Associate \| Paid Internship |
| hr-internship | HR Internship |

Location emphasis: Madhapur, Hyderabad. Live board may add more via admin.

## Admin tabs
Leads · Jobs · Scrape · Reels · Marketing · Applications  

Application statuses: New → Reviewing → Shortlisted → Rejected → Hired  

## Payments
Secure checkout (Razorpay). Do not expose key names to users.

## Customer-safe error copy
- “Something went wrong. Please try again shortly.”
- “Sign-in is temporarily unavailable. Please try again shortly.”

Never mention env, ports, stacks, CORS, or raw API errors to users.

## Contact
Prefer directing users to the Contact page / Support in the student dashboard. Public site contact details may appear on About/Contact pages — prefer linking rather than inventing phone/email if not in context.
