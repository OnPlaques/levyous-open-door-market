// ============================================================================
// EDIT LEVYOUS FOOD STORE HERE
// All public shop details, opening hours, categories, areas and page copy live
// in this one file. Add the real phone/WhatsApp numbers and Google links below.
// ============================================================================

export const STORE = {
  name: "Levyous Food Store",
  shortName: "Levyous",
  location: "Murram, Solai",
  address: "Murram, past Kamukunji trading centre",
  county: "Nakuru County",
  // Where the site lives. Change this when the shop gets its own domain; it is used for the link preview image.
  siteUrl: "https://levyous-open-door-market.melvinsingi122.workers.dev",
  country: "Kenya",
  // Use digits only for WhatsApp, including country code: e.g. 2547XXXXXXXX.
  phoneDisplay: "0725 520 386",
  phoneHref: "+254725520386",
  whatsappNumber: "254725520386",
  googleMapsConfirmed: false,
  googleMapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Murram%2C%20Solai%2C%20Nakuru%20County%2C%20Kenya",
  googleReviewUrl: "",
  // Add the shop's page links here when they are ready. The footer icons use them.
  tiktokUrl: "",
  facebookUrl: "",
  // Confirmed by the shop: open every day from 6:30am to 10:00pm.
  hoursConfirmed: true,
  hours: [
    { day: "Monday", short: "Mon", open: "06:30", close: "22:00" },
    { day: "Tuesday", short: "Tue", open: "06:30", close: "22:00" },
    { day: "Wednesday", short: "Wed", open: "06:30", close: "22:00" },
    { day: "Thursday", short: "Thu", open: "06:30", close: "22:00" },
    { day: "Friday", short: "Fri", open: "06:30", close: "22:00" },
    { day: "Saturday", short: "Sat", open: "06:30", close: "22:00" },
    { day: "Sunday", short: "Sun", open: "06:30", close: "22:00" },
  ],
} as const;

// Solai is the whole area. Every place below is inside Solai.
export const AREA_REGION = "Solai";
export const AREAS = ["Murram", "Chamasis", "Sigito", "Majitamu", "KFA", "Kamukunji"] as const;

export const RETAIL = {
  eyebrow: "For homes & families",
  title: "Looking for a pan, a pot or anything for the kitchen?",
  description:
    "Non-stick pans, cooking sets, utensils and household items. Send us your list on WhatsApp, or walk in and pick.",
  benefits: ["Pans and cooking sets", "Household items & toiletries", "Everyday food & drinks"],
  steps: [
    {
      number: "01",
      title: "Send your list",
      text: "Tell us what you need and how many.",
    },
    {
      number: "02",
      title: "We confirm",
      text: "We will tell you what is in stock and your total.",
    },
    {
      number: "03",
      title: "Collect or deliver",
      text: "Pick it up at the shop or ask about delivery to your area.",
    },
  ],
  cta: "Send your shopping list",
  message: "Hello Levyous Food Store, I would like to place an order. Here is my list:",
} as const;

export const WHOLESALE = {
  eyebrow: "For kiosks, dukas & small shops",
  title: "Stock your shop without the runaround.",
  description:
    "Send us your shopping list and ask for bulk prices on the everyday products your customers need.",
  benefits: [
    "Bulk prices on request",
    "A wide range in one place",
    "Pickup or delivery, just ask us",
  ],
  steps: [
    {
      number: "01",
      title: "Send your list",
      text: "Tell us the products and quantities you need.",
    },
    {
      number: "02",
      title: "Get your price",
      text: "We will confirm availability and your wholesale price.",
    },
    {
      number: "03",
      title: "Collect or deliver",
      text: "Arrange collection or ask about delivery to your area.",
    },
  ],
  cta: "Request wholesale prices",
  message:
    "Hello Levyous Food Store, I run a small shop and would like to request wholesale prices. Here is my list:",
} as const;

export const EVENTS = {
  bannerTitle: "Planning a wedding or event?",
  bannerNote: "Tap to see what you can shop for it here",
  title: "Shop for your big day in one place.",
  description:
    "Weddings, parties and other gatherings need a lot at once. Send us your list and ask about bulk quantities.",
  items: [
    { name: "Bulk sugar", icon: "package" },
    { name: "Baking flour", icon: "wheat" },
    { name: "Juice", icon: "glass" },
    { name: "Soda", icon: "cup" },
    { name: "Decorations", icon: "party" },
    { name: "And many more", icon: "plus" },
  ],
  message:
    "Hello Levyous Food Store, I am planning an event and would like to shop with you. Here is my list:",
} as const;

