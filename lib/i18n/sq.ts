/**
 * Albanian (sq) UI copy. All public-facing text lives here (CLAUDE.md UI rules).
 * Interpolated strings are small pure functions; formatting of dates, money and numbers
 * lives in `lib/i18n/format.ts`.
 */

import type { DiscountType, Weekday } from "@/types/domain";

type ReportReason = "expired" | "incorrect_info" | "business_closed" | "not_honored" | "other";

export const sq = {
  meta: {
    siteName: "Student Deals Map",
    title: "Student Deals Map — Zbritje për studentë në Prishtinë",
    description:
      "Gjej bizneset në Prishtinë që ofrojnë zbritje për studentë — në hartë, në listë dhe pranë teje.",
  },
  a11y: {
    skipToContent: "Kalo te përmbajtja kryesore",
    externalLink: "(hapet në një dritare të re)",
    loading: "Po ngarkohet…",
  },
  demo: {
    banner: "Parapamje me të dhëna shembull — bizneset dhe ofertat nuk janë reale.",
  },
  comingSoon: {
    eyebrow: "Prishtinë",
    status: "Së shpejti",
    title: "Zbritjet për studentë, në një hartë.",
    lead: "Po ndërtojmë një hartë të verifikuar të bizneseve që u ofrojnë zbritje studentëve në Prishtinë.",
  },
  nav: {
    label: "Navigimi kryesor",
    home: "Ballina",
    deals: "Ofertat",
    map: "Harta",
    submit: "Shto ofertë",
    menu: "Menyja",
  },
  footer: {
    tagline: "Zbritje të verifikuara për studentët në Prishtinë.",
    linksLabel: "Lidhje të tjera",
    about: "Rreth nesh",
    forBusinesses: "Për bizneset",
    privacy: "Privatësia",
    terms: "Kushtet e përdorimit",
  },
  search: {
    label: "Kërko oferta",
    placeholder: "Kërko biznes, ofertë ose kategori",
    submit: "Kërko",
  },
  categories: {
    filterLabel: "Filtro sipas kategorisë",
    all: "Të gjitha",
  },
  home: {
    eyebrow: "Prishtinë",
    title: "Zbritjet për studentë, në një hartë.",
    lead: "Gjej bizneset që u ofrojnë zbritje studentëve. Çdo ofertë kontrollohet nga ekipi ynë dhe tregon kur është verifikuar për herë të fundit.",
    categoriesTitle: "Kategoritë",
    latestTitle: "Të verifikuara së fundmi",
    seeAll: "Shiko të gjitha ofertat",
    mapTitle: "Shiko ofertat në hartë",
    mapText: "Gjej zbritjet më afër fakultetit, banesës ose vendit ku ndodhesh.",
    mapCta: "Hap hartën",
    businessTitle: "Ke biznes në Prishtinë?",
    businessText:
      "Shto ofertën tënde për studentë falas. E shqyrtojmë dhe e publikojmë pas verifikimit.",
    businessCta: "Shto ofertë",
  },
  deals: {
    title: "Ofertat për studentë",
    lead: "Të gjitha ofertat aktive dhe të verifikuara në Prishtinë.",
    count: (n: number) => (n === 1 ? "1 ofertë" : `${n} oferta`),
    resultsFor: (query: string) => `Rezultatet për „${query}”`,
    emptyTitle: "Nuk u gjet asnjë ofertë",
    emptyText: "Provo një fjalë tjetër kërkimi ose zgjidh një kategori tjetër.",
    clearFilters: "Pastro filtrat",
  },
  deal: {
    requiresStudentId: "Kërkohet ID studentore",
    verified: "Verifikuar",
    verifiedOn: (date: string) => `Verifikuar më ${date}`,
    staleVerifiedOn: (date: string) => `Verifikuar së fundmi më ${date}`,
    expiresOn: (date: string) => `Skadon më ${date}`,
    noExpiry: "Pa afat skadimi",
    expiresSoon: "Skadon së shpejti",
    viewBusiness: "Shiko biznesin",
    report: "Raporto",
    discountLabel: (value: string) => `Zbritja: ${value}`,
  },
  discount: {
    free: "Falas",
    other: "Ofertë",
  },
  business: {
    about: "Rreth biznesit",
    offers: "Ofertat aktive",
    noOffers: "Ky biznes nuk ka oferta aktive për momentin.",
    address: "Adresa",
    hours: "Orari i punës",
    closed: "Mbyllur",
    contact: "Kontakti",
    phone: "Telefoni",
    website: "Uebfaqja",
    instagram: "Instagram",
    directions: "Udhëzime",
    backToDeals: "Kthehu te ofertat",
    locationTitle: "Vendndodhja",
  },
  months: [
    "janar",
    "shkurt",
    "mars",
    "prill",
    "maj",
    "qershor",
    "korrik",
    "gusht",
    "shtator",
    "tetor",
    "nëntor",
    "dhjetor",
  ],
  weekdays: {
    mon: "E hënë",
    tue: "E martë",
    wed: "E mërkurë",
    thu: "E enjte",
    fri: "E premte",
    sat: "E shtunë",
    sun: "E diel",
  } satisfies Record<Weekday, string>,
  map: {
    title: "Harta e ofertave",
    lead: "Zgjidh një shenjë në hartë për të parë ofertat e biznesit.",
    label: "Harta e bizneseve me oferta për studentë",
    viewToggleLabel: "Pamja",
    showMap: "Harta",
    showList: "Lista",
    loading: "Po ngarkohet harta…",
    unavailable: "Harta nuk mund të shfaqet për momentin. Të gjitha ofertat i gjen edhe te lista.",
    closePreview: "Mbyll",
    showOnMap: "Shfaq në hartë",
    listLabel: "Bizneset me oferta",
    emptyTitle: "Nuk u gjet asnjë biznes",
    emptyText: "Provo një fjalë tjetër kërkimi ose zgjidh një kategori tjetër.",
    markerLabel: (name: string, offers: number) =>
      `${name}, ${offers === 1 ? "1 ofertë" : `${offers} oferta`}`,
  },
  category: {
    lead: (name: string) => `Oferta për studentë në kategorinë ${name}.`,
  },
  submit: {
    title: "Shto ofertën e biznesit tënd",
    lead: "Listimi është falas. Nuk ke nevojë për llogari: plotëso formularin dhe ekipi ynë e verifikon ofertën para se të publikohet.",
    stepsTitle: "Si funksionon",
    steps: [
      "Plotëso të dhënat e biznesit dhe ofertën për studentë.",
      "Ekipi ynë kontakton biznesin dhe e verifikon ofertën.",
      "Pas miratimit, oferta shfaqet në hartë dhe në listë.",
    ],
    previewNotice:
      "Dërgimi i formularit aktivizohet së shpejti. Për momentin kjo është vetëm një parapamje.",
    sections: {
      business: "Të dhënat e biznesit",
      location: "Vendndodhja",
      offer: "Oferta për studentë",
      photos: "Fotot",
      contact: "Personi i kontaktit",
    },
    fields: {
      name: "Emri i biznesit",
      category: "Kategoria",
      categoryPlaceholder: "Zgjidh kategorinë",
      description: "Përshkrimi",
      address: "Adresa",
      phone: "Telefoni",
      website: "Uebfaqja ose Instagrami",
      locationHint: "Vendndodhjen e saktë do ta zgjedhësh në hartë.",
      offerTitle: "Titulli i ofertës",
      offerTitlePlaceholder: "p.sh. 20% zbritje me ID studentore",
      discountType: "Lloji i zbritjes",
      discountValue: "Vlera",
      conditions: "Kushtet",
      conditionsPlaceholder: "p.sh. E hënë–e premte, 10:00–16:00",
      requiresStudentId: "Kërkohet ID studentore",
      startsAt: "Data e fillimit (opsionale)",
      expiresAt: "Data e skadimit (opsionale)",
      photosHint: "Deri në 4 foto: JPEG, PNG ose WebP.",
      contactName: "Emri dhe mbiemri",
      contactEmail: "Email-i",
      contactPrivate: "Këto të dhëna i sheh vetëm ekipi ynë.",
      consentAccuracy: "Konfirmoj që të dhënat janë të sakta.",
      consentImages: "Kam të drejtë t’i publikoj fotot e ngarkuara.",
      consentPrivacy: "Kam lexuar politikën e privatësisë.",
    },
    discountTypes: {
      percentage: "Përqindje (%)",
      fixed_amount: "Zbritje në euro (€)",
      special_price: "Çmim i veçantë (€)",
      free_item: "Diçka falas",
      other: "Tjetër",
    } satisfies Record<DiscountType, string>,
    submitButton: "Dërgo për shqyrtim",
  },
  report: {
    title: "Raporto këtë ofertë",
    intro: "Na trego çfarë nuk është në rregull. Raportet nuk publikohen.",
    reasonLegend: "Arsyeja",
    reasons: {
      expired: "Oferta ka skaduar",
      incorrect_info: "Informacioni është i pasaktë",
      business_closed: "Biznesi është mbyllur",
      not_honored: "Zbritja nuk u respektua",
      other: "Tjetër",
    } satisfies Record<ReportReason, string>,
    message: "Mesazhi (opsional)",
    email: "Email-i (opsional)",
    emailHint: "Vetëm nëse dëshiron të të kthejmë përgjigje.",
    submitButton: "Dërgo raportin",
    cancel: "Anulo",
    previewNotice: "Raportimi aktivizohet së shpejti.",
  },
  notFound: {
    title: "Faqja nuk u gjet",
    text: "Faqja që kërkon nuk ekziston ose është zhvendosur.",
    home: "Kthehu në ballinë",
  },
  error: {
    title: "Diçka shkoi keq",
    text: "Ndodhi një gabim gjatë ngarkimit të faqes.",
    retry: "Provo përsëri",
  },
  pages: {
    draftNotice: "Ky dokument është draft dhe do të përditësohet para lançimit.",
    about: {
      title: "Rreth nesh",
      paragraphs: [
        "Student Deals Map i ndihmon studentët në Prishtinë të gjejnë bizneset që ofrojnë zbritje për ta, në një hartë të thjeshtë dhe në një listë të qartë.",
        "Çdo ofertë kontrollohet nga ekipi ynë para publikimit dhe tregon datën e verifikimit të fundit. Ofertat që kanë skaduar nuk shfaqen më.",
        "Bizneset mund të shtojnë ofertat e tyre falas, pa krijuar llogari. Studentët mund të raportojnë një ofertë që nuk është më e saktë.",
      ],
    },
    privacy: {
      title: "Politika e privatësisë",
      sections: [
        {
          heading: "Pa llogari dhe pa gjurmim",
          text: "Studentët nuk kanë nevojë për llogari. Nuk përdorim cookies gjurmuese ose shërbime reklamash.",
        },
        {
          heading: "Vendndodhja",
          text: "Nëse zgjedh „Afër meje”, vendndodhja jote përdoret vetëm në shfletues për të renditur ofertat. Nuk ruhet në serverët tanë.",
        },
        {
          heading: "Formularët",
          text: "Kur një biznes dërgon një ofertë ose kur dikush raporton një ofertë, ruajmë vetëm të dhënat e formularit. Adresat IP ruhen vetëm në formë të koduar (hash), për të parandaluar abuzimin.",
        },
        {
          heading: "Sa kohë i ruajmë",
          text: "Të dhënat e kontaktit të bizneseve dhe adresat IP të koduara fshihen 12 muaj pas shqyrtimit.",
        },
        {
          heading: "Të drejtat e tua",
          text: "Mund të kërkosh qasje, korrigjim ose fshirje të të dhënave të tua, në përputhje me Ligjin Nr. 06/L-082 për Mbrojtjen e të Dhënave Personale.",
        },
      ],
    },
    terms: {
      title: "Kushtet e përdorimit",
      sections: [
        {
          heading: "Ofertat",
          text: "Ofertat publikohen nga bizneset dhe verifikohen nga ekipi ynë, por kushtet përfundimtare i vendos biznesi. Kontrollo kushtet para se ta përdorësh zbritjen.",
        },
        {
          heading: "Bizneset",
          text: "Duke dërguar një ofertë, biznesi konfirmon që informacioni është i saktë dhe që ka të drejtë t’i publikojë fotot e dërguara.",
        },
        {
          heading: "Raportimet",
          text: "Përdor raportimin vetëm për informacion të pasaktë ose oferta që nuk respektohen. Raportimet abuzive injorohen.",
        },
      ],
    },
  },
} as const;
