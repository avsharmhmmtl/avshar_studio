import {
  ExperienceItem,
  PortfolioSite,
  ProjectItem,
  ServiceItem,
} from '../types/portfolio';

export const DEFAULT_PORTFOLIO_SITE: PortfolioSite = {
  brandName: 'Emre Kara',
  fullName: 'Emre Kara',
  roleTitle: 'Dijital Ürün & Marka Tasarımcısı',
  roleTitleEn: 'Digital Product & Brand Designer',
  location: 'İstanbul, Türkiye',
  locationEn: 'Istanbul, Turkey',
  availabilityText: '2026 Q4 için seçili projelere açık',
  availabilityTextEn: 'Available for select projects in Q4 2026',
  heroHeadline: 'Mimari netlikte dijital ürünler ve kalıcı marka sistemleri tasarlıyorum.',
  heroHeadlineEn: 'Designing digital products with architectural clarity and enduring brand systems.',
  heroLead:
    'Karmaşık ürün deneyimlerini yalın arayüzlere, kültürel ve ticari markaları ise zamansız görsel kimliklere dönüştüren bağımsız tasarım pratiği.',
  heroLeadEn:
    'An independent design practice transforming complex product journeys into clear interfaces and crafting timeless visual identities for cultural and commercial brands.',
  heroImageUrl: '/src/assets/images/hero_creative_studio_1795020213707.jpg',
  aboutText:
    'Sekiz yılı aşkın stüdyo ve bağımsız danışmanlık deneyimim boyunca teknoloji girişimleri, kültür-sanat kurumları ve endüstriyel tasarım markalarıyla çalıştım. Her projede önce işin özündeki problemi araştırıyor, ardından tipografi, mekan hissi ve kullanıcı akışını gereksiz süsten arındırarak net bir sistem kuruyorum.',
  aboutTextEn:
    'Over eight years of studio leadership and independent consulting, I have partnered with technology startups, cultural institutions, and industrial design brands. Every engagement begins by distilling the core problem, then shaping typography, spatial rhythm, and user flows into a cohesive system free of excess.',
  aboutImageUrl: '',
  contactEmail: 'merhaba@emrekara.studio',
  socialGithub: 'https://github.com',
  socialLinkedin: 'https://linkedin.com',
  socialInstagram: 'https://instagram.com',
  socialBehance: 'https://behance.net',
  accentColor: '#3B82F6',
  bgColor: '#050505',
  textColor: '#F4F4F5',
  fontFamily: 'bricolage',
  metrics: [
    { value: '42+', label: 'Tamamlanan Proje', labelEn: 'Completed Projects' },
    { value: '8 Yıl', label: 'Stüdyo Deneyimi', labelEn: 'Years of Practice' },
    { value: '14', label: 'Uluslararası Ödül', labelEn: 'International Awards' },
    { value: '%96', label: 'Tekrar Eden İşbirliği', labelEn: 'Client Retention' },
  ],
};

