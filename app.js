/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const app = $("#app");
const fmt = (n) => n.toLocaleString("ru-RU").replace(/,/g, " ") + " ₸";
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const byId = (id) => PRODUCTS.find((p) => p.id === Number(id));
const catName = (id) => (CATEGORIES.find((c) => c.id === id) || {}).name || "";
const FREE_SHIP = 15000;
const SHIP_PRICE = 1500;

const store = {
  get(key, def) { try { return JSON.parse(localStorage.getItem(key)) ?? def; } catch { return def; } },
  set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} },
};
let cart = store.get("cart", {});      // { id: qty }
let favs = store.get("favs", []);      // [id]

/* ---------- product art (SVG-заглушки вместо фото) ---------- */
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, v + amt));
  return "#" + ((c(n >> 16) << 16) | (c((n >> 8) & 255) << 8) | c(n & 255)).toString(16).padStart(6, "0");
}
function art(type, color) {
  const d = shade(color, -45), l = shade(color, 40), cap = "#2a2226", gold = "#c9a46a";
  const shapes = {
    dropper: `<rect x="70" y="80" width="60" height="95" rx="14" fill="${color}"/><rect x="78" y="88" width="10" height="70" rx="5" fill="${l}" opacity=".7"/><rect x="85" y="58" width="30" height="24" rx="4" fill="${gold}"/><ellipse cx="100" cy="42" rx="14" ry="20" fill="${cap}"/>`,
    jar: `<rect x="45" y="95" width="110" height="70" rx="18" fill="${color}"/><rect x="40" y="72" width="120" height="30" rx="10" fill="${d}"/><rect x="55" y="110" width="12" height="40" rx="6" fill="${l}" opacity=".7"/>`,
    tube: `<path d="M72 40 L128 40 L120 150 L80 150 Z" fill="${color}"/><rect x="78" y="150" width="44" height="26" rx="6" fill="${d}"/><rect x="70" y="34" width="60" height="10" rx="3" fill="${d}"/><rect x="84" y="56" width="8" height="70" rx="4" fill="${l}" opacity=".7"/>`,
    bottle: `<rect x="62" y="70" width="76" height="108" rx="16" fill="${color}"/><rect x="88" y="44" width="24" height="28" rx="4" fill="${d}"/><rect x="80" y="30" width="40" height="16" rx="5" fill="${cap}"/><rect x="72" y="82" width="10" height="80" rx="5" fill="${l}" opacity=".7"/>`,
    mist: `<rect x="68" y="68" width="64" height="110" rx="30" fill="${color}"/><rect x="88" y="44" width="24" height="26" rx="4" fill="${gold}"/><rect x="84" y="28" width="32" height="18" rx="6" fill="${cap}"/><rect x="116" y="34" width="14" height="6" rx="3" fill="${cap}"/><rect x="78" y="86" width="9" height="70" rx="4.5" fill="${l}" opacity=".7"/>`,
    lipstick: `<rect x="78" y="105" width="44" height="72" rx="6" fill="${cap}"/><rect x="82" y="88" width="36" height="20" rx="3" fill="${gold}"/><path d="M86 88 L86 46 Q100 26 114 40 L114 88 Z" fill="${color}"/><rect x="90" y="50" width="6" height="34" rx="3" fill="${l}" opacity=".6"/>`,
    apple: `<path d="M100 62c-15-15-58-14-66 24-8 40 20 92 46 92 9 0 13-5 20-5s11 5 20 5c26 0 54-52 46-92-8-38-51-39-66-24z" fill="${color}"/><path d="M100 62c-15-15-58-14-66 24-4 20 1 42 10 60 4-38 24-70 56-84z" fill="${l}" opacity=".35"/><path d="M100 64c0-18 4-32 16-42" stroke="#3d6b2a" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M110 40c12-20 40-22 50-8-14 16-38 18-50 8z" fill="#2e6b34"/><ellipse cx="62" cy="98" rx="9" ry="18" fill="#fff" opacity=".4" transform="rotate(18 62 98)"/>`,
    palette: `<rect x="30" y="55" width="140" height="100" rx="14" fill="${cap}"/><circle cx="65" cy="88" r="15" fill="${color}"/><circle cx="100" cy="88" r="15" fill="${d}"/><circle cx="135" cy="88" r="15" fill="${l}"/><circle cx="65" cy="124" r="15" fill="${l}"/><circle cx="100" cy="124" r="15" fill="${color}"/><circle cx="135" cy="124" r="15" fill="${d}"/>`,
  };
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><ellipse cx="100" cy="182" rx="56" ry="7" fill="#000" opacity=".06"/>${shapes[type] || shapes.bottle}</svg>`;
}
const tint = (p) => shade(p.color, 70);

/* ---------- shared UI ---------- */
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove("show"), 2200);
}
function stars(r) { return `<span>★</span> ${r.toFixed(1)}`; }
function priceHtml(p) {
  return `<div class="price ${p.old ? "price--sale" : ""}"><b>${fmt(p.price)}</b>${p.old ? `<s>${fmt(p.old)}</s>` : ""}</div>`;
}
function tagsHtml(p) {
  const t = [];
  if (p.old) t.push(`<span class="tag tag--sale">−${Math.round((1 - p.price / p.old) * 100)}%</span>`);
  if (p.tags.includes("hit")) t.push(`<span class="tag tag--hit">Хит</span>`);
  if (p.tags.includes("new")) t.push(`<span class="tag tag--new">Новинка</span>`);
  return `<div class="tags">${t.join("")}</div>`;
}
function card(p) {
  const fav = favs.includes(p.id);
  return `<article class="card">
    ${tagsHtml(p)}
    <button class="fav ${fav ? "on" : ""}" data-fav="${p.id}" aria-label="В избранное">${fav ? "♥" : "♡"}</button>
    <a href="#/product/${p.id}" class="card__img" style="background:${tint(p)}">${art(p.type, p.color)}</a>
    <div class="card__brand">${esc(p.brand)}</div>
    <a href="#/product/${p.id}" class="card__name">${esc(p.name)}</a>
    <div class="card__rating">${stars(p.rating)} · ${p.reviews} отзывов</div>
    ${priceHtml(p)}
    <button class="btn btn--small" data-add="${p.id}">${cart[p.id] ? "В корзине ✓" : "В корзину"}</button>
  </article>`;
}
function updateBadges() {
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  const cc = $("#cartCount"), fc = $("#favCount");
  cc.textContent = count; cc.hidden = !count;
  fc.textContent = favs.length; fc.hidden = !favs.length;
}
function addToCart(id, qty = 1) {
  cart[id] = (cart[id] || 0) + qty;
  store.set("cart", cart);
  updateBadges();
  toast(`Добавлено в корзину: ${byId(id).name}`);
}
function toggleFav(id) {
  id = Number(id);
  favs = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id];
  store.set("favs", favs);
  updateBadges();
  toast(favs.includes(id) ? "Добавлено в избранное" : "Удалено из избранного");
}
function cartTotals(delivery) {
  const items = Object.entries(cart).map(([id, qty]) => ({ p: byId(id), qty })).filter((x) => x.p);
  const sum = items.reduce((a, x) => a + x.p.price * x.qty, 0);
  const saved = items.reduce((a, x) => a + ((x.p.old || x.p.price) - x.p.price) * x.qty, 0);
  // те же правила, что в server/orders.gs
  const ship = sum === 0 || sum >= FREE_SHIP || delivery === "pickup" ? 0 : SHIP_PRICE;
  return { items, sum, saved, ship, total: sum + ship };
}

/* ---------- pages ---------- */
function pageHome() {
  const hits = PRODUCTS.filter((p) => p.tags.includes("hit")).slice(0, 8);
  const news = PRODUCTS.filter((p) => p.tags.includes("new")).slice(0, 4);
  const firstOf = (cat) => PRODUCTS.find((p) => p.cat === cat);
  return `
  <section class="hero">
    <div class="hero__main">
      <div class="hero__eyebrow">Зимняя коллекция</div>
      <h1>Уход, который<br>видно сразу</h1>
      <p>Сыворотки, кремы и декоративная косметика — только оригинальная продукция с доставкой по Казахстану.</p>
      <div><a href="#/catalog" class="btn">Перейти в каталог</a></div>
      <div class="hero__art">${art("apple", "#7cc04f")}</div>
    </div>
    <div class="hero__side">
      <a href="#/catalog?sale=1" class="promo" style="background:#fde6d9"><b>Скидки до −25%</b><span>на хиты ухода и макияжа</span></a>
      <a href="#/catalog?cat=korea" class="promo" style="background:#e2f1e4"><b>Корейская косметика</b><span>маски, эссенции, патчи</span></a>
    </div>
  </section>

  <section class="section">
    <div class="section__head"><h2>Категории</h2><a class="link" href="#/catalog">Весь каталог →</a></div>
    <div class="cats">${CATEGORIES.map((c) => {
      const p = firstOf(c.id);
      return `<a class="cat" href="#/catalog?cat=${c.id}" style="background:${c.color}">${art(p.type, p.color)}<b>${c.name}</b></a>`;
    }).join("")}</div>
  </section>

  <section class="section">
    <div class="section__head"><h2>Хиты продаж</h2><a class="link" href="#/catalog?sort=popular">Смотреть все →</a></div>
    <div class="grid">${hits.map(card).join("")}</div>
  </section>

  <section class="section">
    <div class="section__head"><h2>Новинки</h2><a class="link" href="#/catalog?sort=new">Смотреть все →</a></div>
    <div class="grid">${news.map(card).join("")}</div>
  </section>`;
}

function pageCatalog(params) {
  const cat = params.get("cat") || "";
  const q = (params.get("q") || "").trim();
  const sale = params.get("sale") === "1";
  const sort = params.get("sort") || "popular";
  const brands = (params.get("brand") || "").split(",").filter(Boolean);
  const min = Number(params.get("min")) || 0;
  const max = Number(params.get("max")) || 0;

  let list = PRODUCTS.filter((p) =>
    (!cat || p.cat === cat) &&
    (!sale || p.old) &&
    (!brands.length || brands.includes(p.brand)) &&
    (!min || p.price >= min) &&
    (!max || p.price <= max) &&
    (!q || (p.name + " " + p.brand + " " + catName(p.cat)).toLowerCase().includes(q.toLowerCase()))
  );
  const sorters = {
    popular: (a, b) => b.reviews - a.reviews,
    cheap: (a, b) => a.price - b.price,
    expensive: (a, b) => b.price - a.price,
    rating: (a, b) => b.rating - a.rating,
    new: (a, b) => b.tags.includes("new") - a.tags.includes("new") || b.id - a.id,
  };
  list.sort(sorters[sort] || sorters.popular);

  const allBrands = [...new Set(PRODUCTS.filter((p) => !cat || p.cat === cat).map((p) => p.brand))].sort();
  const title = q ? `Поиск: «${esc(q)}»` : sale ? "Скидки" : cat ? catName(cat) : "Весь каталог";

  return `
  <div class="crumbs"><a href="#/">Главная</a> / ${title}</div>
  <h1>${title}</h1>
  <div class="catalog">
    <aside class="filters" id="filters">
      <h4>Категория</h4>
      <label><input type="radio" name="cat" value="" ${!cat ? "checked" : ""}> Все</label>
      ${CATEGORIES.map((c) => `<label><input type="radio" name="cat" value="${c.id}" ${cat === c.id ? "checked" : ""}> ${c.name}</label>`).join("")}
      <h4>Бренд</h4>
      ${allBrands.map((b) => `<label><input type="checkbox" name="brand" value="${esc(b)}" ${brands.includes(b) ? "checked" : ""}> ${esc(b)}</label>`).join("")}
      <h4>Цена, ₸</h4>
      <div class="range"><input type="number" name="min" placeholder="от" value="${min || ""}"><input type="number" name="max" placeholder="до" value="${max || ""}"></div>
      <h4>Акции</h4>
      <label><input type="checkbox" name="sale" ${sale ? "checked" : ""}> Только со скидкой</label>
      <button class="btn btn--ghost btn--small btn--block" style="margin-top:18px" data-reset>Сбросить фильтры</button>
    </aside>
    <div>
      <div class="toolbar">
        <button class="btn btn--ghost btn--small filters-toggle" data-toggle-filters>Фильтры</button>
        <span class="muted">${list.length} ${plural(list.length, "товар", "товара", "товаров")}</span>
        <select id="sort" aria-label="Сортировка">
          <option value="popular">Популярные</option>
          <option value="rating">По рейтингу</option>
          <option value="cheap">Сначала дешевле</option>
          <option value="expensive">Сначала дороже</option>
          <option value="new">Новинки</option>
        </select>
      </div>
      ${list.length ? `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">${list.map(card).join("")}</div>`
        : `<div class="empty"><h3>Ничего не нашлось</h3><p class="muted">Попробуйте изменить запрос или сбросить фильтры.</p><button class="btn" data-reset>Сбросить</button></div>`}
    </div>
  </div>`;
}
function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
  return many;
}

function pageProduct(id) {
  const p = byId(id);
  if (!p) return pageNotFound();
  const related = PRODUCTS.filter((x) => x.cat === p.cat && x.id !== p.id).slice(0, 4);
  const fav = favs.includes(p.id);
  return `
  <div class="crumbs"><a href="#/">Главная</a> / <a href="#/catalog?cat=${p.cat}">${catName(p.cat)}</a> / ${esc(p.brand)}</div>
  <div class="pdp">
    <div class="pdp__img" style="background:${tint(p)}">${art(p.type, p.color)}</div>
    <div>
      <div class="pdp__brand">${esc(p.brand)}</div>
      <h1>${esc(p.name)}</h1>
      <div class="pdp__meta"><span class="card__rating">${stars(p.rating)} · ${p.reviews} отзывов</span><span>Объём: ${p.volume}</span><span>Арт. ${String(p.id).padStart(6, "0")}</span></div>
      ${priceHtml(p)}
      <div class="pdp__buy">
        <div class="qty"><button data-qty="-1" aria-label="Меньше">−</button><span id="qty">1</span><button data-qty="1" aria-label="Больше">+</button></div>
        <button class="btn" data-add-qty="${p.id}">В корзину</button>
        <button class="btn btn--ghost" data-fav="${p.id}">${fav ? "♥ В избранном" : "♡ В избранное"}</button>
      </div>
      <div class="perks">
        <div>🚚 Курьером по Павлодару, по Казахстану — Казпочтой 2–5 дней. Самовывоз: ${STORE_ADDRESS}</div>
        <div>✅ Только оригинальная продукция от официальных поставщиков</div>
        <div>🎁 Пробник в подарок к каждому заказу</div>
      </div>
      <details open><summary>Описание</summary><p>${DEFAULT_DESC}</p></details>
      <details><summary>Способ применения</summary><p>${DEFAULT_USE}</p></details>
      <details><summary>Состав</summary><p>Состав будет указан после загрузки реального ассортимента.</p></details>
    </div>
  </div>
  ${related.length ? `<section class="section"><div class="section__head"><h2>Похожие товары</h2></div><div class="grid">${related.map(card).join("")}</div></section>` : ""}`;
}

function pageFavorites() {
  const list = favs.map(byId).filter(Boolean);
  return `<div class="crumbs"><a href="#/">Главная</a> / Избранное</div><h1>Избранное</h1>
  ${list.length ? `<div class="grid" style="margin-bottom:64px">${list.map(card).join("")}</div>`
    : `<div class="empty" style="margin-bottom:64px"><h3>Пока пусто</h3><p class="muted">Нажмите ♡ на товаре, чтобы сохранить его здесь.</p><a href="#/catalog" class="btn">В каталог</a></div>`}`;
}

function summaryHtml(t, cta) {
  const left = FREE_SHIP - t.sum;
  return `<aside class="summary">
    <h3 style="font-family:var(--sans);font-size:18px">Ваш заказ</h3>
    <div class="summary__row"><span>Товары</span><span>${fmt(t.sum + t.saved)}</span></div>
    ${t.saved ? `<div class="summary__row" style="color:var(--sale)"><span>Скидка</span><span>−${fmt(t.saved)}</span></div>` : ""}
    <div class="summary__row"><span>Доставка</span><span>${t.ship ? fmt(t.ship) : "бесплатно"}</span></div>
    ${left > 0 ? `<p class="muted" style="font-size:13px;margin:8px 0 0">Ещё ${fmt(left)} до бесплатной доставки</p><div class="progress"><div style="width:${Math.min(100, (t.sum / FREE_SHIP) * 100)}%"></div></div>` : ""}
    <div class="summary__row summary__total"><span>Итого</span><span>${fmt(t.total)}</span></div>
    ${cta}
  </aside>`;
}

function pageCart() {
  const t = cartTotals();
  if (!t.items.length) {
    return `<div class="crumbs"><a href="#/">Главная</a> / Корзина</div><h1>Корзина</h1>
    <div class="empty" style="margin-bottom:64px"><h3>Корзина пуста</h3><p class="muted">Загляните в каталог — там много интересного.</p><a href="#/catalog" class="btn">В каталог</a></div>`;
  }
  return `<div class="crumbs"><a href="#/">Главная</a> / Корзина</div><h1>Корзина</h1>
  <div class="cart">
    <div>${t.items.map(({ p, qty }) => `
      <div class="cart__item">
        <a href="#/product/${p.id}" class="card__img" style="background:${tint(p)}">${art(p.type, p.color)}</a>
        <div>
          <div class="card__brand">${esc(p.brand)}</div>
          <a href="#/product/${p.id}">${esc(p.name)}</a>
          <div class="muted" style="font-size:13px">${p.volume} · ${fmt(p.price)} за шт.</div>
          <button class="cart__remove" data-remove="${p.id}">Удалить</button>
        </div>
        <div style="display:grid;gap:8px;justify-items:end">
          <div class="qty"><button data-cart-qty="${p.id}" data-d="-1" aria-label="Меньше">−</button><span>${qty}</span><button data-cart-qty="${p.id}" data-d="1" aria-label="Больше">+</button></div>
          <b>${fmt(p.price * qty)}</b>
        </div>
      </div>`).join("")}
    </div>
    ${summaryHtml(t, `<a href="#/checkout" class="btn btn--block" style="margin-top:16px">Оформить заказ</a>`)}
  </div>`;
}

function pageCheckout() {
  const t = cartTotals();
  if (!t.items.length) { location.hash = "#/cart"; return ""; }
  return `<div class="crumbs"><a href="#/">Главная</a> / <a href="#/cart">Корзина</a> / Оформление</div><h1>Оформление заказа</h1>
  <form class="cart" id="checkoutForm" novalidate>
    <div>
      <div class="panel"><h3>1. Контакты</h3><div class="form">
        <div class="form__row">
          <label class="field">Имя<input name="name" required autocomplete="given-name"></label>
          <label class="field">Телефон<input name="phone" type="tel" required placeholder="+7 (___) ___-__-__" autocomplete="tel"></label>
        </div>
        <label class="field">E-mail (для чека)<input name="email" type="email" autocomplete="email"></label>
        <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">
      </div></div>
      <div class="panel"><h3>2. Доставка</h3><div class="form">
        <div class="choice">
          <label><input type="radio" name="delivery" value="courier" checked><span>Курьер<small>по Павлодару</small></span></label>
          <label><input type="radio" name="delivery" value="pickup"><span>Самовывоз<small>${STORE_ADDRESS}, бесплатно</small></span></label>
          <label><input type="radio" name="delivery" value="kazpost"><span>Казпочта<small>2–5 дней по Казахстану</small></span></label>
        </div>
        <div class="form__row">
          <label class="field">Город<select name="city"><option>Павлодар</option><option>Экибастуз</option><option>Астана</option><option>Алматы</option><option>Караганда</option><option>Шымкент</option><option>Другой город</option></select></label>
          <label class="field">Адрес<input name="address" placeholder="Улица, дом, квартира" autocomplete="street-address"></label>
        </div>
        <label class="field">Комментарий<textarea name="comment" rows="2"></textarea></label>
      </div></div>
      <div class="panel"><h3>3. Оплата</h3>
        <div class="choice">
          <label><input type="radio" name="pay" value="kaspi" checked><span>Kaspi<small>оплата по счёту в приложении</small></span></label>
          <label><input type="radio" name="pay" value="card"><span>Картой онлайн<small>Visa, Mastercard</small></span></label>
          <label><input type="radio" name="pay" value="cash"><span>При получении<small>наличными или картой</small></span></label>
        </div>
        <p class="muted" style="font-size:13px;margin:12px 0 0">${ORDER_ENDPOINT ? "Онлайн-оплата пока не подключена: менеджер позвонит, подтвердит заказ и пришлёт счёт." : "Демо-режим: приём заказов ещё не настроен, заказ никуда не отправится."}</p>
      </div>
    </div>
    ${summaryHtml(t, CHECKOUT_CTA)}
  </form>`;
}
const CHECKOUT_CTA = `<button type="submit" class="btn btn--block" style="margin-top:16px">Подтвердить заказ</button>`;

function pageSuccess(num) {
  const demo = String(num).startsWith("DEMO");
  return `<div class="success"><div class="success__icon">💐</div><h1>Спасибо за заказ!</h1>
  <p>Номер заказа: <b>${esc(num)}</b>.<br>Менеджер свяжется с вами для подтверждения.</p>
  ${demo ? `<p class="muted" style="font-size:13px">Демо-режим: заказ никуда не отправлен.</p>` : ""}
  <a href="#/" class="btn">На главную</a></div>`;
}

const INFO = {
  delivery: ["Доставка и оплата", `<p>Курьером по Павлодару. По Казахстану — Казпочтой, 2–5 дней. Самовывоз из магазина (${STORE_ADDRESS}) — бесплатно.</p><p>Бесплатная доставка при заказе от 15 000 ₸, иначе — 1 500 ₸.</p><p>Оплата: Kaspi, банковской картой онлайн или при получении.</p>`],
  returns: ["Возврат", "<p>Косметика надлежащего качества возврату не подлежит, если упаковка вскрыта. Если товар пришёл повреждённым или не тем — напишите нам в течение 14 дней, мы заменим его или вернём деньги.</p>"],
  contacts: ["Контакты", `<p>Адрес магазина: <b>${STORE_ADDRESS}</b></p><p>Телефон будет добавлен.</p><p>График работы службы поддержки: ежедневно с 10:00 до 21:00.</p>`],
};
function pageInfo(key) {
  const i = INFO[key];
  if (!i) return pageNotFound();
  return `<div class="crumbs"><a href="#/">Главная</a> / ${i[0]}</div><div class="info"><h1>${i[0]}</h1>${i[1]}</div>`;
}
function pageNotFound() {
  return `<div class="success"><h1>Страница не найдена</h1><a href="#/" class="btn">На главную</a></div>`;
}

/* ---------- router ---------- */
function parseHash() {
  const raw = location.hash.slice(1) || "/";
  const [path, query] = raw.split("?");
  return { parts: path.split("/").filter(Boolean), params: new URLSearchParams(query || "") };
}
function render() {
  const { parts, params } = parseHash();
  const [page, arg] = parts;
  const html = {
    undefined: pageHome,
    catalog: () => pageCatalog(params),
    product: () => pageProduct(arg),
    favorites: pageFavorites,
    cart: pageCart,
    checkout: pageCheckout,
    success: () => pageSuccess(arg),
    info: () => pageInfo(arg),
  }[page];
  app.innerHTML = (html || pageNotFound)();
  const sort = $("#sort");
  if (sort) sort.value = params.get("sort") || "popular";
  $("#searchInput").value = page === "catalog" ? params.get("q") || "" : "";
  document.querySelectorAll("#catnavRow a").forEach((a) => a.classList.toggle("active", page === "catalog" && a.dataset.cat === (params.get("cat") || "") && !params.get("sale") && a.dataset.cat !== undefined));
  updateBadges();
}
let lastPath = "";
window.addEventListener("hashchange", () => {
  const path = location.hash.split("?")[0];
  render();
  if (path !== lastPath) window.scrollTo({ top: 0 });
  lastPath = path;
});

/* ---------- catalog filter → URL ---------- */
function applyFilters() {
  const f = $("#filters");
  const p = new URLSearchParams();
  const q = parseHash().params.get("q");
  if (q) p.set("q", q);
  const cat = f.querySelector("input[name=cat]:checked")?.value;
  if (cat) p.set("cat", cat);
  const brands = [...f.querySelectorAll("input[name=brand]:checked")].map((i) => i.value);
  if (brands.length) p.set("brand", brands.join(","));
  const min = f.querySelector("input[name=min]").value, max = f.querySelector("input[name=max]").value;
  if (min) p.set("min", min);
  if (max) p.set("max", max);
  if (f.querySelector("input[name=sale]").checked) p.set("sale", "1");
  const sort = $("#sort")?.value;
  if (sort && sort !== "popular") p.set("sort", sort);
  const open = f.classList.contains("open");
  location.hash = "#/catalog" + (p.toString() ? "?" + p : "");
  if (open) $("#filters")?.classList.add("open");
}

/* ---------- events ---------- */
document.addEventListener("click", (e) => {
  const t = e.target.closest("button, a");
  if (!t) return;
  if (t.dataset.add) { addToCart(Number(t.dataset.add)); t.textContent = "В корзине ✓"; }
  else if (t.dataset.addQty) { addToCart(Number(t.dataset.addQty), Number($("#qty").textContent)); }
  else if (t.dataset.qty) { const q = $("#qty"); q.textContent = Math.max(1, Math.min(20, Number(q.textContent) + Number(t.dataset.qty))); }
  else if (t.dataset.fav) { e.preventDefault(); toggleFav(t.dataset.fav); render(); }
  else if (t.dataset.cartQty) {
    const id = t.dataset.cartQty;
    cart[id] = (cart[id] || 0) + Number(t.dataset.d);
    if (cart[id] <= 0) delete cart[id];
    store.set("cart", cart); render();
  }
  else if (t.dataset.remove) { delete cart[t.dataset.remove]; store.set("cart", cart); render(); toast("Товар удалён"); }
  else if (t.hasAttribute("data-reset")) { location.hash = "#/catalog"; }
  else if (t.hasAttribute("data-toggle-filters")) { $("#filters").classList.toggle("open"); }
});
document.addEventListener("change", (e) => {
  if (e.target.closest("#filters") || e.target.id === "sort") applyFilters();
  if (e.target.name === "delivery" && e.target.form?.id === "checkoutForm") {
    const old = $("#checkoutForm .summary");
    old.outerHTML = summaryHtml(cartTotals(e.target.value), CHECKOUT_CTA);
  }
});
document.addEventListener("submit", (e) => {
  if (e.target.id === "searchForm") {
    e.preventDefault();
    const q = $("#searchInput").value.trim();
    location.hash = "#/catalog" + (q ? "?q=" + encodeURIComponent(q) : "");
  } else if (e.target.id === "subscribeForm") {
    e.preventDefault(); e.target.reset(); toast("Спасибо! Промокод придёт на почту (демо)");
  } else if (e.target.id === "checkoutForm") {
    e.preventDefault();
    const f = e.target;
    const phone = f.phone.value.replace(/\D/g, "");
    const needAddress = f.delivery.value !== "pickup";
    const errors = [];
    if (!f.name.value.trim()) errors.push(f.name);
    if (phone.length < 10) errors.push(f.phone);
    if (needAddress && !f.address.value.trim()) errors.push(f.address);
    f.querySelectorAll("input").forEach((i) => (i.style.borderColor = ""));
    if (errors.length) {
      errors.forEach((i) => (i.style.borderColor = "var(--sale)"));
      errors[0].focus();
      toast("Заполните выделенные поля");
      return;
    }
    sendOrder(f);
  }
});

async function sendOrder(f) {
  const btn = f.querySelector("button[type=submit]");
  if (btn.disabled) return;
  const t = cartTotals();
  const payload = {
    name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(),
    delivery: f.delivery.value, city: f.city.value, address: f.address.value.trim(),
    comment: f.comment.value.trim(), pay: f.pay.value, website: f.website.value,
    items: t.items.map(({ p, qty }) => ({ id: p.id, brand: p.brand, name: p.name, volume: p.volume, price: p.price, qty })),
  };
  const done = (num) => { cart = {}; store.set("cart", cart); location.hash = "#/success/" + encodeURIComponent(num); };

  if (!ORDER_ENDPOINT) { done("DEMO-" + Date.now().toString().slice(-6)); return; }

  btn.disabled = true;
  const label = btn.textContent;
  btn.textContent = "Отправляем…";
  try {
    // text/plain — чтобы браузер не делал preflight-запрос, который Apps Script не поддерживает
    const res = await fetch(ORDER_ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || "Ошибка сервера");
    done(data.order);
  } catch (err) {
    toast("Не удалось отправить заказ: " + (err.message === "Failed to fetch" ? "нет связи" : err.message) + ". Попробуйте ещё раз.");
    btn.disabled = false;
    btn.textContent = label;
  }
}

/* ---------- init ---------- */
$("#logoName").textContent = STORE_NAME;
$("#logoTag").textContent = STORE_TAGLINE;
$("#footName").textContent = STORE_NAME;
$("#footAddr").textContent = "📍 " + STORE_ADDRESS;
$("#copyName").textContent = STORE_NAME;
$("#year").textContent = new Date().getFullYear();
if (!ORDER_ENDPOINT) $(".topbar").textContent = "Сайт работает в тестовом режиме — заказы пока не принимаются";
document.title = `${STORE_NAME} — магазин косметики`;
$("#catnavRow").innerHTML =
  CATEGORIES.map((c) => `<a href="#/catalog?cat=${c.id}" data-cat="${c.id}">${c.name}</a>`).join("") +
  `<a href="#/catalog?sale=1" class="sale">Скидки</a>`;
$("#footCats").innerHTML = CATEGORIES.map((c) => `<a href="#/catalog?cat=${c.id}">${c.name}</a>`).join("");
$("#burger").addEventListener("click", () => $("#catnav").scrollIntoView());
lastPath = location.hash.split("?")[0];
render();
