/**
 * YouTube Facade & Single-Iframe Theater Player
 * ---------------------------------------------------------------------------
 * Guarantees:
 * - Zero YouTube player iframes exist on page load.
 * - Preconnect to https://www.youtube-nocookie.com injects once on first card interaction.
 * - Exactly one iframe exists while the modal is open, created synchronously on tap,
 *   and destroyed completely (iframe.remove()) on close.
 * - Supports Escape, backdrop click, Close button, phone Back button, ArrowLeft/Right,
 *   deep links (#p={id}), and My recreation | Original switching.
 */

const ASPECT_MAP = {
  "16:9": { css: "16 / 9", num: 16 / 9, width: 1280, height: 720 },
  "9:16": { css: "9 / 16", num: 9 / 16, width: 720, height: 1280 },
  "1:1":  { css: "1 / 1",  num: 1,      width: 1080, height: 1080 },
  "4:5":  { css: "4 / 5",  num: 4 / 5,  width: 1080, height: 1350 }
};

export function getAspectSpec(aspect) {
  return ASPECT_MAP[aspect] || ASPECT_MAP["16:9"];
}

let preconnectedPlayer = false;

/**
 * Inject preconnect for youtube-nocookie.com once on first user intent.
 */
export function warmYouTubeOrigin() {
  if (preconnectedPlayer) return;
  preconnectedPlayer = true;
  if (document.querySelector('link[rel="preconnect"][href="https://www.youtube-nocookie.com"]')) {
    return;
  }
  const link = document.createElement("link");
  link.rel = "preconnect";
  link.href = "https://www.youtube-nocookie.com";
  document.head.appendChild(link);
}

/**
 * Build thumbnail candidate list: custom thumb first, then YouTube fallback chain.
 */
function getThumbCandidates(project) {
  const list = [];
  if (project.thumb) {
    list.push(project.thumb);
  }
  const id = (project.youtubeId || "").trim();
  if (id) {
    const safeId = encodeURIComponent(id);
    list.push(
      `https://i.ytimg.com/vi_webp/${safeId}/maxresdefault.webp`,
      `https://i.ytimg.com/vi/${safeId}/hq720.jpg`,
      `https://i.ytimg.com/vi/${safeId}/hqdefault.jpg`
    );
  }
  return list;
}

/**
 * Create a zero-CLS thumbnail element with automatic fallback to gradient slate.
 */
export function createThumbnailMedia(project, { eager = false, aspectOverride = "" } = {}) {
  const spec = getAspectSpec(aspectOverride || project.aspect);
  const wrap = document.createElement("div");
  wrap.className = "thumb-box" + ((aspectOverride || project.aspect) === "9:16" ? " thumb-box--9-16" : "");

  const fallback = document.createElement("div");
  fallback.className = "thumb-fallback";

  const fbAspect = document.createElement("span");
  fbAspect.className = "thumb-fallback-aspect";
  fbAspect.textContent = `${project.aspect || "16:9"} · ${project.category || project.section}`;

  const fbTitle = document.createElement("span");
  fbTitle.className = "thumb-fallback-title";
  fbTitle.textContent = project.title;

  fallback.append(fbAspect, fbTitle);

  const candidates = getThumbCandidates(project);
  if (candidates.length > 0) {
    fallback.hidden = true;
    const img = document.createElement("img");
    img.className = "thumb-img";
    img.alt = `${project.title} thumbnail`;
    img.width = spec.width;
    img.height = spec.height;
    img.decoding = "async";
    if (eager) {
      img.setAttribute("fetchpriority", "high");
    } else {
      img.loading = "lazy";
    }

    let idx = 0;
    const tryNext = () => {
      idx += 1;
      if (idx < candidates.length) {
        img.src = candidates[idx];
      } else {
        img.remove();
        fallback.hidden = false;
      }
    };

    img.addEventListener("error", tryNext);
    // YouTube sometimes returns a 120x90 grey stub with HTTP 200 when maxres/hq720 is absent
    img.addEventListener("load", () => {
      if (img.naturalWidth === 120 && img.naturalHeight === 90 && idx < candidates.length - 1) {
        tryNext();
      }
    });

    img.src = candidates[0];
    wrap.append(img, fallback);
  } else {
    wrap.appendChild(fallback);
  }

  return wrap;
}

