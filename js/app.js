import { SITE, PROJECTS } from "../data/projects.js";
import { warmYouTubeOrigin, createThumbnailMedia, createTheaterPlayer } from "./player.js";

const CLIENT_PAGE_SIZE = 6;
const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)");

const parseDateMs = (dateStr) => {
  if (!dateStr) return 0;
  const ms = Date.parse(`${dateStr}T00:00:00Z`);
  return Number.isNaN(ms) ? 0 : ms;
};

const daysSince = (dateStr) => {
  const ms = parseDateMs(dateStr);
  if (!ms) return Infinity;
  return Math.floor((Date.now() - ms) / 86400000);
};

const getYear = (dateStr) => {
  const ms = parseDateMs(dateStr);
  return ms ? String(new Date(ms).getUTCFullYear()) : "";
};

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

function formatMonthYear(dateStr) {
  const m = String(dateStr || "").match(/^(\d{4})-(\d{2})/);
  if (!m) return "";
  const monthName = MONTHS[Number(m[2]) - 1] || "";
  return monthName ? `${monthName} ${m[1]}` : "";
}

const isNewProject = (project) => daysSince(project.date) <= (SITE.newBadgeDays ?? 45);

const SORTED = [...PROJECTS].sort((a, b) => parseDateMs(b.date) - parseDateMs(a.date));
const BY_SECTION = {
  client: SORTED.filter((p) => p.section === "client"),
  showreel: SORTED.filter((p) => p.section === "showreel"),
  recreation: SORTED.filter((p) => p.section === "recreation"),
  viral: SORTED.filter((p) => p.section === "viral"),
};

const player = createTheaterPlayer(SORTED);

let activeCategory = "All";
let clientLimit = CLIENT_PAGE_SIZE;

const scheduleIdle = window.requestIdleCallback
  ? (fn) => window.requestIdleCallback(fn, { timeout: 1200 })
  : (fn) => setTimeout(fn, 1);

/* ==========================================================================
   Hero & Live Signals
   ========================================================================== */
function renderHeroTitle(el, raw) {
  const frag = document.createDocumentFragment();
  for (const part of String(raw || "").split(/(\*[^*]+\*)/g)) {
    if (!part) continue;
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      const em = document.createElement("em");
      em.textContent = part.slice(1, -1);
      frag.appendChild(em);
    } else {
      frag.appendChild(document.createTextNode(part));
    }
  }
  el.replaceChildren(frag);
}

function setTextIfChanged(el, val) {
  if (el && el.textContent !== val) {
    el.textContent = val;
  }
}

