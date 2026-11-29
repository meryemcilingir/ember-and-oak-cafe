/**
 * ORDERING — online ordering / delivery links.
 * Paste the café's own store link next to a provider to show its button. Leave '' to hide it.
 * If only one link is filled in, "Order" goes straight there; with several, guests pick one.
 */
import type { OrderingConfig } from '../types/config';

export const ordering: OrderingConfig = {
  providers: {
    square: 'https://squareup.com/us/en/online-ordering', // pickup (demo link)
    ubereats: 'https://www.ubereats.com/',                 // demo link
    doordash: 'https://www.doordash.com/',                 // demo link
    toast: '',
    grubhub: '',
    deliveroo: '', // UK / EU
    justeat: '',   // UK / EU
    wolt: '',      // EU
    lieferando: '', // DE / AT
  },
  custom: [
    // { label: 'Order on our app', url: 'https://…' },
  ],
};
