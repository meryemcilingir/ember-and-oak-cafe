/**
 * Types for everything in src/config/.
 * You normally never edit this file — it only gives autocomplete and catches typos
 * while you edit the config files.
 */

export type ThemeName = 'rustic' | 'modern';
export type TimeFormat = '12h' | '24h';
export type DayKey = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

/** "HH:MM" in 24h format, e.g. "07:30" or "17:00". */
export type Time = `${number}:${number}`;
export interface TimeRange {
  open: Time;
  /** If close is earlier than open (e.g. 18:00–01:00) it is treated as past midnight. */
  close: Time;
}

export type SocialNetwork =
  | 'instagram' | 'facebook' | 'tiktok' | 'x' | 'youtube' | 'pinterest' | 'yelp' | 'tripadvisor' | 'google';

export interface SiteConfig {
  name: string;
  tagline: string;
  /** Default meta description for search engines (~150 characters). */
  description: string;
  /** Production URL, no trailing slash. Used for canonical links, sitemap and social previews. */
  url: string;
  logo: {
    /** Path inside /public (e.g. "/brand/logo.svg"), or null to show the name as text. */
    src: string | null;
    /** Show the café name next to the logo image. */
    showName: boolean;
    /** Small letter-spaced line under the name, e.g. "Café". Leave '' to hide. */
    subtitle?: string;
    width: number;
    height: number;
  };
  favicon: string;
  /** Default social-share image (1200×630), path inside /public or full URL. */
  ogImage: string;
  contact: {
    /** International format, used for tel: links, e.g. "+15035550142". */
    phone: string;
    /** How the number is shown on the site. */
    phoneDisplay: string;
    email: string;
    /** WhatsApp number in international format without "+" or spaces, e.g. "447700900123". */
    whatsapp: string;
  };
  address: {
    street: string;
    city: string;
    /** State / county / region. Can be empty. */
    region: string;
    postalCode: string;
    /** ISO country code, e.g. "US", "GB", "DE". */
    country: string;
  };
  geo: { lat: number; lng: number };
  social: { network: SocialNetwork; url: string; handle?: string }[];
  /** BCP-47 locale for dates, numbers and prices, e.g. "en-US", "en-GB", "de-DE". */
  locale: string;
  /** ISO 4217 currency code: "USD", "GBP", "EUR"… */
  currency: string;
  timeFormat: TimeFormat;
  /** IANA time zone, e.g. "America/New_York", "Europe/London", "Europe/Berlin". */
  timeZone: string;
  /** Used by search engines: "$", "$$", "$$$". */
  priceRange: string;
  /** The "Site by …" link in the footer. */
  credit: { label: string; name: string; url: string };
}

export interface HoursConfig {
  week: Record<DayKey, TimeRange[]>;
  /** One-off changes: holidays, private events. Dates are "YYYY-MM-DD" in the café's time zone. */
  exceptions: { date: string; closed?: boolean; ranges?: TimeRange[]; label?: string }[];
  /** Optional line shown under the opening hours. */
  note?: string;
}

export interface ThemeTokens {
  bg?: string;
  bgAlt?: string;
  surface?: string;
  text?: string;
  muted?: string;
  accent?: string;
  /** Text colour used on top of the accent colour (buttons). */
  onAccent?: string;
  /** Accent colour for small text/links — must have 4.5:1 contrast on bg. */
  accentText?: string;
  border?: string;
  dark?: string;
  onDark?: string;
}

export interface ThemeConfig {
  name: ThemeName;
  /** Optional: change individual colours of the chosen theme. Leave empty to use the theme as designed. */
  colors: ThemeTokens;
  /** Optional: swap fonts. Must be one of the fonts listed in src/styles/fonts.ts. */
  fonts: { heading?: string; body?: string };
}

export interface FeaturesConfig {
  onlineOrdering: boolean;
  reservations: boolean;
  events: boolean;
  shop: boolean;
  whatsapp: boolean;
  newsletter: boolean;
  instagram: boolean;
  /** Only ever shown if something on the site actually sets cookies (see integrations.analytics). */
  cookieBanner: boolean;
  multilingual: boolean;
  /** "Today's specials" on the menu pages (see specials.ts). */
  specials: boolean;
}

export type OrderProviderId =
  | 'square' | 'toast' | 'ubereats' | 'doordash' | 'grubhub' | 'deliveroo' | 'justeat' | 'wolt' | 'lieferando';