function formatYear(dateStr) {
  if (!dateStr) return "";
  const match = String(dateStr).match(/^(\d{4})/);
  return match ? match[1] : "";
}

function sectionDisplayLabel(section) {
  if (section === "showreel") return "SHOWREEL";
  if (section === "recreation") return "RECREATION";
  return "CLIENT WORK";
}

function copyTextFallback(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand("copy");
  } finally {
    ta.remove();
  }
}

/**
 * Initialize the single shared theater <dialog> controller.
 */
export function createTheaterPlayer(projects) {
  const dialog = document.getElementById("theater-dialog");
  const playerFrame = document.getElementById("player-frame");
  const sectionLabelEl = document.getElementById("modal-section-label");
  const counterEl = document.getElementById("modal-counter");
  const prevBtn = document.getElementById("modal-prev");
  const nextBtn = document.getElementById("modal-next");
  const closeBtn = document.getElementById("modal-close");
  const recreationBar = document.getElementById("modal-recreation-bar");
  const switchRecBtn = document.getElementById("switch-recreation");
  const switchOrigBtn = document.getElementById("switch-original");
  const creditEl = document.getElementById("modal-original-credit");
  const metaRowEl = document.getElementById("modal-meta-row");
  const titleEl = document.getElementById("modal-title");
  const summaryEl = document.getElementById("modal-summary");
  const tagsEl = document.getElementById("modal-tags");
  const notesEl = document.getElementById("modal-notes");
  const shareBtn = document.getElementById("modal-share");
  const shareLabel = document.getElementById("modal-share-label");

  const projectById = new Map(projects.map((p) => [p.id, p]));
  const baseUrl = window.location.pathname + window.location.search;

  let activeProject = null;
  let sectionList = [];
  let sectionIndex = 0;
  let sourceMode = "recreation";
  let pushedHistory = false;
  let lastFocused = null;
  let shareResetTimer = 0;

  function removeIframe() {
    const existing = playerFrame.querySelector("iframe");
    if (existing) existing.remove();
    playerFrame.replaceChildren();
  }

  function mountVideo(youtubeId, titleText, emptyHint) {
    removeIframe();
    const cleanId = (youtubeId || "").trim();

    if (!cleanId) {
      const box = document.createElement("div");
      box.className = "player-empty";

      const badge = document.createElement("span");
      badge.className = "player-empty-badge";
      badge.textContent = "Preview placeholder";

      const heading = document.createElement("p");
      heading.className = "player-empty-title";
      heading.textContent = titleText;

      const msg = document.createElement("p");
      msg.className = "player-empty-msg";
      msg.append(document.createTextNode(emptyHint || "Add a YouTube ID in "));
      const code = document.createElement("code");
      code.textContent = "data/projects.js";
      msg.append(code, document.createTextNode(" to stream this piece in HD/4K."));

      box.append(badge, heading, msg);
      playerFrame.appendChild(box);
      return;
    }

    warmYouTubeOrigin();

    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(cleanId)}?autoplay=1&rel=0&playsinline=1&iv_load_policy=3&color=white`;
    iframe.title = titleText;
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    playerFrame.appendChild(iframe);
  }

  function renderProjectDetails(project) {
    const aspectSpec = getAspectSpec(project.aspect);
    playerFrame.style.aspectRatio = aspectSpec.css;
    playerFrame.style.setProperty("--ar-num", String(aspectSpec.num));

    sectionLabelEl.textContent = sectionDisplayLabel(project.section);
    counterEl.textContent = `${sectionIndex + 1} / ${sectionList.length}`;
    prevBtn.disabled = sectionList.length <= 1;
    nextBtn.disabled = sectionList.length <= 1;

    // Meta row
    metaRowEl.replaceChildren();
    const metaParts = [
      project.client || "",
      project.category || "",
      formatYear(project.date),
      project.duration || ""
    ].filter(Boolean);

    metaParts.forEach((part, idx) => {
      if (idx > 0) {
        const sep = document.createElement("span");
        sep.textContent = "/";
        sep.setAttribute("aria-hidden", "true");
        metaRowEl.appendChild(sep);
      }
      const span = document.createElement("span");
      span.textContent = part;
      metaRowEl.appendChild(span);
    });

    if (project.sample) {
      const sampleTag = document.createElement("span");
      sampleTag.className = "chip-tag chip-tag--sample";
      sampleTag.textContent = "SAMPLE";
      metaRowEl.appendChild(sampleTag);
    }

    titleEl.textContent = project.title;
    summaryEl.textContent = project.summary || "";
    summaryEl.hidden = !project.summary;

    // Role + Tool tags
    tagsEl.replaceChildren();
    (project.role || []).forEach((r) => {
      const chip = document.createElement("span");
      chip.className = "role-chip";
      chip.textContent = r;
      tagsEl.appendChild(chip);
    });
    (project.tools || []).forEach((t) => {
      const chip = document.createElement("span");
      chip.className = "modal-tool-chip";
      chip.textContent = t;
      tagsEl.appendChild(chip);
    });

    // Optional challenge / approach / result notes
    notesEl.replaceChildren();
    const notes = [
      ["Challenge", project.challenge],
      ["Approach", project.approach],
      ["Result", project.result]
    ].filter(([, val]) => Boolean(val && String(val).trim()));

    if (notes.length > 0) {
      notes.forEach(([label, val]) => {
        const item = document.createElement("div");
        item.className = "modal-note-item";
        const dt = document.createElement("dt");
        dt.textContent = label;
        const dd = document.createElement("dd");
        dd.textContent = val;
        item.append(dt, dd);
        notesEl.appendChild(item);
      });
      notesEl.hidden = false;
    } else {
      notesEl.hidden = true;
    }

    // Recreation original switch
    const hasOriginal = project.section === "recreation" &&
      project.original &&
      Boolean((project.original.youtubeId || "").trim() || (project.original.credit || "").trim());

    if (hasOriginal) {
      recreationBar.hidden = false;
      sourceMode = "recreation";
      switchRecBtn.setAttribute("aria-pressed", "true");
      switchOrigBtn.setAttribute("aria-pressed", "false");
      creditEl.textContent = project.original.credit || "";
      creditEl.hidden = !project.original.credit;
    } else {
      recreationBar.hidden = true;
    }

    mountVideo(project.youtubeId, project.title, "Add a YouTube ID in ");
  }

  function lockBodyScroll(locked) {
    document.documentElement.classList.toggle("modal-open", locked);
    document.body.classList.toggle("modal-open", locked);
  }

  function teardownModal() {
    removeIframe();
    if (dialog.open) {
      dialog.close();
    }
    lockBodyScroll(false);
    activeProject = null;
    shareLabel.textContent = "Share";
    if (lastFocused && typeof lastFocused.focus === "function" && lastFocused.isConnected) {
      lastFocused.focus({ preventScroll: true });
    }
    lastFocused = null;
  }

  function openProject(projectId, { fromHash = false, push = true, triggerEl = null } = {}) {
    const project = projectById.get(projectId);
    if (!project) return false;

    const wasOpen = dialog.open;
    if (!wasOpen) {
      lastFocused = triggerEl || document.activeElement;
    }

    activeProject = project;
    sectionList = projects.filter((p) => p.section === project.section);
    sectionIndex = Math.max(0, sectionList.findIndex((p) => p.id === project.id));

    if (!wasOpen) {
      lockBodyScroll(true);
      dialog.showModal();
    }

    renderProjectDetails(project);

    const hashUrl = `#p=${encodeURIComponent(project.id)}`;
    if (!wasOpen && push && !fromHash) {
      pushedHistory = true;
      history.pushState({ modalProject: project.id }, "", hashUrl);
    } else if (wasOpen || fromHash) {
      history.replaceState({ modalProject: project.id }, "", hashUrl);
    }

    if (!wasOpen) {
      closeBtn.focus({ preventScroll: true });
    }
    return true;
  }

  function requestClose() {
    removeIframe();
    lockBodyScroll(false);
    if (pushedHistory) {
      pushedHistory = false;
      if (dialog.open) dialog.close();
      history.back();
    } else {
      teardownModal();
      if (window.location.hash.startsWith("#p=")) {
        history.replaceState(null, "", baseUrl);
      }
    }
  }

  function stepProject(delta) {
    if (!activeProject || sectionList.length <= 1) return;
    const nextIdx = (sectionIndex + delta + sectionList.length) % sectionList.length;
    const nextProj = sectionList[nextIdx];
    if (nextProj) {
      openProject(nextProj.id, { push: false });
    }
  }

  function setRecreationMode(mode) {
    if (!activeProject || !activeProject.original) return;
    sourceMode = mode;
    const isOrig = mode === "original";
    switchRecBtn.setAttribute("aria-pressed", String(!isOrig));
    switchOrigBtn.setAttribute("aria-pressed", String(isOrig));
    if (isOrig) {
      mountVideo(
        activeProject.original.youtubeId,
        `${activeProject.title} (Original)`,
        "Add an original YouTube ID in "
      );
    } else {
      mountVideo(activeProject.youtubeId, activeProject.title, "Add a YouTube ID in ");
    }
  }

  // Controls
  closeBtn.addEventListener("click", requestClose);
  prevBtn.addEventListener("click", () => stepProject(-1));
  nextBtn.addEventListener("click", () => stepProject(1));

  switchRecBtn.addEventListener("click", () => setRecreationMode("recreation"));
  switchOrigBtn.addEventListener("click", () => setRecreationMode("original"));

  // Backdrop click closes modal
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) {
      requestClose();
    }
  });

  // Intercept ESC cancel to keep iframe cleanup & history synced
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    requestClose();
  });

  // Safety net if native <dialog> closes without cancel
  dialog.addEventListener("close", () => {
    removeIframe();
    lockBodyScroll(false);
    if (pushedHistory) {
      pushedHistory = false;
      history.back();
    } else if (window.location.hash.startsWith("#p=")) {
      history.replaceState(null, "", baseUrl);
    }
    if (lastFocused && typeof lastFocused.focus === "function" && lastFocused.isConnected) {
      lastFocused.focus({ preventScroll: true });
    }
    activeProject = null;
    lastFocused = null;
  });

  // Keyboard navigation + focus trap inside <dialog>
  dialog.addEventListener("keydown", (e) => {
    if (!dialog.open) return;

    if (e.key === "ArrowLeft" && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      stepProject(-1);
      return;
    }
    if (e.key === "ArrowRight" && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      stepProject(1);
      return;
    }

    if (e.key === "Tab") {
      const focusables = Array.from(
        dialog.querySelectorAll(
          'button:not([disabled]), a[href], iframe, [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => !el.hidden && el.offsetParent !== null);

      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // Share / copy deep link
  shareBtn.addEventListener("click", async () => {
    if (!activeProject) return;
    const shareUrl = new URL(window.location.href);
    shareUrl.hash = `p=${encodeURIComponent(activeProject.id)}`;
    const urlStr = shareUrl.toString();

    if (navigator.share) {
      try {
        await navigator.share({
          title: activeProject.title,
          text: activeProject.summary || activeProject.title,
          url: urlStr
        });
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(urlStr);
      } else {
        copyTextFallback(urlStr);
      }
      shareLabel.textContent = "Link copied";
    } catch {
      copyTextFallback(urlStr);
      shareLabel.textContent = "Link copied";
    }

    clearTimeout(shareResetTimer);
    shareResetTimer = window.setTimeout(() => {
      shareLabel.textContent = "Share";
    }, 2000);
  });

  // Phone Back button & deep link sync
  function getHashProjectId() {
    const hash = window.location.hash || "";
    if (!hash.startsWith("#p=")) return "";
    try {
      return decodeURIComponent(hash.slice(3));
    } catch {
      return "";
    }
  }

  window.addEventListener("popstate", () => {
    const id = getHashProjectId();
    if (id && projectById.has(id)) {
      openProject(id, { fromHash: true, push: false });
    } else {
      pushedHistory = false;
      if (dialog.open || playerFrame.querySelector("iframe")) {
        teardownModal();
      }
    }
  });

  window.addEventListener("hashchange", () => {
    const id = getHashProjectId();
    if (id && projectById.has(id)) {
      if (!activeProject || activeProject.id !== id) {
        openProject(id, { fromHash: true, push: false });
      }
    } else if (dialog.open) {
      pushedHistory = false;
      teardownModal();
    }
  });

  return {
    openProject,
    openFromInitialHash() {
      const id = getHashProjectId();
      if (id && projectById.has(id)) {
        openProject(id, { fromHash: true, push: false });
      }
    }
  };
}
