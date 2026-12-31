/**
 * AN Spices — ready-to-cook masala range (made & packed by AN Foods, Karad).
 * Every fact here (name, weight, MRP, ingredients, method, tips, FSSAI) is copied from the
 * owner-supplied packet labels ("AN Spices.pdf" + packet photos, Dec 2026). Don't add claims
 * that are not printed on the pack.
 */

export type Tri = { mr: string; en: string; hi: string };
export type MasalaKind = "curry" | "fry" | "biryani";
export type MasalaFor = "fish" | "prawns" | "crab" | "bombil";

export type Masala = {
  slug: string;
  name: Tri;
  /** Name exactly as printed on the pack front. */
  packName: string;
  kind: MasalaKind;
  forWhat: MasalaFor[];
  weight: string;
  mrp: number;
  /** Packet accent colour (from the label). */
  color: string;
  about: Tri;
  ingredients: IngredientKey[];
  steps: { mr: string[]; en: string[]; hi: string[] };
  tip?: Tri;
};

export const MASALA_MAKER = {
  name: "AN Foods",
  address: "Kolhapur Naka, NH4, Pune–Bangalore Road, Nehru Nagar, Karad, Maharashtra 415539",
  fssai: "11522083000055",
};

/** Promises printed on every pack. */
export const MASALA_BADGES: Tri[] = [
  { mr: "कोकमयुक्त", en: "With kokum", hi: "कोकम युक्त" },
  { mr: "प्रिझर्वेटिव्ह नाहीत", en: "No preservatives", hi: "कोई प्रिज़र्वेटिव नहीं" },
  { mr: "भेसळ नाही", en: "No adulteration", hi: "कोई मिलावट नहीं" },
  { mr: "शाकाहारी · रेडी टू कुक", en: "Veg · Ready to cook", hi: "शाकाहारी · रेडी टू कुक" },
];

const ING = {
  kokum: { mr: "कोकम", en: "Kokum", hi: "कोकम" },
  onion: { mr: "कांदा", en: "Onion", hi: "प्याज़" },
  garlic: { mr: "लसूण", en: "Garlic", hi: "लहसुन" },
  ginger: { mr: "आले", en: "Ginger", hi: "अदरक" },
  tomato: { mr: "टोमॅटो", en: "Tomato", hi: "टमाटर" },
  potato: { mr: "बटाटा पावडर", en: "Potato powder", hi: "आलू पाउडर" },
  cashew: { mr: "काजू", en: "Cashew", hi: "काजू" },
  coconutMilk: { mr: "नारळ दूध पावडर", en: "Coconut milk powder", hi: "नारियल दूध पाउडर" },
  coconut: { mr: "खोबरे पावडर", en: "Coconut powder", hi: "नारियल पाउडर" },
  chilli: { mr: "लाल तिखट", en: "Chilli powder", hi: "लाल मिर्च" },
  turmeric: { mr: "हळद", en: "Turmeric", hi: "हल्दी" },
  coriander: { mr: "धणे पावडर", en: "Coriander powder", hi: "धनिया पाउडर" },
  cumin: { mr: "जिरे", en: "Cumin", hi: "जीरा" },
  caraway: { mr: "शहाजिरे", en: "Caraway seeds", hi: "शाहजीरा" },
  carom: { mr: "ओवा", en: "Carom seeds", hi: "अजवाइन" },
  blackPepper: { mr: "काळी मिरी", en: "Black pepper", hi: "काली मिर्च" },
  sichuan: { mr: "तिरफळ", en: "Sichuan pepper", hi: "तिरफल" },
  cinnamon: { mr: "दालचिनी", en: "Cinnamon", hi: "दालचीनी" },
  cloves: { mr: "लवंग", en: "Cloves", hi: "लौंग" },
  blackCardamom: { mr: "मसाला वेलची", en: "Black cardamom", hi: "बड़ी इलायची" },
  greenCardamom: { mr: "हिरवी वेलची", en: "Green cardamom", hi: "हरी इलायची" },
  bayLeaf: { mr: "तमालपत्र", en: "Bay leaf", hi: "तेजपत्ता" },
  starAnise: { mr: "चक्रफूल", en: "Star anise", hi: "चक्र फूल" },
  stoneFlower: { mr: "दगडफूल", en: "Black stone flower", hi: "पत्थर फूल" },
  mace: { mr: "जायपत्री", en: "Mace", hi: "जावित्री" },
  saffron: { mr: "कोब्रा केशर", en: "Cobra saffron", hi: "कोबरा केसर" },
  mint: { mr: "पुदिना", en: "Mint leaves", hi: "पुदीना" },
  dryMango: { mr: "आमचूर", en: "Dry mango powder", hi: "अमचूर" },
  paprika: { mr: "पेप्रिका", en: "Paprika", hi: "पेपरिका" },
  herbs: { mr: "मिक्स हर्ब्स", en: "Mixed herbs", hi: "मिक्स हर्ब्स" },
  riceFlakes: { mr: "पोहे", en: "Rice flakes", hi: "पोहा" },
  riceFlour: { mr: "तांदळाचे पीठ", en: "Rice flour", hi: "चावल का आटा" },
  gramFlour: { mr: "बेसन", en: "Gram flour", hi: "बेसन" },
  foodColour: { mr: "खाद्य रंग", en: "Food colour", hi: "खाद्य रंग" },
  blackSalt: { mr: "काळे मीठ", en: "Black salt", hi: "काला नमक" },
  salt: { mr: "आयोडीनयुक्त मीठ", en: "Iodised salt", hi: "आयोडीन युक्त नमक" },
  ins635: { mr: "स्वादवर्धक (INS 635)", en: "Flavour enhancer (INS 635)", hi: "स्वाद वर्धक (INS 635)" },
  ins330: { mr: "आम्लता नियंत्रक (INS 330)", en: "Acidity regulator (INS 330)", hi: "अम्लता नियामक (INS 330)" },
} satisfies Record<string, Tri>;

