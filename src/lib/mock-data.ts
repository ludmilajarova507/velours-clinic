export type ServiceCategorySlug =
  | "injectable"
  | "hardware"
  | "aesthetic"
  | "care"
  | "diagnostics";

export interface ServiceCategory {
  slug: ServiceCategorySlug;
  name: string;
  description: string;
}

export interface ServiceItem {
  id: string;
  slug: string;
  categorySlug: ServiceCategorySlug;
  name: string;
  shortDescription: string;
  fullDescription: string;
  durationMinutes: number;
  priceRub: number;
  priceFrom?: boolean;
  isPopular: boolean;
  masterSlugs: string[];
  tag?: string;
}

export interface PortfolioItem {
  id: string;
  title: string;
  caption: string;
  imageUrl: string;
  serviceTag: string;
  sessions: string;
}

export interface MasterSlotDay {
  offsetDays: number;
  slots: string[];
}

export interface MasterProfile {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  grade: string;
  experienceYears: number;
  rating: number;
  reviewsCount: number;
  nextSlotLabel: string;
  photoUrl: string;
  bio: string;
  approach: string;
  education: string[];
  specializations: string[];
  portfolio: PortfolioItem[];
  slotSchedule: MasterSlotDay[];
  serviceSlugs: string[];
}

export interface ReviewItem {
  id: string;
  masterSlug: string;
  masterName: string;
  authorName: string;
  serviceName: string;
  rating: number;
  dateLabel: string;
  comment: string;
  clinicReply?: string;
}

export const CLINIC_INFO = {
  brand: "VELOURS",
  fullName: "VELOURS Clinic",
  tagline: "Клиника эстетической косметологии и превентивной дерматологии",
  city: "Москва",
  address: "ул. Малая Бронная, 24, стр. 2",
  district: "Патриаршие пруды",
  metro: "Пушкинская / Тверская — 7 мин пешком",
  phone: "+7 (495) 018-42-90",
  phoneHref: "tel:+74950184290",
  email: "concierge@velours-clinic.ru",
  hours: "Ежедневно, 10:00 — 21:00",
  license: "Л041-01137-77/00649821",
  telegramUsername: process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || "velours_clinic_bot",
  telegramUrl: `https://t.me/${process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || "velours_clinic_bot"}`,
};

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  {
    slug: "injectable",
    name: "Инъекционная",
    description: "Сертифицированные препараты и анатомически точные техники",
  },
  {
    slug: "hardware",
    name: "Аппаратная",
    description: "Ultraformer MPT, BBL Hero, Morpheus8 нового поколения",
  },
  {
    slug: "aesthetic",
    name: "Эстетическая",
    description: "Скульптурные техники, атравматичные пилинги и лифтинг",
  },
  {
    slug: "care",
    name: "Уходы",
    description: "Клеточное восстановление, сияние и глубокая гидратация",
  },
  {
    slug: "diagnostics",
    name: "Диагностика",
    description: "3D-визуализация VISIA и персональный план преображения",
  },
];

