/* =========================================================
   LearnHQ choose role page (student or teacher)
   - Student / Teacher choices: remembers the pick (localStorage
     "lhq-role") and opens sign up with ?role=student|teacher
   - Header search, mobile menu, header shadow
   - Footer newsletter, language / currency
   ========================================================= */
(function () {
  "use strict";

  /* ---------- Helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const ROLES = ["student", "teacher"];

  let toastTimer;
  function toast(message) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3600);
  }

  /* ---------- Student / Teacher choice ---------- */
  function savedRole() {
    try {
      const data = JSON.parse(localStorage.getItem("lhq-role") || "null");
      return data && ROLES.includes(data.role) ? data.role : "";
    } catch (_) { return ""; }
  }

  function initRoles() {
    const options = $$(".role-option");
    const last = savedRole();

    // Point out the choice made last time on this device
    options.forEach((opt) => {
      const isLast = opt.dataset.role === last;
      opt.classList.toggle("is-picked", isLast);
      $(".role-option__badge", opt).hidden = !isLast;
    });

    // Remember the pick; the link itself opens sign up with ?role=...
    options.forEach((opt) =>
      opt.addEventListener("click", () => {
        try {
          localStorage.setItem("lhq-role", JSON.stringify({ role: opt.dataset.role, at: new Date().toISOString() }));
        } catch (_) { /* storage unavailable */ }
      })
    );

    // "Create Free Account" in the footer banner jumps back up to the choices
    $$("[data-focus-roles]").forEach((link) =>
      link.addEventListener("click", (e) => {
        e.preventDefault();
        $("#role-title").scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "center" });
        setTimeout(() => options[0].focus({ preventScroll: true }), prefersReducedMotion ? 0 : 450);
      })
    );
  }

  /* ---------- Header search: keep both boxes in sync, skip empty searches ---------- */
  function initSearch() {
    $$('form[data-search="courses"]').forEach((form) => {
      form.addEventListener("submit", (e) => {
        const input = $("input", form);
        if (!input.value.trim()) { e.preventDefault(); input.focus(); }
        // otherwise the form goes to the landing page with ?q=…
      });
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

  /* ---------- Language / currency (shared with the landing page) ---------- */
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
    initRoles();
    initSearch();
    initMobileNav();
    initHeader();
    initNewsletter();
    initSettings();
  });
})();
