/* =========================================================
   LearnHQ | Choose a language
   Shared by every page. Load AFTER the page's own script.js:
     <link rel="stylesheet" href="../language/styles.css" />
     <script src="../language/script.js"></script>

   - Anything with [data-lang-open] (header globe, footer
     "Language" button) opens the "Choose a language" pop-up.
   - Picking a language saves it in localStorage "lhq-lang"
     (same key the old footer <select> used) and updates every
     [data-lang-current] label on the page.
   - Esc, the X, or a click outside the pop-up closes it.
   - On language.html the list is shown on the page itself
     ([data-lang-page]) instead of in a pop-up.

   Demo only: the choice is remembered, but the site text is
   not translated yet.
   ========================================================= */
(() => {
  "use strict";

  const STORAGE_KEY = "lhq-lang";

  // Order follows the wireframe (top to bottom, column by column).
  // Each name is written in its own language; Arabic and Persian are right to left.
  const LANGUAGES = [
    { code: "en", name: "English",          english: "English" },
    { code: "ar", name: "العربية",          english: "Arabic", rtl: true },
    { code: "de", name: "Deutsch",          english: "German" },
    { code: "es", name: "Español",          english: "Spanish" },
    { code: "fr", name: "Français",         english: "French" },
    { code: "id", name: "Bahasa Indonesia", english: "Indonesian" },
    { code: "it", name: "Italiano",         english: "Italian" },
    { code: "nl", name: "Nederlands",       english: "Dutch" },
    { code: "pl", name: "Polski",           english: "Polish" },
    { code: "pt", name: "Português",        english: "Portuguese" },
    { code: "ro", name: "Română",           english: "Romanian" },
    { code: "ru", name: "Русский",          english: "Russian" },
    { code: "tr", name: "Türkçe",           english: "Turkish" },
    { code: "vi", name: "Tiếng Việt",       english: "Vietnamese" },
    { code: "zh", name: "中文",              english: "Chinese (Mandarin)" },
    { code: "bn", name: "বাংলা",             english: "Bengali" },
    { code: "fa", name: "فارسی",            english: "Persian", rtl: true },
    { code: "ko", name: "한국어",            english: "Korean" },
    { code: "ha", name: "Hausa",            english: "Hausa" },
    { code: "yo", name: "Yorùbá",           english: "Yoruba" },
    { code: "ig", name: "Igbo",             english: "Igbo" },
  ];
  const DEFAULT = "en";

  const CLOSE_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  /* ---------- Storage ---------- */
  const find = (code) => LANGUAGES.find((l) => l.code === code);
  function getLang() {
    let code = DEFAULT;
    try { code = localStorage.getItem(STORAGE_KEY) || DEFAULT; } catch (_) { /* storage blocked */ }
    return find(code) ? code : DEFAULT;
  }
  function setLang(code) {
    try { localStorage.setItem(STORAGE_KEY, code); } catch (_) { /* storage blocked */ }
  }

  /* ---------- Building the list ---------- */
  function buildList(listEl) {
    listEl.innerHTML = "";
    LANGUAGES.forEach((l) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lang-option";
      btn.dataset.lang = l.code;
      btn.lang = l.code;
      if (l.rtl) btn.dir = "rtl";
      btn.textContent = l.name;
      if (l.english !== l.name) btn.title = l.english;
      li.appendChild(btn);
      listEl.appendChild(li);
    });
  }

  // Even columns: with 21 languages in 4 columns, the first column takes the extra one (6, 5, 5, 5)
  function balance(listEl) {
    const cols = parseInt(getComputedStyle(listEl).getPropertyValue("--lang-cols"), 10) || 4;
    const items = [...listEl.children];
    const base = Math.floor(items.length / cols);
    const extra = items.length % cols;
    let i = 0;
    for (let c = 0; c < cols; c++) {
      const count = base + (c < extra ? 1 : 0);
      for (let r = 0; r < count; r++, i++) {
        items[i].style.gridColumn = String(c + 1);
        items[i].style.gridRow = String(r + 1);
      }
    }
  }
  function balanceAll() {
    document.querySelectorAll(".lang-list").forEach((el) => { if (el.offsetParent !== null) balance(el); });
  }

  function markCurrent(code) {
    const lang = find(code);
    document.querySelectorAll(".lang-option").forEach((btn) => {
      const on = btn.dataset.lang === code;
      if (on) btn.setAttribute("aria-current", "true");
      else btn.removeAttribute("aria-current");
    });
    // Footer button (and any other label) shows the chosen language
    document.querySelectorAll("[data-lang-current]").forEach((el) => {
      el.textContent = lang.name;
      el.lang = lang.code;
      el.dir = lang.rtl ? "rtl" : "ltr";
    });
    document.querySelectorAll(".lang-trigger").forEach((el) => {
      el.setAttribute("aria-label", `Language: ${lang.english}. Change language`);
    });
  }

  /* ---------- Toast ---------- */
  let toastEl, toastTimer;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "lang-toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      toastEl.hidden = true;
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 4200);
  }
  const savedMessage = (l) =>
    l.code === DEFAULT
      ? "Language set to English."
      : `Language set to ${l.english}. LearnHQ is only in English for now, so pages stay in English until translations arrive.`;

  /* ---------- Pop-up ---------- */
  let modal, panel, lastFocus;

  function buildModal() {
    modal = document.createElement("div");
    modal.className = "lang-modal";
    modal.id = "lang-modal";
    modal.hidden = true;
    modal.innerHTML = `
      <div class="lang-modal__backdrop" data-lang-close></div>
      <div class="lang-panel" role="dialog" aria-modal="true" aria-labelledby="lang-modal-title" tabindex="-1">
        <div class="lang-panel__head">
          <h2 class="lang-panel__title" id="lang-modal-title">Choose a language</h2>
          <button type="button" class="lang-panel__close" aria-label="Close" data-lang-close>${CLOSE_ICON}</button>
        </div>
        <ul class="lang-list" aria-label="Languages"></ul>
      </div>`;
    document.body.appendChild(modal);
    panel = modal.querySelector(".lang-panel");
    buildList(modal.querySelector(".lang-list"));

    modal.addEventListener("click", (e) => {
      if (e.target.closest("[data-lang-close]")) { closeModal(); return; }
      const opt = e.target.closest(".lang-option");
      if (opt) choose(opt.dataset.lang, true);
    });
    modal.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.stopPropagation(); closeModal(); }
      if (e.key === "Tab") trapFocus(e);
    });
  }

  function focusables() {
    return [...panel.querySelectorAll("button:not([disabled])")];
  }
  function trapFocus(e) {
    const items = focusables();
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault(); first.focus();
    }
  }

  function openModal(trigger) {
    if (!modal) buildModal();
    lastFocus = trigger || document.activeElement;
    markCurrent(getLang());
    modal.hidden = false;
    modal.classList.add("is-open");
    document.body.classList.add("lang-modal-open");
    balanceAll();
    const current = modal.querySelector('.lang-option[aria-current="true"]');
    (current || panel).focus();
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    modal.classList.remove("is-open");
    document.body.classList.remove("lang-modal-open");
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }

  function choose(code, fromModal) {
    const l = find(code);
    if (!l) return;
    setLang(code);
    markCurrent(code);
    if (fromModal) closeModal();
    toast(savedMessage(l));
  }

  /* ---------- Stand-alone page (language.html) ---------- */
  function initPage(root) {
    const list = root.querySelector(".lang-list");
    buildList(list);
    balance(list);
    markCurrent(getLang());
    list.addEventListener("click", (e) => {
      const opt = e.target.closest(".lang-option");
      if (opt) choose(opt.dataset.lang, false);
    });

    // "Back" and the X return to the page the visitor came from
    let back = "../landing/index.html";
    try {
      const ref = document.referrer && new URL(document.referrer);
      if (ref && ref.origin === location.origin && ref.pathname !== location.pathname) back = ref.href;
    } catch (_) { /* no referrer */ }
    root.ownerDocument.querySelectorAll("[data-lang-back]").forEach((a) => { a.href = back; });
  }

  /* ---------- Init ---------- */
  function init() {
    markCurrent(getLang());

    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-lang-open]");
      if (!trigger) return;
      e.preventDefault();
      openModal(trigger);
    });

    const pageRoot = document.querySelector("[data-lang-page]");
    if (pageRoot) initPage(pageRoot);

    // Re-balance when the screen size changes the number of columns
    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(balanceAll, 120);
    });

    // Another tab changed the language: keep this one in step
    window.addEventListener("storage", (e) => {
      if (e.key === STORAGE_KEY) markCurrent(getLang());
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