export const SERVICES: ServiceItem[] = [
  {
    id: "srv-1",
    slug: "smas-ultraformer-mpt",
    categorySlug: "hardware",
    name: "SMAS-лифтинг Ultraformer MPT",
    shortDescription: "Безоперационная подтяжка лица и шеи с точной проработкой связок.",
    fullDescription:
      "Микроимпульсный сфокусированный ультразвук запускает неоколлагенез на глубине SMAS-слоя без реабилитации. Результат нарастает в течение 8–12 недель.",
    durationMinutes: 60,
    priceRub: 42000,
    priceFrom: true,
    isPopular: true,
    masterSlugs: ["elena-vorontsova", "marina-orlova"],
    tag: "Хит клиники",
  },
  {
    id: "srv-2",
    slug: "bbl-hero-photorejuvenation",
    categorySlug: "hardware",
    name: "Фототерапия BBL Hero Forever Young",
    shortDescription: "Выравнивание тона, удаление пигментации и сосудистой сетки.",
    fullDescription:
      "Золотой стандарт широкополосного света. Убирает тусклость, покраснения и следы фотостарения, заметно повышая плотность и чистоту кожи.",
    durationMinutes: 45,
    priceRub: 24500,
    isPopular: true,
    masterSlugs: ["marina-orlova", "victoria-gromova"],
    tag: "Без реабилитации",
  },
  {
    id: "srv-3",
    slug: "biorevitalization-profhilo",
    categorySlug: "injectable",
    name: "Биоремоделирование Profhilo",
    shortDescription: "Глубокое увлажнение и уплотнение тканей по 5 эстетическим точкам.",
    fullDescription:
      "Гибридные комплексы высоко- и низкомолекулярной гиалуроновой кислоты восстанавливают матрикс кожи без изменения мимики и лишнего объёма.",
    durationMinutes: 40,
    priceRub: 28000,
    isPopular: true,
    masterSlugs: ["elena-vorontsova", "sofia-belskaya"],
    tag: "Естественный эффект",
  },
  {
    id: "srv-4",
    slug: "contour-modeling-lips",
    categorySlug: "injectable",
    name: "Архитектурное моделирование губ",
    shortDescription: "Мягкая коррекция формы и увлажнение в авторской технике Natural Velvet.",
    fullDescription:
      "Работа ведётся микроканюлей или ультратонкими иглами с акцентом на гармоничные пропорции лица и полную естественность в движении.",
    durationMinutes: 50,
    priceRub: 25000,
    priceFrom: true,
    isPopular: true,
    masterSlugs: ["sofia-belskaya", "elena-vorontsova"],
  },
  {
    id: "srv-5",
    slug: "morpheus8-rf-lifting",
    categorySlug: "hardware",
    name: "Микроигольчатый RF Morpheus8",
    shortDescription: "Фракционное уплотнение кожи, работа с овалом, порами и постакне.",
    fullDescription:
      "Контролируемый радиочастотный прогрев на заданной глубине стимулирует синтез коллагена и эластина для выраженного лифтинг-эффекта.",
    durationMinutes: 75,
    priceRub: 46000,
    isPopular: true,
    masterSlugs: ["elena-vorontsova", "marina-orlova"],
  },
  {
    id: "srv-6",
    slug: "botulinum-therapy-full-face",
    categorySlug: "injectable",
    name: "Ботулинотерапия Full Face",
    shortDescription: "Расслабление гипертонуса мышц с сохранением живой мимики.",
    fullDescription:
      "Персональный расчёт дозировок для мягкого разглаживания межбровья, лба, периорбитальной зоны и лифтинга нижней трети.",
    durationMinutes: 40,
    priceRub: 18500,
    priceFrom: true,
    isPopular: false,
    masterSlugs: ["elena-vorontsova", "sofia-belskaya"],
  },
  {
    id: "srv-7",
    slug: "collagen-therapy-sculptra",
    categorySlug: "injectable",
    name: "Коллагеностимуляция Sculptra",
    shortDescription: "Долговременное восстановление каркаса кожи на основе полимолочной кислоты.",
    fullDescription:
      "Стимулирует собственный коллаген, постепенно возвращая плотность и свежий чёткий контур на срок до 24 месяцев.",
    durationMinutes: 60,
    priceRub: 54000,
    isPopular: false,
    masterSlugs: ["elena-vorontsova"],
  },
  {
    id: "srv-8",
    slug: "velours-glass-skin-ritual",
    categorySlug: "care",
    name: "Ритуал сияния Velours Glass Skin",
    shortDescription: "Четырёхэтапный авторский протокол перед важным событием.",
    fullDescription:
      "Деликатная энзимная эксфолиация, кислородная мезотерапия, лимфодренажный массаж и пептидная криомаска для мгновенного фарфорового сияния.",
    durationMinutes: 70,
    priceRub: 14500,
    isPopular: true,
    masterSlugs: ["victoria-gromova", "sofia-belskaya"],
    tag: "Мгновенный результат",
  },
  {
    id: "srv-9",
    slug: "biorevitalization-hydrafacial",
    categorySlug: "care",
    name: "Вакуумное обновление HydraFacial MD",
    shortDescription: "Глубокое очищение, эксфолиация и насыщение антиоксидантами.",
    fullDescription:
      "Атравматичный комплексный уход с индивидуальным подбором бустеров для выравнивания рельефа и интенсивного увлажнения.",
    durationMinutes: 55,
    priceRub: 12900,
    isPopular: false,
    masterSlugs: ["victoria-gromova", "marina-orlova"],
  },
  {
    id: "srv-10",
    slug: "prx-t33-bio-revitalizing-peel",
    categorySlug: "aesthetic",
    name: "Атравматичный пилинг PRX-T33",
    shortDescription: "Мгновенное улучшение плотности и гладкости без шелушения.",
    fullDescription:
      "Всесезонная биоревитализация без инъекций: сужение пор, осветление следов постакне и эффект гладкой, отдохнувшей кожи.",
    durationMinutes: 40,
    priceRub: 9800,
    isPopular: false,
    masterSlugs: ["victoria-gromova", "sofia-belskaya"],
  },
  {
    id: "srv-11",
    slug: "sculptural-buccal-lifting",
    categorySlug: "aesthetic",
    name: "Скульптурно-буккальный лифтинг",
    shortDescription: "Глубокая проработка мимических мышц и мгновенная снятие отёчности.",
    fullDescription:
      "Авторская ручная методика, формирующая чёткую линию скул и нижней челюсти, расслабляющая зажимы и улучшающая микроциркуляцию.",
    durationMinutes: 60,
    priceRub: 11500,
    isPopular: false,
    masterSlugs: ["victoria-gromova"],
  },
  {
    id: "srv-12",
    slug: "visia-3d-consultation",
    categorySlug: "diagnostics",
    name: "3D-диагностика VISIA + план врача",
    shortDescription: "Анализ кожи в 8 спектрах и годовая стратегия эстетического ухода.",
    fullDescription:
      "Первичная консультация врача-дерматокосметолога с аппаратным сканированием пигмента, пор, сосудов, уровня влаги и подбором домашней космецевтики.",
    durationMinutes: 45,
    priceRub: 6500,
    isPopular: false,
    masterSlugs: ["elena-vorontsova", "sofia-belskaya", "marina-orlova", "victoria-gromova"],
    tag: "С чего начать",
  },
];

