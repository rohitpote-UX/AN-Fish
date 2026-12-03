/**
 * Answer pages (AEO / GEO): each page answers one real customer question directly,
 * in Marathi and English. Facts come ONLY from placeholders / branches / species data —
 * never add claims, awards, ratings or locations that are not real.
 * Hindi visitors see the Marathi text (same as the rest of the site).
 */
import type { Branch } from "@/types";

export type T = { mr: string; en: string };
export type AeoSection = { h: T; p?: T[]; bullets?: T[] };
export type AeoPage = {
  slug: string;
  /** browser title (without brand suffix) */
  title: T;
  /** meta description, ~150 chars */
  description: T;
  h1: T;
  /** the 2–3 sentence direct answer shown first (what AI engines quote) */
  answer: T;
  sections: AeoSection[];
  faqs: { q: T; a: T }[];
  /** which stores to list on the page */
  stores?: (b: Branch) => boolean;
  showSpecies?: boolean;
  showFounder?: boolean;
};

const inDistrict = (d: string) => (b: Branch) => b.type !== "port" && (b.districtEn ?? "").startsWith(d);
const isKarad = (b: Branch) => b.type !== "port" && /karad|undale/i.test(b.slug);

const WHY: AeoSection = {
  h: { mr: "ए एन फिश वर्ल्डची मासोळी वेगळी का आहे?", en: "What makes AN Fish World different?" },
  bullets: [
    { mr: "समुद्री मासे रत्नागिरी व मालवण बंदरांवरून पहाटेच्या लिलावातून थेट निवडले जातात.", en: "Sea fish is picked directly at the early-morning harbour auctions in Ratnagiri and Malvan." },
    { mr: "प्रवासात व दुकानात मासोळी ०°C ते २°C लिक्विड आईस स्लरीमध्ये ठेवली जाते.", en: "Fish is kept in 0°C–2°C liquid ice slurry on the way and at the counter." },
    { mr: "१००% फॉर्मेलिन व केमिकलमुक्त मासोळी — हीच आमची पहिली अट.", en: "100% formalin-free and chemical-free fish is our first rule." },
    { mr: "तुम्हाला हवी तशी स्वच्छ कटिंग — अख्खा, साफ केलेला, करी कट किंवा फिले.", en: "Cleaned and cut the way you want — whole, cleaned, curry cut or fillet." },
    { mr: "आजचे दर वेबसाइटवर रोज दिसतात; WhatsApp वर थेट ऑर्डर.", en: "Today's rates are shown on the website every day; order directly on WhatsApp." },
  ],
};

