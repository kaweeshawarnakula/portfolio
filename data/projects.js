/**
 * Portfolio Configuration & Video Catalog
 * ---------------------------------------------------------------------------
 * This is the ONLY file you need to edit to update copy, contact channels,
 * availability, or add/remove videos. Every card, filter pill, project count,
 * NEW badge, "Updated" label, and featured showreel updates automatically.
 */

export const SITE = {
  // Your display name shown in the wordmark, footer, and structured metadata.
  name: "Kaveesha Prabath",

  // Primary professional role used in SEO metadata and bio context.
  role: "Video Editor & Post-Production",

  // Short positioning tagline used in page title and social previews.
  tagline: "Premium Video Editing & Post-Production",

  // Hero H1 headline. Wrap words in *asterisks* to render them in italic ember.
  heroTitle: "Edits that *hold attention.*",

  // Supporting one-sentence pitch directly below the hero headline.
  heroSub: "Premium video editing and post-production for creators and brands. Cut for retention, finished to cinema standard.",

  // City/country shown in the hero and footer.
  location: "Sri Lanka",

  // IANA timezone used to render your live local time for international clients.
  timezone: "Asia/Colombo",

  // Live availability badge in the hero and contact section.
  availability: {
    open: true,                  // true = lime live indicator, false = muted status
    text: "Open for new projects" // short status message shown to clients
  },

  // Direct contact channels. Any empty string ("") is hidden automatically.
  contact: {
    email: "kavishawarnakulasuriya6@gmail.com",
    whatsapp: "94773714459",
    upwork: "https://www.upwork.com/services/product/video-audio-viral-short-form-video-editing-reel-tiktok-reels-shorts-2106748240086185957?ref=project_share",
    facebook: "https://www.facebook.com/share/1CmPUJ3YbY/",
    tiktok: "https://www.tiktok.com/@chamaraedit?_r=1&_t=ZN-9Bv2rxpMgKs",
    instagram: "",
    youtube: ""
  },

  // Expected response window shown near contact buttons. Leave "" to hide.
  replyTime: "Replies within 24h",

  // Six core post-production services rendered in the light "paper" band.
  // Each item can be { title, detail } or a plain string.
  services: [
    {
      title: "Commercial & Brand Films",
      detail: "Story-led pacing, rhythm cutting, and finishing for product launches and brand spots."
    },
    {
      title: "YouTube & Documentary Edits",
      detail: "Retention-focused structure, J/L cuts, pacing resets, and B-roll storytelling."
    },
    {
      title: "Color Grading (DaVinci Resolve)",
      detail: "Shot matching, balanced skin tones, film-print contrast, and cohesive look creation."
    },
    {
      title: "Motion Graphics & Title Systems",
      detail: "Custom typography, UI callouts, lower thirds, and reusable After Effects toolkits."
    },
    {
      title: "Sound Design & Mix Finishing",
      detail: "Dialogue cleanup, foley layering, risers, ambience, and broadcast-safe loudness."
    },
    {
      title: "Subtitles, Captions & VFX Cleanup",
      detail: "Frame-accurate captions, SRT exports, screen replacements, and clean object removal."
    }
  ],

  // Software & craft pills rendered in the About section (plain text, no logos).
  tools: [
    "Premiere Pro",
    "After Effects",
    "DaVinci Resolve",
    "Blender",
    "Motion Graphics",
    "Animated Typography",
    "Sound Design",
    "AI Creative Workflows"
  ],

  // Optional proof metrics shown in the hero, e.g. [{ value: "5+", label: "Years editing" }].
  // Leave empty ([]) to hide the stats row.
  stats: [
    { value: "4K / 60", label: "Master delivery" },
    { value: "75K+", label: "Organic Facebook reach" },
    { value: "24–48h", label: "First rough cut" },
    { value: "Remote", label: "Worldwide clients" }
  ],

  // Optional local WebP portrait path (e.g. "assets/portrait.webp"). Leave "" to omit.
  portrait: "",

  // Number of days a video counts as "NEW" based on its `date` field.
  newBadgeDays: 45
};

