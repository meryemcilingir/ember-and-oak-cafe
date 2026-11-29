/**
 * RESERVATIONS
 *   mode 'link' : the Reserve button opens OpenTable / Resy / SevenRooms / Tock … (fill link.url)
 *   mode 'form' : a simple request form on the Visit page that emails the café
 *                 (create a free form at formspree.io and paste its endpoint)
 */
import type { ReservationsConfig } from '../types/config';

export const reservations: ReservationsConfig = {
  mode: 'form',
  link: {
    provider: 'OpenTable',
    url: '',
  },
  form: {
    endpoint: 'https://formspree.io/f/your-form-id',
    maxPartySize: 10,
  },
};
