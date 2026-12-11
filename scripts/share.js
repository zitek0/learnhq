/* =========================================================
   LearnHQ | Share this course
   Used by the course page. Load AFTER the page's own script.js:
     <link rel="stylesheet" href="../share/styles.css" />
     <script src="../share/script.js"></script>

   - Anything with [data-share-open] opens the "Share this
     course" pop-up. The link and course name come from its
     data-share-url and data-share-title (the course page sets
     them), or the current page if they are missing.
   - Copy puts the link on the clipboard; the button turns into
     "Copied" for a moment and a toast confirms it.
   - Facebook, X and LinkedIn open their real share pages for
     the link in a new tab.
   - Instagram and YouTube have no web share link, so their
     buttons copy the link and open the site in a new tab, with
     a toast saying to paste it there.
   - Esc, the X, or a click outside the pop-up closes it.
   - On share.html the panel is shown on the page itself
     ([data-share-page]) for share.html?course=<slug>&title=<name>.
   ========================================================= */
(() => {
  "use strict";

  const ICONS = {
    close: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M13.5 21v-7.5H16l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4A20 20 0 0 0 14.3 4c-2.2 0-3.8 1.4-3.8 3.9v2.6H8v3h2.5V21h3Z"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L1.9 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm1.8 6.8V18h2.6V9.8H5.8Zm1.3-4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm3.2 4V18h2.6v-4.3c0-1.1.2-2.2 1.6-2.2 1.4 0 1.4 1.3 1.4 2.3V18h2.6v-4.7c0-2.3-.5-4-3.2-4-1.3 0-2.1.7-2.5 1.3V9.8h-2.5Z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><circle cx="16.8" cy="7.2" r=".7" fill="currentColor"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12c0 1.6.1 3.2.4 4.8.2.9.9 1.6 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4c.9-.2 1.6-.9 1.8-1.8.3-1.6.4-3.2.4-4.8 0-1.6-.1-3.2-.4-4.8ZM10 15V9l5.2 3L10 15Z"/></svg>',
  };

  // Order follows the wireframe. "paste" = no web share link: copy the link and open the site.
  const NETWORKS = [
    { id: "facebook",  name: "Facebook",  url: (u) => `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { id: "x",         name: "X",         url: (u, t) => `https://x.com/intent/post?text=${t}&url=${u}` },
    { id: "linkedin",  name: "LinkedIn",  url: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { id: "instagram", name: "Instagram", url: () => "https://www.instagram.com/", paste: true },
    { id: "youtube",   name: "YouTube",   url: () => "https://www.youtube.com/",   paste: true },
  ];

  const escapeHTML = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- Clipboard ---------- */
  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "0";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (_) { ok = false; }
    ta.remove();
    return ok;
  }
  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try { await navigator.clipboard.writeText(text); return true; } catch (_) { /* fall through */ }
    }
    return fallbackCopy(text);
  }

  /* ---------- Toast ---------- */
  let toastEl, toastTimer;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "share-toast";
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

  /* ---------- Panel (pop-up and page share it) ---------- */
  // Fills root with the title, link box, Copy button and social buttons.
  function renderPanel(root, { url, title, titleId, headingTag, closeHTML, showCourse }) {
    root.innerHTML = `
      <div class="share-panel__head">
        <${headingTag} class="share-panel__title" id="${titleId}">Share this course</${headingTag}>
        ${closeHTML}
      </div>
      ${showCourse && title ? `<p class="share-panel__course">${escapeHTML(title)}</p>` : ""}
      <div class="share-link">
        <label class="sr-only share-sr" for="${titleId}-link">Course link</label>
        <input class="share-link__input" id="${titleId}-link" type="text" readonly spellcheck="false" />
        <button type="button" class="share-link__copy" data-share-copy>${ICONS.check}<span>Copy</span></button>
      </div>
      <ul class="share-social" aria-label="Share on"></ul>`;
    root.querySelector(".share-link__input").value = url;
    setSocial(root, url, title);
  }

  function setSocial(root, url, title) {
    const u = encodeURIComponent(url);
    const t = encodeURIComponent(title ? `Check out "${title}" on LearnHQ` : "Check out this course on LearnHQ");
    root.querySelector(".share-social").innerHTML = NETWORKS.map((n) => `
      <li><a class="share-social__btn" href="${escapeHTML(n.url(u, t))}" target="_blank" rel="noopener noreferrer"
        data-network="${n.id}"${n.paste ? " data-share-paste" : ""}
        aria-label="${n.paste ? `Copy link and open ${n.name}` : `Share on ${n.name}`}" title="${n.name}">${ICONS[n.id]}</a></li>`).join("");
  }

  let copiedTimer;
  async function onCopy(root, btn) {
    const input = root.querySelector(".share-link__input");
    const ok = await copyText(input.value);
    if (!ok) {
      input.focus();
      input.select();
      toast("Couldn't copy automatically. The link is selected, so press Ctrl+C (or ⌘C) to copy it.");
      return;
    }
    btn.classList.add("is-copied");
    btn.querySelector("span").textContent = "Copied";
    clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => {
      btn.classList.remove("is-copied");
      btn.querySelector("span").textContent = "Copy";
    }, 2000);
    toast("Link copied to your clipboard.");
  }

  function wirePanel(root) {
    root.addEventListener("click", (e) => {
      const copyBtn = e.target.closest("[data-share-copy]");
      if (copyBtn) { onCopy(root, copyBtn); return; }
      const paste = e.target.closest("[data-share-paste]");
      if (paste) {
        // The link still opens the site in a new tab; copy first so it's ready to paste there
        const name = paste.getAttribute("title");
        copyText(root.querySelector(".share-link__input").value).then((ok) => {
          toast(ok
            ? `Link copied. ${name} has no share button for links, so paste it into your post there.`
            : `${name} has no share button for links. Copy the link above and paste it into your post there.`);
        });
      }
    });
    // Clicking the link box selects the whole link
    root.addEventListener("focusin", (e) => {
      if (e.target.classList.contains("share-link__input")) e.target.select();
    });
  }

  /* ---------- Pop-up ---------- */
  let modal, panel, lastFocus;

  function buildModal() {
    modal = document.createElement("div");
    modal.className = "share-modal";
    modal.id = "share-modal";
    modal.hidden = true;
    modal.innerHTML = `
      <div class="share-modal__backdrop" data-share-close></div>
      <div class="share-panel" role="dialog" aria-modal="true" aria-labelledby="share-modal-title" tabindex="-1"></div>`;
    document.body.appendChild(modal);
    panel = modal.querySelector(".share-panel");
    wirePanel(panel);

    modal.addEventListener("click", (e) => {
      if (e.target.closest("[data-share-close]")) closeModal();
    });
    modal.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.stopPropagation(); closeModal(); }
      if (e.key === "Tab") trapFocus(e);
    });
  }

  function trapFocus(e) {
    const items = [...panel.querySelectorAll("button:not([disabled]), input, a[href]")];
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
    const url = (trigger && trigger.dataset.shareUrl) || location.href.split("#")[0];
    const title = (trigger && trigger.dataset.shareTitle) || "";
    renderPanel(panel, {
      url, title, titleId: "share-modal-title", headingTag: "h2", showCourse: false,
      closeHTML: `<button type="button" class="share-panel__close" aria-label="Close" data-share-close>${ICONS.close}</button>`,
    });
    if (title) panel.setAttribute("aria-label", `Share this course: ${title}`);
    else panel.removeAttribute("aria-label");
    modal.hidden = false;
    modal.classList.add("is-open");
    document.body.classList.add("share-modal-open");
    panel.querySelector("[data-share-copy]").focus();
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    modal.classList.remove("is-open");
    document.body.classList.remove("share-modal-open");
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }

  /* ---------- Stand-alone page (share.html) ---------- */
  function initPage(root) {
    const params = new URLSearchParams(location.search);
    const slug = (params.get("course") || "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
    const title = (params.get("title") || "").trim().slice(0, 200);
    const coursePath = slug ? `../course/course.html?course=${encodeURIComponent(slug)}` : "../course/course.html";
    const url = new URL(coursePath, location.href).href;

    if (title) document.title = `Share "${title}" | LearnHQ`;
    renderPanel(root, {
      url, title, titleId: "share-page-title", headingTag: "h1", showCourse: true,
      closeHTML: `<a href="${coursePath}" class="share-panel__close" aria-label="Close and go back to the course">${ICONS.close}</a>`,
    });
    wirePanel(root);
    document.querySelectorAll("[data-share-back]").forEach((a) => { a.href = coursePath; });
  }

  /* ---------- Init ---------- */
  function init() {
    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-share-open]");
      if (!trigger) return;
      e.preventDefault();
      openModal(trigger);
    });

    const pageRoot = document.querySelector("[data-share-page]");
    if (pageRoot) initPage(pageRoot);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