/**
 * PROJECTS
 * ---------------------------------------------------------------------------
 * Add a new object here (newest first, or any order — the site sorts by date)
 * and the UI updates automatically without touching HTML.
 *
 * Field reference (every object):
 * - id:        Unique URL-safe slug (powers #p={id} deep links).
 * - section:   "client" | "showreel" | "recreation" | "viral"
 * - title:     Project title shown on card and inside the theater modal.
 * - youtubeId: Unlisted or public YouTube video ID (e.g. "dQw4w9WgXcQ"). Leave "" for placeholder.
 * - aspect:    "16:9" | "9:16" | "1:1" | "4:5" (sizes the theater modal player).
 * - category:  Free text label; filter pills in Client Work build automatically from these.
 * - client:    Client or brand name (use "Confidential" for NDA work).
 * - role:      Array of hats worn, e.g. ["Edit", "Color", "Sound"].
 * - tools:     Array of tools used, e.g. ["Premiere Pro", "After Effects"].
 * - date:      ISO date "YYYY-MM-DD" — drives sorting, NEW chip, and "Updated" header badge.
 * - duration:  Display duration string, e.g. "03:42".
 * - summary:   One-line description explaining what the piece is and why it works.
 * - challenge: Optional case-study note shown in the theater modal.
 * - approach:  Optional editing/post-production breakdown shown in the theater modal.
 * - result:    Optional measurable outcome or deliverable note (e.g. "1.2M views").
 * - featured:  true promotes the card as the large hero slot in "client" or master frame in "showreel".
 * - thumb:     Optional custom relative image path (used before YouTube thumbnail fallback).
 * - sample:    Optional boolean; true displays a subtle "SAMPLE" tag so placeholder items are obvious.
 * - original:  Recreations only: { youtubeId: "", credit: "" } enables the "My recreation | Original" switch.
 */