export interface OrderingConfig {
  /** Paste a link to enable a provider. Empty string = hidden. */
  providers: Partial<Record<OrderProviderId, string>>;
  /** Any other ordering link. */
  custom: { label: string; url: string }[];
}

export interface ReservationsConfig {
  /** "link": send guests to OpenTable/Resy/etc. "form": simple request form (Formspree or similar). */
  mode: 'link' | 'form';
  link: { provider: string; url: string };
  form: {
    /** Form endpoint that accepts POST, e.g. https://formspree.io/f/xxxxxxx */
    endpoint: string;
    maxPartySize: number;
  };
}

export interface IntegrationsConfig {
  newsletter: {
    /** Form POST endpoint (Mailchimp, Buttondown, ConvertKit, Formspree…). */
    endpoint: string;
    /** Name of the email field the provider expects. */
    emailField: string;
  };
  analytics: {
    /** "plausible" and "fathom" are cookie-free (no banner needed). "ga4" sets cookies. */
    provider: 'none' | 'plausible' | 'fathom' | 'ga4';
    id: string;
  };
  map: {
    /** Zoom level for the embedded map (click-to-load). */
    zoom: number;
  };
}

/* ---------------- Photos ---------------- */
export interface PhotoEntry {
  /** Full URL (Unsplash etc.) or a file name inside src/assets/photos/, e.g. "storefront.jpg". */
  src: string;
  /** Describe the photo for people who can't see it. Leave '' only for purely decorative images. */
  alt: string;
}

/* ---------------- Menu ---------------- */
export type DietTag = 'vegan' | 'vegetarian' | 'gluten-free' | 'dairy-free' | 'contains-nuts';
export type ModelKey = 'coffee' | 'breakfast' | 'cake' | 'cookie' | 'tart';

export interface MenuItem {
  name: string;
  description: string;
  /** One price (4.5) or several sizes ([{ label: '8 oz', price: 4.5 }, { label: '12 oz', price: 5.25 }]). */
  price: number | { label: string; price: number }[];
  tags?: DietTag[];
  /** Photo key from photos.ts (optional). */
  image?: string;
  featured?: boolean;
  new?: boolean;
  /** Temporarily off the menu (sold out, out of season). Hidden on the site, kept in the admin panel. */
  hidden?: boolean;
}

export interface MenuCategory {
  /** Used in the URL: /menu/<id>. Lowercase, no spaces. */
  id: string;
  name: string;
  description: string;
  /** Which 3D model to show, or null for none. */
  model: ModelKey | null;
  /** Photo key from photos.ts — shown when 3D isn't available (and in lite mode). */
  image: string;
  /** Optional small print under the category, e.g. "Oat or almond milk +$0.75". */
  note?: string;
  items: MenuItem[];
}

/** A dish of the day / of the week. Shown only on the days it applies (checked in the visitor's browser, in the café's time zone). */
export interface SpecialItem {
  name: string;
  description: string;
  price: MenuItem['price'];
  tags?: DietTag[];
  image?: string;
  /** Weekly: the days it is served, e.g. ['monday', 'thursday']. Omit for every day. */
  days?: DayKey[];
  /** Or a date range ("YYYY-MM-DD"), e.g. a seasonal special. Both ends included; either can be left out. */
  from?: string;
  until?: string;
}

/* ---------------- Events ---------------- */
export interface EventItem {
  title: string;
  /** "YYYY-MM-DD". Past events disappear automatically. */
  date: string;
  start: Time;
  end?: Time;
  description: string;
  /** e.g. "Free", "$35 per person". */
  price?: string;
  image?: string;
  /** Booking / RSVP link (Eventbrite, Square, email…). */
  link?: string;
  linkLabel?: string;
}

/* ---------------- Shop ---------------- */
export interface ShopItem {
  name: string;
  description: string;
  /** Shown as written, e.g. "$18" or "From $25". Leave '' to hide. */
  price: string;
  image: string;
  /** Where the button goes (online store, Square, Shopify…). */
  url: string;
  badge?: string;
}

/* ---------------- Wi-Fi ---------------- */
/** Guest Wi-Fi. Never shown on the public site — only in the admin panel and on the printable table card. */
export interface WifiConfig {
  network: string;
  password: string;
  /** Security type for the QR code: WPA (most routers), WEP or nopass (open network). */
  security: 'WPA' | 'WEP' | 'nopass';
  /** Small print on the table card, e.g. "Please keep calls short". */
  note?: string;
}
