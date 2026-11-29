/**
 * INTEGRATIONS — third-party services.
 */
import type { IntegrationsConfig } from '../types/config';

export const integrations: IntegrationsConfig = {
  newsletter: {
    endpoint: 'https://formspree.io/f/your-newsletter-id',
    emailField: 'email',
  },
  analytics: {
    // 'plausible' / 'fathom' are cookie-free (no cookie banner). 'ga4' uses cookies (banner shown).
    provider: 'none',
    id: '',
  },
  map: { zoom: 16 },
};
