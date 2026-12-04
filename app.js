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
let profile = store.get("profile", null); // { name, phone, email, city, address } — хранится только в браузере покупателя
const CITIES = ["Павлодар", "Экибастуз", "Астана", "Алматы", "Караганда", "Шымкент", "Другой город"];
const digits = (v) => String(v || "").replace(/\D/g, "");
const hasProfile = () => !!(profile && profile.name && digits(profile.phone).length === 11);
function formatPhone(v) {
  let d = digits(v);
  if (!d) return "";
  if (d[0] === "8") d = "7" + d.slice(1);
  if (d[0] !== "7") d = "7" + d;
  d = d.slice(0, 11);
  const p = [d.slice(1, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)];
  let out = "+7";
  if (p[0]) out += " (" + p[0] + (p[0].length === 3 ? ")" : "");
  if (p[1]) out += " " + p[1];
  if (p[2]) out += "-" + p[2];
  if (p[3]) out += "-" + p[3];
  return out;
}

/* ---------- images & logo ---------- */
const IMG_W = [160, 240, 320, 480, 640, 800, 1000, 1200];
const SIZES = {
  card: "(max-width: 760px) 46vw, (max-width: 1024px) 31vw, 280px",
  cat: "(max-width: 1024px) 31vw, 190px",
  promo: "(max-width: 760px) 92vw, (max-width: 1024px) 46vw, 460px",
  viewer: "(max-width: 760px) 72vw, 440px",
  story: "78px", thumb: "72px", cart: "96px", avatar: "34px",
};
// img(id, тип размера, alt, класс, грузить сразу)
function img(id, size, alt = "", cls = "", eager = false) {
  const sizes = SIZES[size] || size;
  const srcset = IMG_W.map((w) => `${photo(id, w)} ${w}w`).join(", ");
  return `<img src="${photo(id, 480)}" srcset="${srcset}" sizes="${sizes}" alt="${esc(alt)}"${cls ? ` class="${cls}"` : ""} ${eager === true ? 'fetchpriority="high"' : eager ? 'loading="eager"' : 'loading="lazy"'} decoding="async">`;
}
// второе фото по наведению нужно только там, где есть мышь
const CAN_HOVER = matchMedia("(hover: hover) and (pointer: fine)").matches;
const APPLE_PATHS = `<path class="apple-body" d="M32 24C26 18 9 16 7 32 5 47 15 66 24 66c4 0 5-2 8-2s4 2 8 2c9 0 19-19 17-34-2-16-19-14-25-8z"/><path d="M32 24c0-7 2-12 6-15"/><path d="M37 14c3-7 11-9 17-7-3 8-11 10-17 7z"/>`;
const LOGO_HTML = `<svg class="logo__apple" viewBox="0 0 64 72" aria-hidden="true">${APPLE_PATHS}</svg><span class="logo__text"><span class="logo__name">${STORE_NAME}</span><span class="logo__sub">BEAUTY</span></span>`;