/** The first three show by default; the rest open from "See more questions". */
export const FAQ_VISIBLE = 3;

export const FAQS = [
  {
    question: "What do you sell?",
    answer:
      "Groceries, utensils and household items, school supplies, farm supplies (animal salt, medicines, pesticides, seeds) and spare parts. We also sell wholesale to small shops. If you cannot see something, ask us and we will tell you if we have it.",
  },
  {
    question: "How do I order?",
    answer:
      "Send your list on WhatsApp to 0725 520 386, call the same number, or walk in. On the wholesale and school lists you can add what you need, and your list and total are written for you when you send it on WhatsApp.",
  },
  {
    question: "Where do you serve, and do you deliver?",
    answer:
      "We are in Murram, Solai, past Kamukunji trading centre. We serve Murram, Chamasis, Sigito, Majitamu, KFA, Kamukunji and the areas around them. Ask us about delivery to your area when you send your order, and we will tell you if we can deliver and any fee before you decide.",
  },
  {
    question: "Do you sell wholesale to small shops?",
    answer:
      "Yes. Choose Wholesale, then open the wholesale products. You will see what we supply, with prices. Add what you need, set how many, and send your list. We add up the total for you.",
  },
  {
    question: "What if a product I want is not available?",
    answer:
      "The list tells you when a product is not available for now, and shows other brands of the same type that we do have. You can also message us and ask for something similar.",
  },
  {
    question: "Are the prices on the website final?",
    answer:
      "They are our current prices, and they can change with the market. We confirm your list and total with you before you pay.",
  },
  {
    question: "When are you open?",
    answer: "Every day, from 6:30am to 10:00pm.",
  },
  {
    question: "How can I pay?",
    answer:
      "Contact the shop to confirm the payment options available for your order before you visit or arrange delivery.",
  },
] as const;

export const PAGE_COPY = {
  heroEyebrow: "Retail and wholesale in Murram, Solai",
  heroTitleLead: "Everything you need.",
  heroTitleAccent: "Fair prices.",
  heroTitleEnd: "Right here.",
  heroDescription:
    "Groceries, household items and school supplies, plus farm supplies and spare parts. Retail for your family, wholesale for your shop.",
  retailTitle: "Retail for your home, wholesale for your shop, and more.",
  retailDescription: "Fill the kitchen at home or fill the shelves at your shop.",
  visitTitle: "Looking for us in Murram?",
  servingLabel: "We also serve",
  reviewTitle: "Shopped with us? Tell your neighbours.",
} as const;

// ----------------------------------------------------------------------------
// SCHOOL SHOPPING
// Set each price in Kenyan shillings (a plain number, e.g. 35). Leave `null`
// until the price is confirmed: the page then shows "Ask for price" and the
// shop confirms it on WhatsApp.
// ----------------------------------------------------------------------------
export type SchoolVariant = { label: string; price: number | null };
export type SchoolChoice = { label: string; values: string[] };
export type SchoolItem = {
  id: string;
  name: string;
  note?: string;
  variantLabel?: string;
  variants: SchoolVariant[];
  choices?: SchoolChoice[];
};
export type SchoolGroup = {
  name: string;
  icon: "book" | "pencil" | "shoe" | "bed" | "soap" | "snack";
  items: SchoolItem[];
};

const one = (price: number | null = null): SchoolVariant[] => [{ label: "", price }];
const each = (...labels: string[]): SchoolVariant[] =>
  labels.map((label) => ({ label, price: null }));

const ruling: SchoolChoice = { label: "Ruling", values: ["Ruled", "Squared", "Plain"] };
const shoeSizes = each("Kids 9 – 13", "Size 1 – 3", "Size 4 – 6", "Size 7 – 10");

