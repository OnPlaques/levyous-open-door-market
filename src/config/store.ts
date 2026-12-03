// ============================================================================
// EDIT LEVYOUS FOOD STORE HERE
// All public shop details, opening hours, categories, areas and page copy live
// in this one file. Add the real phone/WhatsApp numbers and Google links below.
// ============================================================================

export const STORE = {
  name: "Levyous Food Store",
  shortName: "Levyous",
  location: "Marram, Solai",
  address: "Marram area, Solai, Nakuru County — past Kamukunji trading centre",
  county: "Nakuru County",
  country: "Kenya",
  // Use digits only for WhatsApp, including country code: e.g. 2547XXXXXXXX.
  phoneDisplay: "0725 520 386",
  phoneHref: "+254725520386",
  whatsappNumber: "254792910360",
  googleMapsConfirmed: false,
  googleMapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Marram%2C%20Solai%2C%20Nakuru%20County%2C%20Kenya",
  googleMapsEmbedUrl:
    "https://www.google.com/maps?q=Marram%2C%20Solai%2C%20Nakuru%20County%2C%20Kenya&output=embed",
  googleReviewUrl: "",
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

export const AREAS = ["Marram", "Chamasis", "Majitamu", "Sigito", "Solai"] as const;

export const CATEGORIES = [
  {
    name: "Groceries",
    icon: "basket",
    note: "Everyday staples for the family kitchen.",
    message: "Hello Levyous Food Store, I would like to ask about your groceries.",
    accent: "tomato",
  },
  {
    name: "Fresh produce",
    icon: "carrot",
    note: "Fruit and vegetables for everyday meals.",
    message: "Hello Levyous Food Store, what fresh produce do you have today?",
    accent: "leaf",
  },
  {
    name: "Household",
    icon: "spray",
    note: "Cleaning and useful household essentials.",
    message: "Hello Levyous Food Store, I am looking for household and cleaning items.",
    accent: "sun",
  },
  {
    name: "Drinks",
    icon: "cup",
    note: "Refreshment for home, work or your shop.",
    message: "Hello Levyous Food Store, I would like to ask about your drinks selection.",
    accent: "sky",
  },
  {
    name: "Snacks",
    icon: "cookie",
    note: "Something tasty for breaks and little moments.",
    message: "Hello Levyous Food Store, what snacks do you have in stock?",
    accent: "plum",
  },
  {
    name: "Toiletries",
    icon: "sparkles",
    note: "Personal care essentials, all in one stop.",
    message: "Hello Levyous Food Store, I would like to ask about your toiletries.",
    accent: "mint",
  },
] as const;

export const WHOLESALE = {
  eyebrow: "For kiosks, dukas & small shops",
  title: "Stock your shop without the runaround.",
  description:
    "Send us your shopping list and ask for bulk prices on the everyday products your customers need.",
  benefits: ["Bulk prices on request", "A wide range in one place", "Pickup or delivery—ask us"],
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

export const FAQS = [
  {
    question: "Do you sell wholesale?",
    answer:
      "Yes. Small retailers, kiosks and dukas can send a product list on WhatsApp to ask for bulk prices and availability.",
  },
  {
    question: "Do you deliver?",
    answer:
      "Ask us about delivery to your area when you send your order. We will confirm whether delivery is available and any fee before you decide.",
  },
  {
    question: "How can I pay?",
    answer:
      "Contact the shop to confirm the payment options available for your order before you visit or arrange delivery.",
  },
  {
    question: "Can I check if an item is in stock?",
    answer:
      "Yes. Send the item name on WhatsApp or call the shop. For several items, send one list so we can check everything together.",
  },
] as const;

export const PAGE_COPY = {
  heroEyebrow: "Your neighbourhood food & household store",
  heroTitleLead: "Good food.",
  heroTitleAccent: "Fair prices.",
  heroTitleEnd: "Right here.",
  heroDescription:
    "Shop everyday essentials for your family, or buy in bulk for your business—all in Marram, Solai.",
  retailTitle: "One store. Two ways to buy.",
  retailDescription: "Fill the kitchen at home or fill the shelves at your shop.",
  areasTitle: "Serving Marram and beyond.",
  areasDescription:
    "Local families and small retailers are welcome. Ask us about retail shopping, bulk orders and delivery options in your area.",
  visitTitle: "Come by. Say hello. Stock up.",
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
  cardBadge: string;
  cardTitle: string;
  cardText: string;
  cardHighlights: string[];
  cardCta: string;
  bannerTitle: string;
  bannerNote: string;
  title: string;
  description: string;
  listNote: string;
  messageIntro: string;
  groups: SchoolGroup[];
} = {
  cardBadge: "Back to school",
  cardTitle: "School shopping, all in one stop.",
  cardText: "Pick what your student needs and send the list to us on WhatsApp.",
  cardHighlights: ["Exercise books", "Calculators", "Shoes & socks", "Buckets & more"],
  cardCta: "Pick school items",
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
