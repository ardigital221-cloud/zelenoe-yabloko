/**
 * Приём заказов с сайта «Зелёное Яблоко».
 * Вставляется в Google Таблицу: Расширения → Apps Script.
 * Заказ записывается строкой на лист «Заказы» и отправляется в Telegram.
 *
 * Секреты (НЕ вписывать в код): Настройки проекта → Свойства скрипта
 *   TG_TOKEN   — токен бота от @BotFather
 *   TG_CHAT_ID — id чата, куда слать заказы (узнать функцией findChatId)
 */

const SHEET_NAME = 'Заказы';
const FREE_SHIP = 15000;
const SHIP_PRICE = 1500;
const HEADERS = ['Дата', 'Номер', 'Статус', 'Имя', 'Телефон', 'E-mail', 'Доставка', 'Город', 'Адрес',
  'Оплата', 'Состав заказа', 'Товары, ₸', 'Доставка, ₸', 'Итого, ₸', 'Комментарий', 'Telegram'];

const DELIVERY = { courier: 'Курьер', pickup: 'Самовывоз', kazpost: 'Казпочта' };
const PAY = { kaspi: 'Kaspi', card: 'Картой онлайн', cash: 'При получении' };

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.website) return json({ ok: true, order: '—' }); // ловушка для ботов

    const order = validate(data);
    rateLimit(order.phone);

    lock.waitLock(15000);
    const sheet = getSheet();
    const num = 'M-' + (1000 + sheet.getLastRow());
    const row = [new Date(), num, 'Новый', order.name, order.phone, order.email,
      DELIVERY[order.delivery], order.city, order.address, PAY[order.pay], order.itemsText,
      order.sum, order.ship, order.total, order.comment, 'отправляется…'];
    sheet.appendRow(row.map(safeCell));
    const rowIndex = sheet.getLastRow();
    lock.releaseLock();

    const tg = sendTelegram(num, order);
    sheet.getRange(rowIndex, HEADERS.length).setValue(tg);
    return json({ ok: true, order: num });
  } catch (err) {
    return json({ ok: false, error: String(err && err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function doGet() {
  return json({ ok: true, service: 'orders' });
}

/* ---------- проверка данных ---------- */
function clean(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
}

function validate(d) {
  const o = {
    name: clean(d.name, 80),
    phone: clean(d.phone, 30),
    email: clean(d.email, 120),
    delivery: clean(d.delivery, 20),
    city: clean(d.city, 60),
    address: clean(d.address, 200),
    comment: clean(d.comment, 500),
    pay: clean(d.pay, 20),
  };
  if (!o.name) throw new Error('Не указано имя');
  if (o.phone.replace(/\D/g, '').length < 10) throw new Error('Неверный телефон');
  if (!DELIVERY[o.delivery]) throw new Error('Неверный способ доставки');
  if (!PAY[o.pay]) throw new Error('Неверный способ оплаты');
  if (o.delivery !== 'pickup' && !o.address) throw new Error('Не указан адрес');
  if (!Array.isArray(d.items) || !d.items.length || d.items.length > 50) throw new Error('Пустая корзина');

  const items = d.items.map(function (it) {
    const qty = Math.floor(Number(it.qty));
    const price = Math.floor(Number(it.price));
    if (!(qty >= 1 && qty <= 50) || !(price > 0 && price < 10000000)) throw new Error('Неверная позиция');
    return { id: clean(it.id, 20), title: clean(it.brand, 40) + ' — ' + clean(it.name, 120), volume: clean(it.volume, 30), qty: qty, price: price };
  });
  // Суммы пересчитываются здесь, а не берутся с сайта.
  o.sum = items.reduce(function (a, it) { return a + it.price * it.qty; }, 0);
  o.ship = o.delivery === 'pickup' || o.sum >= FREE_SHIP ? 0 : SHIP_PRICE;
  o.total = o.sum + o.ship;
  o.items = items;
  o.itemsText = items.map(function (it) {
    return it.title + ' (' + it.volume + ') × ' + it.qty + ' = ' + money(it.price * it.qty) + ' [арт. ' + it.id + ']';
  }).join('\n');
  return o;
}

function rateLimit(phone) {
  const cache = CacheService.getScriptCache();
  const key = 'p' + phone.replace(/\D/g, '');
  const n = Number(cache.get(key) || 0);
  if (n >= 5) throw new Error('Слишком много заказов подряд, попробуйте позже');
  cache.put(key, String(n + 1), 600);
}

/* ---------- таблица ---------- */
function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sh.getRange('A:A').setNumberFormat('dd.MM.yyyy HH:mm');
    sh.getRange('L:N').setNumberFormat('#,##0 ₸');
    sh.getRange('K:K').setWrap(true);
  }
  return sh;
}

// Защита от формул: строка вида «=…», «+…», «-…», «@…» не должна выполняться в таблице.
function safeCell(v) {
  return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
}

/* ---------- Telegram ---------- */
function sendTelegram(num, o) {
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty('TG_TOKEN');
  const chat = props.getProperty('TG_CHAT_ID');
  if (!token || !chat) return 'не настроен';

  const lines = [
    '🛍 <b>Новый заказ ' + num + '</b>',
    '',
    '👤 ' + h(o.name) + ', ' + h(o.phone) + (o.email ? ', ' + h(o.email) : ''),
    '🚚 ' + DELIVERY[o.delivery] + (o.delivery === 'pickup' ? '' : ': ' + h(o.city) + ', ' + h(o.address)),
    '💳 ' + PAY[o.pay],
    '',
    o.items.map(function (it) { return '• ' + h(it.title) + ' (' + h(it.volume) + ') × ' + it.qty + ' — ' + money(it.price * it.qty); }).join('\n'),
    '',
    'Товары: ' + money(o.sum) + (o.ship ? '\nДоставка: ' + money(o.ship) : '\nДоставка: бесплатно'),
    '<b>Итого: ' + money(o.total) + '</b>',
  ];
  if (o.comment) lines.push('', '💬 ' + h(o.comment));

  try {
    const res = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({ chat_id: chat, text: lines.join('\n'), parse_mode: 'HTML' }),
      muteHttpExceptions: true,
    });
    return res.getResponseCode() === 200 ? 'отправлено' : 'ошибка ' + res.getResponseCode();
  } catch (err) {
    return 'ошибка: ' + err.message;
  }
}

