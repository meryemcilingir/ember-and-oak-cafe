/**
 * PHOTOS — every photo on the site, in one place.
 *
 * Pages and menu items refer to photos by their key (e.g. 'hero'), so to replace a photo you only
 * change it here:
 *   1. Put the client's file in src/assets/photos/ (jpg/png/webp, ideally 2000px+ wide)
 *   2. Change `src` to the file name, e.g. src: 'storefront.jpg'
 *   3. Update `alt` to describe the new photo
 * Photos are resized and converted to WebP automatically at build time.
 *
 * The comment after each entry says where it is used.
 * Demo photos are from Unsplash (free for commercial use, https://unsplash.com/license).
 */
import type { PhotoEntry } from '../types/config';

const u = (id: string) => `https://images.unsplash.com/photo-${id}?w=2400&q=80&fm=jpg`;

export const photos: Record<string, PhotoEntry> = {
  // ---- Home ----
  heroLatte: { src: 'menu/latte.jpg', alt: 'A latte with leaf latte art on a saucer, coffee beans scattered on a wooden table' }, // Home hero
  hero: { src: u('1445116572660-236099ec97a0'), alt: 'A sunny window table with a French press, cups and a potted plant' }, // Home hero, social share image
  pourOver: { src: u('1442512595331-e89e73853f31'), alt: 'A barista pouring hot water over a pour-over coffee' }, // Home story
  lattePour: { src: u('1514066558159-fc8c737ef259'), alt: 'Steamed milk being poured into a latte' }, // Home story (small), Ember Latte

  // ---- Gallery (Home) ----
  interiorTables: { src: u('1521017432531-fbd92d768814'), alt: 'Wooden tables and an open bar in a spacious café' },
  interiorBar: { src: u('1453614512568-c4024d13c247'), alt: 'Coffee bar with hanging bulbs, shelves and a chalkboard menu' },
  cafeSign: { src: u('1501339847302-ac426a4a7cbb'), alt: 'A glowing CAFE sign above the counter under pendant lights' },
  windowSeat: { src: u('1534040385115-33dcb3acba5b'), alt: 'A cup of coffee and a notebook on a wooden window counter' },
  busyCafe: { src: u('1525610553991-2bede1a236e2'), alt: 'Guests chatting at a busy coffee bar' },
  bakeryCase: { src: u('1517433670267-08bbd4be890f'), alt: 'A bakery case full of breads and pastries' },

  // ---- Instagram (Home) ----
  latteTop: { src: u('1507133750040-4a8f57021571'), alt: 'Two lattes with leaf latte art on a wooden table' },
  icedCoffee: { src: u('1461023058943-07fcbe16d735'), alt: 'An iced coffee with swirls of milk' },
  croissants: { src: u('1555507036-ab1f4038808a'), alt: 'Golden croissants dusted with flour' },
  blackCoffee: { src: u('1514432324607-a09d9b4aefdd'), alt: 'A cup of black coffee seen from above' },
  latteDuo: { src: u('1509042239860-f550ce710b93'), alt: 'Lattes with heart latte art among green plants' },
  breakfastSpread: { src: u('1504754524776-8f4f37790ca0'), alt: 'A table full of breakfast plates, waffles and fresh fruit' },

  // ---- About ----
  roaster: { src: u('1511537190424-bbbab87ac5eb'), alt: 'Freshly roasted coffee beans tumbling in a roaster' }, // About hero
  beans: { src: u('1447933601403-0c6688de566e'), alt: 'A close-up of dark roasted coffee beans' }, // About sourcing
  tastingBoard: { src: u('1497935586351-b67a49e012bf'), alt: 'Coffee grounds, beans and a latte laid out on wooden boards' }, // About story
  teamMaya: { src: u('1438761681033-6461ffad8d80'), alt: 'Portrait of Maya Reyes' }, // About team
  teamDaniel: { src: u('1500648767791-00dcc994a43e'), alt: 'Portrait of Daniel Okafor' }, // About team
  teamLeo: { src: u('1507003211169-0a1dd7228f2d'), alt: 'Portrait of Leo Tanaka' }, // About team
  teamSofia: { src: u('1494790108377-be9c29b29330'), alt: 'Portrait of Sofia Marin' }, // About team

  // ---- Visit ----
  storefront: { src: u('1559925393-8be0ec4767c8'), alt: 'The café terrace on a quiet street lined with planters' }, // Visit hero, Home location
  patio: { src: u('1600093463592-8e36ae95ef56'), alt: 'A leafy courtyard seating area with string lights' }, // Visit getting here

  // ---- Events ----
  cupping: { src: u('1498804103079-a6351b050096'), alt: 'Eight cups of coffee arranged in a circle for a tasting' },
  latteArt: { src: u('1541167760496-1628856ab772'), alt: 'Milk being poured into a cup held in one hand, forming latte art' },
  supperClub: { src: u('1528605248644-14dd04022da1'), alt: 'Friends sharing a long table dinner' },
  liveMusic: { src: u('1554118811-1e0d58224f24'), alt: 'A cozy café with plants and seating, ready for an evening event' },
  cookieSwap: { src: u('1499636136210-6f4ee915583e'), alt: 'Chocolate chip cookies on parchment paper' },

  // ---- Shop ----
  coffeeBag: { src: u('1559056199-641a0ac8b55e'), alt: 'A bag of roasted coffee beans' },
  singleOrigin: { src: u('1511920170033-f8396924c348'), alt: 'A portafilter of ground coffee next to whole beans' },
  giftCard: { src: u('1495474472287-4d71bcdd2085'), alt: 'Friends clinking cups of coffee together' },
  mug: { src: u('1572442388796-11668a67e53d'), alt: 'A cappuccino in a white cup and saucer, seen from above' },

  // ---- Menu (category photos + item photos) — files in src/assets/photos/menu/ ----
  menuCoffee: { src: 'menu/latte.jpg', alt: 'A latte with leaf latte art on a wooden table' },
  menuBreakfast: { src: 'menu/pancakes.jpg', alt: 'A stack of pancakes with berries and syrup' },
  menuCakes: { src: 'menu/muffins.jpg', alt: 'Lemon, blueberry and chocolate muffins on a plate' },
  menuCookies: { src: 'menu/chocolate-chip-cookie.jpg', alt: 'A thick chocolate chip cookie on parchment' },

  // Coffee
  latte: { src: 'menu/latte.jpg', alt: 'A latte with leaf latte art' },
  flatWhite: { src: 'menu/flat-white.jpg', alt: 'A flat white with rosetta latte art' },
  cappuccino: { src: 'menu/cappuccino.jpg', alt: 'A cappuccino dusted with cocoa' },
  cortado: { src: 'menu/cortado.jpg', alt: 'A cortado in a small glass' },
  espresso: { src: 'menu/espresso.jpg', alt: 'A cup of espresso with golden crema' },
  americano: { src: 'menu/americano.jpg', alt: 'A cup of black coffee with crema' },
  filterCoffee: { src: 'menu/black-coffee.jpg', alt: 'A cup of hot black filter coffee' },
  caramelLatte: { src: 'menu/caramel-latte.jpg', alt: 'A latte with a caramel lattice on top' },
  mocha: { src: 'menu/mocha.jpg', alt: 'A mocha decorated with chocolate sauce' },
  coldBrew: { src: 'menu/cold-brew.jpg', alt: 'Iced cold brew in a cup with a straw' },
  coldBrewOrange: { src: 'menu/cold-brew-orange.jpg', alt: 'Iced coffee with orange slices in a glass jar' },
  icedLatte: { src: 'menu/iced-latte.jpg', alt: 'An iced latte with a straw' },
  icedCaramelMacchiato: { src: 'menu/iced-caramel-macchiato.jpg', alt: 'An iced caramel macchiato in a tall glass' },
  icedMocha: { src: 'menu/iced-mocha.jpg', alt: 'An iced mocha topped with whipped cream and chocolate' },

  // Breakfast
  eggToast: { src: 'menu/egg-toast.jpg', alt: 'Scrambled eggs and a poached egg on sourdough with a side salad' },
  avocadoToast: { src: 'menu/avocado-toast.jpg', alt: 'Smashed avocado toast with cherry tomatoes and salad' },
  croissantSandwich: { src: 'menu/croissant-sandwich.jpg', alt: 'A croissant filled with scrambled eggs, ham and tomatoes' },
  pancakes: { src: 'menu/pancakes.jpg', alt: 'A stack of pancakes with berries and syrup' },
  salmonToast: { src: 'menu/salmon-toast.jpg', alt: 'Smoked salmon on toast with pine nuts and a side salad' },
  granolaBowl: { src: 'menu/granola-bowl.jpg', alt: 'A bowl of yogurt with granola and berries' },
  waffle: { src: 'menu/waffle.jpg', alt: 'A waffle with fresh berries and syrup' },
  frenchToast: { src: 'menu/french-toast.jpg', alt: 'French toast with berries and pecans' },
  acaiBowl: { src: 'menu/acai-bowl.jpg', alt: 'An acai bowl topped with banana and berries' },
  figProsciuttoToast: { src: 'menu/fig-prosciutto-toast.jpg', alt: 'Toast with prosciutto, figs and greens' },
  roastBeefToast: { src: 'menu/roast-beef-toast.jpg', alt: 'Open roast beef sandwich with a side salad' },
  duckFigToast: { src: 'menu/duck-fig-toast.jpg', alt: 'Toast with sliced meat, figs and pumpkin seeds' },

  // Cakes & pastries
  cinnamonRoll: { src: 'menu/cinnamon-roll.jpg', alt: 'A glazed cinnamon roll with pecans' },
  muffins: { src: 'menu/muffins.jpg', alt: 'Lemon, blueberry and chocolate muffins on a plate' },
  bananaBread: { src: 'menu/banana-bread.jpg', alt: 'Slices of banana walnut bread' },
  chocolateCake: { src: u('1578985545062-69928b1d9587'), alt: 'A slice-ready chocolate ganache cake' }, // PLACEHOLDER: no own photo yet

  // Cookies
  chocChipCookie: { src: 'menu/chocolate-chip-cookie.jpg', alt: 'A thick chocolate chip cookie on parchment' },
  caramelNutCookie: { src: 'menu/caramel-nut-cookie.jpg', alt: 'A cookie topped with caramel and chopped nuts' },
  pistachioCookie: { src: 'menu/pistachio-kadayif-cookie.jpg', alt: 'A cookie topped with pistachio cream and kadayif' },
  oreoCookie: { src: 'menu/oreo-cookie.jpg', alt: 'A chocolate cookie topped with cream and a sandwich cookie' },
  tiramisuCookie: { src: 'menu/tiramisu-cookie.jpg', alt: 'A chocolate cookie topped with mascarpone and cocoa' },
  birthdayCookie: { src: 'menu/birthday-cookie.jpg', alt: 'A cookie topped with pink frosting and sprinkles' },
  redVelvetCookie: { src: 'menu/red-velvet-cookie.jpg', alt: 'A red velvet cookie topped with cream cheese frosting' },
};
