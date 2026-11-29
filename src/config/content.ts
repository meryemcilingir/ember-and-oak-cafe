/**
 * CONTENT — every piece of text on the site lives here.
 *
 * Words in {curly braces} are placeholders filled in automatically, e.g. {time} becomes "5:00 PM".
 * Keep them when you translate or rewrite a sentence.
 */

export const content = {
  /** Main navigation. Pages switched off in features.ts are hidden automatically. */
  nav: [
    { label: 'Menu', href: '/menu' },
    { label: 'About', href: '/about' },
    { label: 'Visit', href: '/visit' },
    { label: 'Events', href: '/events', feature: 'events' },
    { label: 'Shop', href: '/shop', feature: 'shop' },
  ],

  header: {
    /** Which button the header highlights: 'auto' (order if available, else reserve), 'order' or 'reserve'. */
    cta: 'auto',
  },

  /** Small interface texts. */
  ui: {
    skipToContent: 'Skip to content',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    mainNav: 'Main',
    home: 'Home',
    order: 'Order online',
    orderShort: 'Order',
    orderWith: 'Order with',
    reserve: 'Reserve a table',
    reserveShort: 'Reserve',
    viewMenu: 'View menu',
    searchMenu: 'Search the menu',
    close: 'Close',
    opensNewTab: '(opens in a new tab)',
    getDirections: 'Get directions',
    call: 'Call',
    email: 'Email',

    // Open / closed indicator
    openNow: 'Open now',
    closedNow: 'Closed',
    closesAt: 'Closes at {time}',
    opensAt: 'Opens at {time}',
    opensDayAt: 'Opens {day} at {time}',
    tomorrow: 'tomorrow',
    closedToday: 'Closed today',
    closed: 'Closed',
    hoursException: '{label}: {hours}',
  },

  footer: {
    hoursTitle: 'Hours',
    visitTitle: 'Find us',
    followTitle: 'Follow along',
    copyright: '© {year} {name}. All rights reserved.',
    footerNav: 'Footer',
    photoCreditsNote: 'Photography via Unsplash.',
  },

  /* ====================================================================== */
  /*  HOME                                                                  */
  /* ====================================================================== */
  home: {
    seo: { title: '', description: '' }, // empty = use site name, tagline and description
    hero: {
      eyebrow: 'Specialty café · Since 2016',
      /** Leave title empty to use the café name. Wrap words in *stars* for the italic accent. */
      title: 'Coffee, pastry and *good company.*',
      text: 'A cozy corner of Southeast Portland for slow-roasted coffee, scratch-made breakfast and bakes still warm from the oven.',
      image: 'heroLatte',
      /** Small floating card on the hero photo. Leave note empty to hide it. */
      note: { label: 'Roasted this week', text: 'Ethiopia Guji · blueberry, jasmine' },
    },
    /** Shortcut cards under the hero. Pages switched off in features.ts are skipped automatically. */
    quicklinks: [
      { icon: 'utensils', label: 'Menu', text: 'Discover our offerings', href: '/menu' },
      { icon: 'bag', label: 'Order', text: 'Pick up or delivery', href: 'order' },
      { icon: 'store', label: 'Shop', text: 'Take Ember & Oak home', href: '/shop', feature: 'shop' },
      { icon: 'calendar', label: 'Events', text: 'Tastings, workshops & more', href: '/events', feature: 'events' },
      { icon: 'sprig', label: 'Our Story', text: 'The heart behind our café', href: '/about' },
      { icon: 'pin', label: 'Visit Us', text: 'Find us in Portland', href: '/visit' },
    ],
    story: {
      eyebrow: 'About us',
      title: 'Our *story*',
      text: [
        'Ember & Oak started with a secondhand roaster and a simple idea: coffee tastes better when you know where it comes from and who made it.',
        'Today we roast every week, bake every morning and still know most of our regulars by their order.',
      ],
      link: { label: 'Read our story', href: '/about' },
      images: ['interiorBar', 'lattePour'],
    },
    /** Three cards: a seasonal bake, the space, and the next event (if events are on). */
    spotlight: {
      season: {
        eyebrow: 'This season',
        title: 'Pistachio Kadayif Cookie',
        text: 'Pistachio cream, crispy kadayif and dark chocolate on our brown butter dough.',
        image: 'pistachioCookie',
        link: { label: 'Discover', href: '/menu/cookies' },
      },
      space: {
        title: 'The space',
        text: 'More than a café — a neighborhood living room.',
        image: 'interiorTables',
        href: '/about',
      },
      event: { eyebrow: 'Upcoming event', button: 'Reserve a spot' },
    },
    featured: {
      eyebrow: 'Our menu',
      title: 'This season’s *favorites*',
      text: 'A curated selection of our most-loved treats, made with seasonal ingredients.',
      link: { label: 'View full menu', href: '/menu' },
      prev: 'Previous items',
      next: 'Next items',
    },
    orderBanner: {
      eyebrow: 'Order with ease',
      title: 'Your favorites, *just a few clicks away.*',
      steps: ['Browse', 'Order', 'Pick up or get delivered'],
      image: 'croissantSandwich',
    },
    shop: {
      title: 'Shop the *café*',
      text: 'From our house-roasted beans to hand-thrown cups and gift cards.',
      link: { label: 'Explore shop', href: '/shop' },
      image: 'coffeeBag',
    },
    gallery: {
      eyebrow: 'The space',
      title: 'Come for the coffee, stay for the light.',
      images: ['interiorTables', 'interiorBar', 'cafeSign', 'windowSeat', 'busyCafe', 'bakeryCase'],
    },
    visit: {
      eyebrow: 'Visit us',
      title: 'Pull up a *chair.*',
      text: 'A cozy corner on SE Alder, always brewing something good. Sunny patio from May to September, dogs welcome outside.',
      image: 'storefront',
      link: { label: 'Get directions', href: '/visit' },
    },
    instagram: {
      eyebrow: 'Instagram',
      title: 'Follow along {handle}',
      text: 'New bakes, single origins and the occasional latte-art fail.',
      button: 'Follow us on Instagram',
      images: ['latteTop', 'icedCoffee', 'croissants', 'blackCoffee', 'latteDuo', 'breakfastSpread'],
    },
    newsletter: {
      title: 'The Sunday Pour',
      text: 'One short email a month: new coffees, seasonal bakes and first dibs on events. No spam, ever.',
      label: 'Email address',
      placeholder: 'you@example.com',
      button: 'Subscribe',
      success: 'Thanks! Check your inbox to confirm.',
      error: 'Something went wrong. Please try again or email us.',
      privacy: 'Unsubscribe anytime.',
    },
  },

  /* ====================================================================== */
  /*  ABOUT                                                                 */
  /* ====================================================================== */
  about: {
    seo: { title: 'About', description: 'The story, the coffee and the people behind Ember & Oak in Portland, Oregon.' },
    hero: {
      eyebrow: 'About us',
      title: 'Roasted with care, *served with warmth.*',
      text: 'We are a small team of roasters, bakers and baristas who believe a good café is part of the neighborhood’s furniture.',
      image: 'roaster',
    },
    story: {
      eyebrow: 'How it started',
      title: 'From a garage roaster to *your corner café.*',
      text: [
        'In 2016, Maya Reyes was roasting coffee in her garage on a five-pound drum roaster bought from a retiring roaster in Eugene. Friends kept asking for bags; then their friends did.',
        'A year later she found an old hardware store on SE Alder with oak floors and enormous windows. We kept the floors, added an oven and opened the doors in spring 2017.',
        'We still roast in small batches every Tuesday and Friday, and everything in the pastry case is baked here, from scratch, before sunrise.',
      ],
      image: 'tastingBoard',
    },
    sourcing: {
      eyebrow: 'Our coffee',
      title: 'Direct, traceable, *fairly paid.*',
      text: 'We buy green coffee from a handful of farms and cooperatives we know by name — most of them for five years or more. We pay well above Fair Trade minimums and publish what we pay.',
      image: 'beans',
      facts: [
        { value: '6', label: 'partner farms in Ethiopia, Colombia, Guatemala & Peru' },
        { value: '2×', label: 'average price paid above Fair Trade minimum' },
        { value: '48h', label: 'from roaster to your cup, on average' },
      ],
    },
    values: {
      eyebrow: 'What we care about',
      title: 'What we *care* about',
      items: [
        { icon: 'bean', title: 'Quality without fuss', text: 'Serious about coffee, never snobby about it. Ask us anything.' },
        { icon: 'leaf', title: 'Light footprint', text: 'Compostable cups, a 25¢ discount for your own mug, and coffee grounds go to community gardens.' },
        { icon: 'heart', title: 'Good jobs', text: 'Living wages, health insurance and tips shared equally across the whole team.' },
      ],
    },
    team: {
      eyebrow: 'The team',
      title: 'The people *behind the counter*',
      members: [
        { name: 'Maya Reyes', role: 'Founder & head roaster', bio: 'Still taste-tests every batch before it leaves the roastery.', image: 'teamMaya' },
        { name: 'Daniel Okafor', role: 'Head baker', bio: 'Starts the ovens at 4am. The cardamom bun was his idea.', image: 'teamDaniel' },
        { name: 'Leo Tanaka', role: 'Café manager', bio: 'Knows your order before you reach the counter.', image: 'teamLeo' },
        { name: 'Sofia Marin', role: 'Lead barista', bio: 'Two-time regional latte-art finalist and our workshop host.', image: 'teamSofia' },
      ],
    },
  },

  /* ====================================================================== */
  /*  VISIT                                                                 */
  /* ====================================================================== */
  visit: {
    seo: { title: 'Visit', description: 'Address, opening hours, parking and directions to Ember & Oak in Southeast Portland.' },
    hero: {
      eyebrow: 'Visit',
      title: 'Find your way *to us.*',
      text: 'On the corner of SE Alder & 19th — look for the green awning and the bikes out front.',
      image: 'storefront',
    },
    addressTitle: 'Address',
    contactTitle: 'Contact',
    hoursTitle: 'Opening hours',
    today: 'Today',
    upcomingTitle: 'Holiday hours',
    map: {
      title: 'Map',
      button: 'Show map',
      notice: 'The map is loaded from OpenStreetMap only when you click. OpenStreetMap will receive your IP address.',
      iframeTitle: 'Map showing the location of {name}',
      openExternal: 'Open in Google Maps',
    },
    gettingHere: {
      title: 'Getting *here*',
      items: [
        { icon: 'train', title: 'By transit', text: 'Bus 15 stops at SE Belmont & 20th, a 3-minute walk. The Blue Line at Lloyd Center is 15 minutes on foot.' },
        { icon: 'car', title: 'Parking', text: 'Free 2-hour street parking on SE Alder and SE 19th. Paid lot at SE Morrison & 20th.' },
        { icon: 'bike', title: 'By bike', text: 'Covered bike racks for 12 bikes right by the front door.' },
        { icon: 'heart', title: 'Accessibility', text: 'Step-free entrance, accessible restroom and plenty of space between tables.' },
      ],
    },
    reserve: {
      eyebrow: 'Reservations',
      title: 'Book a table',
      text: 'Walk-ins are always welcome. For groups of 6 or more, or a weekend brunch table, send us a request and we will confirm by email.',
      linkText: 'We take bookings through {provider}.',
      fields: {
        name: 'Name',
        email: 'Email',
        phone: 'Phone (optional)',
        date: 'Date',
        time: 'Time',
        party: 'Guests',
        notes: 'Anything we should know? (optional)',
      },
      submit: 'Send request',
      success: 'Thank you! We received your request and will confirm by email shortly.',
      error: 'Something went wrong. Please call us or try again.',
      required: 'Required',
    },
  },

  /* ====================================================================== */
  /*  EVENTS                                                                */
  /* ====================================================================== */
  eventsPage: {
    seo: { title: 'Events', description: 'Cuppings, latte art workshops, live music and supper clubs at Ember & Oak.' },
    hero: {
      eyebrow: 'Events',
      title: 'Gather around *the table.*',
      image: 'supperClub',
      text: 'Tastings, workshops and slow Sundays. Most events are small, so booking ahead is a good idea.',
    },
    empty: 'No upcoming events right now — follow us on Instagram to hear about the next one.',
    free: 'Free',
    time: '{start} – {end}',
  },

  /* ====================================================================== */
  /*  SHOP                                                                  */
  /* ====================================================================== */
  shopPage: {
    seo: { title: 'Shop', description: 'Fresh-roasted coffee beans, gift cards and handmade goods from Ember & Oak.' },
    hero: {
      eyebrow: 'Shop',
      title: 'Take a little Ember & Oak *home.*',
      image: 'coffeeBag',
      text: 'Beans roasted this week, gift cards for the coffee lovers in your life, and a few things we make with friends.',
    },
    button: 'Buy online',
    note: 'Orders are handled by our online store. Local pickup is free.',
  },

  /* ====================================================================== */
  /*  404                                                                   */
  /* ====================================================================== */
  notFound: {
    seo: { title: 'Page not found' },
    eyebrow: 'Error 404',
    title: 'This cup is *empty.*',
    text: 'The page you are looking for has moved or never existed. Let’s get you back to something warm.',
    home: 'Back to home',
  },

  /* ====================================================================== */
  /*  MENU                                                                  */
  /* ====================================================================== */
  menuPage: {
    seo: { title: 'Menu', description: 'Coffee, scratch-made breakfast, cakes and cookies at Ember & Oak in Southeast Portland.' },
    hero: {
      eyebrow: 'Our menu',
      title: 'Something warm, *something sweet.*',
      text: 'Everything is made in-house, from the espresso blend to the croissant dough. Tap any dish for a closer look.',
      image: 'chocChipCookie',
      browse: 'Explore the menu',
    },
    /** Icon per menu section (by id) in the strip under the hero: cup, plate, cake, cookie, utensils… */
    categoryIcons: { coffee: 'cup', breakfast: 'plate', cakes: 'cake', cookies: 'cookie' } as Record<string, string>,
    sectionLink: 'Open {name}',
    /** Detail view when an item is tapped */
    viewDish: 'View {name}',
    backToMenu: 'Back to menu',
    /** Heading above the items without a photo in each section */
    moreFrom: 'More {name}',
    /** Shown on each category card on /menu, e.g. "10 items". */
    itemCount: '{count} items',
    viewCategory: 'See {name}',
    categoriesNav: 'Menu sections',
    allMenu: 'Full menu',
    /** Small print at the bottom of every menu page. */
    legendTitle: 'Dietary key',
    allergyNote: 'Our kitchen handles nuts, gluten, dairy and eggs. Please tell us about any allergies before ordering.',
    orderTitle: 'Hungry already?',
    orderText: 'Order ahead for pickup or delivery, or come sit with us.',
    /** Link to the quick list (/menu/list) — handy for a QR code on the tables. */
    quickLink: 'All items',
    /** Button under the /menu heading */
    quickButton: 'See all items',
    quickHint: 'The whole menu on one page — filter by vegan, gluten-free, no nuts and more.',
    /** Filters and search (category pages and the quick list) */
    filter: {
      label: 'Filter the menu',
      search: 'Search the menu',
      searchPlaceholder: 'Search, e.g. oat, chocolate…',
      options: {
        vegan: 'Vegan',
        vegetarian: 'Vegetarian',
        'gluten-free': 'Gluten-free',
        'dairy-free': 'Dairy-free',
        'nut-free': 'No nuts',
      },
      count: '{count} of {total} items',
      empty: 'Nothing matches those filters.',
      reset: 'Clear filters',
      /** Shown under the filters when "No nuts" is on. */
      nutNote: 'Items without nuts in the recipe. Our kitchen handles nuts, so traces are possible.',
    },
  },

  /** Quick list: /menu/list — every item on one light page (no 3D), made for phones at the table. */
  quickMenu: {
    seo: { title: 'Quick menu', description: 'The whole Ember & Oak menu on one page — filter by vegan, gluten-free, dairy-free or nut-free.' },
    title: 'The *whole* menu',
    text: 'Everything we make, on one page. Filter by what you eat, or search for a favorite.',
    jumpTo: 'Jump to a section',
    fullMenu: 'Full menu with photos',
  },

  /** Today's specials (see specials.ts) */
  specials: {
    eyebrow: 'Today only',
    title: "Today's specials",
    weekly: 'Every {days}',
    until: 'Until {date}',
  },

  /* Menu labels (used on Home "Favorites" and the Menu page) */
  menuLabels: {
    new: 'New',
    tags: {
      vegan: 'Vegan',
      vegetarian: 'Vegetarian',
      'gluten-free': 'Gluten-free',
      'dairy-free': 'Dairy-free',
      'contains-nuts': 'Contains nuts',
    },
    /** Short form shown on item cards (full name is read by screen readers). */
    tagShort: {
      vegan: 'VG',
      vegetarian: 'V',
      'gluten-free': 'GF',
      'dairy-free': 'DF',
      'contains-nuts': 'N',
    },
  },

  whatsapp: {
    label: 'Chat with us on WhatsApp',
    message: 'Hi! I have a question:',
  },
};

export type Content = typeof content;
