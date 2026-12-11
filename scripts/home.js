/* =========================================================
   LearnHQ home page (signed in) behaviour
   - Greets the signed-in learner (localStorage "lhq-session" + "lhq-signup")
   - Category bar with sub-categories
   - Course rows as horizontal carousels, each built from the shared course list
   - Skills tabs, recommended topics
   - Wishlist / cart / notifications / account pop-overs
   - Occupation and interests dialog (saved in "lhq-profile")
   - Shared header/footer behaviour (mobile nav, newsletter, settings)
   ========================================================= */
(function () {
  "use strict";

  /* ---------- Helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const escapeHTML = (str) =>
    String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const naira = (n) => "₦" + n.toLocaleString("en-NG");
  const num = (n) => n.toLocaleString("en-US");
  const icon = (id) => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
  const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");

  /** Must match slugify() in landing/script.js and course/script.js so card links resolve. */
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

  const readJSON = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch (_) { return null; } };
  const writeJSON = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) { /* storage unavailable */ } };
  const readList = (key) => { const v = readJSON(key); return Array.isArray(v) ? v : []; };

  /* =========================================================
     DATA
     ========================================================= */
  // Same list as landing/script.js and course/script.js (keep all three in sync).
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

  const COURSES = RAW_COURSES.map((c, i) => ({
    id: i, slug: slugify(c[0]),
    title: c[0], authors: c[1].split(/\s*,\s*/), tab: c[2], tags: c[3],
    rating: c[4], ratings: c[5], price: c[6], oldPrice: c[7], badge: c[8], trending: c[9],
  }));

  // The featured course on the course details page (not in the landing list).
  const FEATURED = {
    id: "featured", slug: "javascript-mastery-from-zero-to-hero",
    title: "JavaScript Mastery: From Zero to Hero", authors: ["Daniel Okoro"],
    tab: "web", tags: "JavaScript web development frontend ES6",
    rating: 5.0, ratings: 2367, price: 24999, oldPrice: 39999, badge: "Best Seller", trending: true,
  };
  const ALL = [FEATURED, ...COURSES];
  const bySlug = (slug) => ALL.find((c) => c.slug === slug);

  const TAB_LABELS = {
    ai: "Artificial Intelligence (AI)", python: "Python", excel: "Microsoft Excel",
    marketing: "Digital Marketing", agentic: "Agentic AI", aws: "Amazon AWS", web: "Web Development",
  };
  // Used in "What people who learn … take next"
  const TOPIC_NAMES = {
    ai: "Artificial Intelligence", python: "Python", excel: "Microsoft Excel", marketing: "Digital Marketing",
    agentic: "AI Agents & Agentic AI", aws: "Amazon AWS", web: "Web Development",
  };
  const NEXT_STEPS = {
    agentic: ["aws", "ai", "python"], ai: ["agentic", "python", "aws"], python: ["ai", "aws", "excel"],
    excel: ["python", "marketing", "ai"], marketing: ["excel", "ai", "agentic"], aws: ["agentic", "python", "ai"],
    web: ["aws", "agentic", "python"],
  };
  // Thumbnail colours per subject, all from the Emerald + Dark Slate palette
  const THUMBS = {
    ai: ["#047857", "#1e293b"], python: ["#065f46", "#334155"], excel: ["#0f766e", "#1e293b"],
    marketing: ["#047857", "#064e3b"], agentic: ["#064e3b", "#1e293b"], aws: ["#334155", "#047857"],
    web: ["#1e293b", "#047857"],
  };

  const CATEGORIES = [
    ["Development", ["Web Development", "Mobile Development", "Game Development", "Software Testing", "Database Design", "Programming Languages"]],
    ["Business", ["Entrepreneurship", "Communication", "Management", "Sales", "Business Strategy", "Finance"]],
    ["Design", ["Web Design", "Graphic Design", "UI/UX Design", "3D & Animation", "Game Design", "Fashion Design"]],
    ["Marketing", ["Digital Marketing", "SEO", "Social Media Marketing", "Branding", "Content Marketing", "Paid Advertising"]],
    ["Health & Fitness", ["Fitness", "General Health", "Nutrition & Diet", "Yoga", "Mental Health", "Sports"]],
    ["Music", ["Instruments", "Music Production", "Music Fundamentals", "Vocal", "Songwriting", "Music Theory"]],
    ["Productivity", ["Microsoft Excel", "Google Workspace", "Notion", "Personal Productivity", "Time Management", "Note-taking"]],
    ["IT & Software", ["IT Certifications", "Network & Security", "Cloud Computing", "Hardware", "Operating Systems", "Cybersecurity"]],
  ];
  // Some sub-categories search better with a shorter word on the landing page
  const SUB_QUERY = { "Programming Languages": "programming", "Digital Marketing": "marketing", "Social Media Marketing": "social media", "Paid Advertising": "ads", "Cloud Computing": "cloud", "IT Certifications": "certification", "Content Marketing": "content" };

  const TOPICS = [
    ["i-ai", "Artificial Intelligence", "AI"],
    ["i-js", "JavaScript", "JavaScript"],
    ["i-vibe", "Vibe Coding", "vibe coding"],
    ["i-js", "Next.js", "Next.js"],
    ["i-llm", "LLMs", "LLM"],
    ["i-js", "Node.js", "Node.js"],
  ];

  const ALERTS = [
    ["New lectures added", "“Agentic AI: Build Autonomous Agents with Tools and Memory” has 4 new lectures on memory.", "2h ago"],
    ["Price drop on a course you viewed", "“Python for Absolute Beginners” is now ₦7,900.", "Yesterday"],
    ["Welcome to LearnHQ", "Add your occupation and interests so we can recommend better courses.", "3 days ago"],
  ];

  const SEARCH = "../landing/index.html?q=";
  const courseUrl = (c) => `../course/course.html?course=${encodeURIComponent(c.slug)}`;

  /* =========================================================
     USER
     ========================================================= */
  const session = readJSON("lhq-session");
  const signup = readJSON("lhq-signup");
  const loggedIn = !!(session && session.email);

  function userName() {
    if (!loggedIn) return "";
    if (signup && signup.name && signup.email && signup.email.toLowerCase() === session.email.toLowerCase()) return signup.name.trim();
    // No name on file: use the first part of the email, e.g. "ada.okafor@…" -> "Ada"
    const part = session.email.split("@")[0].split(/[._\-+\d]+/).filter(Boolean)[0] || "";
    return part ? part[0].toUpperCase() + part.slice(1).toLowerCase() : "";
  }

  function renderUser() {
    const name = userName();
    const first = name.split(/\s+/)[0] || "Learner";
    const inits = name ? initials(name) : "";
    $$("[data-user-first]").forEach((el) => { el.textContent = first; });
    $$("[data-user-name]").forEach((el) => { el.textContent = name || "Guest learner"; });
    $$("[data-user-email]").forEach((el) => { el.textContent = loggedIn ? session.email : "You're not logged in"; });
    $$("[data-initials]").forEach((el) => {
      el.textContent = inits;
      el.parentElement.classList.toggle("has-initials", !!inits);
    });
    const logout = $("#logout");
    logout.textContent = loggedIn ? "Log out" : "Log in";
    if (!loggedIn) $("#welcome-title").innerHTML = "Welcome to LearnHQ";
  }

  function getProfile() {
    const p = readJSON("lhq-profile");
    return p && typeof p === "object" ? { occupation: p.occupation || "", interests: Array.isArray(p.interests) ? p.interests : [] } : { occupation: "", interests: [] };
  }

  function renderProfileLine() {
    const { occupation, interests } = getProfile();
    const meta = $("#welcome-meta");
    const parts = [];
    if (occupation) parts.push(occupation);
    if (interests.length) parts.push("Interested in " + interests.map((t) => TOPIC_NAMES[t]).join(", "));
    meta.textContent = parts.join(" · ");
    meta.hidden = !parts.length;
    $("#profile-link").textContent = parts.length ? "Edit occupation and interests" : "Add occupation and interests";
  }

  /* =========================================================
     CATEGORY BAR
     ========================================================= */
  function renderCategories() {
    const list = $("#cats-list");
    const sub = $("#cats-sub");
    list.innerHTML = CATEGORIES.map(([name], i) =>
      `<li><button type="button" class="cats__tab" data-cat="${i}" aria-current="${i === 0}">${escapeHTML(name)}</button></li>`).join("");
    const show = (i) => {
      $$(".cats__tab", list).forEach((b) => b.setAttribute("aria-current", String(+b.dataset.cat === i)));
      sub.innerHTML = CATEGORIES[i][1].map((s) =>
        `<li><a href="${SEARCH}${encodeURIComponent(SUB_QUERY[s] || s)}">${escapeHTML(s)}</a></li>`).join("");
      sub.scrollLeft = 0;
    };
    list.addEventListener("click", (e) => {
      const b = e.target.closest(".cats__tab");
      if (b) show(+b.dataset.cat);
    });
    show(0);
  }

  /* =========================================================
     COURSE ROWS
     ========================================================= */
  function thumbStyle(c) {
    const [a, b] = THUMBS[c.tab] || THUMBS.ai;
    return `background-image: radial-gradient(circle at 20% 20%, rgba(255,255,255,.18), transparent 40%), radial-gradient(circle at 85% 85%, rgba(52,211,153,.3), transparent 45%), linear-gradient(135deg, ${a} 0%, ${b} 100%)`;
  }

  function card(c) {
    const isNew = c.badge === "New";
    return `
      <li>
        <article class="ccard">
          <div class="placeholder ccard__thumb" style="${thumbStyle(c)}" aria-hidden="true">
            <span class="placeholder__play placeholder__play--sm">${icon("i-play")}</span>
          </div>
          <h3 class="ccard__title"><a href="${courseUrl(c)}">${escapeHTML(c.title)}</a></h3>
          <p class="ccard__author">${escapeHTML(c.authors.join(", "))}</p>
          <div class="ccard__meta">
            <span class="badge${isNew ? " badge--new" : ""}">${escapeHTML(c.badge)}</span>
            <span class="chip" aria-label="Rated ${c.rating.toFixed(1)} out of 5">${icon("i-star")}<b>${c.rating.toFixed(1)}</b></span>
            <span class="chip">${num(c.ratings)} Ratings</span>
          </div>
          <p class="ccard__price"><strong>${naira(c.price)}</strong><s aria-label="Original price ${naira(c.oldPrice)}">${naira(c.oldPrice)}</s></p>
        </article>
      </li>`;
  }

  function carousel(courses, label) {
    return `
      <div class="carousel">
        <button type="button" class="carousel__btn carousel__btn--prev" aria-label="Previous courses in ${escapeHTML(label)}" disabled>${icon("i-chev-left")}</button>
        <ul class="carousel__track" aria-label="${escapeHTML(label)}">${courses.map(card).join("")}</ul>
        <button type="button" class="carousel__btn carousel__btn--next" aria-label="More courses in ${escapeHTML(label)}">${icon("i-chev-right")}</button>
      </div>`;
  }

  function initCarousel(root) {
    const track = $(".carousel__track", root);
    const prev = $(".carousel__btn--prev", root);
    const next = $(".carousel__btn--next", root);
    const update = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
    };
    const step = () => Math.max(track.clientWidth - 120, 250);
    prev.addEventListener("click", () => track.scrollBy({ left: -step() }));
    next.addEventListener("click", () => track.scrollBy({ left: step() }));
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /** Picks up to `n` courses, preferring ones not shown in earlier rows. */
  function pick(pool, n, used) {
    const unique = [...new Set(pool)];
    const fresh = unique.filter((c) => !used.has(c));
    const out = [...fresh, ...unique.filter((c) => used.has(c))].slice(0, n);
    out.forEach((c) => used.add(c));
    return out;
  }
  const byRating = (a, b) => b.rating - a.rating || b.ratings - a.ratings;
  const byPopularity = (a, b) => b.ratings - a.ratings;
  const matches = (c, q) => [c.title, c.authors.join(" "), c.tags, TAB_LABELS[c.tab]].join(" ").toLowerCase().includes(q.toLowerCase());

  function buildRows() {
    const used = new Set();
    const { interests } = getProfile();
    const rows = [];

    // 1. Recommended: the learner's interests first, else the best course in each subject
    let rec;
    if (interests.length) {
      rec = interests.flatMap((t) => ALL.filter((c) => c.tab === t).sort(byRating));
      rec = [...rec, ...ALL.filter((c) => c.trending).sort(byRating)];
    } else {
      const tabs = Object.keys(TAB_LABELS);
      const sorted = tabs.map((t) => ALL.filter((c) => c.tab === t).sort(byRating));
      rec = [];
      for (let i = 0; i < 3; i++) sorted.forEach((list) => { if (list[i]) rec.push(list[i]); });
    }
    rows.push({ id: "recommended", title: "Recommended for you", courses: pick(rec, 10, used) });

    // 2. Recent searches (saved from this page's search box), with sensible defaults
    const searches = readList("lhq-searches").filter((q) => typeof q === "string" && q.trim());
    const terms = searches.length ? searches.slice(0, 3) : ["JavaScript", "Python"];
    let found = terms.flatMap((q) => ALL.filter((c) => matches(c, q)).sort(byRating));
    if (found.length < 6) found = [...found, ...ALL.filter((c) => c.trending).sort(byPopularity)];
    rows.push({ id: "searches", title: "Based on your recent searches", courses: pick(found, 10, used) });

    // 3. Because you viewed … (last course opened on the course page)
    const viewed = bySlug(readJSON("lhq-viewed") || "") || bySlug("agentic-ai-build-autonomous-agents-with-tools-and-memory");
    const words = viewed.tags.toLowerCase().split(/\s+/);
    const similar = ALL.filter((c) => c !== viewed)
      .map((c) => ({ c, score: (c.tab === viewed.tab ? 3 : 0) + words.filter((w) => c.tags.toLowerCase().split(/\s+/).includes(w)).length }))
      .filter((x) => x.score > 0).sort((a, b) => b.score - a.score || byRating(a.c, b.c)).map((x) => x.c);
    rows.push({
      id: "viewed",
      titleHTML: `Because you viewed <q><a href="${courseUrl(viewed)}">${escapeHTML(viewed.title)}</a></q>`,
      title: `Because you viewed ${viewed.title}`,
      courses: pick(similar, 10, used),
    });

    // 4. Trending
    const trending = [...new Set(ALL.filter((c) => c.trending).sort(byPopularity).concat(ALL.slice().sort(byPopularity)))].slice(0, 10);
    trending.forEach((c) => used.add(c));
    rows.push({ id: "trending", title: "Trending Courses", courses: trending });

    // 5. What people who learn <subject> take next
    const nextTabs = NEXT_STEPS[viewed.tab] || NEXT_STEPS.ai;
    const nextPool = [];
    for (let i = 0; i < 4; i++) nextTabs.forEach((t) => { const l = ALL.filter((c) => c.tab === t).sort(byRating); if (l[i]) nextPool.push(l[i]); });
    rows.push({ id: "next", title: `What people who learn ${TOPIC_NAMES[viewed.tab]} take next`, courses: pick(nextPool, 10, used) });

    $("#rows").innerHTML = rows.map((r) => `
      <section class="row" id="${r.id}" aria-labelledby="${r.id}-title">
        <h2 class="row__title" id="${r.id}-title">${r.titleHTML || escapeHTML(r.title)}</h2>
        ${carousel(r.courses, r.title)}
      </section>`).join("");
    $$("#rows .carousel").forEach(initCarousel);
  }

  /* =========================================================
     SKILLS TABS + TOPICS
     ========================================================= */
  function initSkills() {
    const tabs = ["ai", "python", "excel", "marketing", "agentic", "aws"];
    const list = $("#skills-tabs");
    const panel = $("#skills-panel");
    list.innerHTML = tabs.map((t, i) =>
      `<button type="button" class="tab" role="tab" id="skill-tab-${t}" data-tab="${t}" aria-controls="skills-panel" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${escapeHTML(TAB_LABELS[t])}</button>`).join("");
    const show = (t) => {
      $$(".tab", list).forEach((b) => {
        const on = b.dataset.tab === t;
        b.setAttribute("aria-selected", String(on));
        b.tabIndex = on ? 0 : -1;
      });
      panel.setAttribute("aria-labelledby", "skill-tab-" + t);
      const courses = ALL.filter((c) => c.tab === t).sort(byPopularity);
      const q = t === "aws" ? "aws" : t === "agentic" ? "agentic" : TAB_LABELS[t].replace(/\s*\(AI\)/, "");
      panel.innerHTML = carousel(courses, TAB_LABELS[t] + " courses") +
        `<a class="skills__more" href="${SEARCH}${encodeURIComponent(q)}">Show all ${escapeHTML(TAB_LABELS[t])} courses ${icon("i-arrow-right")}</a>`;
      initCarousel($(".carousel", panel));
    };
    list.addEventListener("click", (e) => { const b = e.target.closest(".tab"); if (b) show(b.dataset.tab); });
    list.addEventListener("keydown", (e) => {
      if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
      const btns = $$(".tab", list);
      let i = btns.indexOf(document.activeElement);
      if (e.key === "ArrowRight") i = (i + 1) % btns.length;
      if (e.key === "ArrowLeft") i = (i - 1 + btns.length) % btns.length;
      if (e.key === "Home") i = 0;
      if (e.key === "End") i = btns.length - 1;
      e.preventDefault();
      btns[i].focus();
      show(btns[i].dataset.tab);
    });
    show(tabs[0]);
  }

  function renderTopics() {
    $("#topics").innerHTML = TOPICS.map(([ic, label, q]) => `
      <li><a class="topic" href="${SEARCH}${encodeURIComponent(q)}">${icon(ic)}<span>${escapeHTML(label)}</span><svg class="topic__arrow" aria-hidden="true"><use href="#i-arrow-right"/></svg></a></li>`).join("");
  }

  /* =========================================================
     HEADER POP-OVERS (wishlist, cart, notifications, account)
     ========================================================= */
  function miniItem(c) {
    return `<li><a class="pop__item" href="${courseUrl(c)}">
      <span class="placeholder" style="${thumbStyle(c)}" aria-hidden="true"></span>
      <span><span class="pop__item-title">${escapeHTML(c.title)}</span><span class="pop__item-meta">${escapeHTML(c.authors.join(", "))} · ${naira(c.price)}</span></span>
    </a></li>`;
  }

  function renderSaved() {
    const wish = readList("lhq-wishlist").map(bySlug).filter(Boolean);
    const cart = readList("lhq-cart").map(bySlug).filter(Boolean);
    const setCount = (id, n) => { const el = $(id); el.textContent = n; el.hidden = !n; };
    setCount("#count-wishlist", wish.length);
    setCount("#count-cart", cart.length);
    $('[data-pop="wishlist"]').setAttribute("aria-label", `Wishlist, ${wish.length} course${wish.length === 1 ? "" : "s"}`);
    $('[data-pop="cart"]').setAttribute("aria-label", `Cart, ${cart.length} course${cart.length === 1 ? "" : "s"}`);
    $("#list-wishlist").innerHTML = wish.length ? wish.map(miniItem).join("")
      : `<li class="pop__empty">Your wishlist is empty. Tap the heart on any course page to save it here.</li>`;
    $("#list-cart").innerHTML = cart.length ? cart.map(miniItem).join("")
      : `<li class="pop__empty">Your cart is empty. <a href="#recommended">Keep browsing</a></li>`;
    const total = $("#cart-total");
    total.hidden = !cart.length;
    total.innerHTML = `<span>Total</span><strong>${naira(cart.reduce((a, c) => a + c.price, 0))}</strong>`;
  }

  function renderAlerts() {
    const read = readJSON("lhq-alerts-read") === true;
    $("#alerts-dot").hidden = read;
    $('[data-pop="alerts"]').setAttribute("aria-label", read ? "Notifications" : `Notifications, ${ALERTS.length} unread`);
    $("#list-alerts").innerHTML = ALERTS.map(([title, text, when]) => `
      <li class="pop__item${read ? "" : " is-unread"}"><span class="alert-dot" aria-hidden="true"></span>
        <span><span class="pop__item-title">${escapeHTML(title)}</span><span class="pop__item-meta">${escapeHTML(text)}</span><span class="pop__item-meta">${when}</span></span></li>`).join("");
  }

  let openPop = null;
  function closePops(focusButton) {
    if (!openPop) return;
    const btn = $(`[data-pop="${openPop}"]`);
    btn.setAttribute("aria-expanded", "false");
    $("#" + btn.getAttribute("aria-controls")).hidden = true;
    if (focusButton) btn.focus();
    openPop = null;
  }
  function togglePop(name) {
    const same = openPop === name;
    closePops(false);
    if (same) return;
    closeMobileNav();
    const btn = $(`[data-pop="${name}"]`);
    btn.setAttribute("aria-expanded", "true");
    $("#" + btn.getAttribute("aria-controls")).hidden = false;
    openPop = name;
  }

  function initPops() {
    $$("[data-pop]").forEach((btn) => btn.addEventListener("click", (e) => { e.stopPropagation(); togglePop(btn.dataset.pop); }));
    $$("[data-open-pop]").forEach((btn) => btn.addEventListener("click", (e) => { e.stopPropagation(); togglePop(btn.dataset.openPop); }));
    $$(".pop__panel").forEach((p) => p.addEventListener("click", (e) => {
      if (e.target.closest("a")) closePops(false); // following a link closes the panel
      e.stopPropagation();
    }));
    document.addEventListener("click", () => closePops(false));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && openPop) closePops(true); });

    $("#alerts-read").addEventListener("click", () => { writeJSON("lhq-alerts-read", true); renderAlerts(); });

    $("#logout").addEventListener("click", () => {
      if (loggedIn) { try { localStorage.removeItem("lhq-session"); } catch (_) {} }
      window.location.href = "../login/login.html";
    });

    // Wishlist / cart can change in another tab (e.g. on a course page)
    window.addEventListener("storage", (e) => { if (e.key === "lhq-wishlist" || e.key === "lhq-cart") renderSaved(); });
    window.addEventListener("pageshow", renderSaved);
  }

  /* =========================================================
     OCCUPATION AND INTERESTS
     ========================================================= */
  function initProfile() {
    const dialog = $("#profile-dialog");
    const form = $("#profile-form");
    $("#interest-chips").innerHTML = Object.keys(TOPIC_NAMES).map((t) =>
      `<input type="checkbox" id="int-${t}" name="interests" value="${t}" /><label for="int-${t}">${escapeHTML(TOPIC_NAMES[t])}</label>`).join("");

    const open = () => {
      closePops(false);
      const { occupation, interests } = getProfile();
      form.occupation.value = occupation;
      $$('input[name="interests"]', form).forEach((i) => { i.checked = interests.includes(i.value); });
      $("#profile-error").textContent = "";
      if (typeof dialog.showModal === "function") dialog.showModal(); else dialog.setAttribute("open", "");
      form.occupation.focus();
    };
    const close = () => { if (typeof dialog.close === "function") dialog.close(); else dialog.removeAttribute("open"); };

    $$("[data-edit-profile]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); open(); }));
    $$("[data-close-dialog]", dialog).forEach((b) => b.addEventListener("click", close));
    dialog.addEventListener("click", (e) => { if (e.target === dialog) close(); });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const occupation = form.occupation.value.trim();
      const interests = $$('input[name="interests"]:checked', form).map((i) => i.value);
      if (!occupation && !interests.length) {
        $("#profile-error").textContent = "Add an occupation or pick at least one interest.";
        form.occupation.focus();
        return;
      }
      writeJSON("lhq-profile", { occupation, interests });
      close();
      renderProfileLine();
      buildRows();
      toast(interests.length ? "Saved. Your recommendations now follow your interests." : "Saved.");
    });
  }

  /* =========================================================
     SHARED HEADER / FOOTER (same as the other pages)
     ========================================================= */
  function initSearch() {
    $$('form[data-search="courses"]').forEach((form) => {
      form.addEventListener("submit", (e) => {
        const input = $("input", form);
        const q = input.value.trim();
        if (!q) { e.preventDefault(); input.focus(); return; }
        // Remember it for "Based on your recent searches"; the form then goes to the landing page with ?q=…
        const list = readList("lhq-searches").filter((s) => typeof s === "string" && s.toLowerCase() !== q.toLowerCase());
        writeJSON("lhq-searches", [q, ...list].slice(0, 5));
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
    navToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      closePops(false);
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
    if (loggedIn && !input.value) input.value = session.email;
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
    renderUser();
    renderProfileLine();
    renderCategories();
    buildRows();
    initSkills();
    renderTopics();
    renderSaved();
    renderAlerts();
    initPops();
    initProfile();
    initSearch();
    initMobileNav();
    initHeader();
    initNewsletter();
    initSettings();
  });
})();
