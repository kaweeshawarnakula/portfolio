# Kaveesha Prabath — Video Editor & Post-Production Portfolio

A fast, static, mobile-first portfolio website built with vanilla HTML, CSS, and ES modules (`zero frameworks`, `zero build step`). Designed around a single-iframe YouTube facade so the page loads instantaneously on mobile and never loads YouTube player scripts until a visitor taps play.

---

## Add a Video in 30 Seconds

You only ever need to edit **`data/projects.js`**. Cards, category filter pills, project counts, `NEW` badges, the `Updated` chip, and the hero `"Watch showreel"` button all update automatically.

1. Open **`tools/add-video.html`** in your browser (when previewing locally or deployed — it is `noindex` and not linked from the main page).
2. Paste any **unlisted or public YouTube URL** (`watch`, `youtu.be`, `shorts`, or `embed`), pick the section (`client`, `showreel`, or `recreation`), enter the title, and click **Copy object**.
3. Open **`data/projects.js`**, paste the object at the top of `export const PROJECTS = [ ... ]`, save, and delete the `sample: true` placeholder entries as you replace them with real work.

> **Tip — Direct client links:** Append `#p=your-project-id` to your site URL (for example `https://your-site.com/#p=apex-studio-launch-film`) to open a specific project directly in the theater player.

---

## Customize Your Profile & Contact Links

Open **`data/projects.js`** and update `export const SITE = { ... }`:

- `contact`: Add your `email`, `whatsapp` (digits with country code, e.g. `"94771234567"`), `upwork`, `instagram`, or `youtube`. Any empty field (`""`) stays hidden automatically.
- `replyTime`: e.g. `"Replies within 24h"` (hidden when empty).
- `stats`: Add proof metrics like `{ value: "5+", label: "Years editing" }` (hidden when `[]`).
- `availability`: Toggle `{ open: true, text: "Open for new projects" }`.
- `portrait`: Optional relative path to a WebP portrait (e.g. `"assets/portrait.webp"`).

---

## YouTube Studio Upload Checklist (For Unlisted Portfolio Clips)

Before copying a video URL into `data/projects.js`, confirm these settings in YouTube Studio:

1. **Visibility: `Unlisted`** — Clients can watch embedded on your portfolio without the video appearing on your public YouTube feed. (Do **not** use `Private`; private videos cannot play in embeds.)
2. **Allow embedding: `ON`** — Under *Video details -> Show more -> License and distribution*, keep **Allow embedding** checked.
3. **Upload in 1440p or 4K (`2560×1440` / `3840×2160`)** — Even for 1080p timelines, exporting/upscaling cleanly to 1440p/4K triggers YouTube's higher-bitrate VP9/AV1 encodes so dark gradients and grain look sharp instead of macro-blocked.
4. **Upload a custom thumbnail (`1280×720` or `1920×1080`)** — Pick a clean hero frame with zero text clutter; the site loads `maxresdefault.webp` first and automatically falls back through `hq720.jpg` and `hqdefault.jpg`.
5. **Turn off "Made for Kids"** — Keep standard playback controls and Picture-in-Picture enabled.

---

## Deploy to GitHub Pages

All asset, stylesheet, font, and ES module paths in this project are **relative** (no leading `/`), so it works both at a root custom domain and under a repository subpath (`https://username.github.io/repo-name/`).

1. Push all project files (`index.html`, `css/`, `js/`, `data/`, `assets/`, `tools/`) to a GitHub repository.
2. Go to **Settings -> Pages** in your GitHub repository.
3. Under **Build and deployment -> Source**, choose **Deploy from a branch**, select your `main` branch and `/ (root)` folder, then click **Save**.
4. Once published, optionally update `<link rel="canonical">`, `og:url`, and `og:image` in `index.html` with your full live HTTPS URL for richer social link previews.

---

## Local Preview Note

ES modules (`type="module"`) and YouTube embeds do **not** work over `file://`. Preview over a local HTTP server (for example `python3 -m http.server 8080`, `npx serve .`, or VS Code Live Server).
