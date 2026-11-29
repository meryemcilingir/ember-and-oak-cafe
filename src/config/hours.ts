/**
 * HOURS — weekly opening hours, in the café's local time (see site.timeZone).
 * Use 24h "HH:MM". An empty list [] means closed that day.
 * A day can have several ranges, e.g. [{ open: '07:00', close: '11:00' }, { open: '12:00', close: '16:00' }].
 */
import type { HoursConfig } from '../types/config';

export const defaultHours: HoursConfig = {
  week: {
    monday:    [{ open: '07:00', close: '17:00' }],
    tuesday:   [{ open: '07:00', close: '17:00' }],
    wednesday: [{ open: '07:00', close: '17:00' }],
    thursday:  [{ open: '07:00', close: '17:00' }],
    friday:    [{ open: '07:00', close: '18:00' }],
    saturday:  [{ open: '08:00', close: '18:00' }],
    sunday:    [{ open: '08:00', close: '15:00' }],
  },
  exceptions: [
    { date: '2026-12-25', closed: true, label: 'Christmas Day' },
    { date: '2026-12-31', ranges: [{ open: '08:00', close: '14:00' }], label: "New Year's Eve" },
    { date: '2027-01-01', closed: true, label: "New Year's Day" },
  ],
  note: 'Breakfast is served until 11:30am on weekdays and all day on weekends.',
};

/**
 * The live value used by the site. It starts as the default above and is replaced on every request
 * with the version saved in the admin panel (/admin) — see src/lib/store.ts.
 */
export let hours: HoursConfig = defaultHours;
export function setHours(value: HoursConfig) { hours = value; }
