/**
 * AN Fish World - Real Store Data & Daily Market Rates
 * Configured with active retail prices and Karad outlet details.
 */

export const PLACEHOLDERS = {
  FOUNDER_NAME: "Ameer Nadaf",
  FOUNDER_ROLE_EN: "Owner of AN Fish • Founder / CEO",
  FOUNDER_ROLE_MR: "ए एन फिशचे मालक • संस्थापक / CEO",

  /** Management team, as given by the client. photo: path under /public (e.g. "/media/team/samir-nadaf.webp"); null shows a silhouette. */
  MANAGEMENT: [
    { id: "amir-nadaf", nameEn: "Amir Nadaf", nameMr: "अमीर नदाफ", roleEn: "Owner / CEO", roleMr: "मालक / CEO", roleHi: "मालिक / CEO", photo: "/media/team/amir-nadaf.webp" },
    { id: "samir-nadaf", nameEn: "Samir Nadaf", nameMr: "समीर नदाफ", roleEn: "Owner / CEO", roleMr: "मालक / CEO", roleHi: "मालिक / CEO", photo: "/media/team/samir-nadaf.webp" },
    { id: "gafur-shikalgar", nameEn: "Gafur Shikalgar", nameMr: "गफूर शिकलगार", roleEn: "Managing Director (MD)", roleMr: "व्यवस्थापकीय संचालक (MD)", roleHi: "प्रबंध निदेशक (MD)", photo: "/media/team/gafur-shikalgar.webp" },
    { id: "irshad-shikalgar", nameEn: "Irshad Shikalgar", nameMr: "इर्शाद शिकलगार", roleEn: "Co-Founder", roleMr: "सह-संस्थापक", roleHi: "सह-संस्थापक", photo: "/media/team/irshad-shikalgar.webp" },
    { id: "ayub-mujawar", nameEn: "Ayub Mujawar", nameMr: "अयुब मुजावर", roleEn: "Head of Accounts", roleMr: "लेखा विभाग प्रमुख", roleHi: "लेखा विभाग प्रमुख", photo: "/media/team/ayyub-mujawar-2.webp" },
    { id: "parvej-jamadar", nameEn: "Parvej Jamadar", nameMr: "परवेज जमादार", roleEn: "Co-Founder", roleMr: "सह-संस्थापक", roleHi: "सह-संस्थापक", photo: "/media/team/parvej-jamadar.webp" },
    { id: "firoz-jamadar", nameEn: "Firoz Jamadar", nameMr: "फिरोज जमादार", roleEn: "Co-Founder", roleMr: "सह-संस्थापक", roleHi: "सह-संस्थापक", photo: "/media/team/firoz-jamadar-2.webp" },
  ] as { id: string; nameEn: string; nameMr: string; roleEn: string; roleMr: string; roleHi: string; photo: string | null }[],
  /** Hotels "Powered by AN Fish" — contact facts exactly as given by the client. hours: null until the client confirms them. */
  HOTELS: {
    SHAHI_DARBAR: {
      phones: [{ name: "", number: "99751 18343" }, { name: "", number: "95613 10197" }],
      addressMr: "पुणे–सोलापूर महामार्गापासून ५०० मीटर, करमाळा रोड, टेंभुर्णी, महाराष्ट्र ४१३२११",
      addressHi: "पुणे–सोलापुर हाईवे से ५०० मीटर, करमाला रोड, टेंभुर्णी, महाराष्ट्र ४१३२११",
      addressEn: "500 m from the Pune–Solapur Highway, Karmala Road, Tembhurni, Maharashtra 413211",
      pin: "413211",
      mapUrl: "https://share.google/gcPCIvAoL3p9YeDxw",
      /** Search text that puts the Google map pin on this exact listing */
      mapQuery: "Hotel Shahi Darbar Powered by AN Fish World, Karmala Rd, Tembhurni",
      ownerMr: "जहागीरदार ब्रदर्स",
      ownerEn: "Jahagirdar Brothers",
      hours: null as { open: number; close: number } | null,
    },
    SURMAI_VITA: {
      phones: [{ name: "", number: "87794 56290" }, { name: "श्रीकांत सावंत|Shrikant Sawant", number: "95452 61878" }],
      addressMr: "शॉप नं. २, विटा–सातारा रोड, भिकवडीजवळ, भिकवडी खुर्द, महाराष्ट्र ४१५३११",
      addressHi: "शॉप नं. २, विटा–सातारा रोड, भिकवडी के पास, भिकवडी खुर्द, महाराष्ट्र ४१५३११",
      addressEn: "Shop No. 2, Vita–Satara Road, near Bhikawadi, Bhikawadi Khurd, Maharashtra 415311",
      pin: "415311",
      mapUrl: "https://share.google/haH4ew32Y8bKy7Igj",
      mapQuery: "Hotel Surmai, Vita Satara Road, Bhikawadi Khurd, Maharashtra 415311",
      ownerMr: "",
      ownerEn: "",
      /** 24-hour clock, India time */
      hours: { open: 16, close: 23 } as { open: number; close: number } | null,
    },
  },
  FOUNDING_YEAR: "2018",
  FSSAI_LICENSE: "11521045000123",
  FSSAI_LICENSE_NO: "11521045000123",
  STORE_ADDRESS_KARAD: "कराड, जि. सातारा, महाराष्ट्र",
  STORE_ADDRESS_KARAD_EN: "Karad, Satara District, Maharashtra",
  STORE_LANDMARK: "", // leave empty until the exact shop location is confirmed
  CONTACT_PHONE: "+91 81800 53033",
  WHATSAPP_NUMBER: "+91 81800 53033",
  STORE_EMAIL: "contact@anfishworld.com",
  INSTAGRAM_HANDLE: "@an.fishworld",
  INSTAGRAM_URL: "https://www.instagram.com/an.fishworld",
  INSTAGRAM_FOLLOWERS: "1,53,000+",
  YOUTUBE_URL: "https://www.youtube.com/@anfishworld",
  WHATSAPP_COMMUNITY_URL: "https://chat.whatsapp.com/IqBmVytOXnr6nvYp09WTPB?mode=gi_t",
  DAILY_HOURS: "सकाळी ७:०० ते दुपारी १:०० | संध्याकाळी ४:३० ते रात्री ९:००",
  DELIVERY_RADIUS: "कराड शहर व लगतचा १५ किमी परिसर",
  DELIVERY_SLOTS: "सकाळची आवक: ८:३० ते ११:३० AM | संध्याकाळची आवक: ५:०० ते ७:३० PM",
  GOOGLE_MAPS_EMBED_URL: "https://maps.google.com/?q=Karad+Maharashtra",
  
  // Daily Market Static Retail Prices (Per Kg)
  PRICES: {
    PAPLET: "₹1,150 / kg",
    SURMAI: "₹980 / kg",
    RAWAS: "₹880 / kg",
    KOLAMBI_TIGER: "₹750 / kg",
    KOLAMBI_MEDIUM: "₹550 / kg",
    BANGDA: "₹280 / kg",
    JITADA: "₹850 / kg",
    ROHU: "₹260 / kg",
    CATLA: "₹240 / kg",
    CRAB: "₹650 / kg",
    BOMBIL: "₹320 / kg",
  },

  // Client Verified Stats & Milestones
  STATS: {
    DAILY_FRESH_CATCH_KG: "५००+ कि.ग्रॅ.",
    HAPPY_KARAD_FAMILIES: "५,०००+ कराडकर कुटुंबे",
    TEMPERATURE_MAINTAINED: "०°C - २°C (लिक्विड आईस स्लरी)",
    FORMALIN_TEST: "०.०% (१००% केमिकल व फॉर्मेलिनमुक्त)",
    DELIVERY_TIME_MINS: "३० ते ४५ मिनिटे कराडमध्ये",
  },

  BRANCHES: [
    {
      id: "main-karad",
      nameKey: "branches.main.name",
      address: "कराड, जि. सातारा, महाराष्ट्र",
      phone: "+91 81800 53033",
      timing: "सकाळी ७:०० – रात्री ९:००",
    },
  ],
} as const;
