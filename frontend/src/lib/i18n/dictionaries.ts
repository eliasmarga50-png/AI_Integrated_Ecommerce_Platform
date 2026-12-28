export type SupportedLocale = "en" | "om" | "am";

export interface MarketplaceDictionary {
  languageName: string;
  deliverTo: string;
  searchPlaceholder: string;
  aiAssistant: string;
  orders: string;
  wishlist: string;
  cart: string;
  support: string;
  loyaltyPoints: string;
  referrals: string;
  notifications: string;
  followShop: string;
  followingShop: string;
  askQuestion: string;
  submitQuestion: string;
  helpful: string;
  privacyPolicy: string;
  termsOfService: string;
}

export const MARKETPLACE_DICTIONARIES: Record<SupportedLocale, MarketplaceDictionary> = {
  en: {
    languageName: "English",
    deliverTo: "Deliver to",
    searchPlaceholder: "Search products, brands, or sellers...",
    aiAssistant: "AI Assistant",
    orders: "Orders",
    wishlist: "Wishlist",
    cart: "Cart",
    support: "Support",
    loyaltyPoints: "Loyalty Points",
    referrals: "Referral Program",
    notifications: "Notifications",
    followShop: "Follow Shop",
    followingShop: "Following",
    askQuestion: "Ask a question about this product...",
    submitQuestion: "Ask Question",
    helpful: "Helpful",
    privacyPolicy: "Privacy & Return Policy",
    termsOfService: "Terms of Service",
  },
  om: {
    languageName: "Afaan Oromoo",
    deliverTo: "Bakka Geessii",
    searchPlaceholder: "Oomishaalee, maqaa ykn gurgurtoota barbaadi...",
    aiAssistant: "Gargaaraa AI",
    orders: "Ajajawwan",
    wishlist: "Kan Jaallataman",
    cart: "Gaarii",
    support: "Deeggarsa",
    loyaltyPoints: "Qabxii Amanamummaa",
    referrals: "Sagantaa Affeerraa",
    notifications: "Beeksisawwan",
    followShop: "Suuqii Hordofi",
    followingShop: "Hordofamaa Jira",
    askQuestion: "Waa'ee oomisha kanaa gaaffii gaafadhu...",
    submitQuestion: "Gaaffii Ergi",
    helpful: "Fayyadaa",
    privacyPolicy: "Imaammata Iccitii fi Deebisuu",
    termsOfService: "Waliigaltee Tajaajilaa",
  },
  am: {
    languageName: "አማርኛ",
    deliverTo: "መድረሻ ከተማ",
    searchPlaceholder: "ምርቶችን፣ ብራንዶችን ወይም ሻጮችን ይፈልጉ...",
    aiAssistant: "AI ረዳት",
    orders: "ትዕዛዞች",
    wishlist: "የምኞት ዝርዝር",
    cart: "ጋሪ",
    support: "ድጋፍ",
    loyaltyPoints: "የታማኝነት ነጥቦች",
    referrals: "የሪፈራል ፕሮግራም",
    notifications: "ማሳወቂያዎች",
    followShop: "ሱቁን ይከተሉ",
    followingShop: "በመከተል ላይ",
    askQuestion: "ስለዚህ ምርት ጥያቄ ይጠይቁ...",
    submitQuestion: "ጥያቄ ላክ",
    helpful: "ጠቃሚ",
    privacyPolicy: "የግላዊነት እና የመመለሻ ፖሊሲ",
    termsOfService: "የአገልግሎት ውል",
  },
};

export function formatEtbCurrency(amount: number | string, locale: SupportedLocale = "en"): string {
  const numeric = typeof amount === "number" ? amount : Number(amount || 0);
  const safeValue = Number.isFinite(numeric) ? numeric : 0;
  const intlLocale = locale === "am" ? "am-ET" : locale === "om" ? "en-ET" : "en-ET";
  try {
    return new Intl.NumberFormat(intlLocale, {
      style: "currency",
      currency: "ETB",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safeValue);
  } catch {
    return `ETB ${safeValue.toFixed(2)}`;
  }
}