function h(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function money(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₸';
}
function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- служебные функции (запускать вручную из редактора) ---------- */

// 1) Создать лист «Заказы» с заголовками.
function setup() {
  getSheet();
}

// 2) Напишите боту любое сообщение (или добавьте его в группу и напишите там), затем запустите —
//    в «Журнале выполнения» появятся id чатов. Нужный впишите в свойство TG_CHAT_ID.
function findChatId() {
  const token = PropertiesService.getScriptProperties().getProperty('TG_TOKEN');
  if (!token) throw new Error('Сначала добавьте свойство TG_TOKEN');
  const res = JSON.parse(UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/getUpdates').getContentText());
  const seen = {};
  (res.result || []).forEach(function (u) {
    const m = u.message || u.channel_post || u.my_chat_member;
    if (m && m.chat && !seen[m.chat.id]) {
      seen[m.chat.id] = true;
      Logger.log('chat_id: ' + m.chat.id + '  — ' + (m.chat.title || m.chat.first_name || '') + ' (' + m.chat.type + ')');
    }
  });
  if (!Object.keys(seen).length) Logger.log('Чатов не найдено: напишите боту сообщение и запустите снова.');
}

// 3) Тестовый заказ: проверяет запись в таблицу и сообщение в Telegram.
function testOrder() {
  const res = doPost({ postData: { contents: JSON.stringify({
    name: 'ТЕСТ', phone: '+7 700 000 00 00', email: '', delivery: 'pickup', city: 'Алматы', address: '',
    comment: 'Тестовый заказ — можно удалить', pay: 'cash',
    items: [{ id: 1, brand: 'Aqualis', name: 'Тестовый товар', volume: '30 мл', price: 1000, qty: 1 }],
  }) } });
  Logger.log(res.getContent());
}
