/**
 * WI-FI — guest network details. Edited in the admin panel (/admin/wifi).
 * Not shown anywhere on the public site; the admin panel prints a table card with a QR code.
 */
import type { WifiConfig } from '../types/config';

export const defaultWifi: WifiConfig = {
  network: 'EmberOak-Guest',
  password: '',
  security: 'WPA',
};