export const MASTERS: MasterProfile[] = [
  {
    id: "m-elena",
    slug: "elena-vorontsova",
    name: "Елена Воронцова",
    shortName: "Е. Воронцова",
    grade: "Главный врач-дерматокосметолог",
    experienceYears: 14,
    rating: 5.0,
    reviewsCount: 128,
    nextSlotLabel: "Сегодня, 16:30",
    photoUrl: "/images/master-elena.svg",
    bio: "Основатель протоколов VELOURS Clinic, кандидат медицинских наук, международный тренер по инъекционному и аппаратному моделированию лица.",
    approach:
      "Я верю в незаметную косметологию, при которой окружающие видят ваш отдых, сияние и внутренний ресурс — но никогда не догадаются о проведённых процедурах.",
    education: [
      "Первый МГМУ им. И.М. Сеченова — лечебное дело и дерматовенерология",
      "Стажировки по эстетической медицине в Париже и Сеуле",
      "Сертифицированный эксперт Ultraformer MPT, Morpheus8 и Sculptra",
    ],
    specializations: ["SMAS-лифтинг", "Full Face", "Sculptra", "Profhilo", "Сложные коррекции"],
    portfolio: [
      {
        id: "p-e1",
        title: "Архитектурный лифтинг средней трети",
        caption: "Комбинированный протокол Ultraformer MPT + биоремоделирование Profhilo",
        imageUrl: "/images/portfolio-contour.svg",
        serviceTag: "Ultraformer MPT",
        sessions: "1 визит + контроль через 6 недель",
      },
      {
        id: "p-e2",
        title: "Сияние и плотность кожи",
        caption: "Курс биоремоделирования с сохранением естественной текстуры",
        imageUrl: "/images/portfolio-glow.svg",
        serviceTag: "Profhilo",
        sessions: "2 процедуры с интервалом 30 дней",
      },
      {
        id: "p-e3",
        title: "Лабораторная точность препаратов",
        caption: "Сертифицированные протоколы с подбором активных комплексов",
        imageUrl: "/images/treatment-editorial.svg",
        serviceTag: "Персональный протокол",
        sessions: "Индивидуальная программа",
      },
    ],
    slotSchedule: [
      { offsetDays: 0, slots: ["16:30", "18:00", "19:30"] },
      { offsetDays: 1, slots: ["11:00", "12:30", "15:00", "17:00", "19:00"] },
      { offsetDays: 2, slots: ["10:30", "13:00", "16:00", "18:30"] },
      { offsetDays: 3, slots: ["11:30", "14:00", "15:30", "18:00"] },
      { offsetDays: 4, slots: ["10:00", "12:00", "16:30", "19:00"] },
    ],
    serviceSlugs: [
      "smas-ultraformer-mpt",
      "biorevitalization-profhilo",
      "contour-modeling-lips",
      "morpheus8-rf-lifting",
      "botulinum-therapy-full-face",
      "collagen-therapy-sculptra",
      "visia-3d-consultation",
    ],
  },
  {
    id: "m-sofia",
    slug: "sofia-belskaya",
    name: "София Бельская",
    shortName: "С. Бельская",
    grade: "Ведущий врач-косметолог",
    experienceYears: 9,
    rating: 4.98,
    reviewsCount: 94,
    nextSlotLabel: "Сегодня, 14:00",
    photoUrl: "/images/master-sofia.svg",
    bio: "Специалист по деликатной контурной пластике губ, технике Natural Velvet и комплексной профилактике возрастных изменений.",
    approach:
      "Каждое лицо имеет собственный ритм и пропорции. Моя задача — подчеркнуть природную гармонию лёгкими, точными акцентами.",
    education: [
      "РНИМУ им. Н.И. Пирогова — дерматовенерология и косметология",
      "Повышение квалификации по анатомическому моделированию губ (Милан)",
      "Авторский курс по сочетанным протоколам сияния кожи",
    ],
    specializations: ["Моделирование губ", "Ботулинотерапия", "Profhilo", "PRX-T33"],
    portfolio: [
      {
        id: "p-s1",
        title: "Фарфоровая кожа без макияжа",
        caption: "Деликатное сочетание PRX-T33 и биоремоделирования",
        imageUrl: "/images/portfolio-glow.svg",
        serviceTag: "PRX-T33 + Profhilo",
        sessions: "Курс 3 процедуры",
      },
      {
        id: "p-s2",
        title: "Деликатный профиль",
        caption: "Мягкая коррекция гармонии нижней трети лица",
        imageUrl: "/images/portfolio-contour.svg",
        serviceTag: "Natural Velvet",
        sessions: "1 процедура",
      },
    ],
    slotSchedule: [
      { offsetDays: 0, slots: ["14:00", "15:30", "17:30", "19:00"] },
      { offsetDays: 1, slots: ["10:00", "11:30", "14:30", "16:30"] },
      { offsetDays: 2, slots: ["12:00", "15:00", "17:00", "19:30"] },
      { offsetDays: 3, slots: ["10:30", "13:00", "16:00"] },
      { offsetDays: 4, slots: ["11:00", "14:00", "17:30"] },
    ],
    serviceSlugs: [
      "biorevitalization-profhilo",
      "contour-modeling-lips",
      "botulinum-therapy-full-face",
      "velours-glass-skin-ritual",
      "prx-t33-bio-revitalizing-peel",
      "visia-3d-consultation",
    ],
  },
  {
    id: "m-marina",
    slug: "marina-orlova",
    name: "Марина Орлова",
    shortName: "М. Орлова",
    grade: "Эксперт аппаратной косметологии",
    experienceYears: 11,
    rating: 4.97,
    reviewsCount: 82,
    nextSlotLabel: "Завтра, 11:00",
    photoUrl: "/images/master-marina.svg",
    bio: "Врач-дерматолог, специализируется на лазерном и световом омоложении BBL Hero, RF-лифтинге Morpheus8 и работе с пигментацией.",
    approach:
      "Точная настройка параметров под фототип и ресурс кожи превращает аппаратные технологии в предсказуемый, безопасный и долгосрочный результат.",
    education: [
      "МГМСУ им. А.И. Евдокимова — лечебное дело",
      "Клиническая ординатура по дерматовенерологии",
      "Международная сертификация Sciton BBL Hero & InMode Morpheus8",
    ],
    specializations: ["BBL Hero", "Morpheus8", "Ultraformer MPT", "Пигментация", "Сосуды"],
    portfolio: [
      {
        id: "p-m1",
        title: "Чёткий овал и уплотнение дермы",
        caption: "Комплекс Morpheus8 с индивидуальными параметрами глубины",
        imageUrl: "/images/portfolio-contour.svg",
        serviceTag: "Morpheus8",
        sessions: "2 процедуры",
      },
      {
        id: "p-m2",
        title: "Ровный тон после BBL Hero",
        caption: "Устранение сосудистой сетки и фотопигментации",
        imageUrl: "/images/portfolio-glow.svg",
        serviceTag: "BBL Hero",
        sessions: "3 процедуры",
      },
    ],
    slotSchedule: [
      { offsetDays: 1, slots: ["11:00", "13:00", "15:30", "18:00"] },
      { offsetDays: 2, slots: ["10:00", "12:30", "16:00", "18:30"] },
      { offsetDays: 3, slots: ["11:30", "14:00", "17:00"] },
      { offsetDays: 4, slots: ["10:30", "13:30", "16:30", "19:30"] },
    ],
    serviceSlugs: [
      "smas-ultraformer-mpt",
      "bbl-hero-photorejuvenation",
      "morpheus8-rf-lifting",
      "biorevitalization-hydrafacial",
      "visia-3d-consultation",
    ],
  },
  {
    id: "m-victoria",
    slug: "victoria-gromova",
    name: "Виктория Громова",
    shortName: "В. Громова",
    grade: "Врач-дерматолог, эстетист",
    experienceYears: 7,
    rating: 4.99,
    reviewsCount: 67,
    nextSlotLabel: "Сегодня, 15:00",
    photoUrl: "/images/master-victoria.svg",
    bio: "Мастер уходовых и восстановительных ритуалов, диагностики VISIA 3D и подбора системного домашнего ухода для чувствительной кожи.",
    approach:
      "Здоровая барьерная функция — фундамент красоты. Начинаем с глубокого понимания кожи и выстраиваем деликатный ритуал восстановления.",
    education: [
      "СПбГМУ им. акад. И.П. Павлова — лечебное дело",
      "Специализация по эстетической и превентивной дерматологии",
      "Диплом по скульптурно-буккальному моделированию лица",
    ],
    specializations: ["Glass Skin", "HydraFacial MD", "Скульптурный лифтинг", "VISIA 3D"],
    portfolio: [
      {
        id: "p-v1",
        title: "Ритуал сияния перед съёмкой",
        caption: "Velours Glass Skin: мгновенное увлажнение и ровный рельеф",
        imageUrl: "/images/portfolio-glow.svg",
        serviceTag: "Glass Skin",
        sessions: "1 визит",
      },
      {
        id: "p-v2",
        title: "Индивидуальный подбор космецевтики",
        caption: "Протокол восстановления барьера по данным VISIA 3D",
        imageUrl: "/images/treatment-editorial.svg",
        serviceTag: "VISIA 3D",
        sessions: "Годовая программа",
      },
    ],
    slotSchedule: [
      { offsetDays: 0, slots: ["15:00", "16:45", "18:30", "19:45"] },
      { offsetDays: 1, slots: ["10:00", "12:00", "14:00", "17:00", "19:00"] },
      { offsetDays: 2, slots: ["11:00", "13:30", "16:00", "18:00"] },
      { offsetDays: 3, slots: ["10:00", "12:30", "15:00", "18:30"] },
      { offsetDays: 4, slots: ["11:30", "14:00", "16:30"] },
    ],
    serviceSlugs: [
      "bbl-hero-photorejuvenation",
      "velours-glass-skin-ritual",
      "biorevitalization-hydrafacial",
      "prx-t33-bio-revitalizing-peel",
      "sculptural-buccal-lifting",
      "visia-3d-consultation",
    ],
  },
];