export const AEO_PAGES: AeoPage[] = [
  {
    slug: "best-fish-shop-in-karad",
    title: { mr: "कराडमधील उत्तम फिश सेंटर — ताजे मासे कुठे मिळतात?", en: "Best Fish Shop in Karad — Where to Buy Fresh Fish" },
    description: {
      mr: "कराडमध्ये ताजे मासे कुठे मिळतात? ए एन फिश वर्ल्ड — कराडचे फिश सेंटर: रत्नागिरी-मालवणहून थेट आवक, ०–२°C थंड, फॉर्मेलिनमुक्त, घरपोच डिलिव्हरी.",
      en: "Looking for the best fish shop in Karad? AN Fish World sells harbour-fresh fish from Ratnagiri & Malvan, kept at 0–2°C, formalin-free, with home delivery.",
    },
    h1: { mr: "कराडमधील उत्तम फिश सेंटर: ए एन फिश वर्ल्ड", en: "Best fish shop in Karad: AN Fish World" },
    answer: {
      mr: "कराडमध्ये ताजे मासे घेण्यासाठी ए एन फिश वर्ल्ड हे कराडकरांचे लाडके फिश सेंटर आहे. पापलेट, सुरमई, रावस, कोळंबी, बांगडा, रोहू यांसारखी मासोळी रत्नागिरी व मालवण बंदरांवरून थेट येते, ०–२°C थंड ठेवली जाते आणि कराड शहरात घरपोच मिळते.",
      en: "AN Fish World is a Karad-based fresh fish shop loved by local families. Pomfret, Surmai, Rawas, prawns, mackerel and Rohu arrive directly from Ratnagiri and Malvan harbours, are kept at 0–2°C, and are delivered to homes across Karad.",
    },
    sections: [
      WHY,
      {
        h: { mr: "कराडमध्ये दुकानाची वेळ", en: "Shop timings in Karad" },
        p: [{ mr: "दालने दररोज सकाळी व संध्याकाळी उघडी असतात. प्रत्येक दालनाची नेमकी वेळ खालील यादीत दिली आहे.", en: "Stores open every day, morning and evening. Each store's exact timing is in the list below." }],
      },
    ],
    faqs: [
      { q: { mr: "कराडमध्ये ताजे मासे कुठे मिळतात?", en: "Where can I buy fresh fish in Karad?" }, a: { mr: "ए एन फिश वर्ल्डच्या कराडमधील दालनांमध्ये — मुख्य दालन, कोल्हापूर नाका व उंडाळे. WhatsApp वर ऑर्डर करून घरपोचही मागवता येते.", en: "At AN Fish World's Karad stores — the main store, Kolhapur Naka and Undale. You can also order on WhatsApp for home delivery." } },
      { q: { mr: "मासे फॉर्मेलिनमुक्त आहेत का?", en: "Is the fish formalin-free?" }, a: { mr: "होय. मासोळी फक्त बर्फ व ०–२°C थंडीने ताजी ठेवली जाते; कोणतेही केमिकल किंवा फॉर्मेलिन वापरले जात नाही.", en: "Yes. Fish is kept fresh only with ice at 0–2°C; no chemicals or formalin are used." } },
      { q: { mr: "आजचे माशांचे दर कसे समजतील?", en: "How do I know today's fish prices?" }, a: { mr: "वेबसाइटवरील «आजची ताजी आवक» पानावर रोजचे दर दिसतात, किंवा WhatsApp वर विचारा.", en: "Today's rates are on the website's “Today's Catch” page, or ask on WhatsApp." } },
    ],
    stores: isKarad,
    showSpecies: true,
  },
  {
    slug: "fresh-fish-home-delivery-karad",
    title: { mr: "कराडमध्ये मासे घरपोच डिलिव्हरी — ताजे मासे ऑनलाइन", en: "Fresh Fish Home Delivery in Karad" },
    description: {
      mr: "कराडमध्ये ताजे मासे घरपोच हवेत? ए एन फिश वर्ल्ड कराड शहर व १५ किमी परिसरात ३०–४५ मिनिटांत डिलिव्हरी करते. WhatsApp वर ऑर्डर करा.",
      en: "Fresh fish home delivery in Karad: AN Fish World delivers across Karad city and nearby 15 km in about 30–45 minutes. Order on WhatsApp.",
    },
    h1: { mr: "कराडमध्ये ताजे मासे घरपोच", en: "Fresh fish home delivery in Karad" },
    answer: {
      mr: "हो — ए एन फिश वर्ल्ड कराड शहर व लगतच्या सुमारे १५ किमी परिसरात ताजे मासे घरपोच देते. ऑर्डरनंतर साधारण ३०–४५ मिनिटांत, तुम्हाला हव्या त्या कटिंगसह स्वच्छ मासोळी घरी पोहोचते. ऑर्डर WhatsApp वर किंवा वेबसाइटवरून करता येते.",
      en: "Yes — AN Fish World delivers fresh fish across Karad city and roughly 15 km around it. After you order, cleaned fish cut the way you want usually reaches you in about 30–45 minutes. Order on WhatsApp or through the website.",
    },
    sections: [
      {
        h: { mr: "डिलिव्हरी कशी मागवायची?", en: "How to order delivery" },
        bullets: [
          { mr: "वेबसाइटवर आजची आवक व दर पहा.", en: "Check today's catch and rates on the website." },
          { mr: "मासा, वजन व कटिंग (अख्खा / साफ / करी कट / फिले) निवडा.", en: "Choose the fish, weight and cut (whole / cleaned / curry cut / fillet)." },
          { mr: "WhatsApp वर ऑर्डर पाठवा — आम्ही ऑर्डर कन्फर्म करतो.", en: "Send the order on WhatsApp — we confirm it with you." },
        ],
      },
      {
        h: { mr: "डिलिव्हरीच्या वेळा", en: "Delivery slots" },
        p: [{ mr: "सकाळची आवक: ८:३० ते ११:३० · संध्याकाळची आवक: ५:०० ते ७:३०.", en: "Morning: 8:30–11:30 AM · Evening: 5:00–7:30 PM." }],
      },
      WHY,
    ],
    faqs: [
      { q: { mr: "कराडमध्ये मासे घरपोच मिळतात का?", en: "Do you deliver fish at home in Karad?" }, a: { mr: "होय, कराड शहर व लगतच्या सुमारे १५ किमी परिसरात घरपोच डिलिव्हरी मिळते.", en: "Yes, across Karad city and about 15 km around it." } },
      { q: { mr: "डिलिव्हरीला किती वेळ लागतो?", en: "How long does delivery take?" }, a: { mr: "साधारण ३०–४५ मिनिटे, ठिकाण व वेळेनुसार.", en: "Usually 30–45 minutes, depending on location and time." } },
      { q: { mr: "मासे साफ करून व कापून मिळतात का?", en: "Is the fish cleaned and cut?" }, a: { mr: "होय, तुम्ही सांगाल तसे — अख्खा, साफ केलेला, करी कट किंवा फिले.", en: "Yes, the way you ask — whole, cleaned, curry cut or fillet." } },
    ],
    stores: isKarad,
  },
  {
    slug: "an-fish-world",
    title: { mr: "ए एन फिश वर्ल्ड — अधिकृत माहिती", en: "AN Fish World — Official Brand Information" },
    description: {
      mr: "ए एन फिश वर्ल्ड (AN Fish World) बद्दल अधिकृत माहिती: संस्थापक, सुरुवात, दालने, संपर्क, वेबसाइट व सोशल मीडिया.",
      en: "Official information about AN Fish World: founder, history, stores, contact details, website and social profiles.",
    },
    h1: { mr: "ए एन फिश वर्ल्ड — अधिकृत ब्रँड माहिती", en: "AN Fish World — official brand information" },
    answer: {
      mr: "ए एन फिश वर्ल्ड (AN Fish World) हा कराड, महाराष्ट्र येथील ताज्या मासोळीचा ब्रँड आहे. संस्थापक अमीर नदाफ यांनी २०१८ मध्ये याची सुरुवात केली. सातारा, सांगली, कोल्हापूर, पुणे व सोलापूर जिल्ह्यांत दालने असून रत्नागिरी व मालवण बंदरांवरून मासोळी थेट येते. ब्रीदवाक्य: «मासे खावा आणि खुश राहा!»",
      en: "AN Fish World is a fresh fish brand from Karad, Maharashtra, started in 2018 by founder Ameer Nadaf. It has stores across Satara, Sangli, Kolhapur, Pune and Solapur districts and sources sea fish directly from Ratnagiri and Malvan harbours. Tagline: “मासे खावा आणि खुश राहा!” (Eat fish, stay happy!)",
    },
    sections: [
      {
        h: { mr: "मुख्य माहिती", en: "Key facts" },
        bullets: [
          { mr: "नाव: ए एन फिश वर्ल्ड (AN Fish World)", en: "Name: AN Fish World (ए एन फिश वर्ल्ड)" },
          { mr: "संस्थापक व मालक: अमीर नदाफ", en: "Founder & owner: Ameer Nadaf" },
          { mr: "सुरुवात: २०१८, कराड", en: "Started: 2018, Karad" },
          { mr: "मुख्य ठिकाण: कराड, जि. सातारा, महाराष्ट्र", en: "Headquarters: Karad, Satara District, Maharashtra" },
          { mr: "वेबसाइट: anfishworld.com", en: "Website: anfishworld.com" },
          { mr: "Instagram: @an.fishworld · YouTube: @anfishworld", en: "Instagram: @an.fishworld · YouTube: @anfishworld" },
        ],
      },
      {
        h: { mr: "काय मिळते?", en: "What we sell" },
        p: [{ mr: "समुद्री मासे (पापलेट, सुरमई, रावस, बांगडा, जिताडा), नदीचे मासे (रोहू, कटला), कोळंबी व जिवंत खेकडे — घरगुती ग्राहक, हॉटेल्स व व्यवसायांसाठी. सोबत प्रीमियम खजूर घरपोच.", en: "Sea fish (Pomfret, Surmai, Rawas, mackerel, seabass), river fish (Rohu, Catla), prawns and live crabs — for homes, hotels and businesses. Premium dates (khajur) with home delivery too." }],
      },
      WHY,
    ],
    faqs: [
      { q: { mr: "ए एन फिश वर्ल्डचे मालक कोण आहेत?", en: "Who owns AN Fish World?" }, a: { mr: "ए एन फिश वर्ल्डचे संस्थापक व मालक अमीर नदाफ आहेत.", en: "AN Fish World is founded and owned by Ameer Nadaf." } },
      { q: { mr: "ए एन फिश वर्ल्ड कुठे आहे?", en: "Where is AN Fish World located?" }, a: { mr: "मुख्य केंद्र कराड (जि. सातारा) येथे आहे; सातारा, सांगली, कोल्हापूर, पुणे व सोलापूर जिल्ह्यांत दालने आहेत.", en: "The main centre is in Karad (Satara district), with stores in Satara, Sangli, Kolhapur, Pune and Solapur districts." } },
      { q: { mr: "ए एन फिश वर्ल्डची सुरुवात कधी झाली?", en: "When was AN Fish World started?" }, a: { mr: "२०१८ मध्ये कराडमध्ये.", en: "In 2018, in Karad." } },
    ],
    showFounder: true,
  },
  {
    slug: "fresh-seafood-maharashtra",
    title: { mr: "महाराष्ट्रातील उत्तम फिश सेंटर — ताजी मासोळी", en: "Fresh Seafood in Maharashtra — AN Fish World Stores" },
    description: {
      mr: "महाराष्ट्रात ताजी मासोळी कुठे मिळते? ए एन फिश वर्ल्डची दालने सातारा, सांगली, कोल्हापूर, पुणे व सोलापूर जिल्ह्यांत — रत्नागिरी व मालवणहून थेट आवक.",
      en: "Where to buy fresh seafood in Maharashtra: AN Fish World stores in Satara, Sangli, Kolhapur, Pune and Solapur districts, sourced from Ratnagiri & Malvan.",
    },
    h1: { mr: "महाराष्ट्रात ताजी मासोळी: ए एन फिश वर्ल्ड", en: "Fresh seafood in Maharashtra: AN Fish World" },
    answer: {
      mr: "ए एन फिश वर्ल्ड हा महाराष्ट्रातील ताज्या मासोळीचा ब्रँड आहे — सातारा, सांगली, कोल्हापूर, पुणे व सोलापूर जिल्ह्यांत दालने. समुद्री मासे कोकण किनाऱ्यावरील रत्नागिरी व मालवण बंदरांवरून थेट येतात आणि ०–२°C थंड ठेवून दालनांपर्यंत पोहोचतात.",
      en: "AN Fish World is a Maharashtra fresh fish brand with stores in Satara, Sangli, Kolhapur, Pune and Solapur districts. Sea fish comes straight from Ratnagiri and Malvan harbours on the Konkan coast and is kept at 0–2°C all the way to the store.",
    },
    sections: [WHY],
    faqs: [
      { q: { mr: "महाराष्ट्रात ए एन फिश वर्ल्डची दालने कुठे आहेत?", en: "Where are AN Fish World stores in Maharashtra?" }, a: { mr: "सातारा, सांगली, कोल्हापूर, पुणे व सोलापूर जिल्ह्यांत — संपूर्ण यादी खाली दिली आहे.", en: "In Satara, Sangli, Kolhapur, Pune and Solapur districts — the full list is below." } },
      { q: { mr: "समुद्री मासे कुठून येतात?", en: "Where does the sea fish come from?" }, a: { mr: "रत्नागिरी (मिरकरवाडा) व मालवण बंदरांवरील पहाटेच्या लिलावातून.", en: "From the early-morning auctions at Ratnagiri (Mirkarwada) and Malvan harbours." } },
    ],
    stores: (b) => b.type !== "port",
  },
  {
    slug: "fresh-fish-islampur",
    title: { mr: "इस्लामपूरमधील फिश सेंटर — ताजे मासे (ईश्वरपूर)", en: "Fresh Fish in Islampur (Ishwarpur) — AN Fish World" },
    description: {
      mr: "इस्लामपूर / ईश्वरपूरमध्ये ताजे मासे कुठे मिळतात? ए एन फिश वर्ल्ड इस्लामपूर दालन — पत्ता, वेळ, आजची आवक व WhatsApp ऑर्डर.",
      en: "Where to buy fresh fish in Islampur (Ishwarpur): AN Fish World Islampur store — address, timings, today's catch and WhatsApp ordering.",
    },
    h1: { mr: "इस्लामपूरमधील फिश सेंटर: ए एन फिश वर्ल्ड", en: "Fresh fish in Islampur: AN Fish World" },
    answer: {
      mr: "इस्लामपूर (ईश्वरपूर, जि. सांगली) मध्ये ए एन फिश वर्ल्डचे दालन आहे. इथे रत्नागिरी व मालवणहून आलेली ताजी समुद्री मासोळी, नदीचे मासे व कोळंबी मिळते — ०–२°C थंड व फॉर्मेलिनमुक्त. पत्ता व वेळ खाली दिली आहे.",
      en: "AN Fish World has a store in Islampur (Ishwarpur, Sangli district). It sells fresh sea fish from Ratnagiri and Malvan, river fish and prawns — kept at 0–2°C and formalin-free. Address and timings are below.",
    },
    sections: [WHY],
    faqs: [
      { q: { mr: "इस्लामपूरमध्ये ताजे मासे कुठे मिळतात?", en: "Where can I find fresh fish in Islampur?" }, a: { mr: "ए एन फिश वर्ल्डच्या इस्लामपूर दालनात — पत्ता व वेळ या पानावर आहे.", en: "At AN Fish World's Islampur store — address and timings are on this page." } },
    ],
    stores: (b) => b.slug === "ishwarpur-islampur",
    showSpecies: true,
  },
  {
    slug: "best-fish-shop-satara",
    title: { mr: "साताऱ्यातील उत्तम फिश सेंटर — ताजे मासे सातारा", en: "Best Fish Shop in Satara — Fresh Fish Stores" },
    description: {
      mr: "साताऱ्यात ताजे मासे कुठे मिळतात? सातारा जिल्ह्यातील ए एन फिश वर्ल्डची सर्व दालने — सातारा शहर, कराड, वाई, कोरेगाव, पाटण, वडूज, शिरवळ.",
      en: "Where to buy fresh fish in Satara: every AN Fish World store in Satara district — Satara city, Karad, Wai, Koregaon, Patan, Vaduj, Shirwal and more.",
    },
    h1: { mr: "साताऱ्यातील फिश सेंटर: ए एन फिश वर्ल्ड", en: "Fresh fish shops in Satara: AN Fish World" },
    answer: {
      mr: "सातारा जिल्ह्यात ए एन फिश वर्ल्डची सर्वाधिक दालने आहेत — सातारा शहरात (गुरुवार पेठ व बॉम्बे रेस्टॉरंट चौक) तसेच कराड, वाई, कोरेगाव, पाटण, वडूज, दहिवडी व शिरवळ येथे. सर्व दालनांत रत्नागिरी-मालवणहून आलेली ताजी, फॉर्मेलिनमुक्त मासोळी मिळते.",
      en: "Satara district has the most AN Fish World stores — in Satara city (Guruwar Peth and Bombay Restaurant Chowk) and in Karad, Wai, Koregaon, Patan, Vaduj, Dahiwadi and Shirwal. Every store sells fresh, formalin-free fish from Ratnagiri and Malvan.",
    },
    sections: [WHY],
    faqs: [
      { q: { mr: "सातारा शहरात ताजे मासे कुठे मिळतात?", en: "Where can I buy fresh fish in Satara city?" }, a: { mr: "ए एन फिश वर्ल्डच्या गुरुवार पेठ (भाजी मंडईजवळ) व बॉम्बे रेस्टॉरंट चौक दालनांत.", en: "At AN Fish World's Guruwar Peth (near the vegetable market) and Bombay Restaurant Chowk stores." } },
    ],
    stores: inDistrict("Satara"),
    showSpecies: true,
  },
  {
    slug: "best-fish-shop-sangli",
    title: { mr: "सांगलीतील उत्तम फिश सेंटर — ताजे मासे सांगली", en: "Best Fish Shop in Sangli — Fresh Fish Stores" },
    description: {
      mr: "सांगलीत ताजे मासे कुठे मिळतात? सांगली जिल्ह्यातील ए एन फिश वर्ल्डची दालने — सांगली (विश्रामबाग), मिरज, इस्लामपूर, विटा, पलूस, तासगाव.",
      en: "Where to buy fresh fish in Sangli: AN Fish World stores in Sangli district — Sangli (Vishrambag), Miraj, Islampur, Vita, Palus and Tasgaon.",
    },
    h1: { mr: "सांगलीतील फिश सेंटर: ए एन फिश वर्ल्ड", en: "Fresh fish shops in Sangli: AN Fish World" },
    answer: {
      mr: "सांगली जिल्ह्यात ए एन फिश वर्ल्डची दालने सांगली (विश्रामबाग), मिरज, इस्लामपूर, विटा, पलूस व तासगाव येथे आहेत. सर्व दालनांत ताजी समुद्री मासोळी, नदीचे मासे व कोळंबी ०–२°C थंड व फॉर्मेलिनमुक्त मिळते.",
      en: "In Sangli district, AN Fish World has stores in Sangli (Vishrambag), Miraj, Islampur, Vita, Palus and Tasgaon. Every store sells fresh sea fish, river fish and prawns kept at 0–2°C and formalin-free.",
    },
    sections: [WHY],
    faqs: [
      { q: { mr: "सांगली शहरात ताजे मासे कुठे मिळतात?", en: "Where can I buy fresh fish in Sangli city?" }, a: { mr: "ए एन फिश वर्ल्डच्या विश्रामबाग, सांगली दालनात.", en: "At AN Fish World's Vishrambag, Sangli store." } },
    ],
    stores: inDistrict("Sangli"),
    showSpecies: true,
  },
  {
    slug: "fish-varieties",
    title: { mr: "ए एन फिश वर्ल्डमध्ये कोणते मासे मिळतात? — माशांचे प्रकार", en: "Fish Varieties at AN Fish World — Surmai, Pomfret, Prawns & More" },
    description: {
      mr: "ए एन फिश वर्ल्डमध्ये मिळणारे मासे: पापलेट, सुरमई, रावस, टायगर कोळंबी, बांगडा, रोहू, कटला, जिताडा, जिवंत खेकडे — चव, उपयोग व आजचे दर.",
      en: "Fish available at AN Fish World: Pomfret, Surmai, Rawas, tiger prawns, mackerel, Rohu, Catla, seabass and live mud crabs — taste, best uses and today's rates.",
    },
    h1: { mr: "ए एन फिश वर्ल्डमध्ये मिळणारे मासे", en: "Fish varieties available at AN Fish World" },
    answer: {
      mr: "ए एन फिश वर्ल्डमध्ये समुद्री मासे (सिल्व्हर पापलेट, सुरमई, रावस, बांगडा, जिताडा), नदीचे मासे (रोहू, कटला), टायगर कोळंबी व जिवंत खेकडे मिळतात. उपलब्धता व दर रोज बदलतात — आजची आवक वेबसाइटवर पहा.",
      en: "AN Fish World sells sea fish (Silver Pomfret, Surmai, Rawas, mackerel, seabass), river fish (Rohu, Catla), tiger prawns and live mud crabs. Availability and prices change daily — check today's catch on the website.",
    },
    sections: [
      {
        h: { mr: "सुरमई कुठे मिळेल?", en: "Where can I buy fresh Surmai?" },
        p: [{ mr: "ताजी सुरमई (किंग सीर फिश) ए एन फिश वर्ल्डच्या दालनांत व कराडमध्ये घरपोच मिळते. सुरमई फ्राय व रश्श्यासाठी उत्तम; आपण सांगाल तशा तुकड्यांत (स्लाइस / करी कट) कापून मिळते.", en: "Fresh Surmai (King Seer fish) is available at AN Fish World stores and with home delivery in Karad. It is great for fry and curry, and is cut into slices or curry pieces as you ask." }],
      },
      WHY,
    ],
    faqs: [
      { q: { mr: "सुरमई मासे कुठे मिळतील?", en: "Where can I buy fresh Surmai fish?" }, a: { mr: "ए एन फिश वर्ल्डच्या सर्व दालनांत (आवक असेल त्या दिवशी) व कराडमध्ये घरपोच.", en: "At all AN Fish World stores (on days it arrives) and with home delivery in Karad." } },
      { q: { mr: "मासे रोज ताजे येतात का?", en: "Does fresh fish arrive every day?" }, a: { mr: "होय, रोजची आवक व दर वेबसाइटवरील «आजची ताजी आवक» पानावर दिसतात.", en: "Yes, the daily catch and rates are on the website's “Today's Catch” page." } },
    ],
    showSpecies: true,
  },
  {
    slug: "ameer-nadaf",
    title: { mr: "अमीर नदाफ — ए एन फिश वर्ल्डचे संस्थापक", en: "Ameer Nadaf — Founder of AN Fish World" },
    description: {
      mr: "अमीर नदाफ — कराडच्या ए एन फिश वर्ल्डचे संस्थापक व मालक. २०१८ पासून ताजी, फॉर्मेलिनमुक्त मासोळी कराड व महाराष्ट्रात.",
      en: "Ameer Nadaf is the founder and owner of AN Fish World, Karad — bringing fresh, formalin-free fish to Karad and Maharashtra since 2018.",
    },
    h1: { mr: "अमीर नदाफ — संस्थापक, ए एन फिश वर्ल्ड", en: "Ameer Nadaf — founder of AN Fish World" },
    answer: {
      mr: "अमीर नदाफ हे ए एन फिश वर्ल्डचे संस्थापक व मालक आहेत. २०१८ मध्ये कराडमध्ये ए एन फिश वर्ल्डची सुरुवात झाली — ग्राहकांना बंदरावरून थेट आलेली, फॉर्मेलिनमुक्त ताजी मासोळी देण्याच्या उद्देशाने.",
      en: "Ameer Nadaf is the founder and owner of AN Fish World. AN Fish World was started in Karad in 2018 by Ameer Nadaf, to give customers fresh, formalin-free fish brought straight from the harbour.",
    },
    sections: [
      {
        h: { mr: "ए एन फिश वर्ल्डमागचा विचार", en: "The idea behind AN Fish World" },
        p: [{ mr: "कराडसारख्या समुद्रापासून दूर असलेल्या शहरातही किनाऱ्यावर मिळते तशी ताजी मासोळी मिळावी — थेट बंदरावरून निवड, संपूर्ण प्रवासात ०–२°C थंडी आणि शून्य केमिकल. हाच विचार आजही प्रत्येक दालनात पाळला जातो.", en: "Even in Karad, far from the sea, families should get fish as fresh as on the coast — picked at the harbour, kept at 0–2°C the whole way, with zero chemicals. That idea is still followed at every store." }],
      },
    ],
    faqs: [
      { q: { mr: "ए एन फिश वर्ल्डचे संस्थापक कोण?", en: "Who founded AN Fish World?" }, a: { mr: "अमीर नदाफ.", en: "Ameer Nadaf." } },
    ],
    showFounder: true,
  },
  {
    slug: "why-choose-an-fish-world",
    title: { mr: "ए एन फिश वर्ल्डच का निवडावे? — ताजेपणाची हमी", en: "Why Choose AN Fish World? — Our Freshness Promise" },
    description: {
      mr: "ए एन फिश वर्ल्डच का? बंदरावरून थेट निवड, ०–२°C शीतसाखळी, १००% फॉर्मेलिनमुक्त, हवी तशी कटिंग, रोजचे दर आणि कराडमध्ये घरपोच डिलिव्हरी.",
      en: "Why customers choose AN Fish World: harbour-direct sourcing, 0–2°C cold chain, 100% formalin-free, custom cleaning, daily rates and home delivery in Karad.",
    },
    h1: { mr: "ए एन फिश वर्ल्डच का निवडावे?", en: "Why choose AN Fish World?" },
    answer: {
      mr: "कारण इथली मासोळी रत्नागिरी व मालवण बंदरांवरून थेट निवडलेली, संपूर्ण प्रवासात ०–२°C थंड ठेवलेली आणि १००% फॉर्मेलिनमुक्त असते. हवी तशी स्वच्छ कटिंग, रोजचे पारदर्शक दर आणि कराडमध्ये ३०–४५ मिनिटांत घरपोच डिलिव्हरी मिळते.",
      en: "Because the fish is picked directly at Ratnagiri and Malvan harbours, kept at 0–2°C the whole way and is 100% formalin-free. You also get cleaning and cutting your way, transparent daily rates and 30–45 minute home delivery in Karad.",
    },
    sections: [WHY],
    faqs: [
      { q: { mr: "ए एन फिश वर्ल्डमधील मासे ताजे कसे राहतात?", en: "How does AN Fish World keep fish fresh?" }, a: { mr: "पहाटे बंदरावर निवड, ०–२°C लिक्विड आईस स्लरीमध्ये वाहतूक व दुकानात साठवण — कोणतेही केमिकल नाही.", en: "Picked at the harbour at dawn, transported and stored in 0–2°C liquid ice slurry — no chemicals." } },
    ],
    showSpecies: true,
  },
];

export const AEO_SLUGS = AEO_PAGES.map((p) => p.slug);
