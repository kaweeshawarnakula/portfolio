/**
 * YouTube Facade & Single-Iframe Theater Player
 * ---------------------------------------------------------------------------
 * Guarantees:
 * - Zero YouTube player iframes exist on page load.
 * - Preconnects to YouTube embed & player JS CDNs inject once on first card interaction.
 * - Exactly one iframe exists while the modal is open, created synchronously on tap,
 *   and destroyed completely (iframe.remove()) on close.
 * - Poster overlay displays the cached HD thumbnail at 0ms while YouTube initializes,
 *   requests hd1080 quality via enablejsapi=1, and auto-rescues blocked mobile autoplay
 *   (mute + playVideo + one-tap "Tap for sound" pill).
 */

const ASPECT_MAP = {
  "16:9": { css: "16 / 9", num: 16 / 9, width: 1280, height: 720 },
  "9:16": { css: "9 / 16", num: 9 / 16, width: 720, height: 1280 },
  "3:4":  { css: "3 / 4",  num: 3 / 4,  width: 900, height: 1200 },
  "1:1":  { css: "1 / 1",  num: 1,      width: 1080, height: 1080 },
  "4:5":  { css: "4 / 5",  num: 4 / 5,  width: 1080, height: 1350 }
};

export function getAspectSpec(aspect) {
  return ASPECT_MAP[aspect] || ASPECT_MAP["16:9"];
}

let preconnectedPlayer = false;

/**
 * Inject preconnect links for YouTube embed & player JS CDN once on first user intent.
 */