export const DEFAULT_PROJECTS: ProjectItem[] = [
  {
    id: 'proj-aurelia-kimlik',
    title: 'Aurélia — Bütünsel Marka Kimliği ve Ambalaj Mimarisi',
    titleEn: 'Aurélia — Holistic Brand Identity & Packaging Architecture',
    category: 'Marka Kimliği',
    categoryEn: 'Brand Identity',
    year: '2026',
    client: 'Aurélia Maison',
    role: 'Kreatif Direktör & Marka Tasarımcısı',
    roleEn: 'Creative Director & Brand Designer',
    summary:
      'Paris ve İstanbul merkezli niş parfüm ve kırtasiye evi için dokunsal kağıt seçimleri, özel monogram ve ambalaj sistemi.',
    summaryEn:
      'Tactile paper curation, bespoke monogram, and modular packaging architecture for a Paris- and Istanbul-based fragrance house.',
    description:
      'Aurélia Maison için geliştirilen kimlik çalışmasında marka mirasını modern mimari oranlarla buluşturduk. Geri dönüştürülmüş pamuklu dokulu kağıtlar, sıcak varak baskı detayları ve modüler kutu geometrisi sayesinde raflarda tek bakışta tanınan yalın bir sistem kuruldu. Proje kapsamında 24 parçalık basılı kırtasiye seti, dijital e-ticaret tipografi rehberi ve vitrin yönlendirme dili üretildi.',
    descriptionEn:
      'Developed for Aurélia Maison, this identity system pairs heritage craft with modern architectural proportion. Recycled cotton stocks, subtle hot-foil stamping, and modular box geometry create immediate recognition on the shelf. Deliverables spanned a 24-piece stationery suite, digital e-commerce typography guidelines, and retail display direction.',
    imageUrl: '/src/assets/images/project_brand_identity_1795020213398.jpg',
    liveUrl: 'https://behance.net',
    deliverables: ['Marka Stratejisi', 'Monogram Tasarımı', 'Ambalaj Sistemi', 'Baskı Yönetimi'],
    deliverablesEn: ['Brand Strategy', 'Monogram Design', 'Packaging System', 'Print Production'],
    featured: true,
    published: true,
    sortOrder: 0,
  },
  {
    id: 'proj-bosluk-mimarisi',
    title: 'Boşluğun Mimarisi — Etkileşimli Dijital Monografi',
    titleEn: 'Architecture of Space — Interactive Digital Monograph',
    category: 'Web & Ürün',
    categoryEn: 'Web & Product',
    year: '2026',
    client: 'Vektör Yayıncılık',
    role: 'Baş Ürün Tasarımcısı',
    roleEn: 'Lead Product Designer',
    summary:
      'Brütalist mimari eserleri yüksek çözünürlüklü kat planları ve editoryal tipografiyle sunan web platformu.',
    summaryEn:
      'An editorial web platform presenting brutalist architectural works with high-resolution floor plans and structured typography.',
    description:
      'Vektör Yayıncılık ile hazırlanan bu dijital monografi serisi, 1960–2025 arası betonarme yapı arşivini araştırmacılar ve mimarlık öğrencileri için erişilebilir kılıyor. Çok sütunlu gazete ızgarasından ilham alan okuma deneyimi, klavye kısayollarıyla kat planı inceleme ve sıfır dikkat dağıtıcı arayüz öğeleriyle tasarlandı.',
    descriptionEn:
      'Created with Vektör Publishing, this digital monograph opens a 1960–2025 concrete architecture archive to researchers and students. Built around a multi-column editorial grid, keyboard-driven plan inspection, and distraction-free reading typography.',
    imageUrl: '/src/assets/images/project_editorial_web_1795020214060.jpg',
    liveUrl: 'https://github.com',
    deliverables: ['Arayüz Tasarımı', 'Tasarım Sistemi', 'Frontend Geliştirme', 'Tipografi Kurgusu'],
    deliverablesEn: ['UI Design', 'Design System', 'Frontend Engineering', 'Editorial Typography'],
    featured: false,
    published: true,
    sortOrder: 1,
  },
  {
    id: 'proj-isik-ve-beton',
    title: 'Işık ve Beton — Çağdaş Sanat Sergi Kürasyonu',
    titleEn: 'Light and Concrete — Contemporary Exhibition Curation',
    category: 'Sergi & Mekân',
    categoryEn: 'Exhibition & Space',
    year: '2025',
    client: 'Galeri Kuzey',
    role: 'Sergi & Yönlendirme Tasarımcısı',
    roleEn: 'Exhibition & Wayfinding Designer',
    summary:
      'Doğal gün ışığı alan brüt beton galeride gerçekleşen monokrom fotoğraf sergisi için mekânsal kurgu.',
    summaryEn:
      'Spatial narrative and wayfinding for a monochrome photography retrospective inside a daylight-lit raw concrete gallery.',
    description:
      'Galeri Kuzey’in yıllık retrospektifi için mekan içi ziyaretçi akışı, duvar etiketleme hiyerarşisi ve masif meşe oturma birimleri yeniden kurgulandı. Ziyaretçilerin eserlere mesafesini optimize eden aydınlatma ve sergileme düzeni sayesinde ortalama sergi gezi süresi %38 arttı.',
    descriptionEn:
      'For Galeri Kuzey’s annual retrospective, visitor circulation, wall label hierarchy, and solid oak seating modules were redesigned from the ground up, increasing average exhibition dwell time by 38%.',
    imageUrl: '/src/assets/images/project_spatial_exhibition_1795020213647.jpg',
    liveUrl: '',
    deliverables: ['Mekân Planlama', 'Yönlendirme Sistemi', 'Sergi Kataloğu'],
    deliverablesEn: ['Spatial Planning', 'Wayfinding System', 'Exhibition Catalog'],
    featured: false,
    published: true,
    sortOrder: 2,
  },
  {
    id: 'proj-synth-one',
    title: 'Synth One — Dokunsal Masaüstü Ses Arayüzü',
    titleEn: 'Synth One — Tactile Desktop Audio Interface',
    category: 'Endüstriyel Ürün',
    categoryEn: 'Industrial Product',
    year: '2025',
    client: 'Klangwerk Labs',
    role: 'Donanım Arayüzü & UX Tasarımcısı',
    roleEn: 'Hardware UI & UX Designer',
    summary:
      'Anodize alüminyum gövdeli analog sentezleyici için fiziksel kontrol düzeni ve OLED ekran tipografisi.',
    summaryEn:
      'Physical control layout and crisp OLED screen typography for an anodized-aluminum analog synthesizer.',
    description:
      'Klangwerk Labs mühendisleriyle birlikte geliştirilen Synth One, stüdyo müzisyenlerinin karanlık sahne ortamlarında bile hata yapmadan parametre yönetebilmesi için tasarlandı. Yüksek kontrastlı OLED mikro arayüzü, step sequencer tuş matrisi ve ağırlıklı master kadran ergonomisi üç prototip turunda test edildi.',
    descriptionEn:
      'Co-developed with Klangwerk Labs engineers, Synth One enables studio and live musicians to navigate parameters accurately in low-light environments through a high-contrast OLED micro-UI and weighted tactile controls.',
    imageUrl: '/src/assets/images/project_product_design_1795020214431.jpg',
    liveUrl: 'https://behance.net',
    deliverables: ['Fiziksel Kontrol Ergonomisi', 'OLED Arayüz', 'Endüstriyel Detaylandırma'],
    deliverablesEn: ['Tactile Ergonomics', 'OLED Interface', 'Industrial Detailing'],
    featured: false,
    published: true,
    sortOrder: 3,
  },
];

