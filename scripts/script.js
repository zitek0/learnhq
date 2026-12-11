/* =========================================================
   LearnHQ landing page behaviour
   - Course data + rendering (trending carousel, skill tabs)
   - Course search (nav search + in-demand skill shortcuts)
   - Carousels (buttons, keyboard, disabled states)
   - Reviews: filters, search, sort, write a review
   - Mobile nav, newsletter validation, stats count-up
   ========================================================= */
(function () {
  "use strict";

  /* ---------- Helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const escapeHTML = (str) =>
    String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  /** Escape text, then wrap matches of `query` in <mark>. */
  function highlight(text, query) {
    const safe = escapeHTML(text);
    const q = query.trim();
    if (!q) return safe;
    const re = new RegExp("(" + escapeRegExp(escapeHTML(q)) + ")", "gi");
    return safe.replace(re, "<mark>$1</mark>");
  }

  const naira = (n) => "₦" + n.toLocaleString("en-NG");
  const fmtDate = (iso) =>
    new Date(iso + "T00:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const icon = (id) => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;

  let toastTimer;
  function toast(message) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
  }

  /* ---------- Data ---------- */
  const GRADIENTS = [
    ["#4338ca", "#1e1b4b"],
    ["#6366f1", "#312e81"],
    ["#0f766e", "#1e1b4b"],
    ["#b45309", "#312e81"],
    ["#7c3aed", "#1e1b4b"],
    ["#2563eb", "#1e1b4b"],
  ];

  const TAB_LABELS = {
    ai: "Artificial Intelligence (AI)",
    python: "Python",
    excel: "Microsoft Excel",
    marketing: "Digital Marketing",
    agentic: "Agentic AI",
    aws: "Amazon AWS",
  };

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
    id: i,
    title: c[0], author: c[1], tab: c[2], tags: c[3],
    rating: c[4], ratings: c[5], price: c[6], oldPrice: c[7], badge: c[8], trending: c[9],
    gradient: GRADIENTS[i % GRADIENTS.length],
  }));

  const REVIEWS = [
    { name: "Cris M.", role: "AI Essentials graduate", rating: 5, date: "2026-06-24", flagged: false,
      text: "LearnHQ was truly a game-changer and a great guide for me as we brought Dimensional to life." },
    { name: "Adaeze N.", role: "Python for Beginners student", rating: 4, date: "2026-06-18", flagged: false,
      text: "Clear lessons, short videos and real projects. I built my first automation script in a week." },
    { name: "Bola T.", role: "Excel Masterclass graduate", rating: 4, date: "2026-06-11", flagged: false,
      text: "The dashboards module alone saved my team hours every month. Paying in Naira made it easy." },
    { name: "Samuel K.", role: "AWS Cloud Practitioner", rating: 5, date: "2026-05-30", flagged: false,
      text: "Passed my certification on the first try. The practice exams were exactly what I needed." },
    { name: "Hadiza U.", role: "Digital Marketing student", rating: 3, date: "2026-05-21", flagged: true,
      text: "Good content overall, but some marketing videos felt a bit long. Still learned a lot about SEO." },
    { name: "Ifeanyi O.", role: "Agentic AI graduate", rating: 5, date: "2026-05-09", flagged: false,
      text: "I now build AI agents for clients. The instructors answer questions fast and the community is great." },
    { name: "Grace A.", role: "Teacher on LearnHQ", rating: 5, date: "2026-04-27", flagged: false,
      text: "Uploading my course was simple and I earned my first sales within days. Great platform for teachers." },
    { name: "Peter E.", role: "Machine Learning student", rating: 2, date: "2026-04-14", flagged: true,
      text: "Video playback was slow on my network at first. Support helped me switch to lower quality quickly." },
  ];

  /* ---------- Course cards ---------- */
  function placeholderStyle([a, b]) {
    return `background: radial-gradient(circle at 20% 20%, rgba(255,255,255,.18), transparent 40%), radial-gradient(circle at 85% 85%, rgba(245,158,11,.35), transparent 45%), linear-gradient(135deg, ${a} 0%, ${b} 100%);`;
  }

  function courseCard(course, query = "") {
    const badgeClass = course.badge === "New" ? "badge badge--fill badge--new" : "badge badge--fill";
    return `
      <li>
        <article class="course-card">
          <a href="#" class="placeholder course-card__thumb" style="${placeholderStyle(course.gradient)}" aria-label="Preview ${escapeHTML(course.title)}">
            <span class="course-card__tag">${escapeHTML(TAB_LABELS[course.tab].replace(" (AI)", ""))}</span>
            <span class="placeholder__play">${icon("i-play")}</span>
          </a>
          <h3 class="course-card__title"><a href="#">${highlight(course.title, query)}</a></h3>
          <p class="course-card__author">${highlight(course.author, query)}</p>
          <div class="course-card__meta">
            <span class="${badgeClass}">${escapeHTML(course.badge)}</span>
            <span class="badge" aria-label="Rated ${course.rating} out of 5">${icon("i-star")}${course.rating.toFixed(1)}</span>
            <span class="badge badge--grow">${course.ratings.toLocaleString("en-US")} Ratings</span>
          </div>
          <p class="course-card__price">
            <strong>${naira(course.price)}</strong>
            <s aria-label="Original price ${naira(course.oldPrice)}">${naira(course.oldPrice)}</s>
          </p>
        </article>
      </li>`;
  }

  /* ---------- Carousels ---------- */
  function updateCarouselButtons(track) {
    const id = track.id;
    const prev = $$(`[data-carousel-prev="${id}"]`);
    const next = $$(`[data-carousel-next="${id}"]`);
    const max = track.scrollWidth - track.clientWidth;
    const atStart = track.scrollLeft <= 4;
    const atEnd = track.scrollLeft >= max - 4;
    prev.forEach((b) => { b.disabled = atStart; });
    next.forEach((b) => { b.disabled = atEnd || max <= 4; });
  }

  function scrollCarousel(track, dir) {
    const item = track.firstElementChild;
    if (!item) return;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = item.getBoundingClientRect().width + gap;
    const perPage = Math.max(1, Math.floor((track.clientWidth + gap) / step));
    track.scrollBy({ left: dir * step * perPage, behavior: prefersReducedMotion ? "auto" : "smooth" });
  }

  function initCarousels() {
    $$(".carousel__track").forEach((track) => {
      track.addEventListener("scroll", () => updateCarouselButtons(track), { passive: true });
      track.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); scrollCarousel(track, 1); }
        if (e.key === "ArrowLeft") { e.preventDefault(); scrollCarousel(track, -1); }
      });
      updateCarouselButtons(track);
    });
    document.addEventListener("click", (e) => {
      const prev = e.target.closest("[data-carousel-prev]");
      const next = e.target.closest("[data-carousel-next]");
      const btn = prev || next;
      if (!btn) return;
      const track = document.getElementById(btn.dataset.carouselPrev || btn.dataset.carouselNext);
      if (track) scrollCarousel(track, prev ? -1 : 1);
    });
    window.addEventListener("resize", () => $$(".carousel__track").forEach(updateCarouselButtons));
  }

  function resetTrack(track) {
    track.scrollLeft = 0;
    updateCarouselButtons(track);
  }

  /* ---------- Trending + course search ---------- */
  const trendingTrack = $("#trending-track");
  const trendingTitle = $("#trending-title");
  const searchNote = $("#course-search-note");

  function renderTrending() {
    trendingTrack.innerHTML = COURSES.filter((c) => c.trending).map((c) => courseCard(c)).join("");
    trendingTitle.textContent = "Trending Courses";
    searchNote.hidden = true;
    resetTrack(trendingTrack);
  }

  function searchCourses(rawQuery) {
    const query = rawQuery.trim();
    if (!query) { renderTrending(); return; }
    const q = query.toLowerCase();
    const results = COURSES.filter((c) =>
      [c.title, c.author, c.tags, TAB_LABELS[c.tab]].join(" ").toLowerCase().includes(q)
    );
    trendingTitle.textContent = `Results for “${query}”`;
    trendingTrack.innerHTML = results.map((c) => courseCard(c, query)).join("");
    searchNote.innerHTML = (results.length
      ? `${results.length} course${results.length === 1 ? "" : "s"} found.`
      : `No courses found for “${escapeHTML(query)}”.`) +
      ` <button type="button" data-clear-search>Show trending courses</button>`;
    searchNote.hidden = false;
    resetTrack(trendingTrack);
    $("#trending").scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
  }

  function initCourseSearch() {
    $$('form[data-search="courses"]').forEach((form) => {
      const input = $("input", form);
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        // keep desktop and mobile search boxes in sync
        $$('form[data-search="courses"] input').forEach((i) => { i.value = input.value; });
        closeMobileNav();
        searchCourses(input.value);
      });
      input.addEventListener("search", () => { if (!input.value) renderTrending(); });
    });

    $$(".skill-link[data-query]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        $$('form[data-search="courses"] input').forEach((i) => { i.value = link.dataset.query; });
        searchCourses(link.dataset.query);
      });
    });

    searchNote.addEventListener("click", (e) => {
      if (!e.target.closest("[data-clear-search]")) return;
      $$('form[data-search="courses"] input').forEach((i) => { i.value = ""; });
      renderTrending();
    });
  }

  /* ---------- Skill tabs ---------- */
  const tabs = $$(".tab");
  const tabPanel = $("#skills-panel");
  const skillsTrack = $("#skills-track");
  const indicator = $(".tabs__indicator");

  function moveIndicator(tab) {
    if (!tab || !indicator) return;
    indicator.style.width = tab.offsetWidth + "px";
    indicator.style.transform = `translateX(${tab.offsetLeft}px)`;
  }

  function activateTab(tab, { focus = false } = {}) {
    tabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", String(active));
      t.tabIndex = active ? 0 : -1;
    });
    tabPanel.setAttribute("aria-labelledby", tab.id);
    moveIndicator(tab);
    tab.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (focus) tab.focus();

    const render = () => {
      skillsTrack.innerHTML = COURSES.filter((c) => c.tab === tab.dataset.tab).map((c) => courseCard(c)).join("");
      resetTrack(skillsTrack);
    };
    if (prefersReducedMotion || !skillsTrack.children.length) { render(); return; }
    tabPanel.classList.add("is-switching");
    setTimeout(() => { render(); tabPanel.classList.remove("is-switching"); }, 180);
  }

  function initTabs() {
    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => activateTab(tab));
      tab.addEventListener("keydown", (e) => {
        let next = null;
        if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
        if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === "Home") next = tabs[0];
        if (e.key === "End") next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); activateTab(next, { focus: true }); }
      });
    });

    $$("[data-goto-tab]").forEach((link) => {
      link.addEventListener("click", (e) => {
        const tab = tabs.find((t) => t.dataset.tab === link.dataset.gotoTab);
        if (!tab) return;
        e.preventDefault();
        activateTab(tab);
        $("#skills").scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
      });
    });

    activateTab(tabs[0]);
    // enable the sliding animation only after the first position is set
    requestAnimationFrame(() => requestAnimationFrame(() => $(".tabs").classList.add("is-ready")));
    window.addEventListener("resize", () => moveIndicator($(".tab.is-active")));
    // fonts change tab widths once loaded
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => moveIndicator($(".tab.is-active")));
  }

  /* ---------- Reviews ---------- */
  const reviewState = { filter: "all", query: "", sort: "recent" };
  const reviewsTrack = $("#reviews-track");
  const reviewsEmpty = $("#reviews-empty");
  const AVATAR_COLORS = ["#4338ca", "#b45309", "#0f766e", "#7c3aed", "#be123c", "#2563eb"];

  function stars(rating) {
    let out = "";
    for (let i = 1; i <= 5; i++) out += icon(i <= rating ? "i-star" : "i-star-o");
    return out;
  }

  function initials(name) {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");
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
    resetTrack(reviewsTrack);
  }

  function initReviews() {
    $$(".chip[data-filter]").forEach((chip) => {
      chip.addEventListener("click", () => {
        $$(".chip[data-filter]").forEach((c) => {
          const on = c === chip;
          c.classList.toggle("is-active", on);
          c.setAttribute("aria-pressed", String(on));
        });
        reviewState.filter = chip.dataset.filter;
        renderReviews();
      });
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

    $("#review-sort").addEventListener("change", (e) => {
      reviewState.sort = e.target.value;
      renderReviews();
    });

    initReviewDialog();
    renderReviews();
  }

  function initReviewDialog() {
    const dialog = $("#review-dialog");
    const form = $("#review-form");
    const error = $("#review-error");
    const openBtn = $("#write-review-btn");
    if (!dialog || !form) return;

    const supportsDialog = typeof dialog.showModal === "function";

    openBtn.addEventListener("click", () => {
      form.reset();
      error.textContent = "";
      if (supportsDialog) dialog.showModal();
      else dialog.setAttribute("open", "");
      $("input[name=name]", form).focus();
    });

    const close = () => { if (supportsDialog) dialog.close(); else dialog.removeAttribute("open"); };
    $$("[data-close-dialog]", dialog).forEach((b) => b.addEventListener("click", close));
    dialog.addEventListener("click", (e) => { if (e.target === dialog) close(); });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const name = String(data.get("name") || "").trim();
      const role = String(data.get("role") || "").trim() || "LearnHQ learner";
      const text = String(data.get("text") || "").trim();
      const rating = Number(data.get("rating") || 5);

      if (!name) { error.textContent = "Please enter your name."; $("input[name=name]", form).focus(); return; }
      if (text.length < 10) { error.textContent = "Please write at least 10 characters."; $("textarea", form).focus(); return; }

      const today = new Date();
      const iso = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, "0"), String(today.getDate()).padStart(2, "0")].join("-");
      REVIEWS.unshift({ name, role, rating, text, date: iso, flagged: false });

      // show the new review: reset filters to All + Most Recent
      reviewState.filter = "all";
      reviewState.query = "";
      reviewState.sort = "recent";
      $("#review-search").value = "";
      $("#review-sort").value = "recent";
      $$(".chip[data-filter]").forEach((c) => {
        const on = c.dataset.filter === "all";
        c.classList.toggle("is-active", on);
        c.setAttribute("aria-pressed", String(on));
      });
      renderReviews();
      close();
      toast("Thanks! Your review has been posted.");
    });
  }

  /* ---------- Mobile nav ---------- */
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

  /* ---------- Header shadow ---------- */
  function initHeader() {
    const header = $(".site-header");
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 4);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Newsletter ---------- */
  function initNewsletter() {
    const form = $("#newsletter-form");
    const input = $("#newsletter-email");
    const msg = $("#newsletter-msg");
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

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

  /* ---------- Language / currency ---------- */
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
    renderTrending();
    initCarousels();
    initCourseSearch();
    initTabs();
    initReviews();
    initMobileNav();
    initHeader();
    initNewsletter();
    initSettings();
  });
})();