export const SCHOOL: {
  bannerTitle: string;
  bannerNote: string;
  title: string;
  description: string;
  listNote: string;
  messageIntro: string;
  groups: SchoolGroup[];
} = {
  bannerTitle: "Back to school shopping",
  bannerNote: "Tap to pick school items and send your list",
  title: "Tick off the school list.",
  description:
    "Choose the items and how many you need. When you are done, send your list to the shop on WhatsApp to pay and collect.",
  listNote: "We will confirm what is in stock, your total and how to pay.",
  messageIntro: "Hello Levyous Food Store, I would like to buy these school items:",
  groups: [
    {
      name: "Books & paper",
      icon: "book",
      items: [
        {
          id: "exercise-a5",
          name: "Exercise book – A5",
          note: "The small size",
          variantLabel: "Pages",
          variants: each(
            "32 pages",
            "48 pages",
            "64 pages",
            "80 pages",
            "96 pages",
            "120 pages",
            "200 pages",
          ),
          choices: [ruling],
        },
        {
          id: "exercise-a4",
          name: "Exercise book – A4",
          note: "The big size",
          variantLabel: "Pages",
          variants: each("48 pages", "64 pages", "96 pages", "120 pages", "200 pages"),
          choices: [ruling],
        },
        {
          id: "hardcover-a4",
          name: "Hardcover book – A4",
          variantLabel: "Size",
          variants: each("2 quire", "3 quire", "4 quire"),
        },
        {
          id: "hardcover-a5",
          name: "Hardcover book – A5",
          variantLabel: "Size",
          variants: each("2 quire", "3 quire"),
        },
        { id: "graph-book", name: "Graph book", variants: one() },
        { id: "drawing-book", name: "Drawing book", variants: one() },
        {
          id: "foolscap",
          name: "Foolscap paper",
          variantLabel: "Pack",
          variants: each("Quarter ream", "Half ream", "Full ream"),
        },
        {
          id: "book-covers",
          name: "Book covers",
          variantLabel: "Type",
          variants: each("Brown paper", "Clear plastic"),
        },
      ],
    },
    {
      name: "Stationery",
      icon: "pencil",
      items: [
        { id: "calculator", name: "Scientific calculator", variants: one() },
        { id: "math-set", name: "Mathematical set", variants: one() },
        {
          id: "pens",
          name: "Biro pens",
          variantLabel: "Pack",
          variants: each("Single", "Packet"),
          choices: [{ label: "Colour", values: ["Blue", "Black", "Red"] }],
        },
        {
          id: "pencils",
          name: "HB pencils",
          variantLabel: "Pack",
          variants: each("Single", "Packet"),
        },
        { id: "rubber", name: "Rubber (eraser)", variants: one() },
        { id: "sharpener", name: "Sharpener", variants: one() },
        { id: "ruler", name: "Ruler", variantLabel: "Length", variants: each("15 cm", "30 cm") },
        { id: "crayons", name: "Crayons", variants: one() },
        { id: "colour-pencils", name: "Colour pencils", variants: one() },
        { id: "glue", name: "Office glue", variants: one() },
        { id: "pencil-case", name: "Pencil case", variants: one() },
        {
          id: "school-bag",
          name: "School bag",
          variantLabel: "Size",
          variants: each("Small", "Medium", "Large"),
        },
      ],
    },
    {
      name: "Shoes & socks",
      icon: "shoe",
      items: [
        {
          id: "school-shoes",
          name: "School shoes",
          note: "Tell us the exact size on WhatsApp",
          variantLabel: "Size",
          variants: shoeSizes,
          choices: [{ label: "Colour", values: ["Black", "Brown"] }],
        },
        {
          id: "rubber-shoes",
          name: "Rubber shoes (games)",
          note: "Tell us the exact size on WhatsApp",
          variantLabel: "Size",
          variants: shoeSizes,
          choices: [{ label: "Colour", values: ["Black", "White"] }],
        },
        {
          id: "socks",
          name: "School socks",
          variantLabel: "Pack",
          variants: each("1 pair", "3 pairs"),
          choices: [
            { label: "Colour", values: ["Grey", "White", "Black", "Navy blue", "Maroon", "Green"] },
          ],
        },
        {
          id: "slippers",
          name: "Slippers",
          variantLabel: "Size",
          variants: each("Small", "Medium", "Large"),
          choices: [{ label: "Colour", values: ["Blue", "Black", "Red", "Green"] }],
        },
        {
          id: "crocs",
          name: "Crocs",
          variantLabel: "Size",
          variants: each("Small", "Medium", "Large"),
          choices: [{ label: "Colour", values: ["Black", "Navy blue", "White", "Pink"] }],
        },
        {
          id: "shoe-polish",
          name: "Shoe polish",
          variants: one(),
          choices: [{ label: "Colour", values: ["Black", "Brown"] }],
        },
        { id: "shoe-brush", name: "Shoe brush", variants: one() },
      ],
    },
    {
      name: "Boarding items",
      icon: "bed",
      items: [
        {
          id: "bucket",
          name: "Bucket",
          variantLabel: "Size",
          variants: each("10 litres", "20 litres"),
        },
        {
          id: "basin",
          name: "Basin",
          variantLabel: "Size",
          variants: each("Small", "Medium", "Large"),
        },
        {
          id: "metal-box",
          name: "Metal box (trunk)",
          variantLabel: "Size",
          variants: each("Small", "Medium", "Large"),
        },
        {
          id: "padlock",
          name: "Padlock",
          variantLabel: "Size",
          variants: each("Small", "Medium", "Large"),
        },
        { id: "blanket", name: "Blanket", variants: one() },
        { id: "bedsheets", name: "Bedsheets (pair)", variants: one() },
        { id: "towel", name: "Towel", variants: one() },
        { id: "hangers", name: "Hangers", variants: one() },
        { id: "pegs", name: "Pegs", variants: one() },
        { id: "plate-cup-spoon", name: "Plate, cup & spoon", variants: one() },
        { id: "water-bottle", name: "Water bottle", variants: one() },
        { id: "torch", name: "Torch", variants: one() },
      ],
    },
    {
      name: "Personal care",
      icon: "soap",
      items: [
        { id: "bar-soap", name: "Bar soap", variants: one() },
        { id: "bathing-soap", name: "Bathing soap", variants: one() },
        {
          id: "washing-powder",
          name: "Washing powder",
          variantLabel: "Size",
          variants: each("Small", "Medium", "Large"),
        },
        { id: "toothpaste", name: "Toothpaste", variants: one() },
        { id: "toothbrush", name: "Toothbrush", variants: one() },
        {
          id: "tissue",
          name: "Tissue paper",
          variantLabel: "Pack",
          variants: each("Single roll", "Pack of 4", "Pack of 10"),
        },
        {
          id: "petroleum-jelly",
          name: "Petroleum jelly",
          variantLabel: "Size",
          variants: each("Small", "Medium", "Large"),
        },
        { id: "body-lotion", name: "Body lotion", variants: one() },
        { id: "sanitary-pads", name: "Sanitary pads", variants: one() },
        { id: "comb", name: "Comb", variants: one() },
      ],
    },
    {
      name: "Snacks & drinks",
      icon: "snack",
      items: [
        {
          id: "juice",
          name: "Juice (to dilute)",
          variantLabel: "Size",
          variants: each("1.5 litres", "3 litres", "5 litres"),
        },
        {
          id: "biscuits",
          name: "Biscuits",
          variantLabel: "Pack",
          variants: each("Single packet", "Carton"),
        },
        { id: "sugar", name: "Sugar", variantLabel: "Size", variants: each("1 kg", "2 kg") },
        { id: "drinking-chocolate", name: "Drinking chocolate", variants: one() },
        {
          id: "margarine",
          name: "Margarine",
          variantLabel: "Size",
          variants: each("250 g", "500 g", "1 kg"),
        },
        { id: "peanut-butter", name: "Peanut butter", variants: one() },
        { id: "tomato-sauce", name: "Tomato sauce", variants: one() },
      ],
    },
  ],
};

