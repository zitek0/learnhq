/* =========================================================
   LearnHQ log in page behaviour
   - Log in form: email + password validation, show / hide password,
     Caps Lock hint, loading and success states (demo, no backend)
   - Forgotten password and "Log in with your organization" views
   - Continue with Google (demo)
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

  /* ---------- Validation ---------- */
  function validateEmail(value) {
    const v = value.trim();
    if (!v) return "Please enter your email address.";
    if (!EMAIL_RE.test(v)) return "That email doesn't look right. Try name@example.com.";
    return "";
  }

  function validatePassword(value) {
    if (!value) return "Please enter your password.";
    if (!value.trim()) return "Your password can't be only spaces.";
    return "";
  }

  // Personal email providers can't be used for organization (single sign-on) log in
  const PERSONAL_DOMAINS = ["gmail.com", "googlemail.com", "yahoo.com", "ymail.com", "outlook.com", "hotmail.com", "live.com", "msn.com", "icloud.com", "me.com", "aol.com", "proton.me", "protonmail.com"];
  function validateWorkEmail(value) {
    const basic = validateEmail(value);
    if (basic) return basic;
    const domain = value.trim().split("@").pop().toLowerCase();
    if (PERSONAL_DOMAINS.includes(domain)) return "Use your work or school email, not a personal one.";
    return "";
  }

  function showError(input, message) {
    const msg = $("#" + input.id + "-error");
    input.setAttribute("aria-invalid", String(Boolean(message)));
    msg.innerHTML = message
      ? `<svg aria-hidden="true"><use href="#i-alert"/></svg><span>${escapeHTML(message)}</span>`
      : "";
  }

  // Check on blur (once something's typed) and clear the error as soon as it's fixed
  function liveValidate(input, validate) {
    input.addEventListener("blur", () => {
      if (input.value.trim() || input.getAttribute("aria-invalid") === "true") showError(input, validate(input.value));
    });
    input.addEventListener("input", () => {
      if (input.getAttribute("aria-invalid") === "true") showError(input, validate(input.value));
    });
  }

  function setLoading(button, loading, label) {
    button.disabled = loading;
    button.classList.toggle("is-loading", loading);
    $(".login__submit-label", button).textContent = label;
  }

  const delay = () => (prefersReducedMotion ? 300 : 1000);

  const readJSON = (key) => {
    try { return JSON.parse(localStorage.getItem(key) || "null"); } catch (_) { return null; }
  };

  /* ---------- Views: log in, forgotten password, organization ---------- */
  const views = {
    login: { el: () => $("#login-card"), heading: () => $("#login-title"), field: () => $("#email") },
    reset: { el: () => $("#reset-view"), heading: () => $("#reset-title"), field: () => $("#reset-email") },
    org: { el: () => $("#org-view"), heading: () => $("#org-title"), field: () => $("#org-email") },
  };

  function showView(name) {
    const loginEmail = $("#email").value.trim();
    Object.keys(views).forEach((key) => { views[key].el().hidden = key !== name; });
    $("#login-success").hidden = true;

    const view = views[name];
    if (name === "reset") {
      // Fresh state each time, carrying over the email if it's already typed
      $("#reset-form").hidden = false;
      $("#reset-ok").hidden = true;
      showError($("#reset-email"), "");
      if (!$("#reset-email").value && !validateEmail(loginEmail)) $("#reset-email").value = loginEmail;
    }
    if (name === "org") {
      showError($("#org-email"), "");
      if (!$("#org-email").value && !validateWorkEmail(loginEmail)) $("#org-email").value = loginEmail;
    }
    const top = $(".login__panel").getBoundingClientRect().top;
    if (top < 0) $(".login__panel").scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
    (name === "login" ? view.field() : view.heading()).focus({ preventScroll: true });
  }

  function initViews() {
    $$("[data-view]").forEach((btn) => btn.addEventListener("click", () => showView(btn.dataset.view)));
  }

  /* ---------- Log in form ---------- */
  function initLogin() {
    const form = $("#login-form");
    const emailInput = $("#email");
    const pwInput = $("#password");
    const submit = $(".login__submit", form);
    const fields = [
      { input: emailInput, validate: validateEmail },
      { input: pwInput, validate: validatePassword },
    ];
    fields.forEach(({ input, validate }) => liveValidate(input, validate));

    // Fill in the email from a sign up on this device
    const signup = readJSON("lhq-signup");
    if (signup && signup.email && !emailInput.value) emailInput.value = signup.email;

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

      const email = emailInput.value.trim();
      setLoading(submit, true, "Logging in…");

      // Simulated log in (no backend yet)
      setTimeout(() => {
        setLoading(submit, false, "Log in");
        try { localStorage.setItem("lhq-session", JSON.stringify({ email, at: new Date().toISOString() })); } catch (_) {}

        const known = readJSON("lhq-signup");
        const firstName = known && known.email && known.email.toLowerCase() === email.toLowerCase() && known.name
          ? known.name.split(" ")[0] : "";
        $("#success-title").textContent = firstName ? `Welcome back, ${firstName}!` : "Welcome back!";
        $("#success-text").innerHTML =
          `You're logged in as <strong>${escapeHTML(email)}</strong>. Pick up where you left off or find something new to learn.`;

        pwInput.value = "";
        setPasswordVisible(false);
        $("#login-card").hidden = true;
        $("#login-success").hidden = false;
        $("#success-title").focus();
      }, delay());
    });

    $("#login-again").addEventListener("click", () => {
      try { localStorage.removeItem("lhq-session"); } catch (_) {}
      fields.forEach(({ input }) => showError(input, ""));
      toast("You've been logged out.");
      showView("login");
    });
  }

  /* ---------- Show / hide password + Caps Lock hint ---------- */
  function setPasswordVisible(visible) {
    const pwInput = $("#password");
    const toggle = $("#pw-toggle");
    pwInput.type = visible ? "text" : "password";
    toggle.setAttribute("aria-pressed", String(visible));
    toggle.setAttribute("aria-label", visible ? "Hide password" : "Show password");
  }

  function initPassword() {
    const pwInput = $("#password");
    const toggle = $("#pw-toggle");
    const hint = $("#caps-hint");

    toggle.addEventListener("click", () => {
      const start = pwInput.selectionStart;
      const end = pwInput.selectionEnd;
      setPasswordVisible(pwInput.type === "password");
      pwInput.focus();
      try { pwInput.setSelectionRange(start, end); } catch (_) {}
    });

    const checkCaps = (e) => {
      if (typeof e.getModifierState === "function") hint.hidden = !e.getModifierState("CapsLock");
    };
    pwInput.addEventListener("keydown", checkCaps);
    pwInput.addEventListener("keyup", checkCaps);
    pwInput.addEventListener("blur", () => { hint.hidden = true; });
  }

  /* ---------- Forgotten password ---------- */
  function initReset() {
    const form = $("#reset-form");
    const input = $("#reset-email");
    const submit = $(".login__submit", form);
    const ok = $("#reset-ok");
    liveValidate(input, validateEmail);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (submit.disabled) return;
      const message = validateEmail(input.value);
      showError(input, message);
      if (message) { input.focus(); return; }

      const email = input.value.trim();
      setLoading(submit, true, "Sending link…");
      setTimeout(() => {
        setLoading(submit, false, "Send reset link");
        form.hidden = true;
        ok.innerHTML =
          `<svg aria-hidden="true"><use href="#i-mail"/></svg><span>If there's a LearnHQ account for <strong>${escapeHTML(email)}</strong>, ` +
          `we've sent it a link to reset your password. Check your inbox and spam folder.</span>`;
        ok.hidden = false;
      }, delay());
    });
  }

  /* ---------- Organization log in (demo) ---------- */
  function initOrg() {
    const form = $("#org-form");
    const input = $("#org-email");
    const submit = $(".login__submit", form);
    liveValidate(input, validateWorkEmail);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (submit.disabled) return;
      const message = validateWorkEmail(input.value);
      showError(input, message);
      if (message) { input.focus(); return; }

      const domain = input.value.trim().split("@").pop().toLowerCase();
      setLoading(submit, true, "Finding your organization…");
      setTimeout(() => {
        setLoading(submit, false, "Continue");
        toast(`Organization log in for ${domain} isn't switched on yet. Please log in with your email for now.`);
      }, delay());
    });
  }

  /* ---------- Continue with Google (demo) ---------- */
  function initGoogle() {
    const btn = $(".google-btn");
    btn.addEventListener("click", () => {
      if (btn.getAttribute("aria-busy") === "true") return;
      btn.setAttribute("aria-busy", "true");
      toast("Connecting to Google…");
      setTimeout(() => {
        btn.removeAttribute("aria-busy");
        toast("Google log in isn't switched on yet. Please use your email and password for now.");
      }, 900);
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
    initViews();
    initLogin();
    initPassword();
    initReset();
    initOrg();
    initGoogle();
    initSearch();
    initMobileNav();
    initHeader();
    initNewsletter();
    initSettings();
  });
})();