export type IngredientKey = keyof typeof ING;
export const ingredientName = (k: IngredientKey, lang: string) =>
  lang === "en" ? ING[k].en : lang === "hi" ? ING[k].hi : ING[k].mr;

const COCONUT_TIP: Tri = {
  mr: "हवे असल्यास १०० ग्रॅम ओल्या नारळाचे वाटण किंवा नारळाचे दूध घाला.",
  en: "If you like, add 100 g fresh coconut paste or coconut milk.",
  hi: "ज़रूरत हो तो १०० ग्राम गीले नारियल का पेस्ट या नारियल का दूध डालें।",
};

const deva = (v: string | number) => String(v).replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]);

/** Standard curry method printed on the Kolhapuri / Malvani / Kokani Rassa packs. */
const currySteps = (name: Tri, fishG: number, waterMl: number, minutes: string) => ({
  mr: [
    `कढईत १/४ कप (६० मि.ली.) थंड तेल, ${name.mr} मसाल्याचे पूर्ण पाकीट आणि १/३ कप (८५ मि.ली.) पाणी एकत्र घ्या.`,
    "गॅस सुरू करून मध्यम आचेवर तेल सुटेपर्यंत परता.",
    `${deva(waterMl)} मि.ली. पाणी आणि ${deva(fishG)} ग्रॅम मासे घाला; मंद आचेवर ${deva(minutes)} मिनिटे शिजवा.`,
    "कोथिंबीर घालून गरमागरम वाढा.",
  ],
  en: [
    `In a kadhai, mix 1/4 cup (60 ml) cold oil, the full pack of ${name.en} and 1/3 cup (85 ml) water.`,
    "Turn on the gas and cook on medium flame until the oil separates.",
    `Add ${waterMl} ml water and ${fishG} g fish; simmer on low flame for ${minutes} minutes.`,
    "Garnish with fresh coriander and serve hot.",
  ],
  hi: [
    `कढ़ाई में १/४ कप (६० मि.ली.) ठंडा तेल, ${name.hi} का पूरा पैकेट और १/३ कप (८५ मि.ली.) पानी एक साथ मिलाएं।`,
    "गैस चालू कर मध्यम आंच पर तेल छूटने तक पकाएं।",
    `${deva(waterMl)} मि.ली. पानी और ${deva(fishG)} ग्राम मछली डालें; धीमी आंच पर ${deva(minutes)} मिनट पकाएं।`,
    "हरे धनिये से सजाकर गरमागरम परोसें।",
  ],
});

/** Standard paste-marinade fry method (Agri Koli / Kokani / Tawa Tandoori packs). */
const fryPasteSteps = (name: Tri, what: Tri) => ({
  mr: [
    `${name.mr} मसाल्याच्या पूर्ण पाकिटात थोडे पाणी घालून घट्ट पेस्ट करा.`,
    `७०० ग्रॅम ${what.mr} दोन्ही बाजूंनी पेस्ट नीट लावून १०–१५ मिनिटे ठेवा.`,
    "तव्यावर तेल गरम करून दोन्ही बाजूंनी खरपूस तळा आणि गरमागरम वाढा.",
  ],
  en: [
    `Mix the full pack of ${name.en} with a little water into a thick paste.`,
    `Coat 700 g ${what.en} well on both sides and rest for 10–15 minutes.`,
    "Heat oil on a tawa, fry both sides until crisp and serve hot.",
  ],
  hi: [
    `${name.hi} के पूरे पैकेट में थोड़ा पानी मिलाकर गाढ़ा पेस्ट बना लें।`,
    `७०० ग्राम ${what.hi} पर दोनों तरफ़ अच्छे से लगाकर १०–१५ मिनट रखें।`,
    "तवे पर तेल गरम कर दोनों तरफ़ से क्रिस्पी फ्राय करें और गरमागरम परोसें।",
  ],
});

