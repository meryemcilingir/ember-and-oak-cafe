/**
 * MENU — categories and items.
 *
 * Category fields
 *   id          used in the URL (/menu/coffee). lowercase, no spaces
 *   model       3D model: 'coffee' | 'breakfast' | 'cake' | 'cookie' | 'tart' | null
 *               (null = show the category photo instead — better than a low-quality model)
 *   image       photo key from photos.ts — used when 3D is off/unavailable and in lite mode
 *
 * Item fields
 *   price       4.5   or sizes: [{ label: '8 oz', price: 4.5 }, { label: '12 oz', price: 5.25 }]
 *   tags        'vegan' | 'vegetarian' | 'gluten-free' | 'dairy-free' | 'contains-nuts'
 *   image       optional photo key from photos.ts
 *   featured    true = shown in "Favorites" on the home page
 *   new         true = "New" badge
 *
 * Prices are numbers only — the currency symbol comes from site.ts.
 */
import type { MenuCategory } from '../types/config';

export const defaultMenu: MenuCategory[] = [
  {
    id: 'coffee',
    name: 'Coffee & Espresso',
    description: 'Roasted in small batches every week. Our house blend, Hearth, is chocolatey and round; the single origin rotates with the seasons.',
    model: 'coffee',
    image: 'menuCoffee',
    note: 'Oat, almond or whole milk at no extra charge. Extra shot +$1.00. Decaf available.',
    items: [
      {
        name: 'Ember Latte',
        description: 'Our signature: double espresso, smoked maple, a pinch of cinnamon and silky steamed milk.',
        price: [{ label: '8 oz', price: 6.0 }, { label: '12 oz', price: 6.75 }],
        tags: ['vegetarian'],
        image: 'caramelLatte',
        featured: true,
        new: true,
      },
      { name: 'Espresso', description: 'A double shot of Hearth — cocoa, toasted hazelnut, a long sweet finish.', price: 3.5, tags: ['vegan', 'dairy-free'], image: 'espresso' },
      { name: 'Cortado', description: 'Equal parts espresso and warm milk, served in a glass.', price: 4.5, tags: ['vegetarian'], image: 'cortado' },
      { name: 'Flat White', description: 'Double ristretto with a thin layer of velvety microfoam.', price: 5.25, tags: ['vegetarian'], image: 'flatWhite' },
      {
        name: 'Cappuccino',
        image: 'cappuccino',
        description: 'Espresso, steamed milk and a deep cap of foam.',
        price: [{ label: '8 oz', price: 5.0 }, { label: '12 oz', price: 5.75 }],
        tags: ['vegetarian'],
      },
      {
        name: 'Latte',
        image: 'latte',
        description: 'Espresso with plenty of steamed milk. Add vanilla, caramel or lavender for +$0.75.',
        price: [{ label: '12 oz', price: 5.5 }, { label: '16 oz', price: 6.25 }],
        tags: ['vegetarian'],
      },
      {
        name: 'Hearth Drip',
        image: 'filterCoffee',
        description: 'Our house blend, brewed fresh every 30 minutes. Free refill if you stay.',
        price: [{ label: '12 oz', price: 3.25 }, { label: '16 oz', price: 3.75 }],
        tags: ['vegan', 'dairy-free'],
      },
      { name: 'Pour-Over', description: 'Hand-brewed single origin. Ask what we are pouring this week.', price: 5.75, tags: ['vegan', 'dairy-free'], image: 'americano' },
      {
        name: 'Cold Brew',
        image: 'coldBrew',
        description: 'Steeped for 18 hours. Smooth, low-acid, dangerously easy to drink.',
        price: [{ label: '12 oz', price: 5.0 }, { label: '16 oz', price: 5.75 }],
        tags: ['vegan', 'dairy-free'],
      },
      {
        name: 'Mocha',
        description: 'Espresso, dark chocolate and steamed milk, finished with a chocolate drizzle.',
        price: [{ label: '12 oz', price: 6.0 }, { label: '16 oz', price: 6.75 }],
        tags: ['vegetarian'],
        image: 'mocha',
      },
      {
        name: 'Iced Latte',
        description: 'Double espresso poured over ice and cold milk.',
        price: [{ label: '12 oz', price: 5.75 }, { label: '16 oz', price: 6.5 }],
        tags: ['vegetarian'],
        image: 'icedLatte',
      },
      {
        name: 'Iced Caramel Macchiato',
        description: 'Cold milk and vanilla, layered with espresso and a caramel lattice.',
        price: [{ label: '12 oz', price: 6.25 }, { label: '16 oz', price: 7.0 }],
        tags: ['vegetarian'],
        image: 'icedCaramelMacchiato',
      },
      {
        name: 'Iced Mocha',
        description: 'Espresso, chocolate and cold milk, topped with whipped cream and chocolate shavings.',
        price: [{ label: '12 oz', price: 6.5 }, { label: '16 oz', price: 7.25 }],
        tags: ['vegetarian'],
        image: 'icedMocha',
      },
      {
        name: 'Orange Cold Brew',
        description: 'Our 18-hour cold brew over ice with fresh orange slices.',
        price: 6.0,
        tags: ['vegan', 'dairy-free'],
        image: 'coldBrewOrange',
        new: true,
      },
    ],
  },
  {
    id: 'breakfast',
    name: 'Breakfast',
    description: 'Made to order from 7am. Eggs from Deck Family Farm, bread from our own oven.',
    model: null, // 'breakfast' model is too low quality — waiting for a better one
    image: 'menuBreakfast',
    note: 'Gluten-free bread available for +$2.00. Please tell us about any allergies.',
    items: [
      {
        name: 'Eggs, Chives & Parmesan Toast',
        description: 'Soft-scrambled eggs, chives and aged parmesan on thick-cut sourdough with brown butter.',
        price: 13.5,
        tags: ['vegetarian'],
        image: 'eggToast',
        featured: true,
      },
      { name: 'Smashed Avocado Toast', description: 'Sourdough, avocado, lemon, chili crisp and pickled shallots.', price: 12.0, tags: ['vegan', 'dairy-free'], image: 'avocadoToast' },
      { name: 'Oak Breakfast Sandwich', description: 'Fried egg, aged cheddar, bacon or smoked mushrooms, aioli on a toasted brioche bun.', price: 11.5, image: 'croissantSandwich' },
      { name: 'Buttermilk Pancakes', description: 'Three fluffy pancakes, whipped butter, real maple syrup and seasonal berries.', price: 13.0, tags: ['vegetarian'], image: 'pancakes' },
      { name: 'Smoked Salmon Bagel', description: 'Everything bagel, whipped cream cheese, smoked salmon, capers, red onion and dill.', price: 14.5, image: 'salmonToast' },
      { name: 'Toasted Oak Granola', description: 'House granola with coconut yogurt, poached pear and honey or maple.', price: 9.5, tags: ['vegetarian', 'gluten-free', 'contains-nuts'], new: true, image: 'granolaBowl' },
      { name: 'Belgian Waffle', description: 'Crisp waffle with fresh berries, maple syrup and whipped butter.', price: 12.5, tags: ['vegetarian'], image: 'waffle' },
      { name: 'Brioche French Toast', description: 'Thick brioche, berries, toasted pecans, mascarpone and maple syrup.', price: 13.5, tags: ['vegetarian', 'contains-nuts'], image: 'frenchToast' },
      { name: 'Açaí Bowl', description: 'Blended açaí topped with banana, berries, coconut and granola.', price: 11.5, tags: ['vegan', 'dairy-free'], image: 'acaiBowl' },
      { name: 'Fig & Prosciutto Toast', description: 'Seeded sourdough, whipped ricotta, prosciutto, fresh figs, rocket and walnuts. Side salad with strawberries.', price: 14.5, tags: ['contains-nuts'], image: 'figProsciuttoToast' },
      { name: 'Roast Beef Toast', description: 'Sourdough, rare roast beef, melted cheese, rocket and cherry tomatoes. Side salad with fennel and orange.', price: 15.5, image: 'roastBeefToast' },
      { name: 'Duck & Fig Toast', description: 'Sourdough, white bean purée, sliced smoked duck, figs and toasted pumpkin seeds. Side salad with orange.', price: 16.0, image: 'duckFigToast', new: true },
    ],
  },
  {
    id: 'cakes',
    name: 'Cakes & Pastries',
    description: 'Laminated, folded and baked before sunrise. When they are gone, they are gone.',
    model: 'tart',
    image: 'menuCakes',
    items: [
      {
        name: 'Chocolate Ganache Cake',
        description: 'Three layers of dark chocolate sponge with salted ganache. By the slice.',
        price: 7.5,
        tags: ['vegetarian'],
        image: 'chocolateCake',
        featured: true,
      },
      { name: 'Cardamom Morning Bun', description: 'Croissant dough rolled with cardamom sugar and orange zest.', price: 4.75, tags: ['vegetarian'], new: true, image: 'cinnamonRoll' },
      { name: 'Muffins', description: 'Lemon poppy seed, blueberry crumble or double chocolate. Baked every morning.', price: 4.0, tags: ['vegetarian'], image: 'muffins' },
    ],
  },
  {
    id: 'cookies',
    name: 'Cookies & Bakes',
    description: 'Big, chewy and baked all day long. Perfect with a cortado.',
    model: null, // 'cookie' model is too low quality — waiting for a better one
    image: 'menuCookies',
    items: [
      {
        name: 'Brown Butter Chocolate Chip',
        description: 'Brown butter, dark chocolate chunks and flaky sea salt. Our bestseller.',
        price: 3.75,
        tags: ['vegetarian'],
        image: 'chocChipCookie',
        featured: true,
      },
      { name: 'Banana Walnut Bread', description: 'Thick slice, toasted to order with salted butter.', price: 4.5, tags: ['vegetarian', 'contains-nuts'], image: 'bananaBread' },
      { name: 'Pistachio Kadayif', description: 'Chocolate chip cookie topped with pistachio cream, crispy kadayif and chopped pistachios.', price: 5.5, tags: ['vegetarian', 'contains-nuts'], image: 'pistachioCookie', new: true },
      { name: 'Salted Caramel Nut', description: 'Loaded with chocolate, drizzled with salted caramel and toasted hazelnuts.', price: 4.75, tags: ['vegetarian', 'contains-nuts'], image: 'caramelNutCookie' },
      { name: 'Cookies & Cream', description: 'Dark cocoa cookie with vanilla cream and a crushed chocolate sandwich cookie.', price: 4.75, tags: ['vegetarian'], image: 'oreoCookie' },
      { name: 'Tiramisu', description: 'Cocoa cookie with mascarpone cream, espresso-soaked ladyfinger and a dusting of cocoa.', price: 4.75, tags: ['vegetarian'], image: 'tiramisuCookie' },
      { name: 'Red Velvet', description: 'Soft red velvet cookie with cream cheese frosting and red velvet crumbs.', price: 4.75, tags: ['vegetarian'], image: 'redVelvetCookie' },
      { name: 'Birthday Cake', description: 'Vanilla sugar cookie with pink buttercream and rainbow sprinkles.', price: 4.5, tags: ['vegetarian'], image: 'birthdayCookie' },
    ],
  },
];

/**
 * The live value used by the site. It starts as the default above and is replaced on every request
 * with the version saved in the admin panel (/admin) — see src/lib/store.ts.
 */
export let menu: MenuCategory[] = defaultMenu;
export function setMenu(value: MenuCategory[]) { menu = value; }