export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 'srv-marka',
    title: 'Marka Mimarisi ve Görsel Kimlik',
    titleEn: 'Brand Architecture & Visual Identity',
    description:
      'Yeni nesil girişimler ve köklü kurumlar için konumlandırma, logo sistemi, tipografik hiyerarşi ve basılı/dijital marka rehberleri.',
    descriptionEn:
      'Positioning, logotype systems, typographic hierarchy, and print/digital brand guidelines for emerging startups and established institutions.',
    deliverables: 'Strateji · Logotip · Ambalaj · Marka Kılavuzu',
    deliverablesEn: 'Strategy · Logotype · Packaging · Brand Guidelines',
    sortOrder: 0,
    published: true,
  },
  {
    id: 'srv-urun',
    title: 'Dijital Ürün ve Web Platformları',
    titleEn: 'Digital Products & Web Platforms',
    description:
      'Kullanıcı araştırmasından etkileşimli prototipe ve üretime hazır tasarım sistemlerine uzanan uçtan uca web ve SaaS arayüz tasarımı.',
    descriptionEn:
      'End-to-end web and SaaS interface design spanning user research, interactive prototyping, and production-ready design systems.',
    deliverables: 'UX Araştırması · UI Tasarımı · Tasarım Sistemi · React Prototipleme',
    deliverablesEn: 'UX Research · UI Design · Design Systems · React Prototyping',
    sortOrder: 1,
    published: true,
  },
  {
    id: 'srv-sanat',
    title: 'Kreatif Direktörlük ve Editoryal Kurgu',
    titleEn: 'Creative Direction & Editorial Curation',
    description:
      'Ürün lansmanları, fotoğraf çekim yönlendirmesi, sergi mekanları ve yayın tasarımları için tutarlı görsel anlatım yönetimi.',
    descriptionEn:
      'Cohesive art direction for product launches, photography shoots, exhibition spaces, and editorial publications.',
    deliverables: 'Sanat Yönetimi · Yayın Tasarımı · Mekân Yönlendirme',
    deliverablesEn: 'Art Direction · Editorial Design · Spatial Wayfinding',
    sortOrder: 2,
    published: true,
  },
];

export const DEFAULT_EXPERIENCES: ExperienceItem[] = [
  {
    id: 'exp-studio',
    period: '2023 – Günümüz',
    periodEn: '2023 – Present',
    role: 'Kurucu & Bağımsız Tasarım Direktörü',
    roleEn: 'Founder & Independent Design Director',
    company: 'Emre Kara Studio',
    summary:
      'Avrupa ve Türkiye’deki teknoloji, kültür-sanat ve donanım markalarına dijital ürün ve marka kimliği danışmanlığı.',
    summaryEn:
      'Advising technology, cultural, and hardware brands across Europe and Turkey on digital products and brand identity systems.',
    sortOrder: 0,
    published: true,
  },
  {
    id: 'exp-forma',
    period: '2020 – 2023',
    periodEn: '2020 – 2023',
    role: 'Kıdemli Ürün Tasarımcısı',
    roleEn: 'Senior Product Designer',
    company: 'Forma Digital, Berlin',
    summary:
      'Finansal teknoloji ve B2B analiz ürünleri için çok markalı tasarım sistemleri ve arayüz mimarisi liderliği.',
    summaryEn:
      'Led multi-brand design systems and interface architecture for fintech and B2B analytics products.',
    sortOrder: 1,
    published: true,
  },
  {
    id: 'exp-atolyex',
    period: '2018 – 2020',
    periodEn: '2018 – 2020',
    role: 'Görsel İletişim Tasarımcısı',
    roleEn: 'Visual Communication Designer',
    company: 'Atölye Kuzey',
    summary:
      'Müze sergileri, mimari monografiler ve bağımsız yayıncılık projeleri için editoryal tasarım ve kimlik üretimi.',
    summaryEn:
      'Crafted editorial publications, architectural monographs, and visual identities for museum exhibitions and independent presses.',
    sortOrder: 2,
    published: true,
  },
];
