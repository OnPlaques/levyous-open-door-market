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