export const REVIEWS: ReviewItem[] = [
  {
    id: "rev-1",
    masterSlug: "elena-vorontsova",
    masterName: "Елена Воронцова",
    authorName: "Анастасия К.",
    serviceName: "SMAS-лифтинг Ultraformer MPT",
    rating: 5,
    dateLabel: "12 декабря 2026",
    comment:
      "Невероятная атмосфера тишины и эстетики. Елена подробно разобрала мою 3D-диагностику и отговорила от лишней процедуры — оставили только то, что действительно нужно. Через месяц овал стал заметно чётче, при этом лицо абсолютно живое.",
    clinicReply:
      "Благодарим, Анастасия! Для нас важно беречь естественную индивидуальность каждого пациента. Будем рады видеть вас на контрольном осмотре.",
  },
  {
    id: "rev-2",
    masterSlug: "sofia-belskaya",
    masterName: "София Бельская",
    authorName: "Валерия М.",
    serviceName: "Архитектурное моделирование губ",
    rating: 5,
    dateLabel: "5 декабря 2026",
    comment:
      "Очень боялась неестественного объёма, но София сделала именно тот деликатный эффект, о котором я мечтала. Ушла сухость, появился красивый мягкий контур — подруги спросили только, каким блеском я пользуюсь.",
    clinicReply:
      "Спасибо за доверие, Валерия! Техника Natural Velvet создана именно для такого деликатного результата.",
  },
  {
    id: "rev-3",
    masterSlug: "marina-orlova",
    masterName: "Марина Орлова",
    authorName: "Екатерина Л.",
    serviceName: "Фототерапия BBL Hero Forever Young",
    rating: 5,
    dateLabel: "28 ноября 2026",
    comment:
      "После курса из трёх процедур BBL Hero я впервые за много лет отказалась от тонального крема. Кожа ровная, светится, сосудики у крыльев носа полностью ушли. Очень удобная запись и напоминания прямо в Telegram.",
  },
  {
    id: "rev-4",
    masterSlug: "victoria-gromova",
    masterName: "Виктория Громова",
    authorName: "Полина Д.",
    serviceName: "Ритуал сияния Velours Glass Skin",
    rating: 5,
    dateLabel: "19 ноября 2026",
    comment:
      "Делала ритуал перед важным ужином — полтора часа абсолютного покоя, а потом отражение в зеркале просто восхитило. Кожа гладкая, напитанная, без единого следа усталости.",
  },
  {
    id: "rev-5",
    masterSlug: "elena-vorontsova",
    masterName: "Елена Воронцова",
    authorName: "Ольга С.",
    serviceName: "Биоремоделирование Profhilo",
    rating: 5,
    dateLabel: "9 ноября 2026",
    comment:
      "Профессионализм высочайшего уровня от ресепшена до кабинета. Всё стерильно, спокойно, без спешки. Кожа после двух сеансов Profhilo стала невероятно плотной и бархатистой.",
  },
  {
    id: "rev-6",
    masterSlug: "marina-orlova",
    masterName: "Марина Орлова",
    authorName: "Дарья Р.",
    serviceName: "Микроигольчатый RF Morpheus8",
    rating: 5,
    dateLabel: "2 ноября 2026",
    comment:
      "Марина тщательно подобрала анестезию и параметры — прошло максимально комфортно. Поры сузились, нижняя треть заметно подтянулась, а подробный план восстановления помог быстро вернуться к графику.",
  },
];