/* ---------- shared UI ---------- */
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove("show"), 2200);
}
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
  return `<article class="card reveal">
    ${tagsHtml(p)}
    <button class="fav ${fav ? "on" : ""}" data-fav="${p.id}" aria-label="В избранное">${fav ? "♥" : "♡"}</button>
    <a href="#/product/${p.id}" class="card__img">${img(p.img, "card", p.name)}${p.alt && CAN_HOVER ? img(p.alt, "card", "", "alt") : ""}</a>
    <div class="card__brand">${esc(p.brand)}</div>
    <a href="#/product/${p.id}" class="card__name">${esc(p.name)}</a>
    <div class="card__vol">${esc(p.volume)}</div>
    ${priceHtml(p)}
    <button class="btn btn--small" data-add="${p.id}">${cart[p.id] ? "В корзине ✓" : "В корзину"}</button>
  </article>`;
}
function updateBadges() {
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  const cc = $("#cartCount"), fc = $("#favCount");
  cc.textContent = count; cc.hidden = !count;
  fc.textContent = favs.length; fc.hidden = !favs.length;
  $("#profileOk").hidden = !hasProfile();
  document.querySelectorAll("[data-badge]").forEach((b) => {
    const k = b.dataset.badge;
    if (k === "profile") { b.hidden = !hasProfile(); return; }
    const n = k === "cart" ? count : favs.length;
    b.textContent = n; b.hidden = !n;
  });
}
function addToCart(id, qty = 1) {
  cart[id] = (cart[id] || 0) + qty;
  store.set("cart", cart);
  updateBadges();
  document.querySelectorAll('#cartCount, [data-badge="cart"]').forEach((b) => { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); });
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
  const seen = store.get("seenStories", []);
  return `
  <section class="stories" aria-label="Истории">${STORIES.map((st, i) => `
    <button class="story story--${st.id} ${seen.includes(st.id) ? "seen" : ""}" data-story="${i}">
      <span class="story__ring">${img(st.cover, "story", "", "", "now")}</span>${esc(st.title)}
    </button>`).join("")}
  </section>

  <section class="hero">
    <div class="hero__main">
      <div class="hero__eyebrow">Зимняя коллекция</div>
      <h1>Уход, который <span>видно</span> сразу</h1>
      <p>Сыворотки, кремы и декоративная косметика с доставкой по Павлодару и всему Казахстану.</p>
      <div><a href="#/catalog" class="btn btn--lime">Перейти в каталог</a></div>
      <div class="hero__art" aria-hidden="true"><svg viewBox="-6 -6 76 84">${APPLE_PATHS}<g class="dots"><circle cx="60" cy="40" r="2"/><circle cx="2" cy="12" r="1.6"/><circle cx="56" cy="70" r="1.4"/></g></svg></div>
    </div>
    <div class="hero__side">
      <a href="#/catalog?sale=1" class="promo">${img(PH.makeupFlat, "promo", "", "", true)}<em>до −25%</em><b>Скидки на хиты</b><span>уход и макияж</span></a>
      <a href="#/catalog?cat=korea" class="promo">${img(PH.avocadoMask, "promo", "", "", "now")}<em>K-beauty</em><b>Корейская косметика</b><span>маски, эссенции, патчи</span></a>
    </div>
  </section>

  <div class="perks-row">
    <div class="perk"><i>🚚</i><div><b>Доставка по Казахстану</b><span class="muted">бесплатно от 15 000 ₸</span></div></div>
    <div class="perk"><i>📍</i><div><b>Самовывоз в Павлодаре</b><span class="muted">${esc(STORE_ADDRESS.replace("г. Павлодар, ", ""))}</span></div></div>
    <div class="perk"><i>🎁</i><div><b>Пробник в подарок</b><span class="muted">к каждому заказу</span></div></div>
  </div>

  <section class="section">
    <div class="section__head"><h2>Категории</h2><a class="link" href="#/catalog">Весь каталог →</a></div>
    <div class="cats">${CATEGORIES.map((c) => `<a class="cat reveal" href="#/catalog?cat=${c.id}">${img(c.img, "cat", "")}<b>${c.name}</b></a>`).join("")}</div>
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
    (!q || (p.name + " " + p.brand + " " + catName(p.cat) + " " + p.desc).toLowerCase().includes(q.toLowerCase()))
  );
  const sorters = {
    popular: (a, b) => b.pop - a.pop,
    cheap: (a, b) => a.price - b.price,
    expensive: (a, b) => b.price - a.price,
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
          <option value="cheap">Сначала дешевле</option>
          <option value="expensive">Сначала дороже</option>
          <option value="new">Новинки</option>
        </select>
      </div>
      ${list.length ? `<div class="grid grid--auto">${list.map(card).join("")}</div>`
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
  const shots = [p.img, p.alt].filter(Boolean);
  return `
  <div class="crumbs"><a href="#/">Главная</a> / <a href="#/catalog?cat=${p.cat}">${catName(p.cat)}</a> / ${esc(p.brand)}</div>
  <div class="pdp">
    <div class="pdp__gallery">
      <div class="viewer" id="viewer" aria-label="Фото товара, можно повернуть">
        <span class="viewer__badge">3D-просмотр</span>
        <div class="viewer__stage"><div class="viewer__turn" id="turn">
          <div class="viewer__face">${img(p.img, "viewer", p.name, "", true)}</div>
          <div class="viewer__face viewer__face--back">${img(p.img, "viewer", "", "", true)}</div>
        </div></div>
        <div class="viewer__floor"></div>
        <div class="viewer__bar"><span class="viewer__hint">↔ Потяните, чтобы повернуть</span><button class="viewer__spin" data-spin>⟳ 360°</button></div>
      </div>
      ${shots.length > 1 ? `<div class="thumbs">${shots.map((sh, i) => `<button class="${i ? "" : "on"}" data-shot="${sh}" aria-label="Фото ${i + 1}">${img(sh, "thumb", "")}</button>`).join("")}</div>` : ""}
    </div>
    <div>
      <div class="pdp__brand">${esc(p.brand)}</div>
      <h1>${esc(p.name)}</h1>
      <div class="pdp__meta"><span>Объём: ${esc(p.volume)}</span><span>Арт. ${String(p.id).padStart(6, "0")}</span></div>
      ${priceHtml(p)}
      <div class="chips">${p.feats.map((f) => `<span class="chip">✓ ${esc(f)}</span>`).join("")}</div>
      ${p.skin && p.skin !== "—" ? `<p class="pdp__skin"><b>Подходит:</b> ${esc(p.skin)}</p>` : ""}
      <div class="pdp__buy">
        <div class="qty"><button data-qty="-1" aria-label="Меньше">−</button><span id="qty">1</span><button data-qty="1" aria-label="Больше">+</button></div>
        <button class="btn" data-add-qty="${p.id}">В корзину</button>
        <button class="btn btn--ghost" data-fav="${p.id}">${fav ? "♥ В избранном" : "♡ В избранное"}</button>
      </div>
      <div class="perks">
        <div>🚚 Курьером по Павлодару, по Казахстану — Казпочтой 2–5 дней</div>
        <div>📍 Самовывоз: ${esc(STORE_ADDRESS)}</div>
        <div>🎁 Пробник в подарок к каждому заказу</div>
      </div>
      <div class="tabs" id="tabs">
        <div class="tabs__head" role="tablist">
          <button class="on" data-tab="desc" role="tab">Описание</button>
          <button data-tab="use" role="tab">Применение</button>
          <button data-tab="ingr" role="tab">Состав</button>
        </div>
        <div class="tabs__body" id="tabBody"><p>${esc(p.desc)}</p></div>
      </div>
    </div>
  </div>
  ${related.length ? `<section class="section"><div class="section__head"><h2>Похожие товары</h2></div><div class="grid">${related.map(card).join("")}</div></section>` : ""}`;
}
const TAB_TEXT = { desc: (p) => p.desc, use: (p) => p.use, ingr: (p) => "Ключевые компоненты: " + p.ingr };

/* ---------- 3D-просмотр товара ---------- */
const viewer3d = {
  raf: 0, angle: 0, drag: null, spin: null, t0: 0,
  start() {
    cancelAnimationFrame(this.raf);
    const v = $("#viewer"), turn = $("#turn");
    if (!v || !turn) return;
    this.angle = 0; this.drag = null; this.spin = null; this.t0 = performance.now();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tick = (now) => {
      if (!document.body.contains(turn)) return;
      let a;
      if (this.spin) {
        const k = Math.min(1, (now - this.spin.t) / 1600);
        const e = 1 - Math.pow(1 - k, 3);
        a = this.spin.from + 360 * e;
        if (k >= 1) { this.angle = this.spin.from; this.spin = null; }
      } else if (this.drag) {
        a = this.angle;
      } else {
        const idle = reduce ? 0 : Math.sin((now - this.t0) / 1400) * 24;
        this.angle += (idle - this.angle) * 0.06;  // плавный возврат к покачиванию
        a = this.angle;
      }
      const bob = reduce ? 0 : Math.sin(now / 900) * 5;
      turn.style.transform = `translateY(${bob}px) rotateY(${a}deg)`;
      const rad = (a * Math.PI) / 180;
      v.style.setProperty("--sheen", `${(-a % 360) * 0.9 - 10}%`);
      v.style.setProperty("--floor", (0.55 + 0.45 * Math.abs(Math.cos(rad))).toFixed(3));
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);

    v.onpointerdown = (e) => {
      if (e.target.closest("button")) return;
      this.spin = null;
      this.drag = { x: e.clientX, a: this.angle };
      v.classList.add("dragging");
      v.setPointerCapture(e.pointerId);
    };
    v.onpointermove = (e) => {
      if (!this.drag) return;
      this.angle = this.drag.a + (e.clientX - this.drag.x) * 0.6;
    };
    v.onpointerup = v.onpointercancel = () => {
      if (!this.drag) return;
      this.drag = null;
      v.classList.remove("dragging");
      this.angle = ((this.angle % 360) + 540) % 360 - 180; // ближайший путь назад
      this.t0 = performance.now() - Math.asin(Math.max(-1, Math.min(1, this.angle / 24))) * 1400;
    };
  },
  spin360() { this.spin = { t: performance.now(), from: this.angle }; },
};

function profileFields(pr = {}) {
  return `
    <div class="form__row">
      <label class="field">Имя *<input name="name" required autocomplete="given-name" value="${esc(pr.name || "")}" placeholder="Как к вам обращаться"></label>
      <label class="field">Телефон *<input name="phone" type="tel" required inputmode="tel" autocomplete="tel" value="${esc(pr.phone || "")}" placeholder="+7 (___) ___-__-__"></label>
    </div>
    <label class="field">E-mail<input name="email" type="email" autocomplete="email" value="${esc(pr.email || "")}" placeholder="для чека, необязательно"></label>
    <div class="form__row">
      <label class="field">Город<select name="city">${CITIES.map((c) => `<option ${(pr.city || "Павлодар") === c ? "selected" : ""}>${c}</option>`).join("")}</select></label>
      <label class="field">Адрес доставки<input name="address" autocomplete="street-address" value="${esc(pr.address || "")}" placeholder="Улица, дом, квартира"></label>
    </div>`;
}
const PROFILE_NOTE = `<p class="note">🔒 Данные хранятся только в этом браузере и подставляются при оформлении заказа. Мы получим их, только когда вы отправите заказ.</p>`;

function pageProfile() {
  const pr = profile || {};
  return `<div class="crumbs"><a href="#/">Главная</a> / Профиль</div>
  <div class="profile">
    <h1>${hasProfile() ? `Здравствуйте, ${esc(pr.name)}!` : "Мой профиль"}</h1>
    <p class="muted">${hasProfile() ? "Здесь можно изменить ваши данные." : "Заполните данные, чтобы добавлять товары в корзину и быстро оформлять заказы."}</p>
    <form class="panel form" id="profileForm" novalidate>
      ${profileFields(pr)}
      ${PROFILE_NOTE}
      <div class="profile__actions">
        <button class="btn" type="submit">Сохранить</button>
        ${hasProfile() ? `<button class="btn btn--ghost" type="button" data-profile-clear>Удалить данные</button>` : ""}
      </div>
    </form>
  </div>`;
}

let pendingAction = null;
function withProfile(action) {
  if (!REQUIRE_PROFILE_FOR_CART || hasProfile()) return action();
  pendingAction = action;
  openProfileModal();
}
function openProfileModal() {
  const m = $("#modal");
  m.innerHTML = `
    <div class="modal__box" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
      <button class="modal__close" data-modal-close aria-label="Закрыть">✕</button>
      <h2 id="modalTitle">Заполните профиль</h2>
      <p class="muted">Чтобы добавлять товары в корзину, укажите имя и телефон. Это займёт полминуты.</p>
      <form class="form" id="profileForm" data-in-modal novalidate>
        ${profileFields(profile || {})}
        ${PROFILE_NOTE}
        <button class="btn btn--block" type="submit">Сохранить и добавить в корзину</button>
      </form>
    </div>`;
  m.hidden = false;
  document.body.classList.add("lock");
  setTimeout(() => m.querySelector("input[name=name]").focus(), 50);
}
function closeModal() {
  const m = $("#modal");
  if (m.hidden) return;
  m.hidden = true; m.innerHTML = "";
  document.body.classList.remove("lock");
  pendingAction = null;
}
function saveProfileFrom(f) {
  const data = {
    name: f.name.value.trim(), phone: formatPhone(f.phone.value), email: f.email.value.trim(),
    city: f.city.value, address: f.address.value.trim(),
  };
  const errors = [];
  if (!data.name) errors.push([f.name, "Укажите имя"]);
  if (digits(data.phone).length !== 11) errors.push([f.phone, "Телефон: +7 и 10 цифр"]);
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.push([f.email, "Проверьте e-mail"]);
  f.querySelectorAll("input").forEach((i) => i.classList.remove("invalid"));
  if (errors.length) {
    errors.forEach(([i]) => i.classList.add("invalid"));
    errors[0][0].focus();
    toast(errors[0][1]);
    return;
  }
  profile = data;
  store.set("profile", profile);
  updateBadges();
  if (f.hasAttribute("data-in-modal")) {
    const act = pendingAction;
    pendingAction = null;
    closeModal();
    toast("Профиль сохранён");
    if (act) setTimeout(act, 150);
  } else {
    toast("Профиль сохранён");
    render();
  }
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
        <a href="#/product/${p.id}" class="card__img">${img(p.img, "cart", p.name)}</a>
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
  const pr = profile || {};
  return `<div class="crumbs"><a href="#/">Главная</a> / <a href="#/cart">Корзина</a> / Оформление</div><h1>Оформление заказа</h1>
  ${hasProfile() ? `<p class="muted">Данные подставлены из <a class="link" href="#/profile">профиля</a> — проверьте их.</p>` : ""}
  <form class="cart" id="checkoutForm" novalidate>
    <div>
      <div class="panel"><h3>1. Контакты</h3><div class="form">
        <div class="form__row">
          <label class="field">Имя<input name="name" required autocomplete="given-name" value="${esc(pr.name || "")}"></label>
          <label class="field">Телефон<input name="phone" type="tel" required placeholder="+7 (___) ___-__-__" autocomplete="tel" value="${esc(pr.phone || "")}"></label>
        </div>
        <label class="field">E-mail (для чека)<input name="email" type="email" autocomplete="email" value="${esc(pr.email || "")}"></label>
        <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">
      </div></div>
      <div class="panel"><h3>2. Доставка</h3><div class="form">
        <div class="choice">
          <label><input type="radio" name="delivery" value="courier" checked><span>Курьер<small>по Павлодару</small></span></label>
          <label><input type="radio" name="delivery" value="pickup"><span>Самовывоз<small>${STORE_ADDRESS}, бесплатно</small></span></label>
          <label><input type="radio" name="delivery" value="kazpost"><span>Казпочта<small>2–5 дней по Казахстану</small></span></label>
        </div>
        <div class="form__row">
          <label class="field">Город<select name="city">${CITIES.map((c) => `<option ${pr.city === c ? "selected" : ""}>${c}</option>`).join("")}</select></label>
          <label class="field">Адрес<input name="address" placeholder="Улица, дом, квартира" autocomplete="street-address" value="${esc(pr.address || "")}"></label>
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
  const i = Object.prototype.hasOwnProperty.call(INFO, key) ? INFO[key] : null;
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
    profile: pageProfile,
    success: () => pageSuccess(arg),
    info: () => pageInfo(arg),
  }[page];
  app.innerHTML = (html || pageNotFound)();
  const sort = $("#sort");
  if (sort) sort.value = params.get("sort") || "popular";
  $("#searchInput").value = page === "catalog" ? params.get("q") || "" : "";
  if (page === "product") viewer3d.start(); else cancelAnimationFrame(viewer3d.raf);
  observeReveal();
  document.querySelectorAll("#tabbar a").forEach((a) => a.classList.toggle("active", a.dataset.tabRoute.split(" ").includes(page || "")));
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
  if (t.dataset.story) { openStory(Number(t.dataset.story)); }
  else if (t.dataset.spin !== undefined && t.hasAttribute("data-spin")) { viewer3d.spin360(); }
  else if (t.dataset.tab) {
    const p = byId(parseHash().parts[1]);
    document.querySelectorAll("#tabs [data-tab]").forEach((b) => b.classList.toggle("on", b === t));
    const body = $("#tabBody"); body.innerHTML = `<p>${esc(TAB_TEXT[t.dataset.tab](p))}</p>`;
    body.style.animation = "none"; void body.offsetWidth; body.style.animation = "";
  }
  else if (t.dataset.shot) {
    document.querySelectorAll(".thumbs button").forEach((b) => b.classList.toggle("on", b === t));
    document.querySelectorAll(".viewer__face img").forEach((im) => { im.src = photo(t.dataset.shot, 480); im.srcset = IMG_W.map((w) => `${photo(t.dataset.shot, w)} ${w}w`).join(", "); });
    viewer3d.spin360();
  }
  else if (t.dataset.add) { withProfile(() => { addToCart(Number(t.dataset.add)); t.textContent = "В корзине ✓"; t.classList.add("added"); }); }
  else if (t.dataset.addQty) { const q = Number($("#qty").textContent); withProfile(() => addToCart(Number(t.dataset.addQty), q)); }
  else if (t.hasAttribute("data-modal-close")) { closeModal(); }
  else if (t.hasAttribute("data-profile-clear")) {
    if (confirm("Удалить данные профиля с этого устройства?")) { profile = null; store.set("profile", null); updateBadges(); render(); toast("Данные профиля удалены"); }
  }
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
  } else if (e.target.id === "profileForm") {
    e.preventDefault();
    saveProfileFrom(e.target);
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

/* ---------- появление при прокрутке ---------- */
const revealIO = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
  entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); revealIO.unobserve(en.target); } });
}, { rootMargin: "0px 0px -40px 0px" }) : null;
function observeReveal() {
  document.querySelectorAll(".reveal:not(.in)").forEach((el, i) => {
    if (!revealIO) return el.classList.add("in");
    el.style.transitionDelay = `${(i % 4) * 60}ms`;
    revealIO.observe(el);
  });
}