const N = {
  kolhapuri: { mr: "कोल्हापुरी फिश करी मिक्स", en: "Kolhapuri Fish Curry Mix", hi: "कोल्हापुरी फिश करी मिक्स" },
  malvani: { mr: "मालवणी फिश करी मिक्स", en: "Malvani Fish Curry Mix", hi: "मालवणी फिश करी मिक्स" },
  agri: { mr: "आगरी कोळी फिश फ्राय मिक्स", en: "Agri Koli Fish Fry Mix", hi: "आगरी कोली फिश फ्राय मिक्स" },
  kokaniFry: { mr: "कोकणी फ्राय मिक्स", en: "Kokani Fry Mix", hi: "कोकणी फ्राय मिक्स" },
  rassa: { mr: "कोकणी रस्सा मिक्स", en: "Kokani Rassa Mix", hi: "कोकणी रस्सा मिक्स" },
  tandoori: { mr: "तवा तंदुरी फ्राय मिक्स", en: "Tawa Tandoori Fry Mix", hi: "तवा तंदूरी फ्राय मिक्स" },
} satisfies Record<string, Tri>;

const FISH: Tri = { mr: "मासे", en: "fish", hi: "मछली" };
const FISH_PRAWNS: Tri = { mr: "मासे / कोळंबी", en: "fish or prawns", hi: "मछली / प्रॉन्स" };

