/* =========================================================
   LearnHQ cart page (signed in) behaviour
   - Lists the courses in localStorage "lhq-cart" (written by the course page), empty state when none
   - Remove / Save for Later ("lhq-saved") / Move to Wishlist ("lhq-wishlist"), each with Undo
   - Order summary worked out from the real cart: subtotal, 20% discount, demo promo code, total
   - "You might also like" carousel; checkout is demo only
   - Signed-in header (notifications, account pop-overs) and category bar, same as the home page
   - Shared footer behaviour (newsletter, settings)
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

  /* Toast with an optional action button (used for "Undo") */
  let toastTimer;
  let toastAction = null;
  function toast(message, action) {
    const el = $("#toast");
    if (!el) return;
    $("#toast-text").textContent = message;
    const btn = $("#toast-action");
    toastAction = action ? action.run : null;
    btn.hidden = !action;
    if (action) btn.textContent = action.label;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; toastAction = null; }, action ? 6000 : 3200);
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
    const inits = name ? initials(name) : "";
    $$("[data-user-name]").forEach((el) => { el.textContent = name || "Guest learner"; });
    $$("[data-user-email]").forEach((el) => { el.textContent = loggedIn ? session.email : "You're not logged in"; });
    $$("[data-initials]").forEach((el) => {
      el.textContent = inits;
      el.parentElement.classList.toggle("has-initials", !!inits);
    });
    $("#logout").textContent = loggedIn ? "Log out" : "Log in";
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
     CART
     ========================================================= */
  const DISCOUNT_RATE = 0.2;                  // "Discount (-20%)" from the wireframe
  const PROMOS = { LEARNHQ10: 0.1 };          // demo promo code: extra 10% off after the discount

  // Lecture count and length, worked out the same way as course/script.js (keep in sync)
  const TEMPLATE_SHAPE = [[4, 32], [6, 58], [7, 74], [7, 80], [6, 72], [5, 55], [5, 60], [4, 48]];
  function courseStats(c) {
    if (c === FEATURED) return { lectures: 68, minutes: 1110 };
    const factor = 0.8 + (c.id % 6) * 0.1;
    return {
      lectures: TEMPLATE_SHAPE.reduce((a, [n]) => a + n, 0),
      minutes: TEMPLATE_SHAPE.reduce((a, [, base]) => a + Math.round(base * factor), 0),
    };
  }
  function fmtMinutes(total) {
    const h = Math.floor(total / 60);
    const m = total % 60;
    if (!h) return `${m}m`;
    return m ? `${h}h ${m}m` : `${h}h`;
  }

  function thumbStyle(c) {
    const [a, b] = THUMBS[c.tab] || THUMBS.ai;
    return `background-image: radial-gradient(circle at 20% 20%, rgba(255,255,255,.18), transparent 40%), radial-gradient(circle at 85% 85%, rgba(52,211,153,.3), transparent 45%), linear-gradient(135deg, ${a} 0%, ${b} 100%)`;
  }

  /** Unique slugs from a stored list, in the order they were added. */
  const uniqueList = (key) => {
    const seen = new Set();
    return readList(key).filter((s) => typeof s === "string" && !seen.has(s) && seen.add(s));
  };
  const cartSlugs = () => uniqueList("lhq-cart").filter(bySlug);
  // A course that is back in the cart is not also shown under "Saved for later"
  const laterSlugs = () => { const inCart = new Set(cartSlugs()); return uniqueList("lhq-saved").filter((s) => bySlug(s) && !inCart.has(s)); };

  const plural = (n, word) => `${num(n)} ${word}${n === 1 ? "" : "s"}`;

  function row(c, later) {
    const st = courseStats(c);
    const isNew = c.badge === "New";
    const t = escapeHTML(c.title);
    const actions = later
      ? `<button type="button" class="item__action" data-act="to-cart" aria-label="Move ${t} to cart">Move to Cart</button>
         <button type="button" class="item__action" data-act="remove-later" aria-label="Remove ${t} from saved for later">Remove</button>`
      : `<button type="button" class="item__action" data-act="remove" aria-label="Remove ${t} from cart">Remove</button>
         <button type="button" class="item__action" data-act="later" aria-label="Save ${t} for later">Save for Later</button>
         <button type="button" class="item__action" data-act="to-wish" aria-label="Move ${t} to wishlist">Move to Wishlist</button>`;
    return `
      <li class="item" data-slug="${escapeHTML(c.slug)}">
        <a href="${courseUrl(c)}" class="placeholder item__thumb" style="${thumbStyle(c)}" tabindex="-1" aria-hidden="true">
          <span class="placeholder__play placeholder__play--sm">${icon("i-play")}</span>
        </a>
        <div class="item__body">
          <h3 class="item__title"><a href="${courseUrl(c)}">${t}</a></h3>
          <p class="item__author">${escapeHTML(c.authors.join(", "))}</p>
          <p class="item__stats">${plural(st.lectures, "Lecture")} <span aria-hidden="true">•</span> ${fmtMinutes(st.minutes)} total <span aria-hidden="true">•</span> All levels</p>
          <div class="item__meta">
            <span class="badge${isNew ? " badge--new" : ""}">${escapeHTML(c.badge)}</span>
            <span class="chip" aria-label="Rated ${c.rating.toFixed(1)} out of 5">${icon("i-star")}<b>${c.rating.toFixed(1)}</b></span>
            <span class="chip">${num(c.ratings)} Ratings</span>
          </div>
        </div>
        <div class="item__actions">${actions}</div>
        <p class="item__price"><strong>${naira(c.price)}</strong><s aria-label="Original price ${naira(c.oldPrice)}">${naira(c.oldPrice)}</s></p>
      </li>`;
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

  /* ---------- Totals ---------- */
  const readPromo = () => { const p = readJSON("lhq-promo"); return typeof p === "string" && PROMOS[p] ? p : ""; };

  function totals(courses) {
    const subtotal = courses.reduce((a, c) => a + c.price, 0);
    const discount = Math.round(subtotal * DISCOUNT_RATE);
    const code = readPromo();
    const promo = code ? Math.round((subtotal - discount) * PROMOS[code]) : 0;
    return { subtotal, discount, code, promo, total: subtotal - discount - promo };
  }

  function renderSummary(courses) {
    const t = totals(courses);
    $("#sum-subtotal").textContent = naira(t.subtotal);
    $("#sum-discount-label").textContent = `Discount (-${Math.round(DISCOUNT_RATE * 100)}%)`;
    $("#sum-discount").textContent = "-" + naira(t.discount);
    $("#sum-promo-row").hidden = !t.code;
    if (t.code) {
      $("#sum-promo-label").textContent = `Promo ${t.code} (-${Math.round(PROMOS[t.code] * 100)}%)`;
      $("#sum-promo").textContent = "-" + naira(t.promo);
    }
    $("#sum-total").textContent = naira(t.total);
    const input = $("#promo-code");
    const msg = $("#promo-msg");
    if (t.code) {
      input.value = t.code;
      input.readOnly = true;
      $("#promo-btn").textContent = "Remove";
      if (!msg.classList.contains("is-error")) {
        msg.className = "promo__msg is-success";
        msg.textContent = `${t.code} applied. You save an extra ${naira(t.promo)}.`;
      }
    } else {
      input.readOnly = false;
      $("#promo-btn").textContent = "Apply";
      if (msg.classList.contains("is-success")) { msg.className = "promo__msg"; msg.textContent = ""; }
    }
  }

  /* ---------- Render ---------- */
  function renderCart() {
    const courses = cartSlugs().map(bySlug);
    const later = laterSlugs().map(bySlug);
    const n = courses.length;

    $("#cart-title").textContent = n ? `${plural(n, "Course")} in Cart` : "Cart";
    $("#cart-list").innerHTML = courses.map((c) => row(c, false)).join("");
    $("#cart-list").hidden = !n;
    $("#cart-empty").hidden = n > 0;
    $("#summary").hidden = !n;
    $("#cart-layout").classList.toggle("is-empty", !n);

    $("#later").hidden = !later.length;
    $("#later-title").textContent = `Saved for later (${later.length})`;
    $("#later-list").innerHTML = later.map((c) => row(c, true)).join("");

    if (n) renderSummary(courses);
    renderCounts();
  }

  function renderCounts() {
    const n = cartSlugs().length;
    const cc = $("#count-cart");
    cc.textContent = n;
    cc.hidden = !n;
    $("#nav-cart").setAttribute("aria-label", `Cart, ${plural(n, "course")}`);
    const w = uniqueList("lhq-wishlist").filter(bySlug).length;
    const wc = $("#count-wishlist");
    wc.textContent = w;
    wc.hidden = !w;
    $("#nav-wishlist").setAttribute("aria-label", `Wishlist, ${plural(w, "course")}`);
  }

  /** Up to 10 courses not in the cart or saved list, same subjects first, best rated first. */
  function renderAlso() {
    const taken = new Set([...cartSlugs(), ...laterSlugs()]);
    const tabs = new Set([...taken].map((s) => bySlug(s).tab));
    const score = (c) => (tabs.has(c.tab) ? 10 : 0) + (c.trending ? 1 : 0) + c.rating;
    const list = ALL.filter((c) => !taken.has(c.slug)).sort((a, b) => score(b) - score(a) || b.ratings - a.ratings).slice(0, 10);
    $("#also").hidden = !list.length;
    $("#also-track").innerHTML = list.map(card).join("");
    updateCarousel();
  }

  let updateCarousel = () => {};
  function initCarousel() {
    const root = $("#also-carousel");
    const track = $(".carousel__track", root);
    const prev = $(".carousel__btn--prev", root);
    const next = $(".carousel__btn--next", root);
    updateCarousel = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
    };
    const step = () => Math.max(track.clientWidth - 120, 250);
    prev.addEventListener("click", () => track.scrollBy({ left: -step() }));
    next.addEventListener("click", () => track.scrollBy({ left: step() }));
    track.addEventListener("scroll", () => updateCarousel(), { passive: true });
    window.addEventListener("resize", () => updateCarousel());
  }

  /* ---------- Actions ---------- */
  /** Writes `slug` out of `fromKey` (and into `toKey`), with an Undo that puts both lists back. */
  function move(slug, fromKey, toKey, message, btn) {
    const before = { [fromKey]: readList(fromKey) };
    if (toKey) before[toKey] = readList(toKey);
    writeJSON(fromKey, before[fromKey].filter((s) => s !== slug));
    if (toKey) writeJSON(toKey, [...before[toKey].filter((s) => s !== slug), slug]);

    // Keep keyboard focus nearby: same action on the next row, else the next sensible control
    const listEl = btn.closest(".cart__list");
    const act = btn.dataset.act;
    const rows = $$(".item", listEl);
    const pos = rows.indexOf(btn.closest(".item"));
    btn.closest(".item").classList.add("is-removing");
    setTimeout(() => {
      renderCart();
      renderAlso();
      const left = $$(".item", listEl);
      const target = left[Math.min(pos, left.length - 1)];
      if (target) $(`[data-act="${act}"]`, target).focus();
      else if (!$("#cart-empty").hidden && listEl.id === "cart-list") $("#cart-empty a").focus();
      else $("#cart-title").focus();
    }, 180);

    toast(message, {
      label: "Undo",
      run: () => {
        Object.entries(before).forEach(([k, v]) => writeJSON(k, v));
        renderCart();
        renderAlso();
        $("#cart-title").focus();
        toast("Change undone.");
      },
    });
  }

  function initCart() {
    $("#cart-title").tabIndex = -1;

    $("#cart-layout").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const slug = btn.closest(".item").dataset.slug;
      const c = bySlug(slug);
      const name = `“${c.title}”`;
      switch (btn.dataset.act) {
        case "remove": move(slug, "lhq-cart", null, `Removed ${name} from your cart.`, btn); break;
        case "later": move(slug, "lhq-cart", "lhq-saved", `Saved ${name} for later.`, btn); break;
        case "to-wish": move(slug, "lhq-cart", "lhq-wishlist", `Moved ${name} to your wishlist.`, btn); break;
        case "to-cart": move(slug, "lhq-saved", "lhq-cart", `Moved ${name} back to your cart.`, btn); break;
        case "remove-later": move(slug, "lhq-saved", null, `Removed ${name} from saved for later.`, btn); break;
      }
    });

    // Promo code (demo): LEARNHQ10 takes a further 10% off
    const form = $("#promo-form");
    const input = $("#promo-code");
    const msg = $("#promo-msg");
    const setMsg = (text, type) => {
      msg.textContent = text;
      msg.className = "promo__msg" + (type ? " is-" + type : "");
      input.setAttribute("aria-invalid", String(type === "error"));
    };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (readPromo()) { // button reads "Remove"
        try { localStorage.removeItem("lhq-promo"); } catch (_) {}
        input.value = "";
        setMsg("Promo code removed.", "");
        renderCart();
        input.focus();
        return;
      }
      const code = input.value.trim().toUpperCase().replace(/\s+/g, "");
      if (!code) { setMsg("Please enter a promo code.", "error"); input.focus(); return; }
      if (!PROMOS[code]) { setMsg(`“${code}” isn't a valid promo code. Check the spelling and try again.`, "error"); input.focus(); return; }
      writeJSON("lhq-promo", code);
      setMsg("", "");
      renderCart();
    });
    input.addEventListener("input", () => { if (msg.classList.contains("is-error")) setMsg("", ""); });

    $("#checkout").addEventListener("click", () => {
      const t = totals(cartSlugs().map(bySlug));
      toast(`Checkout isn't switched on yet. Your total is ${naira(t.total)}, and your cart is saved.`);
    });

    $("#toast-action").addEventListener("click", () => {
      const run = toastAction;
      toastAction = null;
      $("#toast").hidden = true;
      if (run) run();
    });

    // The cart can change in another tab (e.g. on a course page)
    window.addEventListener("storage", (e) => {
      if (["lhq-cart", "lhq-saved", "lhq-wishlist", "lhq-promo"].includes(e.key)) { renderCart(); renderAlso(); }
    });
    window.addEventListener("pageshow", (e) => { if (e.persisted) { renderCart(); renderAlso(); } });
  }

  /* =========================================================
     HEADER POP-OVERS (notifications, account)
     ========================================================= */
  const ALERTS = [
    ["New lectures added", "“Agentic AI: Build Autonomous Agents with Tools and Memory” has 4 new lectures on memory.", "2h ago"],
    ["Price drop on a course you viewed", "“Python for Absolute Beginners” is now ₦7,900.", "Yesterday"],
    ["Welcome to LearnHQ", "Add your occupation and interests so we can recommend better courses.", "3 days ago"],
  ];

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
    renderCategories();
    initCarousel();
    renderCart();
    renderAlso();
    renderAlerts();
    initPops();
    initCart();
    initSearch();
    initMobileNav();
    initHeader();
    initNewsletter();
    initSettings();
  });
})();
