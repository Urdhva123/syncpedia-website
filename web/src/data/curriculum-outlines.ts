import { getCurriculumPdf, hasCurriculumPdf } from "./curricula";
import { getCourse } from "./courses";

export type CurriculumModule = {
  /** Week label, e.g. "01" */
  week?: string;
  title: string;
  body: string;
  /** Topics covered in this module */
  topics: string[];
  /** Practical / lab for this week */
  lab?: string;
};

function week(
  n: number,
  title: string,
  topics: string[],
  lab: string,
  body: string
): CurriculumModule {
  return {
    week: String(n).padStart(2, "0"),
    title,
    topics,
    lab,
    body,
  };
}

/**
 * Module outlines for PDF-backed courses — week-by-week detail taken from
 * Syncpedia curriculum booklets (Phase 01 Weeks 1–6 + Phase 02 Weeks 7–12).
 */
const PDF_OUTLINES: Record<string, CurriculumModule[]> = {
  "artificial-intelligence": [
    week(
      1,
      "Python for AI",
      ["Environment setup", "Jupyter notebooks", "Variables", "Loops", "Functions"],
      "Environment setup & first Python notebook",
      "Phase 01 · Build the Foundation — get productive in Python for AI work."
    ),
    week(
      2,
      "Real-World Python",
      ["Data structures", "File handling", "CSV", "JSON", "APIs"],
      "Build a small data-processing utility",
      "Work with real files and APIs the way industry teams do."
    ),
    week(
      3,
      "Data Analysis",
      ["NumPy", "Pandas", "DataFrames", "Cleaning", "Transformation"],
      "Clean and transform a real dataset",
      "Turn messy tables into analysis-ready data with NumPy and Pandas."
    ),
    week(
      4,
      "Visualization & Statistics",
      ["EDA", "Matplotlib", "Seaborn", "Variance", "Correlation", "Outliers"],
      "EDA insights report with charts",
      "Explore patterns visually and summarize data for decisions."
    ),
    week(
      5,
      "ML Foundations",
      ["Supervised learning", "Unsupervised learning", "Feature engineering", "Preprocessing"],
      "Prepare features for a first ML model",
      "Learn how machine learning problems are framed and prepared."
    ),
    week(
      6,
      "Regression Systems",
      ["Linear regression", "Multiple regression", "MAE", "MSE", "RMSE", "R²"],
      "Train and evaluate a regression model",
      "Build prediction systems and measure how well they perform."
    ),
    week(
      7,
      "Classification",
      ["Logistic regression", "Decision trees", "Precision", "Recall", "F1"],
      "Compare classifiers with precision & recall",
      "Phase 02 · Build Intelligent Systems — classify outcomes with confidence."
    ),
    week(
      8,
      "Advanced ML",
      ["Random Forest", "Bagging", "Boosting", "Cross validation", "Tuning"],
      "Tune an ensemble model end to end",
      "Level up models with ensembles, validation, and hyperparameter tuning."
    ),
    week(
      9,
      "Neural Networks",
      ["Neurons", "Layers", "Activation functions", "TensorFlow", "Keras"],
      "Build a small neural network in Keras",
      "Understand deep learning building blocks and train your first network."
    ),
    week(
      10,
      "Generative AI & LLMs",
      ["Prompt engineering", "AI APIs", "Embeddings", "Vector search", "RAG"],
      "Prototype a RAG / GenAI application",
      "Connect LLMs to real data with prompts, embeddings, and retrieval."
    ),
    week(
      11,
      "SQL & Business Intelligence",
      ["SQL queries", "Joins", "Power BI", "ETL", "DAX", "AI-assisted analytics"],
      "Build a BI dashboard from SQL data",
      "Query business data and present KPIs stakeholders can use."
    ),
    week(
      12,
      "Deployment & Capstone",
      ["Streamlit", "Gradio", "GitHub portfolio", "Final presentation"],
      "Ship capstone + present outcomes",
      "Deploy your work, polish the portfolio, and complete the industry capstone."
    ),
  ],

  "data-analysis": [
    week(
      1,
      "Python Foundations",
      ["Anaconda", "Jupyter", "Variables", "Data types"],
      "Setup environment & coding exercises",
      "Phase 01 · Data Analysis Foundations — start with a solid Python base."
    ),
    week(
      2,
      "Data Structures",
      ["Lists", "Tuples", "Dicts", "Loops", "Functions"],
      "Data processing program",
      "Process collections of data with clean, reusable Python."
    ),
    week(
      3,
      "File Handling",
      ["CSV", "Text files", "Directories"],
      "External data processing utility",
      "Read, write, and organize external datasets safely."
    ),
    week(
      4,
      "NumPy & Pandas",
      ["Arrays", "Series", "DataFrames", "Filtering"],
      "Real-world dataset analysis",
      "Analyse tabular data efficiently with NumPy and Pandas."
    ),
    week(
      5,
      "EDA & Visualization",
      ["Matplotlib", "Seaborn", "Data patterns"],
      "EDA insights report",
      "Find patterns and communicate them with clear visuals."
    ),
    week(
      6,
      "Statistics",
      ["Mean", "Median", "Variance", "IQR", "Outliers"],
      "Statistical analysis & outlier detection",
      "Use descriptive stats to support reliable decisions."
    ),
    week(
      7,
      "Data Preprocessing",
      ["Missing values", "Scaling", "Feature selection"],
      "Clean an ML-ready dataset",
      "Phase 02 · Machine Learning & BI — prepare data for modeling."
    ),
    week(
      8,
      "ML & Regression",
      ["Supervised learning", "Linear regression", "Metrics"],
      "Mini project: prediction system",
      "Build and evaluate regression models for business prediction."
    ),
    week(
      9,
      "Classification",
      ["Logistic regression", "Precision", "Recall", "F1"],
      "Mini project: classification system",
      "Classify outcomes and report metrics that matter."
    ),
    week(
      10,
      "Tree-Based Models",
      ["Decision trees", "Random Forest", "Bagging", "Boosting"],
      "Model comparison lab",
      "Compare tree ensembles and pick the right approach."
    ),
    week(
      11,
      "SQL for Analysis",
      ["SELECT", "Joins", "GROUP BY", "Aggregation"],
      "Business data queries",
      "Query relational data for analysis-ready extracts."
    ),
    week(
      12,
      "Power BI & BI",
      ["ETL", "DAX", "Dashboards", "KPIs"],
      "Interactive dashboard + capstone",
      "Ship a BI dashboard and complete the analytics capstone."
    ),
  ],

  "full-stack-web": [
    week(
      1,
      "Web Tech Intro",
      ["Architecture", "Client-server model"],
      "First webpage",
      "Phase 01 · Frontend Foundations — understand how the web fits together."
    ),
    week(
      2,
      "HTML5",
      ["Semantic markup", "Forms"],
      "Multi-section site",
      "Structure accessible, semantic pages with modern HTML."
    ),
    week(
      3,
      "CSS3",
      ["Flexbox", "Grid", "Media queries"],
      "Responsive layouts",
      "Build layouts that look sharp on every screen size."
    ),
    week(
      4,
      "Bootstrap",
      ["Components", "Grid system"],
      "Business landing page",
      "Ship polished UI faster with Bootstrap patterns."
    ),
    week(
      5,
      "JavaScript",
      ["Variables", "Functions", "Events"],
      "Interactive components",
      "Add behaviour and interactivity with core JavaScript."
    ),
    week(
      6,
      "Advanced JS + DOM",
      ["DOM", "ES6+", "Validation"],
      "Dynamic app",
      "Manipulate the page dynamically and validate user input."
    ),
    week(
      7,
      "React Basics",
      ["JSX", "Components", "Props", "State"],
      "React app setup",
      "Phase 02 · Full-Stack Development — start building with React."
    ),
    week(
      8,
      "Advanced React",
      ["Hooks", "Routing", "APIs"],
      "Multi-page app",
      "Wire routing and API data into production-style React apps."
    ),
    week(
      9,
      "Databases",
      ["MySQL", "MongoDB", "CRUD"],
      "DB + queries",
      "Design and query both relational and document data stores."
    ),
    week(
      10,
      "Node.js + Express",
      ["Server", "Routing", "REST APIs"],
      "CRUD API",
      "Build reliable REST backends with Node and Express."
    ),
    week(
      11,
      "Auth + Full-Stack",
      ["JWT", "bcrypt", "Protected routes"],
      "Login + auth flow",
      "Secure the full stack with authentication and protected routes."
    ),
    week(
      12,
      "Deploy",
      ["Git", "GitHub", "Production deploy"],
      "Live deployment + capstone",
      "Ship a live full-stack product and complete the capstone."
    ),
  ],

  "digital-marketing": [
    week(
      1,
      "Fundamentals",
      ["Funnel", "4Ps", "Channels"],
      "Persona & journey map",
      "Phase 01 · Foundations & Organic Growth — map how customers find and buy."
    ),
    week(
      2,
      "Branding",
      ["Identity", "WordPress"],
      "Brand framework",
      "Define a clear brand system and publish a simple presence."
    ),
    week(
      3,
      "SEO Basics",
      ["Keywords", "On-page SEO"],
      "Keyword map",
      "Find search demand and structure pages that can rank."
    ),
    week(
      4,
      "Advanced SEO",
      ["Technical SEO", "Local SEO", "Audit"],
      "SEO audit",
      "Audit sites for technical and local search opportunities."
    ),
    week(
      5,
      "Content",
      ["Copywriting", "AI tools"],
      "30-day content plan",
      "Plan and write content that attracts and converts."
    ),
    week(
      6,
      "Social Media",
      ["Instagram", "LinkedIn"],
      "Social calendar",
      "Build organic social systems that stay consistent."
    ),
    week(
      7,
      "Google Ads",
      ["Search", "Display", "Bidding"],
      "Search campaign",
      "Phase 02 · Performance Marketing — run paid search with control."
    ),
    week(
      8,
      "Meta Ads",
      ["Targeting", "Retargeting"],
      "Meta campaign",
      "Launch and optimise Meta acquisition campaigns."
    ),
    week(
      9,
      "Funnels",
      ["CRO", "ROAS", "A/B testing"],
      "Lead funnel",
      "Improve conversion with funnel design and testing."
    ),
    week(
      10,
      "Analytics",
      ["GA4", "KPIs", "UTMs"],
      "KPI dashboard",
      "Measure what matters and attribute traffic correctly."
    ),
    week(
      11,
      "Email & CRM",
      ["Sequences", "Automation"],
      "Email workflow",
      "Build nurture sequences that turn leads into customers."
    ),
    week(
      12,
      "Growth Strategy",
      ["Affiliate", "ORM", "Capstone"],
      "90-day growth plan",
      "Integrate channels into a growth plan and finish the capstone."
    ),
  ],

  "chatbot-development": [
    week(
      1,
      "Overview of Artificial Intelligence",
      [
        "Definition, goals & scope of AI",
        "Evolution: Symbolic → Statistical → Deep Learning → Generative → Agentic",
        "Branches of AI",
        "Narrow AI vs general intelligence",
        "AI development lifecycle",
        "Industry applications & future trends",
      ],
      "AI ecosystem mapping exercise",
      "Phase 01 · AI Foundations — see the full AI landscape before you build."
    ),
    week(
      2,
      "Intelligent Agents & Rational Decision Making",
      [
        "Agent definition & environments",
        "Rational agents",
        "Utility-based decisions",
        "Types of AI environments",
        "PEAS framework",
        "Agent architectures",
      ],
      "Design a PEAS-based intelligent agent",
      "Learn how agents sense, decide, and act in an environment."
    ),
    week(
      3,
      "Problem Solving & State Space Search",
      [
        "Problem formulation",
        "State space representation",
        "Tree search vs graph search",
        "BFS, DFS, UCS",
        "Depth-limited & iterative deepening",
      ],
      "Implement and compare search algorithms",
      "Solve problems by searching systematically through possibilities."
    ),
    week(
      4,
      "Informed & Adversarial Search",
      [
        "Heuristics & evaluation functions",
        "Greedy best-first & A*",
        "Heuristic design",
        "Minimax & alpha-beta pruning",
        "Multi-agent environments",
      ],
      "Build A* pathfinding + basic Minimax agent",
      "Use informed search and game-tree decisions."
    ),
    week(
      5,
      "Knowledge Representation & Automated Reasoning",
      [
        "Propositional & first-order logic",
        "Inference systems",
        "Forward / backward chaining",
        "Resolution",
        "Rule-based systems & knowledge graphs",
      ],
      "Build a rule-based reasoning system",
      "Represent knowledge so systems can reason about it."
    ),
    week(
      6,
      "Planning & Reasoning Under Uncertainty",
      [
        "Classical planning & STRIPS",
        "Planning vs search",
        "Hierarchical planning",
        "Probability in AI",
        "Bayesian reasoning",
      ],
      "Create a basic AI planning & decision model",
      "Plan actions and decide when the world is uncertain."
    ),
    week(
      7,
      "Probabilistic Models & Decision Systems",
      [
        "Bayesian & Markov networks",
        "Inference in graphical models",
        "Utility theory",
        "Markov decision processes",
        "Policies & value functions",
      ],
      "Design a probabilistic decision workflow",
      "Phase 02 · Generative & Agentic Intelligence — decisions under uncertainty."
    ),
    week(
      8,
      "Reinforcement Learning & Neural Networks",
      [
        "RL framework & Bellman equations",
        "Value / policy iteration",
        "Exploration vs exploitation",
        "Perceptron, activations, backpropagation",
        "Gradient descent",
      ],
      "Basic neural network + RL decision exercise",
      "Connect learning from rewards with neural network basics."
    ),
    week(
      9,
      "Deep Learning & Generative AI Foundations",
      [
        "CNN / RNN / LSTM overview",
        "Transformers introduction",
        "Representation learning",
        "Generative vs discriminative models",
        "Foundation models & self-supervised learning",
      ],
      "Architecture exploration & GenAI model comparison",
      "Move from classical ML into modern generative systems."
    ),
    week(
      10,
      "Transformers & Large Language Models",
      [
        "Attention & multi-head attention",
        "Encoder-decoder architecture",
        "Scaling laws & pretraining",
        "Fine-tuning, alignment & RLHF",
        "Emergent abilities",
      ],
      "LLM API integration + prompt engineering lab",
      "Work with LLMs the way product teams do."
    ),
    week(
      11,
      "Advanced Generative AI & Agentic AI",
      [
        "GANs, VAEs, diffusion models",
        "Multimodal models",
        "AI agents vs LLMs",
        "Tool usage & reasoning loops",
        "Planning & agent memory",
      ],
      "Build a tool-using AI agent",
      "Extend generation into agents that use tools and memory."
    ),
    week(
      12,
      "Agent Architectures & Autonomous AI Systems",
      [
        "ReAct & tree-based reasoning",
        "Multi-agent systems",
        "Planner-executor architecture",
        "Vector databases & long-horizon tasks",
        "Evaluation, scaling & optimisation",
      ],
      "Build & present an autonomous AI agent (capstone)",
      "Ship an autonomous agent system and present the capstone."
    ),
  ],
};