export const PROJECTS = [
  {
    id: "dinemore-coffee-board-animation",
    section: "client",
    title: "Dinemore — Animated Coffee Menu Board",
    youtubeId: "Jy7p2XhYrs0",
    aspect: "16:9",
    category: "Commercial",
    client: "Dinemore",
    role: ["Motion", "Animation", "Edit"],
    tools: ["After Effects", "Premiere Pro"],
    date: "2026-12-02",
    duration: "00:15",
    summary: "Animated digital coffee menu board produced for Dinemore franchise locations for high-impact in-store commercial display.",
    challenge: "Hold counter-side customer attention with clear menu readability and appetizing visual pacing.",
    approach: "Designed and animated smooth product transitions, focal callouts, and seamless motion rhythm suited for commercial screen loops.",
    result: "Used across Dinemore franchise outlets as their animated coffee board.",
    featured: true,
    thumb: ""
  },
  {
    id: "chanaka-real-estate-series-feature",
    section: "client",
    title: "New Zealand Real Estate Series — Feature Edit",
    youtubeId: "M1OROBwGO_U",
    aspect: "16:9",
    category: "Commercial",
    client: "Mr. Chanaka (New Zealand)",
    role: ["Edit", "Color", "Sound"],
    tools: ["Premiere Pro", "DaVinci Resolve", "After Effects"],
    date: "2026-12-03",
    duration: "07:26",
    summary: "Widescreen real estate series episode edited for New Zealand real estate agent Mr. Chanaka with clean presenter pacing, balanced interior color, and crisp voice finishing.",
    challenge: "Maintain viewer retention across a multi-minute spoken-camera real estate segment while keeping branding and audio crystal clear.",
    approach: "Paced talking-head cuts cleanly, leveled wireless mic dialogue, balanced warm interior tones, and finished in full 16:9 HD.",
    result: "Added to Mr. Chanaka's ongoing New Zealand real estate video series.",
    featured: false,
    thumb: ""
  },
  {
    id: "chanaka-modern-salon-pakuranga-promo",
    section: "client",
    title: "The Modern Salon Pakuranga — Auckland Spotlight",
    youtubeId: "N2E9k-OTNQA",
    aspect: "9:16",
    category: "Commercial",
    client: "Mr. Chanaka (New Zealand)",
    role: ["Edit", "Color", "Sound"],
    tools: ["Premiere Pro", "DaVinci Resolve", "After Effects"],
    date: "2026-12-02",
    duration: "08:44",
    summary: "Promotional business spotlight edited for New Zealand real estate agent Mr. Chanaka, featuring Mr. Suresh's The Modern Salon in Pakuranga, Auckland.",
    challenge: "Highlight a local Auckland salon owner's craft with warm, welcoming pacing while keeping the promotional walkthrough crisp for viewers.",
    approach: "Structured host and salon cutaways for natural flow, balanced interior skin tones, and polished dialogue clarity against subtle music beds.",
    result: "Published as part of Mr. Chanaka's Auckland local business promotion series.",
    featured: false,
    thumb: ""
  },
  {
    id: "ranjan-visa-75k-organic-promo",
    section: "client",
    title: "Visa Consultancy Growth Reel — 75K Organic Views",
    youtubeId: "rpL0Gzpru3I",
    aspect: "9:16",
    category: "Short-Form",
    client: "Mr. Ranjan (Visa Consultancy)",
    role: ["Edit", "Motion", "Captions", "Sound"],
    tools: ["Premiere Pro", "After Effects"],
    date: "2026-12-02",
    duration: "02:22",
    summary: "High-retention vertical promotional reel for visa consultant Mr. Ranjan designed to hook international applicants immediately in-feed.",
    challenge: "Make visa consultancy services engaging on social feeds so viewers watch through and inquire organically without paid ad spend.",
    approach: "Tightened spoken delivery, layered visual callouts and kinetic captions, and paced transitions to maximize watch completion.",
    result: "Reached ~75K organic views on Facebook with zero paid boosting.",
    proof: {
      badge: "75K+ Organic Views",
      label: "Watch 75K+ organic proof on Facebook",
      shortLabel: "75K+ Facebook Proof",
      url: "https://www.facebook.com/share/v/1D2k4dGQ8L/"
    },
    featured: false,
    thumb: ""
  },
  {
    id: "ranjan-japan-visa-approval-reel",
    section: "client",
    title: "Japan Visa Approval Client Story",
    youtubeId: "2m8rYzWeVvs",
    aspect: "9:16",
    category: "Short-Form",
    client: "Mr. Ranjan (Visa Consultancy)",
    role: ["Edit", "Motion", "Captions"],
    tools: ["Premiere Pro", "After Effects"],
    date: "2026-12-01",
    duration: "00:46",
    summary: "Trust-building vertical success story edited for Mr. Ranjan highlighting a Japan visa approval milestone.",
    challenge: "Turn a real client approval update into an authoritative, scroll-stopping trust proof reel for prospective applicants.",
    approach: "Led with the approval payoff, paired clean typographic highlights with clear captions, and trimmed dead air for mobile pacing.",
    result: "Delivered vertical social master for client inquiry generation.",
    featured: false,
    thumb: ""
  },
  {
    id: "confidential-streaming-3d-promo",
    section: "client",
    title: "Streaming Platform — 3D Camera Promotional Edit",
    youtubeId: "1fGsK09E-1k",
    aspect: "9:16",
    category: "Short-Form",
    client: "Confidential",
    role: ["3D Motion", "After Effects", "Edit"],
    tools: ["After Effects", "Premiere Pro"],
    date: "2026-12-01",
    duration: "00:10",
    summary: "Dynamic 3D camera animation promo created for a major streaming platform campaign (brand identity masked for client privacy).",
    challenge: "Deliver fast-moving 3D spatial typography and sleek camera sweeps while honoring client confidentiality for portfolio display.",
    approach: "Built 3D camera rigs and lighting depth in After Effects and replaced client-identifying branding with a placeholder mark post-delivery.",
    result: "Delivered high-impact vertical promotional sequence under NDA.",
    featured: false,
    thumb: ""
  },
  {
    id: "chanaka-suresh-salon-motion-short",
    section: "client",
    title: "The Modern Salon — Fast AI + After Effects Reel",
    youtubeId: "IXW58GalvtA",
    aspect: "9:16",
    category: "Short-Form",
    client: "Mr. Chanaka (New Zealand)",
    role: ["Motion", "VFX", "Edit"],
    tools: ["After Effects", "Premiere Pro"],
    date: "2026-12-01",
    duration: "00:38",
    summary: "High-tempo vertical companion cut for Mr. Chanaka and Mr. Suresh's Auckland salon, blending AI visuals with custom After Effects motion graphics.",
    challenge: "Stand out on Reels/Shorts feeds alongside the full-length spotlight with fast visual hooks.",
    approach: "Combined AI-assisted visual elements with speed ramps, kinetic After Effects overlays, and rhythmic sound hits.",
    result: "Short-form social cutdown complementing the Pakuranga spotlight.",
    featured: false,
    thumb: ""
  },
  {
    id: "sparkling-beverage-dry-ice-3d",
    section: "client",
    title: "Sparkling Wine & Dry Ice — 3D Product Promo",
    youtubeId: "aNRu5nKxLjk",
    aspect: "9:16",
    category: "Short-Form",
    client: "Sparkling Beverage & Dry Ice Brand",
    role: ["3D Animation", "Motion", "Edit", "Sound"],
    tools: ["After Effects", "Premiere Pro"],
    date: "2026-12-01",
    duration: "00:43",
    summary: "Vertical promotional commercial featuring custom 3D animations for a sparkling wine, champagne, and dry-ice supplier.",
    challenge: "Elevate bottle and dry-ice product presentation into a premium celebratory visual hook for social ads.",
    approach: "Animated 3D bottle staging and motion overlays synced with crisp foley and energetic cut pacing.",
    result: "Delivered ready-to-run vertical promotional video for business outreach.",
    featured: false,
    thumb: ""
  },
  {
    id: "polish-client-dan-koe-promo",
    section: "client",
    title: "Creator Brand Promo — Dan Koe Style Edit",
    youtubeId: "FPCYfjm-0Ao",
    aspect: "9:16",
    category: "Short-Form",
    client: "Polish Creator Brand",
    role: ["Edit", "Motion", "Sound"],
    tools: ["After Effects", "Premiere Pro"],
    date: "2026-12-01",
    duration: "00:26",
    summary: "Minimalist high-contrast Dan Koe-inspired promotional edit built for a client in Poland.",
    challenge: "Translate minimalist editorial illustration and punchy spoken pacing into a persuasive promotional short.",
    approach: "Structured monochrome/high-contrast animated visuals, intentional pause beats, and clean sound risers.",
    result: "Delivered international remote vertical promo tailored to the client's niche aesthetic.",
    featured: false,
    thumb: ""
  },
  {
    id: "kaveesha-main-introduction-showreel",
    section: "showreel",
    title: "Kaveesha Prabath — Main Editing & Post-Production Showreel",
    youtubeId: "AU1VaTE40G4",
    aspect: "16:9",
    category: "Showreel",
    client: "Selected Works & Intro",
    role: ["Edit", "Color", "Motion", "Sound"],
    tools: ["Premiere Pro", "After Effects", "DaVinci Resolve"],
    date: "2026-12-02",
    duration: "00:45",
    summary: "Signature introduction showreel highlighting commercial pacing, motion graphics, color grading, and full post-production workflow.",
    challenge: "Introduce my full editing range, rhythm sense, and post-production polish to international clients within one concise reel.",
    approach: "Cut together high-energy commercial hooks, motion title sequences, sound design beats, and finished color grades into one flagship introduction.",
    result: "Primary introduction reel featured for client discovery and freelance bookings.",
    featured: true,
    thumb: ""
  },
  {
    id: "ai-skill-app-promo-showreel",
    section: "showreel",
    title: "AI Skill App — Product & UI Promo Showreel",
    youtubeId: "oXVJbjslQC4",
    aspect: "9:16",
    category: "App Promo",
    client: "App Promo Reel",
    role: ["Motion", "UI Animation", "Edit", "Sound"],
    tools: ["After Effects", "Premiere Pro"],
    date: "2026-12-01",
    duration: "00:12",
    summary: "Vertical promotional showreel crafted for an AI skill-building app launch with kinetic UI reveals and crisp sound design.",
    challenge: "Communicate app features and user value within seconds for mobile-first launch audiences.",
    approach: "Built sleek screen mockups, dynamic camera transitions, and rhythmic sound effects in After Effects.",
    result: "Vertical app-promo showreel showcasing SaaS and mobile UI motion work.",
    featured: false,
    thumb: ""
  },
  {
    id: "talking-head-short-form-showreel",
    section: "showreel",
    title: "Talking-Head & Motion Graphics Showreel",
    youtubeId: "RGU-gRXYH5s",
    aspect: "9:16",
    category: "Short-Form Showreel",
    client: "Creator & Post-Production Reel",
    role: ["Edit", "Motion", "Captions", "Sound"],
    tools: ["Premiere Pro", "After Effects", "DaVinci Resolve", "Blender"],
    date: "2026-12-03",
    duration: "00:25",
    summary: "Vertical showreel combining talking-head storytelling, animated software motion graphics (Premiere Pro, After Effects, DaVinci Resolve, Blender), dynamic captions, and crisp vocal finishing.",
    challenge: "Hold short-form viewer attention through strong visual metaphors, jump-cut rhythm, and bold stylized typography.",
    approach: "Removed dead air cleanly, layered 3D/composited visual callouts and kinetic captions, and finished dialogue punch with subtle transitions.",
    result: "Vertical creator, storytelling, and motion graphics showcase showreel.",
    featured: false,
    thumb: ""
  },
  {
    id: "airbnb-podcast-practice-showreel",
    section: "showreel",
    title: "Airbnb Creator Reel — Stylized Captions Practice",
    youtubeId: "WhuH4GRARXI",
    aspect: "9:16",
    category: "Short-Form Showreel",
    client: "Practice Reel (Airbnb Style)",
    role: ["Edit", "Captions", "Motion", "Sound"],
    tools: ["Premiere Pro", "After Effects"],
    date: "2026-12-03",
    duration: "00:20",
    summary: "Vertical practice showreel featuring glowing kinetic typography captions, clean mic-presenter pacing, and mobile-first short-form finishing.",
    challenge: "Make spoken commentary visually dynamic with readable stylized captions and smooth short-form cut rhythm.",
    approach: "Timed punchy cuts around presenter delivery, designed glowing kinetic subtitle layers, and finished vocal clarity for vertical playback.",
    result: "Vertical creator and stylized captions practice showreel.",
    featured: false,
    thumb: ""
  },
  {
    id: "aeffecto-taiwan-after-effects-recreation",
    section: "recreation",
    title: "Aeffecto Taiwan Edit — Full After Effects Rebuild",
    youtubeId: "7DCOFu4aicg",
    aspect: "16:9",
    category: "After Effects Study",
    client: "Craft Recreation (Ref: Aeffecto)",
    role: ["Motion", "VFX", "Edit"],
    tools: ["After Effects", "Premiere Pro"],
    date: "2026-12-02",
    duration: "00:40",
    summary: "Full shot-by-shot After Effects recreation of an Aeffecto Taiwan edit to sharpen motion timing, masking, and compositing craft.",
    challenge: "Match every transition, speed curve, and compositing beat by breaking down the finished edit frame by frame.",
    approach: "Rebuilt camera motion curves, layered mattes, and seamless transition pacing inside After Effects from scratch.",
    result: "Complete end-to-end After Effects practice rebuild inspired by Aeffecto (YouTube).",
    featured: false,
    thumb: ""
  },
  {
    id: "aeffecto-inspired-vertical-reel-study",
    section: "recreation",
    title: "Aeffecto-Inspired Vertical Reel Study",
    youtubeId: "b_qudApg9b4",
    aspect: "9:16",
    category: "After Effects Study",
    client: "Craft Recreation (Ref: Aeffecto)",
    role: ["Motion", "VFX", "Edit"],
    tools: ["After Effects", "Premiere Pro"],
    date: "2026-12-01",
    duration: "00:14",
    summary: "Vertical motion graphics and match-cut practice reel inspired by Aeffecto's compositing style.",
    challenge: "Adapt multi-layer transition pacing and 3D depth moves to a 9:16 vertical frame without crowding details.",
    approach: "Deconstructed transition keyframes, motion blur angles, and sound timing in After Effects.",
    result: "9:16 motion craft benchmark.",
    featured: false,
    thumb: ""
  },
  {
    id: "after-effects-trending-princess-leonor-velocity",
    section: "viral",
    title: "After Effects Trending — Princess Leonor Velocity Style",
    youtubeId: "hdze6macxuc",
    aspect: "3:4",
    category: "After Effects Viral Style",
    client: "Trending Velocity & Motion",
    role: ["After Effects", "Velocity", "Motion", "Sound"],
    tools: ["After Effects", "Premiere Pro"],
    date: "2026-12-03",
    duration: "00:05",
    summary: "Vertical short edited in After Effects trending velocity style with beat-synced shakes, speed ramps, motion graphics, and camera tracking.",
    challenge: "Match rapid time-remapping velocity curves and crisp beat-synced motion hits cleanly inside a tight vertical frame.",
    approach: "Keyframed custom velocity speed graphs, optical flow smoothness, directional shakes, and glow accents synced to audio transients in After Effects.",
    result: "After Effects viral velocity style showcase — more trending edits posted on TikTok (@chamaraedit).",
    proof: {
      badge: "Trending Velocity",
      label: "More edits on TikTok (@chamaraedit)",
      shortLabel: "TikTok (@chamaraedit)",
      url: "https://www.tiktok.com/@chamaraedit?_r=1&_t=ZN-9Bv2rxpMgKs"
    },
    featured: false,
    thumb: ""
  }
];