/* ---------- истории ---------- */
const storyW = () => IMG_W.find((w) => w >= Math.min(420, innerWidth) * Math.min(devicePixelRatio || 1, 2)) || 1000;
const STORY_MS = 5000;
const sv = { si: 0, sl: 0, t: 0, elapsed: 0, paused: false, raf: 0, down: null };
function openStory(si) {
  sv.si = si; sv.sl = 0;
  const el = $("#sv");
  el.hidden = false;
  document.body.classList.add("lock");
  showSlide(true);
  sv.last = performance.now();
  cancelAnimationFrame(sv.raf);
  sv.raf = requestAnimationFrame(storyTick);
}
function closeStory() {
  cancelAnimationFrame(sv.raf);
  $("#sv").hidden = true;
  $("#sv").innerHTML = "";
  document.body.classList.remove("lock");
  if (!parseHash().parts[0]) render();   // обновить кольца «просмотрено»
}
function markSeen(id) {
  const seen = store.get("seenStories", []);
  if (!seen.includes(id)) store.set("seenStories", [...seen, id]);
}
function showSlide(newStory) {
  const st = STORIES[sv.si], s = st.slides[sv.sl];
  sv.elapsed = 0;
  markSeen(st.id);
  const el = $("#sv");
  if (newStory || !el.firstChild) {
    el.innerHTML = `
      <button class="sv__arrow sv__arrow--prev" data-sv="prev" aria-label="Назад">‹</button>
      <div class="sv__frame swap" role="dialog" aria-modal="true" aria-label="История: ${esc(st.title)}">
        <div class="sv__media"></div>
        <div class="sv__bars">${st.slides.map(() => "<i><b></b></i>").join("")}</div>
        <div class="sv__head">${img(st.cover, "avatar", "")}<span>${esc(st.title)}</span><button class="sv__close" data-sv="close" aria-label="Закрыть">✕</button></div>
        <button class="sv__nav sv__nav--prev" data-sv="prev" aria-label="Предыдущий слайд"></button>
        <button class="sv__nav sv__nav--next" data-sv="next" aria-label="Следующий слайд"></button>
        <div class="sv__text"></div>
      </div>
      <button class="sv__arrow sv__arrow--next" data-sv="next" aria-label="Вперёд">›</button>`;
  }
  el.querySelector(".sv__media").innerHTML = `<img src="${photo(s.img, storyW())}" alt="">`;
  el.querySelector(".sv__text").innerHTML = `<h3>${esc(s.title)}</h3><p>${esc(s.text)}</p>${s.cta ? `<a class="btn btn--lime" href="${s.cta.href}" data-sv="go">${esc(s.cta.label)} →</a>` : ""}`;
  el.querySelectorAll(".sv__bars b").forEach((b, i) => (b.style.width = i < sv.sl ? "100%" : "0%"));
  const next = st.slides[sv.sl + 1] || (STORIES[sv.si + 1] && STORIES[sv.si + 1].slides[0]);
  if (next) new Image().src = photo(next.img, storyW());
}
function storyStep(dir) {
  const st = STORIES[sv.si];
  if (dir > 0) {
    if (sv.sl < st.slides.length - 1) { sv.sl++; showSlide(false); }
    else if (sv.si < STORIES.length - 1) { sv.si++; sv.sl = 0; showSlide(true); }
    else closeStory();
  } else {
    if (sv.sl > 0) { sv.sl--; showSlide(false); }
    else if (sv.si > 0) { sv.si--; sv.sl = 0; showSlide(true); }
    else { sv.sl = 0; showSlide(false); }
  }
}
function storyTick(now) {
  if ($("#sv").hidden) return;
  const dt = now - sv.last; sv.last = now;
  if (!sv.paused && !document.hidden) sv.elapsed += dt;
  const bar = $("#sv").querySelectorAll(".sv__bars b")[sv.sl];
  if (bar) bar.style.width = Math.min(100, (sv.elapsed / STORY_MS) * 100) + "%";
  if (sv.elapsed >= STORY_MS) storyStep(1);
  sv.raf = requestAnimationFrame(storyTick);
}
$("#sv").addEventListener("pointerdown", (e) => {
  if (e.target.closest("a, .sv__close, .sv__arrow")) return;
  sv.down = { x: e.clientX, y: e.clientY, t: performance.now(), target: e.target };
  sv.paused = true;
});
$("#sv").addEventListener("pointerup", (e) => {
  const d = sv.down; sv.down = null; sv.paused = false;
  if (!d) return;
  const dx = e.clientX - d.x, dy = e.clientY - d.y, held = performance.now() - d.t;
  if (dy > 90 && Math.abs(dy) > Math.abs(dx)) return closeStory();         // свайп вниз
  if (Math.abs(dx) > 60) return storyStep(dx < 0 ? 1 : -1);                // свайп вбок
  if (held < 250) {
    const nav = d.target.closest("[data-sv]");
    if (nav) storyStep(nav.dataset.sv === "prev" ? -1 : 1);
    else if (e.target === $("#sv")) closeStory();                          // клик по фону
  }
});
$("#sv").addEventListener("click", (e) => {
  const b = e.target.closest("[data-sv]");
  if (!b) return;
  if (b.dataset.sv === "close") closeStory();
  else if (b.dataset.sv === "go") { closeStory(); }
  else if (b.classList.contains("sv__arrow")) storyStep(b.dataset.sv === "prev" ? -1 : 1);
});
document.addEventListener("input", (e) => {
  if (e.target.name === "phone") {
    const el = e.target, atEnd = el.selectionStart === el.value.length;
    el.value = formatPhone(el.value);
    if (atEnd) el.setSelectionRange(el.value.length, el.value.length);
  }
});
$("#modal").addEventListener("pointerdown", (e) => { if (e.target.id === "modal") closeModal(); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("#modal").hidden) return closeModal();
  if ($("#sv").hidden) return;
  if (e.key === "Escape") closeStory();
  else if (e.key === "ArrowRight") storyStep(1);
  else if (e.key === "ArrowLeft") storyStep(-1);
});

/* ---------- init ---------- */
// защита от встраивания сайта в чужую страницу (clickjacking)
if (window.top !== window.self) { try { window.top.location = window.self.location.href; } catch (e) { document.documentElement.hidden = true; } }
$("#logo").innerHTML = LOGO_HTML;
$("#footLogo").innerHTML = LOGO_HTML;
$("#footAddr").textContent = "📍 " + STORE_ADDRESS;
$("#year").textContent = new Date().getFullYear();
if (!ORDER_ENDPOINT) $("#topbar").innerHTML = 'Тестовый режим<span class="hide-sm"> — заказы пока не принимаются</span>';
document.title = `${STORE_NAME} — магазин косметики`;
$("#catnavRow").innerHTML =
  CATEGORIES.map((c) => `<a href="#/catalog?cat=${c.id}" data-cat="${c.id}">${c.name}</a>`).join("") +
  `<a href="#/catalog?sale=1" class="sale">Скидки</a>`;
$("#footCats").innerHTML = CATEGORIES.map((c) => `<a href="#/catalog?cat=${c.id}">${c.name}</a>`).join("");
lastPath = location.hash.split("?")[0];
render();