function hydrateSite() {
  document.title = `${SITE.name} — ${SITE.role}`;
  setTextIfChanged(document.getElementById("nav-name"), SITE.name);
  setTextIfChanged(document.getElementById("hero-role"), SITE.role);
  setTextIfChanged(document.getElementById("hero-location"), SITE.location);
  setTextIfChanged(document.getElementById("hero-sub"), SITE.heroSub);

  const heroHeading = document.getElementById("hero-heading");
  if (heroHeading && heroHeading.textContent !== String(SITE.heroTitle || "").replace(/\*/g, "")) {
    renderHeroTitle(heroHeading, SITE.heroTitle);
  }

  const isOpen = Boolean(SITE.availability?.open);
  const statusText = SITE.availability?.text || (isOpen ? "Open for new projects" : "Booked");
  for (const pillId of ["hero-availability", "mobile-availability", "contact-availability"]) {
    const pill = document.getElementById(pillId);
    if (pill) pill.classList.toggle("is-closed", !isOpen);
  }
  document.getElementById("hero-availability-text").textContent = statusText;
  document.getElementById("contact-availability-text").textContent = statusText;
  const mobileStatus = document.querySelector("#mobile-availability .status-text");
  if (mobileStatus) mobileStatus.textContent = statusText;

  // Optional Hero Stats (avoid redundant DOM replacement if pre-rendered HTML already matches)
  const statsEl = document.getElementById("hero-stats");
  if (Array.isArray(SITE.stats) && SITE.stats.length > 0) {
    const existingVals = [...statsEl.querySelectorAll(".hero-stat-val")].map((el) => el.textContent);
    const matchesPreRendered =
      !statsEl.hidden &&
      existingVals.length === SITE.stats.length &&
      SITE.stats.every((item, idx) => existingVals[idx] === item.value);

    if (!matchesPreRendered) {
      const frag = document.createDocumentFragment();
      for (const item of SITE.stats) {
        const wrap = document.createElement("div");
        wrap.className = "hero-stat-item";
        const dd = document.createElement("dd");
        dd.className = "hero-stat-val";
        dd.textContent = item.value;
        const dt = document.createElement("dt");
        dt.className = "hero-stat-label";
        dt.textContent = item.label;
        wrap.append(dd, dt);
        frag.appendChild(wrap);
      }
      statsEl.replaceChildren(frag);
      statsEl.hidden = false;
    }
  } else {
    statsEl.hidden = true;
  }

  // Hero "Watch showreel" CTA
  const masterReel = BY_SECTION.showreel.find((p) => p.featured) || BY_SECTION.showreel[0];
  const heroReelBtn = document.getElementById("hero-reel-btn");
  if (masterReel) {
    heroReelBtn.addEventListener("click", () => {
      player.openProject(masterReel.id, { triggerEl: heroReelBtn });
    });
  } else {
    heroReelBtn.hidden = true;
  }

  // Footer
  document.getElementById("footer-year").textContent = String(new Date().getFullYear());
  document.getElementById("footer-name").textContent = SITE.name;
}

function initClocksAndTimecode() {
  const heroTime = document.getElementById("hero-time");
  const mobileClock = document.getElementById("mobile-clock");
  const footerClock = document.getElementById("footer-clock");
  const tz = SITE.timezone || "Asia/Colombo";
  const isColombo = tz === "Asia/Colombo";
  const tzFmt = isColombo
    ? null
    : new Intl.DateTimeFormat("en-GB", {
        timeZone: tz,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });

  function updateClocks() {
    if (document.hidden) return;
    let timeStr;
    if (isColombo) {
      // Asia/Colombo is fixed UTC+05:30 with no DST; avoids heavy ICU init on 4x-throttled mobile
      const shifted = new Date(Date.now() + 330 * 60_000);
      const hh = String(shifted.getUTCHours()).padStart(2, "0");
      const mm = String(shifted.getUTCMinutes()).padStart(2, "0");
      timeStr = `${hh}:${mm} IST`;
    } else {
      timeStr = tzFmt.format(new Date());
    }
    const city = isColombo ? "Colombo" : (tz.includes("/") ? tz.split("/").pop().replace(/_/g, " ") : tz);
    const full = `${city} ${timeStr}`;
    if (heroTime) heroTime.textContent = timeStr;
    if (mobileClock) mobileClock.textContent = full;
    if (footerClock) footerClock.textContent = full;
  }

  updateClocks();
  setInterval(updateClocks, 30000);

  // Ticking timecode (<= 10 fps) + off-screen streak pause
  const heroEl = document.getElementById("top");
  const tcEl = document.getElementById("hero-timecode");
  let heroVisible = true;
  let frames = 24 * 24 + 12; // 00:00:24:12 start
  let timer = 0;

  function formatTC(totalFrames) {
    const f = totalFrames % 24;
    const sec = Math.floor(totalFrames / 24);
    const s = sec % 60;
    const m = Math.floor(sec / 60) % 60;
    const h = Math.floor(sec / 3600) % 24;
    return [h, m, s, f].map((n) => String(n).padStart(2, "0")).join(":");
  }

  function syncTicker() {
    const run = heroVisible && !document.hidden && !REDUCED_MOTION.matches;
    heroEl.classList.toggle("is-offscreen", !run);

    if (run && !timer) {
      timer = setInterval(() => {
        frames = (frames + 2) % (24 * 3600);
        tcEl.textContent = formatTC(frames);
      }, 100);
    } else if (!run && timer) {
      clearInterval(timer);
      timer = 0;
    }
  }

  if ("IntersectionObserver" in window && heroEl) {
    new IntersectionObserver(
      (entries) => {
        heroVisible = entries[0]?.isIntersecting ?? true;
        syncTicker();
      },
      { threshold: 0.05 }
    ).observe(heroEl);
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) updateClocks();
    syncTicker();
  });
  REDUCED_MOTION.addEventListener("change", syncTicker);
  syncTicker();
}