export const MASALAS: Masala[] = [
  {
    slug: "kolhapuri-fish-curry",
    name: N.kolhapuri,
    packName: "Kolhapuri Fish Curry Mix",
    kind: "curry",
    forWhat: ["fish"],
    weight: "50g",
    mrp: 50,
    color: "#5E6B2F",
    about: {
      mr: "झणझणीत कोल्हापुरी चवीचा मासळीचा रस्सा — दगडफूल, मसाला वेलची आणि काजूच्या दाटपणासह. एका पाकिटात ५०० ग्रॅम माशांचे कालवण.",
      en: "A fiery Kolhapuri-style fish curry with black stone flower, black cardamom and a cashew-rich body. One pack makes curry for 500 g fish.",
      hi: "तीखी कोल्हापुरी फिश करी — पत्थर फूल, बड़ी इलायची और काजू के गाढ़ेपन के साथ। एक पैकेट में ५०० ग्राम मछली की करी।",
    },
    ingredients: ["kokum", "onion", "garlic", "cashew", "chilli", "turmeric", "riceFlakes", "ins635", "cumin", "caraway", "cinnamon", "blackCardamom", "blackPepper", "cloves", "bayLeaf", "stoneFlower", "salt"],
    steps: currySteps(N.kolhapuri, 500, 400, "5–10"),
    tip: COCONUT_TIP,
  },
  {
    slug: "malvani-fish-curry",
    name: N.malvani,
    packName: "Malvani Fish Curry Mix",
    kind: "curry",
    forWhat: ["fish"],
    weight: "50g",
    mrp: 50,
    color: "#E2333A",
    about: {
      mr: "नारळाच्या दुधाची मऊ चव, तिरफळ आणि कोकमचा आंबटपणा — अस्सल मालवणी कालवण घरच्या घरी. ५०० ग्रॅम माशांसाठी.",
      en: "Coconut-milk richness with tirphal (Sichuan pepper) and kokum tang — a true Malvani fish curry at home. For 500 g fish.",
      hi: "नारियल दूध की मुलायम चव, तिरफल और कोकम की खटास — असली मालवणी फिश करी घर पर। ५०० ग्राम मछली के लिए।",
    },
    ingredients: ["kokum", "coconutMilk", "cashew", "onion", "tomato", "garlic", "ginger", "riceFlakes", "chilli", "turmeric", "coriander", "saffron", "mace", "cumin", "caraway", "sichuan", "blackPepper", "salt"],
    steps: currySteps(N.malvani, 500, 400, "5–10"),
    tip: COCONUT_TIP,
  },
  {
    slug: "crab-curry",
    name: { mr: "खेकडा करी मिक्स", en: "Crab Curry Mix", hi: "केकड़ा करी मिक्स" },
    packName: "Crab Curry Mix",
    kind: "curry",
    forWhat: ["crab"],
    weight: "50g",
    mrp: 50,
    color: "#6B3A2A",
    about: {
      mr: "खेकड्याच्या नांग्यांचा स्टॉक आणि खडे मसाले — दाट, सुगंधी खेकडा रस्सा. ५०० ग्रॅम खेकड्यांसाठी.",
      en: "A thick, aromatic crab curry built on a stock of crushed claws and whole spices. For 500 g crabs.",
      hi: "केकड़े के नांगों का स्टॉक और खड़े मसाले — गाढ़ी, खुशबूदार केकड़ा करी। ५०० ग्राम केकड़ों के लिए।",
    },
    ingredients: ["kokum", "onion", "garlic", "cashew", "chilli", "turmeric", "riceFlakes", "ins635", "cumin", "caraway", "cinnamon", "blackCardamom", "blackPepper", "cloves", "bayLeaf", "stoneFlower", "salt"],
    steps: {
      mr: [
        "खेकड्याचे नांगे मिक्सरमध्ये बारीक करून स्टॉक बनवा.",
        "पॅनमध्ये ५–६ मोठे चमचे तेल गरम करा; ५० ग्रॅम खेकडा करी मसाला आणि अर्धा कप पाणी घाला.",
        "मंद आचेवर तेल सुटेपर्यंत १ मिनिट परता, मग तयार स्टॉक घाला.",
        "साफ केलेले खेकडे, मोठे नांगे आणि १ कप पाणी घालून उकळा.",
      ],
      en: [
        "Grind the crab claws fine in a mixer and make a stock.",
        "Heat 5–6 tbsp oil in a pan; add 50 g Crab Curry Mix and half a cup of water.",
        "Fry on low flame for about 1 minute until the oil separates, then add the stock.",
        "Add the cleaned crabs, big claws and 1 cup water, and bring to a boil.",
      ],
      hi: [
        "केकड़े के नांगों को मिक्सर में बारीक पीसकर स्टॉक बना लें।",
        "पैन में ५–६ बड़े चम्मच तेल गरम करें; ५० ग्राम केकड़ा करी मसाला और आधा कप पानी डालें।",
        "धीमी आंच पर तेल अलग होने तक १ मिनट भूनें, फिर स्टॉक डालें।",
        "साफ किए केकड़े, बड़े नांगे और १ कप पानी डालकर उबालें।",
      ],
    },
    tip: COCONUT_TIP,
  },
  {
    slug: "prawns-curry",
    name: { mr: "कोळंबी करी मिक्स", en: "Prawns Curry Mix", hi: "प्रॉन्स करी मिक्स" },
    packName: "Prawn's Curry Mix",
    kind: "curry",
    forWhat: ["prawns"],
    weight: "50g",
    mrp: 50,
    color: "#EE5A36",
    about: {
      mr: "नारळ दूध, काजू आणि तिरफळाची मालवणी पद्धतीची कोळंबी करी — भाकरी किंवा भातासोबत. २५० ग्रॅम कोळंबीसाठी.",
      en: "Malvani-style prawn curry with coconut milk, cashew and tirphal — great with bhakri or rice. For 250 g prawns.",
      hi: "नारियल दूध, काजू और तिरफल वाली मालवणी स्टाइल प्रॉन्स करी — भाकरी या चावल के साथ। २५० ग्राम प्रॉन्स के लिए।",
    },
    ingredients: ["kokum", "coconutMilk", "cashew", "onion", "tomato", "garlic", "ginger", "potato", "chilli", "turmeric", "coriander", "riceFlakes", "saffron", "cumin", "caraway", "sichuan", "blackPepper", "salt"],
    steps: {
      mr: [
        "कढईत १/४ कप (६० मि.ली.) थंड तेल, पूर्ण पाकीट आणि १/३ कप (८५ मि.ली.) पाणी एकत्र घ्या.",
        "मंद आचेवर तेल सुटेपर्यंत शिजवा.",
        "२ कप (४०० मि.ली.) पाणी आणि २५० ग्रॅम कोळंबी घालून १०–१५ मिनिटे शिजवा.",
        "कोथिंबीर घालून गरमागरम वाढा.",
      ],
      en: [
        "In a kadhai, mix 1/4 cup (60 ml) cold oil, the full pack and 1/3 cup (85 ml) water.",
        "Cook on low flame until the oil separates.",
        "Add 2 cups (400 ml) water and 250 g prawns; cook for 10–15 minutes.",
        "Garnish with coriander and serve hot.",
      ],
      hi: [
        "कढ़ाई में १/४ कप (६० मि.ली.) ठंडा तेल, पूरा पैकेट और १/३ कप (८५ मि.ली.) पानी मिलाएं।",
        "धीमी आंच पर तेल छूटने तक पकाएं।",
        "२ कप (४०० मि.ली.) पानी और २५० ग्राम प्रॉन्स डालकर १०–१५ मिनट पकाएं।",
        "हरे धनिये से सजाकर गरमागरम परोसें।",
      ],
    },
    tip: COCONUT_TIP,
  },
  {
    slug: "kokani-rassa",
    name: N.rassa,
    packName: "Kokani Rassa Mix",
    kind: "curry",
    forWhat: ["fish", "prawns"],
    weight: "50g",
    mrp: 50,
    color: "#2B3D5C",
    about: {
      mr: "खोबरे, आमचूर आणि तिरफळाचा आंबट-तिखट कोकणी रस्सा — मासे किंवा कोळंबी दोन्हीसाठी. ५०० ग्रॅमसाठी.",
      en: "A tangy-spicy Konkan rassa with coconut, dry mango and tirphal — works for fish or prawns. For 500 g.",
      hi: "नारियल, अमचूर और तिरफल वाला खट्टा-तीखा कोकणी रस्सा — मछली या प्रॉन्स दोनों के लिए। ५०० ग्राम के लिए।",
    },
    ingredients: ["kokum", "chilli", "turmeric", "cashew", "coconut", "riceFlakes", "tomato", "dryMango", "garlic", "ginger", "coriander", "cumin", "starAnise", "blackPepper", "sichuan", "ins635", "salt"],
    steps: currySteps(N.rassa, 500, 400, "5–10"),
  },
  {
    slug: "agri-koli-fish-fry",
    name: N.agri,
    packName: "Agri Koli Fish Fry Mix",
    kind: "fry",
    forWhat: ["fish"],
    weight: "50g",
    mrp: 50,
    color: "#5B2A5E",
    about: {
      mr: "आगरी-कोळी घरांतील पारंपरिक तवा फ्राय — चक्रफूल आणि तिरफळाचा खास सुगंध. ७०० ग्रॅम माशांसाठी.",
      en: "The traditional Agri-Koli tawa fry, with a signature aroma of star anise and tirphal. For 700 g fish.",
      hi: "आगरी-कोली घरों का पारंपरिक तवा फ्राय — चक्र फूल और तिरफल की खास खुशबू। ७०० ग्राम मछली के लिए।",
    },
    ingredients: ["kokum", "chilli", "turmeric", "riceFlour", "garlic", "ginger", "coriander", "cumin", "starAnise", "blackPepper", "sichuan", "ins330", "salt"],
    steps: fryPasteSteps(N.agri, FISH),
    tip: {
      mr: "रवा फ्रायसाठी तळण्याआधी दोन्ही बाजूंनी रवा लावा.",
      en: "For rava fry, coat both sides with semolina before frying.",
      hi: "रवा फ्राय के लिए दोनों तरफ़ रवा लगाकर फ्राय करें।",
    },
  },
  {
    slug: "malvani-2in1-fish-fry",
    name: { mr: "मालवणी २ इन १ फिश फ्राय मसाला", en: "Malvani 2-in-1 Fish Fry Masala", hi: "मालवणी २ इन १ फिश फ्राय मसाला" },
    packName: "Malvani 2 in 1 Fish Fry Masala",
    kind: "fry",
    forWhat: ["fish"],
    weight: "30g + 60g",
    mrp: 50,
    color: "#C2408F",
    about: {
      mr: "एका पाकिटात दोन — ३० ग्रॅम मालवणी मसाला आणि ६० ग्रॅम रवा मिक्स. रवा फ्राय आणि तवा फ्राय दोन्ही सोपे.",
      en: "Two in one pack — 30 g Malvani masala plus a 60 g rava mix. Makes both rava fry and tawa fry easy.",
      hi: "एक पैकेट में दो — ३० ग्राम मालवणी मसाला और ६० ग्राम रवा मिक्स। रवा फ्राय और तवा फ्राय दोनों आसान।",
    },
    ingredients: ["kokum", "chilli", "turmeric", "riceFlour", "ginger", "coriander", "cumin", "starAnise", "blackPepper", "ins330", "salt"],
    steps: {
      mr: [
        "३० ग्रॅमच्या छोट्या पाकिटातील मालवणी मसाल्याची घट्ट पेस्ट करा.",
        "माशांना नीट लावून ५–१० मिनिटे मॅरिनेट करा.",
        "६० ग्रॅमच्या मोठ्या पाकिटातील रवा मिक्स ताटात घ्या आणि माशांना चारी बाजूंनी लावा.",
        "पॅन किंवा तव्यावर खरपूस होईपर्यंत तळा.",
      ],
      en: [
        "Make a thick paste with the 30 g small pack of Malvani masala.",
        "Coat the fish well and marinate for 5–10 minutes.",
        "Spread the 60 g big pack of rava mix on a plate and coat the fish on all sides.",
        "Fry on a pan or tawa until crisp.",
      ],
      hi: [
        "३० ग्राम छोटे पैकेट के मालवणी मसाले का गाढ़ा पेस्ट बना लें।",
        "मछली पर अच्छे से लगाकर ५–१० मिनट मैरिनेट करें।",
        "६० ग्राम बड़े पैकेट का रवा मिक्स प्लेट में लें और मछली पर चारों तरफ़ लगाएं।",
        "पैन या तवे पर क्रिस्पी होने तक फ्राय करें।",
      ],
    },
    tip: {
      mr: "पाकिटातील रवा मिक्स ग्राहकांच्या सोयीसाठी मोफत दिला आहे.",
      en: "The rava mix in the pack is a free add-on for your convenience.",
      hi: "पैकेट का रवा मिक्स ग्राहकों की सुविधा के लिए मुफ़्त है।",
    },
  },
  {
    slug: "all-in-one-fish-fry",
    name: { mr: "ऑल इन वन फिश फ्राय मसाला", en: "All-in-One Fish Fry Mix", hi: "ऑल इन वन फिश फ्राय मसाला" },
    packName: "All in One Fish Fry Mix",
    kind: "fry",
    forWhat: ["fish", "prawns"],
    weight: "80g",
    mrp: 50,
    color: "#9C5530",
    about: {
      mr: "बांगडा, पापलेट, सुरमई, कोळंबी — तळता येणाऱ्या कोणत्याही माशासाठी एकच मसाला. ८० ग्रॅम पाकिटात १ किलो मासे.",
      en: "One masala for any fish you fry — bangda, pomfret, surmai or prawns. The 80 g pack covers 1 kg.",
      hi: "बांगड़ा, पापलेट, सुरमई, प्रॉन्स — फ्राय होने वाली किसी भी मछली के लिए एक मसाला। ८० ग्राम पैकेट में १ किलो।",
    },
    ingredients: ["kokum", "chilli", "turmeric", "riceFlour", "foodColour", "coriander", "cumin", "ins330", "salt"],
    steps: {
      mr: [
        "८० ग्रॅम मसाला, ४ चमचे आले-लसूण पेस्ट (हवी तर) आणि थोडे पाणी घालून घट्ट पेस्ट करा.",
        "१ किलो माशांच्या तुकड्यांना पेस्ट नीट लावून १०–१५ मिनिटे मॅरिनेट करा.",
        "पॅन किंवा तव्यावर खरपूस होईपर्यंत तळा.",
      ],
      en: [
        "Mix the 80 g masala with 4 tsp ginger-garlic paste (optional) and a little water into a thick paste.",
        "Coat 1 kg fish pieces well and marinate for 10–15 minutes.",
        "Fry on a pan or tawa until crisp.",
      ],
      hi: [
        "८० ग्राम मसाला, ४ चम्मच अदरक-लहसुन पेस्ट (चाहें तो) और थोड़ा पानी मिलाकर गाढ़ा पेस्ट बनाएं।",
        "१ किलो मछली के टुकड़ों पर लगाकर १०–१५ मिनट मैरिनेट करें।",
        "पैन या तवे पर क्रिस्पी होने तक फ्राय करें।",
      ],
    },
  },
  {
    slug: "kokani-fry",
    name: N.kokaniFry,
    packName: "Kokani Fry Mix",
    kind: "fry",
    forWhat: ["fish", "prawns"],
    weight: "50g",
    mrp: 50,
    color: "#2F7F7A",
    about: {
      mr: "कोकणातल्या घरगुती तवा फ्रायची साधी, खमंग चव — मासे आणि कोळंबी दोन्हीसाठी. ७०० ग्रॅमसाठी.",
      en: "The simple, crisp taste of a Konkan home tawa fry — for fish and prawns. For 700 g.",
      hi: "कोकण के घरेलू तवा फ्राय का सादा, खस्ता स्वाद — मछली और प्रॉन्स दोनों के लिए। ७०० ग्राम के लिए।",
    },
    ingredients: ["kokum", "chilli", "turmeric", "riceFlour", "coriander", "cumin", "blackPepper", "ins330", "salt"],
    steps: fryPasteSteps(N.kokaniFry, FISH_PRAWNS),
  },
  {
    slug: "tawa-tandoori-fry",
    name: N.tandoori,
    packName: "Tawa Tandoori Fry Mix",
    kind: "fry",
    forWhat: ["fish", "prawns"],
    weight: "50g",
    mrp: 50,
    color: "#3A3A3A",
    about: {
      mr: "बेसन, ओवा आणि पेप्रिकासह तंदुरी चव — ओव्हन नको, फक्त तवा. मासे किंवा कोळंबी ७०० ग्रॅमसाठी.",
      en: "Tandoori flavour with gram flour, carom and paprika — no oven, just a tawa. For 700 g fish or prawns.",
      hi: "बेसन, अजवाइन और पेपरिका के साथ तंदूरी स्वाद — ओवन नहीं, सिर्फ़ तवा। ७०० ग्राम मछली या प्रॉन्स के लिए।",
    },
    ingredients: ["kokum", "gramFlour", "onion", "garlic", "ginger", "tomato", "chilli", "turmeric", "coriander", "ins635", "cumin", "blackPepper", "blackCardamom", "carom", "cinnamon", "blackSalt", "paprika", "salt"],
    steps: fryPasteSteps(N.tandoori, FISH_PRAWNS),
  },
  {
    slug: "bombil-fry",
    name: { mr: "बोंबील फ्राय मिक्स", en: "Bombil Fry Mix", hi: "बोंबील फ्राय मिक्स" },
    packName: "Bombil Fry Mix",
    kind: "fry",
    forWhat: ["bombil"],
    weight: "50g",
    mrp: 50,
    color: "#1C7A8C",
    about: {
      mr: "कुरकुरीत बोंबील फ्रायसाठी खास — बोंबिलाचे पाणी काढायची गरज नाही. ५०० ग्रॅम बोंबिलासाठी.",
      en: "Made for crunchy bombil fry — no need to squeeze the water out of the bombil. For 500 g.",
      hi: "कुरकुरे बोंबील फ्राय के लिए खास — बोंबील का पानी निकालने की ज़रूरत नहीं। ५०० ग्राम के लिए।",
    },
    ingredients: ["kokum", "chilli", "riceFlour", "ginger", "cumin", "blackPepper", "ins330", "salt"],
    steps: {
      mr: [
        "कढईत तेल चांगले गरम करा (२००°C पेक्षा जास्त).",
        "बाऊलमध्ये ५०० ग्रॅम बोंबिलावर ५० ग्रॅम मसाला घालून चोळा.",
        "मसाला लावल्यावर लगेच, थोडे थोडे करून डीप फ्राय करा.",
      ],
      en: [
        "Heat oil well in a kadhai (above 200°C).",
        "In a bowl, rub 50 g of the mix onto 500 g bombil.",
        "Deep-fry straight away, a few at a time.",
      ],
      hi: [
        "कढ़ाई में तेल अच्छे से गरम करें (२००°C से ऊपर)।",
        "बाउल में ५०० ग्राम बोंबील पर ५० ग्राम मसाला डालकर मसलें।",
        "मसाला लगाते ही थोड़ा-थोड़ा करके डीप फ्राय करें।",
      ],
    },
    tip: {
      mr: "बोंबील फक्त डीप फ्राय करा आणि कढईत एकदम जास्त टाकू नका.",
      en: "Only deep-fry bombil, and don't crowd the kadhai.",
      hi: "बोंबील सिर्फ़ डीप फ्राय करें और कढ़ाई में एक साथ ज़्यादा न डालें।",
    },
  },
  {
    slug: "prawns-koliwada",
    name: { mr: "कोळंबी कोळीवाडा मिक्स", en: "Prawns Koliwada Mix", hi: "प्रॉन्स कोलीवाड़ा मिक्स" },
    packName: "Prawn's Koliwada Mix",
    kind: "fry",
    forWhat: ["prawns"],
    weight: "50g",
    mrp: 50,
    color: "#9E2B3A",
    about: {
      mr: "मुंबईच्या कोळीवाड्याची कुरकुरीत कोळंबी — स्टार्टर म्हणून हिरव्या चटणीसोबत. ५०० ग्रॅम कोळंबीसाठी.",
      en: "Crispy Mumbai Koliwada-style prawns — a starter that loves green chutney. For 500 g prawns.",
      hi: "मुंबई कोलीवाड़ा स्टाइल कुरकुरे प्रॉन्स — हरी चटनी के साथ स्टार्टर। ५०० ग्राम प्रॉन्स के लिए।",
    },
    ingredients: ["kokum", "chilli", "turmeric", "riceFlour", "ginger", "coriander", "cumin", "blackPepper", "ins330", "salt"],
    steps: {
      mr: [
        "५०० ग्रॅम कोळंबी नीट साफ करा.",
        "५० ग्रॅम मसाला आणि २ चमचे आले-लसूण पेस्ट लावून ५–१० मिनिटे मॅरिनेट करा.",
        "गरम तेलात कुरकुरीत तळा आणि गरमागरम वाढा.",
      ],
      en: [
        "Clean 500 g prawns well.",
        "Marinate with 50 g of the mix and 2 tsp ginger-garlic paste for 5–10 minutes.",
        "Deep-fry in hot oil until crisp and serve hot.",
      ],
      hi: [
        "५०० ग्राम प्रॉन्स अच्छे से साफ करें।",
        "५० ग्राम मसाला और २ चम्मच अदरक-लहसुन पेस्ट लगाकर ५–१० मिनट मैरिनेट करें।",
        "गरम तेल में क्रिस्पी तलें और गरमागरम परोसें।",
      ],
    },
    tip: { mr: "कोळंबी जास्त वेळ तळू नका.", en: "Don't over-fry the prawns.", hi: "प्रॉन्स को ज़्यादा न तलें।" },
  },
  {
    slug: "peri-peri-prawns-fry",
    name: { mr: "पेरी पेरी कोळंबी फ्राय मिक्स", en: "Peri Peri Prawns Fry Mix", hi: "पेरी पेरी प्रॉन्स फ्राय मिक्स" },
    packName: "Peri Peri Prawns Fry Mix",
    kind: "fry",
    forWhat: ["prawns"],
    weight: "50g",
    mrp: 50,
    color: "#D0353A",
    about: {
      mr: "मिक्स हर्ब्सची पेरी पेरी चव असलेली तिखट कोळंबी फ्राय — प्रॉन्स नगेट्ससाठीही. ५०० ग्रॅम कोळंबीसाठी.",
      en: "Spicy peri-peri prawn fry with mixed herbs — also great for prawn nuggets. For 500 g prawns.",
      hi: "मिक्स हर्ब्स वाला तीखा पेरी पेरी प्रॉन्स फ्राय — प्रॉन्स नगेट्स के लिए भी। ५०० ग्राम प्रॉन्स के लिए।",
    },
    ingredients: ["kokum", "chilli", "turmeric", "riceFlour", "garlic", "ginger", "coriander", "cumin", "starAnise", "blackPepper", "sichuan", "herbs", "ins330", "salt"],
    steps: {
      mr: [
        "५०० ग्रॅम कोळंबी नीट साफ करा.",
        "५० ग्रॅम मसाला लावून ५–१० मिनिटे मॅरिनेट करा.",
        "पॅन किंवा तव्यावर गरम तेलात दोन्ही बाजूंनी कुरकुरीत करा.",
      ],
      en: [
        "Clean 500 g prawns well.",
        "Marinate with 50 g of the mix for 5–10 minutes.",
        "Crisp both sides in hot oil on a pan or tawa.",
      ],
      hi: [
        "५०० ग्राम प्रॉन्स अच्छे से साफ करें।",
        "५० ग्राम मसाला लगाकर ५–१० मिनट मैरिनेट करें।",
        "पैन या तवे पर गरम तेल में दोनों तरफ़ से क्रिस्पी करें।",
      ],
    },
    tip: {
      mr: "प्रॉन्स नगेट्ससाठी: मॅरिनेट केलेल्या कोळंबीला ब्रेडक्रम्स लावून डीप फ्राय करा.",
      en: "For prawn nuggets: coat the marinated prawns in breadcrumbs and deep-fry.",
      hi: "प्रॉन्स नगेट्स के लिए: मैरिनेट प्रॉन्स पर ब्रेडक्रम्स लगाकर डीप फ्राय करें।",
    },
  },
  {
    slug: "prawns-biryani",
    name: { mr: "कोळंबी बिर्याणी मिक्स", en: "Prawns Biryani Mix", hi: "प्रॉन्स बिरयानी मिक्स" },
    packName: "Prawn's Biryani Mix",
    kind: "biryani",
    forWhat: ["prawns"],
    weight: "50g",
    mrp: 50,
    color: "#9A7B3A",
    about: {
      mr: "वेलची, जायपत्री, चक्रफूल आणि पुदिन्याच्या सुगंधाची थरांची कोळंबी बिर्याणी. ५०० ग्रॅम कोळंबी + ५०० ग्रॅम तांदळासाठी.",
      en: "Layered prawn biryani fragrant with cardamom, mace, star anise and mint. For 500 g prawns + 500 g rice.",
      hi: "इलायची, जावित्री, चक्र फूल और पुदीने की खुशबू वाली परतदार प्रॉन्स बिरयानी। ५०० ग्राम प्रॉन्स + ५०० ग्राम चावल के लिए।",
    },
    ingredients: ["kokum", "onion", "tomato", "garlic", "ginger", "chilli", "turmeric", "coriander", "cumin", "cloves", "blackPepper", "mace", "caraway", "ins635", "blackSalt", "cinnamon", "blackCardamom", "greenCardamom", "bayLeaf", "starAnise", "mint", "salt"],
    steps: {
      mr: [
        "५०० ग्रॅम कोळंबी, ५० ग्रॅम बिर्याणी मसाला आणि २०० ग्रॅम दही एकत्र करून ३०–४० मिनिटे मॅरिनेट करा.",
        "५०० ग्रॅम तांदूळ १५ मिनिटे भिजवा; पाणी, तेल व मीठ घालून अर्ध्याहून जास्त शिजवा आणि पाणी काढून ठेवा.",
        "कढईत तेल घालून मॅरिनेट केलेली कोळंबी ५–८ मिनिटे शिजवा.",
        "वर भात पसरा, केशर किंवा पिवळा रंग घातलेले पाणी आणि ५–६ चमचे तूप घाला; झाकून मंद आचेवर ५–१० मिनिटे दम द्या.",
      ],
      en: [
        "Marinate 500 g prawns with 50 g biryani mix and 200 g curd for 30–40 minutes.",
        "Soak 500 g rice for 15 minutes; boil with oil and salt until more than half done, then drain.",
        "Cook the marinated prawns in oil in a kadhai for 5–8 minutes.",
        "Layer the rice on top, sprinkle saffron or yellow-colour water and 5–6 tsp ghee; cover and cook on low for 5–10 minutes.",
      ],
      hi: [
        "५०० ग्राम प्रॉन्स, ५० ग्राम बिरयानी मसाला और २०० ग्राम दही मिलाकर ३०–४० मिनट मैरिनेट करें।",
        "५०० ग्राम चावल १५ मिनट भिगोएं; तेल-नमक वाले पानी में आधे से ज़्यादा पकाकर पानी निकाल दें।",
        "कढ़ाई में तेल डालकर मैरिनेट प्रॉन्स ५–८ मिनट पकाएं।",
        "ऊपर चावल डालें, केसर या पीले रंग का पानी और ५–६ चम्मच घी डालें; ढककर धीमी आंच पर ५–१० मिनट दम दें।",
      ],
    },
    tip: {
      mr: "आवडीनुसार आले-लसूण पेस्ट, कांदा आणि पुदिना वापरा.",
      en: "Add ginger-garlic paste, onion and mint to taste.",
      hi: "स्वाद अनुसार अदरक-लहसुन पेस्ट, प्याज़ और पुदीना डालें।",
    },
  },
];

export const masalaImage = (slug: string) => `/media/masala/${slug}.webp`;