export const CLINIC_ADVANTAGES = [
  {
    index: "01",
    title: "Медицинская точность",
    description:
      "Приём ведут врачи-дерматовенерологи с высшим медицинским образованием и регулярной международной практикой.",
  },
  {
    index: "02",
    title: "Оригинальные препараты",
    description:
      "Работаем только с сертифицированными в РФ препаратами и оборудованием класса Gold Standard с проверкой маркировки при пациенте.",
  },
  {
    index: "03",
    title: "Индивидуальные протоколы",
    description:
      "Каждый план строится по данным 3D-диагностики VISIA — без шаблонных решений и навязанных процедур.",
  },
  {
    index: "04",
    title: "Тихая роскошь и приватность",
    description:
      "Закрытые кабинеты на Патриарших прудах, отсутствие очередей, отдельный вход и деликатный консьерж-сервис в Telegram.",
  },
];

export const CLINIC_EQUIPMENT = [
  {
    name: "Ultraformer MPT",
    origin: "Южная Корея",
    purpose: "Микроимпульсный SMAS-лифтинг без реабилитации",
  },
  {
    name: "Sciton BBL Hero",
    origin: "США",
    purpose: "Широкополосный свет для тона, пигмента и сосудов",
  },
  {
    name: "InMode Morpheus8",
    origin: "Израиль",
    purpose: "Фракционное микроигольчатое RF-омоложение",
  },
  {
    name: "Canfield VISIA 3D",
    origin: "США",
    purpose: "Диагностика кожи в 8 оптических спектрах",
  },
];

export function getMasterBySlug(slug: string): MasterProfile | undefined {
  return MASTERS.find((m) => m.slug === slug);
}

export function getServiceBySlug(slug: string): ServiceItem | undefined {
  return SERVICES.find((s) => s.slug === slug);
}

export function getServicesForMaster(master: MasterProfile): ServiceItem[] {
  return SERVICES.filter((s) => master.serviceSlugs.includes(s.slug));
}

export function getMastersForService(service: ServiceItem): MasterProfile[] {
  return MASTERS.filter((m) => service.masterSlugs.includes(m.slug));
}

export function getReviewsForMaster(slug: string): ReviewItem[] {
  return REVIEWS.filter((r) => r.masterSlug === slug);
}