/* ==========================================================================
   Scroll Reveals (zero forced reflow on load)
   ========================================================================== */
document.documentElement.classList.add("has-reveal");
let revealObserver = null;
let revealFallbackBound = false;
let revealTimer = 0;

function revealPassedOnUserScroll() {
  if (window.scrollY <= 0) return;
  const remaining = document.querySelectorAll(".reveal:not(.is-revealed)");
  if (remaining.length === 0) {
    if (revealFallbackBound) {
      window.removeEventListener("scroll", scheduleScrollRevealCheck);
      window.removeEventListener("hashchange", revealPassedOnUserScroll);
      revealFallbackBound = false;
    }
    return;
  }
  const cutoff = window.innerHeight + 120;
  for (const el of remaining) {
    if (el.getBoundingClientRect().top <= cutoff) {
      el.classList.add("is-revealed");
      revealObserver?.unobserve(el);
    }
  }
}

function scheduleScrollRevealCheck() {
  if (revealTimer) return;
  revealTimer = setTimeout(() => {
    revealTimer = 0;
    revealPassedOnUserScroll();
  }, 120);
}

function observeReveals(scope = document) {
  const items = scope.querySelectorAll(".reveal:not(.is-revealed)");
  if (items.length === 0) return;
  if (REDUCED_MOTION.matches || !("IntersectionObserver" in window)) {
    for (const el of items) el.classList.add("is-revealed");
    return;
  }

  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries, obs) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight + 120) {
            entry.target.classList.add("is-revealed");
            obs.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "120px 0px 120px 0px", threshold: 0.01 }
    );
  }

  for (const el of items) revealObserver.observe(el);

  if (!revealFallbackBound) {
    revealFallbackBound = true;
    window.addEventListener("scroll", scheduleScrollRevealCheck, { passive: true });
    window.addEventListener("hashchange", () => setTimeout(revealPassedOnUserScroll, 60), { passive: true });
  }
}

/* ==========================================================================
   Card Builders
   ========================================================================== */
function createChip(text, cls) {
  const el = document.createElement("span");
  el.className = cls;
  el.textContent = text;
  return el;
}

