import { PLACEHOLDERS } from "@/data/placeholders";

/** Hotels "Powered by AN Fish". Contact facts live in placeholders.ts; menu prices are copied from the hotel's own menu card. */

export type Tri = { mr: string; en: string; hi: string };
export type HotelSlug = "shahi-darbar" | "surmai-vita";
export type MenuGroup = "fish" | "thali" | "chicken" | "rice" | "veg" | "roti";

export interface Dish {
  name: Tri;
  /** ₹, one or two prices in the order printed on the card */
  price: number[];
}
export interface MenuSection {
  id: string;
  group: MenuGroup;
  title: Tri;
  veg: boolean;
  dishes: Dish[];
}
export interface Hotel {
  slug: HotelSlug;
  name: Tri;
  place: Tri;
  tagline: Tri;
  intro: Tri;
  phones: { name: Tri | null; number: string }[];
  address: Tri;
  pin: string;
  mapUrl: string;
  mapQuery: string;
  owner: Tri | null;
  hours: { open: number; close: number } | null;
  image: string;
  menu: MenuSection[];
}

export const pick = (x: Tri, locale: string) => (locale === "en" ? x.en : locale === "hi" ? x.hi : x.mr);
/** Devanagari digits for Marathi/Hindi, Latin for English. */
export const digits = (v: string | number, locale: string) =>
  locale === "en" ? String(v) : String(v).replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]);
export const telHref = (n: string) => `tel:+91${n.replace(/\D/g, "")}`;

const d = (mr: string, en: string, hi: string, ...price: number[]): Dish => ({ name: { mr, en, hi }, price });