export function warmYouTubeOrigin() {
  if (preconnectedPlayer) return;
  preconnectedPlayer = true;
  for (const href of ["https://www.youtube.com", "https://s.ytimg.com"]) {
    if (!document.querySelector(`link[rel="preconnect"][href="${href}"]`)) {
      const link = document.createElement("link");
      link.rel = "preconnect";
      link.href = href;
      document.head.appendChild(link);
    }
  }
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
  const aspectKey = aspectOverride || project.aspect;
  const spec = getAspectSpec(aspectKey);
  const wrap = document.createElement("div");
  wrap.className = "thumb-box" + (aspectKey === "9:16" ? " thumb-box--9-16" : aspectKey === "3:4" ? " thumb-box--3-4" : "");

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
  if (section === "viral") return "AFTER EFFECTS VIRAL";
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
  const notesWrapEl = document.getElementById("modal-notes-wrap");
  const notesEl = document.getElementById("modal-notes");
  const proofLinkEl = document.getElementById("modal-proof-link");
  const proofLabelEl = document.getElementById("modal-proof-label");
  const shareBtn = document.getElementById("modal-share");
  const shareLabel = document.getElementById("modal-share-label");

  const projectById = new Map(projects.map((p) => [p.id, p]));
  const baseUrl = window.location.pathname + window.location.search;

  let activeProject = null;
  let sectionList = [];
  let sectionIndex = 0;
  let pushedHistory = false;
  let lastFocused = null;
  let shareResetTimer = 0;

  let activeIframe = null;
  let activeAspect = "16:9";
  let activePoster = null;
  let activeSoundBtn = null;
  let hasStartedPlaying = false;
  let connectedBridge = false;
  let rescueAttempted = false;
  let autoMuted = false;
  let lastPlayerState = null;
  let handshakeTimer = 0;
  let rescueTimer = 0;
  let revealTimer = 0;
  let scaleRaf = 0;
  let resizeObserver = null;

  function syncIframeScale(iframe = activeIframe, aspectKey = activeAspect) {
    if (!iframe || !playerFrame) return;
    const frameW = playerFrame.clientWidth;
    if (!frameW) return;
    const spec = getAspectSpec(aspectKey);
    // Keep embed layout width at HD thresholds so YouTube serves 1080p Shorts cleanly.
    const targetW = aspectKey === "16:9" ? (frameW >= 640 ? 1280 : 720) : 720;
    if (frameW < targetW) {
      const targetH = Math.round(targetW / spec.num);
      const scale = frameW / targetW;
      iframe.style.maxWidth = "none";
      iframe.style.maxHeight = "none";
      iframe.style.width = `${targetW}px`;
      iframe.style.height = `${targetH}px`;
      iframe.style.right = "auto";
      iframe.style.bottom = "auto";
      iframe.style.transformOrigin = "0 0";
      iframe.style.transform = `scale(${scale})`;
    } else {
      iframe.style.maxWidth = "";
      iframe.style.maxHeight = "";
      iframe.style.width = "";
      iframe.style.height = "";
      iframe.style.right = "";
      iframe.style.bottom = "";
      iframe.style.transformOrigin = "";
      iframe.style.transform = "";
    }
  }

  function clearPlaybackTimers() {
    clearInterval(handshakeTimer);
    clearTimeout(rescueTimer);
    clearTimeout(revealTimer);
    cancelAnimationFrame(scaleRaf);
    handshakeTimer = 0;
    rescueTimer = 0;
    revealTimer = 0;
    scaleRaf = 0;
  }

  function sendYouTubeCommand(func, args = []) {
    if (!activeIframe || !activeIframe.contentWindow) return;
    try {
      activeIframe.contentWindow.postMessage(
        JSON.stringify({ event: "command", func, args }),
        "https://www.youtube.com"
      );
    } catch {
      // Cross-origin frame may already be unloaded
    }
  }

  function sendListeningHandshake() {
    if (!activeIframe || !activeIframe.contentWindow) return;
    try {
      activeIframe.contentWindow.postMessage(
        JSON.stringify({ event: "listening", id: 1, channel: "widget" }),
        "https://www.youtube.com"
      );
    } catch {
      // Ignore if not ready
    }
  }

  function hidePoster() {
    if (activePoster && !activePoster.classList.contains("is-hidden")) {
      activePoster.classList.add("is-hidden");
    }
  }

  function removeIframe() {
    clearPlaybackTimers();
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    const existing = playerFrame.querySelector("iframe");
    if (existing) existing.remove();
    activeIframe = null;
    activeAspect = "16:9";
    activePoster = null;
    activeSoundBtn = null;
    hasStartedPlaying = false;
    connectedBridge = false;
    rescueAttempted = false;
    autoMuted = false;
    lastPlayerState = null;
    playerFrame.replaceChildren();
  }

  function showEmbedErrorFallback(cleanId, titleText) {
    removeIframe();
    const box = document.createElement("div");
    box.className = "player-empty";

    const badge = document.createElement("span");
    badge.className = "player-empty-badge";
    badge.textContent = "External playback";

    const heading = document.createElement("p");
    heading.className = "player-empty-title";
    heading.textContent = titleText;

    const msg = document.createElement("p");
    msg.className = "player-empty-msg";
    msg.textContent = "Embedded playback was restricted by YouTube or your network settings.";

    const link = document.createElement("a");
    link.className = "btn btn--ember btn--sm";
    link.href = `https://youtu.be/${encodeURIComponent(cleanId)}`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Watch on YouTube";

    box.append(badge, heading, msg, link);
    playerFrame.appendChild(box);
  }

  function mountVideo(youtubeId, titleText, emptyHint, posterProject = activeProject) {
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
    activeAspect = (posterProject && posterProject.aspect) || "16:9";

    const params = new URLSearchParams({
      autoplay: "1",
      playsinline: "1",
      rel: "0",
      iv_load_policy: "3",
      modestbranding: "1",
      cc_load_policy: "0",
      color: "white",
      vq: "hd1080",
      enablejsapi: "1"
    });
    if (window.location.origin && window.location.origin !== "null") {
      params.set("origin", window.location.origin);
    }

    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(cleanId)}?${params.toString()}`;
    iframe.title = titleText;
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    activeIframe = iframe;

    // Clean full-brightness poster only until YouTube renders its first frame (never dimmed, zero text overlay)
    const poster = document.createElement("div");
    poster.className = "player-poster";
    poster.setAttribute("aria-hidden", "true");
    if (posterProject) {
      const thumbCandidates = getThumbCandidates({
        thumb: posterProject.id === activeProject?.id && cleanId === posterProject.youtubeId ? posterProject.thumb : "",
        youtubeId: cleanId
      });
      if (thumbCandidates.length > 0) {
        const img = document.createElement("img");
        img.className = "player-poster-img";
        img.alt = "";
        let idx = 0;
        img.addEventListener("error", () => {
          idx += 1;
          if (idx < thumbCandidates.length) img.src = thumbCandidates[idx];
          else img.remove();
        });
        img.src = thumbCandidates[0];
        poster.appendChild(img);
      }
    }
    activePoster = poster;

    // One-tap unmute pill (shown only when browser policy forces muted autoplay fallback)
    const soundBtn = document.createElement("button");
    soundBtn.type = "button";
    soundBtn.className = "sound-pill";
    soundBtn.hidden = true;
    soundBtn.textContent = "Tap for sound";
    soundBtn.addEventListener("click", () => {
      autoMuted = false;
      soundBtn.hidden = true;
      sendYouTubeCommand("unMute");
      sendYouTubeCommand("setVolume", [100]);
      sendYouTubeCommand("playVideo");
    });
    activeSoundBtn = soundBtn;

    playerFrame.append(iframe, poster, soundBtn);
    syncIframeScale(iframe, activeAspect);
    scaleRaf = window.requestAnimationFrame(() => {
      if (iframe === activeIframe) syncIframeScale(iframe, activeAspect);
    });
    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(() => {
        if (iframe === activeIframe) syncIframeScale(iframe, activeAspect);
      });
      resizeObserver.observe(playerFrame);
    }

    // Begin postMessage bridge immediately so it connects while YouTube is still in readyState="interactive"
    let ticks = 0;
    sendListeningHandshake();
    handshakeTimer = window.setInterval(() => {
      ticks += 1;
      if (iframe !== activeIframe || connectedBridge || ticks > 60) {
        clearInterval(handshakeTimer);
        handshakeTimer = 0;
        return;
      }
      sendListeningHandshake();
    }, 200);

    iframe.addEventListener("load", () => {
      if (iframe !== activeIframe) return;
      sendListeningHandshake();
      if (!hasStartedPlaying && !revealTimer) {
        revealTimer = window.setTimeout(() => {
          if (iframe === activeIframe && lastPlayerState !== 3) hidePoster();
        }, 1600);
      }
    });
  }

  function scheduleBlockedAutoplayRescue(targetIframe, delayMs = 700) {
    if (rescueTimer || rescueAttempted || hasStartedPlaying) return;
    rescueTimer = window.setTimeout(() => {
      rescueTimer = 0;
      if (targetIframe !== activeIframe || hasStartedPlaying || rescueAttempted) return;
      // Never mute while YouTube is actively buffering (3) or playing (1) with sound
      if (lastPlayerState === 1 || lastPlayerState === 3) return;
      rescueAttempted = true;
      autoMuted = true;
      sendYouTubeCommand("mute");
      sendYouTubeCommand("setPlaybackQuality", ["hd1080"]);
      sendYouTubeCommand("setPlaybackQualityRange", ["hd720", "hd1080"]);
      sendYouTubeCommand("playVideo");
      if (!revealTimer) {
        revealTimer = window.setTimeout(() => {
          if (targetIframe === activeIframe) hidePoster();
        }, 900);
      }
    }, delayMs);
  }

  window.addEventListener("message", (e) => {
    if (!activeIframe || e.source !== activeIframe.contentWindow) return;
    if (e.origin !== "https://www.youtube.com" && e.origin !== "https://www.youtube-nocookie.com") return;

    let data;
    try {
      data = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
    } catch {
      return;
    }
    if (!data || typeof data !== "object") return;

    if (data.event === "onReady" || data.event === "initialDelivery" || data.event === "infoDelivery") {
      connectedBridge = true;
      if (handshakeTimer) {
        clearInterval(handshakeTimer);
        handshakeTimer = 0;
      }
    }

    if (data.event === "onReady" || data.event === "initialDelivery") {
      if (data.info && typeof data.info.playerState === "number") {
        lastPlayerState = data.info.playerState;
      }
      sendYouTubeCommand("setPlaybackQuality", ["hd1080"]);
      sendYouTubeCommand("setPlaybackQualityRange", ["hd720", "hd1080"]);
      if (lastPlayerState === 1) {
        hasStartedPlaying = true;
        clearPlaybackTimers();
        hidePoster();
        if (activeSoundBtn) {
          activeSoundBtn.hidden = !(autoMuted || data.info?.muted === true);
        }
      } else {
        scheduleBlockedAutoplayRescue(activeIframe);
      }
    }

    if (data.event === "infoDelivery" && data.info) {
      if (typeof data.info.playerState === "number") {
        lastPlayerState = data.info.playerState;
      }
      if (data.info.playerState === 1) {
        hasStartedPlaying = true;
        clearPlaybackTimers();
        hidePoster();
        sendYouTubeCommand("setPlaybackQuality", ["hd1080"]);
        if (activeSoundBtn) {
          activeSoundBtn.hidden = !(autoMuted || data.info.muted === true);
        }
      } else if (data.info.playerState === -1 || data.info.playerState === 2 || data.info.playerState === 5) {
        if (!hasStartedPlaying && !rescueAttempted) {
          scheduleBlockedAutoplayRescue(activeIframe, 250);
        }
        if (rescueAttempted || hasStartedPlaying) hidePoster();
      } else if (data.info.muted === false && activeSoundBtn) {
        autoMuted = false;
        activeSoundBtn.hidden = true;
      }
    }

    if (data.event === "onError" && activeProject) {
      const code = Number(data.info);
      if (code === 100 || code === 101 || code === 150 || code === 153) {
        showEmbedErrorFallback(activeProject.youtubeId, activeProject.title);
      }
    }
  });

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

    if (proofLinkEl) {
      if (project.proof && project.proof.url) {
        proofLinkEl.href = project.proof.url;
        if (proofLabelEl) {
          proofLabelEl.textContent = project.proof.shortLabel || project.proof.badge || "View live proof";
        }
        proofLinkEl.hidden = false;
      } else {
        proofLinkEl.hidden = true;
      }
    }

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

    // Optional challenge / approach / result notes (collapsed cleanly by default)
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
      if (notesWrapEl) {
        notesWrapEl.hidden = false;
        notesWrapEl.open = false;
      }
    } else {
      notesEl.hidden = true;
      if (notesWrapEl) notesWrapEl.hidden = true;
    }

    // Recreation original switch
    const hasOriginal = project.section === "recreation" &&
      project.original &&
      Boolean((project.original.youtubeId || "").trim() || (project.original.credit || "").trim());

    if (hasOriginal) {
      recreationBar.hidden = false;
      switchRecBtn.setAttribute("aria-pressed", "true");
      switchOrigBtn.setAttribute("aria-pressed", "false");
      creditEl.textContent = project.original.credit || "";
      creditEl.hidden = !project.original.credit;
    } else {
      recreationBar.hidden = true;
    }

    mountVideo(project.youtubeId, project.title, "Add a YouTube ID in ", project);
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
    const isOrig = mode === "original";
    switchRecBtn.setAttribute("aria-pressed", String(!isOrig));
    switchOrigBtn.setAttribute("aria-pressed", String(isOrig));
    if (isOrig) {
      mountVideo(
        activeProject.original.youtubeId,
        `${activeProject.title} (Original)`,
        "Add an original YouTube ID in ",
        activeProject
      );
    } else {
      mountVideo(activeProject.youtubeId, activeProject.title, "Add a YouTube ID in ", activeProject);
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
          'button:not([disabled]), summary, a[href], iframe, [tabindex]:not([tabindex="-1"])'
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
