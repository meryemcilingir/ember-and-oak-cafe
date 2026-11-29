/**
 * EVENTS — shown on /events (if features.events is on).
 * Dates are "YYYY-MM-DD", times "HH:MM" (24h) in the café's time zone.
 * Past events are hidden automatically — no need to delete them.
 */
import type { EventItem } from '../types/config';

export const defaultEvents: EventItem[] = [
  {
    title: 'Cupping: Ethiopia Guji',
    date: '2026-12-05',
    start: '10:00',
    end: '11:30',
    description: 'Taste our new single origin side by side with two other naturals, guided by our head roaster. No experience needed — just curiosity.',
    price: '$18 per person',
    image: 'cupping',
    link: 'https://www.eventbrite.com/',
    linkLabel: 'Book a seat',
  },
  {
    title: 'Latte Art Basics',
    date: '2026-12-10',
    start: '18:30',
    end: '20:00',
    description: 'Learn to steam milk and pour your first hearts and tulips on our espresso machine. Small group, max 6 people.',
    price: '$45 per person',
    image: 'latteArt',
    link: 'https://www.eventbrite.com/',
    linkLabel: 'Book a spot',
  },
  {
    title: 'Acoustic Sunday',
    date: '2026-12-13',
    start: '11:00',
    end: '13:00',
    description: 'Local musicians, slow brunch and good coffee. Every second Sunday of the month.',
    price: 'Free',
    image: 'liveMusic',
  },
  {
    title: 'Holiday Cookie Swap',
    date: '2026-12-19',
    start: '14:00',
    end: '16:00',
    description: 'Bring a dozen of your favorite cookies, leave with a dozen new ones. Hot cocoa is on us.',
    price: 'Free',
    image: 'cookieSwap',
  },
  {
    title: 'Winter Supper Club',
    date: '2027-01-15',
    start: '18:30',
    end: '21:30',
    description: 'A four-course family-style dinner at one long table, cooked by our kitchen team. Natural wine pairing available.',
    price: '$65 per person',
    image: 'supperClub',
    link: 'https://www.eventbrite.com/',
    linkLabel: 'Reserve tickets',
  },
];

/**
 * The live value used by the site. It starts as the default above and is replaced on every request
 * with the version saved in the admin panel (/admin) — see src/lib/store.ts.
 */
export let events: EventItem[] = defaultEvents;
export function setEvents(value: EventItem[]) { events = value; }