// ============================================================================
// WHOLESALE PRODUCT LIST (shown on the full "Wholesale products" page)
// Edit the products and pack sizes here. No prices are shown on purpose:
// they change with the market, so customers are asked to request today's price.
// ============================================================================
export const WHOLESALE_PAGE = {
  bannerTitle: "Wholesale products",
  linkLabel: "See wholesale products",
  eyebrow: "For kiosks, dukas and small shops",
  title: "What we supply in bulk.",
  description:
    "Common wholesale lines and pack sizes for small shops. Prices change with the market, so ask for today\u2019s price before you order.",
  note: "Can\u2019t see what you need? Ask us and we will tell you if we have it.",
  sendLabel: "Send your wholesale list",
  liveDescription:
    "Pick the products you need, set how many, and send your list. We add up the total for you.",
  searchLabel: "Search a product or brand",
  listIntro: "Hello Levyous Food Store, I would like to order these wholesale items:",
  listOutro: "Please confirm what is available and how I can collect or get delivery.",
  message: "Hello Levyous Food Store, I run a shop and would like wholesale prices for:",
} as const;

export const WHOLESALE_CATALOG = [
  {
    title: "Flour and grains",
    items: [
      { name: "Unga ngano (wheat flour)", packs: ["2 kg bale", "1 kg bale"] },
      { name: "Unga wa mahindi (maize flour)", packs: ["2 kg bale", "1 kg bale"] },
      { name: "Rice", packs: ["50 kg sack", "25 kg sack", "1 kg bale"] },
      { name: "Beans (maharagwe)", packs: ["50 kg sack", "25 kg sack"] },
      { name: "Green grams (ndengu)", packs: ["50 kg sack", "25 kg sack"] },
    ],
  },
  {
    title: "Sugar, salt and tea",
    items: [
      { name: "Sugar", packs: ["50 kg sack", "25 kg sack", "2 kg bale", "1 kg bale"] },
      { name: "Salt", packs: ["500 g bale", "200 g bale"] },
      { name: "Tea leaves (majani)", packs: ["250 g", "100 g", "50 g"] },
    ],
  },
  {
    title: "Cooking essentials",
    items: [
      { name: "Cooking oil", packs: ["20 L jerrycan", "5 L", "3 L", "1 L"] },
      { name: "Cooking fat", packs: ["1 kg", "500 g", "250 g"] },
      { name: "Seasoning cubes", packs: ["Box"] },
      { name: "Eggs", packs: ["Tray of 30"] },
    ],
  },
  {
    title: "Milk and drinks",
    items: [
      { name: "Long-life milk", packs: ["1 L", "500 ml"] },
      { name: "Soda", packs: ["Crate (300 ml)", "Crate (500 ml)"] },
      { name: "Bottled water", packs: ["1 L bale", "500 ml bale"] },
      { name: "Juice", packs: ["Carton"] },
    ],
  },
  {
    title: "Household and cleaning",
    items: [
      { name: "Bar soap (laundry)", packs: ["Carton"] },
      { name: "Washing powder", packs: ["1 kg", "500 g", "200 g"] },
      { name: "Bleach", packs: ["1 L", "500 ml"] },
      { name: "Toilet paper", packs: ["Bale"] },
      { name: "Matches (viberiti)", packs: ["Box"] },
      { name: "Candles (mishumaa)", packs: ["Packet"] },
    ],
  },
  {
    title: "Personal care",
    items: [
      { name: "Body soap", packs: ["Carton"] },
      { name: "Toothpaste", packs: ["Carton"] },
      { name: "Petroleum jelly", packs: ["Carton"] },
      { name: "Sanitary pads", packs: ["Bale"] },
    ],
  },
  {
    title: "Snacks",
    items: [
      { name: "Biscuits", packs: ["Carton"] },
      { name: "Sweets", packs: ["Jar", "Packet"] },
    ],
  },
] as const;

