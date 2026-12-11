/* =========================================================
   LearnHQ course details page behaviour
   - Picks the course from ?course=<slug> (default: JavaScript Mastery)
   - Renders hero, preview clips, curriculum, instructor, sidebar, reviews
   - Curriculum accordion, Expand all, Show More
   - Wishlist / cart (saved in localStorage), share links, copy link
   - Reviews: filters, search, sort, write a review (same as landing)
   - Shared header/footer behaviour (mobile nav, newsletter, settings)
   ========================================================= */
(function () {
  "use strict";

  /* ---------- Helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const escapeHTML = (str) =>
    String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  function highlight(text, query) {
    const safe = escapeHTML(text);
    const q = query.trim();
    if (!q) return safe;
    const re = new RegExp("(" + escapeRegExp(escapeHTML(q)) + ")", "gi");
    return safe.replace(re, "<mark>$1</mark>");
  }

  const naira = (n) => "₦" + n.toLocaleString("en-NG");
  const num = (n) => n.toLocaleString("en-US");
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const fmtDate = (iso) =>
    new Date(iso + "T00:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const icon = (id) => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
  const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");

  /** 74 -> "1h 14min", 54 -> "54min", 60 -> "1h" */
  function fmtMinutes(total) {
    const h = Math.floor(total / 60);
    const m = total % 60;
    if (!h) return `${m}min`;
    return m ? `${h}h ${m}min` : `${h}h`;
  }

  /** Must match slugify() in landing/script.js so card links resolve. */
  const slugify = (title) =>
    title.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, " ").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");

  let toastTimer;
  function toast(message) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
  }

  const readList = (key) => {
    try { const v = JSON.parse(localStorage.getItem(key)); return Array.isArray(v) ? v : []; } catch (_) { return []; }
  };
  const writeList = (key, list) => { try { localStorage.setItem(key, JSON.stringify(list)); } catch (_) { /* storage unavailable */ } };

  /* =========================================================
     DATA
     ========================================================= */
  // Same list as landing/script.js (keep both in sync).
  // [title, author, tab, extra tags, rating, ratings, price, oldPrice, badge, trending]
  const RAW_COURSES = [
    ["AI Coder: Complete Claude Code & Coding Agents Course", "Tunde Bakare, Ada Okafor", "ai", "AI coding agents LLM vibe coding", 4.5, 2367, 8900, 24900, "Best Seller", true],
    ["Generative AI for Everyone: From Prompts to Products", "Chiamaka Eze", "ai", "AI LLM prompt engineering", 4.7, 5120, 9900, 29900, "Best Seller", true],
    ["Machine Learning A–Z: Build Real Models with Python", "Ibrahim Musa", "ai", "AI machine learning python data science", 4.6, 8740, 12500, 34900, "Highest Rated", false],
    ["Build LLM Apps with RAG, Embeddings and Vector Search", "Funke Adeyemi", "ai", "AI LLM RAG python", 4.8, 1932, 11900, 32900, "New", false],
    ["Computer Vision Bootcamp: Images, Video and Deep Learning", "Emeka Nwosu", "ai", "AI deep learning python", 4.4, 1288, 10500, 27900, "Best Seller", false],
    ["Prompt Engineering Masterclass for Professionals", "Zainab Bello", "ai", "AI LLM prompts productivity", 4.5, 3410, 7500, 19900, "Best Seller", false],

    ["Python for Absolute Beginners: Zero to Confident Coder", "Segun Ajayi", "python", "python programming beginner", 4.7, 12054, 7900, 22900, "Best Seller", true],
    ["Data Analysis with Python, Pandas and NumPy", "Ngozi Uche", "python", "python data science analytics", 4.6, 4590, 9500, 26900, "Highest Rated", false],
    ["Automate Everyday Tasks with Python Scripts", "Kelechi Obi", "python", "python automation", 4.5, 2210, 6900, 18900, "Best Seller", false],
    ["Django & FastAPI: Build Production Web APIs", "Halima Sani", "python", "python backend web development API", 4.6, 1874, 11500, 30900, "New", false],
    ["Python Data Visualisation: Matplotlib to Dashboards", "Tolu Adebayo", "python", "python data science charts", 4.4, 980, 8500, 21900, "Best Seller", false],
    ["Python OOP and Clean Code Patterns", "Obinna Chukwu", "python", "python programming", 4.5, 1543, 8900, 23900, "Highest Rated", false],

    ["Microsoft Excel: From Beginner to Advanced", "Bisi Akande", "excel", "excel spreadsheets office", 4.7, 15670, 6500, 19900, "Best Seller", true],
    ["Excel Formulas & Functions Masterclass", "Yusuf Danjuma", "excel", "excel formulas", 4.6, 6320, 5900, 16900, "Best Seller", false],
    ["Financial Modelling and Valuation in Excel", "Ifeoma Okeke", "excel", "excel finance business", 4.8, 2875, 12900, 34900, "Highest Rated", false],
    ["Power Query & Power Pivot for Data Analysis", "Adamu Garba", "excel", "excel data analytics power bi", 4.5, 1690, 9900, 25900, "New", false],
    ["Excel Dashboards and Data Visualisation", "Temitope Ojo", "excel", "excel dashboards charts", 4.6, 2140, 8500, 22900, "Best Seller", false],
    ["Excel VBA & Macros: Automate Your Workbooks", "Chinedu Eze", "excel", "excel vba automation", 4.4, 1320, 9500, 24900, "Best Seller", false],

    ["Digital Marketing Masterclass: 20 Courses in 1", "Folake Ogunleye", "marketing", "marketing social media SEO", 4.6, 9870, 8900, 27900, "Best Seller", true],
    ["SEO 2026: Rank Higher on Google and AI Search", "Abubakar Lawal", "marketing", "marketing SEO", 4.5, 3540, 7900, 21900, "Best Seller", false],
    ["Social Media Marketing for Small Businesses", "Amaka Nnaji", "marketing", "marketing social media business", 4.7, 2860, 6900, 18900, "Highest Rated", false],
    ["Google Ads & Meta Ads: Paid Growth Playbook", "Uche Okafor", "marketing", "marketing ads advertising", 4.4, 1740, 9900, 26900, "New", false],
    ["Content Marketing and Copywriting That Converts", "Rukayat Hassan", "marketing", "marketing writing content", 4.6, 2130, 7500, 20900, "Best Seller", false],
    ["Email Marketing and Automation Essentials", "Victor Eze", "marketing", "marketing email automation", 4.5, 1210, 6500, 17900, "Best Seller", false],

    ["Agentic AI: Build Autonomous Agents with Tools and Memory", "Ada Okafor", "agentic", "agentic AI agents LLM vibe coding", 4.8, 3120, 12900, 34900, "Best Seller", true],
    ["Vibe Coding: Ship Full-Stack Apps with AI Pair Programmers", "Tunde Bakare", "agentic", "vibe coding AI JavaScript Next.js", 4.6, 2450, 9900, 27900, "New", true],
    ["Multi-Agent Systems: Orchestration and Workflows", "Kemi Alabi", "agentic", "agentic AI agents LLM", 4.5, 1180, 11900, 31900, "Highest Rated", false],
    ["Model Context Protocol (MCP) for Developers", "Musa Abdullahi", "agentic", "agentic AI LLM MCP Node.js", 4.7, 960, 10900, 28900, "New", false],
    ["AI Agents for Business Automation", "Ebere Nwankwo", "agentic", "agentic AI automation business", 4.4, 1430, 8900, 23900, "Best Seller", false],
    ["Evaluating and Testing LLM Agents", "Damilola Ade", "agentic", "agentic AI LLM testing", 4.6, 720, 9500, 25900, "New", false],

    ["AWS Certified Cloud Practitioner: Full Prep Course", "Gbenga Oladipo", "aws", "aws cloud certification devops", 4.7, 11240, 9900, 29900, "Best Seller", true],
    ["AWS Solutions Architect Associate", "Hauwa Yakubu", "aws", "aws cloud architecture certification", 4.8, 7650, 12900, 34900, "Highest Rated", false],
    ["Serverless Apps on AWS with Lambda and Node.js", "Kunle Adewale", "aws", "aws serverless Node.js JavaScript", 4.5, 1980, 10500, 27900, "Best Seller", false],
    ["Deploy Next.js Apps on AWS: CI/CD to Production", "Nkechi Obi", "aws", "aws Next.js JavaScript devops", 4.6, 1320, 9900, 26900, "New", false],
    ["Docker, Kubernetes and EKS for Beginners", "Femi Odu", "aws", "aws devops cloud", 4.5, 2540, 11500, 30900, "Best Seller", false],
    ["Node.js Backend Development on AWS", "Aisha Mohammed", "aws", "aws Node.js JavaScript backend", 4.4, 1410, 8900, 23900, "Best Seller", false],
  ];

  // One-line summaries, in the same order as RAW_COURSES.
  const SUMMARIES = [
    "Use Claude Code and other coding agents to plan, write, test and ship real software faster, without losing control of your code.",
    "Understand how generative AI works and turn simple prompts into useful tools and products, with no coding background needed.",
    "Learn machine learning step by step and build real models in Python, from linear regression to neural networks.",
    "Build LLM apps that answer from your own documents using retrieval, embeddings and vector search.",
    "Teach computers to understand images and video with practical deep learning projects you can run yourself.",
    "Write prompts that get reliable, high-quality results at work, from emails and reports to analysis and planning.",

    "Learn to code from scratch with Python. Short lessons, friendly explanations and projects that build real confidence.",
    "Clean, explore and analyse real datasets with Pandas and NumPy, and turn numbers into clear answers.",
    "Save hours every week by automating files, spreadsheets, emails and web tasks with simple Python scripts.",
    "Design, build and deploy fast, secure web APIs with Django and FastAPI, ready for production traffic.",
    "Turn data into clear, beautiful charts and interactive dashboards with Matplotlib, Seaborn and Plotly.",
    "Write Python that is easy to read, test and grow, using object-oriented design and clean code patterns.",

    "Go from your first cell to advanced analysis with practical Excel skills employers look for.",
    "Master the formulas and functions that matter, from SUMIFS and XLOOKUP to dynamic arrays.",
    "Build professional financial models and value companies in Excel, the way analysts do on the job.",
    "Clean, combine and model large datasets with Power Query and Power Pivot, then report with confidence.",
    "Design clear, interactive Excel dashboards that help your team see what matters at a glance.",
    "Automate repetitive Excel work with macros and VBA, and build simple tools your team will love.",

    "Learn every major digital marketing channel in one course: SEO, social media, email, ads, content and analytics.",
    "Rank higher on Google and in AI search results with a practical, up-to-date SEO process.",
    "Grow a small business on social media with content plans, community building and simple paid campaigns.",
    "Plan, launch and scale profitable ad campaigns on Google and Meta, even on a small budget.",
    "Write content and copy that people want to read and that turns readers into customers.",
    "Build an email list, write emails people open and set up automations that sell while you sleep.",

    "Build AI agents that plan, use tools, remember context and complete real tasks on their own.",
    "Ship full-stack apps faster by pairing with AI coding assistants, from idea to deployed product.",
    "Design systems where several AI agents work together, with clear roles, hand-offs and workflows.",
    "Connect AI models to your tools and data with the Model Context Protocol, step by step.",
    "Automate everyday business processes with AI agents, from customer support to reporting.",
    "Measure, test and improve LLM agents so they behave reliably before and after launch.",

    "Prepare for the AWS Certified Cloud Practitioner exam with clear lessons and full practice tests.",
    "Design secure, scalable and cost-effective systems on AWS and get ready for the Associate exam.",
    "Build and deploy serverless apps with AWS Lambda, API Gateway and DynamoDB using Node.js.",
    "Deploy Next.js apps to AWS with automated CI/CD pipelines, from first commit to production.",
    "Package apps with Docker and run them on Kubernetes and Amazon EKS, explained for beginners.",
    "Build fast, secure Node.js backends and run them on AWS with confidence.",
  ];

  const COURSES = RAW_COURSES.map((c, i) => ({
    id: i,
    slug: slugify(c[0]),
    title: c[0], authors: c[1].split(/\s*,\s*/), tab: c[2], tags: c[3],
    rating: c[4], ratings: c[5], price: c[6], oldPrice: c[7], badge: c[8], trending: c[9],
    summary: SUMMARIES[i],
    students: Math.round((c[5] * 7.9) / 10) * 10,
    updated: `${8 + (i % 4)}/2026`,
  }));

  // The course from Kindsxn's wireframe. It has its own detailed curriculum.
  const FEATURED = {
    id: "featured",
    slug: "javascript-mastery-from-zero-to-hero",
    title: "JavaScript Mastery: From Zero to Hero",
    authors: ["Daniel Okoro"],
    tab: "web", tags: "JavaScript web development frontend ES6",
    rating: 5.0, ratings: 2367, students: 18750,
    price: 24999, oldPrice: 39999, badge: "Best Seller",
    summary: "Master JavaScript from the ground up. Build real-world projects, understand core concepts deeply, and become a confident developer.",
    updated: "11/2026",
  };
  COURSES.push(FEATURED);

  /* ---------- Content per category ---------- */
  const LANDING = "../landing/index.html";
  const GENERIC_LECTURES = ["Introduction", "Key ideas explained", "Step-by-step walkthrough", "Hands-on practice", "Common mistakes and fixes", "Real-world example", "Mini exercise", "Recap and quiz"];
  // [lectures, minutes] for each of the 8 template sections
  const TEMPLATE_SHAPE = [[4, 32], [6, 58], [7, 74], [7, 80], [6, 72], [5, 55], [5, 60], [4, 48]];

  const CONTENT = {
    web: {
      crumbs: [["Development", LANDING + "#skills"], ["Web Development", LANDING + "?q=JavaScript"]],
      role: "Developer, YouTuber, Instructor",
      learn: ["Understand core JavaScript concepts", "Master ES6+ features", "Work with DOM and Events", "Fetch data from APIs", "Build real-world JavaScript projects", "Write clean and efficient code"],
      requirements: ["No prior JavaScript knowledge required", "A computer with internet connection", "Basic HTML & CSS is helpful"],
    },
    ai: {
      crumbs: [["Development", LANDING + "#skills"], ["Artificial Intelligence", LANDING + "?q=AI"]],
      role: "AI Engineer, Instructor",
      learn: ["Understand how modern AI and large language models work", "Write prompts that get reliable, useful results", "Build and ship real AI-powered projects", "Choose the right model and tools for each task", "Check AI output and avoid common pitfalls", "Use AI responsibly, safely and ethically"],
      requirements: ["No prior AI experience required", "A computer with internet connection", "Basic computer skills (some coding helps)"],
      sections: ["Welcome and setup", "How AI models work", "Prompting fundamentals", "Working with data", "Building your first AI project", "Testing and improving results", "Deploying and sharing your work", "Capstone project"],
      clips: ["Course overview", "How the models think", "Your first project", "Final project demo"],
    },
    python: {
      crumbs: [["Development", LANDING + "#skills"], ["Programming Languages", LANDING + "?q=Python"]],
      role: "Software Developer, Instructor",
      learn: ["Write clean, readable Python from scratch", "Work with lists, dictionaries and files", "Use popular libraries the way professionals do", "Debug and test your code with confidence", "Automate repetitive tasks to save time", "Build projects you can add to your portfolio"],
      requirements: ["No prior programming experience required", "A computer with internet connection", "Willingness to practise along with the videos"],
      sections: ["Getting set up", "Python essentials", "Control flow and functions", "Working with data", "Libraries and tools", "Debugging and testing", "Real-world project", "Next steps"],
      clips: ["Course overview", "Python in 5 minutes", "Working with data", "Project demo"],
    },
    excel: {
      crumbs: [["Office Productivity", LANDING + "#skills"], ["Microsoft Excel", LANDING + "?q=Excel"]],
      role: "Data Analyst, Excel Trainer",
      learn: ["Move around Excel quickly with time-saving shortcuts", "Use formulas and functions with confidence", "Clean, sort and analyse real business data", "Build clear charts and dashboards", "Automate repetitive work in your workbooks", "Present your findings professionally"],
      requirements: ["Microsoft Excel 2019, 2021 or Microsoft 365", "A computer (Windows or Mac)", "No advanced Excel knowledge needed"],
      sections: ["Getting started", "Excel essentials", "Formulas and functions", "Working with data", "Charts and visuals", "Analysis tools", "Automation", "Final project"],
      clips: ["Course overview", "Shortcuts that save hours", "Building a chart", "Final dashboard demo"],
    },
    marketing: {
      crumbs: [["Marketing", LANDING + "#skills"], ["Digital Marketing", LANDING + "?q=Marketing"]],
      role: "Marketing Strategist, Instructor",
      learn: ["Build a marketing plan with clear goals", "Understand your audience and what they need", "Create content that attracts and converts", "Run campaigns on social media and search", "Measure results and improve every month", "Grow a brand on a small budget"],
      requirements: ["No marketing experience required", "A computer or phone with internet connection", "A business, product or idea to practise with (optional)"],
      sections: ["Getting started", "Know your audience", "Strategy and goals", "Creating content", "Running your first campaign", "Measuring results", "Optimising and scaling", "Capstone project"],
      clips: ["Course overview", "Finding your audience", "Planning a campaign", "Reading your results"],
    },
    agentic: {
      crumbs: [["Development", LANDING + "#skills"], ["Agentic AI", LANDING + "?q=Agentic"]],
      role: "AI Engineer, Instructor",
      learn: ["Understand how AI agents plan, act and use tools", "Connect agents to APIs, files and data", "Give agents memory and useful context", "Build workflows with several cooperating agents", "Test, evaluate and monitor agents safely", "Ship an agent project you can demo"],
      requirements: ["Basic programming knowledge (Python or JavaScript)", "A computer with internet connection", "An API key for an AI model provider (free tiers work)"],
      sections: ["Welcome and setup", "How agents work", "Tools and actions", "Memory and context", "Multi-step workflows", "Testing and evaluation", "Deploying agents", "Capstone project"],
      clips: ["Course overview", "Your first agent", "Giving agents tools", "Capstone demo"],
    },
    aws: {
      crumbs: [["IT & Software", LANDING + "#skills"], ["Cloud Computing", LANDING + "?q=AWS"]],
      role: "Cloud Architect, Instructor",
      learn: ["Understand the core AWS services and when to use them", "Set up a secure AWS account the right way", "Deploy and run real applications in the cloud", "Keep costs low with smart architecture choices", "Monitor, scale and troubleshoot your apps", "Prepare for AWS certification questions"],
      requirements: ["No prior cloud experience required", "A computer with internet connection", "A free AWS account (we set it up together)"],
      sections: ["Getting started with AWS", "Accounts, security and IAM", "Compute", "Storage and databases", "Networking", "Deploying applications", "Monitoring and cost control", "Final project"],
      clips: ["Course overview", "Tour of the AWS console", "Deploying your first app", "Final project demo"],
    },
  };

  // Featured course curriculum: 12 sections, 68 lectures, 18h 30min (1,110 minutes).
  // [title, minutes, [lecture titles]]
  const JS_SECTIONS = [
    ["Introduction to JavaScript", 54, ["Welcome and what you'll build", "How JavaScript runs in the browser", "Setting up VS Code and Chrome DevTools", "Your first script"]],
    ["Variables, Data Types & Operators", 65, ["let, const and var", "Strings and template literals", "Numbers and maths", "Booleans and comparisons", "Type conversion and coercion", "Operators practice"]],
    ["Control Flow", 62, ["if, else and else if", "The switch statement", "Truthy and falsy values", "Loops: for and while", "Control flow challenge"]],
    ["Functions", 80, ["Declaring and calling functions", "Parameters, arguments and defaults", "Return values", "Arrow functions", "Scope and hoisting", "Closures explained", "Functions challenge"]],
    ["Arrays & Objects", 94, ["Creating and changing arrays", "Array methods: map, filter, reduce", "Objects and properties", "Destructuring", "Spread and rest", "Arrays and objects challenge"]],
    ["DOM Manipulation", 100, ["What is the DOM?", "Selecting elements", "Changing text, HTML and styles", "Creating and removing elements", "Working with classes and attributes", "DOM challenge"]],
    ["Events in JavaScript", 84, ["Listening for events", "The event object", "Forms and input events", "Event bubbling and delegation", "Keyboard and mouse events"]],
    ["Asynchronous JavaScript", 90, ["Synchronous vs asynchronous code", "Callbacks", "Timers: setTimeout and setInterval", "The event loop", "Introduction to promises", "Async challenge"]],
    ["Fetch API & Promises", 104, ["Making requests with fetch", "Reading JSON responses", "Chaining promises", "async and await", "Handling errors", "Loading states", "Working with a public API", "Fetch challenge"]],
    ["Project: To-Do App", 104, ["Project setup and planning", "Adding and listing tasks", "Completing and deleting tasks", "Saving to localStorage", "Polishing and deploying"]],
    ["Project: Weather App", 130, ["Project setup and API key", "Searching for a city", "Showing the forecast", "Icons and units", "Error handling", "Deploying your app"]],
    ["Everything Together", 143, ["Reviewing the big ideas", "Writing clean, readable code", "Debugging like a pro", "Next steps in your JavaScript journey"]],
  ];
  const JS_CLIPS = [[0, 0, "What you'll build"], [1, 0, "let, const and var"], [5, 2, "Changing the page with the DOM"], [9, 4, "To-Do App demo"]];

  const INSTRUCTOR_BIOS = {
    "Daniel Okoro": "Daniel is a professional developer and instructor with over 10 years of experience. He’s passionate about teaching and helping people build amazing things with code.",
  };

  /* ---------- Reviews ---------- */
  const JS_REVIEWS = [
    { name: "Cris M.", role: "JavaScript Mastery graduate", rating: 5, date: "2026-11-24", flagged: false,
      text: "LearnHQ was truly a game-changer and a great guide for me as we brought Dimensional to life." },
    { name: "Adaeze N.", role: "JavaScript Mastery student", rating: 4, date: "2026-11-18", flagged: false,
      text: "Closures and promises finally make sense. The Weather App project tied everything together." },
    { name: "Musa K.", role: "Frontend developer", rating: 5, date: "2026-11-09", flagged: false,
      text: "I went from copying code to writing my own. I landed my first frontend internship two months later." },
    { name: "Tobi A.", role: "JavaScript Mastery student", rating: 4, date: "2026-10-30", flagged: false,
      text: "Clear explanations and great pacing. I would love a few more exercises on async code." },
    { name: "Kemi O.", role: "JavaScript Mastery graduate", rating: 5, date: "2026-10-21", flagged: false,
      text: "The DOM section is the best I have seen. Short videos, real examples and no fluff." },
    { name: "Chidi E.", role: "Web development student", rating: 3, date: "2026-10-12", flagged: true,
      text: "Good course, but the first sections felt slow because I already knew some JavaScript." },
    { name: "Zainab Y.", role: "JavaScript Mastery graduate", rating: 5, date: "2026-09-28", flagged: false,
      text: "Worth every Naira. The To-Do App project is now the first thing in my portfolio." },
    { name: "Femi B.", role: "JavaScript Mastery student", rating: 4, date: "2026-09-15", flagged: false,
      text: "Great instructor and helpful Q&A. The captions made it easy to follow along on my phone." },
  ];

  const GENERIC_REVIEWS = [
    { name: "Cris M.", rating: 5, date: "2026-11-24", flagged: false, text: "LearnHQ was truly a game-changer and a great guide for me as we brought Dimensional to life." },
    { name: "Adaeze N.", rating: 5, date: "2026-11-15", flagged: false, text: "The instructor explains things simply. I finally understand topics I struggled with for years." },
    { name: "Bola T.", rating: 4, date: "2026-11-02", flagged: false, text: "Great structure from start to finish. The quizzes helped me check my progress as I went." },
    { name: "Samuel K.", rating: 5, date: "2026-10-22", flagged: false, text: "Practical and up to date. I used what I learned at work the very next week." },
    { name: "Hadiza U.", rating: 3, date: "2026-10-09", flagged: true, text: "Good content overall, but a few videos felt long. Watching at 1.25x speed helped." },
    { name: "Ifeanyi O.", rating: 5, date: "2026-09-27", flagged: false, text: "Worth every Naira. The downloadable resources alone are excellent." },
    { name: "Grace A.", rating: 4, date: "2026-09-12", flagged: false, text: "Solid course with real examples. I would love even more practice exercises." },
    { name: "Peter E.", rating: 2, date: "2026-08-30", flagged: true, text: "Videos buffered on my network at first. Support helped me switch to a lower quality quickly." },
  ];

  /* =========================================================
     BUILD THE COURSE MODEL
     ========================================================= */
  function hashString(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    return h;
  }

  /** Split a section's minutes across its lectures (sums back exactly). */
  function splitMinutes(total, count, seed) {
    const weights = Array.from({ length: count }, (_, i) => 0.8 + ((seed + i * 7) % 5) * 0.1);
    const sum = weights.reduce((a, b) => a + b, 0);
    const out = weights.map((w) => Math.max(2, Math.round((w / sum) * total)));
    out[out.length - 1] += total - out.reduce((a, b) => a + b, 0);
    return out;
  }

  function buildSections(course) {
    if (course === FEATURED) {
      const raw = JS_SECTIONS.map(([title, minutes, titles], s) => {
        const times = splitMinutes(minutes, titles.length, s);
        return { title, minutes, lectures: titles.map((t, i) => ({ title: t, minutes: times[i], preview: false })) };
      });
      JS_CLIPS.forEach(([s, l]) => { raw[s].lectures[l].preview = true; });
      return raw;
    }
    const content = CONTENT[course.tab];
    const factor = 0.8 + (course.id % 6) * 0.1;
    return content.sections.map((title, s) => {
      const [count, base] = TEMPLATE_SHAPE[s];
      const minutes = Math.round(base * factor);
      const times = splitMinutes(minutes, count, s + course.id);
      return {
        title, minutes,
        lectures: GENERIC_LECTURES.slice(0, count).map((t, i) => ({ title: t, minutes: times[i], preview: (s === 0 && i < 2) || (s === 3 && i === 0) || (s === 7 && i === 0) })),
      };
    });
  }

  function buildClips(course, sections) {
    if (course === FEATURED) return JS_CLIPS.map(([s, l, title]) => ({ s, l, title, minutes: sections[s].lectures[l].minutes }));
    const titles = CONTENT[course.tab].clips;
    return [[0, 0], [0, 1], [3, 0], [7, 0]].map(([s, l], i) => ({ s, l, title: titles[i], minutes: sections[s].lectures[l].minutes }));
  }

  function buildInstructor(name, course) {
    const h = hashString(name);
    const first = name.split(" ")[0];
    const role = CONTENT[course.tab].role;
    const featured = course === FEATURED;
    return {
      name,
      role,
      rating: featured ? 4.9 : Math.min(4.9, Math.round((course.rating + 0.1) * 10) / 10),
      ratings: featured ? 48210 : course.ratings * (3 + (h % 4)) + (h % 900),
      students: featured ? 523859 : course.students * (4 + (h % 6)) + (h % 9000),
      courses: featured ? 18 : 3 + (h % 12),
      bio: INSTRUCTOR_BIOS[name] ||
        `${name} is a ${role.split(",")[0].toLowerCase()} with over ${6 + (h % 9)} years of hands-on experience. ${first} loves turning complex ideas into simple, practical lessons that help learners get real results.`,
    };
  }

  function buildReviews(course) {
    if (course === FEATURED) return JS_REVIEWS.map((r) => ({ ...r }));
    const short = course.title.split(":")[0].replace(/\s*\(.*?\)/, "");
    return GENERIC_REVIEWS.map((r, i) => ({ ...r, role: `${short} ${i % 3 === 0 ? "graduate" : "student"}` }));
  }

  function findCourse() {
    const params = new URLSearchParams(location.search);
    const slug = (params.get("course") || "").toLowerCase();
    if (!slug) return { course: FEATURED, missing: false };
    const course = COURSES.find((c) => c.slug === slug);
    return course ? { course, missing: false } : { course: FEATURED, missing: true };
  }

  /* =========================================================
     RENDER
     ========================================================= */
  const { course, missing } = findCourse();
  const sections = buildSections(course);
  const clips = buildClips(course, sections);
  const content = CONTENT[course.tab];
  const totalMinutes = sections.reduce((a, s) => a + s.minutes, 0);
  const totalLectures = sections.reduce((a, s) => a + s.lectures.length, 0);
  const SECTIONS_SHOWN = 10;

  function starsSmall(rating) {
    let out = "";
    for (let i = 1; i <= 5; i++) {
      out += icon(rating >= i - 0.25 ? "i-star" : rating >= i - 0.75 ? "i-star-half" : "i-star-o");
    }
    return `<span class="stars-sm">${out}</span>`;
  }

  function ratingInline(rating, count) {
    return `<b>${rating.toFixed(1)}</b>${starsSmall(rating)}<span class="rating-inline__count">(${num(count)} Ratings)</span>`;
  }

  function renderHero() {
    document.title = `${course.title} | LearnHQ`;

    const crumbs = [["Home", LANDING], ...content.crumbs];
    $("#crumbs").innerHTML =
      crumbs.map(([label, href]) => `<li><a href="${href}">${escapeHTML(label)}</a></li>`).join("") +
      `<li><span aria-current="page">${escapeHTML(course.title)}</span></li>`;

    const badge = $("#course-badge");
    badge.textContent = course.badge;
    badge.classList.toggle("badge--new", course.badge === "New");

    const rating = $("#course-rating");
    rating.innerHTML = ratingInline(course.rating, course.ratings);
    rating.setAttribute("role", "img");
    rating.setAttribute("aria-label", `Rated ${course.rating.toFixed(1)} out of 5 from ${num(course.ratings)} ratings`);
    $("#course-students").innerHTML = `${icon("i-user")}${num(course.students)} Students`;

    $("#course-title").textContent = course.title;
    $("#course-summary").textContent = course.summary;
    $("#creator-avatar").textContent = initials(course.authors[0]);
    $("#creator-names").innerHTML = course.authors
      .map((a) => `<a href="#instructor-title">${escapeHTML(a)}</a>`)
      .join(course.authors.length === 2 ? " and " : ", ");
    const [m, y] = course.updated.split("/");
    const updated = $("#course-updated");
    updated.textContent = course.updated;
    updated.setAttribute("datetime", `${y}-${m.padStart(2, "0")}`);
  }

  /* ---------- Player + clips ---------- */
  let activeClip = 0;
  function selectClip(index, { scroll = false } = {}) {
    activeClip = index;
    const clip = clips[index];
    $("#player-caption").textContent = `Preview: ${clip.title} (${clip.minutes}min)`;
    $$(".clip").forEach((b, i) => b.setAttribute("aria-pressed", String(i === index)));
    if (scroll) $("#player").scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "center" });
  }

  function renderClips() {
    $("#clips").innerHTML = clips.map((c, i) => `
      <li>
        <button class="clip" type="button" data-clip="${i}" aria-pressed="false">
          <span class="placeholder clip__thumb">
            <span class="placeholder__play">${icon("i-play")}</span>
            <span class="clip__time">${c.minutes}:00</span>
          </span>
          <span class="clip__title">${escapeHTML(c.title)}</span>
        </button>
      </li>`).join("");
    $("#clips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-clip]");
      if (btn) selectClip(Number(btn.dataset.clip), { scroll: window.matchMedia("(max-width: 1000px)").matches });
    });
    $("#player-play").addEventListener("click", () => {
      toast(`Video playback isn't switched on yet. "${clips[activeClip].title}" will play here.`);
    });
    selectClip(0);
  }

  /* ---------- What you'll learn ---------- */
  function renderLearn() {
    $("#learn-list").innerHTML = content.learn.map((t) => `<li>${escapeHTML(t)}</li>`).join("");
    $("#requirements").innerHTML = content.requirements.map((t) => `<li>${escapeHTML(t)}</li>`).join("");
  }

  /* ---------- Curriculum ---------- */
  function renderCurriculum() {
    $("#curriculum-summary").textContent =
      `${plural(sections.length, "section")} • ${plural(totalLectures, "lecture")} • ${fmtMinutes(totalMinutes).replace("min", "m")} total length`;

    $("#sections").innerHTML = sections.map((s, i) => `
      <li class="section"${i >= SECTIONS_SHOWN ? " hidden" : ""}>
        <button class="section__head" type="button" aria-expanded="false" aria-controls="sec-${i}">
          <svg class="section__chev" aria-hidden="true"><use href="#i-chev-right"/></svg>
          <span class="section__title"><span class="section__num">${i + 1}.</span>${escapeHTML(s.title)}</span>
          <span class="section__meta">${plural(s.lectures.length, "lecture")} • ${fmtMinutes(s.minutes)}</span>
          <svg class="section__lock" role="img" aria-label="Locked until you buy the course"><use href="#i-lock"/></svg>
        </button>
        <ul class="lectures" id="sec-${i}" hidden>
          ${s.lectures.map((l, j) => `
            <li class="lecture">
              ${icon("i-play-circle")}
              <span>${escapeHTML(l.title)}</span>
              ${l.preview ? `<button class="lecture__preview" type="button" data-preview="${i}-${j}">Preview</button>` : '<span class="lecture__spacer"></span>'}
              <span class="lecture__time">${l.minutes}min</span>
            </li>`).join("")}
        </ul>
      </li>`).join("");

    const heads = () => $$(".section__head");
    const setOpen = (head, open) => {
      head.setAttribute("aria-expanded", String(open));
      document.getElementById(head.getAttribute("aria-controls")).hidden = !open;
    };
    const expandAll = $("#expand-all");
    const more = $("#sections-more");
    const extra = sections.length - SECTIONS_SHOWN;
    $("#sections-more-wrap").hidden = extra <= 0;

    const setShowAll = (show) => {
      $$(".section").forEach((li, i) => { if (i >= SECTIONS_SHOWN) li.hidden = !show; });
      more.setAttribute("aria-expanded", String(show));
      $("span", more).textContent = show ? "Show Less" : "Show More";
    };
    const syncExpandAll = () => {
      const allOpen = heads().every((h) => h.getAttribute("aria-expanded") === "true");
      expandAll.textContent = allOpen ? "Collapse all sections" : "Expand all sections";
    };

    $("#sections").addEventListener("click", (e) => {
      const head = e.target.closest(".section__head");
      if (head) { setOpen(head, head.getAttribute("aria-expanded") !== "true"); syncExpandAll(); return; }
      const prev = e.target.closest("[data-preview]");
      if (prev) {
        const [s, l] = prev.dataset.preview.split("-").map(Number);
        const idx = clips.findIndex((c) => c.s === s && c.l === l);
        if (idx >= 0) selectClip(idx, { scroll: true });
      }
    });
    expandAll.addEventListener("click", () => {
      const open = expandAll.textContent.startsWith("Expand");
      if (open) setShowAll(true);
      heads().forEach((h) => setOpen(h, open));
      syncExpandAll();
    });
    more.addEventListener("click", () => {
      const show = more.getAttribute("aria-expanded") !== "true";
      setShowAll(show);
      if (!show) $("#curriculum").scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
    });
  }

  /* ---------- Instructor ---------- */
  function renderInstructors() {
    $("#instructor-title").textContent = course.authors.length > 1 ? "Instructors" : "Instructor";
    $("#instructor-list").innerHTML = course.authors.map((name) => {
      const p = buildInstructor(name, course);
      return `
        <article class="instructor">
          <span class="avatar instructor__photo" aria-hidden="true">${escapeHTML(initials(name))}</span>
          <div>
            <h3 class="instructor__name">${escapeHTML(p.name)} <svg role="img" aria-label="Verified instructor"><use href="#i-verified"/></svg></h3>
            <p class="instructor__role">${escapeHTML(p.role)}</p>
            <p class="instructor__stats">
              <span class="rating-inline" role="img" aria-label="Instructor rating ${p.rating.toFixed(1)} out of 5 from ${num(p.ratings)} ratings">${ratingInline(p.rating, p.ratings)}</span>
              <span>${icon("i-user")}${num(p.students)} Students</span>
              <span>${icon("i-courses")}${p.courses} Courses</span>
            </p>
            <p class="instructor__bio">${escapeHTML(p.bio)}</p>
          </div>
        </article>`;
    }).join("");
  }

  /* ---------- Sidebar: price, includes, related ---------- */
  function renderBuyCard() {
    const off = Math.round((1 - course.price / course.oldPrice) * 100);
    $("#price-now").textContent = naira(course.price);
    const old = $("#price-old");
    old.textContent = naira(course.oldPrice);
    old.setAttribute("aria-label", `Original price ${naira(course.oldPrice)}`);
    $("#price-off").textContent = `${off}% OFF`;

    const hours = Math.round((totalMinutes / 60) * 10) / 10;
    const resources = course === FEATURED ? 120 : Math.round(totalLectures * 1.5);
    const items = [
      ["i-video", `${hours} hours on-demand video`],
      ["i-download", `${resources} downloadable resources`],
      ["i-clock", "Full lifetime access"],
      ["i-tv", "Access on mobile and TV"],
      ["i-cert", "Certificate of completion"],
      ["i-quiz", "Assignments & quizzes"],
    ];
    $("#includes").innerHTML = items.map(([ic, t]) => `<li>${icon(ic)}${escapeHTML(t)}</li>`).join("");
  }

  const courseUrl = (c) => `course.html?course=${encodeURIComponent(c.slug)}`;

  function relatedCourses() {
    const others = COURSES.filter((c) => c !== course);
    const near = course === FEATURED
      ? others.filter((c) => /javascript/i.test(c.tags))
      : others.filter((c) => c.tab === course.tab);
    const pool = [...near, ...others.filter((c) => c.trending && !near.includes(c))];
    return pool.slice(0, 6);
  }

  function renderRelated() {
    const list = relatedCourses();
    $("#related-list").innerHTML = list.map((c, i) => `
      <li${i >= 3 ? " hidden" : ""}>
        <article class="mini">
          <a href="${courseUrl(c)}" class="placeholder mini__thumb" tabindex="-1" aria-hidden="true">
            <span class="placeholder__play">${icon("i-play")}</span>
          </a>
          <div>
            <h3 class="mini__title"><a href="${courseUrl(c)}">${escapeHTML(c.title)}</a></h3>
            <p class="mini__author">${escapeHTML(c.authors.join(", "))}</p>
            <p class="rating-inline" role="img" aria-label="Rated ${c.rating.toFixed(1)} out of 5 from ${num(c.ratings)} ratings">${ratingInline(c.rating, c.ratings)}</p>
            <p class="mini__price"><strong>${naira(c.price)}</strong><s aria-label="Original price ${naira(c.oldPrice)}">${naira(c.oldPrice)}</s></p>
          </div>
        </article>
      </li>`).join("");

    const more = $("#related-more");
    more.hidden = list.length <= 3;
    more.addEventListener("click", () => {
      const show = more.getAttribute("aria-expanded") !== "true";
      $$("#related-list > li").forEach((li, i) => { if (i >= 3) li.hidden = !show; });
      more.setAttribute("aria-expanded", String(show));
      more.textContent = show ? "Show Less" : "Show More";
    });
  }

  /* ---------- Wishlist + cart + buy (demo) ---------- */
  function initPurchase() {
    const wish = $("#wishlist-btn");
    const cartBtn = $("#add-cart");

    const syncWish = () => {
      const on = readList("lhq-wishlist").includes(course.slug);
      wish.setAttribute("aria-pressed", String(on));
      wish.setAttribute("aria-label", on ? "Remove from wishlist" : "Add to wishlist");
    };
    const syncCart = () => {
      const on = readList("lhq-cart").includes(course.slug);
      cartBtn.setAttribute("aria-pressed", String(on));
      cartBtn.textContent = on ? "Added to cart ✓" : "Add to cart";
    };
    const toggle = (key, on) => {
      const list = readList(key).filter((s) => s !== course.slug);
      if (on) list.push(course.slug);
      writeList(key, list);
    };

    wish.addEventListener("click", () => {
      const on = wish.getAttribute("aria-pressed") !== "true";
      toggle("lhq-wishlist", on);
      syncWish();
      toast(on ? "Added to your wishlist." : "Removed from your wishlist.");
    });
    cartBtn.addEventListener("click", () => {
      const on = cartBtn.getAttribute("aria-pressed") !== "true";
      toggle("lhq-cart", on);
      syncCart();
      toast(on ? "Added to your cart." : "Removed from your cart.");
    });
    $("#buy-now").addEventListener("click", () => {
      toggle("lhq-cart", true);
      syncCart();
      toast(`Checkout isn't switched on yet. We've saved this course in your cart (${naira(course.price)}).`);
    });

    syncWish();
    syncCart();
  }

  /* ---------- Share ---------- */
  async function copyLink() {
    const url = location.href;
    try {
      await navigator.clipboard.writeText(url);
    } catch (_) {
      const ta = document.createElement("textarea");
      ta.value = url;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (_) { ok = false; }
      ta.remove();
      if (!ok) { toast("Couldn't copy automatically. Copy the link from your address bar."); return; }
    }
    toast("Link copied to your clipboard.");
  }

  async function nativeShare() {
    if (navigator.share) {
      try { await navigator.share({ title: course.title, text: `Check out "${course.title}" on LearnHQ`, url: location.href }); }
      catch (_) { /* closed by the user */ }
      return;
    }
    copyLink();
  }

  function initShare() {
    const url = encodeURIComponent(location.href);
    const text = encodeURIComponent(`I'm learning "${course.title}" on LearnHQ`);
    $("#share-x").href = `https://x.com/intent/post?text=${text}&url=${url}`;
    $("#share-linkedin").href = `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;
    $("#share-copy").addEventListener("click", copyLink);
    $("#share-native").addEventListener("click", nativeShare);
    $("#share-btn").addEventListener("click", nativeShare);
  }

  /* =========================================================
     REVIEWS (same behaviour as the landing page)
     ========================================================= */
  const REVIEWS = buildReviews(course);
  const reviewState = { filter: "all", query: "", sort: "recent" };
  const reviewsTrack = $("#reviews-track");
  const reviewsEmpty = $("#reviews-empty");
  const AVATAR_COLORS = ["#1e293b", "#047857", "#065f46", "#334155", "#064e3b", "#0f766e"];

  function stars(rating) {
    let out = "";
    for (let i = 1; i <= 5; i++) out += icon(i <= rating ? "i-star" : "i-star-o");
    return out;
  }

  function reviewCard(r, i, query) {
    return `
      <li>
        <article class="review-card">
          <div class="review-card__top">
            <svg class="review-card__quote" aria-hidden="true"><use href="#i-quote"/></svg>
            ${r.flagged ? '<span class="review-card__flag">Flagged</span>' : ""}
          </div>
          <div class="stars" role="img" aria-label="${r.rating} out of 5 stars">${stars(r.rating)}</div>
          <p class="review-card__text">${highlight(r.text, query)}</p>
          <div class="reviewer">
            <span class="avatar" style="background:${AVATAR_COLORS[i % AVATAR_COLORS.length]}" aria-hidden="true">${escapeHTML(initials(r.name))}</span>
            <div>
              <p class="reviewer__name">${highlight(r.name, query)}</p>
              <p class="reviewer__role">${highlight(r.role, query)}</p>
            </div>
          </div>
          <p class="review-card__date"><time datetime="${r.date}">${fmtDate(r.date)}</time></p>
        </article>
      </li>`;
  }

  function updateCarouselButtons(track) {
    const id = track.id;
    const max = track.scrollWidth - track.clientWidth;
    $$(`[data-carousel-prev="${id}"]`).forEach((b) => { b.disabled = track.scrollLeft <= 4; });
    $$(`[data-carousel-next="${id}"]`).forEach((b) => { b.disabled = track.scrollLeft >= max - 4 || max <= 4; });
  }

  function scrollCarousel(track, dir) {
    const item = track.firstElementChild;
    if (!item) return;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = item.getBoundingClientRect().width + gap;
    const perPage = Math.max(1, Math.floor((track.clientWidth + gap) / step));
    track.scrollBy({ left: dir * step * perPage, behavior: prefersReducedMotion ? "auto" : "smooth" });
  }

  function initCarousel() {
    const track = reviewsTrack;
    track.addEventListener("scroll", () => updateCarouselButtons(track), { passive: true });
    track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); scrollCarousel(track, 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); scrollCarousel(track, -1); }
    });
    $$("[data-carousel-prev], [data-carousel-next]").forEach((btn) => {
      btn.addEventListener("click", () => scrollCarousel(track, btn.hasAttribute("data-carousel-prev") ? -1 : 1));
    });
    window.addEventListener("resize", () => updateCarouselButtons(track));
  }

  function renderReviews() {
    const q = reviewState.query.trim().toLowerCase();
    let list = REVIEWS.map((r, i) => ({ ...r, _i: i }));
    if (reviewState.filter === "5") list = list.filter((r) => r.rating === 5);
    if (reviewState.filter === "flagged") list = list.filter((r) => r.flagged);
    if (q) list = list.filter((r) => [r.name, r.role, r.text].join(" ").toLowerCase().includes(q));

    const sorters = {
      recent: (a, b) => b.date.localeCompare(a.date),
      oldest: (a, b) => a.date.localeCompare(b.date),
      highest: (a, b) => b.rating - a.rating || b.date.localeCompare(a.date),
      lowest: (a, b) => a.rating - b.rating || b.date.localeCompare(a.date),
    };
    list.sort(sorters[reviewState.sort]);

    reviewsTrack.innerHTML = list.map((r) => reviewCard(r, r._i, reviewState.query)).join("");
    reviewsEmpty.hidden = list.length > 0;
    reviewsEmpty.textContent = reviewState.filter === "flagged" && !q
      ? "No flagged reviews right now."
      : "No reviews match your search. Try another word or filter.";
    reviewsTrack.scrollLeft = 0;
    updateCarouselButtons(reviewsTrack);
  }

  function setFilter(value) {
    reviewState.filter = value;
    $$(".chip[data-filter]").forEach((c) => {
      const on = c.dataset.filter === value;
      c.classList.toggle("is-active", on);
      c.setAttribute("aria-pressed", String(on));
    });
  }

  function initReviews() {
    $$(".chip[data-filter]").forEach((chip) => {
      chip.addEventListener("click", () => { setFilter(chip.dataset.filter); renderReviews(); });
    });
    const search = $("#review-search");
    let t;
    search.addEventListener("input", () => {
      clearTimeout(t);
      t = setTimeout(() => { reviewState.query = search.value; renderReviews(); }, 150);
    });
    $("#review-search-form").addEventListener("submit", (e) => {
      e.preventDefault();
      reviewState.query = search.value;
      renderReviews();
    });
    $("#review-sort").addEventListener("change", (e) => { reviewState.sort = e.target.value; renderReviews(); });

    initCarousel();
    initReviewDialog();
    renderReviews();
  }

  function initReviewDialog() {
    const dialog = $("#review-dialog");
    const form = $("#review-form");
    const error = $("#review-error");
    const supportsDialog = typeof dialog.showModal === "function";
    const close = () => { if (supportsDialog) dialog.close(); else dialog.removeAttribute("open"); };

    $("#write-review-btn").addEventListener("click", () => {
      form.reset();
      error.textContent = "";
      if (supportsDialog) dialog.showModal(); else dialog.setAttribute("open", "");
      $("input[name=name]", form).focus();
    });
    $$("[data-close-dialog]", dialog).forEach((b) => b.addEventListener("click", close));
    dialog.addEventListener("click", (e) => { if (e.target === dialog) close(); });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const name = String(data.get("name") || "").trim();
      const text = String(data.get("text") || "").trim();
      const rating = Number(data.get("rating") || 5);
      if (!name) { error.textContent = "Please enter your name."; $("input[name=name]", form).focus(); return; }
      if (text.length < 10) { error.textContent = "Please write at least 10 characters."; $("textarea", form).focus(); return; }

      const d = new Date();
      const iso = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
      const short = course.title.split(":")[0];
      REVIEWS.unshift({ name, role: `${short} student`, rating, text, date: iso, flagged: false });

      setFilter("all");
      reviewState.query = "";
      reviewState.sort = "recent";
      $("#review-search").value = "";
      $("#review-sort").value = "recent";
      renderReviews();
      close();
      toast("Thanks! Your review has been posted.");
    });
  }

  /* =========================================================
     SHARED HEADER / FOOTER (same as the log in page)
     ========================================================= */
  function initSearch() {
    $$('form[data-search="courses"]').forEach((form) => {
      form.addEventListener("submit", (e) => {
        const input = $("input", form);
        if (!input.value.trim()) { e.preventDefault(); input.focus(); }
        // otherwise the form goes to the landing page with ?q=…
      });
    });
  }

  const navToggle = $(".nav__toggle");
  const navMenu = $("#nav-menu");
  function closeMobileNav() {
    if (!navMenu.classList.contains("is-open")) return;
    navMenu.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Open menu");
    document.body.classList.remove("no-scroll");
  }
  function initMobileNav() {
    navToggle.addEventListener("click", () => {
      const open = !navMenu.classList.contains("is-open");
      navMenu.classList.toggle("is-open", open);
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      document.body.classList.toggle("no-scroll", open);
      if (open) $("input", navMenu).focus();
    });
    $$("a", navMenu).forEach((a) => a.addEventListener("click", closeMobileNav));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && navMenu.classList.contains("is-open")) { closeMobileNav(); navToggle.focus(); }
    });
    window.matchMedia("(min-width: 1101px)").addEventListener("change", (e) => { if (e.matches) closeMobileNav(); });
  }

  function initHeader() {
    const header = $(".site-header");
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 4);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function initNewsletter() {
    const form = $("#newsletter-form");
    const input = $("#newsletter-email");
    const msg = $("#newsletter-msg");
    const setMsg = (text, type) => {
      msg.textContent = text;
      msg.className = "newsletter__msg" + (type ? " is-" + type : "");
      input.classList.toggle("is-invalid", type === "error");
      input.setAttribute("aria-invalid", String(type === "error"));
    };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const value = input.value.trim();
      if (!value) { setMsg("Please enter your email address.", "error"); input.focus(); return; }
      if (!EMAIL_RE.test(value)) { setMsg("That email doesn't look right. Try name@example.com.", "error"); input.focus(); return; }
      setMsg("You're subscribed! Check your inbox to confirm.", "success");
      form.reset();
    });
    input.addEventListener("input", () => { if (input.classList.contains("is-invalid")) setMsg("", ""); });
  }

  function initSettings() {
    const lang = $("#lang-select");
    const cur = $("#currency-select");
    try {
      if (localStorage.getItem("lhq-lang")) lang.value = localStorage.getItem("lhq-lang");
      if (localStorage.getItem("lhq-currency")) cur.value = localStorage.getItem("lhq-currency");
    } catch (_) { /* storage unavailable */ }
    lang.addEventListener("change", () => {
      try { localStorage.setItem("lhq-lang", lang.value); } catch (_) {}
      toast(`Language set to ${lang.options[lang.selectedIndex].text}.`);
    });
    cur.addEventListener("change", () => {
      try { localStorage.setItem("lhq-currency", cur.value); } catch (_) {}
      toast(`Currency preference saved: ${cur.value}. Course prices are listed in Naira (₦).`);
    });
  }

  /* ---------- Init ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    $("#year").textContent = new Date().getFullYear();
    renderHero();
    renderClips();
    renderLearn();
    renderCurriculum();
    renderInstructors();
    renderBuyCard();
    renderRelated();
    initPurchase();
    initShare();
    initReviews();
    initSearch();
    initMobileNav();
    initHeader();
    initNewsletter();
    initSettings();
    if (missing) toast("We couldn't find that course, so here's a featured one instead.");
  });
})();