function buildCard(project, { featured = false, eager = false, aspectOverride = "", staggerIdx = 0 } = {}) {
  const article = document.createElement("article");
  article.className = `${featured ? "featured-card" : "project-card"} reveal`;
  if (!REDUCED_MOTION.matches && staggerIdx > 0) {
    article.style.setProperty("--reveal-delay", `${Math.min((staggerIdx % 3) * 30, 60)}ms`);
  }

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "card-trigger";
  trigger.dataset.projectId = project.id;
  trigger.setAttribute("aria-label", `Play ${project.title}`);

  const thumbBox = createThumbnailMedia(project, { eager, aspectOverride });

  const badgesTop = document.createElement("div");
  badgesTop.className = "thumb-badges-top";
  if (isNewProject(project)) badgesTop.appendChild(createChip("NEW", "chip-new"));
  if (project.proof?.badge) badgesTop.appendChild(createChip(project.proof.badge, "chip-proof"));
  if (project.section === "recreation") badgesTop.appendChild(createChip("Recreation", "chip-tag"));
  if (project.sample) badgesTop.appendChild(createChip("SAMPLE", "chip-tag chip-tag--sample"));
  thumbBox.appendChild(badgesTop);

  if (project.duration) {
    const dur = document.createElement("span");
    dur.className = "duration-badge";
    dur.textContent = project.duration;
    thumbBox.appendChild(dur);
  }

  const playDisc = document.createElement("span");
  playDisc.className = "play-disc";
  playDisc.setAttribute("aria-hidden", "true");
  playDisc.innerHTML =
    '<svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor"><path d="M5.5 3.6v10.8L14.8 9 5.5 3.6z"/></svg>';
  thumbBox.appendChild(playDisc);

  if (featured) {
    const scrim = document.createElement("div");
    scrim.className = "featured-scrim";
    thumbBox.appendChild(scrim);

    const overlay = document.createElement("div");
    overlay.className = "featured-overlay";

    const meta = document.createElement("p");
    meta.className = "card-meta";
    meta.textContent = [project.client, project.category, getYear(project.date)].filter(Boolean).join(" / ");

    const h3 = document.createElement("h3");
    h3.className = "featured-title";
    h3.textContent = project.title;

    overlay.append(meta, h3);
    if (project.summary) {
      const sum = document.createElement("p");
      sum.className = "featured-summary";
      sum.textContent = project.summary;
      overlay.appendChild(sum);
    }

    trigger.append(thumbBox, overlay);
    article.appendChild(trigger);
    return article;
  }

  trigger.appendChild(thumbBox);
  article.appendChild(trigger);

  const body = document.createElement("div");
  body.className = "card-body";

  const title = document.createElement("h3");
  title.className = "card-title";
  title.textContent = project.title;

  const meta = document.createElement("p");
  meta.className = "card-meta";
  meta.textContent = [project.client, project.category, getYear(project.date)].filter(Boolean).join(" / ");

  body.append(title, meta);

  if (project.role?.length) {
    const roles = document.createElement("div");
    roles.className = "role-chips";
    for (const r of project.role) {
      roles.appendChild(createChip(r, "role-chip"));
    }
    body.appendChild(roles);
  }

  if (project.proof?.url) {
    const proofLink = document.createElement("a");
    proofLink.className = "card-proof-link";
    proofLink.href = project.proof.url;
    proofLink.target = "_blank";
    proofLink.rel = "noopener noreferrer";
    proofLink.textContent = project.proof.label || project.proof.badge || "View live proof";
    proofLink.insertAdjacentHTML(
      "beforeend",
      '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M4.5 9.5L9.5 4.5M5.5 4.5h4v4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    );
    body.appendChild(proofLink);
  }

  article.appendChild(body);
  return article;
}

/* ==========================================================================
   Sections
   ========================================================================== */
function renderClientWork() {
  const clientItems = BY_SECTION.client;
  document.getElementById("work-count").textContent = `${clientItems.length} ${
    clientItems.length === 1 ? "project" : "projects"
  }`;

  const newest = SORTED[0];
  const updatedEl = document.getElementById("work-updated");
  if (newest && daysSince(newest.date) < 120) {
    const label = formatMonthYear(newest.date);
    if (label) {
      updatedEl.textContent = `Updated ${label}`;
      updatedEl.hidden = false;
    }
  } else {
    updatedEl.hidden = true;
  }

  const filterBar = document.getElementById("client-filters");
  const categories = ["All", ...new Set(clientItems.map((p) => p.category).filter(Boolean))];
  const filterFrag = document.createDocumentFragment();
  for (const cat of categories) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "filter-pill";
    btn.dataset.category = cat;
    btn.textContent = cat;
    btn.setAttribute("aria-pressed", String(cat === activeCategory));
    filterFrag.appendChild(btn);
  }
  filterBar.replaceChildren(filterFrag);

  function renderGrid() {
    const featuredWrap = document.getElementById("client-featured");
    const gridEl = document.getElementById("client-grid");
    const moreWrap = document.getElementById("client-more-wrap");

    const filtered =
      activeCategory === "All"
        ? clientItems
        : clientItems.filter((p) => p.category === activeCategory);

    const featured =
      activeCategory === "All"
        ? filtered.find((p) => p.featured) || filtered[0]
        : null;

    if (featured) {
      featuredWrap.replaceChildren(buildCard(featured, { featured: true, eager: true }));
      featuredWrap.hidden = false;
    } else {
      featuredWrap.replaceChildren();
      featuredWrap.hidden = true;
    }

    const rest = featured ? filtered.filter((p) => p.id !== featured.id) : filtered;
    const shown = rest.slice(0, clientLimit);
    const frag = document.createDocumentFragment();
    shown.forEach((p, idx) =>
      frag.appendChild(
        buildCard(p, { eager: !featured && idx === 0, aspectOverride: "16:9", staggerIdx: idx })
      )
    );
    gridEl.replaceChildren(frag);

    moreWrap.hidden = rest.length <= clientLimit;
  }

  filterBar.addEventListener("click", (e) => {
    const pill = e.target.closest(".filter-pill");
    if (!pill) return;
    const cat = pill.dataset.category;
    if (cat === activeCategory) return;
    activeCategory = cat;
    clientLimit = CLIENT_PAGE_SIZE;
    for (const b of filterBar.querySelectorAll(".filter-pill")) {
      b.setAttribute("aria-pressed", String(b.dataset.category === activeCategory));
    }
    renderGrid();
    observeReveals(document.getElementById("work"));
  });

  document.getElementById("client-more-btn").addEventListener("click", () => {
    clientLimit += CLIENT_PAGE_SIZE;
    renderGrid();
    observeReveals(document.getElementById("work"));
  });

  renderGrid();
}

