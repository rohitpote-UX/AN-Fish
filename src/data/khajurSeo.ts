import type { KhajurProduct, KhajurSettings } from "@/lib/khajur";

/**
 * Search text for the dates (khajur) page. Product names, prices and delivery charge always come from
 * the admin panel; the variety notes are general knowledge about dates, not claims about our stock.
 * Payment method is deliberately not mentioned here: the shop itself shows it.
 */
type Lang = "mr" | "en" | "hi";
export const khajurLang = (locale: string): Lang => (locale === "en" ? "en" : locale === "hi" ? "hi" : "mr");

export const KHAJUR_META: Record<Lang, { title: string; description: string; crumb: string }> = {
  mr: {
    title: "खजूर ऑनलाइन खरेदी करा — आजचे दर व घरपोच डिलिव्हरी",
    description: "खजूर ऑनलाइन मागवा (Khajur online). प्रत्येक खजुराचा आजचा दर, वजन व उपलब्धता पहा आणि घरपोच मिळवा. ए एन फिश वर्ल्ड, कराड.",
    crumb: "खजूर",
  },
  en: {
    title: "Buy Dates (Khajur) Online — Today's Price & Home Delivery",
    description: "Buy dates (khajur) online from AN Fish World, Karad, Maharashtra. See today's price, pack size and availability, then get them delivered to your home.",
    crumb: "Dates (Khajur)",
  },
  hi: {
    title: "खजूर ऑनलाइन खरीदें — आज के रेट व होम डिलीवरी",
    description: "खजूर ऑनलाइन मंगवाएं (Khajur online). हर खजूर का आज का रेट, वज़न व उपलब्धता देखें और घर पर पाएं। ए एन फिश वर्ल्ड, कराड।",
    crumb: "खजूर",
  },
};

export const KHAJUR_TEXT: Record<Lang, { guide: string; varieties: { name: string; text: string }[]; faq: string }> = {
  mr: {
    guide: "कोणता खजूर घ्यावा?",
    varieties: [
      { name: "अजवा (Ajwa)", text: "गडद, जवळजवळ काळा, मऊ आणि कमी गोड. मदिनेचा प्रसिद्ध खजूर." },
      { name: "मेडजूल (Medjool)", text: "मोठा, रसाळ आणि कॅरॅमलसारखी गोड चव. नुसता खायला किंवा सुकामेवा भरून छान लागतो." },
      { name: "सफावी (Safawi)", text: "लांबट, गडद रंगाचा, मऊ आणि मध्यम गोड. रोज खाण्यासाठी सोपा." },
    ],
    faq: "खजुराबद्दल नेहमीचे प्रश्न",
  },
  en: {
    guide: "Which dates should you pick?",
    varieties: [
      { name: "Ajwa", text: "Dark, almost black, soft and only mildly sweet. The well-known date of Madinah." },
      { name: "Medjool", text: "Large and juicy with a caramel-like sweetness. Good on its own or stuffed with nuts." },
      { name: "Safawi", text: "Long, dark and soft with a medium sweetness. An easy everyday date." },
    ],
    faq: "Questions about our dates",
  },
  hi: {
    guide: "कौन सा खजूर लें?",
    varieties: [
      { name: "अजवा (Ajwa)", text: "गहरा, लगभग काला, नरम और कम मीठा। मदीना का मशहूर खजूर।" },
      { name: "मेडजूल (Medjool)", text: "बड़ा, रसीला और कैरेमल जैसी मिठास। सादा या मेवे भरकर खाने में बढ़िया।" },
      { name: "सफावी (Safawi)", text: "लंबा, गहरे रंग का, नरम और मध्यम मीठा। रोज़ खाने के लिए आसान।" },
    ],
    faq: "खजूर के बारे में आम सवाल",
  },
};

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export function khajurFaqs(lang: Lang, products: KhajurProduct[], s: KhajurSettings): { q: string; a: string }[] {
  const t = (mr: string, en: string, hi: string) => (lang === "en" ? en : lang === "hi" ? hi : mr);
  const list = products.slice(0, 8).map((p) => `${lang === "en" ? p.nameEn : p.nameMr} (${p.unit}) ${inr(p.price)}`).join(", ");
  const free = s.freeAbove !== null && s.deliveryCharge > 0
    ? t(` ${inr(s.freeAbove)} किंवा जास्त ऑर्डरवर डिलिव्हरी मोफत.`, ` Delivery is free on orders of ${inr(s.freeAbove)} or more.`, ` ${inr(s.freeAbove)} या ज़्यादा के ऑर्डर पर डिलीवरी मुफ़्त।`)
    : "";
  return [
    ...(list ? [{
      q: t("आज खजुराचा दर काय आहे?", "What is the price of dates today?", "आज खजूर का रेट क्या है?"),
      a: t(`आजचे दर: ${list}.`, `Today's prices: ${list}.`, `आज के रेट: ${list}।`),
    }] : []),
    {
      q: t("खजूर ऑनलाइन कसे मागवायचे?", "How do I order dates online?", "खजूर ऑनलाइन कैसे मंगवाएं?"),
      a: t("या पानावर खजूर निवडा, बास्केटमध्ये टाका, तुमचं नाव, मोबाईल आणि पत्ता भरा. खजूर घरपोच मिळतील.", "Pick your dates on this page, add them to the basket and fill in your name, mobile number and address. We deliver them to your home.", "इस पेज पर खजूर चुनें, बास्केट में डालें, अपना नाम, मोबाइल और पता भरें। खजूर घर पर मिल जाएंगे।"),
    },
    {
      q: t("डिलिव्हरीचा खर्च किती?", "How much is delivery?", "डिलीवरी का खर्च कितना है?"),
      a: (s.deliveryCharge > 0
        ? t(`डिलिव्हरी चार्ज ${inr(s.deliveryCharge)} आहे.`, `Delivery costs ${inr(s.deliveryCharge)}.`, `डिलीवरी चार्ज ${inr(s.deliveryCharge)} है।`)
        : t("सध्या डिलिव्हरी मोफत आहे.", "Delivery is free at the moment.", "अभी डिलीवरी मुफ़्त है।")) + free,
    },
    {
      q: t("खजूर घरी कसे साठवावेत?", "How should I store dates at home?", "खजूर घर पर कैसे रखें?"),
      a: t("हवाबंद डब्यात, थंड आणि कोरड्या जागी ठेवा. जास्त दिवस ठेवायचे असतील तर फ्रिजमध्ये ठेवा.", "Keep them in an airtight box in a cool, dry place. Refrigerate them if you want to keep them longer.", "एयरटाइट डिब्बे में, ठंडी और सूखी जगह रखें। ज़्यादा दिन रखने हों तो फ्रिज में रखें।"),
    },
  ];
}
