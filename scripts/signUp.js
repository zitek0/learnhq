/* =========================================================
   LearnHQ sign up page behaviour
   - Sign up form: full name + email validation, offers checkbox,
     loading and success states
   - Social sign up buttons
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
  // Letters (any language), spaces, apostrophes, hyphens and dots
  const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M}' .’-]*$/u;

  const escapeHTML = (str) =>
    String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let toastTimer;
  function toast(message) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3600);
  }

  /* ---------- Sign up form ---------- */
  function validateName(value) {
    const v = value.trim().replace(/\s+/g, " ");
    if (!v) return "Please enter your full name.";
    if (v.length < 2) return "Your name needs at least 2 letters.";
    if (!NAME_RE.test(v)) return "Use letters only (spaces, hyphens and apostrophes are fine).";
    return "";
  }

  function validateEmail(value) {
    const v = value.trim();
    if (!v) return "Please enter your email address.";
    if (!EMAIL_RE.test(v)) return "That email doesn't look right. Try name@example.com.";
    return "";
  }

  function showError(input, message) {
    const msg = $("#" + input.id + "-error");
    input.setAttribute("aria-invalid", String(Boolean(message)));
    msg.innerHTML = message
      ? `<svg aria-hidden="true"><use href="#i-alert"/></svg><span>${escapeHTML(message)}</span>`
      : "";
  }

  function initSignup() {
    const form = $("#signup-form");
    const card = $("#signup-card");
    const success = $("#signup-success");
    const nameInput = $("#fullname");
    const emailInput = $("#email");
    const offers = $("#offers");
    const submit = $(".signup__submit", form);
    const submitLabel = $(".signup__submit-label", form);
    const fields = [
      { input: nameInput, validate: validateName },
      { input: emailInput, validate: validateEmail },
    ];

    fields.forEach(({ input, validate }) => {
      // Check a field when the user leaves it (only once they've typed something)
      input.addEventListener("blur", () => {
        if (input.value.trim() || input.getAttribute("aria-invalid") === "true") showError(input, validate(input.value));
      });
      // Clear the error as soon as the value becomes valid
      input.addEventListener("input", () => {
        if (input.getAttribute("aria-invalid") === "true") showError(input, validate(input.value));
      });
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (submit.disabled) return;

      let firstInvalid = null;
      fields.forEach(({ input, validate }) => {
        const message = validate(input.value);
        showError(input, message);
        if (message && !firstInvalid) firstInvalid = input;
      });
      if (firstInvalid) { firstInvalid.focus(); return; }

      const name = nameInput.value.trim().replace(/\s+/g, " ");
      const email = emailInput.value.trim();
      const wantsOffers = offers.checked;

      // Simulated account creation (no backend yet)
      submit.disabled = true;
      submit.classList.add("is-loading");
      submitLabel.textContent = "Creating your account…";

      setTimeout(() => {
        submit.disabled = false;
        submit.classList.remove("is-loading");
        submitLabel.textContent = "Continue";

        try {
          localStorage.setItem("lhq-signup", JSON.stringify({ name, email, offers: wantsOffers, at: new Date().toISOString() }));
        } catch (_) { /* storage unavailable */ }

        const firstName = name.split(" ")[0];
        $("#success-title").textContent = `Welcome to LearnHQ, ${firstName}!`;
        $("#success-text").innerHTML =
          `We've sent a confirmation link to <strong>${escapeHTML(email)}</strong>. ` +
          (wantsOffers
            ? "You'll also get personalised course picks and learning tips."
            : "We'll only email you about your account.");
        card.hidden = true;
        success.hidden = false;
        $("#success-title").focus();
      }, prefersReducedMotion ? 300 : 1000);
    });

    $("#signup-again").addEventListener("click", () => {
      form.reset();
      fields.forEach(({ input }) => showError(input, ""));
      success.hidden = true;
      card.hidden = false;
      nameInput.focus();
    });

    // "Create Free Account" in the footer banner jumps back up to the form
    $$("[data-focus-signup]").forEach((link) =>
      link.addEventListener("click", (e) => {
        e.preventDefault();
        $("#signup-title").scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "center" });
        setTimeout(() => (card.hidden ? $("#signup-again") : nameInput).focus({ preventScroll: true }), prefersReducedMotion ? 0 : 450);
      })
    );
  }

  /* ---------- Social sign up ---------- */
  function initSocial() {
    $$(".social-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.getAttribute("aria-busy") === "true") return;
        const provider = btn.dataset.provider;
        btn.setAttribute("aria-busy", "true");
        toast(`Connecting to ${provider}…`);
        setTimeout(() => {
          btn.removeAttribute("aria-busy");
          toast(`${provider} sign up isn't switched on yet. Please use your email for now.`);
        }, 900);
      });
    });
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
    initSignup();
    initSocial();
    initSearch();
    initMobileNav();
    initHeader();
    initNewsletter();
    initSettings();
  });
})();