function renderShowreels() {
  const reels = BY_SECTION.showreel;
  const master = reels.find((p) => p.featured) || reels[0];
  const masterEl = document.getElementById("showreel-featured");
  const railEl = document.getElementById("showreel-rail");

  if (master) {
    masterEl.replaceChildren(buildCard(master, { featured: true }));
  }

  const others = master ? reels.filter((p) => p.id !== master.id) : [];
  if (others.length > 0) {
    const frag = document.createDocumentFragment();
    others.forEach((p, idx) =>
      frag.appendChild(buildCard(p, { aspectOverride: "16:9", staggerIdx: idx }))
    );
    railEl.replaceChildren(frag);
  } else {
    railEl.replaceChildren();
  }
}

function renderRecreations() {
  const recs = BY_SECTION.recreation;
  const isVertical = (p) => p.aspect === "9:16" || p.aspect === "3:4" || p.aspect === "4:5";
  const landscape = recs.filter((p) => !isVertical(p));
  const vertical = recs.filter(isVertical);

  const gridEl = document.getElementById("recreation-grid");
  const lFrag = document.createDocumentFragment();
  landscape.forEach((p, idx) =>
    lFrag.appendChild(buildCard(p, { aspectOverride: "16:9", staggerIdx: idx }))
  );
  gridEl.replaceChildren(lFrag);

  const vWrap = document.getElementById("recreation-vertical-wrap");
  const vRail = document.getElementById("recreation-vertical-rail");
  if (vertical.length > 0) {
    document.getElementById("vertical-count").textContent = `${vertical.length} ${
      vertical.length === 1 ? "study" : "studies"
    }`;
    const vFrag = document.createDocumentFragment();
    vertical.forEach((p, idx) =>
      vFrag.appendChild(buildCard(p, { aspectOverride: "9:16", staggerIdx: idx }))
    );
    vRail.replaceChildren(vFrag);
    vWrap.hidden = false;
  } else {
    vWrap.hidden = true;
  }
}

