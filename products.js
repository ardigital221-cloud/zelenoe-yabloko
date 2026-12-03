// Каталог-заглушка. Замените на реальный ассортимент (бренды, цены, фото).
const STORE_NAME = "Зелёное Яблоко";
const STORE_TAGLINE = "beauty store";
const STORE_ADDRESS = "г. Павлодар, ул. Сатпаева, 37";

const CATEGORIES = [
  { id: "face",   name: "Уход за лицом",    color: "#f6d9d2" },
  { id: "makeup", name: "Макияж",           color: "#f3c9d6" },
  { id: "body",   name: "Уход за телом",    color: "#e6dcf3" },
  { id: "hair",   name: "Волосы",           color: "#d9e8e1" },
  { id: "spf",    name: "Солнцезащита",     color: "#fbe7c4" },
  { id: "korea",  name: "Корейская косметика", color: "#dfe9f7" },
];

const PRODUCTS = [
  { id: 1,  brand: "Aqualis",   name: "Увлажняющая сыворотка с гиалуроновой кислотой", cat: "face",   type: "dropper",  color: "#9fd3e6", price: 8900,  old: 11900, rating: 4.8, reviews: 312, volume: "30 мл",  tags: ["hit"] },
  { id: 2,  brand: "Aqualis",   name: "Крем для лица с церамидами", cat: "face",   type: "jar",      color: "#cfe7ef", price: 10500, rating: 4.7, reviews: 188, volume: "50 мл", tags: [] },
  { id: 3,  brand: "Velvé",     name: "Мягкая пенка для умывания", cat: "face",   type: "tube",     color: "#f2c4b8", price: 5400,  rating: 4.6, reviews: 421, volume: "150 мл", tags: ["hit"] },
  { id: 4,  brand: "Velvé",     name: "Тонер с ниацинамидом 5%", cat: "face",   type: "bottle",   color: "#f7d6a8", price: 7200,  old: 8600, rating: 4.5, reviews: 97, volume: "200 мл", tags: [] },
  { id: 5,  brand: "Nordlys",   name: "Ночная сыворотка с ретинолом 0.3%", cat: "face",   type: "dropper",  color: "#c9b6e4", price: 13900, rating: 4.9, reviews: 156, volume: "30 мл", tags: ["new"] },
  { id: 6,  brand: "Nordlys",   name: "Гель для кожи вокруг глаз", cat: "face",   type: "tube",     color: "#d8e3f0", price: 9800,  rating: 4.4, reviews: 63, volume: "15 мл", tags: [] },
  { id: 7,  brand: "Rouge&Co",  name: "Матовая помада «Пыльная роза»", cat: "makeup", type: "lipstick", color: "#c46b7a", price: 6500,  rating: 4.7, reviews: 534, volume: "3.5 г", tags: ["hit"] },
  { id: 8,  brand: "Rouge&Co",  name: "Палетка теней «Тёплый нюд», 12 оттенков", cat: "makeup", type: "palette",  color: "#d9a37f", price: 15900, old: 18900, rating: 4.8, reviews: 276, volume: "12 × 1.2 г", tags: ["hit"] },
  { id: 9,  brand: "Lumen",     name: "Тональный флюид с эффектом сияния", cat: "makeup", type: "bottle",   color: "#e8c3a3", price: 12400, rating: 4.5, reviews: 211, volume: "30 мл", tags: [] },
  { id: 10, brand: "Lumen",     name: "Объёмная тушь для ресниц", cat: "makeup", type: "lipstick", color: "#2b2b33", price: 7900,  rating: 4.6, reviews: 389, volume: "9 мл", tags: ["new"] },
  { id: 11, brand: "Rouge&Co",  name: "Кремовые румяна «Персик»", cat: "makeup", type: "jar",      color: "#f2a58e", price: 6900,  rating: 4.4, reviews: 88, volume: "6 г", tags: [] },
  { id: 12, brand: "Soleia",    name: "Масло для тела с ароматом ванили", cat: "body",   type: "bottle",   color: "#f3d9a4", price: 8400,  rating: 4.7, reviews: 143, volume: "100 мл", tags: [] },
  { id: 13, brand: "Soleia",    name: "Сахарный скраб «Кокос и лайм»", cat: "body",   type: "jar",      color: "#e9f0d0", price: 6200,  old: 7400, rating: 4.6, reviews: 201, volume: "250 г", tags: ["hit"] },
  { id: 14, brand: "Velvé",     name: "Крем для рук с маслом ши", cat: "body",   type: "tube",     color: "#f6e1cf", price: 3200,  rating: 4.8, reviews: 612, volume: "75 мл", tags: [] },
  { id: 15, brand: "Soleia",    name: "Парфюмированный мист для тела", cat: "body",   type: "mist",     color: "#f4bfd0", price: 9600,  rating: 4.5, reviews: 77, volume: "150 мл", tags: ["new"] },
  { id: 16, brand: "Kerasilk",  name: "Восстанавливающий шампунь", cat: "hair",   type: "bottle",   color: "#c7e2d4", price: 7800,  rating: 4.5, reviews: 164, volume: "300 мл", tags: [] },
  { id: 17, brand: "Kerasilk",  name: "Маска для волос с кератином", cat: "hair",   type: "jar",      color: "#b9d6c8", price: 9900,  old: 11500, rating: 4.7, reviews: 129, volume: "200 мл", tags: ["hit"] },
  { id: 18, brand: "Kerasilk",  name: "Несмываемый спрей-термозащита", cat: "hair",   type: "mist",     color: "#dbe9e3", price: 8300,  rating: 4.4, reviews: 58, volume: "150 мл", tags: [] },
  { id: 19, brand: "Soleia",    name: "Солнцезащитный крем для лица SPF 50", cat: "spf",    type: "tube",     color: "#fbd98f", price: 9200,  rating: 4.8, reviews: 347, volume: "50 мл", tags: ["hit"] },
  { id: 20, brand: "Aqualis",   name: "Невидимый спрей SPF 30 для тела", cat: "spf",    type: "mist",     color: "#ffe6ad", price: 10800, rating: 4.5, reviews: 92, volume: "200 мл", tags: ["new"] },
  { id: 21, brand: "Hanbit",    name: "Тканевые маски с центеллой, 10 шт.", cat: "korea",  type: "palette",  color: "#b8dcc3", price: 6900,  old: 8900, rating: 4.7, reviews: 455, volume: "10 × 25 мл", tags: ["hit"] },
  { id: 22, brand: "Hanbit",    name: "Эссенция с муцином улитки", cat: "korea",  type: "bottle",   color: "#e3ecf7", price: 11200, rating: 4.8, reviews: 268, volume: "100 мл", tags: [] },
  { id: 23, brand: "Hanbit",    name: "Гидрофильное масло с рисом", cat: "korea",  type: "bottle",   color: "#f1e8d8", price: 8700,  rating: 4.6, reviews: 133, volume: "200 мл", tags: ["new"] },
  { id: 24, brand: "Hanbit",    name: "Патчи для глаз с жемчугом, 60 шт.", cat: "korea",  type: "jar",      color: "#e8e1f2", price: 5900,  rating: 4.5, reviews: 310, volume: "60 шт.", tags: [] },
];

// Общие тексты для карточки товара (заглушки)
const DEFAULT_DESC = "Подходит для ежедневного использования. Формула протестирована дерматологами, не содержит парабенов и отдушек, раздражающих кожу.";
const DEFAULT_USE = "Нанесите небольшое количество на очищенную кожу лёгкими движениями. Используйте утром и/или вечером.";
