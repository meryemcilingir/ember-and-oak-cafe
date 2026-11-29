/**
 * 3D models used on the Menu page.
 *
 * `key` is what a menu category refers to in its `model` field (see menu config).
 * `file` is served from /public. Optimise new models with `npm run models` (also writes the AR copy in /models/ar/).
 *
 * Credits in the footer are generated from this list (only for models the menu actually uses). All demo models are CC BY 4.0,
 * which allows commercial use but REQUIRES attribution and a note that they were modified
 * — so don't remove an entry while its model is still in use.
 */
export interface ModelCredit {
  key: 'coffee' | 'breakfast' | 'cake' | 'cookie' | 'tart' | (string & {});
  file: string;
  /** Life-size AR version (made by `npm run models`): opens in Scene Viewer on Android and Quick Look on iPhone. Omit to hide the AR button. */
  ar?: string;
  title: string;
  author: string;
  authorUrl: string;
  source: string;
  license: string;
  licenseUrl: string;
  /** Shown as "(modified)" in the credit, as required by CC BY. */
  modified: boolean;
}

export const models: ModelCredit[] = [
  {
    key: 'coffee',
    file: '/models/coffee.glb',
    ar: '/models/ar/coffee.glb',
    title: 'Coffee Cup',
    author: 'AK STUDIO',
    authorUrl: 'https://sketchfab.com/inven2000',
    source: 'https://sketchfab.com/3d-models/coffee-cup-992750b0df674378989fa915b0688ce1',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    modified: true,
  },
  {
    key: 'breakfast',
    file: '/models/breakfast.glb',
    ar: '/models/ar/breakfast.glb',
    title: 'Eggs, chives and parmesan toast',
    author: 'jtressle',
    authorUrl: 'https://sketchfab.com/jtressle',
    source: 'https://sketchfab.com/3d-models/eggs-chives-and-parmesan-toast-20053bcba8b343979920db0ecd9bd888',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    modified: true,
  },
  {
    key: 'cake',
    file: '/models/cake.glb',
    ar: '/models/ar/cake.glb',
    title: 'Strawberry cake',
    author: 'SofiaWolfie',
    authorUrl: 'https://sketchfab.com/SofiaWolfie',
    source: 'https://sketchfab.com/3d-models/strawberry-cake-ebea5910dc234c35b525478e7eda6aa3',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    modified: true,
  },
  {
    key: 'cookie',
    file: '/models/cookie.glb',
    ar: '/models/ar/cookie.glb',
    title: 'Cookie (School Project)',
    author: 'Ole Gunnar Isager',
    authorUrl: 'https://sketchfab.com/FrenchBaguette',
    source: 'https://sketchfab.com/3d-models/cookie-school-project-434b04afb75d4525ae5eb272282d736d',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    modified: true,
  },
  {
    key: 'tart',
    file: '/models/tart.glb',
    ar: '/models/ar/tart.glb',
    title: 'Cake #1 - Maison Alyzée',
    author: 'emm',
    authorUrl: 'https://sketchfab.com/edemaistre',
    source: 'https://sketchfab.com/3d-models/cake-1-maison-alyzee-c01b7abbedfa4e49bd25f14c4b2a756a',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    modified: true,
  },
];