/** Sensible topic seeds when a course only has syllabus titles (no PDF booklet). */
function topicsForTitle(title: string): string[] {
  const t = title.toLowerCase();
  if (t.includes("python")) {
    return ["Syntax & tooling", "Core data structures", "Functions & modules", "Practice exercises"];
  }
  if (t.includes("sql") || t.includes("database") || t.includes("data")) {
    return ["Core concepts", "Hands-on practice", "Real dataset / case", "Review checkpoint"];
  }
  if (t.includes("react") || t.includes("frontend") || t.includes("ui") || t.includes("web")) {
    return ["UI foundations", "Component patterns", "Styling & layout", "Build exercise"];
  }
  if (t.includes("node") || t.includes("backend") || t.includes("api") || t.includes("auth")) {
    return ["Server basics", "API design", "Security habits", "Integration lab"];
  }
  if (t.includes("deploy") || t.includes("devops") || t.includes("cloud") || t.includes("ci")) {
    return ["Tooling setup", "Pipeline / workflow", "Monitoring basics", "Ship exercise"];
  }
  if (t.includes("test") || t.includes("qa") || t.includes("security") || t.includes("hack")) {
    return ["Core methods", "Tools & checklists", "Hands-on scenario", "Report / remediation"];
  }
  if (t.includes("design") || t.includes("figma") || t.includes("ux") || t.includes("brand")) {
    return ["Principles", "Process & critique", "Tool practice", "Portfolio piece"];
  }
  if (t.includes("marketing") || t.includes("seo") || t.includes("ads") || t.includes("content")) {
    return ["Strategy", "Execution playbook", "Measurement", "Campaign lab"];
  }
  if (t.includes("ml") || t.includes("ai") || t.includes("model") || t.includes("neural")) {
    return ["Concept overview", "Workflow steps", "Evaluation metrics", "Mini project"];
  }
  if (t.includes("capstone") || t.includes("project") || t.includes("portfolio")) {
    return ["Problem definition", "Build & iterate", "Demo / presentation", "Mentor review"];
  }
  if (t.includes("career") || t.includes("interview") || t.includes("studio")) {
    return ["Role mapping", "Portfolio polish", "Interview practice", "Next-step plan"];
  }
  return ["Concept overview", "Guided walkthrough", "Hands-on exercise", "Checkpoint review"];
}

function modulesFromTitles(titles: string[]): CurriculumModule[] {
  return titles.map((title, i) => ({
    week: String(i + 1).padStart(2, "0"),
    title,
    body: `Hands-on lessons and a guided exercise covering ${title.toLowerCase()}.`,
    topics: topicsForTitle(title),
    lab: `Practice lab: ${title}`,
  }));
}

/**
 * Syllabus shown on course detail pages.
 * PDF-backed courses use week-by-week outlines from Syncpedia curriculum PDFs;
 * other courses use the catalogue syllabus titles with generated topic detail.
 */
export function getCurriculumModules(slug: string): CurriculumModule[] {
  if (PDF_OUTLINES[slug]) return PDF_OUTLINES[slug];
  const course = getCourse(slug);
  if (course?.syllabus?.length) return modulesFromTitles(course.syllabus);
  return [];
}

export function curriculumMeta(slug: string) {
  const modules = getCurriculumModules(slug);
  const pdf = getCurriculumPdf(slug);
  return {
    modules,
    count: modules.length,
    hasPdf: hasCurriculumPdf(slug),
    pdfTitle: pdf?.title,
  };
}
