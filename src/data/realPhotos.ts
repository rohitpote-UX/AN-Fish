/** Photos taken by AN Fish World of its own fish and store. Files: /public/media/real. */
const P = (name: string) => `/media/real/${name}.webp`;

type Text = { mr: string; en: string; hi: string };
export type RealPhoto = { id: string; src: string; name: Text; pos?: string };

/** Fish that come to the stores but are not in the main price list. */
export const MORE_FISH: RealPhoto[] = [
  { id: "bombil", src: P("bombil"), name: { mr: "बोंबील", en: "Bombay Duck (Bombil)", hi: "बोंबिल" }, pos: "50% 60%" },
  { id: "tarli", src: P("tarli"), name: { mr: "तारली", en: "Sardine (Tarli)", hi: "तारली" } },
  { id: "rani", src: P("rani"), name: { mr: "राणी मासा", en: "Pink Perch (Rani)", hi: "रानी मछली" } },
  { id: "tuna", src: P("tuna"), name: { mr: "टूना (कुप्पा)", en: "Tuna (Kuppa)", hi: "टूना (कुप्पा)" } },
  { id: "chand", src: P("chand"), name: { mr: "चांद मासा", en: "Moonfish (Chand)", hi: "चांद मछली" } },
  { id: "vaam", src: P("vaam"), name: { mr: "वाम", en: "Eel (Vaam)", hi: "वाम" } },
  { id: "sode", src: P("sode"), name: { mr: "सोडे", en: "Dried Prawns (Sode)", hi: "सोडे (सूखा झींगा)" } },
];

/** Photo strip on the About page. */
export const STORE_PHOTOS: RealPhoto[] = [
  { id: "surmai-store", src: P("surmai-store"), name: { mr: "दालनातली ताजी सुरमई", en: "Fresh surmai at our store", hi: "शाखा की ताज़ी सुरमई" }, pos: "50% 45%" },
  { id: "bangda-crate", src: P("bangda-crate"), name: { mr: "क्रेटभर ताजा बांगडा", en: "A crate of fresh bangda", hi: "ताज़े बांगड़े का क्रेट" } },
  { id: "prawns-peeled", src: P("prawns-peeled"), name: { mr: "सोललेली कोळंबी", en: "Prawns, peeled for you", hi: "छिली हुई झींगा" }, pos: "50% 70%" },
  { id: "bombil-crate", src: P("bombil-crate"), name: { mr: "आलेला बोंबील", en: "Bombil, just arrived", hi: "आया हुआ बोंबिल" }, pos: "50% 70%" },
  { id: "sode-packs", src: P("sode-packs"), name: { mr: "पॅक केलेले सोडे", en: "Dried prawns, packed", hi: "पैक किए हुए सोडे" }, pos: "50% 60%" },
];

/** Real photo shown on a fish's own page, by species slug. */
export const SPECIES_PHOTO: Record<string, string> = {
  "king-seer-surmai": P("surmai-cuts"),
  "royal-tiger-prawns": P("prawns"),
  "ratnagiri-mackerel-bangda": P("bangda"),
};

/** Every photo, for the home page gallery. The first 8 are not shown elsewhere on that page. */
export const GALLERY_PHOTOS: RealPhoto[] = [
  STORE_PHOTOS[0],
  { id: "bangda", src: P("bangda"), name: { mr: "बांगडा", en: "Mackerel (Bangda)", hi: "बांगड़ा" } },
  { id: "prawns", src: P("prawns"), name: { mr: "ताजी कोळंबी", en: "Fresh prawns", hi: "ताज़ी झींगा" } },
  { id: "surmai-cuts", src: P("surmai-cuts"), name: { mr: "सुरमईचे तुकडे", en: "Surmai, cut into steaks", hi: "सुरमई के टुकड़े" } },
  ...STORE_PHOTOS.slice(1),
  ...MORE_FISH,
];
