/**
 * Every size limit for content edited in the admin panel — the single source of truth.
 * The server validation (content-schema.ts) and the panel's form fields (admin/forms.ts: maxlength,
 * character counters) both read from here, so they can never disagree.
 *
 * Sizing: the real menu is ~25 KB of JSON. `sectionBytes` gives ~10× headroom; together with
 * `historyPerSection` it bounds the whole database at roughly
 *   5 sections × (1 current + 20 history) × 256 KB ≈ 27 MB worst case (typically < 2 MB).
 */
export const LIMITS = {
  /* ---- text (characters) ---- */
  name: 80, //               dish / special / category / event title
  description: 500, //       dish and section descriptions
  eventDescription: 1000,
  note: 200, //              section note, hours note
  label: 60, //              holiday label, link button text, event price text
  sizeLabel: 20, //          "8 oz", "Large"
  categoryId: 40, //         URL part: /menu/<id>
  url: 500,

  /* ---- numbers ---- */
  priceMax: 9999.99,

  /* ---- list sizes ---- */
  categories: 20,
  itemsPerCategory: 100,
  sizes: 6,
  specials: 30,
  events: 100,
  exceptions: 60,
  rangesPerDay: 4,
  tags: 5,

  /* ---- Wi-Fi (802.11 / WPA rules) ---- */
  wifiNetwork: 32, //        SSID: max 32 bytes
  wifiPasswordMin: 8, //     WPA passphrase: 8–63 characters
  wifiPasswordMax: 63,
  wifiNote: 140,

  /* ---- storage ---- */
  /** Max size of one saved section (JSON, after validation). */
  sectionBytes: 256 * 1024,
  /** Max request body for a save (a little above sectionBytes: the browser sends untrimmed text). */
  requestBytes: 512 * 1024,
  /** Earlier versions kept per section for "Undo last save". */
  historyPerSection: 20,
  /** Saves allowed per minute per signed-in browser (protects the database from runaway scripts). */
  savesPerMinute: 30,

  /* ---- login ---- */
  /** Longest password accepted anywhere (login, change password) — long inputs are rejected before hashing. */
  passwordMax: 200,
  /** Shortest password the owner can set in the panel. */
  adminPasswordMin: 10,
} as const;

/** Section URL ids that would clash with existing pages under /menu/. */
export const RESERVED_CATEGORY_IDS = ['list', 'admin', 'api'] as const;