// ============================================================================
// UTENSILS AND HOUSEHOLD ITEMS (opens as a full page from the Retail panel)
// The products and prices are added by the owner in the admin area.
// ============================================================================
export const HOUSEHOLD_PAGE = {
  bannerTitle: "Utensils and household items",
  linkLabel: "See pans and household items",
  eyebrow: "For homes and families",
  title: "Utensils and things for the house.",
  description:
    "What we have in the shop right now, with prices. Prices can change, so ask us if you want to be sure.",
  searchLabel: "Search for an item",
  emptyTitle: "Oops! There are no household items to show right now.",
  emptyText:
    "Please check back later, or visit the shop or call us on 0725 520 386 to ask about what we have.",
  note: "Can\u2019t see what you need? Ask us and we will tell you if we have it.",
} as const;

// ============================================================================
// FARM SUPPLIES AND SPARE PARTS: two more price lists, set by the owner.
// ============================================================================
export const AGRI_PAGE = {
  key: "agri",
  bannerTitle: "Farm supplies",
  linkLabel: "See farm supplies",
  eyebrow: "For farmers",
  title: "Farm supplies.",
  description:
    "Animal salt, animal medicines, pesticides, seeds and more, with prices. Prices can change, so ask us if you want to be sure.",
  searchLabel: "Search for a farm item",
  emptyTitle: "Oops! There are no farm supplies to show right now.",
  emptyText:
    "Please check back later, or visit the shop or call us on 0725 520 386 to ask about what we have.",
  note: "Can\u2019t see what you need? Ask us and we will tell you if we have it.",
} as const;

export const SPARES_PAGE = {
  key: "spares",
  bannerTitle: "Spare parts",
  linkLabel: "See spare parts",
  eyebrow: "For machines and vehicles",
  title: "Spare parts.",
  description:
    "The spare parts we have in the shop right now, with prices. Prices can change, so ask us if you want to be sure.",
  searchLabel: "Search for a spare part",
  emptyTitle: "Oops! There are no spare parts to show right now.",
  emptyText:
    "Please check back later, or visit the shop or call us on 0725 520 386 to ask about what we have.",
  note: "Can\u2019t see the part you need? Ask us and we will tell you if we have it.",
} as const;