const SHAHI_MENU: MenuSection[] = [
  {
    id: "fish-starter", group: "fish", veg: false, title: { mr: "फिश स्टार्टर", en: "Fish Starters", hi: "फिश स्टार्टर" },
    dishes: [
      d("बांगडा रवा फ्राय / तवा", "Bangda Rava Fry / Tava", "बांगडा रवा फ्राई / तवा", 70, 90),
      d("बोंबील क्रिस्पी / फ्राय", "Bombil Crispy / Fry", "बोंबील क्रिस्पी / फ्राई", 220),
      d("मांदेली रवा फ्राय", "Mandeli Rava Fry", "मांदेली रवा फ्राई", 220),
      d("प्रॉन्स चिल्ली", "Prawns Chilli", "प्रॉन्स चिल्ली", 320),
      d("प्रॉन्स कोळीवाडा", "Prawns Koliwada", "प्रॉन्स कोलीवाड़ा", 320),
      d("खेकडा तंदूर", "Crab Tandoor", "केकड़ा तंदूर", 280),
      d("प्रॉन्स तंदूर", "Prawns Tandoor", "प्रॉन्स तंदूर", 400),
      d("पापलेट तंदूर", "Paplet (Pomfret) Tandoor", "पापलेट तंदूर", 450),
      d("बांगडा तंदूर", "Bangda Tandoor", "बांगडा तंदूर", 150),
      d("सुरमई रवा / तवा फ्राय", "Surmai Rava / Tava Fry", "सुरमई रवा / तवा फ्राई", 300, 350),
      d("फिश प्लेटर", "Fish Platter", "फिश प्लेटर", 2500),
    ],
  },
  {
    id: "thali", group: "thali", veg: false, title: { mr: "थाळी", en: "Thalis", hi: "थाली" },
    dishes: [
      d("सुरमई थाळी", "Surmai Thali", "सुरमई थाली", 400),
      d("पापलेट थाळी", "Paplet (Pomfret) Thali", "पापलेट थाली", 450, 600),
      d("प्रॉन्स थाळी", "Prawns Thali", "प्रॉन्स थाली", 300),
      d("बांगडा थाळी", "Bangda Thali", "बांगडा थाली", 300),
      d("चिलापी स्पेशल थाळी", "Chilapi Special Thali", "चिलापी स्पेशल थाली", 300),
      d("खेकडा थाळी", "Crab Thali", "केकड़ा थाली", 250),
      d("रहू थाळी", "Rohu Thali", "रोहू थाली", 250),
      d("चिलापी थाळी", "Chilapi Thali", "चिलापी थाली", 200),
      d("चिकन थाळी", "Chicken Thali", "चिकन थाली", 220),
    ],
  },
  {
    id: "chicken-starter", group: "chicken", veg: false, title: { mr: "चिकन स्टार्टर", en: "Chicken Starters", hi: "चिकन स्टार्टर" },
    dishes: [
      d("चिकन तंदूर", "Chicken Tandoor", "चिकन तंदूर", 600, 350),
      d("चिकन तंगडी कबाब", "Chicken Tangdi Kabab", "चिकन तंगड़ी कबाब", 400),
      d("चिकन टिक्का", "Chicken Tikka", "चिकन टिक्का", 300),
      d("चिकन पहाडी कबाब", "Chicken Pahadi Kabab", "चिकन पहाड़ी कबाब", 350),
      d("चिकन बंजारा कबाब", "Chicken Banjara Kabab", "चिकन बंजारा कबाब", 350),
      d("चिकन खिमा", "Chicken Kheema", "चिकन कीमा", 150),
    ],
  },
  {
    id: "chicken-main", group: "chicken", veg: false, title: { mr: "चिकन मेन कोर्स", en: "Chicken Main Course", hi: "चिकन मेन कोर्स" },
    dishes: [
      d("चिकन मसाला", "Chicken Masala", "चिकन मसाला", 200),
      d("बटर चिकन", "Butter Chicken", "बटर चिकन", 250),
      d("मुर्ग मुसल्लम", "Murgh Musallam", "मुर्ग मुसल्लम", 800, 450),
      d("चिकन टिक्का मसाला", "Chicken Tikka Masala", "चिकन टिक्का मसाला", 280),
      d("चिकन मालवणी हंडी", "Chicken Malvani Handi", "चिकन मालवणी हांडी", 750, 800),
      d("चिकन हंडी", "Chicken Handi", "चिकन हांडी", 600, 350),
      d("चिकन फ्राय", "Chicken Fry", "चिकन फ्राई", 170),
      d("चिकन कढाई", "Chicken Kadhai", "चिकन कड़ाही", 270),
    ],
  },
  {
    id: "fast-food", group: "chicken", veg: false, title: { mr: "फास्ट फूड", en: "Fast Food", hi: "फास्ट फूड" },
    dishes: [
      d("चिकन लॉलीपॉप ग्रेव्ही / ड्राय", "Chicken Lollipop Gravy / Dry", "चिकन लॉलीपॉप ग्रेवी / ड्राई", 320, 300),
      d("चिकन चिल्ली", "Chicken Chilli", "चिकन चिल्ली", 300),
      d("चिकन क्रिस्पी", "Chicken Crispy", "चिकन क्रिस्पी", 300),
      d("चिकन ६५", "Chicken 65", "चिकन ६५", 200),
      d("चिकन शाही रोल", "Chicken Shahi Roll", "चिकन शाही रोल", 40),
    ],
  },
  {
    id: "biryani", group: "rice", veg: false, title: { mr: "बिर्याणी", en: "Biryani", hi: "बिरयानी" },
    dishes: [
      d("चिकन बिर्याणी", "Chicken Biryani", "चिकन बिरयानी", 250),
      d("चिकन फ्राईड राईस", "Chicken Fried Rice", "चिकन फ्राइड राइस", 160),
    ],
  },
  {
    id: "rice", group: "rice", veg: true, title: { mr: "राईस", en: "Rice", hi: "राइस" },
    dishes: [
      d("जिरा राईस", "Jeera Rice", "जीरा राइस", 140, 80),
      d("मसाला राईस", "Masala Rice", "मसाला राइस", 160),
      d("प्लेन राईस", "Plain Rice", "प्लेन राइस", 120, 70),
    ],
  },
  {
    id: "veg", group: "veg", veg: true, title: { mr: "व्हेज डिश", en: "Veg Dishes", hi: "वेज डिश" },
    dishes: [
      d("व्हेज शाही दरबार स्पेशल", "Veg Shahi Darbar Special", "वेज शाही दरबार स्पेशल", 350),
      d("पनीर मसाला", "Paneer Masala", "पनीर मसाला", 240),
      d("पनीर टिक्का मसाला", "Paneer Tikka Masala", "पनीर टिक्का मसाला", 340),
      d("पनीर बटर मसाला", "Paneer Butter Masala", "पनीर बटर मसाला", 300),
      d("मिक्स व्हेज", "Mix Veg", "मिक्स वेज", 190),
      d("व्हेज कोल्हापुरी", "Veg Kolhapuri", "वेज कोल्हापुरी", 200),
      d("काजू मसाला", "Kaju Masala", "काजू मसाला", 280),
      d("काजू पनीर", "Kaju Paneer", "काजू पनीर", 300),
      d("दाल फ्राय", "Dal Fry", "दाल फ्राई", 120),
      d("दाल तडका", "Dal Tadka", "दाल तड़का", 140),
    ],
  },
  {
    id: "roti", group: "roti", veg: true, title: { mr: "रोटी", en: "Breads", hi: "रोटी" },
    dishes: [
      d("तंदूर रोटी", "Tandoor Roti", "तंदूर रोटी", 20),
      d("बटर रोटी", "Butter Roti", "बटर रोटी", 25),
      d("बटर नान", "Butter Naan", "बटर नान", 50),
      d("चीज गार्लिक नान", "Cheese Garlic Naan", "चीज़ गार्लिक नान", 60),
      d("लच्छा पराठा", "Lachha Paratha", "लच्छा पराठा", 30),
      d("चपाती", "Chapati", "चपाती", 25),
      d("ज्वारी भाकरी", "Jowar Bhakri", "ज्वार भाकरी", 25),
      d("बाजरी भाकरी", "Bajra Bhakri", "बाजरा भाकरी", 25),
    ],
  },
];

