/* =========================================================
   LearnHQ plans page behaviour ("LearnHQ Plans" in the header)
   - "Start subscription" opens a demo dialog: Monthly ₦7,500 or Yearly ₦75,000 (₦6,250 a month).
     Signed in: the choice is saved in "lhq-plan" ({ plan, billing, startedAt }) and the page shows it,
     with Cancel plan (+ Undo). Signed out: the dialog sends them to the role page to sign up first.
     No payment is taken.
   - Stats count up once when they scroll into view (skipped for reduced motion)
   - Signed out visitors: breadcrumb Home goes to the landing page and the footer banner shows the
     wireframe's "start" copy with Create Free Account (same as the learn more page)
   - Signed-in header (wishlist/cart counts, notifications, account pop-overs), same as the cart page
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
  const num = (n) => n.toLocaleString("en-US");
  const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");
  const plural = (n, word) => `${num(n)} ${word}${n === 1 ? "" : "s"}`;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let toastTimer;
  /** Shows a message; pass { label, onClick } for an action button such as Undo. */
  function toast(message, action) {
    const el = $("#toast");
    if (!el) return;
    $("#toast-text").textContent = message;
    const btn = $("#toast-action");
    btn.hidden = !action;
    btn.onclick = null;
    if (action) {
      btn.textContent = action.label;
      btn.onclick = () => { el.hidden = true; action.onClick(); };
    }
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, action ? 6000 : 3600);
  }

  const readJSON = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch (_) { return null; } };
  const writeJSON = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) { /* storage unavailable */ } };
  const readList = (key) => { const v = readJSON(key); return Array.isArray(v) ? v : []; };
  /** Unique slugs from a stored list (same rule as the cart and wishlist pages). */
  const uniqueList = (key) => {
    const seen = new Set();
    return readList(key).filter((s) => typeof s === "string" && !seen.has(s) && seen.add(s));
  };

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

  /** Header badges: courses saved in "lhq-wishlist" and "lhq-cart". */
  function renderCounts() {
    [["lhq-cart", "#count-cart", "#nav-cart", "Cart"], ["lhq-wishlist", "#count-wishlist", "#nav-wishlist", "Wishlist"]].forEach(([key, countSel, linkSel, label]) => {
      const n = uniqueList(key).length;
      const badge = $(countSel);
      badge.textContent = n;
      badge.hidden = !n;
      $(linkSel).setAttribute("aria-label", n ? `${label}, ${plural(n, "course")}` : label);
    });
  }

  /** Signed out: breadcrumb goes to the landing page and the banner invites them to sign up (wireframe copy). */
  function renderAudience() {
    if (loggedIn) return;
    $("#crumb-home").href = "../landing/index.html";
    $("#journey-title").textContent = "Ready to start your learning journey";
    $("#journey-text").textContent = "Join thousands of learners around the world and build in-demand skills with LearnHQ.";
    $("#journey-cta2").href = "../role/role.html";
    $("#journey-cta2-label").textContent = "Create Free Account";
  }

  /* =========================================================
     PERSONAL PLAN SUBSCRIPTION (demo) + STATS
     ========================================================= */
  const BILLING = {
    monthly: { label: "Monthly", price: "₦7,500 a month" },
    yearly: { label: "Yearly", price: "₦75,000 a year" },
  };
  /** The saved plan, only while signed in. */
  const readPlan = () => {
    const p = readJSON("lhq-plan");
    return loggedIn && p && p.plan === "personal" && BILLING[p.billing] ? p : null;
  };

  /** Shows the saved plan in the hero and on both "Start subscription" buttons. */
  function renderPlan() {
    const plan = readPlan();
    $("[data-plan-note]").hidden = !!plan;
    $("[data-plan-active]").hidden = !plan;
    $$("[data-subscribe]").forEach((btn) => {
      btn.textContent = plan ? "Change billing" : "Start subscription";
      btn.classList.toggle("is-active", !!plan);
    });
    if (plan) {
      const b = BILLING[plan.billing];
      $("[data-plan-active-text]").textContent = `You're on the Personal Plan, billed ${b.label.toLowerCase()} (${b.price}).`;
    }
  }

  const modal = $("#subscribe-modal");
  let lastFocus = null;
  function openModal(trigger) {
    lastFocus = trigger || document.activeElement;
    const plan = readPlan();
    const pick = plan ? plan.billing : "monthly";
    $$('input[name="billing"]').forEach((r) => { r.checked = r.value === pick; });
    $("[data-signed-out-note]").hidden = loggedIn;
    $("#subscribe-submit").textContent = !loggedIn ? "Continue to sign up" : plan ? "Save billing choice" : "Start subscription";
    $("#modal-title").textContent = plan ? "Change how you pay" : "Choose how you'd like to pay";
    modal.hidden = false;
    document.body.classList.add("no-scroll");
    $('input[name="billing"]:checked').focus();
  }
  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("no-scroll");
    if (lastFocus) lastFocus.focus();
  }

  function initSubscribe() {
    $$("[data-subscribe]").forEach((btn) => btn.addEventListener("click", () => { closePops(false); closeMobileNav(); openModal(btn); }));
    $$("[data-close-modal]").forEach((el) => el.addEventListener("click", closeModal));
    modal.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.stopPropagation(); closeModal(); return; }
      if (e.key !== "Tab") return; // keep focus inside the dialog
      const items = $$("button, input:checked", modal).filter((el) => !el.closest("[hidden]"));
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    $("#subscribe-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const billing = $('input[name="billing"]:checked').value;
      if (!loggedIn) { window.location.href = "../role/role.html"; return; }
      const had = readPlan();
      writeJSON("lhq-plan", { plan: "personal", billing, startedAt: had ? had.startedAt : new Date().toISOString() });
      closeModal();
      renderPlan();
      const b = BILLING[billing];
      toast(had ? `Billing changed to ${b.label.toLowerCase()} (${b.price}).` : `Personal Plan started: ${b.price}. Demo only, no payment was taken.`);
    });

    $("[data-plan-cancel]").addEventListener("click", () => {
      const was = readPlan();
      if (!was) return;
      writeJSON("lhq-plan", null);
      renderPlan();
      $(".plans-hero__btn").focus();
      toast("Personal Plan cancelled.", { label: "Undo", onClick: () => { writeJSON("lhq-plan", was); renderPlan(); } });
    });
  }

  /** Counts each stat up from 0 to the number already written in the HTML. */
  function initStats() {
    const nums = $$(".pstat__num[data-count]");
    if (prefersReducedMotion || !("IntersectionObserver" in window)) return;
    const format = (el, value) => {
      const decimals = Number(el.dataset.decimals || 0);
      return (decimals ? value.toFixed(decimals) : num(Math.round(value))) + (el.dataset.suffix || "");
    };
    const run = (el) => {
      const target = Number(el.dataset.count);
      const start = performance.now();
      const ms = 1200;
      const step = (now) => {
        const t = Math.min(1, (now - start) / ms);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = format(el, target * eased);
        if (t < 1) requestAnimationFrame(step);
        else el.textContent = format(el, target);
      };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      nums.forEach(run);
    }, { threshold: 0.4 });
    io.observe($(".pstats"));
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
    renderCounts();
    renderAudience();
    renderAlerts();
    initPops();
    renderPlan();
    initSubscribe();
    initStats();
    initSearch();
    initMobileNav();
    initHeader();
    initNewsletter();
    initSettings();
  });
})();