function renderViralStyle() {
  const sectionEl = document.getElementById("viral");
  const gridEl = document.getElementById("viral-grid");
  const ctaWrap = document.getElementById("viral-cta-wrap");
  if (!sectionEl || !gridEl) return;

  const items = BY_SECTION.viral;
  const tiktokUrl = (SITE.contact?.tiktok || "").trim();

  if (items.length === 0 && !tiktokUrl) {
    sectionEl.hidden = true;
    return;
  }
  sectionEl.hidden = false;

  if (ctaWrap) {
    ctaWrap.replaceChildren();
    if (tiktokUrl) {
      const link = document.createElement("a");
      link.className = "btn btn--ember btn--sm";
      link.href = tiktokUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "More edits on TikTok (@chamaraedit)";
      link.insertAdjacentHTML(
        "beforeend",
        '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M4.5 9.5L9.5 4.5M5.5 4.5h4v4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      );
      ctaWrap.appendChild(link);
    }
  }

  const frag = document.createDocumentFragment();
  items.forEach((p, idx) =>
    frag.appendChild(buildCard(p, { aspectOverride: p.aspect || "9:16", staggerIdx: idx }))
  );
  gridEl.replaceChildren(frag);
}

function renderServicesAboutContact() {
  // Services (paper band)
  const servicesEl = document.getElementById("services-list");
  const sFrag = document.createDocumentFragment();
  (SITE.services || []).forEach((item, idx) => {
    const li = document.createElement("li");
    li.className = "service-item";

    const num = document.createElement("span");
    num.className = "service-index";
    num.textContent = String(idx + 1).padStart(2, "0");

    const content = document.createElement("div");
    const name = document.createElement("h3");
    name.className = "service-name";
    name.textContent = typeof item === "string" ? item : item.title;
    content.appendChild(name);

    if (typeof item === "object" && item.detail) {
      const detail = document.createElement("p");
      detail.className = "service-detail";
      detail.textContent = item.detail;
      content.appendChild(detail);
    }

    li.append(num, content);
    sFrag.appendChild(li);
  });
  servicesEl.replaceChildren(sFrag);

  // Tools (plain text pills)
  const toolsEl = document.getElementById("tools-list");
  const tFrag = document.createDocumentFragment();
  for (const tool of SITE.tools || []) {
    const li = document.createElement("li");
    li.className = "tool-pill";
    li.textContent = tool;
    tFrag.appendChild(li);
  }
  toolsEl.replaceChildren(tFrag);

  // Optional portrait slot
  const aside = document.getElementById("about-aside");
  if (SITE.portrait && SITE.portrait.trim()) {
    const frame = document.createElement("div");
    frame.className = "portrait-frame";
    const img = document.createElement("img");
    img.src = SITE.portrait.trim();
    img.alt = `${SITE.name} portrait`;
    img.width = 640;
    img.height = 800;
    img.loading = "lazy";
    img.decoding = "async";
    frame.appendChild(img);
    aside.replaceChildren(frame);
  } else {
    document.getElementById("about-location").textContent = `${SITE.location} (UTC+5:30)`;
  }

  // Contact buttons
  const replyEl = document.getElementById("contact-reply");
  if (SITE.replyTime && SITE.replyTime.trim()) {
    replyEl.textContent = SITE.replyTime.trim();
    replyEl.hidden = false;
  } else {
    replyEl.hidden = true;
  }

  const c = SITE.contact || {};
  const actionsEl = document.getElementById("contact-actions");
  const directEl = document.getElementById("contact-direct");
  const cFrag = document.createDocumentFragment();
  let primaryAssigned = false;

  const nextBtnClass = () => {
    if (!primaryAssigned) {
      primaryAssigned = true;
      return "btn btn--ember";
    }
    return "btn btn--ghost";
  };

  if (c.email && c.email.trim()) {
    const email = c.email.trim();
    const mail = document.createElement("a");
    mail.className = nextBtnClass();
    mail.href = `mailto:${email}?subject=${encodeURIComponent("Video Editing Project Inquiry")}`;
    mail.setAttribute("aria-label", `Email ${email}`);
    mail.textContent = "Email me";
    cFrag.appendChild(mail);

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "btn btn--ghost";
    copyBtn.textContent = "Copy email";
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(email);
      } catch {
        const ta = document.createElement("textarea");
        ta.value = email;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      copyBtn.textContent = "Email copied";
      setTimeout(() => {
        copyBtn.textContent = "Copy email";
      }, 1800);
    });
    cFrag.appendChild(copyBtn);

    if (directEl) {
      directEl.textContent = `Direct: ${email}`;
      directEl.hidden = false;
    }
  } else if (directEl) {
    directEl.hidden = true;
  }

  if (c.whatsapp && c.whatsapp.trim()) {
    const digits = c.whatsapp.replace(/[^\d]/g, "");
    if (digits) {
      const wa = document.createElement("a");
      wa.className = nextBtnClass();
      wa.href = `https://wa.me/${digits}?text=${encodeURIComponent(
        `Hi ${SITE.name.split(" ")[0]}, I'd like to discuss an editing project.`
      )}`;
      wa.target = "_blank";
      wa.rel = "noopener noreferrer";
      wa.textContent = "WhatsApp";
      cFrag.appendChild(wa);
    }
  }

  for (const [label, url] of [
    ["Upwork", c.upwork],
    ["TikTok", c.tiktok],
    ["Facebook", c.facebook],
    ["Instagram", c.instagram],
    ["YouTube", c.youtube],
  ]) {
    if (!url || !url.trim()) continue;
    const link = document.createElement("a");
    link.className = nextBtnClass();
    link.href = url.trim();
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = label;
    cFrag.appendChild(link);
  }

  if (cFrag.childElementCount === 0) {
    const note = document.createElement("p");
    note.className = "contact-empty";
    note.append(
      document.createTextNode("Add your email, WhatsApp, or Upwork profile in "),
      Object.assign(document.createElement("code"), { textContent: "data/projects.js" }),
      document.createTextNode(" to enable direct booking buttons.")
    );
    cFrag.appendChild(note);
  }

  actionsEl.replaceChildren(cFrag);
}

/* ==========================================================================
   Delegation & Mobile Menu
   ========================================================================== */
function initDelegation() {
  const main = document.getElementById("main");
  main.addEventListener("click", (e) => {
    const trigger = e.target.closest(".card-trigger[data-project-id]");
    if (!trigger) return;
    player.openProject(trigger.dataset.projectId, { triggerEl: trigger });
  });

  const warmOnce = (e) => {
    if (e.target.closest?.(".card-trigger, #hero-reel-btn")) {
      warmYouTubeOrigin();
      document.removeEventListener("pointerover", warmOnce);
      document.removeEventListener("touchstart", warmOnce);
      document.removeEventListener("focusin", warmOnce);
    }
  };
  document.addEventListener("pointerover", warmOnce, { passive: true });
  document.addEventListener("touchstart", warmOnce, { passive: true });
  document.addEventListener("focusin", warmOnce, { passive: true });
}

function initMobileSheet() {
  const sheet = document.getElementById("mobile-nav");
  const toggleBtn = document.getElementById("menu-toggle");
  const closeBtn = document.getElementById("menu-close");

  function setOpen(open) {
    sheet.hidden = !open;
    toggleBtn.setAttribute("aria-expanded", String(open));
    document.documentElement.classList.toggle("modal-open", open);
    document.body.classList.toggle("modal-open", open);
    if (open) {
      closeBtn.focus({ preventScroll: true });
    } else {
      toggleBtn.focus({ preventScroll: true });
    }
  }

  toggleBtn.addEventListener("click", () => setOpen(true));
  closeBtn.addEventListener("click", () => setOpen(false));
  sheet.addEventListener("click", (e) => {
    if (e.target.closest("a[href^='#']")) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !sheet.hidden) {
      setOpen(false);
    }
  });
}

/* ==========================================================================
   Boot (yielded in micro-chunks so 4x-throttled mobile TBT stays < 100 ms)
   ========================================================================== */
const yieldIdle = () => new Promise((resolve) => setTimeout(resolve, 0));

hydrateSite();
initDelegation();
initMobileSheet();
player.openFromInitialHash();

scheduleIdle(async () => {
  initClocksAndTimecode();
  await yieldIdle();
  renderClientWork();
  await yieldIdle();
  renderShowreels();
  await yieldIdle();
  renderRecreations();
  await yieldIdle();
  renderViralStyle();
  await yieldIdle();
  renderServicesAboutContact();
  await yieldIdle();
  observeReveals();
});
