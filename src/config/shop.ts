/**
 * SHOP — simple product cards that link to an external store (Square, Shopify, Etsy…).
 * Shown on /shop (if features.shop is on).
 */
import type { ShopItem } from '../types/config';

export const shop: ShopItem[] = [
  {
    name: 'Hearth House Blend',
    description: 'Our everyday espresso and drip blend. Milk chocolate, toasted hazelnut, brown sugar. 12 oz whole bean.',
    price: '$18',
    image: 'coffeeBag',
    url: 'https://squareup.com/us/en/online-store',
    badge: 'Bestseller',
  },
  {
    name: 'Ethiopia Guji — Single Origin',
    description: 'Natural process. Blueberry, jasmine and dark chocolate. 12 oz whole bean or ground to order.',
    price: '$22',
    image: 'singleOrigin',
    url: 'https://squareup.com/us/en/online-store',
    badge: 'Limited',
  },
  {
    name: 'Gift Card',
    description: 'Delivered by email in minutes, good for coffee, breakfast, beans and events.',
    price: 'From $25',
    image: 'giftCard',
    url: 'https://squareup.com/us/en/gift-cards',
  },
  {
    name: 'Ember & Oak Cup & Saucer',
    description: 'Hand-thrown stoneware by a local potter. 6 oz, perfect for a cappuccino. Dishwasher safe.',
    price: '$32',
    image: 'mug',
    url: 'https://squareup.com/us/en/online-store',
  },
];