type RawHotel = {
  phones: readonly { readonly name: string; readonly number: string }[];
  addressMr: string; addressHi: string; addressEn: string;
  pin: string; mapUrl: string; mapQuery: string; ownerMr: string; ownerEn: string;
  hours: { open: number; close: number } | null;
};
const facts = (r: RawHotel) => ({
  phones: r.phones.map((p) => {
    const [mr, en] = p.name.split("|");
    return { number: p.number, name: mr ? { mr, en: en ?? mr, hi: mr } : null };
  }),
  address: { mr: r.addressMr, en: r.addressEn, hi: r.addressHi },
  pin: r.pin,
  mapUrl: r.mapUrl,
  mapQuery: r.mapQuery,
  owner: r.ownerMr ? { mr: r.ownerMr, en: r.ownerEn, hi: r.ownerMr } : null,
  hours: r.hours,
});

export const HOTELS: Hotel[] = [
  {
    slug: "shahi-darbar",
    name: { mr: "हॉटेल शाही दरबार", en: "Hotel Shahi Darbar", hi: "होटल शाही दरबार" },
    place: { mr: "टेंभुर्णी", en: "Tembhurni", hi: "टेंभुर्णी" },
    tagline: { mr: "विश्वास हीच परंपरा..!", en: "Trust is our tradition", hi: "विश्वास ही परंपरा..!" },
    intro: {
      mr: "गरम तव्यावरचे मासे, झणझणीत रस्सा आणि फिश थाळी. शिवाय तंदूर, चिकन आणि व्हेजही.",
      en: "Fish straight off the tava, spicy rassa and full fish thalis. Tandoor, chicken and veg dishes too.",
      hi: "गरम तवे की मछली, तीखा रस्सा और फिश थाली। साथ में तंदूर, चिकन और वेज भी।",
    },
    ...facts(PLACEHOLDERS.HOTELS.SHAHI_DARBAR),
    image: "/media/hotels/shahi-fish-thali.webp",
    menu: SHAHI_MENU,
  },
  {
    slug: "surmai-vita",
    name: { mr: "हॉटेल सुरमई", en: "Hotel Surmai", hi: "होटल सुरमई" },
    place: { mr: "विटा", en: "Vita", hi: "विटा" },
    tagline: {
      mr: "डोकं शांत करायचं असेल, तर हॉटेल सुरमईला यायला लागतंय!",
      en: "Need to clear your head? You need Hotel Surmai.",
      hi: "दिमाग शांत करना है, तो होटल सुरमई आना ही पड़ेगा!",
    },
    intro: {
      mr: "दिवसभराची धावपळ संपली, की संध्याकाळ सुरमईच्या नावावर.",
      en: "When the day's rush is over, the evening belongs to Surmai.",
      hi: "दिनभर की भागदौड़ के बाद, शाम सुरमई के नाम।",
    },
    ...facts(PLACEHOLDERS.HOTELS.SURMAI_VITA),
    image: "/media/hero/surmai-large.webp",
    menu: [],
  },
];

export const getHotel = (slug: string) => HOTELS.find((h) => h.slug === slug);
