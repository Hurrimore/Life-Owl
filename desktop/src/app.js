(function () {
  'use strict';

  /* =====================================================
     Life Owl — вся логика приложения
     Мост к main-процессу: window.lifeOwlApi (preload.js)
     ===================================================== */

  if (!window.lifeOwlApi) {
    document.body.innerHTML = '<div style="padding:40px;color:#fff;font-family:sans-serif">Ошибка запуска: мост lifeOwlApi не найден (preload.js).</div>';
    return;
  }

  /* ---------- утилиты ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function ds(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function today() { return ds(new Date()); }
  function addDays(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return ds(d); }
  function diffDays(a, b) { return Math.round((parse(a) - parse(b)) / 86400000); }
  function weekStart(s) { var d = parse(s); return addDays(s, -((d.getDay() + 6) % 7)); }
  var MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  var MONTHS_NOM = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  var DOW = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  var DOW_SHORT = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  function fmtLong(s) { var d = parse(s); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }
  function fmtShort(s) { var d = parse(s); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ', ' + DOW_SHORT[d.getDay()]; }
  function fmtDM(s) { var d = parse(s); return pad(d.getDate()) + '.' + pad(d.getMonth() + 1); }
  function plural(n, f) {
    var a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return f[2];
    if (b > 1 && b < 5) return f[1];
    if (b === 1) return f[0];
    return f[2];
  }
  function fmtPct(v) {
    if (v >= 10) return String(Math.round(v));
    if (v >= 1) return String(Math.round(v * 10) / 10).replace('.', ',');
    return (Math.round(v * 100) / 100).toFixed(2).replace('.', ',');
  }

  /* ---------- иконки (SVG) ---------- */
  var SVG = {
    ban: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    home: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
    bars: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    pencil: '<path d="M4 20l4-1 10-10-3-3L5 16zM14 6l3 3"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    chevR: '<path d="M9 6l6 6-6 6"/>',
    chevL: '<path d="M15 6l-6 6 6 6"/>',
    chevD: '<path d="M6 9l6 6 6-6"/>',
    chevU: '<path d="M6 15l6-6 6 6"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    eyeOff: '<path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.1A9.8 9.8 0 0112 5c5 0 8.5 4 9.5 7a13 13 0 01-2.7 4M6.5 6.6A13 13 0 002.5 12c1 3 4.5 7 9.5 7a9.6 9.6 0 004-.9"/>',
    hist: '<path d="M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8M3 3v5h5M12 7v5l3 2"/>',
    dots: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    brush: '<path d="M4 20c3 0 5-1 5-4a3 3 0 0 1 3-3l7-8a2 2 0 0 0-3-3l-8 7a3 3 0 0 0-3 3c0 3-1 5-1 8z" transform="translate(0,-2)"/>',
    heart: '<path d="M12 20s-7-4.5-8.5-9A4.5 4.5 0 0 1 12 7.5 4.5 4.5 0 0 1 20.5 11C19 15.5 12 20 12 20z"/>',
    shelf: '<path d="M5 4h4v16H5zM10 6h4v14h-4zM15.5 8.5l3.8-1 3 11-3.8 1z" transform="translate(-1.5,0)"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    tick: '<path d="M6 12.5l4 4 8-9"/>',
    medal: '<circle cx="12" cy="9.5" r="5.5"/><path d="M8.6 14l-2 7 5.4-2.6 5.4 2.6-2-7M12 6.8l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z"/>',
    star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>',
    loop: '<path d="M20 12a8 8 0 0 1-13.6 5.7M4 12a8 8 0 0 1 13.6-5.7"/><path d="M17.8 3v3.6h-3.6M6.2 21v-3.6h3.6"/>',
    fire: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z"/>'
  };
  [['expand','<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'],['pin2','<path d="M9 4h6l-1 6 3 3H7l3-3-1-6zM12 13v7"/>'],['heart','<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'],['brush','<path d="M4 20c0-2 1.5-3 3-3 1.5 0 2.5 1 2.5 2.5C9.5 21 7 21 4 20zM9 16l9-10a2 2 0 0 1 3 3L11 18"/>'],['fold','<path d="M6 15l6-6 6 6"/>'],['unfold','<path d="M6 9l6 6 6-6"/>'],['lib','<path d="M5 4h4v16H5zM11 4h4v16h-4zM17 5l3.5 1-3.5 14-3.5-1z"/>'],['sliders','<path d="M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6"/>'],['clock','<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'],['link','<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'],['branch','<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="8" r="2"/><path d="M6 7v10M18 10c0 4-6 3-12 7"/>'],['choice','<path d="M12 3v6M12 9l-6 6v6M12 9l6 6v6"/>']].forEach(function (a) { if (!SVG[a[0]]) SVG[a[0]] = a[1]; });
  function ic(name, cls) {
    return '<svg viewBox="0 0 24 24" class="svg ' + (cls || '') + '">' + SVG[name] + '</svg>';
  }

  var INT_MIN = 2;                                      // минимум записей по проекту за день, чтобы они пошли в КПД
  var FINISH_MIN = 3;                                   // минимум заданий за день, чтобы можно было «Завершить день»
  var CAPS = { t: 5, m: 2, n: 5, p: 3, h: 5 };         // Сегодня / Мотивации / Разговоры / Проекты / Привычки
  var BG_MAX_W = 5120, BG_MAX_H = 2880, BG_JPEG_Q = 0.98;   // лимиты обоев (4K, качество jpeg)
  var BG_RAW_LIMIT = 8 * 1024 * 1024;                      // файлы меньше N байт хранятся как есть, без пережатия
  var TALK_UNIT = 10;                                       // минут общения с собой = 1 задание КПД
  var MOTIV_DAY_COOLDOWN = 1;                               // N дней одна и та же «мотивация дня»
  var SIZE_K = { small: 0.88, medium: 1, large: 1.15 };    // масштаб интерфейса
  var CAPS_DEF = { t: 5, m: 2, n: 5, p: 3, h: 5 };         // нагрузка по умолчанию (заметки в КПД не участвуют)
  var DAY_MAX = 13;                                     // 20 заданий в день = 100% КПД дня

  SVG.heart = '<path d="M12 20.5s-7.5-4.6-9.4-9.6A5.3 5.3 0 0 1 12 6.4a5.3 5.3 0 0 1 9.4 4.5c-1.9 5-9.4 9.6-9.4 9.6z"/>';
  SVG.pin = '<path d="M9 3.5h6l-.8 5.6 2.8 3.2v1.7H7v-1.7l2.8-3.2zM12 14.5V21"/>';
  SVG.maxi = '<rect x="5.5" y="5.5" width="13" height="13" rx="1"/>';
  SVG.restore = '<rect x="8.5" y="4.5" width="11" height="11" rx="1.5"/><path d="M4.5 9v9.5a1 1 0 0 0 1 1H15"/>';
  SVG.photo = '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4 4 3 3-2 4 3"/>';

  var FL_PATHS = {
    '1': ['M16 2c1 6 8 9 8 19a8 8 0 0 1-16 0c0-4 2-6 3-9 1 3 2 4 3 4 0-5-1-9 2-14z', 'M16 18c.5 3 4 4.5 4 8.5a4 4 0 0 1-8 0c0-2.2 1-3 1.7-4.2.5 1 1.1 1.5 1.6 1.5 0-2.2-.4-3.4.7-5.8z'],
    '2': ['M16 3C12 11 6 15 6 24a10 10 0 0 0 20 0c0-5-3-8-5-12-1 2-2 3-3 3 1-4 0-8-2-12z', 'M16 22c-3 2-4 4-4 6a4 4 0 0 0 8 0c0-2-1-4-4-6z'],
    '3': ['M16 1l3 9 6-5-2 11 6-2-5 12a9 9 0 0 1-16 0L3 14l6 2L7 5l6 5z', 'M16 20l3 4a4 4 0 1 1-6 0z'],
    '4': ['M16 2C12 9 10 13 10 19a6 6 0 0 0 12 0c0-6-2-10-6-17z', 'M16 20c-2 2-3 3-3 5a3 3 0 0 0 6 0c0-2-1-3-3-5z'],
    '5': ['M11 4c2 6 6 9 6 17a6 6 0 0 1-12 0c0-6 3-9 6-17zM22 13c1.5 3 4 5 4 9a4.5 4.5 0 0 1-9 0c0-3 3-5 5-9z', 'M11 22c-1.5 1.5-2 2.5-2 4a2.4 2.4 0 0 0 4.8 0c0-1.5-.8-2.5-2.8-4z'],
    '6': ['M16 1l4 12 12 3-12 4-4 15-4-15L0 16l12-3z', 'M16 14l2 5 5 1-5 2-2 6-2-6-5-2 5-1z'],
    '7': ['M16 1l10 12-10 25L6 13z', 'M16 12l4.5 5L16 31l-4.5-14z']
  };
  function FLAMEX(shape, cols, uid) {
    var pp = FL_PATHS[shape] || FL_PATHS['1'];
    return '<svg viewBox="0 0 32 40" class="flame"><defs><linearGradient id="' + uid + 'a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + cols[0] + '"/><stop offset=".55" stop-color="' + cols[1] + '"/><stop offset="1" stop-color="' + cols[2] + '"/></linearGradient>' +
      '<linearGradient id="' + uid + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6a8"/><stop offset="1" stop-color="' + cols[0] + '"/></linearGradient></defs><path class="fl-out" d="' + pp[0] + '" fill="url(#' + uid + 'a)"/><path class="fl-in" d="' + pp[1] + '" fill="url(#' + uid + 'b)"/></svg>';
  }
  function FLAME(cls) {
    var pp = FL_PATHS[(S && S.settings.flame) || '1'] || FL_PATHS['1'];
    return '<svg viewBox="0 0 32 40" class="flame ' + (cls || '') + '"><defs>' +
      '<linearGradient id="fl1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--fl-a,#ffd23f)"/><stop offset=".55" style="stop-color:var(--fl-b,#ff8a1f)"/><stop offset="1" style="stop-color:var(--fl-c,#ff4d2e)"/></linearGradient>' +
      '<linearGradient id="fl2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6a8"/><stop offset="1" style="stop-color:var(--fl-a,#ffc233)"/></linearGradient></defs>' +
      '<path class="fl-out" d="' + pp[0] + '" fill="url(#fl1)"/><path class="fl-in" d="' + pp[1] + '" fill="url(#fl2)"/></svg>';
  }
  var FL_COLS = { sun: ['#ffd23f', '#ff8a1f', '#ff4d2e'], ice: ['#c8f0ff', '#4fb4ff', '#2f6bff'], vio: ['#e6d0ff', '#a77bff', '#6a3cff'], rose: ['#ffd0e6', '#ff6fb0', '#e0306f'], snow: ['#ffffff', '#dfe6ff', '#aab6ee'], lime: ['#ecffb8', '#7be04a', '#2f9e2f'], aqua: ['#d2fff5', '#2ee6c8', '#139e9e'], blood: ['#ffb8b8', '#e02b2b', '#7a0c0c'], gold: ['#fff4b8', '#ffcf33', '#c88a00'], mono: ['#ffffff', '#9aa2c8', '#555b84'] };
  var FL_CNAMES = { sun: 'Солнце', ice: 'Лёд', vio: 'Фиолет', rose: 'Роза', snow: 'Снег', lime: 'Лайм', aqua: 'Аква', blood: 'Багрянец', gold: 'Золото', mono: 'Графит' };
  var FL_NAMES = { '1': 'Классика', '2': 'Капля', '3': 'Искра', '4': 'Свеча', '5': 'Двойное', '6': 'Звезда', '7': 'Кристалл' };
  var DONE_COLS = { white: '#ffffff', gold: '#ffd23f', ice: '#6fd0ff', rose: '#ff7bb8', vio: '#b79bff', lime: '#7be04a', aqua: '#2ee6c8', fire: '#ff8a1f' };
  var DONE_NAMES = { white: 'Белый', gold: 'Золото', ice: 'Лёд', rose: 'Роза', vio: 'Фиолет', lime: 'Лайм', aqua: 'Аква', fire: 'Огонь' };

  /* ---------- цвета ---------- */
  function hex2rgb(h) {
    h = String(h || '').replace('#', '');
    if (h.length === 3) h = h.replace(/(.)/g, '$1$1');
    var n = parseInt(h, 16);
    if (isNaN(n) || h.length !== 6) return [91, 108, 255];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgb2hex(r) {
    return '#' + r.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join('');
  }
  function mixc(a, b, t) {
    var x = hex2rgb(a), y = hex2rgb(b);
    return rgb2hex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
  }
  function hueShift(hex, deg) {
    var c = hex2rgb(hex), r = c[0] / 255, g = c[1] / 255, b = c[2] / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if (d) {
      s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = (g - b) / d + (g < b ? 6 : 0); else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
      h /= 6;
    }
    h = (h + deg / 360 + 1) % 1;
    function f(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < .5) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; }
    var q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    return rgb2hex([f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255]);
  }

  function rgba(h, a) { return 'rgba(' + hex2rgb(h).join(',') + ',' + a + ')'; }

  /* нагрузка: лимит заданий в день по категориям (1–40), сумма = 100% КПД дня */
  function applyCaps() {
    var c = (S && S.settings.caps) || {}, sum = 0;
    ['t', 'p', 'h'].forEach(function (k) {
      var v = Math.round(+c[k]); if (isNaN(v)) v = CAPS_DEF[k];
      CAPS[k] = Math.max(1, Math.min(40, v)); sum += CAPS[k];
    });
    CAPS.n = 1; CAPS.m = 1;
    DAY_MAX = sum;
  }

  var ICONS = ['💪', '📖', '💧', '💻', '❤️', '🏃', '🧘', '🎯', '📚', '✍️', '🎧', '🎮', '🍎', '😴', '🧠', '🎨',
    '🎵', '🧹', '💼', '📞', '🛒', '🚿', '🦷', '📝', '🔬', '🌱', '⚡', '🔥', '⭐', '🚀', '🏋️', '🧩',
    '📅', '☀️', '🌙', '🎓', '🛠️', '📈', '🧗', '🍳', '🚭', '🍬', '📵', '🥤', '🏆', '💡', '🧊', '🎸'];


  var EMO_CATS = [
    ['🙂', 'Смайлы', '😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇 🙂 😉 😍 🥰 😘 😎 🤩 🥳 😏 😌 🤔 🤨 😐 😴 🤯 😤 😡 🥶 🥵 😱 😭 🥺 😬 🤗 🫡 🤝 🙏 👍 👏 🙌 👀 🧠'],
    ['💪', 'Спорт и тело', '💪 🏃 🏋️ 🧘 🚴 🏊 ⛹️ 🤸 🧗 🥊 🥋 ⚽ 🏀 🏐 🎾 🏓 🏸 ⛳ 🛹 ⛷️ 🏂 🚶 🤾 🧖 🛌 🦷 👁️ 🫀 🦵 🦾 🧴 🧼 🚿 🛁 😮‍💨'],
    ['🍎', 'Еда и вода', '🍎 🍏 🍌 🍇 🍓 🥝 🍅 🥑 🥦 🥕 🌽 🥔 🍞 🧀 🥚 🍳 🥗 🍲 🍜 🍣 🍕 🍔 🌮 🍪 🍫 🍬 🍩 ☕ 🍵 🥤 💧 🧃 🥛 🍷 🚭 🚫'],
    ['🌱', 'Природа', '🌱 🌿 🍀 🌳 🌴 🌵 🌷 🌸 🌻 🌞 🌙 ⭐ ✨ ⚡ 🔥 ❄️ 🌈 ☔ 🌊 🏔️ 🌍 🐶 🐱 🦊 🐻 🐼 🐸 🐢 🦉 🦋 🐝 🐠 🐕 🐈'],
    ['💼', 'Работа и учёба', '💼 💻 🖥️ ⌨️ 🖱️ 📱 📞 ✉️ 📝 ✍️ 📖 📚 🎓 🔬 🧪 📐 📏 🗂️ 📅 📆 ⏰ ⏳ 📈 📊 📌 📎 🔍 💡 🧩 🛠️ 🔧 ⚙️ 🧮 🗣️ 🎯 🏆'],
    ['🎮', 'Отдых и хобби', '🎮 🕹️ 🎲 ♟️ 🎧 🎵 🎸 🎹 🥁 🎤 🎬 📺 📷 🎨 🖌️ 🧵 🧶 ✂️ 📔 🎭 🎪 🛍️ 🧳 ✈️ 🚗 🚲 ⛺ 🎣 🎁 🎂 🎉'],
    ['🏠', 'Дом и быт', '🏠 🛏️ 🛋️ 🧹 🧺 🧽 🪣 🗑️ 🛒 🍽️ 🔑 🔌 💡 🪴 🧯 🧰 🪥 💊 🩺 🩹 🌡️ 💰 💳 🧾 🐾 👶 👨‍👩‍👧 📦 🚚'],
    ['❤️', 'Символы', '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💯 ✅ ❌ ⭕ ❗ ❓ ⚠️ ♻️ 🔔 🔕 🚀 🏁 🚩 🎖️ 🥇 🥈 🥉 👑 💎 🔮 🪄 ☀️ 🌙 ♾️ ➕ ➖']
  ];
  EMO_CATS.forEach(function (c) { c[2] = c[2].split(' ').filter(Boolean); });
  var STK_SVG = '<svg class="stk" viewBox="0 0 32 32"><defs><linearGradient id="stkg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset="1" stop-color="#ff9a3c"/></linearGradient></defs><circle cx="16" cy="16" r="13" fill="url(#stkg)" stroke="#fff" stroke-width="2"/><circle cx="11.5" cy="13" r="1.8" fill="#4a2a00"/><circle cx="20.5" cy="13" r="1.8" fill="#4a2a00"/><path d="M10 19c1.6 3.2 10.4 3.2 12 0" fill="none" stroke="#4a2a00" stroke-width="2" stroke-linecap="round"/><path d="M26 3l1 2.4 2.4 1-2.4 1L26 10l-1-2.6-2.4-1 2.4-1z" fill="#fff"/></svg>';
  function emojiPicker(cur, T) {
    var ci = T.emoTab || 0, tabs = EMO_CATS.map(function (c, i) { return '<button type="button" class="emo-tab ' + (i === ci ? 'on' : '') + '" data-action="ta-emo-tab" data-i="' + i + '" title="' + c[1] + '">' + c[0] + '</button>'; }).join('');
    return '<div class="emo-box"><button type="button" class="emo-cur ' + (T.emoOpen ? 'on' : '') + '" data-action="ta-emo-toggle"><b>' + (cur || STK_SVG) + '</b><span>Смайлики</span><i>' + (T.emoOpen ? '▴' : '▾') + '</i></button>' +
      (cur ? '<button type="button" class="btn-soft sm" data-action="ta-icon" data-emo="' + cur + '">Убрать</button>' : '') +
      (T.emoOpen ? '<div class="emo-panel"><div class="emo-tabs">' + tabs + '</div><div class="emo-name">' + EMO_CATS[ci][1] + '</div><div class="emo-grid">' + EMO_CATS[ci][2].map(function (e) { return '<button type="button" class="ico-pick ' + (cur === e ? 'on' : '') + '" data-action="ta-icon" data-emo="' + e + '">' + e + '</button>'; }).join('') + '</div></div>' : '') + '</div>';
  }

  /* ---------- состояние ---------- */
  var S = null;           // данные пользователя
  var USER = '';
  var saveTimer = null;
  var UI = {
    view: 'today', popOpen: false, fresh: false,
    projFilter: 'all', projId: null,
    habFilter: 'all', habDate: today(),
    kpdRange: 30, kpdCats: { t: true, m: true, n: true, p: true, h: true },
    motOpen: {}, taskOpen: {}, ta: null,
    todayDate: null, dpY: 0, dpM: 0,
    noteDate: today(), noteMonth: null, noteEditId: null,
    calY: 0, calM: 0
  };

  function defaultState() {
    var t = today();
    return {
      rev: 0, created: t,
      settings: { skin: 'violet', size: 'medium', notifications: false, gfx: '2d', tsh: 'off', qfont: 'normal', bgPreset: (window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light-matte' : 'silk'), fx: 'none', lang: 'ru', flame: '1', flameCol: 'sun', flameFx: 'plain', doneCol: 'white', greet: 'auto', pad: 'glass', nstyle: 'plain', nfont: 'normal', tview: 'both', model: 'orb', layout: { custom: false, items: {}, hidden: [], models: [] }, blur: 'off', caps: Object.assign({}, CAPS_DEF), look: Object.assign({}, LOOK_DEF) },
      profile: { avatar: '' },
      tasks: [], projects: [], motivations: [], notes: [],
      habits: [],
      completed: {}, frozen: {}, talk: {}, models: [], pinned: [], hall: [], hallClosed: {}, hist: []
    };
  }
  function normalize(st) {
    var d = defaultState();
    if (!st || typeof st !== 'object') return d;
    st.rev = st.rev || 0; if (!st.ach || typeof st.ach !== 'object') st.ach = {};
    st.created = st.created || d.created;
    st.settings = Object.assign(d.settings, st.settings || {});
    /* настройки внешнего вида — отдельно для компьютера и для телефона */
    (function () {
      var K = window.__loBase !== undefined ? 'm' : 'd';
      if (!st.devSettings || typeof st.devSettings !== 'object') st.devSettings = {};
      if (!st.devSettings.d && K === 'd') st.devSettings.d = st.settings;
      if (!st.devSettings[K]) { var c = JSON.parse(JSON.stringify(st.devSettings.d || st.settings)); if (K === 'm') { c.layout = { custom: false, items: {}, hidden: [] }; delete c.zoom; delete c.n3z; } st.devSettings[K] = Object.assign(JSON.parse(JSON.stringify(d.settings)), c); }
      st.settings = Object.assign(d.settings, st.devSettings[K]); st.devSettings[K] = st.settings;
    })();
    if (!st.settings.look || typeof st.settings.look !== 'object') st.settings.look = {};
    st.settings.look = Object.assign({}, LOOK_DEF, st.settings.look);
    st.settings.caps = Object.assign({}, CAPS_DEF, st.settings.caps || {});
    st.profile = Object.assign(d.profile, st.profile || {});
    ['tasks', 'projects', 'motivations', 'notes', 'habits'].forEach(function (k) { if (!Array.isArray(st[k])) st[k] = []; });
    st.completed = st.completed || {};
    st.frozen = st.frozen || {};
    st.talk = st.talk || {};
    if (!Array.isArray(st.hall)) st.hall = []; if (!st.hallClosed || typeof st.hallClosed !== 'object') st.hallClosed = {};
    if (!Array.isArray(st.models)) st.models = [];
    st.settings.model = 'none';
    if (!Array.isArray(st.pinned)) st.pinned = [];
    if (!Array.isArray(st.chTpl)) st.chTpl = [];
    if (!Array.isArray(st.choices)) st.choices = [];
    if (!st.carried || typeof st.carried !== 'object') st.carried = {};
    st.tasks.forEach(function (k) { if (!Array.isArray(k.subs)) k.subs = []; });
    (st.projects || []).forEach(function (p) { (function fix(list) { (list || []).forEach(function (n) { if (n.subs && n.subs.length) { fix(n.subs); n.done = n.subs.every(function (q) { return q.done; }); } }); })(p.actions); });
    st.projects.forEach(function (p) { p.actions.forEach(function (x) { if (!Array.isArray(x.subs)) x.subs = []; }); });
    if (st.motivations.length) {            // мотивации переехали в «Заметки»
      st.motivations.forEach(function (m) { st.notes.push({ id: m.id, date: m.cdate || today(), cdate: m.cdate || today(), at: m.at || Date.now(), time: '', text: m.text, author: m.author || '', bg: m.bg || 'none', pinned: !!m.pinned, liked: !!m.liked, likedDate: m.likedDate, kind: 'quote' }); });
      st.motivations = [];
    }
    if (!st.settings.layout || !st.settings.layout.items) st.settings.layout = { custom: false, items: {}, hidden: [] };
    if (!Array.isArray(st.settings.layout.hidden)) st.settings.layout.hidden = [];
    if (!Array.isArray(st.settings.layout.models)) st.settings.layout.models = [];
    st.projects.forEach(function (p) { if (!Array.isArray(p.actions)) p.actions = []; });
    st.habits.forEach(function (h) { if (!h.log) h.log = {}; });
    st.habits = (st.habits || []).filter(function (h) { return !h.sys; });
    return st;
  }


  /* ---------- облако: аккаунт и синхронизация ПК ⇄ телефон ---------- */
  var CLOUD = { url: '', token: '', user: '', ver: 0, pw: null, busy: false, pushedRev: -1, timer: null, poll: null, status: 'off', note: '' };
  function cloudLoad() {
    var o = {}; try { o = JSON.parse(localStorage.getItem('lifeowl.cloud') || '{}'); } catch (e) { o = {}; }
    CLOUD.url = String(o.url != null && o.url !== '' ? o.url : (window.LIFEOWL_SERVER || '')).trim().replace(/\/+$/, '');
    CLOUD.token = o.token || ''; CLOUD.user = o.user || ''; CLOUD.ver = o.ver || 0;
  }
  function cloudStore() { try { localStorage.setItem('lifeowl.cloud', JSON.stringify({ url: CLOUD.url, token: CLOUD.token, user: CLOUD.user, ver: CLOUD.ver })); } catch (e) { /* ignore */ } }
  function cloudOn() { return !!CLOUD.url; }
  function cloudSetStatus(s, note) { CLOUD.status = s; CLOUD.note = note || ''; var l = $('#cloud-link'); if (l) l.textContent = cloudLabel(); var c = $('#cloud-state'); if (c) c.textContent = cloudLabel(true); }
  function cloudLabel(long) {
    if (!cloudOn()) return long ? 'Выключена: работает только на этом устройстве' : '☁ Синхронизация: выключена';
    var t = { ok: 'синхронизировано', sync: 'синхронизация…', off: 'ожидание', offline: 'нет связи с сервером', err: 'ошибка' }[CLOUD.status] || '';
    return (long ? '' : '☁ ') + t + (CLOUD.note ? ' · ' + CLOUD.note : '') + (long ? ' · ' + CLOUD.url.replace(/^https?:\/\//, '') : '');
  }
  function cloudApi(path, method, body, noAuth) {
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    var h = { 'Content-Type': 'application/json' }; if (CLOUD.token && !noAuth) h.Authorization = 'Bearer ' + CLOUD.token;
    return fetch(CLOUD.url + path, { method: method || 'GET', headers: h, body: body ? JSON.stringify(body) : undefined, signal: ctl ? ctl.signal : undefined })
      .then(function (r) { clearTimeout(to); return r.json().then(function (j) { j.http = r.status; return j; }, function () { return { ok: false, http: r.status, error: 'Некорректный ответ сервера' }; }); })
      .catch(function () { clearTimeout(to); return { ok: false, offline: true, error: 'Нет связи с сервером' }; });
  }
  function cloudAuth(mode, u, p) {
    return cloudApi('/api/' + mode, 'POST', { username: u, password: p }, true).then(function (r) {
      if (r.ok) { CLOUD.token = r.token; CLOUD.user = r.username; CLOUD.ver = r.ver || 0; cloudStore(); }
      return r;
    });
  }
  function cloudBusyUi() { return !!DR || !!$('#modal.open') || (document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)); }
  function cloudMerge(L, R) {
    var out = JSON.parse(JSON.stringify(R));
    ['tasks', 'projects', 'notes', 'habits', 'models', 'pinned', 'hall'].forEach(function (k) {
      var res = (out[k] || []).slice();
      (L[k] || []).forEach(function (x) {
        var i = -1; for (var j = 0; j < res.length; j++) if (res[j].id === x.id) { i = j; break; }
        if (i < 0) res.push(x);
        else if (k === 'habits') { var m = JSON.parse(JSON.stringify(x)); m.log = Object.assign({}, res[i].log, x.log); m.late = Object.assign({}, res[i].late, x.late); res[i] = m; }
        else res[i] = x;
      });
      out[k] = res;
    });
    out.hallClosed = Object.assign({}, R.hallClosed, L.hallClosed);
    ['completed', 'frozen'].forEach(function (k) { out[k] = Object.assign({}, R[k], L[k]); });
    out.talk = Object.assign({}, R.talk); Object.keys(L.talk || {}).forEach(function (d) { out.talk[d] = Math.max(out.talk[d] || 0, L.talk[d]); });
    out.devSettings = Object.assign({}, L.devSettings, R.devSettings); (function () { var K = window.__loBase !== undefined ? 'm' : 'd'; out.devSettings[K] = L.settings; })();
    out.settings = L.settings; out.profile = L.profile || R.profile; out.draft = L.draft; out.created = (L.created && R.created) ? (L.created < R.created ? L.created : R.created) : (L.created || R.created);
    return out;
  }
  function cloudApply(st) {
    var keepRev = S.rev; S = normalize(st); S.rev = keepRev + 1; CLOUD.pushedRev = S.rev;
    cache = { rev: -1, data: null }; ucache = { rev: -1, ix: null };
    window.lifeOwlApi.saveState(S);
    applySettings(); applyFreezes(); ensureSysHabit(); ensurePinned(); render();
  }
  function cloudRelogin() {
    if (!CLOUD.pw) { CLOUD.token = ''; cloudStore(); cloudSetStatus('err', 'нужно войти заново'); return Promise.resolve(false); }
    return cloudAuth('login', USER, CLOUD.pw).then(function (r) {
      if (r.ok) return true;
      if (r.code === 'no_user') return cloudAuth('register', USER, CLOUD.pw).then(function (r2) { return !!r2.ok; });     // сервер потерял аккаунт — создаём заново
      return false;
    });
  }
  function cloudPush(force) {
    if (!cloudOn() || !CLOUD.token || !S || CLOUD.busy) return Promise.resolve();
    CLOUD.busy = true; var rev = S.rev; cloudSetStatus('sync');
    return cloudApi('/api/state', 'PUT', { state: S, base: CLOUD.ver, force: !!force }).then(function (r) {
      CLOUD.busy = false;
      if (r.ok) { CLOUD.ver = r.ver; CLOUD.pushedRev = rev; cloudStore(); cloudSetStatus('ok', ''); if (S.rev !== rev) cloudSchedule(); return; }
      if (r.offline) { cloudSetStatus('offline'); return; }
      if (r.code === 'conflict') {
        CLOUD.ver = r.ver; var merged = r.state ? cloudMerge(S, r.state) : S;
        if (cloudBusyUi()) { cloudSetStatus('sync', 'ждём завершения ввода'); setTimeout(function () { cloudPush(); }, 4000); return; }
        cloudApply(merged); return cloudPush();
      }
      if (r.code === 'auth') return cloudRelogin().then(function (ok) { if (ok) return cloudPush(); });
      cloudSetStatus('err', r.error || '');
    });
  }
  function cloudPull() {
    if (!cloudOn() || !CLOUD.token || !S || CLOUD.busy) return Promise.resolve();
    CLOUD.busy = true;
    return cloudApi('/api/state', 'GET').then(function (r) {
      CLOUD.busy = false;
      if (r.offline) { cloudSetStatus('offline'); return; }
      if (r.code === 'auth') return cloudRelogin().then(function (ok) { if (ok) return cloudPull(); });
      if (!r.ok) { cloudSetStatus('err', r.error || ''); return; }
      if (!r.state) { return cloudPush(true); }
      if (r.ver === CLOUD.ver) { cloudSetStatus('ok'); if (S.rev !== CLOUD.pushedRev) return cloudPush(); return; }
      if (cloudBusyUi()) { cloudSetStatus('sync', 'ждём завершения ввода'); return; }
      var dirtyLocal = S.rev !== CLOUD.pushedRev;
      CLOUD.ver = r.ver; cloudStore();
      cloudApply(dirtyLocal ? cloudMerge(S, r.state) : r.state); cloudSetStatus('ok');
      if (dirtyLocal) return cloudPush();
    });
  }
  function cloudSchedule() { if (!cloudOn() || !CLOUD.token) return; clearTimeout(CLOUD.timer); CLOUD.timer = setTimeout(function () { cloudPush(); }, 3500); }
  function cloudStart() {
    clearInterval(CLOUD.poll); clearTimeout(CLOUD.timer);
    if (!cloudOn()) { cloudSetStatus('off'); return; }
    var go = CLOUD.token ? Promise.resolve(true) : (CLOUD.pw ? cloudAuth('login', USER, CLOUD.pw).then(function (r) { if (r.ok) return true; if (r.code === 'no_user') return cloudAuth('register', USER, CLOUD.pw).then(function (r2) { return !!r2.ok; }); return false; }) : Promise.resolve(false));
    go.then(function (ok) { if (!ok) { cloudSetStatus(CLOUD.pw ? 'offline' : 'err', CLOUD.pw ? '' : 'войди заново, чтобы включить синхронизацию'); return; } return cloudPull(); });
    CLOUD.poll = setInterval(function () { if (!document.hidden) cloudPull(); }, 30000);
  }
  window.addEventListener('focus', function () { if (S && cloudOn()) cloudPull(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && S && cloudOn()) cloudPull(); });

  function save() {
    S.rev++; cloudSchedule(); achSchedule();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 200);
  }
  function flush() {
    clearTimeout(saveTimer);
    if (!S) return Promise.resolve();
    return window.lifeOwlApi.saveState(S);
  }

  /* ---------- расчёты ---------- */
  var cache = { rev: -1, data: null };
  var ucache = { rev: -1, ix: null };
  var NOTE_GAP = 3, QUICK_SEC = 30;                         // пауза между засчитанными заметками (мин) · «мгновенное» закрытие (сек)
  function noteValid(n) { var t = (n.text || '').trim(), w = t.split(/\s+/).filter(Boolean).length; return !!n.draw || (t.length >= 20 && w >= 3); }

  /* Индекс «единиц КПД» по датам: сколько чего сделано в каждый день */
  function unitIndex() {
    if (ucache.rev === S.rev && ucache.ix) return ucache.ix;
    var ix = { t: {}, p: {}, n: {}, m: {}, h: {} };
    function inc(o, d) { if (d) o[d] = (o[d] || 0) + 1; }
    var seenT = {};
    S.tasks.forEach(function (k) {
      if (!k.done || !k.date || k.noKpd || k.link) return;
      var key = k.date + '|' + (k.text || '').trim().toLowerCase(); if (seenT[key]) return; seenT[key] = 1;     // одинаковые действия за день — один раз
      ix.t[k.date] = (ix.t[k.date] || 0) + (k.subs && k.subs.length ? 3 : 1);
    });
    S.projects.forEach(function (p) {
      var per = {};
      (function walk(list, top) { (list || []).forEach(function (a) {
        if (a.done && !a.noKpd) { if (a.from) { per[a.day] = (per[a.day] || 0) + 1; } else if (top) inc(ix.p, a.doneDate); }
        walk(a.subs, false);
      }); })(p.actions, true);
      Object.keys(per).forEach(function (d) { if (per[d] >= INT_MIN) ix.p[d] = (ix.p[d] || 0) + per[d]; });   // записи «что я сделал» идут в КПД, когда их минимум 2 за день
    });
    var lastN = {}, seenN = {}, okN = {};
    S.notes.slice().sort(function (x, y) { return (x.at || 0) - (y.at || 0); }).forEach(function (n) {
      var d = n.cdate || n.date, key = d + '|' + (n.text || '').trim().toLowerCase();
      if (!noteValid(n)) { okN[n.id] = false; return; }
      if (n.text && seenN[key]) { okN[n.id] = false; return; }
      if (lastN[d] && n.at && n.at - lastN[d] < NOTE_GAP * 60000) { okN[n.id] = false; return; }
      seenN[key] = 1; lastN[d] = n.at || 0; okN[n.id] = true;
    });
    S.notes.forEach(function (n) { if (okN[n.id] && (n.liked || n.pinned)) inc(ix.m, n.markDate || n.likedDate || n.cdate || n.date); });
    S.habits.forEach(function (h) { Object.keys(h.log).forEach(function (d) { if (h.log[d] && !(h.late && h.late[d])) inc(ix.h, d); }); });
    ucache = { rev: S.rev, ix: ix };
    return ix;
  }

  /* КПД дня: максимум 20 заданий = 100% (3 проекты + 5 сегодня + 5 разговоры + 2 мотивации + 5 привычки) */
  function dayStats(d) {
    var ix = unitIndex();
    var u = {
      t: Math.min(ix.t[d] || 0, CAPS.t), p: Math.min(ix.p[d] || 0, CAPS.p), n: 0,
      m: Math.min(ix.m[d] || 0, CAPS.m), h: Math.min(ix.h[d] || 0, CAPS.h)
    };
    u.m = 0; u.total = u.t + u.p + u.h;
    u.frac = { t: u.t / CAPS.t, m: 0, n: 0, p: u.p / CAPS.p, h: u.h / CAPS.h };
    u.pct = (u.frac.t + u.frac.p + u.frac.h) / 3 * 100;
    return u;
  }

  /* Все дни от начала + префиксные суммы по категориям (для КПД года) */
  function daily() {
    if (cache.rev === S.rev && cache.data) return cache.data;
    var t = today(), start = S.created > t ? t : S.created;
    var n = diffDays(t, start), days = [], pre = { t: [0], p: [0], n: [0], m: [0], h: [0] };
    for (var i = 0; i <= n; i++) {
      var d = addDays(start, i), s = dayStats(d);
      days.push({ date: d, t: s.t, p: s.p, n: s.n, m: s.m, h: s.h, total: s.total, pct: s.pct });
      ['t', 'p', 'n', 'm', 'h'].forEach(function (k) { pre[k].push(pre[k][i] + s.frac[k]); });
    }
    cache = { rev: S.rev, data: { start: start, days: days, pre: pre } };
    return cache.data;
  }
  /* вклад категории в КПД года на день с индексом i: сумма за последние 365 дней / (20 × 365) */
  function contrib(dd, k, i, N) {
    N = N || 365;
    if (i < 0) return 0;
    i = Math.min(i, dd.days.length - 1);
    var lo = Math.max(0, i - N + 1);
    return (dd.pre[k][i + 1] - dd.pre[k][lo]) / (N * 3) * 100;      // 3 категории = 3 очка; период = среднее за N дней
  }
  function yearKpd() {
    var dd = daily(), last = dd.days.length - 1, v = 0;
    ['t', 'm', 'n', 'p', 'h'].forEach(function (k) { v += contrib(dd, k, last); });
    return Math.min(100, v);
  }

  function totals() {
    var tasksDone = S.tasks.filter(function (k) { return k.done; }).length;
    var actionsDone = 0, actionsAll = 0;
    S.projects.forEach(function (p) {
      p.actions.forEach(function (a) { actionsAll++; if (a.done) actionsDone++; });
    });
    var habitsDone = 0;
    S.habits.forEach(function (h) { habitsDone += Object.keys(h.log).filter(function (k) { return h.log[k]; }).length; });
    return {
      tasksDone: tasksDone, tasksAll: S.tasks.length, actionsDone: actionsDone, actionsAll: actionsAll, habitsDone: habitsDone,
      xp: tasksDone * 10 + actionsDone * 20 + habitsDone * 5,
      count: tasksDone + actionsDone + habitsDone + S.notes.length
    };
  }

  function xpToday() {
    var t = today(), x = 0;
    S.tasks.forEach(function (k) { if (k.done && k.date === t) x += 10; });
    S.projects.forEach(function (p) { p.actions.forEach(function (a) { if (a.done && a.doneDate === t) x += 20; }); });
    S.habits.forEach(function (h) { if (h.log[t]) x += 5; });
    return x;
  }
  var RANKS = [
    { name: 'Новичок', xp: 0 }, { name: 'Любитель', xp: 500 }, { name: 'Почти задрот', xp: 1500 },
    { name: 'Постоянец', xp: 3500 }, { name: 'Легенда', xp: 7500 }
  ];
  function rankInfo(xp) {
    var i = 0;
    for (var k = 0; k < RANKS.length; k++) if (xp >= RANKS[k].xp) i = k;
    var cur = RANKS[i], next = RANKS[i + 1] || null;
    var prog = next ? (xp - cur.xp) / (next.xp - cur.xp) : 1;
    return { cur: cur, next: next, prog: prog };
  }

  function earnedFreezes(c) { return c < 10 ? 0 : 1 + Math.floor((c - 10) / 15); }
  function streakInfo(from) {
    var t = today();
    var d = from || (S.completed[t] ? t : addDays(t, -1));
    var c = 0, used = 0, guard = 0;
    while ((S.completed[d] || S.frozen[d]) && guard++ < 4000) {
      if (S.completed[d]) c++; else used++;
      d = addDays(d, -1);
    }
    var earned = earnedFreezes(c);
    return { streak: c, earned: earned, used: used, avail: Math.max(0, earned - used) };
  }
  function applyFreezes() {
    var t = today();
    var keys = Object.keys(S.completed).concat(Object.keys(S.frozen)).filter(function (k) { return k < t; }).sort();
    if (!keys.length) return;
    var last = keys[keys.length - 1];
    var gap = diffDays(t, last) - 1;
    if (gap < 1) return;
    var si = streakInfo(last);
    if (si.streak > 0 && si.avail >= gap) {
      for (var i = 1; i <= gap; i++) S.frozen[addDays(last, i)] = true;
      save();
    }
  }
  function chSig(opts) { return (opts || []).map(function (o) { return (o.text || '').toLowerCase(); }).sort().join('|'); }
  function chTplOf(opts, create) {
    S.chTpl = S.chTpl || []; var sig = chSig(opts), tp = S.chTpl.filter(function (x) { return chSig(x.opts) === sig; })[0];
    if (!tp && create) {
      tp = { id: uid(), opts: opts.map(function (o) { return { text: o.text, icon: o.icon || '', subs: (o.subs || []).slice() }; }), pin: false, at: Date.now() };
      S.chTpl.unshift(tp);
      while (S.chTpl.length > 60) { var di = -1; for (var i = S.chTpl.length - 1; i >= 0; i--) if (!S.chTpl[i].pin) { di = i; break; } if (di < 0) break; S.chTpl.splice(di, 1); }
    } else if (tp) tp.at = Date.now();
    return tp;
  }
  function chWin(tp, t) { return { id: uid(), opts: JSON.parse(JSON.stringify(tp.opts)), date: t, picked: null, rep: !!tp.pin, tpl: tp.id }; }
  function chSync(t) {
    S.choices = S.choices || []; S.chTpl = S.chTpl || [];
    S.choices.forEach(function (c) { if (!c.tpl || !byId(S.chTpl, c.tpl)) { var tp = chTplOf(c.opts, true); c.tpl = tp.id; if (c.rep !== false && !c.mig) tp.pin = true; c.mig = 1; } });
    S.choices = S.choices.filter(function (c) {
      var tp = byId(S.chTpl, c.tpl), pin = !!(tp && tp.pin);
      if (c.picked) return c.picked >= t;
      return pin || !c.date || c.date >= t;
    });
    S.choices = S.choices.filter(function (c) { return c.picked || !S.choices.some(function (o) { return o !== c && o.tpl === c.tpl && o.picked && o.picked >= t; }); });
    var seenW = {}; S.choices = S.choices.filter(function (c) { if (c.picked) return true; if (seenW[c.tpl]) return false; seenW[c.tpl] = 1; return true; });
    S.chTpl.forEach(function (tp) { if (tp.pin && !S.choices.some(function (c) { return c.tpl === tp.id; })) S.choices.push(chWin(tp, t)); });
    S.choices.forEach(function (c) { var tp = byId(S.chTpl, c.tpl); c.rep = !!(tp && tp.pin); });
  }
  function ensurePinned() {
    var t = today();
    /* выборочные действия: любой созданный выбор остаётся в «Выборах» (история). Закреплённый шаблон каждое утро даёт новое окно выбора;
       незакреплённые окна прошлых дней уходят в историю выборов, а не пропадают */
    chSync(t);
    /* невыполненные дела прошлых дней не теряются — переходят на сегодня */
    S.carried = S.carried || {};
    if (!S.carried[t]) {
      S.carried[t] = 1; var ks = Object.keys(S.carried); if (ks.length > 8) ks.sort().slice(0, ks.length - 8).forEach(function (x) { delete S.carried[x]; });
      var prev = {}; S.tasks.forEach(function (k) { if (k.date === t) prev[(k.text || '').trim().toLowerCase()] = 1; });
      var last = ''; S.tasks.forEach(function (k) { if (k.date < t && k.date > last) last = k.date; });
      if (last) S.tasks.slice().forEach(function (k) {
        var key = (k.text || '').trim().toLowerCase();
        if (k.date !== last || k.done || k.opt || k.tpl || k.ch || k.link || !key || prev[key]) return;
        if (S.hallClosed && S.hallClosed[normAct(k.text)]) return;
        prev[key] = 1;
        S.tasks.push({ id: uid(), text: k.text, icon: k.icon, done: false, date: t, cat: Date.now(), from: k.date, note: k.note || '', at: k.at || '', ev: k.ev || 0, ind: !!k.ind, ints: (k.ints || []).map(function (x) { return Object.assign({}, x, { id: uid(), done: false }); }), subs: (k.subs || []).map(function (x) { return { id: uid(), text: x.text, done: false, opt: !!x.opt }; }) });
      });
      /* всё, что было вчера и не закреплено, остаётся в истории — можно вернуть или закрепить */
      if (last) S.tasks.forEach(function (k) {
        if (k.date !== last || k.tpl || k.ch || k.link || !(k.text || '').trim()) return;
        var key2 = (k.text || '').trim().toLowerCase();
        if (S.tasks.some(function (x) { return x.date === t && (x.text || '').trim().toLowerCase() === key2; })) return;
        if ((S.hist || []).some(function (e) { return e.why === 'past' && (e.k.text || '').trim().toLowerCase() === key2; })) return;
        S.hist = S.hist || []; S.hist.unshift({ id: uid(), k: JSON.parse(JSON.stringify(k)), why: 'past', at: Date.now(), p: null }); if (S.hist.length > 500) S.hist.length = 500;
      });
    }
    S.pinned.forEach(function (p) {
      if (S.tasks.some(function (k) { return k.date === t && k.tpl === p.id; })) return;
      S.tasks.push({ id: uid(), text: p.text, icon: p.icon, done: false, date: t, tpl: p.id, ints: (p.ints || []).map(function (x) { return Object.assign({}, x, { id: uid() }); }), ind: !!p.ind, at: p.at || '', ev: p.ev || 0, note: p.note || '', opt: !!p.opt, subs: (p.subs || []).map(function (s, i) { return { id: uid(), text: s, done: false, opt: !!(p.subOpt && p.subOpt[i]) }; }) });
    });
  }
  function ensureSysHabit() {
    var t = today(), ch = false;
    
    if (ch) save();
  }

  function projPct(p) {
    var tot = p.actions.length;
    if (!tot) return 0;
    return Math.round(p.actions.filter(function (a) { return a.done; }).length / tot * 100);
  }
  function habitWeek(h) {
    var t = today(), ws = weekStart(t), done = 0, el = 0;
    for (var i = 0; i < 7; i++) {
      var d = addDays(ws, i);
      if (d > t) break;
      el++; if (h.log[d]) done++;
    }
    return { done: done, el: el || 1 };
  }

  /* ---------- графики ---------- */
  var chartReg = [];
  function niceMax(max) {
    if (max <= 0) return 1;
    var c = [0.5, 1, 2, 5, 10, 20, 50, 100];
    for (var i = 0; i < c.length; i++) if (c[i] >= max * 1.15) return c[i];
    return 100;
  }
  function rnd(v) { return Math.round(v * 10) / 10; }
  function smooth(P, lo, hi) {
    function cl(v) { return Math.max(lo, Math.min(hi, v)); }
    if (P.length === 1) return 'M' + P[0].x + ',' + P[0].y + ' L' + P[0].x + ',' + P[0].y;
    var d = 'M' + rnd(P[0].x) + ',' + rnd(P[0].y);
    for (var i = 0; i < P.length - 1; i++) {
      var p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
      d += ' C' + rnd(p1.x + (p2.x - p0.x) / 6) + ',' + rnd(cl(p1.y + (p2.y - p0.y) / 6)) + ' ' +
        rnd(p2.x - (p3.x - p1.x) / 6) + ',' + rnd(cl(p2.y - (p3.y - p1.y) / 6)) + ' ' + rnd(p2.x) + ',' + rnd(p2.y);
    }
    return d;
  }
  /* ширина viewBox компенсирует масштаб интерфейса: UI мельче → поле шире, высота в CSS-px прежняя → график компактный */
  function chartW(w) { var z = SIZE_K[(S && S.settings.size) || 'medium'] || 1; return Math.round(w / z); }
  function chartGeom(o) {
    var W = o.abs ? o.W : chartW(o.W || 640), H = o.H || 230, pl = 46, pr = 22, pt = 26, pb = 30;
    var iw = W - pl - pr, ih = H - pt - pb, n = o.pts.length;
    var P = o.pts.map(function (v, i) {
      return { x: rnd(pl + (n <= 1 ? iw / 2 : iw * i / (n - 1))), y: rnd(pt + ih * (1 - Math.min(v, o.ymax) / o.ymax)) };
    });
    var line = smooth(P, pt, pt + ih);
    var area = line + ' L' + P[P.length - 1].x + ',' + (pt + ih) + ' L' + P[0].x + ',' + (pt + ih) + ' Z';
    var ticks = [0, 0.25, 0.5, 0.75, 1].map(function (f) {
      return { y: rnd(pt + ih * (1 - f)), label: fmtPct(o.ymax * f) + '%' };
    });
    var last = P[P.length - 1];
    var tagX = Math.max(pl + 30, Math.min(W - pr - 30, last.x));
    return { W: W, H: H, pl: pl, pr: pr, pt: pt, ih: ih, P: P, line: line, area: area, ticks: ticks, tagX: tagX, tagY: last.y, tag: fmtPct(o.pts[o.pts.length - 1]) + '%' };
  }
  function dpath(d) { return "path('" + d + "')"; }
  function chartSvg(o) {
    var g = chartGeom(o), id = o.id;
    chartReg.push({ id: id, labels: o.labels, vals: o.pts, g: g, o: o });
    var h = '<svg class="chart' + (UI.fresh ? ' fresh' : '') + '" id="' + id + '" viewBox="0 0 ' + g.W + ' ' + g.H + '"><defs>' +
      '<linearGradient id="' + id + '-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b7cff" stop-opacity=".42"/><stop offset="1" stop-color="#6b7cff" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="' + id + '-s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5b8cff"/><stop offset="1" stop-color="#a98bff"/></linearGradient>' +
      '</defs>';
    g.ticks.forEach(function (t, i) {
      h += '<line class="c-grid" x1="' + g.pl + '" x2="' + (g.W - g.pr) + '" y1="' + t.y + '" y2="' + t.y + '"/>' +
        '<text class="c-tick" data-t="' + i + '" x="' + (g.pl - 8) + '" y="' + (t.y + 4) + '" text-anchor="end">' + t.label + '</text>';
    });
    h += '<path class="c-area" d="' + g.area + '" fill="url(#' + id + '-g)"/>' +
      '<path class="c-glow" pathLength="1" d="' + g.line + '" stroke="url(#' + id + '-s)"/>' +
      '<path class="c-line" pathLength="1" d="' + g.line + '" stroke="url(#' + id + '-s)"/>';
    var lp = g.P[g.P.length - 1], n = g.P.length;
    h += '<circle class="c-pulse" cx="' + lp.x + '" cy="' + lp.y + '" r="5"/><g class="c-dots">' + g.P.map(function (p, i) {
      var last = i === n - 1;
      if (n > 14 && !last) return '';
      return '<circle class="c-dot' + (last ? ' last' : '') + '" data-i="' + i + '" style="--i:' + i + '" cx="' + p.x + '" cy="' + p.y + '" r="' + (last ? 5 : 3.5) + '"/>';
    }).join('') + '</g>';
    var step = Math.max(1, Math.ceil(n / 7));
    o.labels.forEach(function (l, i) {
      if (i % step === 0 || i === n - 1) h += '<text class="c-x" x="' + g.P[i].x + '" y="' + (g.H - 8) + '" text-anchor="middle">' + esc(l) + '</text>';
    });
    h += '<g class="c-hov"><line class="c-hl" x1="0" x2="0" y1="' + g.pt + '" y2="' + (g.pt + g.ih) + '"/><circle class="c-hd" cx="0" cy="0" r="5.5"/>' +
      '<g class="c-ht"><rect x="-44" y="-52" width="88" height="40" rx="10"/><text class="t1" x="0" y="-36" text-anchor="middle"></text><text class="t2" x="0" y="-20" text-anchor="middle"></text></g></g>';
    h += '<g class="c-tag" style="transform:translate(' + g.tagX + 'px,' + g.tagY + 'px)"><rect x="-30" y="-36" width="60" height="22" rx="11"/><text x="0" y="-21" text-anchor="middle">' + g.tag + '</text></g></svg>';
    return h;
  }
  function chartPatch(o) {
    var svg = document.getElementById(o.id);
    if (!svg) return;
    var reg0 = chartReg.filter(function (r) { return r.id === o.id; })[0];
    var g = chartGeom(reg0 ? { pts: o.pts, ymax: o.ymax, W: reg0.g.W, H: reg0.g.H, abs: true } : o);
    chartReg.forEach(function (r) { if (r.id === o.id) { r.g = g; r.vals = o.pts; r.o.pts = o.pts; r.o.ymax = o.ymax; } });
    $$('.c-line, .c-glow', svg).forEach(function (p) { p.style.d = dpath(g.line); });
    $('.c-area', svg).style.d = dpath(g.area);
    $$('.c-dot', svg).forEach(function (c) {
      var p = g.P[+c.getAttribute('data-i')];
      if (p) { c.style.cx = p.x + 'px'; c.style.cy = p.y + 'px'; }
    });
    var lp = g.P[g.P.length - 1], pu = $('.c-pulse', svg);
    pu.style.cx = lp.x + 'px'; pu.style.cy = lp.y + 'px';
    $$('.c-tick', svg).forEach(function (t) { t.textContent = g.ticks[+t.getAttribute('data-t')].label; });
    var tag = $('.c-tag', svg);
    tag.style.transform = 'translate(' + g.tagX + 'px,' + g.tagY + 'px)';
    $('text', tag).textContent = g.tag;
  }
  /* подгоняет viewBox каждого графика под реальную ширину контейнера: подписи всегда нормального размера, высота постоянная */
  function fitCharts() {
    var olds = chartReg.slice(); chartReg = [];
    olds.forEach(function (r) {
      var svg = document.getElementById(r.id);
      if (!svg) return;
      var w = Math.round(svg.getBoundingClientRect().width);
      if (w > 120 && Math.abs(w - r.g.W) > 3) {
        var tmp = document.createElement('div');
        tmp.innerHTML = chartSvg(Object.assign({}, r.o, { W: w, abs: true }));
        svg.parentNode.replaceChild(tmp.firstChild, svg);
      } else chartReg.push(r);
    });
  }
  function attachHover(reg) {
    var svg = document.getElementById(reg.id);
    if (!svg) return;
    if (svg._hov) return;
    svg._hov = true;
    var hov = $('.c-hov', svg);
    svg.addEventListener('mousemove', function (ev) {
      var g = reg.g, r = svg.getBoundingClientRect();
      if (!r.width) return;
      var x = (ev.clientX - r.left) / r.width * g.W, best = 0, bd = 1e9;
      for (var i = 0; i < g.P.length; i++) { var d = Math.abs(g.P[i].x - x); if (d < bd) { bd = d; best = i; } }
      var p = g.P[best], dx = 0;
      if (p.x - 44 < 4) dx = 4 - (p.x - 44);
      if (p.x + 44 > g.W - 4) dx = (g.W - 4) - (p.x + 44);
      hov.style.transform = 'translate(' + p.x + 'px,0px)';
      $('.c-hd', hov).setAttribute('cy', p.y);
      $('.c-ht', hov).setAttribute('transform', 'translate(' + dx + ',' + p.y + ')');
      $('.t1', hov).textContent = reg.labels[best];
      $('.t2', hov).textContent = fmtPct(reg.vals[best]) + '%';
      hov.classList.add('on');
    });
    svg.addEventListener('mouseleave', function () { hov.classList.remove('on'); });
  }
    function ringSvg(pct, size) {
    var r = 46, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(100, pct)) / 100);
    return '<svg class="ring" viewBox="0 0 120 120" style="width:' + (size || 110) + 'px;height:' + (size || 110) + 'px">' +
      '<defs><linearGradient id="rg' + Math.round(pct) + (size || 0) + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b8cff"/><stop offset="1" stop-color="#9a6cff"/></linearGradient></defs>' +
      '<circle cx="60" cy="60" r="' + r + '" class="ring-bg"/>' +
      '<circle cx="60" cy="60" r="' + r + '" class="ring-fg" stroke="url(#rg' + Math.round(pct) + (size || 0) + ')" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 60 60)"/>' +
      '<text x="60" y="67" text-anchor="middle" class="ring-t">' + Math.round(pct) + '%</text></svg>';
  }

  /* ---------- модалки ---------- */
  var modalCfg = null;
  function openModal(html, wide) {
    var m = $('#modal'), was = m.classList.contains('open') ? m.querySelector('.modal-card') : null, keepTop = was ? was.scrollTop : 0, cls = was && was.className.indexOf('sty-card') >= 0 ? was.className : null;
    var oldSig = null;
    if (was && !cls) { oldSig = {}; (function walk(n, d) { [].forEach.call(n.children, function (c) { oldSig[c.outerHTML] = 1; if (d < 4) walk(c, d + 1); }); })(was, 0); }
    m.innerHTML = '<div class="modal-bg" data-action="modal-close"></div><div class="modal-card glass ' + (wide ? 'wide' : '') + '">' + html + '</div>';
    if (!was) void m.offsetWidth;
    m.classList.add('open'); document.body.classList.add('mo');
    if (was) { var nc = m.querySelector('.modal-card'); if (nc) { nc.style.transition = 'none'; nc.scrollTop = keepTop; if (oldSig) modalDiffAnim(nc, oldSig); } }
  }
  /* при перерисовке окна «оживляем» только то, что изменилось: выбранная кнопка, раскрывшийся блок, новая строка */
  function modalDiffAnim(card, oldSig) {
    if (!card.animate || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    var n = 0, EZ = 'cubic-bezier(.22,1,.36,1)';
    (function walk(el, d) {
      [].forEach.call(el.children, function (c) {
        if (n >= 12 || oldSig[c.outerHTML]) return;
        var big = c.classList.contains('tm-body') || c.classList.contains('pic-grid') || c.classList.contains('emo-panel') || c.classList.contains('tm-clock');
        if (!big && d < 4 && c.children.length && c.tagName !== 'BUTTON' && c.tagName !== 'INPUT' && c.tagName !== 'TEXTAREA') { walk(c, d + 1); return; }
        n++; var pop = c.tagName === 'BUTTON' || c.classList.contains('tm-card'), dl = n * 45;
        if (big) c.animate([{ opacity: 0, clipPath: 'inset(0 0 100% 0)', transform: 'translate3d(0,-10px,0)' }, { opacity: 1, clipPath: 'inset(0 0 0 0)', transform: 'none' }], { duration: 560, delay: dl, easing: EZ, fill: 'backwards' });
        else if (pop) c.animate([{ transform: 'scale(.92)' }, { transform: 'scale(1.035)', offset: .55 }, { transform: 'scale(1)' }], { duration: 480, delay: dl, easing: EZ });
        else c.animate([{ opacity: 0, transform: 'translate3d(0,12px,0)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: dl, easing: EZ, fill: 'backwards' });
      });
    })(card, 0);
  }
  function closeModal() {
    var m = $('#modal');
    m.classList.remove('open'); document.body.classList.remove('mo');
    modalCfg = null; UI.stylesOpen = false; UI.helpOpen = false;
    setTimeout(function () { if (!m.classList.contains('open')) m.innerHTML = ''; }, 320);
  }
  function toast(msg, ok) {
    var t = $('#toast');
    t.innerHTML = (ok ? '<span class="t-ico">' + ic('tick') + '</span>' : '') + '<span>' + esc(msg) + '</span>';
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  /* «Задание выполнено! +5% к КПД» — одна единица = 5% КПД дня (20 единиц = 100%) */
  function gainToast(title, units) {
    var pct = units * 100 / DAY_MAX;   // приблизительно: 1 очко категории
    toast(units > 0 ? title + ' +' + fmtPct(pct) + '% к КПД' : title + ' Дневной лимит этой категории уже набран', true);
  }
  function confirmBox(text, onYes, yesLabel) {
    openModal('<h3>Подтверди действие</h3><p class="muted mb">' + esc(text) + '</p>' +
      '<div class="modal-actions"><button class="btn-soft" data-action="modal-close">Отмена</button>' +
      '<button class="btn-danger" id="confirm-yes">' + esc(yesLabel || 'Удалить') + '</button></div>');
    $('#confirm-yes').addEventListener('click', function () { closeModal(); onYes(); });
  }
  function avatarOrIcon(avatar, icon, cls) {
    if (avatar) return '<span class="ibox ' + (cls || '') + '"><img src="' + avatar + '" alt=""></span>';
    return '<span class="ibox ' + (cls || '') + '"><span class="emo">' + esc(icon || '⭐') + '</span></span>';
  }

  /* универсальная форма: fields = [{key,label,type:text|textarea|select|icon|avatar,options,required,max}] */
  function formModal(cfg) {
    var vals = Object.assign({}, cfg.values || {});
    var h = '<h3>' + esc(cfg.title) + '</h3><form id="mform" autocomplete="off">';
    cfg.fields.forEach(function (f) {
      var hasAv = cfg.fields.some(function (x) { return x.type === 'avatar'; }), hasIc = cfg.fields.some(function (x) { return x.type === 'icon'; });
      if (f.type === 'avatar' && hasIc) return;
      if (f.type === 'icon' || f.type === 'avatar') {
        var icF = cfg.fields.filter(function (x) { return x.type === 'icon'; })[0], avK = hasAv ? cfg.fields.filter(function (x) { return x.type === 'avatar'; })[0].key : null;
        h += '<div class="fld pic"><span>Картинка</span><div class="pic-row"><div class="pic-prev" id="av-prev">' + (avK && vals[avK] ? '<img src="' + vals[avK] + '" alt="">' : '<b>' + (icF && vals[icF.key] ? vals[icF.key] : '🖼️') + '</b>') + '</div><div class="pic-btns">' +
          (avK ? '<button type="button" class="btn-primary sm" id="av-btn">' + ic('image') + ' Фото из галереи</button>' : '') +
          (icF ? '<button type="button" class="btn-soft sm" id="pic-emo">Смайлик ▾</button>' : '') +
          '<button type="button" class="btn-soft sm" id="av-clear">Убрать</button></div></div>' +
          (avK ? '<input type="file" id="av-file" accept="image/*" class="hidden">' : '') +
          (icF ? '<div class="pic-grid" id="pic-grid"><div class="icon-grid" data-icons="' + icF.key + '">' + ICONS.map(function (e) { return '<button type="button" class="ico-pick ' + (vals[icF.key] === e ? 'on' : '') + '" data-emo="' + e + '">' + e + '</button>'; }).join('') + '</div></div>' : '') + '</div>';
        return;
      }
      h += '<div class="fld"><span>' + esc(f.label) + '</span>';
      if (f.type === 'text') {
        h += '<input name="' + f.key + '" maxlength="' + (f.max || 120) + '" value="' + esc(vals[f.key] || '') + '">';
      } else if (f.type === 'textarea') {
        h += '<textarea name="' + f.key + '" rows="' + (f.rows || 3) + '" maxlength="' + (f.max || 400) + '">' + esc(vals[f.key] || '') + '</textarea>';
      } else if (f.type === 'select') {
        h += '<div class="seg" data-seg="' + f.key + '">' + f.options.map(function (o) {
          return '<button type="button" class="seg-b ' + (vals[f.key] === o[0] ? 'on' : '') + '" data-val="' + o[0] + '">' + esc(o[1]) + '</button>';
        }).join('') + '</div>';
      } else if (f.type === 'icon') {
        h += '<div class="muted mb" style="font-size:12px">Иконка необязательна: нажми на выбранную ещё раз, чтобы убрать</div><div class="icon-grid" data-icons="' + f.key + '">' + ICONS.map(function (e) {
          return '<button type="button" class="ico-pick ' + (vals[f.key] === e ? 'on' : '') + '" data-emo="' + e + '">' + e + '</button>';
        }).join('') + '</div>';
      } else if (f.type === 'avatar') {
        h += '<div class="avatar-pick"><span id="av-prev">' + (vals[f.key] ? '<img src="' + vals[f.key] + '" alt="">' : '<em>нет</em>') + '</span>' +
          '<button type="button" class="btn-soft sm" id="av-btn">Загрузить своё изображение</button>' +
          '<button type="button" class="btn-soft sm" id="av-clear">Убрать</button>' +
          '<input type="file" id="av-file" accept="image/*" class="hidden"></div>';
      }
      h += '</div>';
    });
    h += '<div class="err" id="merr"></div><div class="modal-actions"><button type="button" class="btn-soft" data-action="modal-close">Отмена</button>' +
      '<button type="submit" class="btn-primary">' + esc(cfg.submit || 'Сохранить') + '</button></div></form>';
    openModal(h);
    var form = $('#mform');
    var avF = cfg.fields.filter(function (f) { return f.type === 'avatar'; })[0], icF2 = cfg.fields.filter(function (f) { return f.type === 'icon'; })[0];
    function picPrev() { var pv = $('#av-prev'); if (!pv) return; pv.innerHTML = (avF && vals[avF.key]) ? '<img src="' + vals[avF.key] + '" alt="">' : '<b>' + ((icF2 && vals[icF2.key]) || '🖼️') + '</b>'; pv.animate && pv.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1.06)', offset: .6 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' }); }
    $$('[data-icons] .ico-pick', form).forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.parentNode.getAttribute('data-icons');
        var was = b.classList.contains('on'); vals[key] = was ? '' : b.getAttribute('data-emo');
        if (avF && !was) vals[avF.key] = '';
        $$('.ico-pick', b.parentNode).forEach(function (x) { x.classList.toggle('on', !was && x === b); });
        picPrev();
      });
    });
    var pe = $('#pic-emo'); if (pe) pe.addEventListener('click', function () { var g = $('#pic-grid'); g.classList.toggle('open'); pe.textContent = g.classList.contains('open') ? 'Смайлик ▴' : 'Смайлик ▾'; });
    var pc = $('#av-clear'); if (pc) pc.addEventListener('click', function () { if (avF) vals[avF.key] = ''; if (icF2) { vals[icF2.key] = ''; $$('.ico-pick', form).forEach(function (x) { x.classList.remove('on'); }); } picPrev(); });
    $$('[data-seg] .seg-b', form).forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.parentNode.getAttribute('data-seg');
        vals[key] = b.getAttribute('data-val');
        $$('.seg-b', b.parentNode).forEach(function (x) { x.classList.toggle('on', x === b); });
      });
    });
    if (avF) {
      $('#av-btn').addEventListener('click', function () { $('#av-file').click(); });
      $('#av-file').addEventListener('change', function (e) {
        var f = e.target.files && e.target.files[0];
        if (!f) return;
        resizeImage(f, 320, function (url) { vals[avF.key] = url; picPrev(); });
      });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      cfg.fields.forEach(function (f) {
        if (f.type === 'text' || f.type === 'textarea') vals[f.key] = form.elements[f.key].value.trim();
      });
      for (var i = 0; i < cfg.fields.length; i++) {
        var f = cfg.fields[i];
        if (f.required && !vals[f.key]) { $('#merr').textContent = 'Заполни поле «' + f.label + '»'; return; }
      }
      closeModal();
      cfg.onSubmit(vals);
    });
    var first = $('input[name]', form) || $('textarea', form);
    if (first) setTimeout(function () { first.focus(); }, 60);
  }
  function resizeImageMax(file, maxW, maxH, q, cb) {
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var k = Math.min(1, maxW / img.width, maxH / img.height);
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        cb(c.toDataURL('image/jpeg', q));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  }
  /* обои: маленькие файлы — как есть, большие — не больше 4K и jpeg 0.95 */
  /* обои: подгоняем под экран (×1.5) с высоким качеством, как раз чтобы Chromium не сжимал картинку грубо (это и даёт «пиксели») */
  function loadBgImage(file, cb) {
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        if (file.size <= 14e6 && img.width <= 7680 && img.height <= 4320) { cb(fr.result); return; }       // хорошее по размеру — храним как есть, без пересжатия
        var dpr = Math.max(1, window.devicePixelRatio || 1);
        var tw = Math.min(BG_MAX_W, Math.ceil((screen.width || 1920) * dpr * 1.25)), th = Math.min(BG_MAX_H, Math.ceil((screen.height || 1080) * dpr * 1.25));
        var k = Math.max(tw / img.width, th / img.height);
        if (k >= 1) { cb(fr.result); return; }               // картинка не больше экрана — храним оригинал как есть
        var w = img.width, h = img.height, src = img, c;
        var fw = Math.round(img.width * k), fh = Math.round(img.height * k);
        while (w / 2 >= fw) {                                 // ступенчатое уменьшение вдвое — без «лесенок»
          c = document.createElement('canvas'); c.width = w = Math.round(w / 2); c.height = h = Math.round(h / 2);
          var x1 = c.getContext('2d'); x1.imageSmoothingEnabled = true; x1.imageSmoothingQuality = 'high'; x1.drawImage(src, 0, 0, w, h); src = c;
        }
        c = document.createElement('canvas'); c.width = fw; c.height = fh;
        var x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, fw, fh);
        cb(c.toDataURL('image/jpeg', BG_JPEG_Q));
      };
      img.onerror = function () { cb(fr.result); };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  }
  function resizeImage(file, size, cb) {
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas');
        c.width = size; c.height = size;
        var x = c.getContext('2d');
        var s = Math.min(img.width, img.height);
        x.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
        cb(c.toDataURL('image/png'));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  }

  /* ---------- календарь ---------- */
  function habMin() { var m = today(); S.habits.forEach(function (h) { if (h.created && h.created < m) m = h.created; }); return m; }
  function firstDay() {
    var t = today(), lo = t;
    function u(d) { if (d && d < lo) lo = d; }
    S.tasks.forEach(function (k) { u(k.date); });
    S.notes.forEach(function (n) { u(n.cdate || n.date); });
    Object.keys(S.completed).forEach(u); Object.keys(S.frozen).forEach(u);
    S.habits.forEach(function (h) { Object.keys(h.log || {}).forEach(function (d) { if (h.log[d]) u(d); }); });
    S.projects.forEach(function (p) { p.actions.forEach(function (x) { if (x.done) u(x.doneDate); }); });
    S.motivations.forEach(function (m) { u(m.cdate); });
    return lo;
  }
  function calHtml(y, m, cellFn, action) {
    var lo = firstDay(), hi = today(), ymC = y * 12 + m, ymLo = +lo.slice(0, 4) * 12 + (+lo.slice(5, 7) - 1), ymHi = +hi.slice(0, 4) * 12 + (+hi.slice(5, 7) - 1);
    var first = new Date(y, m, 1), off = (first.getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate();
    var h = '<div class="cal"><div class="cal-head"><button class="ico-btn" data-action="' + action + '-prev"' + (ymC <= ymLo ? ' disabled' : '') + '>' + ic('chevL') + '</button>' +
      '<b>' + MONTHS_NOM[m] + ' ' + y + '</b><button class="ico-btn" data-action="' + action + '-next"' + (ymC >= ymHi ? ' disabled' : '') + '>' + ic('chevR') + '</button></div><div class="cal-grid">';
    DOW.forEach(function (d) { h += '<i class="dw">' + d + '</i>'; });
    for (var i = 0; i < off; i++) h += '<i></i>';
    for (var d = 1; d <= dim; d++) {
      var s = y + '-' + pad(m + 1) + '-' + pad(d);
      var c = cellFn(s), outR = s < lo || s > hi, at = c.attr || '';
      if (outR && at.indexOf('disabled') < 0 && at) at += ' disabled';
      h += '<button class="cd ' + c.cls + (outR ? ' off' : '') + '" ' + at + '>' + d + '</button>';
    }
    return h + '</div></div>';
  }
  /* ---------- плашка серии (под огоньком) ---------- */
  function dayHeat(d) {
    var u = dayStats(d).total;
    return u >= 10 ? 'heat3' : u >= 5 ? 'heat2' : u >= 1 ? 'heat1' : '';
  }
  function finishBtn() { return ''; }
  /* День засчитывается сам, как только набрано FINISH_MIN заданий; запоминаем время — на нём строится «золотое время» */
  function autoDay() {
    if (!S) return; var t = today();
    if (S.completed[t]) {
      if (S.dayAuto === t && dayStats(t).total < FINISH_MIN) { delete S.completed[t]; if (S.dayAt) delete S.dayAt[t]; S.dayAuto = null; save(); }
      return;
    }
    if (dayStats(t).total >= FINISH_MIN) {
      var n = new Date(); S.completed[t] = true; S.dayAuto = t; S.dayAt = S.dayAt || {}; S.dayAt[t] = n.getHours() * 60 + n.getMinutes();
      save(); toast('Серия продлилась! 🔥', true);
    }
  }
  function stabInfo() {
    var days = Object.keys(S.dayAt || {}).filter(function (d) { return S.completed[d]; }).sort().slice(-14);
    if (days.length < 3) return { n: days.length, ok: 0, mid: null, pct: 0 };
    var v = days.map(function (d) { return S.dayAt[d]; }).sort(function (a, b) { return a - b; }), med = v[Math.floor(v.length / 2)];
    var ok = v.filter(function (x) { return Math.abs(x - med) <= 60; }).length;
    return { n: days.length, ok: ok, mid: med, pct: Math.round(ok / days.length * 100) };
  }
  function hhmm(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function popHtml() {
    var si = streakInfo(), t = today(), st = dayStats(t), ws = weekStart(t);
    var week = DOW.map(function (n, i) {
      var d = addDays(ws, i), c = S.completed[d], f = S.frozen[d];
      return '<div class="wk ' + (c ? 'done' : f ? 'froze' : '') + (d === t ? ' today' : '') + (d > t ? ' fut' : '') + '"><i>' +
        (c ? FLAME('mini') : f ? '🧊' : '') + '</i><span>' + n + '</span></div>';
    }).join('');
    var pct = Math.min(100, st.total / FINISH_MIN * 100);
    return '<div class="sp-head">' + FLAME('big') + '<div class="sp-t"><b class="sp-num">' + si.streak + '</b><span>' + plural(si.streak, ['день', 'дня', 'дней']) + ' подряд</span></div>' +
      '<button class="ico-btn" data-action="pop-close" title="Закрыть">' + ic('close') + '</button></div>' +
      '<div class="sp-week">' + week + '</div>' + ladderHtml() +
      '<div class="freeze"><span class="fz-ico">🧊</span><div><b>Заморозки: ' + si.avail + '</b><small>10 дней серии — 1 заморозка, 25 — 2, 40 — 3 и так далее. Заморозка спасает серию, если пропустить день.</small></div></div>' +
      calHtml(UI.calY, UI.calM, function (s) {
        var c = [], h = dayHeat(s);
        if (h) c.push(h);
        if (S.completed[s]) c.push('done');
        else if (S.frozen[s]) c.push('froze');
        if (s === t) c.push('today');
        return { cls: c.join(' ') };
      }, 'cal') +
      '<div class="sp-prog"><div class="sp-pt"><span>Сегодня выполнено</span><b>' + (st.total >= FINISH_MIN ? st.total + ' ✓' : st.total + ' из ' + FINISH_MIN) + '</b></div><div class="progress"><i style="width:' + pct + '%"></i></div></div>';
  }
  var HELP = {
    ru: [['🗓', 'Ежедневник', 'Твой день на одной сцене. Простое действие даёт 1 очко, сложное (с поддействиями) — 3. Индикатор сложности: до 5 поддействий — тёмно-зелёный, больше 5 — тёмно-оранжевый, 10 и больше — тёмно-красный. Закреплённое действие возвращается каждое утро.'],
      ['🏆', 'Достижения', 'Дерево достижений как в играх: следующая ветка открывается, только когда получено предыдущее. Закрытые показаны как «???». За каждое даются очки опыта и растёт уровень.'],
      ['🗓', 'Недели', 'Чип «Неделя N» в Ежедневнике показывает этап пути: 1 — реабилитация (лёгкие дела), 2 — разгон, 3 — закрепление, 4+ — устойчивый ритм. Рекомендуемая нагрузка растёт постепенно, чтобы не выгорать. Счёт можно начать заново.'],
      ['⭕', 'Необязательные действия', 'Отмеченные «необяз.» не входят в счёт «N из M» — это бонус. У действия можно сделать необязательными отдельные поддействия: основное выполнено, когда сделаны все обязательные.'],
            ['🧊', 'Заморозки', 'Заморозка спасает серию в день, который ты пропустил. 10 дней серии — 1 заморозка, 25 дней — 2, 40 — 3 и так далее. Количество видно в окошке серии (нажми на огонёк) и в профиле.'],
      ['🔥', 'Серия и календарь', 'День засчитывается сам, как только выполнено 3 задания (действия, поддействия, отметки привычек, действия проектов) — кнопки «Завершить день» нет. Нажми на огонёк: там путь от Недели 1 до Года, точка показывает, где ты сейчас, а «золотое время» — стабильность времени, в которое ты закрываешь день. Вид, цвет и эффект огонька — «Стили → Огонёк». Блок этапа в Ежедневнике можно скрыть в Настройках.'],
      ['🔁', 'Привычки в действии', 'Привычка внутри действия отмечается кнопкой, а не галочкой: полезная — «Сделал / Пропустил», вредная — «Воздержался / Сорвался». Статус виден рядом. Строку действия можно свернуть стрелкой справа.'],
      ['🌍', 'Язык и профиль', 'Язык выбирается в Настройках (24 языка, есть поиск). Основные надписи переводятся, остальное показывается по-английски. В профиле есть витрина: до 6 твоих достижений, их увидят те, кто откроет профиль.'],
            ['✍', 'Заметки', 'Мысли с датой и точным временем. Мысль можно редактировать (карандаш) или дополнять («＋»). Рядом с изменённой заметкой видна отметка «изменено». Сердце — в избранное, кнопка закрепа — наверх. Кнопка «Рисунок» открывает холст на весь экран или пол-экрана: кисти, цвета, штампы-фигурки и бумага.'],
      ['🏅', 'Доска почёта', 'Отдельная вкладка с твоими личными победами. «Добавить личное достижение» — выбери действия из Ежедневника, которые ты выполнял (например, челлендж на 60 дней), напиши, ради чего это было. Достижение встаёт на доску, а само действие закрывается навсегда: пропадает из Ежедневника и больше не создаётся. История дней и КПД остаются.'],
      ['🔗', 'Взаимодействие в действии', 'В окне «Новое действие» есть блок «Взаимодействие»: выбери один или несколько проектов и привычек. Они появятся внутри действия. В проекте нажми «＋ действие», чтобы добавить дела на сегодня — они сохраняются в самом проекте, у них можно делать поддействия любой вложенности. Действие закроется само, когда всё внутри выполнено.'],
      ['🧩', 'Проекты', 'Большая цель из действий. Три режима: «Все действия» — полный список проекта; «На сегодня» — то, что ты выбрал на сегодня значком ☀ (кнопка «Подобрать» сама берёт нужное число действий по нагрузке на день); «Ветка» — карта проекта.'],
      ['🌿', 'Ветка проекта', 'В центре название проекта, от него растут ветки-действия и их поддействия любой глубины. Тяни узел — он вращается вокруг родителя и меняет длину. Тяни пустое место или жми ↺ ↻ — вращается вся ветка. Колесо мыши — масштаб. Выбери узел и меняй форму, цвет, название, добавляй ветки. «Добавить из списка» берёт действия из Ежедневника.'],
      ['🌱', 'Привычки', 'Полезные отмечаются галочкой, когда сделал. Вредные помечены жёлтым предупреждением — их отмечаешь, когда удержался.'],
      ['📈', 'КПД и формула дня', 'Три категории (Ежедневник, Проекты, Привычки) — три очка на день, в сумме 100%. Каждая категория даёт долю очка, пока ты не наберёшь её лимит. Лимиты настраиваются кнопкой «Настроить нагрузку» (1–40). Периоды 7 / 30 / 90 / год — средний результат за выбранное время, поэтому короткие периоды выше.'],
      ['🗺', 'Карта ветки проекта', 'Зажми пустое место поля (левой или правой кнопкой) и тяни — карта едет, как на телефоне. Shift + тяни — вращать всё. Два пальца — масштаб и поворот. Колесо — масштаб. Кнопка ⌖ возвращает в центр. Правая кнопка мыши или долгое нажатие по узлу или пустому месту открывает меню: создать действие или подействие, изменить, цвет, дублировать, удалить. Узел можно тянуть, чтобы качать ветку вокруг родителя.'],
      ['📝', 'Свернуть заметку', 'Длинные заметки и рисунки сворачиваются кнопкой ▴ в заголовке карточки; «Свернуть все / Развернуть все» — над лентой.'],
      ['🎛', 'Редактирование Ежедневника', 'Кнопка «Редактировать» (справа внизу, или удерживай палец/мышь на пустом месте блока): тяни блок целиком, меняй размер за круглые точки в углах, серая кнопка «−» убирает блок, убранные возвращаются в верхней панели. «＋ Действие» внизу всегда под рукой. «Модельки» — накладывай сколько угодно декораций, двигай, вращай, масштабируй. Своя моделька: PNG, WebP или SVG с прозрачным фоном, квадрат (лучше 512×512, минимум 128×128, до 2 МБ), объект по центру. Модельки меняются только в Ежедневнике.'],
      ['🎨', 'Стили', 'Кнопка «Стили» в настройках открывает окно с разделами: Текст, Огонёк, Настройки графики (3D/2D, размытие, размер, язык), Приветствие, Фон (пресеты, картинка, анимация, цвет волн). Режим 2D и выключенное размытие — самое лёгкое для слабых ПК.'],
      ['⌨', 'Окно', 'Alt+Enter — полный экран, Escape — выйти из него. Двойной клик по верхней полосе — развернуть.']],
    en: [['🗓', 'Daily planner', 'Your day on one stage. A simple action is 1 point, a complex one is 3. Complexity indicator: up to 5 sub-actions — dark green, over 5 — dark orange, 10+ — dark red. A pinned action returns every morning.'],
      ['🧊', 'Freezes', 'A freeze saves your streak on a skipped day. 10 streak days — 1 freeze, 25 — 2, 40 — 3 and so on.'],
      ['🔥', 'Streak & calendar', 'A day counts automatically once you finish 3 tasks (actions, sub-actions, habit marks, project actions) — there is no “Finish day” button. Tap the flame: the path runs from Week 1 to a Year, the dot shows where you are, and “golden time” measures how steady your finishing time is. Look and color: Styles → Flame. The stage chip in the planner can be hidden in Settings.'],
      ['🔁', 'Habits inside an action', 'A habit inside an action is marked with a button, not a tick: good — “Done it / Skipped”, bad — “Resisted / Slipped”. The status is shown beside it. Collapse the row with the arrow on the right.'],
      ['🌍', 'Language & profile', 'Pick the language in Settings (24 languages, searchable). Main labels are translated, the rest stays in English. The profile has a showcase: up to 6 of your achievements, visible to anyone who opens your profile.'],
      ['⏱', 'Notes time today', 'The clock ticks while you are in the Notes tab (it can be paused). Every 10 minutes is 1 unit of the Notes category for KPI. It resets tomorrow and cannot be added retroactively.'],
      ['✍', 'Notes', 'Thoughts with date and exact time. Edit a thought (pencil) or extend it (＋). Heart — favorite, pin — on top. The Drawing button opens a full-screen or half-screen canvas: brushes, colors, stamps and paper.'],
      ['🧩', 'Projects', 'A big goal made of actions. Three modes: All actions; Today — chosen with the ☀ icon (Auto-pick takes as many as your daily load); Branch — the project map.'],
      ['🌿', 'Project branch', 'The project name sits in the center, actions and sub-actions of any depth grow from it. Drag a node to swing it around its parent; drag the background or press ↺ ↻ to rotate everything; mouse wheel zooms. Select a node to change shape, color, name or add branches. “Add from list” imports daily actions.'],
      ['🌱', 'Habits', 'Useful habits get a check mark. Harmful ones carry a yellow warning — mark them when you resisted.'],
      ['📈', 'KPI & day formula', 'Five categories — five points per day, 100% total. Each gives a share of a point until its cap. Caps are set with “Adjust load” (1–40). 7 / 30 / 90 / year show the average, so shorter periods read higher.'],
      ['🎛', 'Planner editing', 'Edit button (bottom right, or press and hold a block): drag a whole block, resize with the round corner dots, the grey “−” removes a block (bring it back from the top bar). The “＋ Action” button is always at the bottom. Models: layer decorations, move, rotate, scale. Custom model: PNG/WebP/SVG, transparent, square (512×512 best, min 128×128, up to 2 MB). Only in the Planner.'],
      ['🎨', 'Styles', 'Settings → Styles: Text, Flame, Graphics settings (3D/2D, blur, size, language), Greeting, Background (presets, image, animation, wave color). 2D and blur off are lightest.'],
      ['⌨', 'Window', 'Alt+Enter — full screen, Escape — leave it. Double click the top bar to maximize.']]
  };
  function helpHtml() {
    var en = !!S && (S.settings.lang || 'ru') !== 'ru', list = en ? HELP.en : HELP.ru; flag('help');
    return '<div class="hw-head"><div class="hw-t"><h3>' + (en ? 'Guide' : 'Инструкции') + '</h3><small>' + list.length + (en ? ' topics' : ' тем') + '</small></div>' +
      '<input id="hw-q" class="hw-q" placeholder="' + (en ? 'Search' : 'Поиск по темам') + '" autocomplete="off"><button class="btn-primary sm" data-action="modal-close">' + (en ? 'Close' : 'Закрыть') + '</button></div><div class="hw-list">' +
      list.map(function (h, i) { return '<div class="hw-c" data-i="' + i + '"><button class="hw-h" data-action="help-card" data-i="' + i + '"><span class="hw-ic">' + h[0] + '</span><b>' + h[1] + '</b><svg class="hw-chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button><div class="hw-b"><p>' + h[2] + '</p></div></div>'; }).join('') + '</div>';
  }
  document.addEventListener('input', function (e) { if (e.target && e.target.id === 'lang-q') { var q = e.target.value.trim().toLowerCase(); $$('#lang-grid .lang-b').forEach(function (b) { b.classList.toggle('hide', !!q && b.textContent.toLowerCase().indexOf(q) < 0); }); } });
  document.addEventListener('input', function (e) { if (e.target && e.target.id === 'hw-q') { var q = e.target.value.trim().toLowerCase(); $$('#modal .hw-c').forEach(function (c) { c.classList.toggle('hide', !!q && c.textContent.toLowerCase().indexOf(q) < 0); if (q && c.textContent.toLowerCase().indexOf(q) >= 0) c.classList.add('open'); }); } });
  function renderHelp() { if (UI.helpOpen) { openModal(helpHtml(), true); var mc = $('#modal .modal-card'); if (mc) { mc.classList.add('xwide', 'help-win'); mc.classList.remove('glass'); } } }
  function closeHelp() { if (UI.helpOpen) { UI.helpOpen = false; if ($('#modal .help-win')) closeModal(); } }
  function renderPop() {
    if (!UI.calY) { var n = new Date(); UI.calY = n.getFullYear(); UI.calM = n.getMonth(); }
    var p = $('#streak-pop');
    p.innerHTML = popHtml();
    p.classList.toggle('open', UI.popOpen);
  }
  function closePop() { UI.popOpen = false; $('#streak-pop').classList.remove('open'); }

  /* ---------- шапка / меню ---------- */
  var NAV = [
    ['today', 'Ежедневник', 'home'], ['notes', 'Заметки', 'chat'],
    ['projects', 'Проекты', 'folder'], ['habits', 'Привычки', 'check'], ['kpd', 'КПД', 'bars'], ['ach', 'Достижения', 'trophy'], ['hall', 'Доска почёта', 'medal'], ['settings', 'Настройки', 'gear']
  ];
  /* не перерисовываем неизменный кусок: иначе пламя и аватар пересоздаются при каждом действии и мигают */
  function setHtml(el, h) { if (el && el.__h !== h) { el.innerHTML = h; el.__h = h; } }
  function renderNav() {
    setHtml($('#nav'), NAV.map(function (n) {
      return '<button class="nav-i ' + (UI.view === n[0] ? 'on' : '') + '" data-action="nav" data-view="' + n[0] + '">' + ic(n[2]) + '<span>' + esc(n[1]) + '</span></button>';
    }).join(''));
  }
  function renderTop() {
    var si = streakInfo();
    setHtml($('#streak-chip'), FLAME('hdr') + '<b>' + si.streak + '</b> ' + plural(si.streak, ['день', 'дня', 'дней']));
    var av = $('#avatar');
    setHtml(av, S.profile.avatar ? '<img src="' + S.profile.avatar + '" alt="">' : '<span>' + esc((USER || '?').charAt(0).toUpperCase()) + '</span>');
  }

  /* ---------- вид: Сегодня ---------- */
  var ORB = '<svg viewBox="0 0 240 230" class="orb"><defs>' +
    '<radialGradient id="o1" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".18" stop-color="#c6ceff"/><stop offset=".55" stop-color="#6f78ff"/><stop offset="1" stop-color="#1b1560"/></radialGradient>' +
    '<radialGradient id="o2" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#8a7bff" stop-opacity=".55"/><stop offset="1" stop-color="#8a7bff" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="o3" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9fb0ff" stop-opacity=".1"/><stop offset=".5" stop-color="#e3e7ff"/><stop offset="1" stop-color="#c9a8ff" stop-opacity=".15"/></linearGradient>' +
    '<filter id="ob" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter></defs>' +
    '<circle cx="120" cy="108" r="104" fill="url(#o2)"/>' +
    '<ellipse cx="120" cy="206" rx="64" ry="10" fill="#000" opacity=".4" filter="url(#ob)"/>' +
    '<g transform="rotate(-18 120 108)"><path d="M10 108 A110 28 0 0 1 230 108" fill="none" stroke="url(#o3)" stroke-width="2.5"/></g>' +
    '<circle cx="120" cy="108" r="72" fill="url(#o1)"/>' +
    '<ellipse cx="96" cy="74" rx="28" ry="15" fill="#fff" opacity=".28" transform="rotate(-28 96 74)"/>' +
    '<g transform="rotate(-18 120 108)"><path d="M10 108 A110 28 0 0 0 230 108" fill="none" stroke="url(#o3)" stroke-width="3"/></g>' +
    '<path d="M205 44l4 12 12 4-12 4-4 12-4-12-12-4 12-4z" fill="#fff" opacity=".9"/><path d="M36 150l2.5 7 7 2.5-7 2.5-2.5 7-2.5-7-7-2.5 7-2.5z" fill="#cfd6ff" opacity=".8"/></svg>';

  var MOTIV_START = ['Один шаг — и ты уже впереди вчерашнего себя.', 'Начни с самого простого дела. Остальное подтянется.', 'Сегодня ты можешь стать на 1% лучше. Начни прямо сейчас!', 'Большие результаты начинаются с одного маленького действия.'];
  var MOTIV_GO = ['Отличный старт! Не останавливайся — ты набираешь ход.', 'Ты уже в игре. Ещё чуть-чуть — и день будет твоим!', 'Так держать! Каждый шаг приближает к цели.'];
  function motivMsg(done, total, units) {
    var di = Math.abs(diffDays(today(), '2026-01-01'));
    if (total > 0 && done === total) return ['Ты справился со всем!', 'Все задачи дня выполнены — КПД дня уже ' + fmtPct(units / DAY_MAX * 100) + '%. Отличная работа!'];
    if (done > 0) return ['Ты на верном пути!', MOTIV_GO[di % MOTIV_GO.length]];
    return ['Время действовать!', MOTIV_START[di % MOTIV_START.length]];
  }

  /* архив дня: что было сделано в выбранный день */
  function archHtml(t) {
    var notes = S.notes.filter(function (n) { return n.date === t; }).sort(function (a, b) { return (a.at || 0) - (b.at || 0); });
    var habs = S.habits.filter(function (h) { return h.log[t]; });
    var acts = [];
    S.projects.forEach(function (p) { p.actions.forEach(function (a) { if (a.done && a.doneDate === t) acts.push({ icon: a.icon, text: p.name + ': ' + a.text }); }); });
    var mots = S.motivations.filter(function (m) { return m.cdate === t; });
    function col(title, items) {
      return '<div class="arch-col"><h5>' + title + ' <em>' + items.length + '</em></h5><ul>' +
        (items.length ? items.map(function (x) { return '<li>' + (x.icon ? '<span class="emo">' + esc(x.icon) + '</span> ' : '') + esc(x.text) + '</li>'; }).join('') : '<li class="none">—</li>') + '</ul></div>';
    }
    return '<section class="glass arch-card"><div class="arch-head"><b>Архив дня · ' + esc(fmtLong(t)) + ', ' + WD_FULL[parse(t).getDay()] + '</b>' +
      (S.completed[t] ? '<span class="chip ok">День завершён ✓</span>' : '') + '</div><div class="arch-cols">' +
      col('Разговоры с собой', notes.map(function (n) { return { text: (n.time ? n.time + ' · ' : '') + n.text }; })) +
      col('Привычки', habs.map(function (h) { return { icon: h.icon, text: h.name }; })) +
      col('Проекты', acts) +
      col('Мотивации', mots.map(function (m) { return { text: m.text }; })) + '</div></section>';
  }
  function habPicker(soft) {
    var t = today(), sel = UI.habDate || t, lo = habMin();
    var h = '<h3>Выбери день</h3>' + calHtml(UI.hpY, UI.hpM, function (d) {
      var c = [], n = 0, tot = 0; S.habits.forEach(function (x) { if (!x.created || x.created <= d) { tot++; if (x.log && x.log[d]) n++; } });
      if (n) c.push(n >= tot ? 'heat3' : n * 2 >= tot ? 'heat2' : 'heat1');
      if (d === t) c.push('today'); if (d === sel) c.push('sel');
      return { cls: c.join(' '), attr: 'data-action="hab-set" data-date="' + d + '"' + (d > t || d < lo ? ' disabled' : '') };
    }, 'hcal') + '<div class="modal-actions"><button class="btn-soft" data-action="hab-set" data-date="' + t + '">Сегодня</button><button class="btn-soft" data-action="modal-close">Закрыть</button></div>';
    openModal(h);
  }
  function dayPicker() {
    var t = today(), sel = UI.todayDate || t;
    openModal('<h3>Выбери день</h3>' + calHtml(UI.dpY, UI.dpM, function (s) {
      var c = [], h = dayHeat(s);
      if (h) c.push(h);
      if (S.completed[s]) c.push('done');
      if (s === t) c.push('today');
      if (s === sel) c.push('sel');
      return { cls: c.join(' '), attr: 'data-action="day-set" data-date="' + s + '"' + (s > t ? ' disabled' : '') };
    }, 'dcal') +
      '<div class="modal-actions"><button class="btn-soft" data-action="day-today">Сегодня</button><button class="btn-soft" data-action="modal-close">Закрыть</button></div>');
  }

  var GREETS = [['Привет!', 'Сегодня отличный день,<br>чтобы стать лучше.'], ['Доброго дня!', 'Маленькие шаги<br>приводят к большим целям.'], ['Здорово, что ты здесь!', 'Начни с одного дела —<br>остальное пойдёт легче.'], ['Вперёд!', 'Сделай сегодня то, за что<br>завтра скажешь себе спасибо.'], ['Новый день', 'Новая страница.<br>Напиши её сам.']];
  function greeting() { var g = S.settings.greet, i = g === 'auto' || g == null ? Math.abs(diffDays(today(), '2026-01-01')) % GREETS.length : +g; return GREETS[i] || GREETS[0]; }
  var MODELS = {
    orb: null,
    moon: '<svg viewBox="0 0 120 120"><defs><radialGradient id="mo1" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#fffbe8"/><stop offset="1" stop-color="#c9b97a"/></radialGradient></defs><circle cx="60" cy="60" r="50" fill="url(#mo1)"/><circle cx="42" cy="46" r="9" fill="#00000022"/><circle cx="72" cy="70" r="12" fill="#00000018"/><circle cx="76" cy="38" r="5" fill="#00000018"/></svg>',
    planet: '<svg viewBox="0 0 120 120"><defs><radialGradient id="pl1" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#ffd9a0"/><stop offset="1" stop-color="#c0602f"/></radialGradient></defs><ellipse cx="60" cy="62" rx="56" ry="14" fill="none" stroke="#e7c27a" stroke-width="5" transform="rotate(-18 60 62)"/><circle cx="60" cy="60" r="32" fill="url(#pl1)"/><path d="M30 52q30 10 60 0" stroke="#00000022" stroke-width="4" fill="none"/><path d="M12 76q48 16 96-12" stroke="#e7c27a" stroke-width="5" fill="none" stroke-linecap="round"/></svg>',
    gem: '<svg viewBox="0 0 120 120"><defs><linearGradient id="gm1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bff3ff"/><stop offset="1" stop-color="#6a7bff"/></linearGradient></defs><path d="M30 20h60l22 30-52 58L8 50z" fill="url(#gm1)" stroke="#ffffff88" stroke-width="2"/><path d="M8 50h104M40 20l-10 30 30 58M80 20l10 30-30 58" stroke="#ffffff77" stroke-width="2" fill="none"/></svg>',
    star: '<svg viewBox="0 0 120 120"><defs><linearGradient id="st1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2a8"/><stop offset="1" stop-color="#ff9f2e"/></linearGradient></defs><path d="M60 8l15 33 36 4-27 24 8 36-32-19-32 19 8-36L9 45l36-4z" fill="url(#st1)" stroke="#b8650a" stroke-width="3" stroke-linejoin="round"/></svg>',
    rocket: '<svg viewBox="0 0 120 120"><defs><linearGradient id="rk1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#9aa6d8"/></linearGradient></defs><path d="M60 6c18 14 22 40 18 66H42C38 46 42 20 60 6z" fill="url(#rk1)" stroke="#4b5694" stroke-width="3"/><circle cx="60" cy="40" r="9" fill="#5bc8ff" stroke="#4b5694" stroke-width="3"/><path d="M42 58L26 78l16-2zM78 58l16 20-16-2z" fill="#e0405f" stroke="#7f1730" stroke-width="2.5"/><path d="M50 76q10 30 20 0z" fill="#ffb347"/></svg>',
    cloud: '<svg viewBox="0 0 120 120"><defs><linearGradient id="cl1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#b6c4f2"/></linearGradient></defs><path d="M30 86a20 20 0 0 1 2-40 26 26 0 0 1 50-4 22 22 0 0 1 6 44z" fill="url(#cl1)" stroke="#8a97cf" stroke-width="3" stroke-linejoin="round"/></svg>'
  };
  var MODEL_NAMES = { orb: 'Сфера', moon: 'Луна', planet: 'Планета', gem: 'Кристалл', star: 'Звезда', rocket: 'Ракета', cloud: 'Облако' };
  function modelInner(k) {
    if (k === 'orb') return ORB;
    if (MODELS[k]) return MODELS[k];
    var m = byId(S.models, k); return m ? '<img src="' + m.data + '" alt="">' : '';
  }
  function ovStyle(o) { return 'left:' + o.x + '%;top:' + o.y + 'px;width:' + o.s + 'px;height:' + o.s + 'px;transform:rotate(' + o.r + 'deg);'; }
  function modelHtml() {
    var k = S.settings.model || 'none';
    if (k === 'none') return '';
    if (k === 'orb' || (!MODELS[k] && !byId(S.models, k))) return ORB;
    var m = MODELS[k] || '<img src="' + byId(S.models, k).data + '" alt="">';
    return '<div class="model">' + m + '</div>';
  }
    var RS = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16, LROW = Math.round(54 * RS), LGAP = Math.round(10 * RS);
  var LAY_DEF = { hero: { x: 0, y: 0, w: 12, h: 4 }, tasks: { x: 0, y: 4, w: 8, h: 8 }, msg: { x: 8, y: 4, w: 4, h: 3 }, add: { x: 8, y: 7, w: 4, h: 2 }, kpd: { x: 8, y: 9, w: 4, h: 3 }, week: { x: 0, y: 12, w: 5, h: 2 }, int: { x: 5, y: 12, w: 3, h: 2 }, choice: { x: 8, y: 12, w: 3, h: 2 } };
  var LAY_MIN = { hero: [3, 2], tasks: [3, 3], msg: [2, 1], add: [2, 1], kpd: [2, 2], week: [2, 1], int: [2, 1], choice: [2, 1] };
  function layItems() {
    var it = {}, cur = S.settings.layout.items || {};
    Object.keys(LAY_DEF).forEach(function (k) { it[k] = Object.assign({}, LAY_DEF[k], cur[k] || {}); });
    return it;
  }
  function layHit(a, b) { return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; }
  function layResolve(items, ids, mv) {              // двигаемый блок стоит где поставили, остальные съезжают вниз, чтобы не наезжать
    var order = ids.slice().sort(function (p, q) { if (p === mv) return -1; if (q === mv) return 1; return items[p].y - items[q].y || items[p].x - items[q].x; });
    var placed = [];
    order.forEach(function (id) { while (placed.some(function (o) { return layHit(items[id], items[o]); })) items[id].y++; placed.push(id); });
  }
  function layStyle(it) { return 'left:' + (it.x / 12 * 100) + '%;width:calc(' + (it.w / 12 * 100) + '% - ' + LGAP + 'px);top:' + it.y * LROW + 'px;height:' + (it.h * LROW - LGAP) + 'px;'; }
  var LAY_NAMES = { hero: 'Приветствие', tasks: 'Список действий', msg: 'Сообщение дня', add: 'Добавить действие', kpd: 'КПД сегодня', week: 'Статус недели', int: 'Добавить взаимодействие', choice: 'Добавить выборочное действие' };
  var LAY_ICO = { hero: 'star', tasks: 'check', msg: 'chat', add: 'plus', kpd: 'bars', week: 'fire', int: 'loop', choice: 'folder' };
  /* время у действий: точное или «раз в N часов» с обратным отсчётом */
  function fmtLeft(ms) {
    var m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60); m = m % 60;
    return h ? h + ' ч' + (m ? ' ' + m + ' мин' : '') : m + ' мин';
  }
  function dueState(k) {
    var now = Date.now(), diff, base;
    if (k.at && /^\d\d:\d\d$/.test(k.at)) {
      var p = k.at.split(':'), d = new Date(); d.setHours(+p[0], +p[1], 0, 0); diff = d.getTime() - now;
      if (k.done) return { cls: 'ok', txt: 'в ' + k.at + ' · выполнено' };
      if (diff > 60000) return { cls: diff < 3600000 ? 'soon' : '', txt: 'в ' + k.at + ' · через ' + fmtLeft(diff) };
      if (diff > -60000) return { cls: 'now', txt: 'в ' + k.at + ' · пора!' };
      return { cls: 'late', txt: 'в ' + k.at + ' · просрочено на ' + fmtLeft(-diff) };
    }
    if (k.ev) {
      base = k.lastAt || k.cat || 0; diff = base + k.ev * 3600000 - now;
      var lab = 'раз в ' + k.ev + ' ч';
      if (!base) return { cls: '', txt: lab };
      if (diff > 60000) return { cls: k.done ? 'ok' : diff < 3600000 ? 'soon' : '', txt: lab + ' · ' + (k.done ? 'следующий через ' : 'осталось ') + fmtLeft(diff) };
      return { cls: k.done ? 'ok' : 'now', txt: lab + ' · ' + (k.done ? 'можно снова' : 'пора!') };
    }
    return null;
  }
  var DI = { at: '<svg class="di" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>', ev: '<svg class="di" viewBox="0 0 24 24"><path d="M20 12a8 8 0 0 1-13.6 5.7M4 12a8 8 0 0 1 13.6-5.7"/><path d="M17.8 3v3.6h-3.6M6.2 21v-3.6h3.6"/></svg>' };
  function dueChip(k, arch) {
    if (arch) return k.at ? '<span class="t-due" data-due="' + k.id + '">' + DI.at + '<em>' + k.at + '</em></span>' : k.ev ? '<span class="t-due">' + DI.ev + '<em>раз в ' + k.ev + ' ч</em></span>' : '';
    var st = dueState(k); if (!st) return '';
    return '<span class="t-due ' + st.cls + '" data-due="' + k.id + '">' + (k.at ? DI.at : DI.ev) + '<em>' + esc(st.txt) + '</em></span>';
  }
  function dueTick() {
    if (!S) return;
    [].forEach.call(document.querySelectorAll('.t-due[data-due]'), function (el) {
      var k = byId(S.tasks, el.getAttribute('data-due')); if (!k || k.date !== today()) return;
      var st = dueState(k); if (!st) return;
      var cl = 't-due ' + st.cls; if (el.className !== cl) el.className = cl;
      var em = el.querySelector('em'); if (em && em.textContent !== st.txt) em.textContent = st.txt;
    });
  }
  setInterval(dueTick, 20000);

  /* ---------- обязательные/необязательные ---------- */
  function subsDone(subs) {
    var rq = subs.filter(function (s) { return !s.opt; });
    return rq.length ? rq.every(function (s) { return s.done; }) : subs.every(function (s) { return s.done; });
  }
  /* ---------- взаимодействие с проектом / привычкой ---------- */
  function linkState(k) {
    if (!k.link) return null;
    if (k.link.k === 'hab') { var h = byId(S.habits, k.link.hid); return h ? !!h.log[k.date] : null; }
    var p = byId(S.projects, k.link.pid); if (!p) return null;
    var f = bmFind(p.actions, k.link.nid); return f ? !!f.n.done : null;
  }
  function syncLinks() {
    var t = today();
    S.tasks.forEach(function (k) {
      if (k.date !== t) return;
      if (k.ints && k.ints.length) { var v2 = intsDone(k) && (!k.subs || !k.subs.length || subsDone(k.subs)); if (v2 !== k.done) k.done = v2; return; }
      if (!k.link) return; var v = linkState(k); if (v !== null && v !== k.done) k.done = v;
    });
  }
  function subNodes(list, depth, path, out) {
    list.forEach(function (n) { if (depth >= 1) out.push({ n: n, path: path.slice() }); subNodes(n.subs || [], depth + 1, path.concat(n.text), out); });
    return out;
  }
  function linkProjModal(pid) {
    if (!pid) {
      var rows = S.projects.map(function (p) {
        var c = subNodes(p.actions, 0, [], []).filter(function (x) { return !x.n.done; }).length;
        return '<button class="tl-row" data-action="tl-proj" data-id="' + p.id + '"><span class="tl-ic">' + esc(p.icon || '📁') + '</span><b>' + esc(p.name) + '</b><small>' + c + ' поддейств.</small></button>';
      }).join('');
      openModal('<h3>Взаимодействие с проектом</h3><div class="tl-hint">Выбери проект. Потом — поддействие, которое хочешь сделать сегодня.</div><div class="tl-list">' + (rows || '<div class="empty">Проектов пока нет. Создай проект в разделе «Проекты».</div>') + '</div><div class="modal-actions"><button class="btn-soft" data-action="modal-close">Закрыть</button></div>', true);
      return;
    }
    var p = byId(S.projects, pid); if (!p) return;
    var nodes = subNodes(p.actions, 0, [], []).filter(function (x) { return !x.n.done; });
    var rows2 = nodes.map(function (x) {
      return '<button class="tl-row" data-action="tl-node" data-pid="' + p.id + '" data-nid="' + x.n.id + '"><span class="tl-ic">' + esc(x.n.icon || '🧩') + '</span><b>' + esc(x.n.text) + '</b><small>' + esc(x.path.join(' › ')) + '</small></button>';
    }).join('');
    openModal('<h3>' + esc(p.name) + '</h3><div class="tl-hint">Выбери поддействие. В Ежедневнике появится задача на день: отметишь её — оно засчитается в проекте.</div><div class="tl-list">' + (rows2 || '<div class="empty">Невыполненных поддействий нет. Добавь их в проекте (у действия есть кнопка «＋»).</div>') + '</div><div class="modal-actions"><button class="btn-soft" data-action="tl-back">← Проекты</button><button class="btn-soft" data-action="modal-close">Закрыть</button></div>', true);
  }
  function linkHabModal() {
    var t = today(), rows = S.habits.map(function (h) {
      var on = !!h.log[t];
      return '<button class="tl-row" data-action="tl-hab" data-id="' + h.id + '"><span class="tl-ic">' + esc(h.icon || (h.type === 'bad' ? '🚫' : '✅')) + '</span><b>' + esc(h.name) + '</b><small>' + (h.type === 'bad' ? 'вредная · не поддаться' : 'полезная') + (on ? ' · сегодня отмечена' : '') + '</small></button>';
    }).join('');
    openModal('<h3>Взаимодействие с привычкой</h3><div class="tl-hint">Выбери привычку — она появится в списке дел на сегодня. Отметка там отметит и саму привычку.</div><div class="tl-list">' + (rows || '<div class="empty">Привычек пока нет.</div>') + '</div><div class="modal-actions"><button class="btn-soft" data-action="modal-close">Закрыть</button></div>', true);
  }
  function addLinked(link, text, icon) {
    var t = today();
    if (S.tasks.some(function (k) { return k.date === t && k.link && k.link.k === link.k && (link.k === 'hab' ? k.link.hid === link.hid : k.link.nid === link.nid); })) { toast('Уже есть в списке на сегодня'); return false; }
    var k = { id: uid(), cat: Date.now(), text: text, icon: icon, done: false, date: t, ind: false, subs: [], link: link, noKpd: true };
    k.done = !!linkState(k); S.tasks.push(k); save(); render(); return true;
  }
  /* ---------- взаимодействия внутри действия ежедневника ---------- */
  var INT_IC = {
    proj: '<circle cx="6" cy="6.5" r="2.4"/><circle cx="18" cy="9" r="2.4"/><circle cx="9.5" cy="18" r="2.4"/><path d="M8.2 7.2l7.5 1.3M7 8.6l2 7M16.6 11l-5 5.3"/>',
    hab: '<path d="M20 12a8 8 0 0 1-13.6 5.7M4 12a8 8 0 0 1 13.6-5.7"/><path d="M17.8 3v3.6h-3.6M6.2 21v-3.6h3.6"/>'
  };
  function intIc(k) { return '<svg class="int-ic" viewBox="0 0 24 24">' + INT_IC[k] + '</svg>'; }
  function intNodes(k, p) { var out = []; (function walk(list, par) { (list || []).forEach(function (n) { if (n.from === k.id && n.day === k.date) out.push({ n: n, par: par }); walk(n.subs, n); }); })(p.actions, null); return out; }
  function intCount(k, p) { return intNodes(k, p).filter(function (x) { return x.n.done; }).length; }
  function intProjActs(k, p) { return p.actions.filter(function (a) { return a.from === k.id && a.day === k.date; }); }
  function intsDone(k) {
    var any = false, ok = true;
    (k.ints || []).forEach(function (it) {
      if (it.k === 'hab') { var h = byId(S.habits, it.hid); if (!h) return; any = true; if (!habSt(h, k.date)) ok = false; }
      else { var p = byId(S.projects, it.pid); if (!p) return; any = true; if (intCount(k, p) < INT_MIN) ok = false; }
    });
    return any && ok;
  }
  function intNodeHtml(k, p, n, depth, arch, parLabel) {
    var kids = (n.subs || []).map(function (c) { return intNodeHtml(k, p, c, depth + 1, arch); }).join('');
    return '<div class="sub int-n' + (n.done ? ' done' : '') + '" style="--d:' + depth + '"><button class="check sm ' + (n.done ? 'on' : '') + '" data-action="int-toggle" data-pid="' + p.id + '" data-nid="' + n.id + '"' + (arch ? ' disabled' : '') + '>' + (n.done ? ic('tick') : '') + '</button><span class="txt">' + esc(n.text) + (parLabel ? '<em class="t-link">в «' + esc(parLabel) + '»</em>' : '') + '</span>' +
      (arch ? '' : '<button class="ico-btn sm" data-action="int-sub" data-pid="' + p.id + '" data-nid="' + n.id + '" title="Добавить поддействие">＋</button><button class="ico-btn sm" data-action="int-del" data-pid="' + p.id + '" data-nid="' + n.id + '" title="Удалить">' + ic('trash') + '</button>') + '</div>' + kids;
  }
  function habSt(h, d) { return h.log[d] ? 'ok' : (h.fail && h.fail[d]) ? 'fail' : ''; }
  var HB_TXT = { good: ['Сделал', 'Пропустил', 'сделал', 'пропустил'], bad: ['Воздержался', 'Сорвался', 'воздержался', 'сорвался'] };
  function habBtns(h, d, arch) {
    var st = habSt(h, d), tx = HB_TXT[h.type === 'bad' ? 'bad' : 'good'];
    return '<span class="hb-st st-' + (st || 'none') + '"><i></i>' + (st === 'ok' ? tx[2] : st === 'fail' ? tx[3] : 'не отмечено') + '</span>' +
      (arch ? '' : '<span class="hb-acts"><button class="hb-btn ok' + (st === 'ok' ? ' on' : '') + '" data-action="hab-set" data-id="' + h.id + '" data-v="ok">' + tx[0] + '</button><button class="hb-btn no' + (st === 'fail' ? ' on' : '') + '" data-action="hab-set" data-id="' + h.id + '" data-v="fail">' + tx[1] + '</button></span>');
  }
  /* связи выглядят как обычные поддействия: те же строки, та же линия слева */
  function idRead() { var I = UI.idid; if (!I) return; var t = $('#id-t'); if (t) I.text = t.value; var r = $$('#modal .id-s'); if (r.length) I.subs = r.map(function (e) { return e.value; }); }
  function didModal() {
    var I = UI.idid, p = byId(S.projects, I.pid); if (!p) return;
    I.subs = I.subs && I.subs.length ? I.subs : ['']; var isA = I.mode === 'act', pars = [];
    (function w(l, d) { l.forEach(function (n) { pars.push('<button type="button" class="did-par' + (I.par === n.id ? ' on' : '') + '" style="--d:' + d + '" data-action="id-par" data-id="' + n.id + '"><i></i><span>' + esc(n.text) + '</span></button>'); w(n.subs || [], d + 1); }); })(p.actions, 0);
    var rows = I.subs.map(function (v, i) { return '<div class="did-r"><em>' + (i + 1) + '</em><input class="did-in id-s" maxlength="140" placeholder="' + (isA ? 'Я сделал поддействие…' : 'Что именно я сделал…') + '" value="' + esc(v) + '" autocomplete="off">' + (I.subs.length > 1 ? '<button type="button" class="ico-btn sm" data-action="id-rm" data-i="' + i + '">' + ic('close') + '</button>' : '') + '</div>'; }).join('');
    openModal('<div class="did"><div class="did-h"><span class="did-ic">' + intIc('proj') + '</span><div><small>Проект</small><h3>В проекте «' + esc(p.name) + '» я сделал…</h3></div></div>' +
      '<div class="did-tabs">' + [['act', 'Действие'], ['sub', 'Поддействие']].map(function (x) { return '<button type="button" class="did-tab' + (I.mode === x[0] ? ' on' : '') + '" data-action="id-mode" data-m="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      (isA ? '<label class="did-l">Действие</label><input id="id-t" class="did-in" maxlength="140" placeholder="Я сделал действие…" value="' + esc(I.text) + '" autocomplete="off">' +
        '<label class="did-l">В этом действии я сделал поддействия <span>необязательно</span></label><div class="did-rows">' + rows + '</div><button type="button" class="did-more" data-action="id-more"><b>⋯</b> Ещё поддействие</button>'
        : '<label class="did-l">В каком действии</label>' + (pars.length ? '<div class="did-pars">' + pars.join('') + '</div>' : '<div class="muted">В проекте пока нет действий — сначала запиши действие.</div>') +
        '<label class="did-l">Что именно сделано</label><div class="did-rows">' + rows + '</div><button type="button" class="did-more" data-action="id-more"><b>⋯</b> Ещё поддействие</button>') +
      '<div class="did-ft"><button class="btn-soft" data-action="modal-close">Отмена</button><button class="btn-primary" data-action="id-ok">Готово</button></div></div>', true);
    setTimeout(function () { var e = $(isA ? '#id-t' : '#modal .id-s'); if (e && !e.value) e.focus(); }, 60);
  }
  function intsHtml(k, arch) {
    if (!k.ints || !k.ints.length) return '';
    return '<div class="subs ints">' + k.ints.map(function (it) {
      if (it.k === 'hab') {
        var h = byId(S.habits, it.hid); if (!h) return '';
        var st = habSt(h, k.date), bad = h.type === 'bad';
        return '<div class="sub int-h-row int-hab st-' + (st || 'none') + (st ? ' marked' : '') + (st === 'ok' ? ' done' : '') + '">' + (st ? '<i class="int-ck ' + st + '" title="Отмечено">✓</i>' : '') + '<span class="int-dot hb-' + (bad ? 'bad' : 'good') + '">' + (bad ? WARN_SVG : ic('tick')) + '</span><span class="txt"><b>' + esc(h.name) + '</b><em class="t-link">' + (bad ? 'вредная привычка' : 'полезная привычка') + '</em></span>' + habBtns(h, k.date, arch) + (arch ? '' : '<button class="ico-btn sm sub-ed" data-action="hab-edit" data-id="' + h.id + '" title="Редактировать привычку">' + ic('pencil') + '</button>') + '</div>';
      }
      var p = byId(S.projects, it.pid); if (!p) return '';
      var nodes = intNodes(k, p), dn = nodes.filter(function (x) { return x.n.done; }).length, okc = dn >= INT_MIN;
      var isInt = function (q) { return q && q.from === k.id && q.day === k.date; };
      return '<div class="sub int-h-row int-proj' + (okc ? ' marked' : '') + '">' + (okc ? '<i class="int-ck ok" title="Достаточно дел за день">✓</i>' : '') + '<span class="int-dot">' + intIc('proj') + '</span><span class="txt"><b>' + esc(p.name) + '</b><em class="t-link">проект</em><em class="int-cnt' + (okc ? ' ok' : '') + '" title="Записей за день">' + dn + ' / ' + INT_MIN + '</em></span>' + (arch ? '' : '<button class="chip-t sm int-did" data-action="int-did" data-tid="' + k.id + '" data-pid="' + p.id + '">＋ Записать дело</button>') + '</div>' +
        nodes.filter(function (x) { return !isInt(x.par); }).map(function (x) { return intNodeHtml(k, p, x.n, 1, arch, x.par ? x.par.text : ''); }).join('');
    }).join('') + '</div>';
  }
  /* ---------- путь огонька: от недели до года ---------- */
  var STEPS = [[7, 'Неделя 1', 'Н1'], [14, 'Неделя 2', 'Н2'], [21, 'Неделя 3', 'Н3'], [30, 'Месяц 1', 'М1'], [90, 'Месяц 3', 'М3'], [180, 'Месяц 6', 'М6'], [270, 'Месяц 9', 'М9'], [365, 'Год', '1 год']];
  var PHASES = [
    ['🩹', 'Реабилитация', 'Мягкий старт. Оставь сложное на потом, берись за лёгкие дела и просто заходи каждый день.', 3],
    ['🌱', 'Разгон', 'Первая неделя позади. Добавляй действия и привычки, присматривайся к тому, что получается.', 5],
    ['🔗', 'Закрепление', 'Превращай повторяющееся в привычки: закрепляй действия на каждый день.', 7],
    ['🏔️', 'Устойчивый ритм', 'Три недели подряд. Держи темп, чередуй нагрузку и отдых.', 9],
    ['🔥', 'Месяц силы', 'Месяц дисциплины. Режим становится частью дня — усложняй цели.', 10],
    ['⚙️', 'Автоматизм', 'Три месяца. Привычки работают сами, можно брать большие проекты.', 11],
    ['🧭', 'Полгода пути', 'Полгода без срывов. Следи за выгоранием и держи своё золотое время.', 12],
    ['🏛️', 'Мастер ритма', 'Девять месяцев. Ты знаешь, как устроен твой день.', 13],
    ['👑', 'Год дисциплины', 'Целый год. Это уже не серия, а образ жизни.', 13]
  ];
  function stageOf(st) { var i = 0; STEPS.forEach(function (s, k) { if (st >= s[0]) i = k + 1; }); return i; }
  function stageLabel(i) { return i === 0 ? 'Старт' : STEPS[i - 1][1]; }
  function ladderPos(st) { var prev = 0; for (var i = 0; i < STEPS.length; i++) { if (st < STEPS[i][0]) return (i + (st - prev) / (STEPS[i][0] - prev)) / STEPS.length; prev = STEPS[i][0]; } return 1; }
  function weekChip() {
    var st = streakInfo().streak, i = stageOf(st), ph = PHASES[i];
    return '<span class="wk-chip-w"><button class="wk-chip" data-action="week-open" title="Путь огонька"><i>' + ph[0] + '</i><b>' + stageLabel(i) + '</b><span>' + ph[1] + ' · до ' + ph[3] + ' дел</span></button><button class="wk-x" data-action="set-hideweek" title="Скрыть">' + ic('close') + '</button></span>';
  }
  function ladderHtml() {
    var st = streakInfo().streak, i = stageOf(st), pos = Math.round(ladderPos(st) * 1000) / 10, nx = STEPS[i], sb = stabInfo();
    function tip(k) { var x = STEPS[k], d = x[0] - st; return x[1] + ' · ' + x[0] + ' ' + plural(x[0], ['день', 'дня', 'дней']) + ' подряд — ' + (d <= 0 ? 'пройдено ✓' : 'осталось ' + d + ' ' + plural(d, ['день', 'дня', 'дней'])); }
    var TH = [0].concat(STEPS.map(function (x) { return x[0]; })), LB = ['0'].concat(STEPS.map(function (x) { return x[2]; }));
    var cols = TH.map(function (th, j) {
      var seg = j < TH.length - 1 ? (st >= TH[j + 1] ? 100 : st <= th ? 0 : Math.round((st - th) / (TH[j + 1] - th) * 100)) : -1;
      var tp = j === 0 ? 'Старт · ' + st + ' ' + plural(st, ['день', 'дня', 'дней']) + ' подряд' : tip(j - 1);
      return '<div class="lad-s' + (st >= th ? ' on' : '') + (j === i ? ' cur' : '') + '">' + (seg >= 0 ? '<i class="lad-c" style="--p:' + seg + '%"></i>' : '') +
        '<button class="lad-n' + (j < 2 ? ' tl' : j > 6 ? ' tr' : '') + '" data-tip="' + esc(tp) + '" tabindex="0">' + (j === i ? FLAME('lad-fl') : (st >= th ? ic('tick') : '')) + '</button><span class="lad-l">' + LB[j] + '</span></div>';
    }).join('');
    var GOLD = 100, inG = st >= GOLD, gp = Math.min(100, Math.round(st / GOLD * 1000) / 10);
    var gtip = inG ? 'Золотое время: ' + st + ' ' + plural(st, ['день', 'дня', 'дней']) + ' подряд. Ты полностью вшит в ритм.' : 'Золотое время начинается со 100 дней серии. Осталось ' + (GOLD - st) + ' ' + plural(GOLD - st, ['день', 'дня', 'дней']);
    return '<div class="lad"><div class="lad-top"><b>' + stageLabel(i) + '</b></div><div class="lad-frame">' +
      '<div class="lad-steps">' + cols + '</div><div class="lad-cap">' + (nx ? 'до <em class="stg">' + nx[1] + '</em>: ' + (nx[0] - st) + ' ' + plural(nx[0] - st, ['день', 'дня', 'дней']) : 'вершина пройдена') + '</div></div>' +
      (inG ? '<div class="gt2 on"><div class="gt2-h"><span class="gt2-ic">✦</span><b>Золотое время</b><em>' + st + ' ' + plural(st, ['день', 'дня', 'дней']) + '</em></div><div class="gt2-bar"><i style="width:100%"></i><u></u></div></div>' : '') + '</div>';
  }
  function weekModal() {
    var st = streakInfo().streak, cur = stageOf(st);
    openModal('<h3>Путь огонька</h3>' + ladderHtml() + '<div class="wk-list">' + PHASES.map(function (p, i) {
      return '<div class="wk-row' + (i === cur ? ' on' : i < cur ? ' past' : '') + '"><span class="wk-n">' + (i === 0 ? '0' : STEPS[i - 1][2]) + '</span><span class="wk-e">' + p[0] + '</span><div><b>' + p[1] + '</b><p>' + p[2] + '</p><small>Рекомендуемая нагрузка: до ' + p[3] + ' дел в день</small></div></div>';
    }).join('') + '</div><div class="modal-actions"><button class="btn-primary" data-action="modal-close">Понятно</button></div>', true);
  }
  /* ---------- библиотека привычек ---------- */
  var HLIB = (function () {
    var bad = '💅 Грызть ногти|🖐️ Грызть кожу вокруг ногтей|😬 Грызть щёки|📱 Сидеть в телефоне без дела|📲 Бесцельно листать соцсети|🎞️ Рилсы и шортсы запоем|🌅 Телефон сразу после пробуждения|🛏️ Телефон в кровати перед сном|🚬 Курить|💨 Вейп|🍺 Алкоголь|🍬 Сладкое каждый день|🍔 Фастфуд|🥤 Газировка|⚡ Энергетики|☕ Кофе сверх меры|🍽️ Переедание|🌙 Ночные перекусы|⏳ Откладывать дела|🌙 Ложиться после полуночи|⏰ Откладывать будильник|🎮 Игры часами|📺 Сериалы запоем|🧴 Ковырять кожу и прыщи|🌀 Выдёргивать и крутить волосы|🦴 Щёлкать пальцами|🧍 Сутулиться|🕒 Опаздывать|🤬 Ругаться матом|🗣️ Сплетничать|😤 Ныть и жаловаться|📏 Сравнивать себя с другими|🪑 Сидеть без движения весь день|📵 Телефон за едой|🚽 Телефон в туалете|✏️ Грызть ручки и карандаши|👄 Кусать губы|🦷 Скрежетать зубами|👀 Бесконечно проверять уведомления|🧠 Накручивать себя мыслями|💤 Спать днём допоздна|🥔 Чипсы и снеки|🍟 Жареное каждый день|🧂 Пересаливать еду|🛒 Бесцельно ходить по магазинам|🎰 Азартные игры|🚭 Курить за компанию|😠 Срываться на близких|📰 Читать плохие новости без конца|🧹 Копить беспорядок'.split('|');
    var good = '💧 Выпить 2 литра воды|💪 Зарядка|🤸 Отжимания|🦵 Приседания|🧘 Планка|🏃 Пробежка|🚶 10 000 шагов|🤸‍♀️ Растяжка|🧘‍♂️ Медитация|📖 Читать 20 страниц|✍️ Дневник|⏰ Подъём в одно время|😴 Лечь до 23:00|🚿 Холодный душ|🍳 Нормальный завтрак|🥗 Овощи и фрукты|💊 Витамины|🪥 Чистить зубы дважды|🧵 Зубная нить|🛏️ Заправить кровать|🧹 Уборка 10 минут|🇬🇧 Учить слова|💻 Практика программирования|🎸 Играть на инструменте|🎨 Рисовать|📅 План на день|🗂️ Разбор задач|🙏 Записать 3 благодарности|📞 Позвонить близким|📵 Без телефона за час до сна|🌞 Выйти на солнце|🧍 Следить за осанкой|🌬️ Дыхательная практика|🥛 Стакан воды с утра|🍲 Готовить дома|🍬 День без сахара|🌅 Без соцсетей до обеда|🍅 Фокус-сессия 25 минут|🎧 Подкаст или аудиокнига|😴 Спать 8 часов|🧘‍♀️ Йога|🏊 Плавание|🚴 Велосипед|🪢 Скакалка|🔥 Пресс|🏋️ Подтягивания|🎓 Обучающее видео|💌 Написать что-то доброе|🧼 Порядок на столе|🌙 Вечерний ритуал'.split('|');
    function mk(arr, type) { return arr.map(function (x) { var i = x.indexOf(' '); return { icon: x.slice(0, i), name: x.slice(i + 1), type: type }; }); }
    return mk(bad, 'bad').concat(mk(good, 'good'));
  })();
  function hlPaint() {
    var box = $('#hl-list'); if (!box) return;
    var q = ($('#hl-q') ? $('#hl-q').value : '').trim().toLowerCase(), tab = UI.hlTab || 'all';
    var have = {}; S.habits.forEach(function (h) { have[(h.name || '').toLowerCase()] = 1; });
    var items = HLIB.map(function (h, i) { return { h: h, i: i }; }).filter(function (x) { return (tab === 'all' || x.h.type === tab) && (!q || x.h.name.toLowerCase().indexOf(q) >= 0); });
    box.innerHTML = items.length ? items.map(function (x) {
      var has = have[x.h.name.toLowerCase()];
      return '<button class="hl-row ' + x.h.type + (has ? ' has' : '') + '" data-action="hl-add" data-i="' + x.i + '"' + (has ? ' disabled' : '') + '><span class="tl-ic">' + x.h.icon + '</span><b>' + esc(x.h.name) + '</b><small>' + (x.h.type === 'bad' ? 'вредная' : 'полезная') + '</small><i>' + (has ? '✓' : '＋') + '</i></button>';
    }).join('') : '<div class="empty">Ничего не найдено. Можно создать свою привычку.</div>';
  }
  function habLibModal() {
    UI.hlTab = UI.hlTab || 'all';
    openModal('<h3>Готовые привычки <small class="muted">' + HLIB.length + '</small></h3><div class="hl-top">' + segOpts('', [['all', 'Все'], ['good', 'Полезные'], ['bad', 'Вредные']], 'hl-tab', UI.hlTab) + '<input id="hl-q" placeholder="Поиск" autocomplete="off"></div><div class="hl-list" id="hl-list"></div><div class="modal-actions"><button class="btn-soft" data-action="hl-own">＋ Своя привычка</button><button class="btn-primary" data-action="modal-close">Готово</button></div>', true);
    hlPaint();
  }
  document.addEventListener('input', function (e) { if (e.target && e.target.id === 'hl-q') hlPaint(); });
  document.addEventListener('input', function (e) { var t = e.target; if (S && t && t.hasAttribute && t.hasAttribute('data-uiscale')) { S.settings.uiScale = +t.value; var lb = $('#us-v'); if (lb) lb.textContent = t.value + '%'; clearTimeout(t._z); t._z = setTimeout(function () { applySettings(); save(); }, 120); } });

  /* ---------- достижения ---------- */
  var ACH_BR = [['start', '🌟', 'Старт', 'Start'], ['task', '✅', 'Дела', 'Actions'], ['sub', '🧩', 'Поддействия', 'Sub-actions'], ['note', '📝', 'Заметки', 'Notes'], ['proj', '📁', 'Проекты', 'Projects'], ['hab', '🔁', 'Привычки', 'Habits'], ['str', '🔥', 'Серия', 'Streak'], ['time', '⏱', 'Золотое время', 'Golden time'], ['kpd', '📈', 'КПД', 'KPI'], ['meta', '👑', 'Мастерство', 'Mastery'], ['sec', '🔒', 'Секретные', 'Secret']];
  var ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII'];
  /* семейства достижений: [ветка, показатель, иконка, имя ru, имя en, описание ru, описание en, формы ru, формы en, пороги, свои имена ru, свои имена en] */
  var FAM = [
    ['task', 'tasks', '✅', 'Дела', 'Actions', 'Выполнить {n} {u}', 'Complete {n} {u}', ['действие', 'действия', 'действий'], ['action', 'actions'], [1, 5, 10, 25, 50, 75, 100, 150, 200, 300, 400, 500, 750, 1000, 1500, 2000, 3000, 5000],
      ['Первое дело', 'Разгон', 'Десяток', 'Четверть сотни', 'Полтинник', 'Три четверти', 'Сотня', 'Полторы сотни', 'Двести', 'Триста', 'Четыреста', 'Пятьсот', 'Семьсот пятьдесят', 'Тысяча', 'Полторы тысячи', 'Две тысячи', 'Три тысячи', 'Пять тысяч'],
      ['First action', 'Warm-up', 'Ten', 'Quarter hundred', 'Fifty', 'Three quarters', 'Hundred', 'One-fifty', 'Two hundred', 'Three hundred', 'Four hundred', 'Five hundred', 'Seven-fifty', 'Thousand', 'Fifteen hundred', 'Two thousand', 'Three thousand', 'Five thousand']],
    ['task', 'complex', '🧱', 'Составные дела', 'Complex actions', 'Закрыть {n} {u} с поддействиями', 'Finish {n} {u} with sub-actions', ['действие', 'действия', 'действий'], ['action', 'actions'], [1, 5, 10, 25, 50, 100, 200]],
    ['task', 'optDone', '🎁', 'Бонусы', 'Bonuses', 'Выполнить {n} необязательных {u}', 'Complete {n} optional {u}', ['действие', 'действия', 'действий'], ['action', 'actions'], [1, 5, 10, 25, 50, 100]],
    ['task', 'pinned', '📌', 'Закрепы', 'Pins', 'Закрепить {n} {u} на каждый день', 'Pin {n} {u} for every day', ['действие', 'действия', 'действий'], ['action', 'actions'], [1, 3, 5, 10]],
    ['task', 'maxDay', '💥', 'Рекорд дня', 'Day record', 'Выполнить {n} {u} за один день', 'Complete {n} {u} in a single day', ['действие', 'действия', 'действий'], ['action', 'actions'], [3, 5, 7, 10, 15, 20]],
    ['task', 'linkDone', '🔗', 'Связи', 'Links', 'Выполнить {n} {u}, связанных с проектом или привычкой', 'Complete {n} linked {u}', ['задачу', 'задачи', 'задач'], ['task', 'tasks'], [1, 5, 10, 25, 50, 100]],
    ['sub', 'subs', '🧩', 'Поддействия', 'Sub-actions', 'Выполнить {n} {u}', 'Complete {n} {u}', ['поддействие', 'поддействия', 'поддействий'], ['sub-action', 'sub-actions'], [1, 5, 10, 25, 50, 100, 200, 300, 500, 1000]],
    ['sub', 'maxSubsDay', '⚡', 'Поддействия за день', 'Sub-actions per day', 'Выполнить {n} {u} за один день', 'Complete {n} {u} in a single day', ['поддействие', 'поддействия', 'поддействий'], ['sub-action', 'sub-actions'], [5, 10, 20]],
    ['sub', 'intDone', '🛰️', 'Проекты в деле', 'Projects in motion', 'Закрыть {n} {u} проектов прямо в Ежедневнике', 'Finish {n} project {u} right in the planner', ['действие', 'действия', 'действий'], ['action', 'actions'], [1, 5, 10, 25, 50, 100]],
    ['note', 'notes', '💭', 'Мысли', 'Thoughts', 'Написать {n} засчитанных {u}', 'Write {n} counted {u}', ['заметку', 'заметки', 'заметок'], ['note', 'notes'], [1, 5, 10, 25, 50, 100, 200, 300, 500]],
    ['note', 'draws', '🎨', 'Художник', 'Artist', 'Сохранить {n} {u} с рисунком', 'Save {n} {u} with a drawing', ['заметку', 'заметки', 'заметок'], ['note', 'notes'], [1, 3, 5, 10, 25, 50]],
    ['note', 'mots', '💫', 'Мотивации', 'Motivations', 'Добавить {n} {u}', 'Add {n} {u}', ['мотивацию', 'мотивации', 'мотиваций'], ['motivation', 'motivations'], [1, 3, 5, 10, 25, 50]],
    ['note', 'bigNote', '✒️', 'Эссеист', 'Essayist', 'Написать {n} {u} от 1000 символов', 'Write {n} {u} of 1000+ characters', ['заметку', 'заметки', 'заметок'], ['note', 'notes'], [1, 5, 10]],
    ['note', 'noteChars', '📚', 'Объём', 'Volume', 'Написать {n} символов в заметках', 'Write {n} characters in notes', [], [], [1000, 5000, 10000, 50000]],
    ['note', 'maxNotesDay', '🗒️', 'Поток мыслей', 'Stream of thought', 'Написать {n} {u} за один день', 'Write {n} {u} in a single day', ['заметку', 'заметки', 'заметок'], ['note', 'notes'], [3, 5, 10]],
    ['note', 'favs', '♥', 'Любимое', 'Favorites', 'Добавить {n} {u} в избранное', 'Favorite {n} {u}', ['заметку', 'заметки', 'заметок'], ['note', 'notes'], [1, 5, 10, 25]],
    ['proj', 'projects', '📦', 'Замыслы', 'Ideas', 'Создать {n} {u}', 'Create {n} {u}', ['проект', 'проекта', 'проектов'], ['project', 'projects'], [1, 2, 3, 5, 10]],
    ['proj', 'pActs', '🚩', 'Этапы', 'Milestones', 'Выполнить {n} {u} проектов', 'Complete {n} project {u}', ['действие', 'действия', 'действий'], ['action', 'actions'], [1, 5, 10, 25, 50, 100, 200, 500]],
    ['proj', 'pDone', '🏁', 'Финиш', 'Finish line', 'Завершить {n} {u} на 100%', 'Complete {n} {u} to 100%', ['проект', 'проекта', 'проектов'], ['project', 'projects'], [1, 2, 3, 5, 10]],
    ['proj', 'depth', '🌳', 'Глубина', 'Depth', 'Вложить поддействия на {n} уровня', 'Nest sub-actions {n} levels deep', [], [], [2, 3, 4, 5]],
    ['proj', 'nodes', '🌿', 'Карта', 'Map', 'Создать {n} узлов в проектах', 'Create {n} nodes in projects', [], [], [10, 50, 100, 250]],
    ['hab', 'habits', '🌱', 'Привычки', 'Habits', 'Завести {n} {u}', 'Create {n} {u}', ['привычку', 'привычки', 'привычек'], ['habit', 'habits'], [1, 3, 5, 10, 15, 20]],
    ['hab', 'run', '📆', 'Постоянство', 'Consistency', 'Держать привычку {n} {u} подряд', 'Keep a habit {n} {u} in a row', ['день', 'дня', 'дней'], ['day', 'days'], [3, 7, 14, 21, 30, 45, 60, 90, 100, 180, 365]],
    ['hab', 'badRun', '🛡️', 'Сильная воля', 'Willpower', 'Не поддаваться вредной привычке {n} {u} подряд', 'Resist a bad habit {n} {u} in a row', ['день', 'дня', 'дней'], ['day', 'days'], [3, 7, 14, 21, 30, 45, 60, 90, 100, 180, 365]],
    ['hab', 'goodMarks', '✅', 'Полезные отметки', 'Good marks', 'Отметить полезные привычки {n} раз', 'Mark good habits {n} times', [], [], [10, 50, 100, 250, 500, 1000]],
    ['hab', 'badMarks', '🚫', 'Удержался', 'Held back', 'Удержаться от вредных привычек {n} раз', 'Resist bad habits {n} times', [], [], [10, 50, 100, 250, 500, 1000]],
    ['hab', 'libH', '📚', 'Библиотека', 'Library', 'Добавить {n} {u} из готовых', 'Add {n} {u} from the library', ['привычку', 'привычки', 'привычек'], ['habit', 'habits'], [1, 5, 10, 25]],
    ['str', 'streak', '🔥', 'Огонёк', 'Flame', 'Серия {n} {u}', 'Streak of {n} {u}', ['день', 'дня', 'дней'], ['day', 'days'], [3, 5, 7, 10, 14, 21, 30, 45, 60, 75, 90, 100, 120, 150, 180, 200, 250, 300, 365, 500, 730, 1000],
      ['Искра', 'Тлеет', 'Огонёк', 'Десятка', 'Костёр', 'Три недели', 'Маяк', 'Полтора месяца', 'Два месяца', 'Горн', 'Квартал', 'Сотка', 'Четыре месяца', 'Печь', 'Полгода', 'Двухсотка', 'Вулкан', 'Триста', 'Год', 'Полторы тысячи', 'Два года', 'Тысяча дней'],
      ['Spark', 'Smolder', 'Flame', 'Ten', 'Bonfire', 'Three weeks', 'Beacon', 'Six weeks', 'Two months', 'Forge', 'Quarter', 'Hundred', 'Four months', 'Furnace', 'Half a year', 'Two hundred', 'Volcano', 'Three hundred', 'A year', 'Five hundred', 'Two years', 'Thousand days']],
    ['str', 'frozen', '🧊', 'Заморозки', 'Freezes', 'Использовать {n} {u}', 'Use {n} {u}', ['заморозку', 'заморозки', 'заморозок'], ['freeze', 'freezes'], [1, 3, 5, 10]],
    ['str', 'activeDays', '📅', 'Дни в строю', 'Days on duty', 'Засчитать {n} {u}', 'Count {n} {u}', ['день', 'дня', 'дней'], ['day', 'days'], [1, 3, 7, 14, 30, 50, 75, 100, 150, 200, 250, 300, 365, 500, 730, 1000]],
    ['time', 'stabRun', '⏱', 'Золотое время', 'Golden time', 'Закрывать день в одно время (окно 2 часа) {n} {u} подряд', 'Finish the day at the same time (2 h window) {n} {u} in a row', ['день', 'дня', 'дней'], ['day', 'days'], [3, 5, 7, 10, 14, 21, 30, 60, 90]],
    ['time', 'morning', '🌅', 'Утро', 'Morning', 'Закрыть день до 9:00 — {n} {u}', 'Finish the day before 9:00 — {n} {u}', ['раз', 'раза', 'раз'], ['time', 'times'], [5, 15, 30, 100]],
    ['time', 'evening', '🌇', 'Вечер', 'Evening', 'Закрыть день после 20:00 — {n} {u}', 'Finish the day after 20:00 — {n} {u}', ['раз', 'раза', 'раз'], ['time', 'times'], [5, 15, 30, 100]],
    ['kpd', 'bestPct', '🌓', 'Лучший день', 'Best day', 'КПД дня {n}%', 'Day KPI {n}%', [], [], [25, 50, 75, 90, 100]],
    ['kpd', 'days50', '📊', 'Середняк', 'Steady', 'Набрать КПД 50%+ в {n} {u}', 'Reach 50%+ KPI on {n} {u}', ['день', 'дня', 'дней'], ['day', 'days'], [1, 5, 10, 30, 60, 100, 200]],
    ['kpd', 'days80', '📈', 'Сильные дни', 'Strong days', 'Набрать КПД 80%+ в {n} {u}', 'Reach 80%+ KPI on {n} {u}', ['день', 'дня', 'дней'], ['day', 'days'], [1, 5, 10, 30, 60, 100]],
    ['kpd', 'perfect', '🌕', 'Идеальные дни', 'Perfect days', 'Набрать КПД 100% в {n} {u}', 'Reach 100% KPI on {n} {u}', ['день', 'дня', 'дней'], ['day', 'days'], [1, 3, 5, 10, 25, 50, 100]],
    ['kpd', 'kpdSum', '⚖️', 'Накопленный КПД', 'Accumulated KPI', 'Накопить КПД на {n} полных {u}', 'Accumulate KPI worth {n} full {u}', ['день', 'дня', 'дней'], ['day', 'days'], [1, 5, 10, 25, 50, 100, 200, 365]],
    ['meta', 'got', '🧭', 'Коллекция', 'Collection', 'Получить {n} достижений', 'Earn {n} achievements', [], [], [10, 25, 50, 75, 100, 150, 200, 250, 300]],
    ['meta', 'lvl', '⭐', 'Уровень', 'Level', 'Достичь {n}-го уровня', 'Reach level {n}', [], [], [2, 3, 5, 10, 15, 20]],
    ['meta', 'hallN', '🏅', 'Доска почёта', 'Hall of fame', 'Добавить {n} на доску почёта', 'Add {n} to the hall of fame', [], [], [1, 2, 3, 5, 10]],
    ['meta', 'hallDays', '🎖️', 'Дни славы', 'Days of glory', 'Накопить {n} дней на доске почёта', 'Accumulate {n} days on the hall of fame', [], [], [30, 100, 365]],
    ['meta', 'age', '🕰️', 'Со мной', 'With me', 'Пользоваться Life Owl {n} {u}', 'Use Life Owl for {n} {u}', ['день', 'дня', 'дней'], ['day', 'days'], [7, 14, 30, 90, 180, 365]]
  ];
  /* секретные: [id, показатель, цель, иконка, имя ru, имя en, описание ru, описание en] — условия скрыты, пока не получены */
  var SECRETS = [
    ['sx1', 'early', 1, '🐓', 'Ранняя пташка', 'Early bird', 'Закрыть день до 6:00', 'Finish the day before 6:00'],
    ['sx2', 'early', 10, '🌄', 'Рассвет', 'Sunrise', 'Закрыть день до 6:00 десять раз', 'Finish the day before 6:00 ten times'],
    ['sx3', 'early', 30, '🌞', 'Хозяин утра', 'Master of mornings', 'Закрыть день до 6:00 тридцать раз', 'Finish the day before 6:00 thirty times'],
    ['sx4', 'owl', 1, '🦉', 'Ночная сова', 'Night owl', 'Закрыть день после 23:00', 'Finish the day after 23:00'],
    ['sx5', 'owl', 10, '🌙', 'Лунатик', 'Moonwalker', 'Закрыть день после 23:00 десять раз', 'Finish the day after 23:00 ten times'],
    ['sx6', 'owl', 30, '🌌', 'Страж ночи', 'Night guard', 'Закрыть день после 23:00 тридцать раз', 'Finish the day after 23:00 thirty times'],
    ['sx7', 'midnight', 1, '🕛', 'Полночь', 'Midnight', 'Закрыть день между 00:00 и 03:00', 'Finish the day between 00:00 and 03:00'],
    ['sx8', 'newyear', 1, '🎆', 'С Новым годом!', 'Happy New Year!', 'Закрыть день 1 января', 'Finish a day on January 1st'],
    ['sx9', 'leap', 1, '🐸', 'Редкий день', 'Rare day', 'Закрыть день 29 февраля', 'Finish a day on February 29th'],
    ['sx10', 'f13', 1, '🐈‍⬛', 'Не боюсь пятницы', 'Fearless', 'Закрыть день в пятницу 13-го', 'Finish a day on Friday the 13th'],
    ['sx11', 'perfRun', 7, '💎', 'Алмазная неделя', 'Diamond week', 'Семь идеальных дней подряд', 'Seven perfect days in a row'],
    ['sx12', 'perfRun', 3, '💠', 'Тройная корона', 'Triple crown', 'Три идеальных дня подряд', 'Three perfect days in a row'],
    ['sx13', 'comeback', 1, '🦅', 'Возвращение', 'Comeback', 'Начать серию заново и дойти до 7 дней после рекорда 30+', 'Rebuild a 7-day streak after a 30+ record'],
    ['sx14', 'fStyle', 1, '🎭', 'Стилист', 'Stylist', 'Сменить оформление', 'Change the look'],
    ['sx15', 'fBg', 1, '🖼️', 'Свои обои', 'Own wallpaper', 'Поставить свою картинку фоном', 'Set your own background image'],
    ['sx16', 'fLayout', 1, '🧰', 'Архитектор', 'Architect', 'Изменить раскладку Ежедневника', 'Rearrange the planner layout'],
    ['sx17', 'fModel', 1, '🧸', 'Декоратор', 'Decorator', 'Добавить модельку в Ежедневник', 'Add a model to the planner'],
    ['sx18', 'fLang', 1, '🌍', 'Полиглот', 'Polyglot', 'Сменить язык интерфейса', 'Change the interface language'],
    ['sx19', 'fHelp', 1, '📖', 'Читатель инструкций', 'Manual reader', 'Открыть инструкцию', 'Open the guide'],
    ['sx20', 'fAvatar', 1, '🪞', 'Лицо профиля', 'Face of the profile', 'Поставить аватарку', 'Set an avatar'],
    ['sx21', 'fShow', 1, '🏆', 'Витрина', 'Showcase', 'Добавить достижение в профиль', 'Add an achievement to your profile'],
    ['sx22', 'fShapes', 3, '🔥', 'Коллекционер огней', 'Flame collector', 'Попробовать 3 разных формы огонька', 'Try 3 different flame shapes'],
    ['sx23', 'fShapes', 7, '🌋', 'Огнепоклонник', 'Fire worshipper', 'Попробовать все формы огонька', 'Try every flame shape'],
    ['sx24', 'fPads', 6, '🗂️', 'Дизайнер списков', 'List designer', 'Попробовать 6 оформлений списка дел', 'Try 6 list designs'],
    ['sx25', 'maxDay', 20, '🚀', 'Двадцатка', 'Twenty', 'Выполнить 20 действий за день', 'Complete 20 actions in one day'],
    ['sx26', 'bigSubs', 20, '🕸️', 'Паутина', 'Web', 'Создать действие с 20 поддействиями', 'Make an action with 20 sub-actions'],
    ['sx27', 'depth', 6, '🐚', 'Матрёшка', 'Nesting doll', 'Вложить поддействия на 6 уровней', 'Nest sub-actions 6 levels deep'],
    ['sx28', 'marks', 1000, '💯', 'Тысяча отметок', 'A thousand marks', 'Поставить 1000 отметок привычкам', 'Make 1000 habit marks'],
    ['sx29', 'weekend', 8, '🏖️', 'Воин выходных', 'Weekend warrior', 'Закрыть день в 8 выходных', 'Finish the day on 8 weekend days'],
    ['sx30', 'weekend', 30, '⛺', 'Без выходных', 'No days off', 'Закрыть день в 30 выходных', 'Finish the day on 30 weekend days'],
    ['sx31', 'fRain', 1, '🌧️', 'Дождливый день', 'Rainy day', 'Включить дождь на фоне', 'Turn on the rain'],
    ['sx32', 'fSnow', 1, '☃️', 'Снеговик', 'Snowman', 'Включить снег на фоне', 'Turn on the snow'],
    ['sx33', 'fPin', 1, '📍', 'Якорь', 'Anchor', 'Закрепить заметку', 'Pin a note'],
    ['sx34', 'hall5', 5, '👑', 'Король доски', 'King of the board', 'Пять достижений на доске почёта', 'Five entries on the hall of fame'],
    ['sx35', 'chars', 100000, '📜', 'Летописец', 'Chronicler', 'Написать 100 000 символов в заметках', 'Write 100,000 characters in notes'],
    ['sx36', 'run', 400, '🗿', 'Монумент', 'Monument', 'Держать привычку 400 дней подряд', 'Keep a habit 400 days in a row'],
    ['sx37', 'streak', 2000, '☄️', 'Бессмертный', 'Immortal', 'Серия 2000 дней', 'A 2000-day streak'],
    ['sx38', 'got', 320, '🧿', 'Всё и ещё чуть-чуть', 'Almost everything', 'Получить 320 достижений', 'Earn 320 achievements']
  ];
  var ACH = (function () {
    var out = [];
    out.push({ id: 'start', br: 'start', name: 'Первый шаг', nameEn: 'First step', ic: '🌟', desc: 'Зайти в Life Owl', descEn: 'Open Life Owl', par: null, tg: 1, k: 'one' });
    [['t1', 'tasks', '✅', 'Первое дело', 'First action', 'Выполнить первое действие', 'Complete your first action'], ['n1', 'notes', '💭', 'Первая мысль', 'First thought', 'Написать первую засчитанную заметку', 'Write your first counted note'], ['p1', 'projects', '📦', 'Замысел', 'The idea', 'Создать первый проект', 'Create your first project'], ['h1', 'habits', '🌱', 'Новая привычка', 'New habit', 'Добавить свою привычку', 'Add your own habit']].forEach(function (a) {
      out.push({ id: a[0], br: 'start', name: a[3], nameEn: a[4], ic: a[2], desc: a[5], descEn: a[6], par: 'start', tg: 1, k: a[1] });
    });
    FAM.forEach(function (f) {
      var prev = null;
      f[9].forEach(function (n, i) {
        var id = f[0] + '_' + f[1] + '_' + n, u = f[7], ue = f[8];
        var d = f[5].replace('{n}', n).replace('{u}', u.length ? plural(n, u) : ''), de = f[6].replace('{n}', n).replace('{u}', ue.length ? (n === 1 ? ue[0] : ue[1]) : '');
        out.push({ id: id, br: f[0], name: (f[10] && f[10][i]) || (f[3] + ' ' + ROM[i]), nameEn: (f[11] && f[11][i]) || (f[4] + ' ' + ROM[i]), ic: f[2], desc: d.replace(/\s+/g, ' ').trim(), descEn: de.replace(/\s+/g, ' ').trim(), par: prev, tg: n, k: f[1] });
        prev = id;
      });
    });
    SECRETS.forEach(function (s) { out.push({ id: s[0], br: 'sec', name: s[4], nameEn: s[5], ic: s[3], desc: s[6], descEn: s[7], par: null, tg: s[2], k: s[1], sec: true }); });
    out.forEach(function (a) { a.fn = function (c) { return a.k === 'one' ? 1 : (c[a.k] || 0); }; });
    return out;
  })();
  var ACH_BY = {}; ACH.forEach(function (a) { ACH_BY[a.id] = a; });
  var ACH_XP = 10;
  var achC = { rev: -1, c: null };
  function maxRun(log) {
    var ds = Object.keys(log || {}).filter(function (d) { return log[d]; }).sort(), best = 0, run = 0, prev = '';
    ds.forEach(function (d) { run = prev && diffDays(d, prev) === 1 ? run + 1 : 1; if (run > best) best = run; prev = d; });
    return best;
  }
  function treeDepth(l) { var m = 0; (l || []).forEach(function (n) { m = Math.max(m, 1 + treeDepth(n.subs)); }); return m; }
  function treeCount(l) { var c = 0; (l || []).forEach(function (n) { c += 1 + treeCount(n.subs); }); return c; }
  function flag(k, v) { if (!S) return; S.flags = S.flags || {}; if (v === undefined) { if (!S.flags[k]) S.flags[k] = 1; } else { S.flags[k] = S.flags[k] || {}; S.flags[k][v] = 1; } }
  function mx(o) { var m = 0; Object.keys(o).forEach(function (k) { if (o[k] > m) m = o[k]; }); return m; }
  function achCtx() {
    if (achC.rev === S.rev && achC.c) return achC.c;
    var c = {}, td = S.tasks.filter(function (k) { return k.done && !k.link; }), F = S.flags || {}, t0 = today();
    c.tasks = td.length; c.complex = td.filter(function (k) { return k.subs && k.subs.length; }).length; c.optDone = td.filter(function (k) { return k.opt; }).length; c.pinned = (S.pinned || []).length;
    var byDay = {}, subDay = {}; c.bigSubs = 0; c.subs = 0;
    td.forEach(function (k) { byDay[k.date] = (byDay[k.date] || 0) + 1; });
    S.tasks.forEach(function (k) { var n = (k.subs || []).length; if (n > c.bigSubs) c.bigSubs = n; (k.subs || []).forEach(function (s) { if (s.done) { subDay[k.date] = (subDay[k.date] || 0) + 1; c.subs++; } }); });
    c.maxDay = mx(byDay); c.maxSubsDay = mx(subDay);
    c.linkDone = S.tasks.filter(function (k) { return k.done && k.link; }).length;
    var nv = S.notes.filter(noteValid), nDay = {}; c.notes = nv.length; c.draws = S.notes.filter(function (n) { return n.draw; }).length; c.bigNote = S.notes.filter(function (n) { return (n.text || '').length >= 1000; }).length;
    c.noteChars = S.notes.reduce(function (s, n) { return s + (n.text || '').length; }, 0); c.chars = c.noteChars; nv.forEach(function (n) { nDay[n.date] = (nDay[n.date] || 0) + 1; }); c.maxNotesDay = mx(nDay);
    c.favs = S.notes.filter(function (n) { return n.liked; }).length; c.mots = S.motivations.length; c.fPin = (S.notes.some(function (n) { return n.pinned; }) || S.motivations.some(function (m) { return m.pinned; })) ? 1 : 0;
    c.projects = S.projects.length; c.pActs = 0; c.pDone = 0; c.depth = 0; c.nodes = 0; c.intDone = 0;
    S.projects.forEach(function (p) { c.pActs += p.actions.filter(function (a) { return a.done; }).length; c.intDone += p.actions.filter(function (a) { return a.from && a.done; }).length; if (p.actions.length && projPct(p) === 100) c.pDone++; c.depth = Math.max(c.depth, treeDepth(p.actions)); c.nodes += treeCount(p.actions); });
    var hs = S.habits.filter(function (h) { return !h.sys; }); c.habits = hs.length; c.libH = hs.filter(function (h) { return h.lib; }).length;
    c.run = 0; c.badRun = 0; c.goodMarks = 0; c.badMarks = 0;
    hs.forEach(function (h) { var r = maxRun(h.log), n = Object.keys(h.log || {}).filter(function (d) { return h.log[d]; }).length; if (r > c.run) c.run = r; if (h.type === 'bad') { c.badMarks += n; if (r > c.badRun) c.badRun = r; } else c.goodMarks += n; });
    c.marks = c.goodMarks + c.badMarks;
    c.streak = Math.max(streakInfo().streak, S.bestStreak || 0); c.frozen = Object.keys(S.frozen || {}).length; c.activeDays = Object.keys(S.completed || {}).length;
    var dd = daily(), pr = 0, sum = 0, prevD = ''; c.bestPct = 0; c.days50 = 0; c.days80 = 0; c.perfect = 0; c.perfRun = 0;
    dd.days.forEach(function (d) { var p = d.pct; if (p > c.bestPct) c.bestPct = Math.floor(p); if (p >= 50) c.days50++; if (p >= 80) c.days80++; sum += p; if (p >= 99.5) { c.perfect++; pr++; if (pr > c.perfRun) c.perfRun = pr; } else pr = 0; });
    c.kpdSum = Math.floor(sum / 100);
    var da = S.dayAt || {}, ds = Object.keys(da).filter(function (d) { return S.completed[d]; }).sort(), run = 0, lo = 0, hi = 0, pv = ''; c.stabRun = 0; c.morning = 0; c.evening = 0; c.early = 0; c.owl = 0; c.midnight = 0; c.weekend = 0;
    ds.forEach(function (d) {
      var m = da[d], wd = parse(d).getDay();
      if (pv && diffDays(d, pv) === 1) { var nl = Math.min(lo, m), nh = Math.max(hi, m); if (nh - nl <= 120) { run++; lo = nl; hi = nh; } else { run = 1; lo = hi = m; } } else { run = 1; lo = hi = m; }
      if (run > c.stabRun) c.stabRun = run; pv = d;
      if (m < 540) c.morning++; if (m >= 1200) c.evening++; if (m < 360) c.early++; if (m >= 1380) c.owl++; if (m < 180) c.midnight++; if (wd === 0 || wd === 6) c.weekend++;
    });
    c.newyear = 0; c.leap = 0; c.f13 = 0;
    Object.keys(S.completed || {}).forEach(function (d) { if (!S.completed[d]) return; if (d.slice(5) === '01-01') c.newyear = 1; if (d.slice(5) === '02-29') c.leap = 1; if (d.slice(8) === '13' && parse(d).getDay() === 5) c.f13 = 1; });
    c.comeback = ((S.bestStreak || 0) >= 30 && streakInfo().streak >= 7 && streakInfo().streak < (S.bestStreak || 0)) ? 1 : 0;
    c.hallN = (S.hall || []).length; c.hall5 = c.hallN; c.hallDays = (S.hall || []).reduce(function (s, h) { return s + (h.days || 0); }, 0);
    c.age = Math.max(0, diffDays(t0, S.created || t0)); c.got = Object.keys(S.ach || {}).length; c.lvl = Math.floor(achXp() / 100) + 1;
    c.fStyle = F.style ? 1 : 0; c.fBg = (S.settings.look && S.settings.look.bgImage) ? 1 : 0; c.fLayout = F.layout ? 1 : 0; c.fModel = ((S.settings.layout.models || []).length || F.model) ? 1 : 0; c.fLang = F.lang ? 1 : 0; c.fHelp = F.help ? 1 : 0; c.fAvatar = S.profile.avatar ? 1 : 0; c.fShow = (S.profile.show || []).length ? 1 : 0;
    c.fShapes = F.shapes ? Object.keys(F.shapes).length : 0; c.fPads = F.pads ? Object.keys(F.pads).length : 0; c.fRain = F.rain ? 1 : 0; c.fSnow = F.snow ? 1 : 0;
    achC = { rev: S.rev, c: c }; return c;
  }
  function achOpen(a) { return !a.par || !!(S.ach && S.ach[a.par]); }
  function achEval() {
    if (!S) return [];
    S.ach = S.ach || {};
    var out = [], again = true, guard = 0, t = today(), st = streakInfo().streak;
    if (st > (S.bestStreak || 0)) S.bestStreak = st;
    while (again && guard++ < 10) {
      again = false; achC.rev = -1; var c = achCtx();
      ACH.forEach(function (a) { if (S.ach[a.id] || !achOpen(a)) return; if (a.fn(c) >= a.tg) { S.ach[a.id] = t; out.push(a); again = true; } });
    }
    return out;
  }
  function aEn() { return !!S && (S.settings.lang || 'ru') !== 'ru'; }
  function aName(a) { return aEn() && a.nameEn ? a.nameEn : a.name; }
  function aDesc(a) { return aEn() && a.descEn ? a.descEn : a.desc; }
  var achT = 0, achQ = [];
  function achSchedule() { clearTimeout(achT); achT = setTimeout(achRun, 450); }
  function achRun() {
    if (!S) return;
    var n = achEval(); if (!n.length) return;
    S.rev++; cloudSchedule(); clearTimeout(saveTimer); saveTimer = setTimeout(flush, 200);
    if (n.length > 3) achQ.push({ ic: '🏆', name: 'Получено достижений: ' + n.length, desc: 'Загляни в раздел «Достижения»' }); else n.forEach(function (a) { achQ.push(a); });
    achShow(); if (UI.view === 'ach') render();
  }
  var achBusy = false;
  function achShow() {
    if (achBusy || !achQ.length) return; achBusy = true;
    var a = achQ.shift(), el = document.createElement('div'); el.className = 'ach-pop';
    el.innerHTML = '<span class="ap-ic">' + a.ic + '</span><div><small>Достижение получено</small><b>' + esc(aName(a)) + '</b><span>' + esc(aDesc(a)) + '</span></div>';
    document.body.appendChild(el); requestAnimationFrame(function () { el.classList.add('in'); });
    setTimeout(function () { el.classList.remove('in'); setTimeout(function () { el.remove(); achBusy = false; achShow(); }, 350); }, 3600);
  }
  function achXp() { var x = 0; Object.keys(S.ach || {}).forEach(function (id) { var a = ACH_BY[id]; if (a) x += ACH_XP * (1 + Math.min(3, Math.floor(Math.log(a.tg + 1) / Math.log(5)))); }); return x; }
  var ACH_BIC = { start: 'star', task: 'check', sub: 'check', note: 'chat', proj: 'folder', hab: 'loop', str: 'fire', time: 'cal', kpd: 'bars', meta: 'trophy', sec: 'star' };
  function viewAch() {
    achEval();
    var c = achCtx(), got = Object.keys(S.ach || {}).filter(function (id) { return ACH_BY[id]; }).length, xp = achXp(), lvl = Math.floor(xp / 100) + 1, into = xp % 100;
    var f = UI.achF || 'all'; UI.achBr = UI.achBr || {};
    var en = aEn(), shown = S.profile.show || [];
    function row(a) {
      var done = !!(S.ach && S.ach[a.id]), open = achOpen(a), cur = Math.min(a.tg, Math.max(0, a.fn(c))), pc = Math.round(cur / a.tg * 100);
      if (f === 'got' && !done) return ''; if (f === 'open' && (done || !open || a.sec)) return '';
      var par = a.par && ACH_BY[a.par], cls = (done ? 'got' : open && !a.sec ? 'open' : 'lock') + (a.sec ? ' sec' : ''), vis = done || (open && !a.sec);
      var onP = shown.indexOf('a:' + a.id) >= 0;
      var right = done ? '<em class="ar-st">' + fmtShort(S.ach[a.id]) + '</em>' : (open && !a.sec) ? '<div class="ar-pr"><div class="progress sm"><i style="width:' + pc + '%"></i></div><small>' + cur + ' / ' + a.tg + '</small></div>' : a.sec ? '<em class="ar-st">???</em>' : '<em class="ar-st">после «' + esc(par ? aName(par) : '') + '»</em>';
      return '<div class="ach-r ' + cls + '"><span class="ar-ic">' + (vis ? a.ic : (a.sec ? '🔒' : '•')) + '</span><div class="ar-t"><b>' + (vis ? esc(aName(a)) : (a.sec ? 'Секретное достижение' : 'Скрыто')) + (a.sec && done ? '<i class="ar-tag">секрет</i>' : '') + '</b><p>' + (vis ? esc(aDesc(a)) : (a.sec ? 'Условие скрыто. Узнаешь, когда получишь' : 'Откроется после предыдущего достижения')) + '</p></div>' + right + '</div>';
    }
    function order(br, par) {
      var out = []; ACH.filter(function (a) { return a.br === br && (par ? a.par === par : (!a.par || !ACH_BY[a.par] || ACH_BY[a.par].br !== br)); }).forEach(function (a) { out.push(a); out = out.concat(order(br, a.id)); });
      return out;
    }
    var secs = ACH_BR.map(function (b) {
      var arr = ACH.filter(function (a) { return a.br === b[0]; }), n = arr.filter(function (a) { return S.ach && S.ach[a.id]; }).length, pc = arr.length ? Math.round(n / arr.length * 100) : 0;
      var rowsA = order(b[0], null), lim = (UI.achMore && UI.achMore[b[0]]) || 12; if (!rowsA.length) return '';
      var rows = rowsA.slice(0, lim).map(row).join('') + (rowsA.length > lim ? '<button class="ach-more" data-action="ach-more" data-b="' + b[0] + '">Показать ещё ' + Math.min(12, rowsA.length - lim) + ' · осталось ' + (rowsA.length - lim) + '</button>' : '');
      var open = f !== 'all' || !!UI.achBr[b[0]];
      return '<section class="glass ach-br ' + (open ? 'open' : '') + '" data-b="' + b[0] + '"><button class="ab-h" data-action="ach-br" data-b="' + b[0] + '"><span class="ab-ic"><svg viewBox="0 0 24 24">' + SVG[ACH_BIC[b[0]] || 'star'] + '</svg></span><h3>' + (en ? b[3] : b[2]) + '</h3><div class="progress sm"><i style="width:' + pc + '%"></i></div><em>' + n + ' / ' + arr.length + '</em><svg class="ab-chev" viewBox="0 0 24 24">' + SVG.chevD + '</svg></button>' +
        (open ? '<div class="ab-body">' + rows + '</div>' : '') + '</section>';
    }).join('');
    return '<div class="page-head"><span class="page-ico">' + ic('trophy') + '</span><div><h1 class="title">Достижения</h1></div>' +
      '<div class="tabs sm">' + [['all', 'Все'], ['got', 'Получены'], ['open', 'Доступны']].map(function (x) { return '<button class="tab sm ' + (f === x[0] ? 'on' : '') + '" data-action="ach-f" data-f="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div></div>' +
      '<section class="glass ach-top"><div class="at-ring"><svg viewBox="0 0 64 64"><circle class="r-bg" cx="32" cy="32" r="27"/><circle class="r-fg" cx="32" cy="32" r="27" transform="rotate(-90 32 32)" style="stroke-dashoffset:' + (169.65 * (1 - Math.min(100, into) / 100)).toFixed(1) + '"/></svg><b>' + lvl + '</b></div><div class="at-info"><b>Уровень ' + lvl + '</b><span>До следующего: ' + (100 - into) + ' оч. · всего ' + xp + '</span></div><div class="at-cnt"><b>' + got + ' / ' + ACH.length + '</b><small>достижений</small></div></section>' +
      '<div class="ach-list">' + (secs || '<div class="empty">Ничего не найдено</div>') + '</div>';
  }
  /* ---------- доска почёта: личные победы из Ежедневника ---------- */
  function normAct(t) { return (t || '').trim().toLowerCase(); }
  function hallActs() {
    var map = {}, smap = {};
    S.tasks.forEach(function (k) {
      if (k.link || !(k.text || '').trim()) return;
      if (k.done) {
        var key = normAct(k.text);
        if (!(S.hallClosed && S.hallClosed[key])) {
          var o = map[key] || (map[key] = { key: key, kind: 'act', name: k.text.trim(), icon: k.icon || '', days: {}, first: k.date, last: k.date });
          o.days[k.date] = 1; if (k.date < o.first) o.first = k.date; if (k.date > o.last) o.last = k.date;
        }
      }
      (k.subs || []).forEach(function (s) {
        if (!s.done || !(s.text || '').trim()) return;
        var sk = 's:' + normAct(s.text); if (S.hallClosed && S.hallClosed[sk]) return;
        var o2 = smap[sk] || (smap[sk] = { key: sk, kind: 'sub', name: s.text.trim(), icon: '', par: k.text.trim(), days: {}, first: k.date, last: k.date });
        o2.days[k.date] = 1; if (k.date < o2.first) o2.first = k.date; if (k.date > o2.last) o2.last = k.date;
      });
    });
    function fin(m) { return Object.keys(m).map(function (x) { var o = m[x]; o.n = Object.keys(o.days).length; return o; }).sort(function (a, b) { return b.n - a.n || (a.name < b.name ? -1 : 1); }); }
    return fin(smap).concat(fin(map));
  }
  function hallPaint() {
    var box = $('#hall-list'); if (!box) return;
    var q = ($('#hall-q') ? $('#hall-q').value : '').trim().toLowerCase(), H0 = UI.hall;
    var items = H0.list.filter(function (o) { return o.kind === (H0.tab || 'sub') && (!q || o.name.toLowerCase().indexOf(q) >= 0); });
    box.innerHTML = items.length ? items.map(function (o) {
      var on = !!H0.sel[o.key];
      return '<button type="button" class="hall-pick ' + (on ? 'on' : '') + '" data-action="hall-pick" data-key="' + esc(o.key) + '"><i>' + (on ? ic('tick') : '') + '</i><b>' + (o.icon ? esc(o.icon) + ' ' : '') + esc(o.name) + '</b><small>' + (o.kind === 'sub' ? 'из «' + esc(o.par) + '» · ' : '') + o.n + ' ' + plural(o.n, ['день', 'дня', 'дней']) + '</small></button>';
    }).join('') : '<div class="empty sm">' + (H0.list.length ? 'Ничего не найдено' : 'Пока нет выполненных действий в Ежедневнике') + '</div>';
    var cnt = Object.keys(H0.sel).length, b = $('#hall-cnt'); if (b) b.textContent = cnt ? 'Выбрано: ' + cnt : 'Выбери действия';
    var ti = $('#hall-title'); if (ti && !ti.dataset.touched) { var names = H0.list.filter(function (o) { return H0.sel[o.key]; }).map(function (o) { return o.name; }); ti.placeholder = names.length ? names.join(' + ') : 'Название достижения'; }
  }
  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'hall-q') hallPaint();
    if (e.target && e.target.id === 'hall-title') e.target.dataset.touched = e.target.value ? '1' : '';
  });
  function hallModal() {
    UI.hall = { list: hallActs(), sel: {}, tab: 'sub' };
    UI.hall.tab = UI.hall.list.some(function (o) { return o.kind === 'sub'; }) || !UI.hall.list.length ? 'sub' : 'act';
    openModal('<h3>Новое личное достижение</h3>' +
      '<div class="fld"><span>Что именно помогло? Выбери поддействие или действие</span>' + segOpts('', [['sub', 'Поддействия'], ['act', 'Действия']], 'hall-tab', UI.hall.tab) + '<input id="hall-q" placeholder="Поиск" autocomplete="off"><div class="hall-list" id="hall-list"></div></div>' +
      '<div class="fld"><span>Иконка</span>' + icRow('', 'hall-ic') + '</div><div class="fld"><span>Название</span><input id="hall-title" maxlength="80" placeholder="Название достижения"></div>' +
      '<div class="fld"><span>Ради чего это было</span><textarea id="hall-why" rows="3" maxlength="400" placeholder="Цель, мечта, причина"></textarea></div>' +
      '<div class="modal-actions"><span class="hall-cnt" id="hall-cnt"></span><button class="btn-soft" data-action="modal-close">Отмена</button><button class="btn-primary" data-action="hall-save">На доску почёта</button></div>', true);
    hallPaint();
  }
  function hallDays(h) {
    if (h.kind !== 'hab') return h.days || 0;
    if (h.won) return h.days || 0;
    var hb = byId(S.habits, h.hid); if (!hb) return h.days || 0;
    var t = today();
    if (hb.type === 'bad') return Math.max(0, diffDays(t, h.from));
    var n = 0, d = hb.log[t] ? t : addDays(t, -1); while (hb.log[d] && d >= h.from) { n++; d = addDays(d, -1); }
    return n;
  }
  /* срыв вредной привычки (или пропуск полезной) снимает её с доски — отсчёт начинается заново */
  function hallSync() {
    var lost = [];
    (S.hall || []).slice().forEach(function (h) {
      if (h.kind !== 'hab' || h.won) return;
      var hb = byId(S.habits, h.hid); if (!hb || !hb.fail) return;
      if (Object.keys(hb.fail).some(function (d) { return hb.fail[d] && d >= h.from; })) { lost.push(h); S.hall = S.hall.filter(function (x) { return x.id !== h.id; }); S.hallLost = (S.hallLost || []).concat([{ name: h.name, date: today(), days: hallDays(Object.assign({}, h, { won: false })) }]); }
    });
    if (lost.length) { save(); setTimeout(function () { toast('«' + lost[0].name + '» ушла с доски — сорвался. Начни отсчёт заново.'); }, 200); }
  }
  var HALL_IC = ['🏆', '🔥', '💪', '🧠', '🚭', '🎯', '🌟', '🧘', '📚', '💎', '🛡️', '👑', '🩸', '⚔️', '🚀', '🌱'];
  function icRow(sel, act) { return '<div class="ic-row">' + HALL_IC.map(function (e) { return '<button type="button" class="ic-b' + (sel === e ? ' on' : '') + '" data-action="' + act + '" data-e="' + e + '">' + e + '</button>'; }).join('') + '</div>'; }
  function hallHabModal() {
    var I = UI.hh, hs = S.habits.filter(function (h) { return !h.sys; });
    openModal('<h3>Следить за привычкой</h3><div class="muted">Вредная — считаю дни без срыва, полезная — дни подряд. Срыв снимет её с доски.</div><div class="iq-list hh-list">' + (hs.length ? hs.map(function (h) {
      return '<button class="iq-b' + (I.hid === h.id ? ' sel' : '') + '" data-action="hh-pick" data-id="' + h.id + '"><span class="iq-i">' + (h.type === 'bad' ? WARN_SVG : ic('tick')) + '</span><b>' + esc(h.name) + '</b><small>' + (h.type === 'bad' ? 'вредная' : 'полезная') + '</small></button>'; }).join('') : '<div class="empty">Сначала добавь привычку в разделе «Привычки»</div>') + '</div>' +
      '<label class="did-l">Иконка почёта</label>' + icRow(I.icon, 'hh-ic') + '<label class="did-l">Ради чего</label><textarea id="hh-why" class="did-in" rows="2" maxlength="300" placeholder="Цель, мечта, причина">' + esc(I.why || '') + '</textarea>' +
      '<div class="did-ft"><button class="btn-soft" data-action="modal-close">Отмена</button><button class="btn-primary" data-action="hh-save">На доску почёта</button></div>');
  }
  /* ---------- доска почёта: стена с рамками ---------- */
  var WL_FR = [['wood', 'Орех'], ['gold', 'Золото'], ['onyx', 'Оникс'], ['marble', 'Мрамор'], ['neon', 'Неон'], ['emerald', 'Изумруд']];
  var WL_MAT = [['#f3ead7', 'Слоновая кость'], ['#2b3350', 'Сланец'], ['#14224a', 'Ночь'], ['#5a1d2e', 'Бордо'], ['#1d4a3a', 'Хвоя'], ['#d9c3a0', 'Песок'], ['#3a2a5a', 'Аметист'], ['#0d0f1a', 'Уголь']];
  var WL_SZ = [['s', 'Малый'], ['m', 'Средний'], ['l', 'Большой']];
  function wlFrame(h) { return h.frame || (h.kind === 'hab' ? 'wood' : 'gold'); }
  function wlMat(h) { return h.mat || (wlFrame(h) === 'marble' ? '#2b3350' : '#14224a'); }
  function wlArt(h) {
    if (h.photo) return '<img src="' + h.photo + '" alt="" draggable="false">';
    if (h.icon) return '<span class="wl-emo">' + esc(h.icon) + '</span>';
    return '<svg viewBox="0 0 24 24" class="wl-med">' + SVG.medal + '</svg>';
  }
  var WL_AW = [['avatar', 'Аватарка'], ['cup', 'Кубок'], ['medal', 'Медаль'], ['star', 'Звезда'], ['shield', 'Щит'], ['crown', 'Корона'], ['laurel', 'Венок'], ['frame', 'Рамка']];
  var WL_MT = [['gold', 'Золото', '#ffe27a', '#f2b232', '#a86a08'], ['silver', 'Серебро', '#f4f6ff', '#b9c0d8', '#6d7595'], ['bronze', 'Бронза', '#f3b58a', '#c8773d', '#7a3f16'], ['emerald', 'Изумруд', '#9ff0c8', '#2fbf85', '#0e6b4a'], ['ruby', 'Рубин', '#ff9aa8', '#e03a56', '#7d1128'], ['sapphire', 'Сапфир', '#a9d4ff', '#4a86f0', '#1a3a93']];
  /* [cx, cy, r] окна для фото/иконки в системе координат 100×120 */
  var WL_ART = { cup: [50, 36, 16], medal: [50, 78, 24], star: [50, 62, 19], shield: [50, 52, 21], crown: [50, 70, 13], laurel: [50, 60, 24] };
  function wlAward(h) { return h.award || 'avatar'; }
  var WL_BG = [['', 'Без значка'], ['cup', 'Кубок'], ['medal', 'Медаль'], ['star', 'Звезда'], ['crown', 'Корона'], ['shield', 'Щит']];
  function wlMetal(h) { return h.metal || (h.kind === 'hab' && !h.won ? 'silver' : 'gold'); }
  function wlShape(a) {
    var F = 'style="fill:var(--m2);stroke:var(--m3)" stroke-width="2.4" stroke-linejoin="round"', L = '<path d="M0 0" />', hi = 'fill="#fff" opacity=".28"';
    if (a === 'cup') return '<path d="M20 16H8c0 18 7 27 20 31M80 16h12c0 18-7 27-20 31" fill="none" style="stroke:var(--m2)" stroke-width="6" stroke-linecap="round"/><path d="M20 10h60v22c0 22-13 34-30 36-17-2-30-14-30-36z" ' + F + '/><path d="M26 14h10v20c0 14 4 22 9 28-12-4-19-14-19-30z" ' + hi + '/><rect x="44" y="66" width="12" height="18" ' + F + '/><path d="M28 104c0-9 6-16 16-16h12c10 0 16 7 16 16z" ' + F + '/><rect x="22" y="104" width="56" height="10" rx="3" style="fill:var(--m3)"/>';
    if (a === 'medal') return '<path d="M30 0h15l15 42H44z" style="fill:#d8435a;stroke:#7d1128" stroke-width="2"/><path d="M70 0H55L40 42h16z" style="fill:#3f6fe0;stroke:#1a3a93" stroke-width="2"/><circle cx="50" cy="78" r="34" ' + F + '/><circle cx="50" cy="78" r="28" fill="none" style="stroke:var(--m1)" stroke-width="2"/><path d="M30 62a28 28 0 0 1 22-14" fill="none" stroke="#fff" opacity=".45" stroke-width="4" stroke-linecap="round"/>';
    if (a === 'star') return '<path d="M50 4l14 34 37 3-28 24 9 36-32-20-32 20 9-36L-1 41l37-3z" transform="translate(0 2)" ' + F + '/><path d="M50 12l9 24-14 4z" ' + hi + '/>';
    if (a === 'shield') return '<path d="M50 4l42 14v36c0 30-19 48-42 58C27 102 8 84 8 54V18z" ' + F + '/><path d="M50 12l34 11v31c0 24-15 40-34 48" fill="none" style="stroke:var(--m1)" stroke-width="2"/><path d="M16 22l30-10v90C28 92 16 76 16 54z" ' + hi + '/>';
    if (a === 'crown') return '<path d="M8 96l7-56 24 26 11-40 11 40 24-26 7 56z" ' + F + '/><rect x="8" y="96" width="84" height="12" rx="3" ' + F + '/><circle cx="15" cy="38" r="5" style="fill:var(--m1)"/><circle cx="50" cy="22" r="5" style="fill:var(--m1)"/><circle cx="85" cy="38" r="5" style="fill:var(--m1)"/>';
    var lv = ''; for (var i = 0; i < 9; i++) { var an = (200 + i * 17) * Math.PI / 180, x = 50 + Math.cos(an) * 40, y = 62 - Math.sin(an) * 40, rot = (200 + i * 17) - 90; lv += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="9" ry="4.4" transform="rotate(' + (-rot) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" ' + F + '/><ellipse cx="' + (100 - x).toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="9" ry="4.4" transform="rotate(' + rot + ' ' + (100 - x).toFixed(1) + ' ' + y.toFixed(1) + ')" ' + F + '/>'; }
    return lv + '<circle cx="50" cy="60" r="29" style="fill:var(--m1);stroke:var(--m3)" stroke-width="2"/>';
  }
  function wlPiece(h, big) {
    var aw = wlAward(h);
    var mt0 = WL_MT.filter(function (x) { return x[0] === wlMetal(h); })[0] || WL_MT[0], vars = '--m1:' + mt0[2] + ';--m2:' + mt0[3] + ';--m3:' + mt0[4];
    if (aw === 'avatar') {
      var bg = h.badge || '', side = h.side === 'l' ? ' l' : '';
      return '<div class="wl-av" style="' + vars + '"><div class="wl-avc">' + wlArt(h) + '</div>' + (bg ? '<svg class="wl-bdg' + side + '" viewBox="0 0 100 120" style="' + vars + '">' + wlShape(bg) + '</svg>' : '') + '</div>';
    }
    if (aw === 'frame') return '<div class="wl-frame f-' + wlFrame(h) + '"><div class="wl-mat" style="--mat:' + wlMat(h) + '">' + wlArt(h) + '</div></div>';
    var mt = WL_MT.filter(function (x) { return x[0] === wlMetal(h); })[0] || WL_MT[0], ar = WL_ART[aw] || WL_ART.cup;
    return '<div class="wl-tr aw-' + aw + '" style="--m1:' + mt[2] + ';--m2:' + mt[3] + ';--m3:' + mt[4] + '"><svg viewBox="0 0 100 120" class="wl-tsvg">' + wlShape(aw) + '</svg><div class="wl-ico" style="left:' + ar[0] + '%;top:' + (ar[1] / 120 * 100).toFixed(1) + '%;width:' + ar[2] * 2 + '%;font-size:' + (ar[2] * 1.15).toFixed(1) + 'cqw">' + wlArt(h) + '</div></div>';
  }
  function viewHall() {
    UI.hallOpen = UI.hallOpen || {};
    hallSync();
    var list = (S.hall || []).slice().sort(function (a, b) { return ordIdx('hall', a.kind === 'hab' ? 'hab' : 'act') - ordIdx('hall', b.kind === 'hab' ? 'hab' : 'act') || (b.at || 0) - (a.at || 0); });
    var total = list.reduce(function (t, h) { return t + hallDays(h); }, 0);
    var items = list.map(function (h, i) {
      var days = hallDays(h), hb = h.kind === 'hab' ? byId(S.habits, h.hid) : null, bad = hb && hb.type === 'bad';
      var tag = h.kind === 'hab' ? '<em class="wl-tag ' + (h.won ? 'won' : bad ? 'rem' : 'run') + '">' + (h.won ? 'Победа' : bad ? 'Ремиссия' : 'Закрепляю') + '</em>' : '';
      return '<article class="wl-i sz-' + (h.size || 'm') + '" style="--d:' + Math.min(i, 8) * 70 + 'ms;--sw:' + (i % 2 ? 1 : -1) + '">' +
        '<div class="wl-sw" data-action="hall-det" data-id="' + h.id + '">' + wlPiece(h) +
        '<button type="button" class="wl-dots" data-action="hall-menu" data-id="' + h.id + '" title="Ещё">' + ic('dots') + '</button>' +
        (h.won ? '<i class="wl-star">★</i>' : '') + '</div>' +
        '<div class="wl-plate" data-action="hall-det" data-id="' + h.id + '"><b>' + esc(h.name) + '</b><span><strong>' + days + '</strong> ' + plural(days, ['день', 'дня', 'дней']) + '</span>' + tag + '</div><i class="wl-bd"></i></article>';
    }).join('');
    return '<div class="page-head"><span class="page-ico">' + ic('medal') + '</span><div><h1 class="title">Доска почёта</h1></div><div class="hall-hb"><button class="ico-btn ord-b" data-action="ord-open" data-o="hall" title="Порядок">⇅</button><button class="btn-primary" data-action="hall-add">Добавить личное достижение</button></div></div>' +
      '<section class="wl-wall wl-case"><div class="wl-stat"><div><b>' + list.length + '</b><small>на доске</small></div><div><b>' + total + '</b><small>дней дисциплины</small></div></div>' +
      (items ? '<div class="wl-grid">' + items + '</div>' : '<div class="wl-empty"><svg class="wl-str" viewBox="0 0 100 26" preserveAspectRatio="none"><path d="M6 26L50 3 94 26"/><circle cx="50" cy="3" r="3.4"/></svg><div class="wl-frame f-wood"><div class="wl-mat" style="--mat:#14224a"><svg viewBox="0 0 24 24" class="wl-med">' + SVG.medal + '</svg></div></div><b>Стена пока пуста</b><button class="btn-primary" data-action="hall-add">Повесить первое достижение</button></div>') +
      '</section>';
  }
  function hallDetModal(h) {
    var days = hallDays(h), hb = h.kind === 'hab' ? byId(S.habits, h.hid) : null, bad = hb && hb.type === 'bad', stage = '', foot = '';
    if (h.kind === 'hab') {
      var ST = [7, 14, 21, 30, 60, 90, 180, 365], nx = ST.filter(function (x) { return x > days; })[0], pv = ST.filter(function (x) { return x <= days; }).pop() || 0;
      stage = h.won ? '<div class="wd-st"><em class="wl-tag won">Победа</em></div>' : '<div class="wd-st"><em class="wl-tag ' + (bad ? 'rem' : 'run') + '">' + (bad ? 'Ремиссия' : 'Закрепляю') + '</em><div class="progress sm"><i style="width:' + (nx ? Math.round((days - pv) / (nx - pv) * 100) : 100) + '%"></i></div><small>' + (nx ? 'до ' + nx + ' ' + plural(nx, ['дня', 'дней', 'дней']) + ': ' + (nx - days) : 'вершина') + '</small></div>';
      if (!h.won) foot = '<button class="btn-soft" data-action="hall-win" data-id="' + h.id + '">' + (bad ? 'Я победил привычку' : 'Привычка закреплена') + '</button>';
    }
    var when = h.from ? esc(fmtLong(h.from)) + (h.to && h.to !== h.from ? ' — ' + esc(fmtLong(h.to)) : '') : esc(fmtLong(h.date || today()));
    openModal('<div class="wd"><div class="wd-art">' + wlPiece(h) + '</div><h3>' + esc(h.name) + '</h3><div class="wd-days"><b>' + days + '</b> ' + plural(days, ['день', 'дня', 'дней']) + (h.kind === 'hab' && !h.won ? (bad ? ' без срыва' : ' подряд') : '') + '</div><div class="wd-when">' + (h.kind === 'hab' ? (h.won ? 'Победа · ' : 'С ') : 'Выполнено · ') + when + '</div>' + stage +
      (h.why ? '<p class="wd-why">' + esc(h.why) + '</p>' : '') +
      ((h.names || []).length ? '<div class="hc-more"><small>' + (h.kind === 'hab' ? 'Привычка' : 'Закрытые действия') + '</small>' + h.names.map(function (n) { return '<span>' + esc(n) + '</span>'; }).join('') + '</div>' : '') +
      '<div class="modal-actions">' + foot + '<button class="btn-soft" data-action="hall-menu" data-id="' + h.id + '">Ещё</button><button class="btn-primary" data-action="modal-close">Закрыть</button></div></div>');
  }
  function hallMenuModal(h) {
    var inP = (S.profile.show || []).indexOf('h:' + h.id) >= 0;
    var R = function (a, i, t, cls) { return '<button class="wm-r' + (cls ? ' ' + cls : '') + '" data-action="' + a + '" data-id="' + h.id + '"><span>' + i + '</span><b>' + t + '</b></button>'; };
    openModal('<div class="wm"><div class="wm-head"><div class="wm-mini">' + wlPiece(h) + '</div><div><b>' + esc(h.name) + '</b><small>' + hallDays(h) + ' ' + plural(hallDays(h), ['день', 'дня', 'дней']) + '</small></div></div>' +
      R('hall-edit', ic('pencil'), 'Название, описание, фото') + R('hall-style', '🏆', 'Вид награды') + R('hall-size', '↔', 'Размер: ' + WL_SZ.filter(function (x) { return x[0] === (h.size || 'm'); })[0][1]) +
      R('hall-prof', ic('pin'), inP ? 'Убрать из профиля' : 'Показать в профиле') + R('hall-del', ic('trash'), 'Убрать с доски', 'danger') + '</div>');
  }
  function hallStyleModal(h) {
    var aw = wlAward(h);
    openModal('<div class="ws"><h3>Вид награды</h3><div class="ws-prev" id="ws-prev">' + wlPiece(h) + '</div>' +
      '<div class="ws-l">Награда</div><div class="ws-aw">' + WL_AW.map(function (f) { return '<button type="button" class="ws-a' + (aw === f[0] ? ' on' : '') + '" data-action="wl-aw" data-id="' + h.id + '" data-a="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div>' +
      '<div id="ws-opt">' + wsOpt(h) + '</div>' +
      '<div class="ws-l">Размер</div><div class="ws-sz">' + WL_SZ.map(function (z) { return '<button type="button" class="ws-s' + ((h.size || 'm') === z[0] ? ' on' : '') + '" data-action="wl-size" data-id="' + h.id + '" data-z="' + z[0] + '">' + z[1] + '</button>'; }).join('') + '</div>' +
      '<div class="modal-actions"><button class="btn-primary" data-action="modal-close">Готово</button></div></div>');
  }
  function wsOpt(h) {
    if (wlAward(h) === 'avatar') return '<div class="ws-l">Рамка-кольцо</div><div class="ws-mt">' + WL_MT.map(function (m) { return '<button type="button" class="ws-m' + (wlMetal(h) === m[0] ? ' on' : '') + '" style="background:linear-gradient(135deg,' + m[2] + ',' + m[3] + ' 55%,' + m[4] + ')" title="' + m[1] + '" data-action="wl-mt" data-id="' + h.id + '" data-m="' + m[0] + '"></button>'; }).join('') + '</div>' +
      '<div class="ws-l">Значок рядом</div><div class="ws-aw">' + WL_BG.map(function (b) { return '<button type="button" class="ws-a' + ((h.badge || '') === b[0] ? ' on' : '') + '" data-action="wl-badge" data-id="' + h.id + '" data-b="' + b[0] + '">' + b[1] + '</button>'; }).join('') + '</div>' +
      '<div class="ws-l">Сторона значка</div><div class="ws-aw"><button type="button" class="ws-a' + (h.side === 'l' ? ' on' : '') + '" data-action="wl-side" data-id="' + h.id + '" data-s="l">Слева</button><button type="button" class="ws-a' + (h.side !== 'l' ? ' on' : '') + '" data-action="wl-side" data-id="' + h.id + '" data-s="r">Справа</button></div>';
    if (wlAward(h) !== 'frame') return '<div class="ws-l">Материал</div><div class="ws-mt">' + WL_MT.map(function (m) { return '<button type="button" class="ws-m' + (wlMetal(h) === m[0] ? ' on' : '') + '" style="background:linear-gradient(135deg,' + m[2] + ',' + m[3] + ' 55%,' + m[4] + ')" title="' + m[1] + '" data-action="wl-mt" data-id="' + h.id + '" data-m="' + m[0] + '"></button>'; }).join('') + '</div>';
    return '<div class="ws-l">Рамка</div><div class="ws-fr">' + WL_FR.map(function (f) { return '<button type="button" class="ws-f' + (wlFrame(h) === f[0] ? ' on' : '') + '" data-action="wl-frame" data-id="' + h.id + '" data-f="' + f[0] + '"><i class="wl-frame f-' + f[0] + '"><b></b></i><span>' + f[1] + '</span></button>'; }).join('') + '</div>' +
      '<div class="ws-l">Фон</div><div class="ws-mt">' + WL_MAT.map(function (m) { return '<button type="button" class="ws-m' + (wlMat(h) === m[0] ? ' on' : '') + '" style="background:' + m[0] + '" title="' + m[1] + '" data-action="wl-mat" data-id="' + h.id + '" data-m="' + m[0] + '"></button>'; }).join('') + '</div>';
  }
  function wlRefresh(h) {
    var pv = $('#ws-prev'); if (pv) pv.innerHTML = wlPiece(h);
    var wo = $('#ws-opt'); if (wo && wo.__a !== wlAward(h)) { wo.innerHTML = wsOpt(h); wo.__a = wlAward(h); }
    $$('#modal .ws-a').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-a') === wlAward(h)); });
    $$('#modal .ws-m[data-m]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-m') === wlMetal(h) || b.getAttribute('data-m') === h.mat); });
    $$('#modal .ws-f').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-f') === wlFrame(h)); });
    $$('#modal .ws-m').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-m') === wlMat(h)); });
    $$('#modal .ws-s').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-z') === (h.size || 'm')); });
    save(); render();
  }
  function hallEditModal(h) {
    UI.hall = UI.hall || {}; UI.hall.edit = { id: h.id, icon: h.icon || '', photo: h.photo || '' };
    openModal('<div class="we"><h3>Изменить достижение</h3><div class="we-art"><div class="we-pv" id="we-pv">' + wlPiece({ award: h.award, badge: h.badge, side: h.side, metal: h.metal, kind: h.kind, won: h.won, frame: wlFrame(h), mat: wlMat(h), photo: h.photo, icon: h.icon }) + '</div><div class="we-b"><button type="button" class="btn-soft" data-action="hall-photo">Фото из галереи</button><button type="button" class="btn-soft" id="we-rm" data-action="hall-photo-del"' + (h.photo ? '' : ' style="display:none"') + '>Убрать фото</button></div></div>' +
      '<div class="fld"><span>Или иконка</span>' + icRow(h.icon || '', 'hall-ice') + '</div><div class="fld"><span>Название</span><input id="he-n" maxlength="80" value="' + esc(h.name) + '"></div><div class="fld"><span>Описание</span><textarea id="he-w" rows="3" maxlength="400" placeholder="Ради чего это было">' + esc(h.why || '') + '</textarea></div>' +
      '<div class="modal-actions"><button class="btn-soft" data-action="modal-close">Отмена</button><button class="btn-primary" data-action="he-save">Сохранить</button></div></div>');
  }
  function weRefresh() { var I = UI.hall.edit, h = byId(S.hall, I.id); if (!h) return; var pv = $('#we-pv'); if (pv) pv.innerHTML = wlPiece({ award: h.award, badge: h.badge, side: h.side, metal: h.metal, kind: h.kind, won: h.won, frame: wlFrame(h), mat: wlMat(h), photo: I.photo, icon: I.icon }); var rm = $('#we-rm'); if (rm) rm.style.display = I.photo ? '' : 'none'; $$('#modal .ic-b').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-e') === I.icon && !I.photo); }); }
  /* История действий: скрытые, удалённые и убранные ради выбора — отсюда их можно вернуть */
  function histPush(k, why) {
    S.hist = S.hist || []; var pp = k.tpl ? byId(S.pinned, k.tpl) : null;
    S.hist.unshift({ id: uid(), k: JSON.parse(JSON.stringify(k)), why: why, at: Date.now(), p: pp ? JSON.parse(JSON.stringify(pp)) : null }); if (S.hist.length > 500) S.hist.length = 500;
    if (k.tpl) S.pinned = (S.pinned || []).filter(function (p) { return p.id !== k.tpl; });
    S.tasks = S.tasks.filter(function (x) { return x.id !== k.id; });
  }
  var HIST_WHY = { hid: ['Скрыто', 'eyeOff'], del: ['Удалено', 'trash'], ch: ['Ушло в выбор', 'loop'], nch: ['Не выбрано', 'loop'], chd: ['Выбрано', 'tick'], past: ['Прошлые дни', 'cal'] };
  function histModal() {
    var rows = (S.hist || []).map(function (e) { return { at: e.at || 0, h: e }; }).concat((S.chTpl || []).map(function (tp) { return { at: tp.at || 0, c: tp }; }));
    rows.sort(function (x, y) { return y.at - x.at; });
    var body = rows.map(function (r) {
      if (r.c) {
        var tp = r.c, has = (S.choices || []).some(function (c) { return c.tpl === tp.id && !c.picked; }), n = tp.opts.length;
        return '<div class="hist-r chh-r' + (tp.pin ? ' pinned' : '') + '"><span class="hist-i">⑂</span><div class="hist-t"><b>' + tp.opts.map(function (o) { return esc(((o.icon || '') + ' ' + o.text).trim()); }).join(' <em class="chh-or">или</em> ') + '</b><small>Выбор · ' + n + ' ' + plural(n, ['вариант', 'варианта', 'вариантов']) + (tp.pin ? ' · <em class="hw-chd">закреплён</em>' : '') + '</small></div>' +
          '<button class="ico-btn sm' + (tp.pin ? ' on pinon' : '') + '" data-action="chh-pin" data-id="' + tp.id + '" title="' + (tp.pin ? 'Открепить' : 'Закрепить на каждый день') + '">' + ic('pin') + '</button>' +
          '<button class="chip-t sm" data-action="chh-add" data-id="' + tp.id + '"' + (has ? ' disabled' : '') + '>' + (has ? 'Уже сегодня' : 'На сегодня') + '</button>' +
          '<button class="ico-btn sm" data-action="chh-del" data-id="' + tp.id + '" title="Удалить">' + ic('trash') + '</button></div>';
      }
      var e = r.h, w = HIST_WHY[e.why] || ['Убрано', 'hist'], n = (e.k.subs || []).length;
      return '<div class="hist-r"><span class="hist-i">' + (e.k.icon ? esc(e.k.icon) : ic(w[1])) + '</span><div class="hist-t"><b>' + esc(e.k.text) + '</b><small><em class="hw-' + e.why + '">' + w[0] + '</em>' + (n ? ' · ' + n + ' ' + plural(n, ['поддействие', 'поддействия', 'поддействий']) : '') + ' · ' + esc(fmtShort(ds(new Date(e.at)))) + '</small></div>' +
        '<button class="ico-btn sm" data-action="hist-pin" data-id="' + e.id + '" title="Закрепить на каждый день">' + ic('pin') + '</button><button class="chip-t sm" data-action="hist-back" data-id="' + e.id + '">Вернуть</button><button class="ico-btn sm" data-action="hist-del" data-id="' + e.id + '" title="Удалить навсегда">' + ic('trash') + '</button></div>';
    }).join('');
    openModal('<div class="hist"><div class="chm-title"><span class="chm-tic">' + ic('hist') + '</span><b>История</b></div>' +
      (rows.length ? '<div class="hist-list">' + body + '</div>' : '<div class="hist-empty">' + ic('hist') + '<b>Пусто</b></div>') +
      '<div class="modal-actions">' + ((S.hist || []).length ? '<button class="btn-soft" data-action="hist-clear">Очистить</button>' : '') + '<button class="btn-primary" data-action="modal-close">Готово</button></div></div>', true);
  }
  function chhModal() { histModal(); }
  function choiceHtml() {
    var list = (S.choices || []).filter(function (c) { return !c.picked; }); if (!list.length) return '';
    return list.map(function (c) {
      return '<div class="ch-win"><div class="ch-wh"><span class="ch-wi">⑂</span><b>Сделай выбор</b> <small>одно действие на сегодня</small><button class="ico-btn sm' + (c.rep ? ' on' : '') + '" data-action="ch-rep" data-id="' + c.id + '" title="Закрепить выбор на каждый день">' + ic('pin') + '</button><button class="ico-btn sm" data-action="ch-del" data-id="' + c.id + '" title="Убрать выбор">' + ic('close') + '</button></div><div class="ch-wo">' +
        c.opts.map(function (o, i) {
          return (i ? '<div class="ch-or"><span>или</span></div>' : '') + '<button type="button" class="ch-op" data-action="ch-pick" data-id="' + c.id + '" data-i="' + i + '"><span class="ch-oi">' + (o.icon || (i + 1)) + '</span><span class="ch-ot"><b>' + esc(o.text) + '</b>' + ((o.subs || []).length ? '<small>' + o.subs.length + ' ' + plural(o.subs.length, ['поддействие', 'поддействия', 'поддействий']) + '</small>' : '') + '</span><i class="ch-ok">' + ic('tick') + '</i></button>';
        }).join('') + '</div></div>';
    }).join('');
  }
  function chRead() {
    var M = UI.chm; if (!M) return;
    var n = $('#chm-name'); if (n && M.opts[M.act]) M.opts[M.act].text = n.value.trim();
    var c = $('#chc-name'); if (c && M.cfg != null && M.opts[M.cfg]) M.opts[M.cfg].text = c.value.trim();
    var q = $('#chm-q'); if (q) M.q = q.value;
  }
  function chModal() {
    var M = UI.chm, t = today(); M.src = M.src || 'act'; M.act = M.act || 0;
    if (M.cfg != null) {
      var o = M.opts[M.cfg], ci = M.ecat || 0;
      openModal('<div class="chm2 chc"><div class="chm-title"><button class="ico-btn sm" data-action="ch-back" title="Назад">' + ic('chevL') + '</button><b>Настройка действия</b></div>' +
        '<label class="iq-nm"><span>Название</span><input id="chc-name" maxlength="80" value="' + esc(o.text) + '" placeholder="Введите название действия"></label>' +
        '<div class="chc-emo"><div class="chc-cur"><b>' + (o.icon || STK_SVG) + '</b><span>Смайлик действия</span>' + (o.icon ? '<button type="button" class="chip-t sm" data-action="ch-emo" data-e="' + o.icon + '">Убрать</button>' : '') + '</div>' +
        '<div class="emo-tabs">' + EMO_CATS.map(function (c, i) { return '<button type="button" class="emo-tab ' + (i === ci ? 'on' : '') + '" data-action="ch-emo-tab" data-i="' + i + '" title="' + c[1] + '">' + c[0] + '</button>'; }).join('') + '</div>' +
        '<div class="emo-grid">' + EMO_CATS[ci][2].map(function (e) { return '<button type="button" class="ico-pick ' + (o.icon === e ? 'on' : '') + '" data-action="ch-emo" data-e="' + e + '">' + e + '</button>'; }).join('') + '</div></div>' +
        '<div class="chc-h">Поддействия</div>' + (o.subs.length ? '<div class="chm-subs">' + o.subs.map(function (x, j) { return '<div class="ta-sub"><em>' + (j + 1) + '</em><span>' + esc(x) + '</span><button type="button" class="ico-btn sm" data-action="ch-sub-del" data-i="' + M.cfg + '" data-j="' + j + '">' + ic('trash') + '</button></div>'; }).join('') + '</div>' : '') +
        '<div class="ta-add"><input class="chs-in" data-i="' + M.cfg + '" maxlength="120" placeholder="Новое поддействие"><button type="button" class="ico-btn plus" data-action="ch-sub-add" data-i="' + M.cfg + '" title="Добавить поддействие">＋</button></div>' +
        '<div class="modal-actions">' + (M.opts.length > 2 ? '<button class="btn-soft" data-action="ch-slot-del" data-i="' + M.cfg + '">Удалить вариант</button>' : '') + '<button class="btn-primary" data-action="ch-back">Готово</button></div></div>', true);
      return;
    }
    var acts = [], seen = {};
    S.tasks.forEach(function (k) { var x = (k.text || '').trim(); if (k.date === t && x && !k.link && !k.ch && !(k.ints && k.ints.length) && !seen[x]) { seen[x] = 1; acts.push(k); } });
    var projs = S.projects || [], isA = M.src === 'act', q = (M.q || '').toLowerCase();
    var rows = (isA ? acts.map(function (k) { return { n: k.text.trim(), id: k.id, ic: k.icon || '' }; }) : projs.map(function (p) { return { n: p.name, id: p.id, ic: '' }; }));
    function tile(k, label, n, icn) { return '<button type="button" class="iq-tile' + (M.src === k ? ' on' : '') + '" data-action="ch-src" data-t="' + k + '"><span class="iq-ti">' + intIc(icn) + '</span><b>' + label + '</b><span class="iq-bd"><i>' + n + '</i></span></button>'; }
    var slots = M.opts.map(function (o, i) {
      return (i === 2 ? '' : '') + '<div class="chm-oc' + (i === M.act ? ' act' : '') + '" data-action="ch-act" data-i="' + i + '"><div class="chm-oh"><span class="chm-ob">' + (o.icon || (i + 1)) + '</span><b>' + (o.text ? esc(o.text) : '<i>Вариант ' + (i + 1) + '</i>') + '</b><button type="button" class="ico-btn sm chm-gear" data-action="ch-cfg" data-i="' + i + '" title="Настроить">⚙</button></div>' +
        (o.subs || []).map(function (x) { return '<div class="chm-os">' + esc(x) + '</div>'; }).join('') + '<button type="button" class="chm-os add" data-action="ch-cfg" data-i="' + i + '">＋</button></div>';
    });
    var grid = ''; slots.forEach(function (h, i) { grid += h; if (i % 2 === 0 && i < slots.length - 1) grid += '<div class="chm-or"><span>или</span></div>'; });
    openModal('<div class="chm2"><div class="chm-title"><span class="chm-tic">⑂</span><b>Выборочное действие</b><small>выбери одно из нескольких — сегодня сделаешь только его</small></div>' +
      ((S.chTpl || []).length ? '<div class="chm-tpl"><small>Мои шаблоны выбора</small><div>' + S.chTpl.map(function (x) { return '<span class="chm-tp"><button type="button" data-action="ch-tpl" data-id="' + x.id + '">' + x.opts.map(function (o) { return esc((o.icon || '') + ' ' + o.text).trim(); }).join(' ⑂ ') + '</button><i data-action="ch-tpl-del" data-id="' + x.id + '" title="Удалить шаблон">×</i></span>'; }).join('') + '</div></div>' : '') +
      '<div class="iq-tiles">' + tile('act', 'Действия', acts.length, 'hab') + tile('proj', 'Проекты', projs.length, 'proj') + '</div>' +
      '<div class="chm-pl"><div class="chm-pl-h"><b>' + (isA ? 'Текущие действия' : 'Текущие проекты') + '</b><input id="chm-q" type="search" placeholder="Поиск" value="' + esc(M.q || '') + '"></div><div class="chm-rows">' +
      (rows.length ? rows.map(function (r) { return '<button type="button" class="chm-row' + (q && r.n.toLowerCase().indexOf(q) < 0 ? ' hid' : '') + '" data-action="ch-fill" data-v="' + esc(r.n) + '" data-id="' + r.id + '">' + (r.ic ? '<span class="chm-ri">' + esc(r.ic) + '</span>' : '<span class="chm-ri">' + intIc(isA ? 'hab' : 'proj') + '</span>') + '<b>' + esc(r.n) + '</b><i>＋</i></button>'; }).join('') : '<div class="empty sm">' + (isA ? 'На сегодня действий нет — впиши название ниже' : 'Проектов пока нет') + '</div>') + '</div></div>' +
      '<label class="chm-nm"><span class="chm-nb">' + (M.opts[M.act].icon || (M.act + 1)) + '</span><input id="chm-name" maxlength="80" value="' + esc(M.opts[M.act].text) + '" placeholder="Введите название действия"></label>' +
      '<div class="chm-opts">' + grid + (M.opts.length < 4 ? '<button type="button" class="chm-more" data-action="ch-slot-add">＋ Ещё вариант</button>' : '') + '</div>' +
      '<div class="modal-actions"><button class="btn-soft" data-action="modal-close">Отмена</button><button class="btn-primary" data-action="ch-save">Создать выбор</button></div></div>', true);
  }
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t || t.id !== 'chm-q') return; var q = t.value.toLowerCase(); if (UI.chm) UI.chm.q = t.value;
    $$('#modal .chm-row').forEach(function (r) { r.classList.toggle('hid', q && r.textContent.toLowerCase().indexOf(q) < 0); });
  });
  function iqRead() { var Q = UI.iq, n = $('#iq-name'); if (Q && n) Q.name = n.value; }
  function iqModal() {
    var Q = UI.iq, hs = S.habits.filter(function (h) { return !h.sys; }), ps = S.projects, ns = Object.keys(Q.sel.proj).length, nh = Object.keys(Q.sel.hab).length;
    function tile(k, label, total, nSel, icn) {
      return '<button type="button" class="iq-tile' + (Q.tab === k ? ' on' : '') + (nSel ? ' has' : '') + '" data-action="iq-tab" data-t="' + k + '"><span class="iq-ti">' + intIc(icn) + '</span><b>' + label + '</b><span class="iq-bd' + (nSel ? ' sel' : '') + '"><i>' + (nSel || total) + '</i></span></button>';
    }
    var items = (Q.tab === 'proj' ? ps.map(function (p) { return [p.id, p.name, 'проект', intIc('proj')]; }) : hs.map(function (h) { return [h.id, h.name, h.type === 'bad' ? 'вредная' : 'полезная', h.type === 'bad' ? WARN_SVG : ic('tick')]; }));
    var chosen = [];
    ps.forEach(function (p) { if (Q.sel.proj[p.id]) chosen.push([p.name, intIc('proj'), 'proj', p.id]); });
    hs.forEach(function (h) { if (Q.sel.hab[h.id]) chosen.push([h.name, h.type === 'bad' ? WARN_SVG : ic('tick'), 'hab', h.id]); });
    openModal('<div class="chm2 iqm"><div class="chm-title"><span class="chm-tic">⇄</span><b>' + (Q.edit ? 'Изменить: ' : '') + (Q.tab === 'proj' ? 'Взаимодействие с проектами' : 'Взаимодействие с привычками') + '</b></div><div class="iq-plate"><div class="iq-tiles pills">' + tile('proj', 'Проекты', ps.length, ns, 'proj') + tile('hab', 'Привычки', hs.length, nh, 'hab') + '</div>' +
      '<div class="iq-hint">' + (Q.tab === 'proj' ? 'Выберите текущие проекты для взаимодействия' : 'Выберите привычки для взаимодействия') + '</div><div class="iq-cols"><div class="iq-list2">' + (items.length ? items.map(function (r) {
        var on = !!Q.sel[Q.tab][r[0]];
        return '<button type="button" class="iq-r' + (on ? ' on' : '') + '" data-action="iq-tog" data-k="' + Q.tab + '" data-id="' + r[0] + '"><span class="iq-ic">' + r[3] + '</span><b>' + esc(r[1]) + '</b><small>' + r[2] + '</small><i class="iq-ck">' + (on ? ic('tick') : '') + '</i></button>';
      }).join('') : '<div class="empty sm">' + (Q.tab === 'proj' ? 'Проектов пока нет' : 'Привычек пока нет') + '</div>') + '</div>' +
      '<div class="iq-side"><small>Выбрано · ' + chosen.length + '</small>' + (chosen.length ? chosen.map(function (c) { return '<button type="button" class="iq-chip" data-action="iq-tog" data-k="' + c[2] + '" data-id="' + c[3] + '"><span>' + c[1] + '</span><b>' + esc(c[0]) + '</b><i>×</i></button>'; }).join('') : '<em>Пока ничего не выбрано</em>') + '</div></div></div>' +
      '<div class="iq-nm iq-nrow"><span>Название взаимодействия</span><div class="iq-nr"><button type="button" class="iq-emo-b" data-action="iq-emo-tog" title="Смайлик">' + (Q.icon || '🔗') + '</button><input id="iq-name" maxlength="80" value="' + esc(Q.name || '') + '" placeholder="Например: Рабочие проекты"></div></div>' +
      (Q.emo ? '<div class="chc-emo iq-emo"><div class="emo-tabs">' + EMO_CATS.map(function (c, i) { return '<button type="button" class="emo-tab ' + (i === (Q.ecat || 0) ? 'on' : '') + '" data-action="iq-emo-tab" data-i="' + i + '" title="' + c[1] + '">' + c[0] + '</button>'; }).join('') + '</div><div class="emo-grid">' + EMO_CATS[Q.ecat || 0][2].map(function (e) { return '<button type="button" class="ico-pick ' + (Q.icon === e ? 'on' : '') + '" data-action="iq-emo" data-e="' + e + '">' + e + '</button>'; }).join('') + '</div></div>' : '') +
      '<div class="modal-actions"><button class="btn-soft" data-action="modal-close">Отмена</button><button class="btn-primary" data-action="iq-ok"' + (ns + nh ? '' : ' disabled') + '>' + (Q.edit ? 'Сохранить' : 'Создать') + ' · ' + (ns + nh) + '</button></div></div>', true);
  }
  var ORD = {
    day: { key: 'dayOrder', def: ['plain', 'ints', 'choice'], names: { plain: 'Обычные действия', ints: 'Взаимодействия', choice: 'Выборочные' } },
    hall: { key: 'hallOrder', def: ['act', 'hab'], names: { act: 'Достижения', hab: 'Привычки' } }
  };
  function ordGet(key) { var D = ORD[key], a = (S.settings[D.key] || []).filter(function (x) { return D.def.indexOf(x) >= 0; }); D.def.forEach(function (x) { if (a.indexOf(x) < 0) a.push(x); }); return a; }
  function ordIdx(key, g) { return ordGet(key).indexOf(g); }
  function ordModal(key) {
    var D = ORD[key], arr = ordGet(key);
    openModal('<h3>Порядок</h3><div class="ord-list">' + arr.map(function (g, i) {
      return '<div class="ord-r"><em>' + (i + 1) + '</em><b>' + D.names[g] + '</b><button class="ico-btn sm" data-action="ord-mv" data-o="' + key + '" data-i="' + i + '" data-d="-1"' + (i ? '' : ' disabled') + '>' + ic('chevL') + '</button><button class="ico-btn sm" data-action="ord-mv" data-o="' + key + '" data-i="' + i + '" data-d="1"' + (i < arr.length - 1 ? '' : ' disabled') + '>' + ic('chevR') + '</button></div>';
    }).join('') + '</div><div class="modal-actions"><button class="btn-primary" data-action="modal-close">Готово</button></div>');
  }
  function layBtns() {
    var L = S.settings.layout, hid = L.hidden || [];
    openModal('<h3>Кнопки Ежедневника</h3><div class="muted">Добавляй и убирай блоки. Расположение и размер — перетаскиванием.</div><div class="lb-list">' + Object.keys(LAY_DEF).map(function (id) {
      var on = hid.indexOf(id) < 0 && (id !== 'week' || !S.settings.hideWeek);
      return '<div class="lb-row' + (on ? ' on' : '') + '"><span class="lb-ic"><svg viewBox="0 0 24 24">' + SVG[LAY_ICO[id]] + '</svg></span><b>' + LAY_NAMES[id] + '</b><em>' + (on ? 'на экране' : 'скрыто') + '</em><button class="' + (on ? 'btn-soft' : 'btn-primary') + ' sm" data-action="lay-tog" data-b="' + id + '">' + (on ? 'Убрать' : 'Добавить') + '</button></div>';
    }).join('') + '</div>');
  }
  function viewToday() {
    var t = UI.todayDate || today(), arch = t !== today();
    syncLinks();
    var list = S.tasks.filter(function (k) { return k.date === t && !(k.date >= today() && S.hallClosed && S.hallClosed[normAct(k.text)]); });
    function grp(k) { return k.ch ? 'choice' : ((k.ints && k.ints.length) || k.link) ? 'ints' : 'plain'; }
    list = list.map(function (k, i) { return [k, i]; }).sort(function (a, b) { return ordIdx('day', grp(a[0])) - ordIdx('day', grp(b[0])) || a[1] - b[1]; }).map(function (x) { return x[0]; });
    var reqL = list.filter(function (k) { return !k.opt; });
    var done = reqL.filter(function (k) { return k.done; }).length;
    var st = dayStats(t), mm = motivMsg(done, reqL.length, st.total);
    var pct = reqL.length ? Math.round(done / reqL.length * 100) : 0;
    var rows = list.length ? list.map(function (k) {
      var n = k.subs ? k.subs.length : 0, dn = n ? k.subs.filter(function (s) { return s.done; }).length : 0, nI = k.ints ? k.ints.length : 0, open = UI.taskOpen[k.id] !== undefined ? !!UI.taskOpen[k.id] : !!nI;
      var lvl = n >= 10 ? 'hard' : n > 5 ? 'mid' : 'easy';
      var subs = n && open ? '<div class="subs">' + k.subs.map(function (s) {
        return '<div class="sub ' + (s.done ? 'done' : '') + '"><button class="check sm ' + (s.done ? 'on' : '') + '" data-action="sub-toggle" data-id="' + k.id + '" data-sid="' + s.id + '"' + (arch ? ' disabled' : '') + '>' + (s.done ? ic('tick') : '') + '</button><span class="txt">' + esc(s.text) + (s.opt ? '<em class="t-opt">необяз.</em>' : '') + '</span>' + (arch ? '' : '<button class="ico-btn sm sub-ed" data-action="sub-edit" data-id="' + k.id + '" data-sid="' + s.id + '" title="Редактировать">' + ic('pencil') + '</button>') + '</div>';
      }).join('') + '</div>' : '';
      var dueH = dueChip(k, arch), noteH = k.note ? '<div class="t-note"><span>📝</span><p>' + esc(k.note) + '</p></div>' : '';
      var isNew = UI.seenRows && !UI.seenRows[k.id] && !arch;
      return '<div class="trow' + (isNew ? ' row-new' : '') + '"><div class="row task ' + (k.done ? 'done' : '') + '">' +
        '<button class="check ' + (k.done ? 'on' : '') + '" data-action="task-toggle" data-id="' + k.id + '"' + (arch ? ' disabled' : '') + '>' + (k.done ? ic('tick') : '') + '</button>' +
        (k.icon ? '<span class="emo">' + esc(k.icon) + '</span>' : '') + '<span class="txt">' + esc(k.text) + (k.opt ? '<em class="t-opt">необяз.</em>' : '') + (k.ch ? '<em class="t-link">выборочное</em>' : '') + (k.from ? '<em class="t-link" title="Не выполнено ' + esc(fmtShort(k.from)) + '">перенесено</em>' : '') + (k.link ? '<em class="t-link">' + (k.link.k === 'hab' ? 'привычка' : 'проект') + '</em>' : '') + dueH + '</span>' + (k.link && k.link.k === 'hab' && byId(S.habits, k.link.hid) ? habBtns(byId(S.habits, k.link.hid), k.date, arch) : '') +
        (k.ind && n ? '<i class="lvl ' + lvl + '" title="Сложность: ' + n + ' поддействий"></i>' : '') +
        (arch || k.link ? '' : '<button class="ico-btn" data-action="task-sub" data-id="' + k.id + '" title="Добавить поддействие">＋</button>') + ((n || nI) ? '<button class="sub-cnt" data-action="task-open" data-id="' + k.id + '">' + (n ? dn + '/' + n : '🔗 ' + nI) + ' <b class="' + (open ? 'up' : '') + '">▾</b></button>' : '') +
        (arch || k.link ? '' : '<button class="ico-btn ' + (k.tpl || (k.ch && k.chTpl && (byId(S.chTpl || [], k.chTpl) || {}).pin) ? 'pinon' : '') + '" data-action="task-pin" data-id="' + k.id + '" title="Закрепить на каждый день">' + ic('pin') + '</button>') +
        (k.link ? '' : '<button class="ico-btn" data-action="' + (nI ? 'int-edit' : 'task-edit') + '" data-id="' + k.id + '" title="Редактировать">' + ic('pencil') + '</button>') +
        (arch ? '' : '<button class="ico-btn" data-action="task-hide" data-id="' + k.id + '" title="Скрыть (останется в истории)">' + ic('eyeOff') + '</button>') +
        '<button class="ico-btn" data-action="task-del" data-id="' + k.id + '" title="Удалить">' + ic('trash') + '</button></div>' + noteH + subs + (open ? intsHtml(k, arch) : '') + '</div>';
    }).join('') : '<div class="empty">' + (arch ? 'В этот день действий не было.' : 'Пока пусто') + '</div>';
    if (!arch) { var sr = {}; list.forEach(function (k) { sr[k.id] = 1; }); UI.seenRows = sr; }
    var gr = greeting(), lay = S.settings.layout, wkOn = !S.settings.hideWeek && !arch;
    var heroH = '<div class="hero"><div class="hero-text"><h1 class="hello">' + gr[0] + '</h1><p class="sub">' + gr[1] + '</p>' + (wkOn && !lay.custom ? weekChip() : '') + '</div>' + (arch || !modelHtml() ? '' : '<div class="model-wrap">' + modelHtml() + '</div>') + '</div>';
    var tasksH = '<section class="glass tasks pad-' + (S.settings.pad || 'glass') + '"><div class="tasks-head"><span class="ti">' + ic('cal') + '</span><b>' + (arch ? 'Действия за ' + esc(fmtLong(t)) : 'Твои действия на сегодня') + '</b><button class="ico-btn sm ord-b" data-action="ord-open" data-o="day" title="Порядок блоков">⇅</button>' + (arch ? '' : '<button class="hist-b" data-action="hist-open" title="История действий">' + ic('hist') + '<span>История</span>' + ((S.hist || []).length ? '<i>' + S.hist.length + '</i>' : '') + '</button>') +
      '<span class="cnt">' + done + ' из ' + reqL.length + '</span><div class="progress sm"><i style="width:' + pct + '%"></i></div></div><div class="task-list">' + (arch ? '' : choiceHtml()) + rows + '</div>' + '' + '</section>';
    var msgH = '<div class="glass motiv-card"><svg viewBox="0 0 24 24" class="star"><path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z"/></svg><h4>' + esc(mm[0]) + '</h4><p>' + esc(mm[1]) + '</p></div>';
    var addH = '<button class="btn-add" data-action="task-add"><span class="plus">＋</span><span>Добавить действие</span></button>';
    var kpdH = '<div class="glass kpd-today">' + ringSvg(st.pct, 104) + '<div class="kt-txt"><small>КПД сегодня</small><b>' + st.total + ' из ' + DAY_MAX + '</b><span>заданий выполнено</span></div></div>';
    var foot = '<div class="today-foot"><button class="chip" data-action="day-pick">' + ic('cal') + ' ' + fmtShort(t) + '</button>' + (arch ? '<button class="btn-soft" data-action="day-today">Вернуться к сегодня</button>' : finishBtn()) + '</div>';
    var dock = arch ? '' : '<div class="fab-dock"><button class="fab-add" data-action="task-add" title="Добавить действие"><span>＋</span>Действие</button>' + (UI.layEdit ? '<button class="fab-edit on" data-action="lay-done">Готово</button>' : '<button class="fab-edit" data-action="lay-edit" title="Менять расположение и размер блоков">✎ Редактировать</button>') + '</div>';
    var chBtn = '<button class="btn-add" data-action="ch-add"><span class="plus">＋</span><span>Добавить выборочное действие</span></button>';
    var parts = { hero: heroH, tasks: tasksH, msg: msgH, add: addH, kpd: kpdH, week: '<div class="wk-solo">' + (wkOn ? weekChip() : '') + '</div>', int: '<button class="btn-add" data-action="int-quick"><span class="plus">＋</span><span>Добавить взаимодействие</span></button>', choice: chBtn };
    if (lay.custom && !arch && !document.body.classList.contains('pt')) {
      lay.hidden = lay.hidden || []; if (!lay.v34) { lay.v34 = 1; ['int', 'choice'].forEach(function (h) { if (lay.hidden.indexOf(h) < 0) lay.hidden.push(h); }); }
      var ed = !!UI.layEdit, LY = layItems(), hid = lay.hidden || [];
      var ids = Object.keys(LAY_DEF).filter(function (id) { return hid.indexOf(id) < 0 && (id !== 'week' || wkOn); }), Hh = 0;
      ids.forEach(function (id) { Hh = Math.max(Hh, LY[id].y + LY[id].h); });
      var blocks = ids.map(function (id) {
        return '<div class="lb' + (ed ? ' edit' : '') + '" data-b="' + id + '" style="' + layStyle(LY[id]) + '">' + (ed ? '<button class="lb-x" data-action="lay-hide" data-b="' + id + '" title="Убрать блок">−</button><span class="lb-name">' + LAY_NAMES[id] + '</span>' : '') +
          '<div class="lb-in"><div class="lb-sc">' + parts[id] + '</div></div>' + (ed ? ['nw', 'ne', 'sw', 'se'].map(function (c) { return '<span class="lb-rs ' + c + '" data-c="' + c + '"></span>'; }).join('') : '') + '</div>';
      }).join('');
      var bar = ed ? '<div class="lay-bar glass"><b>Редактирование</b>' +
        '<button class="btn-primary sm" data-action="lay-btns">' + ic('plus') + ' Кнопки</button><button class="btn-soft sm" data-action="model-open">Модельки</button>' +
        '<button class="btn-soft sm" data-action="lay-reset">Сбросить</button><button class="btn-primary sm" data-action="lay-done">Готово</button></div>' : '';
      var ovs = (lay.models || []).map(function (o) {
        return '<div class="ov' + (ed ? ' edit' : '') + '" data-ov="' + o.id + '" style="' + ovStyle(o) + '"><div class="ov-in">' + modelInner(o.key) + '</div>' + (ed ? '<span class="ov-rot"></span><span class="ov-rs"></span><button class="ov-x" data-action="ov-del" data-id="' + o.id + '" title="Удалить модельку">' + ic('trash') + '</button>' : '') + '</div>';
      }).join('');
      return '<div class="today custom' + (ed ? ' editing' : '') + '">' + bar + '<div class="lgrid" id="lgrid" style="height:' + Math.max(1, Hh) * LROW + 'px">' + ovs + blocks + '</div>' + (ed ? '' : foot) + dock + '</div>';
    }
    return '<div class="today' + (arch ? ' arch' : '') + '">' + heroH + (arch ? archHtml(t) : '') + '<div class="today-grid">' + tasksH + '<aside class="side">' + msgH + '<div class="add-stack">'+addH+'<button class="btn-add" data-action="int-quick"><span class="plus">＋</span><span>Добавить взаимодействие</span></button><button class="btn-add" data-action="ch-add"><span class="plus">＋</span><span>Добавить выборочное действие</span></button></div>' + kpdH + '</aside></div>' + foot + dock + '</div>';
  }

  /* ---------- вид: Мотивации ---------- */
  var WD_FULL = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
  function fmtDateFull(ms) { var d = new Date(ms); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() + ' г., ' + WD_FULL[d.getDay()]; }
  function fmtTimeFull(ms) { var d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
  var MV_LONG = 150;                                       // длиннее — сворачиваем с кнопкой «Развернуть»
  /* «мотивация дня» держится MOTIV_DAY_COOLDOWN дней; выбор хранится в S.motDay */
  function motPick() {
    if (!S.motivations.length) return null;
    var base = '2026-01-01', slot = Math.floor(diffDays(today(), base) / MOTIV_DAY_COOLDOWN), cur = S.motDay;
    var m = cur && cur.slot === slot ? byId(S.motivations, cur.id) : null;
    if (!m) {
      var list = S.motivations.slice().sort(function (a, b) { return (a.at || 0) - (b.at || 0); });
      var h = 0, s = 'slot' + slot;
      for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973;
      var ix = h % list.length;
      if (list.length > 1 && cur && list[ix].id === cur.id) ix = (ix + 1) % list.length;
      m = list[ix];
      S.motDay = { slot: slot, id: m.id };
      save();
    }
    return { m: m, since: addDays(base, slot * MOTIV_DAY_COOLDOWN) };
  }
  var ORN = {
    crown: '<svg viewBox="0 0 130 74" class="plate-orn crown"><defs><linearGradient id="cr1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2a8"/><stop offset=".5" stop-color="#ffc83d"/><stop offset="1" stop-color="#d98a12"/></linearGradient></defs>' +
      '<path d="M8 62 L0 14 L34 38 L65 2 L96 38 L130 14 L122 62 Z" fill="url(#cr1)" stroke="#8a5a08" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<rect x="8" y="58" width="114" height="14" rx="4" fill="url(#cr1)" stroke="#8a5a08" stroke-width="2.5"/>' +
      '<circle cx="65" cy="40" r="6" fill="#ff5c8a" stroke="#8a5a08" stroke-width="1.5"/><circle cx="36" cy="50" r="4" fill="#5bc8ff" stroke="#8a5a08" stroke-width="1.2"/><circle cx="94" cy="50" r="4" fill="#5bc8ff" stroke="#8a5a08" stroke-width="1.2"/>' +
      '<path d="M20 58 L12 24 L30 40" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2.5" stroke-linecap="round"/></svg>',
    heart: '<svg viewBox="0 0 56 52" class="plate-orn heart"><defs><linearGradient id="ht1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9ab8"/><stop offset="1" stop-color="#e0304f"/></linearGradient></defs>' +
      '<path d="M28 49S3 34 3 17A12.5 12.5 0 0 1 28 11a12.5 12.5 0 0 1 25 6C53 34 28 49 28 49z" fill="url(#ht1)" stroke="#8a1530" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M14 16a6 6 0 0 1 8-3" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.5" stroke-linecap="round"/></svg>',
    pin: '<svg viewBox="0 0 44 64" class="plate-orn pin"><defs><linearGradient id="pn1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e8ecff"/><stop offset=".5" stop-color="#9aa6d8"/><stop offset="1" stop-color="#5d679a"/></linearGradient></defs>' +
      '<path d="M12 3h20l-3 20 9 11v6H6v-6l9-11z" fill="url(#pn1)" stroke="#3a4170" stroke-width="2.5" stroke-linejoin="round"/><path d="M22 40v22" stroke="#aeb6dd" stroke-width="3.5" stroke-linecap="round"/></svg>'
  };
  /* карточка: слева текст, справа (отдельной колонкой) дата, значки и кнопки; рамка — только сверху и по бокам, книзу гаснет */
  var MV_DECO = { snow: '⛄ ❄️', hween: '🎃 🦇', easter: '🐣 🌷' };
  function motCard(m, o) {
    o = o || {};
    var kind = o.kind || 'rest', long = m.text.length > MV_LONG, open = !!UI.motOpen[m.id], d = m.at ? new Date(m.at) : null;
    var left = o.day ? MOTIV_DAY_COOLDOWN - diffDays(today(), o.since) : 0;
    var date = o.day ? '<b>Цитата дня</b>' + esc(fmtLong(today())) :
      (d ? '<b>' + esc(fmtLong(ds(d))) + '</b>' + pad(d.getHours()) + ':' + pad(d.getMinutes()) : 'без даты');
    return '<article class="glass mv-card k-' + kind + (m.bg && m.bg !== 'none' ? ' mbg mbg-' + m.bg : '') + '">' + (MV_DECO[m.bg] ? '<span class="mv-deco">' + MV_DECO[m.bg] + '</span>' : '') + (o.day ? ORN.crown.replace('plate-orn', 'card-orn') : '') +
      '<div class="mv-tools"><button class="ico-btn sm" data-action="mot-edit" data-id="' + m.id + '" title="Редактировать">' + ic('pencil') + '</button>' +
      '<button class="ico-btn sm" data-action="mot-del" data-id="' + m.id + '" title="Удалить">' + ic('trash') + '</button></div>' +
      '<div class="mv-body">' + (m.iconOn && m.icon ? '<span class="mv-ico">' + esc(m.icon) + '</span>' : '') +
      '<p class="mv-text' + (long && !open ? ' clamp' : '') + '">' + esc(m.text) + '</p>' +
      (long ? '<button class="mv-more" data-action="mot-expand" data-id="' + m.id + '">' + (open ? 'Свернуть' : 'Развернуть') + '</button>' : '') +
      (m.author ? '<div class="mv-author">— ' + esc(m.author) + '</div>' : '') + '</div>' +
      '<div class="mv-side"><div class="mv-badges">' + (m.pinned ? '<span class="bdg pin">' + ic('pin') + '</span>' : '') + (m.liked ? '<span class="bdg heart">' + ic('heart') + '</span>' : '') + '</div>' +
      '<div class="mv-date">' + date + '</div><div class="mv-acts">' +
      '<button class="ico-btn sm act pin ' + (m.pinned ? 'on' : '') + '" data-action="mot-pin" data-id="' + m.id + '" title="Закрепить">' + ic('pin') + '</button>' +
      '<button class="ico-btn sm act heart ' + (m.liked ? 'on' : '') + '" data-action="mot-like" data-id="' + m.id + '" title="В избранное">' + ic('heart') + '</button></div></div></article>';
  }
  function viewMotiv() {
    var all = S.motivations.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    var pk = motPick(), day = pk ? pk.m : null;
    var rest = all.filter(function (m) { return !day || m.id !== day.id; });
    var liked = rest.filter(function (m) { return m.liked; }), pinned = rest.filter(function (m) { return m.pinned; });
    var others = rest.filter(function (m) { return !m.liked && !m.pinned; });
    var cd = MOTIV_DAY_COOLDOWN + ' ' + plural(MOTIV_DAY_COOLDOWN, ['день', 'дня', 'дней']);
    function sec(kind, orn, title, sub, list, none) {
      if (!list.length && kind !== 'rest') return '';
      return '<section class="mv-sec s-' + kind + '"><div class="mv-sh">' + (orn ? '<span class="sh-orn">' + orn.replace('plate-orn', 'sh-svg') + '</span>' : '') + '<h3>' + title + '</h3><em>' + list.length + '</em><span>' + sub + '</span></div>' +
        (list.length ? '<div class="mv-grid">' + list.map(function (m) { return motCard(m, { kind: kind === 'liked' ? 'fav' : kind === 'pinned' ? 'pin' : kind }); }).join('') + '</div>' : '<div class="mv-none">' + none + '</div>') + '</section>';
    }
    return '<div class="page-head"><span class="page-ico">' + ic('trophy') + '</span><div><h1 class="title">Мотивации</h1><p class="sub2">Твои причины двигаться вперёд.</p></div>' +
      '<div class="qf-sel"><small>Шрифт</small><div class="seg">' + [['normal', 'Обычный'], ['serif', 'Курсив'], ['hand', 'Рукописный'], ['bold', 'Жирный']].map(function (p) {
        return '<button class="seg-b ' + ((S.settings.qfont || 'normal') === p[0] ? 'on' : '') + '" data-action="set-qfont" data-s="' + p[0] + '">' + p[1] + '</button>';
      }).join('') + '</div></div>' +
      '<button class="btn-add sm" data-action="mot-add"><span class="plus">＋</span><span>Добавить мотивацию</span></button></div>' +
      (day ? '<section class="mv-sec s-day"><div class="mv-sh"><h3>Мотивация дня</h3><span>меняется каждый день</span></div><div class="mv-grid">' + motCard(day, { kind: 'day', day: true, since: pk.since }) + '</div></section>' +
        sec('pinned', ORN.pin, 'Закреплённые', 'всегда под рукой', pinned, '') +
        sec('liked', ORN.heart, 'Избранное', 'то, что понравилось', liked, '') +
        sec('rest', '', 'Все остальные', 'остальные цитаты', others, 'Остальных цитат пока нет.') :
        '<div class="glass empty-big">Здесь пока пусто. Добавь то, что тебя вдохновляет: цель, цитату, обещание себе.</div>');
  }

  /* ---------- вид: Проекты ---------- */
  var STATUS = { active: 'Активный', done: 'Завершён', frozen: 'Заморожен' };
  function viewProjects() {
    var ps = S.projects;
    var cnt = { all: ps.length, active: 0, done: 0, frozen: 0 };
    ps.forEach(function (p) { cnt[p.status]++; });
    var shown = ps.filter(function (p) { return UI.projFilter === 'all' || p.status === UI.projFilter; });
    var cur = ps.filter(function (p) { return p.id === UI.projId; })[0];
    if (!cur || (UI.projFilter !== 'all' && cur.status !== UI.projFilter)) cur = shown[0] || null;
    UI.projId = cur ? cur.id : null;
    var PF_IC = { all: '◈', active: '▶', done: '✔', frozen: '❄' };
    var tabs = [['all', 'Все'], ['active', 'Активные'], ['done', 'Завершённые'], ['frozen', 'Замороженные']].map(function (f) {
      return '<button class="tab pf-t pf-' + f[0] + (UI.projFilter === f[0] ? ' on' : '') + '" data-action="proj-filter" data-f="' + f[0] + '"><i class="pf-i">' + PF_IC[f[0]] + '</i><span>' + f[1] + '</span><em>' + cnt[f[0]] + '</em></button>';
    }).join('');
    var cards = shown.length ? shown.map(function (p) {
      var pc = projPct(p), dn = p.actions.filter(function (a) { return a.done; }).length;
      return '<div class="glass pcard ' + (cur && cur.id === p.id ? 'sel' : '') + '" data-action="proj-select" data-id="' + p.id + '">' +
        avatarOrIcon(p.avatar, p.icon, 'md') +
        '<div class="pc-body"><div class="pc-top"><b>' + esc(p.name) + '</b>' + (p.actions.length && pc === 100 ? '<i class="int-ck ok pc-ck" title="Все действия выполнены">✓</i>' : '') + '<span class="badge ' + p.status + '">' + STATUS[p.status] + '</span></div>' +
        '<div class="pc-bot"><div class="progress"><i style="width:' + pc + '%"></i></div><small>' + dn + ' / ' + p.actions.length + ' ' + plural(p.actions.length, ['действие', 'действия', 'действий']) + '</small><b>' + pc + '%</b></div></div></div>';
    }).join('') : '<div class="empty">' + (ps.length ? 'В этой категории проектов нет.' : 'Проектов пока нет. Создай первый!') + '</div>';
    return '<div class="page-head"><span class="page-ico">' + ic('folder') + '</span><div><h1 class="title">Проекты</h1><p class="sub2">Планируй. Выполняй. Достигай.</p></div><div class="tabs">' + tabs + '</div></div>' +
      '<div class="proj-grid"><div class="proj-left"><button class="btn-primary big" data-action="proj-add">＋ Создать проект</button><div class="pcards">' + cards + '</div></div>' +
      '<div class="proj-right">' + (cur ? projDetail(cur) : '<div class="glass empty-big">Выбери проект слева или создай новый.</div>') + '</div></div>';
  }
  /* ---------- ветка проекта (интеллект-карта) ---------- */
  var BM_SHAPES = ['pill', 'round', 'hex', 'para', 'ticket', 'cloud', 'leaf', 'oct'];
  var BM_COLS = ['#6a5cff', '#ff7bb8', '#ffb347', '#34d3b4', '#4fb4ff', '#9ad13a', '#ff6b6b', '#c084fc'];
  function bmFind(list, id, par) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return { n: list[i], list: list, parent: par || null, i: i };
      var r = list[i].subs && bmFind(list[i].subs, id, list[i]); if (r) return r;
    }
    return null;
  }
  function bmLayout(p) {
    var M = p.map || (p.map = { rot: 0, zoom: 1 }), pos = {}, order = [], rot = (M.rot || 0) * Math.PI / 180;
    function walk(n, ppos, pAng, idx, cnt, depth, col, pid) {
      var base = depth === 1 ? idx * 360 / Math.max(cnt, 1) - 90 : pAng + (idx - (cnt - 1) / 2) * 55;
      var ang = n.ang != null ? n.ang : base, len = n.len != null ? n.len : (depth === 1 ? 190 : depth === 2 ? 135 : 115);
      var a = ang * Math.PI / 180 + rot;
      var me = { x: ppos.x + len * Math.cos(a), y: ppos.y + len * Math.sin(a), ang: ang, depth: depth, pid: pid, col: n.col || col, n: n, px: ppos.x, py: ppos.y, shape: n.shape || BM_SHAPES[(idx + depth * 3) % BM_SHAPES.length] };
      pos[n.id] = me; order.push(me);
      (n.subs || []).forEach(function (s, j) { walk(s, me, ang, j, n.subs.length, depth + 1, col, n.id); });
    }
    p.actions.forEach(function (a, i) { walk(a, { x: 0, y: 0 }, 0, i, p.actions.length, 1, BM_COLS[i % BM_COLS.length], null); });
    return { pos: pos, order: order };
  }
  function bmStageHtml(p) {
    var L = bmLayout(p), M = p.map, W = 4000, H = 3000, cx = W / 2, cy = H / 2, sel = UI.bmSel, h = '<svg class="bm-svg" width="' + W + '" height="' + H + '">';
    L.order.forEach(function (o) {
      var mx = (o.px + o.x) / 2, my = (o.py + o.y) / 2, dx = o.x - o.px, dy = o.y - o.py, k = .18;
      h += '<path d="M' + (cx + o.px) + ',' + (cy + o.py) + ' Q' + (cx + mx - dy * k) + ',' + (cy + my + dx * k) + ' ' + (cx + o.x) + ',' + (cy + o.y) + '" stroke="' + o.col + '" stroke-width="' + Math.max(2, 6 - o.depth * 1.3) + '" fill="none" stroke-linecap="round" opacity="' + (o.n.done ? .35 : .85) + '"/>';
    });
    h += '</svg>';
    h += '<div class="bn root ' + (sel === 'root' ? 'sel' : '') + '" data-nid="root" style="left:' + cx + 'px;top:' + cy + 'px"><div class="bn-in">' + avatarOrIcon(p.avatar, p.icon, 'md') + '<b>' + esc(p.name) + '</b></div></div>';
    L.order.forEach(function (o) {
      var n = o.n, txt = n.text.length > 26 ? n.text.slice(0, 25) + '…' : n.text;
      h += '<div class="bn sh-' + o.shape + ' d' + Math.min(o.depth, 3) + (n.done ? ' done' : '') + (sel === n.id ? ' sel' : '') + '" data-nid="' + n.id + '" style="left:' + (cx + o.x) + 'px;top:' + (cy + o.y) + 'px;--c:' + o.col + '"><div class="bn-in">' +
        (n.icon ? '<i>' + esc(n.icon) + '</i>' : '') + '<span>' + esc(txt) + '</span>' + (n.done ? '<em>✓</em>' : '') + '</div></div>';
    });
    return h;
  }
  function bmHtml(p) {
    var M = p.map || (p.map = { rot: 0, zoom: 1 }), z = M.zoom || 1, selN = UI.bmSel && UI.bmSel !== 'root' ? bmFind(p.actions, UI.bmSel) : null;
    if (UI.bmSel && UI.bmSel !== 'root' && !selN) UI.bmSel = null;
    var sel = UI.bmSel, tools = '<div class="bm-tools">' + (sel ? '<span class="bm-sel">' + (sel === 'root' ? esc(p.name) : esc(selN.n.text)) + '</span>' +
      (sel !== 'root' ? '<button class="btn-soft sm" data-action="bm-done">' + (selN.n.done ? '↺ Вернуть' : '✓ Выполнено') + '</button>' : '') +
      '<button class="btn-soft sm" data-action="bm-add">＋ Ветка</button>' +
      (sel !== 'root' ? '<button class="btn-soft sm" data-action="bm-edit">✎ Изменить</button><button class="btn-soft sm" data-action="bm-shape">◇ Форма</button><button class="btn-soft sm" data-action="bm-col">🎨 Цвет</button><button class="btn-soft sm" data-action="bm-reset">⟲ Выровнять</button><button class="btn-soft sm" data-action="bm-del">🗑</button>' : '')
      : '<span class="bm-sel">Выбери узел</span>') + '</div>';
    return '<div class="bm-wrap' + (UI.bmFull ? ' full' : '') + '" id="bm-wrap"><div class="bm-top"><b>Ветка проекта</b><div class="bm-ctl">' +
      '<button class="btn-soft sm" data-action="bm-rot" data-d="-15">↺</button><button class="btn-soft sm" data-action="bm-rot" data-d="15">↻</button>' +
      '<button class="btn-soft sm" data-action="bm-center" title="В центр">⌖</button><button class="btn-soft sm" data-action="bm-zoom" data-d="-.15">−</button><button class="btn-soft sm" data-action="bm-zoom" data-d=".15">＋</button>' +
      '<button class="btn-soft sm" data-action="bm-full">' + (UI.bmFull ? '✕' : '⤢') + '</button></div></div>' +
      '<div class="bm-view" id="bm-view"><div class="bm-stage" id="bm-stage" style="transform:' + bmTf(M) + '">' + bmStageHtml(p) + '</div>' +
      '<button class="btn-primary bm-pick" data-action="bm-list">＋ Добавить из списка</button></div>' + tools + '</div>';
  }
  function bmTf(M) { return 'translate(-50%,-50%) translate(' + (M.px || 0) + 'px,' + (M.py || 0) + 'px) scale(' + (M.zoom || 1) + ')'; }
  function bmApply(M) { var st = $('#bm-stage'); if (st) st.style.transform = bmTf(M); }
  function bmRedraw() { var p = curProj(), st = $('#bm-stage'); if (p && st) st.innerHTML = bmStageHtml(p); }
  var BMD = null;
  function bmXY(e) { var v = $('#bm-view'), r = v.getBoundingClientRect(), M = curProj().map, z = M.zoom || 1; return { x: (e.clientX - r.left - r.width / 2 - (M.px || 0)) / z, y: (e.clientY - r.top - r.height / 2 - (M.py || 0)) / z }; }
  var BMP = {};
  function bmPinch() {
    var k = Object.keys(BMP); if (k.length < 2) return null; var a = BMP[k[0]], b = BMP[k[1]];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), ang: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI };
  }
  document.addEventListener('pointerdown', function (e) {
    var v = e.target.closest && e.target.closest('#bm-view'); if (!v || e.target.closest('.bm-pick') || e.target.closest('.bm-ctx')) return;
    var p = curProj(); if (!p) return; var M = p.map || (p.map = { rot: 0, zoom: 1 });
    if (e.pointerType === 'touch') { BMP[e.pointerId] = { x: e.clientX, y: e.clientY }; if (Object.keys(BMP).length === 2 && BMD) { var pc = bmPinch(); BMD.pinch = { d0: pc.d, a0: pc.ang, z0: M.zoom || 1, r0: M.rot || 0 }; BMD.moved = true; BMD.id = null; BMD.mode = 'pinch'; return; } }
    if (e.button > 2) return;
    var nd = e.target.closest('.bn'), pt = bmXY(e), mode = nd && e.button === 0 ? 'node' : (e.shiftKey && !nd ? 'rot' : 'pan');
    BMD = { p: p, id: nd ? nd.getAttribute('data-nid') : null, mode: mode, sx: e.clientX, sy: e.clientY, moved: false, a0: Math.atan2(pt.y, pt.x), rot0: M.rot || 0, px0: M.px || 0, py0: M.py || 0, L: bmLayout(p) };
    v.classList.add('grab'); try { v.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
  });
  document.addEventListener('pointermove', function (e) {
    if (BMP[e.pointerId]) BMP[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (!BMD) return;
    var p = BMD.p, M = p.map;
    if (BMD.mode === 'pinch' && BMD.pinch) { var pc = bmPinch(); if (!pc) return; M.zoom = Math.max(.4, Math.min(2.2, +(BMD.pinch.z0 * pc.d / BMD.pinch.d0).toFixed(2))); M.rot = Math.round(BMD.pinch.r0 + pc.ang - BMD.pinch.a0); bmApply(M); bmRedraw(); return; }
    if (!BMD.moved && Math.abs(e.clientX - BMD.sx) + Math.abs(e.clientY - BMD.sy) < 5) return; BMD.moved = true;
    if (BMD.mode === 'pan') { M.px = Math.round(BMD.px0 + e.clientX - BMD.sx); M.py = Math.round(BMD.py0 + e.clientY - BMD.sy); bmApply(M); return; }
    var pt = bmXY(e);
    if (BMD.mode === 'node' && BMD.id && BMD.id !== 'root') {
      var o = BMD.L.pos[BMD.id]; if (!o) return; var dx = pt.x - o.px, dy = pt.y - o.py, f = bmFind(p.actions, BMD.id);
      f.n.ang = Math.round((Math.atan2(dy, dx) - (M.rot || 0) * Math.PI / 180) * 180 / Math.PI); f.n.len = Math.max(70, Math.min(420, Math.round(Math.sqrt(dx * dx + dy * dy))));
      bmRedraw();
    } else if (BMD.mode === 'rot') { M.rot = Math.round(BMD.rot0 + (Math.atan2(pt.y, pt.x) - BMD.a0) * 180 / Math.PI); bmRedraw(); }
  });

  /* ---------- меню ветки: ПКМ / долгое нажатие ---------- */
  var BMT = null;
  function bmCtxClose() { var m = $('#bm-ctx'); if (m) m.remove(); UI.bmCtx = null; }
  function bmCtxShow(cx, cy, nid) {
    var v = $('#bm-view'), p = curProj(); if (!v || !p) return; bmCtxClose();
    var r = v.getBoundingClientRect(), pt = bmXY({ clientX: cx, clientY: cy });
    UI.bmCtx = { nid: nid || null, pt: pt, mode: 'menu' };
    var m = document.createElement('div'); m.id = 'bm-ctx'; m.className = 'bm-ctx';
    m.style.left = Math.max(6, Math.min(r.width - 208, cx - r.left - 8)) + 'px'; m.style.top = Math.max(6, Math.min(r.height - 60, cy - r.top - 8)) + 'px';
    v.appendChild(m); bmCtxPaint();
    var mh = m.offsetHeight, tp = parseFloat(m.style.top); if (tp + mh > r.height - 6) m.style.top = Math.max(6, r.height - mh - 6) + 'px';
  }
  function bmCtxPaint() {
    var m = $('#bm-ctx'), C = UI.bmCtx, p = curProj(); if (!m || !C || !p) return;
    var f = C.nid ? bmFind(p.actions, C.nid) : null, B = function (k, i, t, cls) { return '<button class="bmc-b' + (cls ? ' ' + cls : '') + '" data-action="bmc" data-k="' + k + '"><i>' + i + '</i><span>' + t + '</span></button>'; };
    if (C.mode === 'input') { m.innerHTML = '<div class="bmc-in"><b>' + (C.kind === 'sub' ? 'Новое подействие' : 'Новое действие') + '</b><input id="bmc-t" maxlength="120" placeholder="Название, Enter — создать" autocomplete="off"><div class="bmc-row"><button class="btn-soft sm" data-action="bmc" data-k="back">Назад</button><button class="btn-primary sm" data-action="bmc" data-k="ok">Создать</button></div></div>'; var i = $('#bmc-t'); if (i) setTimeout(function () { i.focus(); }, 30); return; }
    m.innerHTML = (f ? '<div class="bmc-h">' + esc(f.n.text) + '</div>' + B('sub', '⑂', 'Создать подействие') + B('sib', '＋', 'Создать действие рядом') + B('done', f.n.done ? '↺' : '✓', f.n.done ? 'Вернуть в работу' : 'Выполнено') + B('edit', '✎', 'Изменить') + B('shape', '◇', 'Форма') + B('col', '🎨', 'Цвет') + B('dup', '⧉', 'Дублировать') + B('del', '🗑', 'Удалить', 'danger')
      : '<div class="bmc-h">' + esc(p.name) + '</div>' + B('root', '＋', 'Создать действие здесь') + B('center', '⌖', 'В центр'));
  }
  function bmCtxCreate() {
    var p = curProj(), C = UI.bmCtx, i = $('#bmc-t'); if (!p || !C || !i) return; var t = i.value.trim(); if (!t) { i.focus(); return; }
    var n = { id: uid(), cat: Date.now(), text: t, icon: C.kind === 'sub' ? '' : '🧩', done: false, doneDate: null, subs: [] }, M = p.map || (p.map = { rot: 0, zoom: 1 }), rot = (M.rot || 0) * Math.PI / 180;
    var par = null, list = p.actions;
    if (C.kind === 'sub') { var f = bmFind(p.actions, C.nid); if (!f) return; par = f; f.n.subs = f.n.subs || []; list = f.n.subs; f.n.done = false; }
    else if (C.kind === 'sib') { var g = bmFind(p.actions, C.nid); if (g && g.parent) { par = g.parent ? bmFind(p.actions, g.parent.id) : null; list = g.parent.subs; } }
    var o = par ? bmLayout(p).pos[par.n.id] : { x: 0, y: 0 };
    if (o && C.pt && (C.kind === 'sub' || C.kind === 'root' || !C.nid)) { var dx = C.pt.x - o.x, dy = C.pt.y - o.y; n.ang = Math.round((Math.atan2(dy, dx) - rot) * 180 / Math.PI); n.len = Math.max(90, Math.min(420, Math.round(Math.hypot(dx, dy)))); }
    list.push(n); if (par) bmRecalc(p, par.n.id); syncProjStatus(p); UI.bmSel = n.id; bmCtxClose(); save(); render(); toast('Добавлено', true);
  }
  document.addEventListener('contextmenu', function (e) {
    var v = e.target.closest && e.target.closest('#bm-view'); if (!v || e.target.closest('.bm-ctx') || e.target.closest('.bm-pick')) return;
    var at = document.elementFromPoint(e.clientX, e.clientY), nd = at && at.closest ? at.closest('.bn') : null; bmCtxShow(e.clientX, e.clientY, nd ? nd.getAttribute('data-nid') === 'root' ? null : nd.getAttribute('data-nid') : null);
    if (BMD) { BMD.moved = true; }
    BMD = null; clearTimeout(BMT);
  });
  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'touch') { if (!e.target.closest || !e.target.closest('.bm-ctx')) bmCtxClose(); return; }
    if (!e.target.closest) return; if (e.target.closest('.bm-ctx')) return; bmCtxClose();
    var v = e.target.closest('#bm-view'); if (!v || e.target.closest('.bm-pick')) return;
    var nd = e.target.closest('.bn'), x = e.clientX, y = e.clientY; clearTimeout(BMT);
    BMT = setTimeout(function () { if (BMD && !BMD.moved && Object.keys(BMP).length < 2) { var id = nd && nd.getAttribute('data-nid') !== 'root' ? nd.getAttribute('data-nid') : null; BMD = null; if (navigator.vibrate) try { navigator.vibrate(12); } catch (er) { /* ignore */ } bmCtxShow(x, y, id); } }, 520);
  });
  ['pointerup', 'pointercancel'].forEach(function (ev) { document.addEventListener(ev, function () { clearTimeout(BMT); }); });
  document.addEventListener('keydown', function (e) { if (e.target && e.target.id === 'bmc-t') { if (e.key === 'Enter') { e.preventDefault(); bmCtxCreate(); } else if (e.key === 'Escape') bmCtxClose(); e.stopPropagation(); } });
  function bmUp(e) {
    delete BMP[e.pointerId]; var v = $('#bm-view'); if (v) v.classList.remove('grab');
    if (!BMD) return; if (BMD.mode === 'pinch' && Object.keys(BMP).length > 0) return; var d = BMD; BMD = null;
    if (d.moved) { save(); return; }
    if (d.mode === 'pan' && e.button === 2) return;
    UI.bmSel = d.id; render();
  }
  document.addEventListener('pointerup', bmUp); document.addEventListener('pointercancel', function (e) { delete BMP[e.pointerId]; BMD = null; });
  document.addEventListener('wheel', function (e) {
    if (!e.target.closest || !e.target.closest('#bm-view')) return; var p = curProj(); if (!p) return; var M = p.map;
    M.zoom = Math.max(.4, Math.min(2.2, +((M.zoom || 1) + (e.deltaY < 0 ? .1 : -.1)).toFixed(2))); bmApply(M); save();
  }, { passive: true });
  function bmRecalc(p, id) {
    var f = bmFind(p.actions, id); if (!f) return;
    (function up(par) { if (!par) return; par.done = par.subs.every(function (q) { return q.done; }); var g = bmFind(p.actions, par.id); up(g && g.parent); })(f.parent);
    p.actions.forEach(function (a) { if (a.done && !a.doneDate) a.doneDate = today(); if (!a.done) a.doneDate = null; });
  }
  function bmSetAll(n, v) { n.done = v; (n.subs || []).forEach(function (s) { bmSetAll(s, v); }); }
  function projDetail(p) {
    var t = today(), pc = projPct(p), dn = p.actions.filter(function (a) { return a.done; }).length;
    var pts = [], labels = [];
    for (var i = 4; i >= 0; i--) {
      var d = addDays(t, -i);
      var cnt = p.actions.filter(function (a) { return a.done && (a.doneDate || t) <= d; }).length;
      pts.push(p.actions.length ? cnt / p.actions.length * 100 : 0);
      labels.push(i === 0 ? 'Сегодня' : fmtDM(d));
    }
    var todayDone = p.actions.filter(function (a) { return a.done && a.doneDate === t; }).length;
    var growth = p.actions.length ? todayDone / p.actions.length * 100 : 0;
    var pend = p.actions.filter(function (a) { return !a.done; }), dn2 = p.actions.filter(function (a) { return a.done; });
    var tab = UI.projTab || 'all', capP = (S.settings.caps && +S.settings.caps.p) || 3, plannedN = p.actions.filter(function (a) { return a.plan === t; }).length;
    function arow(a, depth) {
      depth = depth || 0;
      var kids = (a.subs || []).map(function (c) { return arow(c, depth + 1); }).join('');
      return '<div class="arow-wrap lv' + Math.min(depth, 4) + '"><div class="arow ' + (a.done ? 'done' : '') + '"><button class="check sm ' + (a.done ? 'on' : '') + '" data-action="node-toggle" data-id="' + a.id + '">' + (a.done ? ic('tick') : '') + '</button>' +
        '<span class="emo">' + esc(a.icon || (depth ? '•' : '🧩')) + '</span><span class="txt">' + esc(a.text) + '</span>' +
        (depth === 0 ? '<button class="ico-btn sm sun ' + (a.plan === t ? 'on' : '') + '" data-action="act-today" data-id="' + a.id + '" title="На сегодня">☀</button>' : '') +
        '<button class="ico-btn sm" data-action="act-edit" data-id="' + a.id + '" title="Изменить">' + ic('pencil') + '</button>' +
        '<button class="ico-btn sm" data-action="node-add" data-id="' + a.id + '" title="Добавить поддействие">＋</button>' +
        '<button class="ico-btn sm" data-action="node-del" data-id="' + a.id + '" title="Удалить">' + ic('trash') + '</button></div>' + (kids ? '<div class="psubs">' + kids + '</div>' : '') + '</div>';
    }
    var listSrc = tab === 'today' ? p.actions.filter(function (a) { return a.plan === t; }) : p.actions;
    var rowsA = listSrc.filter(function (a) { return !a.done; }).concat(listSrc.filter(function (a) { return a.done; })).map(arow).join('');
    var SI = { active: ['▶', 'Активный'], frozen: ['❄', 'Заморозить'], done: ['✔', 'Завершить'] };
    var statusItems = '<div class="mn-cap">Статус проекта</div>' + ['active', 'frozen', 'done'].map(function (s) {
      return '<button class="mn-i mn-' + s + (p.status === s ? ' on' : '') + '" data-action="proj-status" data-s="' + s + '"><i>' + SI[s][0] + '</i><span>' + SI[s][1] + '</span>' + (p.status === s ? '<em>' + ic('tick') + '</em>' : '') + '</button>';
    }).join('') + '<div class="mn-sep"></div>';
    return '<div class="glass pdet' + (tab === 'map' ? ' map' : '') + '"><div class="pd-head"><div class="pd-ico">' + avatarOrIcon(p.avatar, p.icon, 'lg') +
      '<button class="ico-btn pen" data-action="proj-edit" title="Изменить">' + ic('pencil') + '</button></div>' +
      '<div class="pd-title"><h2>' + esc(p.name) + '</h2><p>' + esc(p.desc || 'Без описания') + '</p></div>' +
      '<div class="menu-wrap"><button class="ico-btn" data-action="menu-toggle">' + ic('dots') + '</button><div class="menu">' +
      '<button class="mn-i mn-edit" data-action="proj-edit"><i>' + ic('pencil') + '</i><span>Редактировать</span></button><div class="mn-sep"></div>' + statusItems + '<button class="mn-i danger" data-action="proj-del"><i>' + ic('trash') + '</i><span>Удалить проект</span></button></div></div></div>' +
      '<div class="pd-stats"><div class="stat"><small>Прогресс</small><b>' + pc + '%</b></div><div class="stat"><small>Выполнено</small><b>' + dn + ' / ' + p.actions.length + '</b></div>' +
      '<div class="stat"><small>Статус</small><b>' + STATUS[p.status] + '</b></div></div>' +
      '<div class="pd-mid"><div class="glass inner"><h4>Прогресс проекта</h4>' + chartSvg({ id: 'ch-proj', pts: pts, labels: labels, ymax: 100, W: 520, H: 200 }) + '</div>' +
      '<div class="glass inner ring-box">' + ringSvg(pc, 140) + '<small class="gain">Рост за сегодня: +' + fmtPct(growth) + '%</small></div></div>' +
      '<div class="pd-tabs">' + '<div class="plan-tabs">' + [['all', 'Все действия'], ['today', 'На сегодня'], ['map', 'Ветка']].map(function (x) { return '<button class="tab sm ' + (tab === x[0] ? 'on' : '') + '" data-action="proj-tab" data-t="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' + '</div>' +
      (tab === 'map' ? '<div class="glass inner">' + bmHtml(p) + '</div>' :
      '<div class="pd-bot"><div class="glass inner plan"><div class="plan-head"><b>' + (tab === 'today' ? plannedN + ' / ' + capP : dn + ' / ' + p.actions.length) + '</b>' + (tab === 'today' ? '<button class="btn-soft sm" data-action="plan-auto">Подобрать на сегодня</button>' : '') + '</div>' +
      '<div class="progress"><i style="width:' + pc + '%"></i></div><button class="btn-primary wide-b" data-action="act-add">＋ Добавить действие</button><div class="alist">' + (rowsA || '<div class="empty">Пока нет действий. Добавь первое.</div>') + '</div></div>' +
      '<div class="glass inner det"><h4>Детали проекта</h4><ul><li>Всего действий: <b>' + p.actions.length + '</b></li><li>Начало: <b>' + fmtLong(p.created) + '</b></li>' +
      '<li>Статус: <b>' + STATUS[p.status] + '</b></li><li>Сегодня выполнено: <b>' + todayDone + '</b></li></ul></div></div>') + '</div>';
  }

  /* ---------- вид: Привычки ---------- */
  var WARN_SVG = '<svg viewBox="0 0 24 24"><path d="M12 3 L22 20 H2 Z" fill="#ffd23f" stroke="#ffd23f" stroke-width="2" stroke-linejoin="round"/><rect x="11" y="9" width="2" height="6" rx="1" fill="#3a3d4d"/><circle cx="12" cy="17.2" r="1.2" fill="#3a3d4d"/></svg>';
  function viewHabits() {
    var t = today(), ws = weekStart(t), hs = S.habits;
    var shown = hs.filter(function (h) { return UI.habFilter === 'all' || h.type === UI.habFilter; });
    var wd = 0, wt = 0;
    hs.forEach(function (h) { var w = habitWeek(h); wd += w.done; wt += w.el; });
    var wpct = wt ? Math.round(wd / wt * 100) : 0;
    var xpWeek = 0;
    hs.forEach(function (h) { for (var i = 0; i < 7; i++) if (h.log[addDays(ws, i)]) xpWeek += 5; });
    var header = DOW.map(function (d) { return '<i>' + d + '</i>'; }).join('');
    var rows = shown.length ? shown.map(function (h) {
      var w = habitWeek(h), pc = Math.round(w.done / w.el * 100);
      var cells = '';
      for (var i = 0; i < 7; i++) {
        var d = addDays(ws, i), on = !!h.log[d], fut = d > t;
        cells += '<button class="hc ' + (on ? 'on' : '') + (fut ? ' fut' : '') + '" ' + (fut ? 'disabled' : '') + ' data-action="hab-toggle" data-id="' + h.id + '" data-date="' + d + '">' + (on ? ic('tick') : '') + '</button>';
      }
      var stT = habSt(h, t);
      return '<div class="hrow' + (h.type === 'bad' ? ' bad' : '') + (stT ? ' marked' : '') + '">' + '<span class="hemo">' + esc(h.icon) + '<span class="hb-ic ' + (h.type === 'bad' ? 'bad' : 'good') + '" title="' + (h.type === 'bad' ? 'Вредная привычка' : 'Полезная привычка') + '">' + (h.type === 'bad' ? WARN_SVG : ic('tick')) + '</span></span><div class="hn"><b>' + esc(h.name) + '</b><small>' + esc(h.goal || '') + '</small></div>' +
        '<div class="hcells">' + cells + '</div>' + (h.sys ? '' : '<span class="hb-today">' + habBtns(h, t, false) + '</span>') + '<span class="pct">' + pc + '%</span>' +
        '<button class="ico-btn sm" data-action="hab-edit" data-id="' + h.id + '">' + ic('pencil') + '</button>' +
        '<button class="ico-btn sm" data-action="hab-del" data-id="' + h.id + '">' + ic('trash') + '</button></div>';
    }).join('') : '<div class="empty">Привычек в этой категории пока нет.</div>';
    // кольца за 30 дней
    function rate(type) {
      var done = 0, tot = 0;
      hs.filter(function (h) { return h.type === type; }).forEach(function (h) {
        var from = h.created > addDays(t, -29) ? h.created : addDays(t, -29), n = diffDays(t, from) + 1;
        tot += 30; for (var i = 0; i < n; i++) { if (h.log[addDays(from, i)]) done++; }
      });
      return tot ? Math.round(done / tot * 100) : 0;
    }
    // аналитика 30 дней
    var pts = [], labels = [];
    for (var i = 29; i >= 0; i--) {
      var d = addDays(t, -i);
      var act = hs.filter(function (h) { return h.created <= d; });
      pts.push(act.length ? act.filter(function (h) { return h.log[d]; }).length / act.length * 100 : 0);
      labels.push(fmtDM(d));
    }
    // детальный отчёт
    var rd = UI.habDate, act = hs.filter(function (h) { return h.created <= rd; });
    var okL = act.filter(function (h) { return h.log[rd]; }), noL = act.filter(function (h) { return !h.log[rd]; });
    function li(h, ok) {
      var run = (function () { var n = 0, d = rd; while (h.log && h.log[d]) { n++; d = addDays(d, -1); } return n; })(), c30 = 0; for (var q = 0; q < 30; q++) if (h.log && h.log[addDays(rd, -q)]) c30++;
      return '<li class="rep-li ' + (ok ? 'ok' : 'no') + (UI.repOpen === h.id ? ' open' : '') + '" tabindex="0" data-action="rep-open" data-id="' + h.id + '"><div class="rl-h"><span class="dot"></span><span class="emo">' + esc(h.icon) + '</span><b>' + esc(h.name) + '</b><em class="rl-ty ' + (h.type === 'bad' ? 'bad' : 'good') + '">' + (h.type === 'bad' ? 'вредная' : 'полезная') + '</em></div>' +
        '<div class="rl-b"><span><b>' + run + '</b> ' + plural(run, ['день', 'дня', 'дней']) + ' подряд</span><span><b>' + Math.round(c30 / 30 * 100) + '%</b> за 30 дней</span><span><b>' + c30 + '</b> из 30</span></div></li>';
    }
    var good = rate('good'), bad = rate('bad');
    var tabs = [['all', 'Все'], ['good', 'Полезные'], ['bad', 'Вредные']].map(function (f) {
      var grp = hs.filter(function (h) { return !h.sys && (f[0] === 'all' || h.type === f[0]); }), allM = grp.length && grp.every(function (h) { return habSt(h, t); });
      return '<button class="tab ' + (UI.habFilter === f[0] ? 'on' : '') + (allM ? ' allok' : '') + '" data-action="hab-filter" data-f="' + f[0] + '">' + f[1] + (allM ? ' <i class="tab-ck">✓</i>' : '') + '</button>';
    }).join('');
    return '<div class="page-head"><span class="page-ico solid">' + ic('check') + '</span><div><h1 class="title">Привычки</h1><p class="sub2">Формируй полезные привычки.<br>Избавляйся от вредных.</p></div>' +
      '<div class="glass hstats"><div><b>' + wpct + '%</b><small>Общий прогресс за неделю</small></div><div><b>' + wd + ' / ' + wt + '</b><small>Выполнено за неделю</small></div><div><b>+' + xpWeek + '</b><small>XP за привычки</small></div></div></div>' +
      '<div class="hab-grid"><section class="glass hab-main"><div class="hm-head"><h3>Мои привычки' + (hs.filter(function (h) { return !h.sys; }).length && hs.filter(function (h) { return !h.sys; }).every(function (h) { return habSt(h, t); }) ? ' <span class="allok-pill"><i>✓</i> всё отмечено</span>' : '') + '</h3><div class="hm-btns"><button class="lib-btn" data-action="hab-lib"><span class="lib-ic">' + ic('shelf') + '</span><span class="lib-t"><b>Библиотека</b><small>100 готовых привычек</small></span></button><button class="btn-primary" data-action="hab-add">＋ Своя привычка</button></div></div>' +
      '<div class="tabs sm">' + tabs + '</div><div class="hdays">' + header + '</div><div class="hlist">' + rows + '</div></section>' +
      '<section class="glass hab-an"><h3>Аналитика привычек <small>30 дней</small></h3>' + chartSvg({ id: 'ch-hab', pts: pts, labels: labels, ymax: 100, W: 520, H: 220 }) + '</section>' +
      '<section class="glass hab-ring"><h3>Полезные привычки</h3><div class="rr">' + ringSvg(good, 104) + '<p>Выполнено<br>за 30 дней</p></div></section>' +
      '<section class="glass hab-ring"><h3>Вредные привычки</h3><div class="rr">' + ringSvg(bad, 104) + '<p>Воздержался<br>за 30 дней</p></div></section>' +
      '<section class="glass hab-rep"><div class="rep-head"><h3>Детальный отчёт</h3><div class="day-nav"><button class="dn-b" data-action="hab-day" data-n="-1" aria-label="Назад">' + ic('chevL') + '</button>' +
      '<button class="dn-pill" data-action="hab-pick"><span class="dn-ic">' + ic('cal') + '</span><span class="dn-t"><b>' + esc(fmtShort(rd)) + '</b><small>' + (rd === t ? 'сегодня' : rd === addDays(t, -1) ? 'вчера' : 'нажми, чтобы выбрать') + '</small></span></button><button class="dn-b" data-action="hab-day" data-n="1" aria-label="Вперёд"' + (rd >= t ? ' disabled' : '') + '>' + ic('chevR') + '</button></div></div>' +
      '<div class="rep-sum"><b>' + okL.length + ' из ' + act.length + '</b> привычек выполнено — ' + esc(fmtLong(rd)) + '</div>' +
      '<div class="rep-cols"><div><h5>Выполнено</h5><ul>' + (okL.map(function (h) { return li(h, true); }).join('') || '<li class="none">—</li>') + '</ul></div>' +
      '<div><h5>Не выполнено</h5><ul>' + (noL.map(function (h) { return li(h, false); }).join('') || '<li class="none">—</li>') + '</ul></div></div></section></div>';
  }

  /* ---------- вид: КПД ---------- */
  var CATS = [['t', 'Ежедневник', 'cal'], ['p', 'Проекты', 'folder'], ['h', 'Привычки', 'check']];
  function kpdSeries() {
    var dd = daily(), t = today(), N = UI.kpdRange, idxs = [], step = N > 90 ? 7 : (N > 30 ? 3 : 1);
    for (var back = N - 1; back >= 0; back -= step) idxs.push(back);
    if (idxs[idxs.length - 1] !== 0) idxs.push(0);
    var keys = CATS.filter(function (c) { return UI.kpdCats[c[0]]; }).map(function (c) { return c[0]; });
    var pts = [], labels = [], mx = 0;
    idxs.forEach(function (b) {
      var d = addDays(t, -b), i = diffDays(d, dd.start), v = 0;
      if (i >= 0) keys.forEach(function (k) { v += contrib(dd, k, i, N); });
      pts.push(v); labels.push(fmtDM(d)); if (v > mx) mx = v;
    });
    return { pts: pts, labels: labels, ymax: niceMax(mx) };
  }
  function kpdNow() {
    var dd = daily(), last = dd.days.length - 1, v = 0;
    CATS.forEach(function (c) { if (UI.kpdCats[c[0]]) v += contrib(dd, c[0], last, UI.kpdRange); });
    return v;
  }
  function capsLevel(n) {
    return n <= 14 ? 'Лёгкий режим' : n <= 30 ? 'Средне — рекомендуется (около 20)' : n <= 60 ? 'Тяжело (около 40)' : n <= 80 ? 'Очень напряжённо' : 'Очень тяжело — почти нереально';
  }
  function capsCalc() {
    var o = capsRead(), n = 0, k;
    for (k in o) n += o[k];
    var t = $('#cap-total'), l = $('#cap-level');
    if (t) t.textContent = n + ' = 100%';
    if (l) { l.textContent = capsLevel(n); l.className = n <= 30 ? 'ok' : n <= 80 ? 'hard' : 'x'; }
  }
  function capsRead() {
    var o = {};
    $$('#modal [data-cap]').forEach(function (i) { var v = Math.round(+i.value); o[i.getAttribute('data-cap')] = Math.max(1, Math.min(40, isNaN(v) ? 1 : v)); });
    return o;
  }
  function capsModal() {
    var rows = CATS.map(function (c) {
      return '<label class="cap-row"><span class="cap-ic">' + ic(c[2]) + '</span><b>' + c[1] + '</b><input type="number" min="1" max="40" step="1" data-cap="' + c[0] + '" value="' + CAPS[c[0]] + '"></label>';
    }).join('');
    openModal('<h3>Нагрузка на день</h3><div class="cap-list">' + rows + '</div>' +
      '<div class="cap-sum"><span>Всего в день: <b id="cap-total"></b></span><em id="cap-level"></em></div>' +
      '<div class="modal-actions"><button class="btn-soft" data-action="caps-reset">По умолчанию</button><button class="btn-soft" data-action="modal-close">Отмена</button><button class="btn-primary" data-action="caps-save">Сохранить</button></div>');
    capsCalc();
  }
  /* шкала рангов: заполнение по всем рангам, тултип при наведении */
  function rankHtml(rk, tt) {
    var n = RANKS.length - 1, idx = RANKS.indexOf(rk.cur), pos = rk.next ? (idx + rk.prog) / n * 100 : 100;
    var tip = rk.next ? tt.xp + ' / ' + rk.next.xp + ' XP до ранга ' + rk.next.name : 'Максимальный ранг · ' + tt.xp + ' XP';
    return '<section class="glass rank"><small>Текущий ранг</small><h2>' + esc(rk.cur.name) + '</h2>' +
      '<p>' + (rk.next ? 'До ранга <em class="stg">' + esc(rk.next.name) + '</em> осталось ' + (rk.next.xp - tt.xp) + ' XP' : 'Максимальный ранг достигнут') + '</p>' +
      '<div class="xscale" data-tip="' + esc(tip) + '"><div class="xtrack"><i style="--w:' + pos.toFixed(1) + '%"></i></div>' +
      RANKS.map(function (r, i) {
        return '<span class="xnode' + (i <= idx ? ' got' : '') + (i === idx ? ' show' : '') + (i === 0 ? ' first' : i === n ? ' last' : '') + '" title="' + esc(r.name) + ' · ' + r.xp + ' XP" style="left:' + (i / n * 100) + '%"><b></b><small>' + esc(r.name) + '</small></span>';
      }).join('') + '</div></section>';
  }
  function xpHtml(tt) {
    return '<section class="glass xp"><span class="k-ic">' + ic('trophy') + '</span><div class="xp-main"><small>Общий опыт</small><b>' + tt.xp + ' <em>XP</em></b></div>' +
      '<span class="xp-badge">+' + xpToday() + ' XP сегодня</span></section>';
  }
  function viewKpd() {
    var tt = totals(), rk = rankInfo(tt.xp), si = streakInfo(), dd = daily(), last = dd.days.length - 1;
    var st = dayStats(today()), total = yearKpd(), ser = kpdSeries();
    var chk = CATS.map(function (c) {
      return '<button class="cbx ' + (UI.kpdCats[c[0]] ? 'on' : '') + '" data-action="kpd-cat" data-k="' + c[0] + '"><i>' + (UI.kpdCats[c[0]] ? ic('tick') : '') + '</i>' + c[1] + '</button>';
    }).join('');
    var ranges = [[7, '7д'], [30, '30д'], [90, '90д'], [365, 'Год']].map(function (r) {
      return '<button class="tab sm ' + (UI.kpdRange === r[0] ? 'on' : '') + '" data-action="kpd-range" data-r="' + r[0] + '">' + r[1] + '</button>';
    }).join('');
    var brk = CATS.map(function (c) {
      var k = c[0], cv = contrib(dd, k, last, UI.kpdRange), fill = Math.min(100, cv * 5);
      return '<div class="b-row"><span class="b-ic">' + ic(c[2]) + '</span><div class="b-main"><div class="b-top"><b>' + c[1] + '</b><em>до ' + CAPS[k] + ' в день</em>' +
        '<span class="b-today">сегодня ' + st[k] + ' / ' + CAPS[k] + '</span></div><div class="progress big"><i style="width:' + fill + '%"></i></div></div>' +
        '<div class="b-val"><b>' + fmtPct(fill) + '%</b><small>+' + fmtPct(cv) + '% к КПД</small></div></div>';
    }).join('');
    var formula = CATS.map(function (c) { return '<span>' + c[1].replace(' с собой', '') + ' <b>' + CAPS[c[0]] + '</b></span>'; }).join('');
    return '<div class="page-head"><span class="page-ico">' + ic('bars') + '</span><div><h1 class="title">Статистика КПД</h1><p class="sub2">Твой прогресс. Вся картина в одном месте.</p></div></div>' +
      '<div class="kpd-grid' + (UI.fresh ? ' fresh' : '') + '">' + rankHtml(rk, tt) + xpHtml(tt) +
      '<section class="glass dyn"><div class="dyn-head"><div><h3>Динамика КПД</h3><div class="dyn-now">Сейчас: <b id="kpd-now">' + fmtPct(kpdNow()) + '%</b></div></div><div class="tabs sm">' + ranges + '</div></div>' +
      '<div class="cbxs">' + chk + '</div>' +
      chartSvg({ id: 'ch-kpd', pts: ser.pts, labels: ser.labels, ymax: ser.ymax, W: 640, H: 215 }) + '</section>' +
      '<section class="glass brk"><div class="brk-head"><h3>Разбивка по категориям</h3><span>Общий КПД за период: <b>' + fmtPct(kpdNow()) + '%</b></span><button class="btn-soft sm" data-action="caps-edit">Настроить нагрузку</button></div>' +
      '<div class="formula"><div class="f-top"><b>Формула дня</b><span>3 категории = 3 очка = 100%</span><small class="f-lvl">' + capsLevel(DAY_MAX) + '</small><em>Сегодня: ' + st.total + ' из ' + DAY_MAX + ' · ' + fmtPct(st.pct) + '%</em></div><div class="f-chips">' + formula + '</div></div>' +
      '<div class="b-list">' + brk + '</div></section>' +
      '<section class="glass keys"><h3>Ключевая статистика</h3><div class="key-row">' +
      '<div class="key"><span class="k-ic fire">' + FLAME('mini') + '</span><div><b>' + si.streak + '</b><small>дней серии</small></div></div>' +
      '<div class="key"><span class="k-ic">' + ic('check') + '</span><div><b>' + tt.count + '</b><small>выполненных действий</small></div></div></div></section>' +
      '</div>';
  }
  function kpdUpdateChart() {
    var s = kpdSeries();
    chartPatch({ id: 'ch-kpd', pts: s.pts, ymax: s.ymax, W: 760, H: 290 });
    var n = $('#kpd-now'); if (n) n.textContent = fmtPct(kpdNow()) + '%';
  }

  /* ---------- вид: Разговоры с собой ---------- */
  function cap1(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function viewNotes() {
    if (!UI.noteMonth) { var n = parse(UI.noteDate); UI.noteMonth = [n.getFullYear(), n.getMonth()]; }
    var cnt = {};
    S.notes.forEach(function (x) { cnt[x.date] = (cnt[x.date] || 0) + 1; });
    var t = today();
    var cal = calHtml(UI.noteMonth[0], UI.noteMonth[1], function (s) {
      var c = [], k = cnt[s] || 0;
      if (k) c.push(k >= 4 ? 'heat3' : k >= 2 ? 'heat2' : 'heat1');
      if (s === t) c.push('today');
      if (s === UI.noteDate) c.push('sel');
      return { cls: c.join(' '), attr: 'data-action="note-day" data-date="' + s + '"' };
    }, 'ncal');
    var recent = Object.keys(cnt).sort().reverse().slice(0, 5).map(function (d) {
      return '<button class="dl ' + (d === UI.noteDate ? 'on' : '') + '" data-action="note-day" data-date="' + d + '"><span>' + fmtLong(d) + '</span><em>' + cnt[d] + '</em></button>';
    }).join('') || '<div class="empty sm">Записей пока нет</div>';
    var entries = S.notes.filter(function (x) { return x.date === UI.noteDate; }).sort(function (a, b) { return (a.at || 0) - (b.at || 0) || (a.time < b.time ? -1 : 1); });
    var editing = entries.filter(function (x) { return x.id === UI.noteEditId; })[0];
    var isT = UI.noteDate === t;
    var el = entries.length ? entries.map(function (x) {
      return '<article class="entry2"><div class="e2-top"><span>' + esc(x.time || '') + '</span>' + (!isT ? '' : '<div class="acts"><button class="ico-btn sm" data-action="note-edit" data-id="' + x.id + '" title="Редактировать">' + ic('pencil') + '</button>' +
        '<button class="ico-btn sm" data-action="note-del" data-id="' + x.id + '" title="Удалить">' + ic('trash') + '</button></div>') + '</div><p>' + esc(x.text) + '</p></article>';
    }).join('') : '<div class="nm-empty"><div class="ne-ico">' + ic('chat') + '</div><b>В этот день записей нет</b><span>' + (isT ? 'Напиши что-нибудь для себя — мысль, итог дня, план.' : 'Прошлые дни только для чтения.') + '</span></div>';
    var d = parse(UI.noteDate), k = entries.length;
    return '<div class="notes2"><aside class="glass nside"><div class="ns-head"><h3>Дневник</h3><button class="btn-soft sm" data-action="note-today">Сегодня</button></div>' +
      '<div class="ns-stats"><div><b>' + S.notes.length + '</b><small>' + plural(S.notes.length, ['запись', 'записи', 'записей']) + '</small></div><div><b>' + Object.keys(cnt).length + '</b><small>' + plural(Object.keys(cnt).length, ['день', 'дня', 'дней']) + '</small></div></div>' +
      talkCard() + cal +
      '<h5>Последние дни</h5><div class="dlist">' + recent + '</div></aside>' +
      '<section class="glass nmain ns-' + (S.settings.nstyle || 'plain') + '"><div class="nm-head"><div><h1 class="nm-title">' + fmtLong(UI.noteDate) + '</h1><div class="nm-sub">' + cap1(WD_FULL[d.getDay()]) + (UI.noteDate === t ? ' · сегодня' : '') + '</div></div>' +
      '<span class="nm-count">' + k + ' ' + plural(k, ['запись', 'записи', 'записей']) + '</span></div>' +
      '<div class="nm-list">' + el + '</div>' +
      (!isT ? '<div class="ro-note">Прошлые дни только для чтения — писать можно только сегодня.</div>' : '<div class="composer"><label>' + (editing ? 'Редактирование записи' : 'Новая запись') + '</label><textarea id="note-text" rows="3" maxlength="5000" placeholder="О чём ты думаешь сегодня?">' + esc(editing ? editing.text : '') + '</textarea>' +
      '<div class="cmp-foot"><span class="cmp-hint">Enter — сохранить · Shift+Enter — новая строка</span><div class="ed-act">' + (editing ? '<button class="btn-soft sm" data-action="note-cancel">Отмена</button>' : '') + '<button class="btn-primary" data-action="note-save">Сохранить запись</button></div></div></div>') + '</section></div>';
  }

  /* ---------- вид: Настройки ---------- */
  var SKINS = [['violet', 'Фиолетовый', '#9a7bff'], ['blue', 'Синий', '#4d8dff'], ['cyan', 'Голубой', '#4fc8ff'], ['pink', 'Розовый', '#ff7bc8']];
  var LOOK_IDLE = ['#ffffff', '#9aa3d6', '#5b6cff', '#2fc4ff', '#ff5fb0', '#ffb347', '#6f7685'];
  var LOOK_ACC = ['#5b6cff', '#8a5cff', '#3f9bff', '#2fc4ff', '#ff5fb0', '#ff8a3d', '#ff5470'];
  var LOOK_TXT = ['#eaedff', '#ffffff', '#bcd2ff', '#ffe9b5', '#ffd0f0'];
  var LOOK_TXT_L = ['#1b2040', '#000000', '#2b3a8c', '#4a2a7a', '#6a2a3a'];   // цвета надписей для светлого фона
  var LOOK_BG = ['#0a1038', '#0b0b1f', '#121038', '#08162e', '#1a0a2e', '#101114'];
  var LOOK_GRAD = ['#8fa2ff', '#5be0ff', '#ffb347', '#ff8bd0', '#ffe066', '#ffffff'];
  var LOOK_DEF = { textOpacity: 100, textGlow: 0, textGrad: false, textGradA: '#8fa2ff', textGradB: '#e0a8ff' };
  function swatches(key, list, cur) {
    return '<div class="sw-row">' + list.map(function (c) {
      return '<button class="sw ' + (cur === c ? 'on' : '') + '" style="background:' + c + '" data-action="look-set" data-k="' + key + '" data-v="' + c + '"></button>';
    }).join('') + '<label class="sw custom" title="Свой цвет"><input type="color" data-look="' + key + '" value="' + (cur || list[0]) + '"><span>+</span></label></div>';
  }
  function segRow(title, sub, key, opts) {
    var cur = (S.settings[key] == null ? opts[0][0] : S.settings[key]);
    return '<div class="look-row"><div class="lk-l"><b>' + title + '</b><small>' + sub + '</small></div><div class="seg">' + opts.map(function (o) {
      return '<button class="seg-b ' + (cur === o[0] ? 'on' : '') + '" data-action="set-s" data-k="' + key + '" data-s="' + o[0] + '">' + o[1] + '</button>';
    }).join('') + '</div></div>';
  }
  function dotRow(title, sub, key, map) {
    var cur = S.settings[key];
    return '<div class="look-row"><div class="lk-l"><b>' + title + '</b><small>' + sub + '</small></div><div class="dots">' + Object.keys(map).map(function (k) {
      var c = map[k], bg = Array.isArray(c) ? 'linear-gradient(135deg,' + c[0] + ',' + c[1] + ',' + c[2] + ')' : c;
      return '<button class="dot ' + (cur === k ? 'on' : '') + '" style="background:' + bg + '" data-action="set-s" data-k="' + key + '" data-s="' + k + '"></button>';
    }).join('') + '</div></div>';
  }
  function modelModal() {
    var mine = S.models.map(function (m) {
      return '<div class="mdl"><div class="mdl-pic"><img src="' + m.data + '" alt=""></div><span>' + esc(m.name) + '</span>' +
        '<button class="ico-btn sm mdl-x" data-action="model-del" data-m="' + m.id + '" title="Удалить">' + ic('trash') + '</button></div>';
    }).join('') || '<div class="empty sm">Своих моделей пока нет</div>';
    function ovGrid(list) { return list.map(function (k) { return '<div class="mdl" data-action="ov-add" data-m="' + k + '"><div class="mdl-pic">' + modelInner(k) + '</div><span>＋ ' + (MODEL_NAMES[k] || (byId(S.models, k) || {}).name || '') + '</span></div>'; }).join(''); }
    var allKeys = Object.keys(MODELS).concat(S.models.map(function (m) { return m.id; }));
    openModal('<h3>Модельки</h3><h5>Ваши модельки</h5><div class="mdl-grid">' + mine + '</div>' +
      '<h5>Наложить на экран (можно несколько, двигать, крутить, менять размер)</h5><div class="mdl-grid">' + ovGrid(allKeys) + '</div>' +
      '<button class="btn-soft" data-action="model-add">Добавить модельку</button>' +
      '<div class="mdl-help"><b>Требования к своей модельке</b>PNG, WebP или SVG с прозрачным фоном, квадрат (рекомендуем 512×512, минимум 128×128, до 2 МБ). Объект по центру с небольшим полем со всех сторон. Изображение автоматически приводится к 256×256 и стабилизируется — без искажений пропорций. Добавлять и менять модельки можно только в Ежедневнике.</div>' +
      '<div class="modal-actions"><button class="btn-soft" data-action="modal-close">Закрыть</button></div>', true);
  }
  function taRead() {
    var T = UI.ta; if (!T) return;
    var i = $('#ta-text'); if (i) T.text = i.value;
    var a = $('#ta-at'); if (a) T.at = a.value;
    var e = $('#ta-ev'); if (e) T.ev = Math.max(1, Math.min(72, +e.value || 1));
    var n = $('#ta-note'); if (n) T.note = n.value;
  }
  function clockCol(u, v) {
    return '<div class="tm-col"><button type="button" class="ico-btn" data-action="ta-hm" data-u="' + u + '" data-d="1" aria-label="Больше">' + ic('plus') + '</button><b>' + v + '</b><button type="button" class="ico-btn" data-action="ta-hm" data-u="' + u + '" data-d="-1" aria-label="Меньше">' + ic('minus') + '</button></div>';
  }
  function taskModal() {
    var T = UI.ta; T.cx = true; T.tm = T.tm || 'none';
    var oldCard = $('#modal .modal-card'), keep = oldCard ? oldCard.scrollTop : 0;
    var n = T.subs.length, lvl = n >= 10 ? 'hard' : n > 5 ? 'mid' : 'easy';
    function chk(act, on, label, sub) { return '<button type="button" class="ta-chk ' + (on ? 'on' : '') + '" data-action="' + act + '"><i>' + (on ? ic('tick') : '') + '</i><span><b>' + label + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span></button>'; }
    function tmCard(v, ico, t, s) { return '<button type="button" class="tm-card' + (T.tm === v ? ' on' : '') + '" data-action="ta-tm" data-s="' + v + '">' + ico + '<b>' + t + '</b><small>' + s + '</small></button>'; }
    var tmRow = '<div class="tm-cards">' + tmCard('none', '<svg class="di" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M7 7l10 10"/></svg>', 'Без времени', 'в любой момент дня') + tmCard('at', DI.at, 'Точное время', 'напомню в нужную минуту') + tmCard('every', DI.ev, 'Раз в N часов', 'снова и снова, с отсчётом') + '</div>' +
      (T.tm === 'at' ? '<div class="tm-body"><div class="tm-clock">' + clockCol('h', (T.at || '09:00').slice(0, 2)) + '<i>:</i>' + clockCol('m', (T.at || '09:00').slice(3, 5)) + '</div><div class="tm-q">' + ['07:00', '09:00', '12:00', '15:00', '18:00', '21:00'].map(function (x) { return '<button type="button" class="chip-t sm' + (T.at === x ? ' on' : '') + '" data-action="ta-at-q" data-v="' + x + '">' + x + '</button>'; }).join('') + '</div></div>' : '') +
      (T.tm === 'every' ? '<div class="tm-body"><div class="tm-step"><button type="button" class="ico-btn" data-action="ta-ev-q" data-d="-1" aria-label="Меньше">' + ic('minus') + '</button><label class="tm-ev"><input id="ta-ev" type="number" min="1" max="72" value="' + (T.ev || 4) + '"><span>' + plural(T.ev || 4, ['час', 'часа', 'часов']) + '</span></label><button type="button" class="ico-btn" data-action="ta-ev-q" data-d="1" aria-label="Больше">' + ic('plus') + '</button></div><div class="tm-q">' + [1, 2, 3, 4, 6, 8, 12, 24].map(function (x) { return '<button type="button" class="chip-t sm' + ((T.ev || 4) === x ? ' on' : '') + '" data-action="ta-ev-q" data-v="' + x + '">' + x + ' ч</button>'; }).join('') + '</div></div>' : '');
    openModal('<h3>' + (T.id ? 'Изменить действие' : 'Новое действие') + '</h3>' +
      '<div class="fld"><span>1. Название</span><input id="ta-text" maxlength="120" value="' + esc(T.text) + '" placeholder="Что нужно сделать"></div>' +
      '<div class="fld"><span>2. Смайлик (необязательно)</span>' + emojiPicker(T.icon, T) + '</div>' +
      '<div class="fld"><span>3. Время</span>' + tmRow + '</div>' +
      '<div class="fld"><span>4. Примечание (необязательно)</span><textarea id="ta-note" maxlength="500" rows="2" placeholder="Важные условия, критерии, детали">' + esc(T.note || '') + '</textarea></div>' +
      '<div class="fld"><span>5. Поддействия (необязательно · 3 очка вместо 1)' + (n ? ' · ' + n : '') + '</span><div class="ta-subs">' + T.subs.map(function (s, i) {
        return '<div class="ta-sub"><em>' + (i + 1) + '</em><span>' + esc(s) + '</span><button type="button" class="chip-t sm ' + (T.subOpt && T.subOpt[i] ? 'on' : '') + '" data-action="ta-sub-opt" data-i="' + i + '" title="Необязательное поддействие">необяз.</button><button type="button" class="ico-btn sm" data-action="ta-sub-del" data-i="' + i + '">' + ic('trash') + '</button></div>'; }).join('') +
        '</div><div class="ta-add"><input id="ta-sub" maxlength="120" placeholder="Новое поддействие"><button type="button" class="btn-soft sm" data-action="ta-sub-add">Добавить</button></div>' +
        chk('ta-ind', T.ind, 'Индикатор сложности', 'До 5 поддействий — тёмно-зелёный, больше 5 — тёмно-оранжевый, 10 и больше — тёмно-красный') +
        (T.ind && n ? '<div class="ta-lvl"><i class="lvl ' + lvl + '"></i> Сейчас: ' + (lvl === 'hard' ? 'тяжёлое' : lvl === 'mid' ? 'среднее' : 'лёгкое') + '</div>' : '') + '</div>' +
      '<div class="fld">' + chk('ta-opt', T.opt, 'Необязательное действие', 'Не входит в счёт «N из M» на сегодня. Выполнишь — это плюс, нет — не страшно') + chk('ta-pin', T.pin, 'Закрепить', 'Будет появляться каждый день автоматически') + '</div>' +
      '<div class="modal-actions"><button class="btn-soft" data-action="modal-close">Отмена</button><button class="btn-primary" data-action="ta-save">Сохранить</button></div>', true);
    var nc = $('#modal .modal-card'); if (nc && keep) nc.scrollTop = keep;
  }
  function settingsAll() {
    return '<div class="page-head"><span class="page-ico">' + ic('gear') + '</span><div><h1 class="title">Настройки</h1></div></div>';
  }
  var TB_IC = {
    text: '<path d="M4 19l5-14 5 14M6 14h6M16 9h4M18 9v10"/>',
    flame: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z"/>',
    gfx: '<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5"/>',
    greet: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M8 10h8M8 14h5"/>',
    notes: '<path d="M5 4h11l3 3v13H5zM9 11h6M9 15h6M9 7.5h3"/>',
    bg: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4 4 3 3-2 4 3"/>'
  };
  var STY_TABS = [['text', 'text', 'Текст'], ['flame', 'flame', 'Огонёк'], ['gfx', 'gfx', 'Графика'], ['greet', 'greet', 'Ежедневник'], ['notes', 'notes', 'Заметки'], ['bg', 'bg', 'Фон']];
  var PADS = [['glass', 'Стекло', 'plain'], ['lined', 'Блокнот', 'notebook'], ['neon', 'Неон', 'neon'], ['kraft', 'Крафт', 'kraft'], ['grid', 'Клетка', 'grid'], ['parchment', 'Пергамент', 'parchment'], ['sticky', 'Стикер', 'sticky'], ['jelly', 'Мармелад', 'jelly'], ['terminal', 'Терминал', 'terminal'], ['sakura', 'Сакура', 'sakura'], ['aurora', 'Сияние', 'aurora'], ['chalk', 'Мел', 'chalk'], ['ink', 'Чернила', 'ink']];
  var NOTE_THEMES = [['plain', 'Стекло'], ['notebook', 'Тетрадь'], ['grid', 'Клетка'], ['kraft', 'Крафт'], ['parchment', 'Пергамент'], ['sticky', 'Стикер'], ['neon', 'Неон'], ['jelly', 'Мармелад'], ['terminal', 'Терминал'], ['sakura', 'Сакура'], ['aurora', 'Сияние'], ['chalk', 'Мел'], ['ink', 'Чернила']];
  var BG_THEMES = [['silk', 'Шёлк', 'linear-gradient(135deg,#1c2150,#4b3fa8 60%,#8f7bff)'], ['aurora', 'Северное сияние', 'linear-gradient(135deg,#06222b,#0f6b66 55%,#6a3fd1)'], ['ember', 'Закат', 'linear-gradient(135deg,#2a0f2e,#c2415b 60%,#ff9a62)'], ['ocean', 'Океан', 'linear-gradient(135deg,#031a3a,#0a5fa8 60%,#37c3d9)'], ['sakura', 'Сакура', 'linear-gradient(135deg,#3b1530,#c6578f 60%,#ffc2d9)'], ['dusk', 'Сумерки', 'linear-gradient(135deg,#14122e,#3c2f78 60%,#b07fd8)'], ['graphite', 'Графит', 'linear-gradient(135deg,#15171d,#2e323d 60%,#4b5162)'], ['void', 'Космос', 'radial-gradient(circle at 70% 30%,#2a1a5e,#05050f 70%)'], ['dark-matte', 'Тёмный матовый', '#1a1d29'], ['light-matte', 'Белый матовый', '#f1f3fb'], ['custom', 'Свой градиент', 'conic-gradient(#6f7dff,#c36bff,#ff7a9a,#ffd36b,#6f7dff)']];
  function lrow(title, right, cls) { return '<div class="look-row' + (cls ? ' ' + cls : '') + '"><div class="lk-l"><b>' + title + '</b></div>' + right + '</div>'; }
  function segOpts(key, opts, act, cur) {
    return '<div class="seg">' + opts.map(function (o) { return '<button class="seg-b ' + (cur === o[0] ? 'on' : '') + '" data-action="' + (act || 'set-s') + '" ' + (act ? '' : 'data-k="' + key + '" ') + 'data-s="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>';
  }
  function stylePane(tab) {
    var st = S.settings, L = st.look || {}, LD = Object.assign({}, LOOK_DEF, L), gfx = st.gfx || '3d', preset = st.bgPreset || 'custom', light = preset === 'light-matte', tb = L.textBright || 0, bgOp = L.bgOpacity == null ? 60 : L.bgOpacity, h = '';
    if (tab === 'text') {
      h += lrow('Размер интерфейса', '<div class="sz-grid">' + [['small', 'Маленький', 15], ['medium', 'Средний', 19], ['large', 'Крупный', 23]].map(function (x) {
        return '<button class="sz-card ' + ((st.size || 'medium') === x[0] ? 'on' : '') + '" data-action="set-size" data-s="' + x[0] + '"><b style="font-size:' + x[2] + 'px">Аа</b><small>' + x[1] + '</small></button>'; }).join('') + '</div>');
      h += lrow('Цвет надписей', '<div class="lk-r">' + swatches(light ? 'textL' : 'text', light ? LOOK_TXT_L : LOOK_TXT, light ? (L.textL || LOOK_TXT_L[0]) : (L.text || LOOK_TXT[0])) +
        '<div class="rng"><span>' + (light ? 'Затемнение' : 'Яркость') + '</span><input type="range" min="0" max="100" value="' + tb + '" data-look="textBright"><b class="rv">' + tb + '%</b></div></div>');
      h += lrow('Прозрачность текста', '<div class="lk-r"><div class="rng"><span>Непрозрачность</span><input type="range" min="30" max="100" value="' + LD.textOpacity + '" data-look="textOpacity"><b class="rv">' + LD.textOpacity + '%</b></div></div>');
      h += lrow('Свечение текста', '<div class="lk-r"><div class="rng"><span>Сила</span><input type="range" min="0" max="100" value="' + LD.textGlow + '" data-look="textGlow"><b class="rv">' + LD.textGlow + '%</b></div></div>');
      h += lrow('Перелив текста', '<div class="lk-r"><div class="set-row"><span class="muted">' + (LD.textGrad ? 'Включён' : 'Выключен') + '</span><button class="switch ' + (LD.textGrad ? 'on' : '') + '" data-action="look-tgrad"><i></i></button></div>' +
        (LD.textGrad ? swatches('textGradA', LOOK_GRAD, LD.textGradA) + swatches('textGradB', LOOK_GRAD, LD.textGradB) : '') + '</div>');
      h += lrow('Тень текста', '<div class="ts-grid">' + [['off', 'Без тени', 'none'], ['soft', 'Мягкая', '0 2px 4px rgba(0,0,20,.55)'], ['full', 'Объёмная', '0 1px 0 #10163e,0 2px 0 #0d1236,0 3px 0 #0a0e2c,0 8px 10px rgba(0,0,20,.6)']].map(function (x) {
        return '<button class="ts-card ' + ((st.tsh || 'soft') === x[0] ? 'on' : '') + '" data-action="set-tsh" data-s="' + x[0] + '"><b style="text-shadow:' + x[2] + '">Aa</b><span>' + x[1] + '</span></button>'; }).join('') + '</div>');
    } else if (tab === 'flame') {
      var fc = FL_COLS[st.flameCol] || FL_COLS.sun, sh = st.flame || '1', stN = streakInfo().streak;
      h += '<div class="fl-live"><div class="fl-cell big" data-fx="' + (st.flameFx || 'plain') + '">' + FLAMEX(sh, fc, 'pvb') + '</div><div class="fl-liv-t"><b>' + stN + '</b><span>' + plural(stN, ['день', 'дня', 'дней']) + ' подряд</span></div>' +
        '<div class="fl-days">' + [1, 1, 1, 1, 0, 0, 0].map(function (o, i) { return '<i class="' + (o ? 'on' : '') + '">' + (o ? FLAMEX(sh, fc, 'pvd' + i).replace('class="flame ', 'class="flame mini ') : '') + '</i>'; }).join('') + '</div></div>';
      h += '<div class="sty-sec"><h5>Форма</h5><div class="ns-grid">' + Object.keys(FL_PATHS).map(function (k) { return '<button class="ns-card ' + (sh === k ? 'on' : '') + '" data-action="set-s" data-k="flame" data-s="' + k + '"><div class="fl-cell">' + FLAMEX(k, fc, 'fs' + k) + '</div><span>' + FL_NAMES[k] + '</span></button>'; }).join('') + '</div></div>';
      h += '<div class="sty-sec"><h5>Цвет</h5><div class="ns-grid">' + Object.keys(FL_COLS).map(function (k) { return '<button class="ns-card ' + ((st.flameCol || 'sun') === k ? 'on' : '') + '" data-action="set-s" data-k="flameCol" data-s="' + k + '"><div class="fl-cell">' + FLAMEX(sh, FL_COLS[k], 'fc' + k) + '</div><span>' + FL_CNAMES[k] + '</span></button>'; }).join('') + '</div></div>';
      h += '<div class="sty-sec"><h5>Эффект</h5><div class="ns-grid">' + [['plain', 'Обычный'], ['glow', 'Свечение'], ['shimmer', 'Матовый перелив']].map(function (x) { return '<button class="ns-card ' + ((st.flameFx || 'plain') === x[0] ? 'on' : '') + '" data-action="set-s" data-k="flameFx" data-s="' + x[0] + '"><div class="fl-cell" data-fx="' + x[0] + '">' + FLAMEX(sh, fc, 'fe' + x[0]) + '</div><span>' + x[1] + '</span></button>'; }).join('') + '</div></div>';
      h += '<div class="sty-sec"><h5>Цвет выполненных дней</h5><div class="ns-grid">' + Object.keys(DONE_COLS).map(function (k) { return '<button class="ns-card ' + ((st.doneCol || 'white') === k ? 'on' : '') + '" data-action="set-s" data-k="doneCol" data-s="' + k + '"><div class="dn-pv">' + [1, 1, 0, 1, 1, 1, 0].map(function (o) { return '<i style="' + (o ? 'background:' + DONE_COLS[k] + ';border-color:transparent' : '') + '"></i>'; }).join('') + '</div><span>' + DONE_NAMES[k] + '</span></button>'; }).join('') + '</div></div>';
      return h;
    } else if (tab === 'gfx') {
      h += lrow('Оформление интерфейса', segOpts('', [['concept', 'Концепт'], ['classic', 'Классика']], 'set-ui', st.ui || 'concept'));
      h += lrow('Режим графики', segOpts('', [['3d', '3D'], ['2d', '2D']], 'set-gfx', gfx));
      var bl = st.blur === 'on' ? 'full' : (st.blur || 'off');
      h += lrow('Размытие стекла', '<div class="bl-grid">' + [['off', 'Выкл'], ['soft', 'Мягкое'], ['full', 'Полное']].map(function (x) {
        return '<button class="bl-card ' + (bl === x[0] ? 'on' : '') + '" data-action="set-s" data-k="blur" data-s="' + x[0] + '"><div class="bl-pv"><i></i><i></i><em data-l="' + x[0] + '">Aa</em></div><span>' + x[1] + '</span></button>'; }).join('') + '</div>');
      h += lrow('Цвет кнопок (нажатых, акцент)', swatches('accent', LOOK_ACC, L.accent));
      h += lrow('Цвет обычных кнопок и вкладок', swatches('idle', LOOK_IDLE, L.idle) + (L.idle ? '<button class="btn-soft sm" data-action="look-set" data-k="idle" data-v="">Сбросить</button>' : ''));
      h += '<div class="look-row"><div class="lk-l"><b>Сброс стилей</b></div><button class="btn-soft sm" data-action="look-reset">Сбросить</button></div>';
    } else if (tab === 'greet') {
      var curG = st.greet == null ? 'auto' : String(st.greet), curP = st.pad || 'glass', todayG = greeting();
      h += '<div class="sty-sec"><h5>Приветствие в Ежедневнике</h5><div class="gr-grid">' +
        '<button class="gr-card auto ' + (curG === 'auto' ? 'on' : '') + '" data-action="set-s" data-k="greet" data-s="auto"><em>Каждый день новое</em><b>' + todayG[0] + '</b><span>' + todayG[1].replace(/<br>/g, ' ') + '</span></button>' +
        GREETS.map(function (g, i) { return '<button class="gr-card ' + (curG === String(i) ? 'on' : '') + '" data-action="set-s" data-k="greet" data-s="' + i + '"><b>' + g[0] + '</b><span>' + g[1].replace(/<br>/g, ' ') + '</span></button>'; }).join('') + '</div></div>';
      h += '<div class="sty-sec"><h5>Оформление списка действий</h5><div class="ns-grid">' + PADS.map(function (t) {
        return '<button class="ns-card ' + (curP === t[0] ? 'on' : '') + '" data-action="set-s" data-k="pad" data-s="' + t[0] + '"><div class="ns-pv" data-nt="' + t[2] + '"><i></i><i></i><i></i></div><span>' + t[1] + '</span></button>'; }).join('') + '</div></div>';
    } else if (tab === 'notes') {
      var curN = st.nstyle || 'plain', curF = st.nfont || 'normal';
      h += '<div class="sty-sec"><h5>Тема заметок</h5>'; h += '<div class="ns-grid">' + NOTE_THEMES.map(function (t) { return '<button class="ns-card ' + (curN === t[0] ? 'on' : '') + '" data-action="set-s" data-k="nstyle" data-s="' + t[0] + '"><div class="ns-pv" data-nt="' + t[0] + '"><i></i><i></i><i></i></div><span>' + t[1] + '</span></button>'; }).join('') + '</div>';
      h += '</div><div class="sty-sec"><h5>Шрифт</h5><div class="ns-grid">' + [['normal', 'Обычный'], ['serif', 'Курсив'], ['hand', 'Рукописный'], ['mono', 'Печатный']].map(function (f) { return '<button class="ns-card ' + (curF === f[0] ? 'on' : '') + '" data-action="set-s" data-k="nfont" data-s="' + f[0] + '"><div class="nf-pv" data-nf="' + f[0] + '">Аа</div><span>' + f[1] + '</span></button>'; }).join('') + '</div></div>';
    } else {
      h += '<div class="sty-sec"><h5>Фон приложения</h5><div class="ns-grid">' + BG_THEMES.map(function (t) { return '<button class="ns-card ' + (preset === t[0] ? 'on' : '') + '" data-action="set-bgpreset" data-s="' + t[0] + '"><div class="bgp-pv" style="background:' + t[2] + '"></div><span>' + t[1] + '</span></button>'; }).join('') + '</div></div><div class="sty-sec"><h5>Оформление фона</h5><div class="sty-box">';
      if (preset === 'custom') h += lrow('Основной цвет фона', swatches('bg', LOOK_BG, L.bg));
      h += lrow('Фоновое изображение', '<div class="lk-r"><div class="bg-pick"><span class="bg-prev">' + (L.bgImage ? '<img src="' + L.bgImage + '" alt="">' : ic('photo')) + '</span><button class="btn-soft sm" data-action="bg-pick">Выбрать изображение</button>' +
        (L.bgImage ? '<button class="btn-soft sm" data-action="bg-edit">✥ Положение и размер</button><button class="btn-soft sm" data-action="bg-clear">Убрать</button>' : '') + '</div><div class="rng"><span>Прозрачность фона</span><input type="range" min="0" max="100" value="' + bgOp + '" data-look="bgOpacity"><b class="rv">' + bgOp + '%</b></div></div>');
      var fxo = fxOf();
      var FXC = [['waves', 'Волны', '<path d="M2 14c3-6 6-6 10 0s7 6 10 0M2 19c3-6 6-6 10 0s7 6 10 0" />'], ['rain', 'Дождь', '<path d="M8 5l-2 6M14 5l-2 6M20 5l-2 6M5 14l-2 6M11 14l-2 6M17 14l-2 6"/>'], ['storm', 'Гроза', '<path d="M13 3L5 14h6l-2 7 9-12h-6z"/>'], ['snow', 'Снег', '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/>']];
      h += lrow('Анимация фона', '<div class="fx-grid">' + FXC.map(function (x) { return '<button class="fx-card ' + (fxo[x[0]] ? 'on' : '') + '" data-action="fx-tog" data-k="' + x[0] + '"><svg viewBox="0 0 24 24" class="svg">' + x[2] + '</svg><span>' + x[1] + '</span><i class="fx-sw"></i></button>'; }).join('') + '</div>');
      if (fxo.waves) {
        var wc = L.waveCol || '#9a7bff';
        h += lrow('Цвет волн', '<div class="wheel-r"><label class="wheel" title="Выбрать любой цвет"><input type="color" data-look="waveCol" value="' + wc + '"><span style="--c:' + wc + '"></span></label><div class="skins">' + SKINS.map(function (s) {
          return '<button class="skin ' + (!L.waveCol && st.skin === s[0] ? 'on' : '') + '" data-action="set-skin" data-s="' + s[0] + '"><i style="background:' + s[2] + '"></i>' + s[1] + '</button>'; }).join('') + '</div>' + (L.waveCol ? '<button class="btn-soft sm" data-action="look-set" data-k="waveCol" data-v="">Сбросить</button>' : '') + '</div>');
      }
      var bgTail = true;
    }
    if (tab === 'bg') h += '</div></div>';
    else if (tab !== 'notes' && tab !== 'greet') h = '<div class="sty-sec"><div class="sty-box">' + h + '</div></div>';
    return h;
  }
  var stylePaneLazy = false;
  function stylesHtml() {
    var tab = UI.stylesTab || 'text';
    return '<div class="sty-head"><h3>Настройки стиля</h3><button class="btn-primary sm" data-action="modal-close">Готово</button></div>' +
      '<div class="sty"><nav class="sty-nav">' + STY_TABS.map(function (t) { return '<button class="sty-tab ' + (t[0] === tab ? 'on' : '') + '" data-action="sty-tab" data-t="' + t[0] + '"><svg class="tb-ic" viewBox="0 0 24 24">' + TB_IC[t[1]] + '</svg>' + t[2] + '</button>'; }).join('') +
      '</nav><div class="sty-body"' + (stylePaneLazy ? ' data-lazy="1"' : '') + '>' + (stylePaneLazy ? '' : stylePane(tab)) + '</div></div>';
  }
  function langName() { var cur = S.settings.lang || 'ru', l = (window.LO_LANG ? window.LO_LANG.list : [['ru', 'Русский']]).filter(function (x) { return x[0] === cur; })[0]; return l ? l[1] : 'Русский'; }
  function langModal() {
    var cur = S.settings.lang || 'ru';
    openModal('<h3>Язык</h3><input id="lang-q" class="lang-q" placeholder="Поиск" autocomplete="off"><div class="lang-list" id="lang-grid">' + (window.LO_LANG ? window.LO_LANG.list : []).map(function (l) {
      return '<button class="lang-b ' + (cur === l[0] ? 'on' : '') + '" data-action="set-lang" data-s="' + l[0] + '"><b>' + l[1] + '</b><small>' + (l[2] || '') + '</small><i class="lang-ck">' + (cur === l[0] ? '✓' : '') + '</i></button>'; }).join('') + '</div>');
  }
  function viewSettings() {
    return settingsAll() + '<div class="set-grid">' +
      '<section class="glass set wide2"><div class="set-row"><div><h3>Стили</h3></div><button class="btn-primary" data-action="styles-open">Открыть стили</button></div></section>' +
      '<section class="glass set"><button class="set-row lang-row" data-action="lang-open"><div><h3>Язык</h3></div><span class="lang-cur">' + esc(langName()) + '<i>›</i></span></button></section>' +
      '<section class="glass set"><div class="set-row"><div><h3>Уведомления</h3></div>' +
      '<button class="switch ' + (S.settings.notifications ? 'on' : '') + '" data-action="set-notif"><i></i></button></div></section>' +
      '<section class="glass set wide2"><div class="set-row"><div><h3>Синхронизация ПК ⇄ телефон</h3><p class="muted" id="cloud-state">' + esc(cloudLabel(true)) + '</p></div><div class="set-btns"><button class="btn-soft" data-action="cloud-cfg">Сервер</button>' + (cloudOn() ? '<button class="btn-primary" data-action="cloud-now">Синхронизировать</button>' : '') + '</div></div></section>' +
      '<section class="glass set wide2"><h3>Профиль</h3><div class="set-row"><div class="prof"><span class="avatar big">' + (S.profile.avatar ? '<img src="' + S.profile.avatar + '" alt="">' : '<span>' + esc((USER || '?').charAt(0).toUpperCase()) + '</span>') + '</span><b>' + esc(USER) + '</b></div>' +
      '<div class="set-btns"><button class="btn-soft" data-action="avatar-pick">Сменить аватарку</button><button class="btn-soft" data-action="logout">Выйти</button></div></div></section>' +
      '<section class="glass set wide2 danger-zone"><div class="set-row"><div><h3>Сброс прогресса</h3></div>' +
      '<button class="btn-danger" data-action="reset-all">Сбросить весь прогресс</button></div></section></div>';
  }
  function stylesModal() { UI.stylesOpen = true;
    if (window.__loBase !== undefined) {
      /* тяжёлое содержимое вкладки строим после старта анимации окна, чтобы открытие не проседало */
      var tab0 = UI.stylesTab || 'text', full = stylesHtml, body = '';
      stylePaneLazy = true; openModal(stylesHtml(), true); stylePaneLazy = false;
      var mc0 = $('#modal .modal-card'); if (mc0) { mc0.classList.add('xwide', 'sty-card'); mc0.classList.remove('glass'); }
      setTimeout(function () { requestAnimationFrame(function () { if (!UI.stylesOpen) return; var b = $('#modal .sty-body'); if (b && b.getAttribute('data-lazy')) { b.innerHTML = stylePane(tab0); b.removeAttribute('data-lazy'); enterAnim(b, { flat: true, dy: 10, dur: 320, gap: 30 }); } }); }, 230);
      return;
    }
    openModal(stylesHtml(), true); var mc = $('#modal .modal-card'); if (mc) { mc.classList.add('xwide', 'sty-card'); mc.classList.remove('glass'); } }
  function stylesRefresh() {
    var card = $('#modal .modal-card'); if (!card) return; var b = card.querySelector('.sty-body'), sc = b ? b.scrollTop : 0;
    var tmp = document.createElement('div'); tmp.innerHTML = stylesHtml(); morph(card, tmp, 0); b = card.querySelector('.sty-body'); if (b) b.scrollTop = sc;
  }
  function bgTf(L) { return 'translate(' + (L.bgX || 0) + '%,' + (L.bgY || 0) + '%) rotate(' + (L.bgRot || 0) + 'deg) scale(' + ((L.bgScale || 100) / 100) + ')'; }
  /* редактор положения фона: двигать / вращать / масштабировать на самом фоне */
  var BE = null;
  function bgEditStart() {
    var L = S.settings.look; if (!L.bgImage) return; closeModal();
    var ov = document.createElement('div'); ov.id = 'bg-edit';
    ov.innerHTML = '<div class="be-box" id="be-box"><span class="be-rs"></span><span class="be-rot"></span></div><div class="be-bar glass"><b>Фон</b><label class="be-op">Прозрачность <input type="range" min="0" max="100" id="be-op" value="' + (L.bgOpacity == null ? 60 : L.bgOpacity) + '"><i id="be-ov"></i></label><button class="btn-soft sm" data-action="bg-edit-reset">Сбросить</button><button class="btn-primary sm" data-action="bg-edit-done">Готово</button></div>';
    document.body.appendChild(ov); BE = { mode: null }; bgEditSync();
  }
  function bgEditSync() {
    var L = S.settings.look, bx = $('#be-box'); if (!bx) return; bx.style.transform = bgTf(L); var ov = $('#be-ov'); if (ov) ov.textContent = (L.bgOpacity == null ? 60 : L.bgOpacity) + '%';
  }
  function bgEditEnd() { var ov = $('#bg-edit'); if (ov) ov.remove(); BE = null; save(); stylesModal(); }
  document.addEventListener('pointerdown', function (e) {
    if (!BE || !e.target.closest('#be-box')) return; var L = S.settings.look, W = innerWidth, Hh = innerHeight, cx = W / 2 + (L.bgX || 0) / 100 * W, cy = Hh / 2 + (L.bgY || 0) / 100 * Hh;
    BE = { mode: e.target.closest('.be-rs') ? 'sc' : e.target.closest('.be-rot') ? 'rot' : 'mv', sx: e.clientX, sy: e.clientY, cx: cx, cy: cy, x0: L.bgX || 0, y0: L.bgY || 0, s0: L.bgScale || 100, r0: L.bgRot || 0, d0: Math.hypot(e.clientX - cx, e.clientY - cy) || 1, a0: Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI, W: W, H: Hh };
    e.preventDefault(); try { e.target.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
  });
  document.addEventListener('pointermove', function (e) {
    if (!BE || !BE.mode) return; var L = S.settings.look;
    if (BE.mode === 'mv') { L.bgX = +(BE.x0 + (e.clientX - BE.sx) / BE.W * 100).toFixed(2); L.bgY = +(BE.y0 + (e.clientY - BE.sy) / BE.H * 100).toFixed(2); }
    else if (BE.mode === 'sc') L.bgScale = Math.round(Math.max(30, Math.min(500, BE.s0 * Math.hypot(e.clientX - BE.cx, e.clientY - BE.cy) / BE.d0)));
    else { var a = Math.atan2(e.clientY - BE.cy, e.clientX - BE.cx) * 180 / Math.PI; L.bgRot = Math.round(BE.r0 + a - BE.a0); if (e.shiftKey) L.bgRot = Math.round(L.bgRot / 15) * 15; }
    var pic = $('#bg-img img'); if (pic) pic.style.transform = bgTf(L); bgEditSync();
  });
  document.addEventListener('pointerup', function () { if (BE && BE.mode) { BE.mode = null; save(); } });
  document.addEventListener('input', function (e) { if (e.target.id === 'be-op' && S) { S.settings.look.bgOpacity = +e.target.value; var im = $('#bg-img'); if (im) im.style.opacity = String(+e.target.value / 100); bgEditSync(); } });
  function applyLook() {
    var L = (S && S.settings && S.settings.look) || {}, st = document.body.style;
    function set(k, v) { if (v) st.setProperty(k, v); else st.removeProperty(k); }
    set('--idle', L.idle || ''); document.body.setAttribute('data-idle', L.idle ? '1' : '');
    if (L.accent) { set('--acc1', L.accent); set('--acc2', hueShift(L.accent, 32)); } else { set('--acc1', ''); set('--acc2', ''); }
    var preset = (S && S.settings.bgPreset) || 'custom', light = preset === 'light-matte', custom = preset === 'custom';
    var op = Math.max(30, Math.min(100, L.textOpacity == null ? 100 : L.textOpacity)) / 100;      // clamp 30–100
    var glow = Math.max(0, Math.min(100, L.textGlow || 0)), gpx = Math.round(glow * .3);
    var base = light ? (L.textL || '#1b2040') : (L.text || '#eaedff');
    var hasT = !!(light ? L.textL : L.text) || !!L.textBright, tc = mixc(base, light ? '#000000' : '#ffffff', (L.textBright || 0) / 100);
    var bg = light ? '#e9ecf3' : (custom ? (L.bg || '#0a1038') : '#14161b');
    var tOn = light || hasT || op < 1;
    set('--text', tOn ? rgba(tc, op) : '');
    set('--muted', tOn ? rgba(mixc(tc, bg, .36), op) : '');
    document.body.setAttribute('data-tcol', hasT ? '1' : '');
    set('--text-opacity', String(op));
    set('--text-glow', gpx ? gpx + 'px' : '');
    set('--tglow-col', gpx ? rgba(tc, .35 + glow / 200) : '');
    set('--tshadow', gpx ? '0 0 ' + gpx + 'px ' + rgba(tc, .35 + glow / 200) : '');
    set('--text-gradient-a', L.textGradA || '#8fa2ff');
    set('--text-gradient-b', L.textGradB || '#e0a8ff');
    document.body.setAttribute('data-tgrad', L.textGrad ? 'on' : 'off');
    set('--bgA', custom && L.bg ? mixc(L.bg, '#000000', .6) : '');
    set('--bgB', custom ? (L.bg || '') : '');
    set('--bgD', custom && L.bg ? mixc(L.bg, '#000000', .35) : '');
    set('--bgC', custom && L.bg ? mixc(L.bg, '#000000', .75) : '');
    var im = $('#bg-img');
    if (im) {
      var pic = im.firstChild;
      if (L.bgImage) { if (!pic) { pic = document.createElement('img'); pic.alt = ''; pic.decoding = 'async'; pic.draggable = false; im.appendChild(pic); } if (pic.getAttribute('data-s') !== String(L.bgImage.length)) { pic.src = L.bgImage; pic.setAttribute('data-s', String(L.bgImage.length)); } pic.style.transform = bgTf(L); }
      else if (pic) im.removeChild(pic);
      im.style.opacity = L.bgImage ? String((L.bgOpacity == null ? 60 : L.bgOpacity) / 100) : '0';
    }
    applyFx();
  }

  /* ---------- отрисовка ---------- */

  /* ---------- таймер «Разговоры с собой» ---------- */
  function talkSecs(d) { return (S.talk && S.talk[d]) || 0; }
  var IDLE_MS = 120000;                                     // нет активности 2 минуты — время не копится
  UI.lastAct = Date.now();
  function talkLive() { if (!UI.talkStart) return 0; var end = Math.min(Date.now(), (UI.lastAct || Date.now()) + IDLE_MS); return Math.max(0, Math.floor((end - UI.talkStart) / 1000)); }
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].concat([]).forEach(function (ev) { document.addEventListener(ev, function () { if (UI.talkStart && Date.now() - UI.lastAct > IDLE_MS) { talkCommit(); UI.talkStart = Date.now(); } UI.lastAct = Date.now(); }, true); });
  var mvT = 0; document.addEventListener('pointermove', function () { var n = Date.now(); if (n - mvT < 1500) return; mvT = n; if (UI.talkStart && n - UI.lastAct > IDLE_MS) { talkCommit(); UI.talkStart = n; } UI.lastAct = n; }, true);
  function talkCommit() {
    if (!UI.talkStart) return;
    var sec = talkLive(); if (sec < 1) return;
    var day = UI.talkDay || today(), before = talkSecs(day);
    S.talk[day] = before + sec;
    UI.talkStart = Date.now();
    var gain = Math.floor(S.talk[day] / (TALK_UNIT * 60)) - Math.floor(before / (TALK_UNIT * 60));
    save();
    if (gain > 0) gainToast('Время с собой: +' + TALK_UNIT * gain + ' мин', gain);
  }
  function fmtClock(s) { return pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60); }
  var HG_GLASS = 'M10 6H50V14C50 28 34 36 34 45C34 54 50 62 50 76V84H10V76C10 62 26 54 26 45C26 36 10 28 10 14Z';
  function talkCard() {
    var ticks = '';
    for (var i = 0; i < 60; i++) ticks += '<line class="' + (i % 5 ? 'm' : 'h') + '" x1="35" y1="' + (i % 5 ? 6.6 : 5.6) + '" x2="35" y2="' + (i % 5 ? 7.8 : 9.4) + '" transform="rotate(' + i * 6 + ' 35 35)"/>';
    return '<div class="talk glass-in"><div class="tk-top"><svg class="hg" viewBox="0 0 60 90"><defs><clipPath id="hgc"><path d="' + HG_GLASS + '"/></clipPath></defs>' +
      '<g clip-path="url(#hgc)"><rect id="hgT" class="sand" x="0" y="6" width="60" height="39"/><rect id="hgB" class="sand" x="0" y="84" width="60" height="0"/></g>' +
      '<line id="hgS" class="stream" x1="30" y1="45" x2="30" y2="84"/><path class="hg-glass" d="' + HG_GLASS + '"/><rect class="hg-cap" x="6" y="2" width="48" height="5" rx="2"/><rect class="hg-cap" x="6" y="83" width="48" height="5" rx="2"/></svg>' +
      '<div class="tk-mid"><div class="tk-label">⏱</div><div id="talk-clock" class="tk-clock">00:00:00</div><div id="talk-next" class="tk-next"></div></div>' +
      '<svg class="dial" viewBox="0 0 70 70"><defs><radialGradient id="dlg" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#ffffff" stop-opacity=".16"/><stop offset="1" stop-color="#ffffff" stop-opacity=".03"/></radialGradient></defs><circle class="dl-face" cx="35" cy="35" r="33"/><circle class="dl-trk" cx="35" cy="35" r="29.5"/><circle id="dl-p" class="dl-p" cx="35" cy="35" r="29.5" transform="rotate(-90 35 35)"/><g class="dl-tk">' + ticks + '</g><line id="dl-m" class="dl-m" x1="35" y1="37" x2="35" y2="17"/><line id="dl-s" class="dl-s" x1="35" y1="41" x2="35" y2="10"/><circle cx="35" cy="35" r="3" class="dl-c"/><circle cx="35" cy="35" r="1.1" class="dl-c2"/></svg></div>' +
      '<button id="talk-btn" class="btn-primary tk-btn" data-action="talk-toggle">Старт</button></div>';
  }
  function talkPaint() {
    var clk = $('#talk-clock'); if (!clk) return;
    var run = !!UI.talkStart, tot = talkSecs(UI.talkDay || today()) + (run ? talkLive() : 0);
    if (!run) tot = talkSecs(today());
    var cyc = TALK_UNIT * 60, p = (tot % cyc) / cyc;
    clk.textContent = fmtClock(tot);
    $('#talk-next').textContent = 'до +1 КПД: ' + pad(Math.floor((cyc - tot % cyc) / 60)) + ':' + pad((cyc - tot % cyc) % 60);
    $('#hgT').setAttribute('y', 6 + 39 * p); $('#hgT').setAttribute('height', 39 * (1 - p));
    $('#hgB').setAttribute('y', 84 - 39 * p); $('#hgB').setAttribute('height', 39 * p);
    var st = $('#hgS'); st.setAttribute('y2', 84 - 39 * p); st.style.opacity = run ? 1 : 0;
    $('#dl-p').style.strokeDashoffset = 185.4 * (1 - p);
    $('#dl-s').setAttribute('transform', 'rotate(' + (tot % 60) * 6 + ' 35 35)');
    $('#dl-m').setAttribute('transform', 'rotate(' + (tot % 3600) / 10 + ' 35 35)');
    var b = $('#talk-btn'); b.textContent = run ? 'Пауза' : 'Продолжить'; b.classList.toggle('run', run);
  }
  /* ---------- профиль ---------- */
  function bestStreak() {
    var keys = Object.keys(S.completed).concat(Object.keys(S.frozen)).sort(), best = 0, cur = 0, prev = null;
    keys.forEach(function (k, i) {
      if (i && keys[i - 1] === k) return;
      cur = (prev && diffDays(k, prev) === 1 ? cur : 0) + (S.completed[k] ? 1 : 0);
      if (cur > best) best = cur; prev = k;
    });
    return best;
  }
  function profStats() {
    var si = streakInfo(), tt = totals(), dd = daily(), rk = rankInfo(tt.xp), last = dd.days.length - 1;
    var avg = 0, bestDay = 0, n = Math.min(30, dd.days.length);
    ['t', 'm', 'n', 'p', 'h'].forEach(function (k) { avg += contrib(dd, k, last, 30); });
    dd.days.forEach(function (d) { if (d.pct > bestDay) bestDay = d.pct; });
    return { si: si, tt: tt, rk: rk, year: yearKpd(), today: dayStats(today()).pct, avg: avg, best: bestDay, bs: bestStreak(), dd: dd, last: last, done: Object.keys(S.completed).length };
  }
  function avatarHtml(cls) {
    return '<span class="avatar ' + (cls || '') + '">' + (S.profile.avatar ? '<img src="' + S.profile.avatar + '" alt="">' : '<span>' + esc((USER || '?').charAt(0).toUpperCase()) + '</span>') + '</span>';
  }
  var PPI = {
    cal: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>',
    flame: '<svg viewBox="0 0 24 24"><path d="M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z"/></svg>',
    trophy: '<svg viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M8 21h8M10 17h4"/></svg>',
    trend: '<svg viewBox="0 0 24 24"><path d="M3 17l6-6 4 4 8-9M15 6h6v6"/></svg>',
    bars: '<svg viewBox="0 0 24 24"><path d="M5 20V11M12 20V4M19 20v-7"/></svg>',
    ok: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/></svg>'
  };
  function fmtShortD(d) { var p = String(d).split('-'); return p.length === 3 ? p[2] + '.' + p[1] + '.' + p[0].slice(2) : d; }
  function profPopHtml() {
    var s = profStats(), R = function (k, v, i) { return '<div class="pp-t t-' + i + '"><i>' + PPI[i] + '</i><b>' + v + '</b><span>' + k + '</span></div>'; };
    return '<div class="pp-head">' + avatarHtml('big') + '<div class="pp-who"><b>' + esc(USER || '') + '</b><small>' + esc(s.rk.cur.name) + ' · ' + s.tt.xp + ' XP</small></div></div>' +
      '<div class="pp-rows">' + R('Регистрация', esc(fmtShortD(S.created || today())), 'cal') + R('Серия', s.si.streak + ' ' + plural(s.si.streak, ['день', 'дня', 'дней']), 'flame') + R('Макс. серия', s.bs + ' ' + plural(s.bs, ['день', 'дня', 'дней']), 'trophy') +
      R('КПД года', fmtPct(s.year) + '%', 'trend') + R('КПД 30 дней', fmtPct(s.avg) + '%', 'bars') + R('Дней завершено', s.done, 'ok') + '</div>' +
      '<div class="pp-btns"><button class="btn-primary" data-action="prof-view">Открыть профиль</button></div>';
  }
  function renderProf() { var p = $('#prof-pop'); p.innerHTML = profPopHtml(); p.classList.toggle('open', !!UI.profOpen); }
  function closeProf() { UI.profOpen = false; var p = $('#prof-pop'); if (p) p.classList.remove('open'); }
  /* витрина профиля: выбранные достижения и записи доски почёта */
  function showItems() {
    return (S.profile.show || []).map(function (k) {
      if (k.indexOf('a:') === 0) { var a = ACH_BY[k.slice(2)]; return a && S.ach && S.ach[a.id] ? { k: k, ic: a.ic, name: aName(a), sub: aDesc(a), kind: 'ach' } : null; }
      var h = byId(S.hall || [], k.slice(2)); return h ? { k: k, ic: '🏅', name: h.name, sub: (h.days || 0) + ' ' + plural(h.days || 0, ['день', 'дня', 'дней']), kind: 'hall' } : null;
    }).filter(Boolean);
  }
  function showHtml() {
    var it = showItems();
    return '<section class="glass pf-sec pf-show"><div class="pf-sh"><h3>Витрина профиля <small>' + it.length + ' / 6</small></h3><button class="btn-soft sm" data-action="show-open">＋ Добавить в профиль</button></div>' +
      (it.length ? '<div class="show-grid">' + it.map(function (x) { return '<div class="show-c ' + x.kind + '"><span class="sc-ic">' + x.ic + '</span><div><b>' + esc(x.name) + '</b><small>' + esc(x.sub) + '</small></div><button class="ico-btn sm" data-action="show-toggle" data-k="' + x.k + '" title="Убрать">' + ic('close') + '</button></div>'; }).join('') + '</div>' : '<div class="empty sm">Выбери достижения, которые увидят другие игроки в твоём профиле</div>') + '</section>';
  }
  function showModal() {
    var sel = S.profile.show || [], rows = [];
    Object.keys(S.ach || {}).forEach(function (id) { var a = ACH_BY[id]; if (a) rows.push({ k: 'a:' + id, ic: a.ic, name: aName(a), sub: aDesc(a), grp: 'Достижения' }); });
    (S.hall || []).forEach(function (h) { rows.push({ k: 'h:' + h.id, ic: '🏅', name: h.name, sub: 'Доска почёта · ' + (h.days || 0) + ' ' + plural(h.days || 0, ['день', 'дня', 'дней']), grp: 'Доска почёта' }); });
    openModal('<h3>Что показать в профиле</h3><div class="tl-hint">До 6 штук. Остальные увидишь в своих разделах.</div><div class="tl-list show-pick">' + (rows.length ? rows.map(function (x) {
      var on = sel.indexOf(x.k) >= 0;
      return '<button class="tl-row' + (on ? ' on' : '') + '" data-action="show-toggle" data-k="' + x.k + '" data-keep="1"><span class="tl-ic">' + x.ic + '</span><b>' + esc(x.name) + '</b><small>' + esc(x.sub) + '</small><i>' + (on ? '✓' : '＋') + '</i></button>';
    }).join('') : '<div class="empty">Пока нечего показывать: получи достижение или добавь запись на доску почёта.</div>') + '</div><div class="modal-actions"><button class="btn-primary" data-action="modal-close">Готово</button></div>', true);
  }
  function viewProfile() {
    var s = profStats(), t = totals(), ps = S.projects.length, tal = 0;
    Object.keys(S.talk || {}).forEach(function (d) { tal += S.talk[d]; });
    var names = { t: 'Ежедневник', m: 'Избранное', n: 'Заметки', p: 'Проекты', h: 'Привычки' };
    var bars = ['t', 'p', 'h'].map(function (k) {
      var v = contrib(s.dd, k, s.last), mx = 100 / 3;
      return '<div class="pf-bar"><span>' + names[k] + '</span><div class="pf-tr"><i style="width:' + Math.min(100, v / mx * 100) + '%"></i></div><b>' + fmtPct(v) + '%</b></div>';
    }).join('');
    function tile(v, l) { return '<div class="pf-tile glass"><b>' + v + '</b><small>' + l + '</small></div>'; }
    return '<div class="page-head"><span class="page-ico">' + ic('chat') + '</span><div><h1 class="title">Профиль</h1><p class="sub2">Вся твоя статистика в одном месте.</p></div></div>' +
      '<div class="pf-top glass">' + avatarHtml('huge') + '<div class="pf-who"><h2>' + esc(USER || '') + '</h2><div>' + esc(s.rk.cur.name) + ' · ' + t.xp + ' XP' + (s.rk.next ? ' · до <em class="stg">' + esc(s.rk.next.name) + '</em>: ' + (s.rk.next.xp - t.xp) + ' XP' : '') + '</div>' +
      '<div class="progress"><i style="width:' + Math.round(s.rk.prog * 100) + '%"></i></div></div><button class="btn-soft" data-action="avatar-pick">Сменить аватарку</button></div>' +
      '<div class="pf-grid">' + tile(s.si.streak, 'текущая серия') + tile(s.bs, 'лучшая серия') + tile(s.done, 'дней завершено') + tile(s.si.avail, 'заморозок доступно') +
      tile(fmtPct(s.year) + '%', 'КПД года') + tile(fmtPct(s.today) + '%', 'КПД сегодня') + tile(fmtPct(s.avg) + '%', 'КПД за 30 дней') + tile(fmtPct(s.best) + '%', 'лучший день') + '</div>' +
      showHtml() + '<section class="glass pf-sec"><h3>Вклад категорий в КПД года</h3>' + bars + '</section>' +
      '<div class="pf-grid">' + tile(t.tasksDone, 'задач выполнено') + tile(S.notes.length, 'записей') + tile(t.actionsDone, 'действий в проектах') + tile(S.notes.filter(function (n) { return n.liked; }).length, 'в избранном') +
      tile(S.habits.length, 'привычек') + tile(ps, 'проектов') + tile(Math.floor(tal / 3600) + ' ч ' + Math.floor(tal % 3600 / 60) + ' мин', 'время с собой') + '</div>';
  }
  /* ---------- пояснения внизу категорий ---------- */
  var CAT_NOTE = {
    today: ['Ежедневник', 'Действия на день. Простое действие даёт 1 очко, сложное (с поддействиями) — 3. Закрепи действие — и оно будет возвращаться каждый день.'],
    motiv: ['Заметки', 'Цитаты, цели и обещания себе. Лучшие можно закрепить или добавить в избранное; раз в день показывается «Цитата дня».'],
    notes: ['Заметки', 'Пиши, рисуй, отмечай важное. Заметки не влияют на КПД — это просто твоё место для мыслей. Заметку можно только дополнять — с отметкой даты.'],
    projects: ['Проекты', 'Большие цели, разбитые на маленькие действия. Закрывай действия — проект движется вперёд.'],
    habits: ['Привычки', 'Полезные отмечай, когда сделал. Вредные — когда удержался и не сделал.'],
    hall: ['Доска почёта', 'Твои личные победы: то, что ты довёл до конца дисциплиной. Добавляй выполненные действия Ежедневника — они закрываются навсегда.'],
    kpd: ['КПД', 'Итог всех категорий: насколько полно ты использовал свой день и год.'],
    profile: ['Профиль', 'Твоя общая статистика: серия, КПД и достижения.']
  };
  function catNote(v) { var c = CAT_NOTE[v]; return c ? '<div class="cat-note"><b>' + c[0] + '</b> — ' + c[1] + '</div>' : ''; }
  /* ---------- анимация фона: волны / снег / ничего ---------- */
  /* Дождь и снег рисуются один раз в «плитки», дальше их двигает только компоситор (CSS transform):
     без JS в каждом кадре, поэтому плавно на любой частоте экрана (60/120/165 Гц). */
  var fxCache = {}, fxCan = {};
  function fxTile(kind, T, n, light, seed) {
    var key = kind + T + (light ? 'L' : 'D') + seed; if (fxCache[key]) return fxCache[key];
    var c = document.createElement('canvas'); c.width = c.height = T; var g = c.getContext('2d'), r = seed; if (seed === 11 && kind === 'rain') g.globalAlpha = .65; if (seed === 9 && kind !== 'rain') g.globalAlpha = .7;
    function rnd() { r = (r * 16807) % 2147483647; return r / 2147483647; }
    if (kind === 'rain') {
      g.lineCap = 'round';
      for (var i = 0; i < n; i++) {
        var x = rnd() * T, y = rnd() * T, len = 16 + rnd() * 30, a = .22 + rnd() * .4;
        g.strokeStyle = light ? 'rgba(70,100,170,' + a + ')' : 'rgba(200,218,255,' + a + ')'; g.lineWidth = .8 + rnd() * 1;
        for (var ox = -T; ox <= T; ox += T) for (var oy = -T; oy <= T; oy += T) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox - len * .2, y + oy + len); g.stroke(); }
      }
    } else {
      for (var j = 0; j < n; j++) {
        var fx = rnd() * T, fy = rnd() * T, rr = 1 + rnd() * 2.8, al = .45 + rnd() * .45;
        g.fillStyle = light ? 'rgba(110,130,185,' + al + ')' : 'rgba(255,255,255,' + al + ')';
        for (var px = -T; px <= T; px += T) for (var py = -T; py <= T; py += T) { g.beginPath(); g.arc(fx + px, fy + py, rr, 0, 6.2832); g.fill(); }
      }
    }
    fxCan[key] = c;
    return (fxCache[key] = 'url(' + c.toDataURL('image/png') + ')');
  }
  function fxOf() {
    var st = (S && S.settings) || {}, f = st.fxs;
    if (!f) { var o = st.fx || 'waves'; f = { waves: o === 'waves', rain: o === 'rain', snow: o === 'snow', storm: false }; }
    return f;
  }
  function applyFx() {
    var f = fxOf(), b = document.body, light = b.getAttribute('data-bg') === 'light-matte';
    if (S) { if (f.rain) flag('rain'); if (f.snow) flag('snow'); }
    b.setAttribute('data-fw', f.waves ? '1' : ''); b.setAttribute('data-fr', f.rain ? '1' : ''); b.setAttribute('data-fsn', f.snow ? '1' : ''); b.setAttribute('data-ft', f.storm ? '1' : '');
    /* Большие слои дождя/снега раньше были фоном-картинкой: браузер растрит их в видеопамяти в полном разрешении экрана
       (десятки МБ на слой) — на телефоне это давало подвисания при скролле. Теперь это <canvas> пониженного разрешения:
       одна текстура в ~4 раза меньше, а двигает её по-прежнему только компоситор. */
    function tiles(id, kind, a, n1, n2, s1, s2, on) {
      var box = $(id); if (!box) return;
      if (!on) return;
      var k = Math.min(window.devicePixelRatio || 1, 1.5), f1 = box.querySelector('.f1'), f2 = box.querySelector('.f2');
      var key = kind + (light ? 'L' : 'D') + '|' + f1.offsetWidth + 'x' + f1.offsetHeight + '|' + k;
      if (box.getAttribute('data-k') === key) return;
      box.setAttribute('data-k', key);
      [[f1, a[0], n1, s1], [f2, a[1], n2, s2]].forEach(function (q) {
        var el = q[0], w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) { box.removeAttribute('data-k'); return; }
        fxTile(kind, q[1], q[2], light, q[3]);
        var tile = fxCan[kind + q[1] + (light ? 'L' : 'D') + q[3]], cv = el.querySelector('canvas');
        if (!cv) { cv = document.createElement('canvas'); el.appendChild(cv); }
        cv.width = Math.round(w * k); cv.height = Math.round(h * k);
        var g = cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingQuality = 'high';
        g.fillStyle = g.createPattern(tile, 'repeat'); g.fillRect(0, 0, w, h);
      });
    }
    tiles('#fx-r', 'rain', [256, 192], 7, 4, 7, 11, f.rain);
    tiles('#fx-s', 'snow', [512, 400], 36, 20, 5, 9, f.snow);
    var w = S && S.settings.look && S.settings.look.waveCol, st = document.body.style;
    if (w) { st.setProperty('--wave1', w); st.setProperty('--wave2', hueShift(w, 40)); } else { st.removeProperty('--wave1'); st.removeProperty('--wave2'); }
  }
  var fxRz; window.addEventListener('resize', function () { clearTimeout(fxRz); fxRz = setTimeout(function () { if (S) applyFx(); }, 350); });
  function talkSync() {
    var want = false;
    if (want && !UI.talkStart) { UI.talkStart = Date.now(); UI.talkDay = today(); }
    else if (!want && UI.talkStart) { talkCommit(); UI.talkStart = null; }
  }
  document.addEventListener('visibilitychange', function () { document.body.classList.toggle('paused', document.hidden); talkSync(); talkPaint(); });
  function nfmt(n) { return esc(fmtLong(n.date)) + (n.time ? ' · ' + n.time : ''); }
  function noteOpen(n) { return n.open === undefined ? !(n.draw || (n.text || '').length > 260 || (n.text || '').split('\n').length > 5) : n.open; }
  function noteCard(n) {
    var big = !!(n.draw || (n.text || '').length > 260 || (n.text || '').split('\n').length > 5), op = noteOpen(n);
    return '<article class="note3 ' + (op ? '' : 'collapsed ') + (n.bg && n.bg !== 'none' ? 'mbg-' + n.bg : '') + (n.pinned ? ' ispin' : '') + (n.liked ? ' isfav' : '') + '">' +
      '<div class="n3-head"><span class="n3-date">' + nfmt(n) + '</span><div class="n3-badges">' + (n.pinned ? '<span class="bdg pin">' + ic('pin') + '</span>' : '') + (n.liked ? '<span class="bdg heart">' + ic('heart') + '</span>' : '') + '</div>' +
      '<div class="n3-acts">' + (big ? '<button class="ico-btn sm" data-action="n3-toggle" data-id="' + n.id + '" title="' + (op ? 'Свернуть' : 'Развернуть') + '">' + (op ? '▴' : '▾') + '</button>' : '') + '<button class="ico-btn sm act pin ' + (n.pinned ? 'on' : '') + '" data-action="n3-pin" data-id="' + n.id + '" title="Закрепить">' + ic('pin') + '</button>' +
      '<button class="ico-btn sm act heart ' + (n.liked ? 'on' : '') + '" data-action="n3-like" data-id="' + n.id + '" title="В избранное">' + ic('heart') + '</button>' +
      '<button class="ico-btn sm" data-action="n3-edit" data-id="' + n.id + '" title="Редактировать">' + ic('pencil') + '</button>' + '<button class="ico-btn sm" data-action="n3-append" data-id="' + n.id + '" title="Дополнить">＋</button>' +
      '<button class="ico-btn sm" data-action="n3-del" data-id="' + n.id + '" title="Удалить">' + ic('trash') + '</button></div></div>' +
      (n.text ? '<p class="nt-txt">' + esc(n.text) + '</p>' : '') + (n.edited ? '<div class="n3-ed">изменено ' + esc(n.edited) + '</div>' : '') + (n.draw ? (op ? '<img class="n3-draw" data-action="n3-draw-edit" data-id="' + n.id + '" title="Нажми, чтобы дорисовать" src="' + n.draw + '" alt="" decoding="async" loading="lazy"><button class="n3-chip" data-action="n3-toggle" data-id="' + n.id + '">▴ Свернуть рисунок</button>' : '<button class="n3-chip" data-action="n3-toggle" data-id="' + n.id + '">🖼 рисунок · развернуть</button>') : '') + (n.author ? '<div class="n3-author">— ' + esc(n.author) + '</div>' : '') + '</article>';
  }
  var DRAW_COLS = ['#6a5cff', '#ff7bb8', '#ffd23f', '#6fd0ff', '#2b2b3a', '#ffffff'];
  function viewNotes3() {
    var f = UI.nFilter || 'all', all = S.notes.slice().sort(function (p, q) { var rp = p.pinned ? 0 : p.liked ? 1 : 2, rq = q.pinned ? 0 : q.liked ? 1 : 2; return rp - rq || (q.at || 0) - (p.at || 0); });
    var cnt = { all: all.length, pin: all.filter(function (n) { return n.pinned; }).length, fav: all.filter(function (n) { return n.liked; }).length };
    var list = all.filter(function (n) { return f === 'all' || (f === 'pin' && n.pinned) || (f === 'fav' && n.liked); });
    var tabs = [['all', 'Все'], ['pin', 'Закреплённые'], ['fav', 'Избранные']].map(function (x) { return '<button class="tab sm ' + (f === x[0] ? 'on' : '') + '" data-action="n3-filter" data-f="' + x[0] + '">' + x[1] + ' <em>' + cnt[x[0]] + '</em></button>'; }).join('');
    var feed = list.length ? list.map(noteCard).join('') : '<div class="nm-empty"><div class="ne-ico">' + ic('chat') + '</div><b>Здесь пока пусто</b><span>Напиши мысль, нарисуй что-нибудь или отметь заметку.</span></div>';
    var N = UI.n3 || (UI.n3 = Object.assign({ fav: false, pin: false, draw: false, color: DRAW_COLS[0], size: 6, drawn: false, brush: 'pencil', paper: 'dark', half: false, drawData: '', textDraft: '' }, S.draft || {}));
    return '<div class="notes3"><div class="n3-main"><div class="glass composer3' + (UI.n3full ? ' full' : '') + '" style="--n3z:' + (S.settings.n3z || 1) + '"><div class="n3-fh"><button class="btn-soft sm" data-action="n3-full-off">← Свернуть</button><b>Новая заметка</b><div class="n3-zm"><button type="button" class="ico-btn sm" data-action="n3-zoom" data-d="-1">A−</button><span id="n3z-v">' + Math.round((S.settings.n3z || 1) * 100) + '%</span><button type="button" class="ico-btn sm" data-action="n3-zoom" data-d="1">A+</button></div><button class="btn-primary sm" data-action="n3-save">Сохранить</button></div><textarea id="n3-text" rows="3" maxlength="20000" placeholder="О чём ты думаешь? Любой текст, мысль, цитата…">' + esc(N.textDraft || '') + '</textarea>' +
      (N.drawData ? '<div class="n3-prev"><img src="' + N.drawData + '" alt=""><div><button class="btn-soft sm" data-action="dr-open">Изменить рисунок</button><button class="btn-soft sm" data-action="dr-remove">Убрать</button></div></div>' : '') +
      '<div class="n3-foot"><button class="n3-act" data-action="n3-full-on">' + ic('full') + '<span>На весь экран</span></button><button class="n3-act ' + (N.drawData ? 'on' : '') + '" data-action="dr-open">' + ic('brush') + '<span>Рисунок</span></button><button class="n3-act ' + (N.fav ? 'on' : '') + '" data-action="n3-fav">' + ic('heart') + '<span>В избранное</span></button><button class="n3-act ' + (N.pin ? 'on' : '') + '" data-action="n3-pin-new">' + ic('pin') + '<span>Закрепить</span></button>' +
      '<button class="btn-primary" data-action="n3-save">Сохранить заметку</button></div></div>' +
      '<div class="n3-bar"><div class="tabs sm">' + tabs + '</div><div class="tabs sm"><button class="tab sm ic" data-action="n3-all" data-o="0">' + ic('fold') + '<span>Свернуть все</span></button><button class="tab sm ic" data-action="n3-all" data-o="1">' + ic('unfold') + '<span>Развернуть все</span></button></div></div><div class="n3-feed">' + feed + '</div></div>' +
      '<aside class="n3-side">' + '<div class="glass n3-stats"><div><b>' + S.notes.length + '</b><small>' + plural(S.notes.length, ['заметка', 'заметки', 'заметок']) + '</small></div><div><b>' + cnt.pin + '</b><small>закреплено</small></div><div><b>' + cnt.fav + '</b><small>в избранном</small></div></div></aside></div>';
  }
  /* полноэкранный редактор заметки */
  function noteEditor(o) {
    var old = $('#ned'); if (old) old.remove();
    var el = document.createElement('div'); el.id = 'ned'; el.className = 'ned';
    el.innerHTML = '<div class="ned-card"><div class="ned-bar"><button class="btn-soft sm" data-ned="x">← Назад</button><b>' + esc(o.title) + '</b><span class="ned-cnt"></span><button class="btn-primary sm" data-ned="ok">Сохранить</button></div><textarea class="ned-ta" maxlength="20000" placeholder="' + esc(o.ph || '') + '">' + esc(o.value || '') + '</textarea></div>';
    document.body.appendChild(el); document.body.classList.add('n3-fs');
    var ta = el.querySelector('textarea'), cnt = el.querySelector('.ned-cnt');
    function upd() { var w = (ta.value.trim().match(/\S+/g) || []).length; cnt.textContent = ta.value.length + ' / 20 000 · ' + w + ' сл.'; } upd(); ta.addEventListener('input', upd);
    function close() { el.classList.remove('in'); document.body.classList.remove('n3-fs'); setTimeout(function () { el.remove(); }, 300); }
    el.addEventListener('click', function (e) { var b = e.target.closest('[data-ned]'); if (!b) return; if (b.getAttribute('data-ned') === 'x') { close(); return; } if (o.onSave(ta.value) !== false) close(); });
    el.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { if (o.onSave(ta.value) !== false) close(); } });
    requestAnimationFrame(function () { el.classList.add('in'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); });
  }
  var VIEWS = { profile: viewProfile, today: viewToday, motiv: viewNotes3, notes: viewNotes3, projects: viewProjects, habits: viewHabits, kpd: viewKpd, ach: viewAch, hall: viewHall, settings: viewSettings };
  /* Блоки Ежедневника: если блок сжали, содержимое уменьшается целиком (текст, кнопки, подписи), а не обрезается */
  var layRO = null;
  function layFit(inn) {
    var sc = inn.firstElementChild; if (!sc || !sc.classList.contains('lb-sc')) return;
    var box = inn.parentNode, id = box.getAttribute('data-b');
    sc.style.cssText = '';
    if (id === 'tasks' || id === 'add' || id === 'int' || id === 'week') return;
    var aw = inn.clientWidth, ah = inn.clientHeight; if (!aw || !ah) return;
    sc.style.height = 'auto'; sc.classList.add('measure');
    var k = 1, need = sc.scrollHeight;
    for (var i = 0; i < 4 && need > ah + 1; i++) {
      k = Math.max(.45, Math.min(k, ah / need));
      sc.style.width = (aw / k) + 'px'; need = sc.scrollHeight * k;
      if (k <= .45) break;
    }
    sc.classList.remove('measure');
    if (k < 1) { sc.style.width = (aw / k) + 'px'; sc.style.height = (ah / k) + 'px'; sc.style.transform = 'scale(' + k + ')'; }
    else { sc.style.width = ''; sc.style.height = ''; }
  }
  function layFitAll() {
    if (UI.view !== 'today') return;
    var els = $$('.lb-in'); if (!els.length) return;
    els.forEach(layFit);
    if (window.ResizeObserver) {
      if (!layRO) layRO = new ResizeObserver(function (es) { es.forEach(function (e) { layFit(e.target); }); });
      layRO.disconnect(); els.forEach(function (el) { layRO.observe(el); });
    }
  }
  window.addEventListener('resize', function () { if (S) layFitAll(); });
  /* «умное» обновление: неизменные блоки остаются на месте (не мигают, не теряют прокрутку и введённый текст), заменяется только то, что реально поменялось */
  function morph(a, b, d) {
    var i, an, bn, x, y;
    if (d > 0) {
      var A = a.attributes, B = b.attributes;
      for (i = A.length - 1; i >= 0; i--) if (!b.hasAttribute(A[i].name)) a.removeAttribute(A[i].name);
      for (i = 0; i < B.length; i++) if (a.getAttribute(B[i].name) !== B[i].value) a.setAttribute(B[i].name, B[i].value);
    }
    var ac = a.childNodes, bc = b.childNodes;
    if (ac.length !== bc.length || d > 5) { a.innerHTML = b.innerHTML; return; }
    for (i = 0; i < bc.length; i++) {
      x = ac[i]; y = bc[i];
      if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) { a.replaceChild(y.cloneNode(true), x); continue; }
      if (y.nodeType === 3) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; continue; }
      if (y.nodeType !== 1) continue;
      if (x.outerHTML === y.outerHTML) continue;
      if (/^(INPUT|TEXTAREA|SELECT|CANVAS|IMG|SVG)$/i.test(y.nodeName) && y.nodeName.toLowerCase() !== 'svg') { a.replaceChild(y.cloneNode(true), x); continue; }
      if (y.nodeName.toLowerCase() === 'svg') { a.replaceChild(y.cloneNode(true), x); continue; }
      morph(x, y, d + 1);
    }
  }
  /* смена периода: анимируется только график — линия дорисовывается, заливка и точки проявляются */
  function chartIntro() {
    var svg = $('#view .chart'); if (!svg || !svg.animate) return;
    var E = 'cubic-bezier(.4,0,.2,1)';
    $$('.c-line, .c-glow', svg).forEach(function (p) { p.animate([{ strokeDasharray: '1', strokeDashoffset: 1 }, { strokeDasharray: '1', strokeDashoffset: 0 }], { duration: 750, easing: E, fill: 'backwards' }); });
    var a = $('.c-area', svg); if (a) a.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 650, delay: 250, easing: E, fill: 'backwards' });
    $$('.c-dot, .c-pulse, .c-tag', svg).forEach(function (d) { d.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 600, fill: 'backwards' }); });
  }
  function render() {
    autoDay();
    var v = $('#view');
    var sc = v.scrollTop;
    var SCR = ['.pcards', '.n3-feed', '.n3-side', '.task-list', '.hall-grid', '.ach-grid', '.hlist', '.alist', '.lb[data-b="tasks"] .lb-in', '.today-grid .tasks', '.lb[data-b="tasks"] .lb-sc'], keep = {};
    SCR.forEach(function (q) { var e = v.querySelector(q); if (e) keep[q] = e.scrollTop; });
    chartReg = [];
    var html;
    try { html = VIEWS[UI.view]() + catNote(UI.view); }
    catch (err) { if (window.console) console.error(err); html = '<div class="glass empty-err" style="padding:24px;text-align:center"><b>Не удалось показать раздел</b><p style="color:var(--muted)">Данные в порядке — попробуйте открыть другой раздел и вернуться.</p></div>'; }
    if (UI.lastView === UI.view && !UI.hard && v.firstChild) { var tmp = document.createElement('div'); tmp.innerHTML = html; morph(v, tmp, 0); }
    else v.innerHTML = html;
    UI.lastView = UI.view; UI.hard = false;
    v.scrollTop = sc;
    SCR.forEach(function (q) { var e = v.querySelector(q); if (e && keep[q] != null) e.scrollTop = keep[q]; });
    fitCharts();
    layFitAll();
    chartReg.forEach(attachHover);
    if (v.scrollTop !== sc) v.scrollTop = sc;
    UI.fresh = false;
    renderNav(); renderTop();
    if (UI.popOpen) renderPop();
    if (UI.profOpen) renderProf();
    talkSync(); talkPaint();
    if (UI.stylesOpen && $('#modal').classList.contains('open')) stylesRefresh();
  }
  /* Мягкая перерисовка после галочки: никакие анимации не переигрываются, играет только сама галочка */
  function optTick(el) {
    if (!el || !el.classList) return; var on = !el.classList.contains('on');
    el.classList.toggle('on', on); el.innerHTML = on ? ic('tick') : ''; el.classList.remove('pop');
    if (on) { void el.offsetWidth; el.classList.add('pop'); }
    var r = el.closest && el.closest('.row, .sub'); if (r) r.classList.toggle('done', on);
  }
  function softRender(sel, wait) {
    var b = document.body;
    function go() {
      b.classList.add('nofx'); render();
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        b.classList.remove('nofx');
        if (sel && !wait) { var e = document.querySelector(sel); if (e && e.classList.contains('on') || (e && e.classList.contains('hb-btn'))) { e.classList.add('pop'); } }
      }); });
    }
    if (wait) setTimeout(go, wait); else go();
  }
  /* Появление: один раз при переходе, мягкая «пружинная» кривая, лёгкая каскадная подача.
     WebAnimations — после окончания на элементах ничего не остаётся, повторных запусков при перерисовке нет. */
  var EASE_OUT = 'cubic-bezier(.22,1,.36,1)';
  function enterAnim(root, opts) {
    if (!root || !root.animate || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    opts = opts || {};
    var kids = [].slice.call(root.children).filter(function (e) { return e.offsetHeight > 0 && getComputedStyle(e).position !== 'fixed'; });
    if (kids.length === 1 && kids[0].children.length > 1 && !opts.flat) kids = [].slice.call(kids[0].children).filter(function (e) { return e.offsetHeight > 0 && getComputedStyle(e).position !== 'fixed'; });
    var MB = window.__loBase !== undefined;
    kids.slice(0, MB ? 6 : 10).forEach(function (el, i) {
      el.animate([{ opacity: 0, transform: 'translate3d(0,' + (opts.dy || 16) + 'px,0)' + (MB ? '' : ' scale(.985)') }, { opacity: 1, transform: 'none' }],
        { duration: MB ? Math.min(opts.dur || 520, 380) : (opts.dur || 520), delay: i * (MB ? 30 : (opts.gap || 42)), easing: EASE_OUT, fill: 'backwards' });
    });
  }
  /* Телефон: переход в два такта. 1) мгновенно подсвечиваем вкладку и плавно гасим экран (дёшево, только opacity);
     2) пока экран невидим, строим новую страницу (тяжёлая часть, её не видно); 3) мягко проявляем. Тяжёлая работа не попадает
     в середину анимации. Частые нажатия не копятся: берётся только последнее, и переход не чаще, чем раз в ~0,45 с. */
  var goBusy = false, goNext = null;
  function goSoft(view) {
    if (goBusy) { goNext = view; return; }
    if (view === UI.view && !UI.fresh) return;
    goBusy = true; window.__loBusy = true;
    var v = $('#view'), done = function () { goBusy = false; window.__loBusy = false; if (goNext && goNext !== UI.view) { var n = goNext; goNext = null; goSoft(n); } else goNext = null; };
    var ord = [].map.call(document.querySelectorAll('#nav .nav-i'), function (n) { return n.getAttribute('data-view'); }), dir = ord.indexOf(view) >= ord.indexOf(UI.view) ? 1 : -1;
    UI.view = view; renderNav();
    var out = v.animate ? v.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate3d(' + (-dir * 22) + 'px,0,0) scale(.985)' }], { duration: 150, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }) : null;
    var step2 = function () {
      UI.fresh = true; render(); v.scrollTop = 0;
      if (out) out.cancel();
      /* Появление в стиле «музыкального плеера»: блоки страницы выплывают каскадом, с упругим остановом и лёгким боковым сдвигом по направлению перехода */
      var kids = [].slice.call(v.children).filter(function (e) { return e.offsetHeight > 0 && getComputedStyle(e).position !== 'fixed'; });
      if (kids.length === 1 && kids[0].children.length > 1) kids = [].slice.call(kids[0].children).filter(function (e) { return e.offsetHeight > 0 && getComputedStyle(e).position !== 'fixed'; });
      var last = null;
      kids.slice(0, 8).forEach(function (el, i) {
        if (!el.animate) return;
        last = el.animate([{ opacity: 0, transform: 'translate3d(' + (dir * 30) + 'px,18px,0) scale(.97)' }, { opacity: 1, transform: 'none' }],
          { duration: 560, delay: i * 45, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
      });
      setTimeout(done, Math.min(8, kids.length) * 45 + 260);
    };
    if (out) { out.onfinish = function () { requestAnimationFrame(step2); }; } else step2();
  }
  function go(view) {
    if (window.__loBase !== undefined && document.body.classList.contains('pt') && UI.ready) { goSoft(view); return; }
    UI.view = view;
    UI.fresh = true;
    var v = $('#view');
    v.classList.remove('in');
    render();
    v.scrollTop = 0;
    void v.offsetWidth;
    v.classList.add('in');
    enterAnim(v); UI.ready = true;
  }

  /* ---------- настройки применения ---------- */
  function applySettings() {
    document.body.setAttribute('data-skin', (S && S.settings.skin) || 'violet');
    applyCaps();
    document.body.setAttribute('data-gfx', (S && S.settings.gfx) || '3d');
    document.body.setAttribute('data-bg', (S && S.settings.bgPreset) || 'custom');
    document.body.setAttribute('data-ui', (S && S.settings.ui) || 'concept');
    document.body.setAttribute('data-tsh', (S && S.settings.tsh) || 'soft');
    document.body.setAttribute('data-qfont', (S && S.settings.qfont) || 'normal');
    var s0 = (S && S.settings) || {}, fc = FL_COLS[s0.flameCol] || FL_COLS.sun, bs = document.body.style;
    bs.setProperty('--fl-a', fc[0]); bs.setProperty('--fl-b', fc[1]); bs.setProperty('--fl-c', fc[2]);
    bs.setProperty('--done-col', DONE_COLS[s0.doneCol] || '#ffffff');
    ['flameFx', 'pad', 'nstyle', 'nfont', 'tview', 'blur'].forEach(function (k) { document.body.setAttribute('data-' + k.toLowerCase(), s0[k] || ''); });
    applyFx();
    document.body.setAttribute('data-blur', s0.blur === 'on' ? 'full' : (s0.blur || 'off'));
    document.documentElement.lang = s0.lang || 'ru'; if (window.LO_LANG) window.LO_LANG.pass(s0.lang || 'ru');
    var AUTO = Math.max(.78, Math.min(1, (window.screen.availWidth || 1920) / 1700, (window.screen.availHeight || 1080) / 950)); /* на небольших экранах интерфейс сам становится компактнее */
    window.lifeOwlApi.setZoom(Math.round((SIZE_K[(S && S.settings.size) || 'medium'] || 1) * ((S && S.settings.uiScale) || 100) / 100 * AUTO * 1000) / 1000);
    applyLook();
  }

  /* ---------- действия ---------- */
  function byId(arr, id) { return arr.filter(function (x) { return x.id === id; })[0]; }
  function curProj() { return byId(S.projects, UI.projId); }
  function findAction(id) {
    var p = curProj(), f = p ? bmFind(p.actions, id) : null;
    return f ? f.n : null;
  }
  function syncProjStatus(p) {
    var pc = projPct(p);
    if (p.actions.length && pc === 100 && p.status === 'active') p.status = 'done';
    else if (pc < 100 && p.status === 'done') p.status = 'active';
  }

  var H = {
    nav: function (el) { go(el.getAttribute('data-view')); },
    'modal-close': function () { closeModal(); },

    /* день / серия */
    'open-calendar': function (el) {
      var chip = !!(el && el.id === 'streak-chip');
      closeProf(); closeHelp();
      UI.popOpen = chip ? !UI.popOpen : true;
      if (UI.popOpen) { var n = new Date(); UI.calY = n.getFullYear(); UI.calM = n.getMonth(); renderPop(); } else closePop();
    },
    'pop-close': function () { closePop(); },
    /* выбор дня на вкладке «Сегодня» (не связан с плашкой серии) */
    'day-pick': function () { var d = parse(UI.todayDate || today()); UI.dpY = d.getFullYear(); UI.dpM = d.getMonth(); dayPicker(); },
    'dcal-prev': function () { UI.dpM--; if (UI.dpM < 0) { UI.dpM = 11; UI.dpY--; } dayPicker(); },
    'dcal-next': function () { UI.dpM++; if (UI.dpM > 11) { UI.dpM = 0; UI.dpY++; } dayPicker(); },
    'day-set': function (el) { var d = el.getAttribute('data-date'); UI.todayDate = d === today() ? null : d; closeModal(); render(); },
    'day-today': function () { UI.todayDate = null; closeModal(); render(); },
    'cal-prev': function () { UI.calM--; if (UI.calM < 0) { UI.calM = 11; UI.calY--; } renderPop(); },
    'cal-next': function () { UI.calM++; if (UI.calM > 11) { UI.calM = 0; UI.calY++; } renderPop(); },
    'finish-day': function () {
      var t = today();
      if (S.completed[t]) return;
      if (dayStats(t).total < FINISH_MIN) { toast('Нужно выполнить минимум ' + FINISH_MIN + ' заданий за день'); return; }
      S.completed[t] = true; save(); toast('День завершён. Серия растёт!', true); render(); renderPop();
    },

    /* задачи */
    'task-add': function () {
      formModal({
        title: 'Новая задача', values: { icon: '🎯' },
        fields: [{ key: 'text', label: 'Что нужно сделать', type: 'text', required: true }, { key: 'icon', label: 'Иконка', type: 'icon' }],
        onSubmit: function (v) { S.tasks.push({ id: uid(), text: v.text, icon: v.icon || '🎯', done: false, date: today(), cat: Date.now() }); save(); render(); }
      });
    },
    'task-edit': function (el) {
      var k = byId(S.tasks, el.getAttribute('data-id')); if (!k) return;
      if (k.link) { formModal({ title: 'Изменить задачу', values: { text: k.text, icon: k.icon }, fields: [{ key: 'text', label: 'Что нужно сделать', type: 'text', required: true }, { key: 'icon', label: 'Иконка', type: 'icon' }], onSubmit: function (v) { k.text = v.text; k.icon = v.icon || k.icon; save(); render(); } }); return; }
      var sb = k.subs || [];
      UI.ta = { text: k.text, icon: k.icon || '', cx: true, subs: sb.map(function (x) { return x.text; }), subOpt: sb.map(function (x) { return !!x.opt; }), ind: !!k.ind, pin: !!k.tpl, id: k.id, tm: k.ev ? 'every' : (k.at ? 'at' : 'none'), at: k.at || '', ev: k.ev || 4, note: k.note || '', emoOpen: false, opt: !!k.opt, ints: (k.ints || []).map(function (x) { return Object.assign({}, x); }), intTab: '' };
      taskModal();
    },
    'task-toggle': function (el) {
      var k = byId(S.tasks, el.getAttribute('data-id')); if (!k) return;
      if (k.ints && k.ints.length) { toast('Отмечай вложенные пункты — действие закроется само'); return; }
      if (k.link) {
        if (k.link.k === 'hab') { var hh = byId(S.habits, k.link.hid); if (!hh) { toast('Привычка удалена'); return; } H['hab-toggle']({ getAttribute: function (a) { return a === 'data-id' ? hh.id : today(); } }); return; }
        var lp = byId(S.projects, k.link.pid), lf = lp && bmFind(lp.actions, k.link.nid); if (!lf) { toast('Это действие проекта удалено'); return; }
        var lb = dayStats(today()).total; bmSetAll(lf.n, !lf.n.done); bmRecalc(lp, lf.n.id); syncProjStatus(lp); k.done = !!lf.n.done; save(); var la = dayStats(today()).total; softRender('[data-action="task-toggle"][data-id="' + k.id + '"]');
        if (k.done) gainToast('Действие проекта выполнено!', la - lb); return;
      }
      optTick(el);
      var before = dayStats(today()).total;
      var ns = !k.done; k.done = ns; if (k.ev) { if (ns) k.lastAt = Date.now(); else delete k.lastAt; } if (ns) { if (k.cat && !k.tpl && Date.now() - k.cat < QUICK_SEC * 1000) { k.noKpd = true; toast('Закрыто сразу после создания — очки КПД не начисляются'); } else delete k.noKpd; } else delete k.noKpd;
      if (k.subs && k.subs.length) k.subs.forEach(function (s) { s.done = ns; });
      save();
      var after = dayStats(today()).total;
      softRender('[data-action="task-toggle"][data-id="' + k.id + '"]', 560);
      if (k.done && !k.noKpd) gainToast('Действие выполнено!', after - before);
    },
    'sub-edit': function (el) {
      var k = byId(S.tasks, el.getAttribute('data-id')); if (!k) return; var sb = byId(k.subs || [], el.getAttribute('data-sid')); if (!sb) return;
      formModal({ title: 'Поддействие', values: { text: sb.text }, fields: [{ key: 'text', label: 'Название', type: 'text', max: 120 }],
        onSubmit: function (v) { var t = (v.text || '').trim(); if (!t) { toast('Название не может быть пустым'); return false; } sb.text = t; save(); render(); } });
    },
    'sub-toggle': function (el) {
      var k = byId(S.tasks, el.getAttribute('data-id')); if (!k) return;
      var s = byId(k.subs, el.getAttribute('data-sid')); if (!s) return;
      optTick(el);
      var before = dayStats(today()).total;
      s.done = !s.done; k.done = subsDone(k.subs);
      save(); var after = dayStats(today()).total; softRender('[data-action="sub-toggle"][data-sid="' + s.id + '"]', 260);
      if (k.done) gainToast('Сложное действие выполнено!', after - before);
    },
    'task-sub': function (el) {
      var k = byId(S.tasks, el.getAttribute('data-id')); if (!k) return;
      formModal({ title: 'Новое поддействие', values: {}, fields: [{ key: 'text', label: 'Что сделать в рамках «' + k.text + '»', type: 'text', required: true }],
        onSubmit: function (v) { k.subs = k.subs || []; k.subs.push({ id: uid(), text: v.text, done: false }); k.done = false; UI.taskOpen[k.id] = true; save(); render(); } });
    },
    'task-open': function (el) { var id = el.getAttribute('data-id'), k = byId(S.tasks, id), cur = UI.taskOpen[id] !== undefined ? !!UI.taskOpen[id] : !!(k && k.ints && k.ints.length); UI.taskOpen[id] = !cur; softRender(); },
    'task-pin': function (el) {
      var k = byId(S.tasks, el.getAttribute('data-id')); if (!k) return;
      if (k.ch && k.chTpl && byId(S.chTpl || [], k.chTpl)) { var ctp = byId(S.chTpl, k.chTpl); ctp.pin = !ctp.pin; (S.choices || []).forEach(function (c) { if (c.tpl === ctp.id) c.rep = ctp.pin; }); if (ctp.pin && !(S.choices || []).some(function (c) { return c.tpl === ctp.id; })) S.choices.push(chWin(ctp, today())); toast(ctp.pin ? 'Выбор закреплён: завтра снова появится окно выбора' : 'Выбор откреплён', true); save(); render(); return; }
      if (k.tpl) { S.pinned = S.pinned.filter(function (p) { return p.id !== k.tpl; }); k.tpl = null; toast('Больше не повторяется каждый день'); }
      else { var id = uid(); S.pinned.push({ id: id, text: k.text, icon: k.icon, ind: !!k.ind, ints: (k.ints || []).map(function (x) { var y = Object.assign({}, x); delete y.id; delete y.done; return y; }), subs: (k.subs || []).map(function (s) { return s.text; }), at: k.at || '', ev: k.ev || 0, note: k.note || '' }); k.tpl = id; toast('Будет появляться каждый день', true); }
      save(); render();
    },
    'task-hide': function (el) { var k = byId(S.tasks, el.getAttribute('data-id')); if (!k) return; histPush(k, 'hid'); save(); render(); toast('Скрыто. Вернуть можно в «Истории»'); },
    'hist-open': function () { histModal(); },
    'hist-back': function (el) { var i = (S.hist || []).findIndex(function (e) { return e.id === el.getAttribute('data-id'); }); if (i < 0) return; var e = S.hist.splice(i, 1)[0], k = e.k; k.date = today(); k.done = false; if (e.p && !byId(S.pinned, e.p.id)) { S.pinned.push(e.p); k.tpl = e.p.id; } else k.tpl = null; if (k.subs) k.subs.forEach(function (x) { x.done = false; }); S.tasks.push(k); save(); render(); histModal(); },
    'hist-pin': function (el) {
      var i = (S.hist || []).findIndex(function (e) { return e.id === el.getAttribute('data-id'); }); if (i < 0) return;
      var e = S.hist.splice(i, 1)[0], k = e.k; k.date = today(); k.done = false; k.from = null; if (k.subs) k.subs.forEach(function (x) { x.done = false; });
      var id = uid(); S.pinned.push({ id: id, text: k.text, icon: k.icon, ind: !!k.ind, ints: (k.ints || []).map(function (x) { var y = Object.assign({}, x); delete y.id; delete y.done; return y; }), subs: (k.subs || []).map(function (s) { return s.text; }), at: k.at || '', ev: k.ev || 0, note: k.note || '' }); k.tpl = id;
      if (k.ints) k.ints = k.ints.map(function (x) { return Object.assign({}, x, { id: uid() }); });
      S.tasks.push(k); save(); render(); histModal(); toast('Закреплено: будет появляться каждый день', true);
    },
    'hist-del': function (el) { S.hist = (S.hist || []).filter(function (e) { return e.id !== el.getAttribute('data-id'); }); save(); histModal(); render(); },
    'hist-clear': function () { S.hist = []; save(); histModal(); render(); },
    'task-del': function (el) { var k = byId(S.tasks, el.getAttribute('data-id')); if (!k) return; if ((k.text || '').trim()) histPush(k, 'del'); else S.tasks = S.tasks.filter(function (x) { return x.id !== k.id; }); save(); render(); },
    'ta-int-tab': function (el) { taRead(); var v = el.getAttribute('data-s'); UI.ta.intTab = UI.ta.intTab === v ? '' : v; taskModal(); },
    'ta-int-pick': function (el) {
      taRead(); var T = UI.ta, kd = el.getAttribute('data-k'), id = el.getAttribute('data-id'); T.ints = T.ints || [];
      var ix = -1; T.ints.forEach(function (x, i) { if (x.k === kd && (x.pid === id || x.hid === id)) ix = i; });
      if (ix >= 0) T.ints.splice(ix, 1); else T.ints.push(kd === 'hab' ? { id: uid(), k: 'hab', hid: id } : { id: uid(), k: 'proj', pid: id });
      taskModal();
    },
    'int-hab': function (el) { var h = byId(S.habits, el.getAttribute('data-hid')); if (!h) return; H['hab-toggle']({ getAttribute: function (a) { return a === 'data-id' ? h.id : today(); } }); },
    'int-did': function (el) { UI.idid = { tid: el.getAttribute('data-tid'), pid: el.getAttribute('data-pid'), mode: 'act', par: '', text: '', subs: [''] }; didModal(); },
    'id-mode': function (el) { idRead(); UI.idid.mode = el.getAttribute('data-m'); didModal(); },
    'id-par': function (el) { idRead(); UI.idid.par = el.getAttribute('data-id'); didModal(); },
    'id-more': function () { idRead(); UI.idid.subs.push(''); didModal(); var r = $$('#modal .id-s'); if (r.length) r[r.length - 1].focus(); },
    'id-rm': function (el) { idRead(); UI.idid.subs.splice(+el.getAttribute('data-i'), 1); didModal(); },
    'id-ok': function () {
      idRead(); var I = UI.idid, k = byId(S.tasks, I.tid), p = byId(S.projects, I.pid); if (!k || !p) return;
      var subsT = (I.subs || []).map(function (x) { return (x || '').trim(); }).filter(Boolean), before = dayStats(today()).total, base = Date.now() - QUICK_SEC * 2000;
      function mk(tx, i) { return { id: uid(), cat: base + i, text: tx, icon: '', done: true, doneDate: k.date, subs: [], from: k.id, day: k.date }; }
      if (I.mode === 'sub') {
        var f = I.par && bmFind(p.actions, I.par);
        if (!f) { toast('Выбери действие, в которое входит поддействие'); return; }
        if (!subsT.length) { toast('Напиши, что ты сделал'); return; }
        f.n.subs = f.n.subs || []; subsT.forEach(function (tx, i) { var nd = mk(tx, i); f.n.subs.push(nd); bmRecalc(p, nd.id); });
      } else {
        var tx = (I.text || '').trim(); if (!tx) { toast('Напиши, что ты сделал'); return; }
        var node = mk(tx, 0); node.subs = subsT.map(function (x, i) { return mk(x, i + 1); }); p.actions.push(node); bmRecalc(p, node.id);
      }
      syncProjStatus(p); closeModal(); save(); var after = dayStats(today()).total; softRender();
      if (after > before) gainToast('Записано в проект', after - before);
    },
    'int-add': function (el) {
      var k = byId(S.tasks, el.getAttribute('data-tid')), p = byId(S.projects, el.getAttribute('data-pid')); if (!k || !p) return;
      formModal({ title: 'Действие в проекте «' + p.name + '»', values: {}, fields: [{ key: 'text', label: 'Что сделать сегодня', type: 'text', required: true }],
        onSubmit: function (v) { p.actions.push({ id: uid(), cat: Date.now(), text: v.text, icon: '', done: false, doneDate: null, subs: [], from: k.id, day: k.date }); syncProjStatus(p); save(); render(); } });
    },
    'int-sub': function (el) {
      var p = byId(S.projects, el.getAttribute('data-pid')), f = p && bmFind(p.actions, el.getAttribute('data-nid')); if (!f) return;
      formModal({ title: 'Новое поддействие', values: {}, fields: [{ key: 'text', label: 'Название', type: 'text', required: true }],
        onSubmit: function (v) { f.n.subs = f.n.subs || []; f.n.subs.push({ id: uid(), text: v.text, icon: '', done: false, subs: [] }); f.n.done = false; f.n.doneDate = null; bmRecalc(p, f.n.id); syncProjStatus(p); save(); render(); } });
    },
    'int-del': function (el) {
      var p = byId(S.projects, el.getAttribute('data-pid')), f = p && bmFind(p.actions, el.getAttribute('data-nid')); if (!f) return;
      confirmBox('Удалить «' + f.n.text + '» из проекта?', function () { f.list.splice(f.i, 1); if (f.parent) bmRecalc(p, f.parent.id); syncProjStatus(p); save(); render(); }, 'Удалить');
    },
    'int-toggle': function (el) {
      var p = byId(S.projects, el.getAttribute('data-pid')), f = p && bmFind(p.actions, el.getAttribute('data-nid')); if (!f) return;
      var before = dayStats(today()).total, nv = !f.n.done;
      if (nv && !f.parent && f.n.cat && Date.now() - f.n.cat < QUICK_SEC * 1000 && !(f.n.subs && f.n.subs.length)) { f.n.noKpd = true; toast('Закрыто сразу после создания — очки КПД не начисляются'); } else delete f.n.noKpd;
      bmSetAll(f.n, nv); bmRecalc(p, f.n.id); syncProjStatus(p); save(); var after = dayStats(today()).total; softRender('[data-action="int-toggle"][data-nid="' + f.n.id + '"]');
      if (nv && !f.n.noKpd) gainToast('Действие проекта выполнено!', after - before);
    },
    'task-add': function () { UI.ta = { text: '', icon: '🎯', cx: false, subs: [], ind: true, pin: false, id: null, tm: 'none', at: '', ev: 4, note: '', emoOpen: false, opt: false, subOpt: [], ints: [], intTab: '' }; taskModal(); },
    'task-edit': function (el) {
      var k = byId(S.tasks, el.getAttribute('data-id')); if (!k) return;
      UI.ta = { text: k.text, icon: k.icon, cx: !!(k.subs && k.subs.length), subs: (k.subs || []).map(function (s) { return s.text; }), ind: k.ind !== false, pin: !!k.tpl, id: k.id, tm: k.at ? 'at' : k.ev ? 'every' : 'none', at: k.at || '', ev: k.ev || 4, note: k.note || '', emoOpen: false, opt: !!k.opt, subOpt: (k.subs || []).map(function (s) { return !!s.opt; }) }; taskModal();
    },
    'ta-icon': function (el) { taRead(); var e = el.getAttribute('data-emo'); UI.ta.icon = UI.ta.icon === e ? '' : e; UI.ta.emoOpen = false; taskModal(); },
    'ta-emo-toggle': function () { taRead(); UI.ta.emoOpen = !UI.ta.emoOpen; taskModal(); },
    'ta-emo-tab': function (el) { taRead(); UI.ta.emoTab = +el.getAttribute('data-i'); taskModal(); },
    'ta-hm': function (el) {
      taRead(); var T = UI.ta, a = (T.at || '09:00').split(':'), h = +a[0], m = +a[1], d = +el.getAttribute('data-d');
      if (el.getAttribute('data-u') === 'h') h = (h + d + 24) % 24; else { m += d * 5; if (m >= 60) { m = 0; h = (h + 1) % 24; } else if (m < 0) { m = 55; h = (h + 23) % 24; } }
      T.at = (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; taskModal();
    },
    'ta-at-q': function (el) { taRead(); UI.ta.at = el.getAttribute('data-v'); taskModal(); },
    'ta-ev-q': function (el) { taRead(); var v = el.getAttribute('data-v'), d = el.getAttribute('data-d'); UI.ta.ev = Math.max(1, Math.min(72, v ? +v : (UI.ta.ev || 4) + +d)); taskModal(); },
    'ta-tm': function (el) { taRead(); UI.ta.tm = el.getAttribute('data-s'); if (UI.ta.tm === 'at' && !UI.ta.at) UI.ta.at = '09:00'; taskModal(); },
    'ta-cx': function () { taRead(); UI.ta.cx = !UI.ta.cx; taskModal(); },
    'ta-ind': function () { taRead(); UI.ta.ind = !UI.ta.ind; taskModal(); },
    'ta-pin': function () { taRead(); UI.ta.pin = !UI.ta.pin; taskModal(); },
    'task-link-proj': function () { linkProjModal(); },
    'tl-proj': function (el) { linkProjModal(el.getAttribute('data-id')); },
    'tl-back': function () { linkProjModal(); },
    'tl-node': function (el) {
      var p = byId(S.projects, el.getAttribute('data-pid')), f = p && bmFind(p.actions, el.getAttribute('data-nid')); if (!f) return;
      if (addLinked({ k: 'node', pid: p.id, nid: f.n.id }, f.n.text, f.n.icon || '🧩')) { closeModal(); toast('Добавлено в Ежедневник'); }
    },
    'task-link-hab': function () { linkHabModal(); },
    'tl-hab': function (el) {
      var h = byId(S.habits, el.getAttribute('data-id')); if (!h) return;
      if (addLinked({ k: 'hab', hid: h.id }, (h.type === 'bad' ? 'Сегодня без: ' : '') + h.name, h.icon || (h.type === 'bad' ? '🚫' : '✅'))) { closeModal(); toast('Добавлено в Ежедневник'); }
    },
    'week-open': function () { weekModal(); },
    'ach-more': function (el) { var b = el.getAttribute('data-b'); UI.achMore = UI.achMore || {}; UI.achMore[b] = (UI.achMore[b] || 12) + 12; render(); },
    'ach-br': function (el) { var b = el.getAttribute('data-b'); UI.achBr = UI.achBr || {}; UI.achBr[b] = !UI.achBr[b]; render(); if (UI.achBr[b]) { var sec = document.querySelector('.ach-br[data-b="' + b + '"]') || (document.querySelector('[data-action="ach-br"][data-b="' + b + '"]') || {}).parentNode; if (sec && sec.querySelectorAll && sec.animate) [].slice.call(sec.querySelectorAll('.ach-r')).slice(0, 18).forEach(function (t, i) { t.animate([{ opacity: 0, transform: 'translateY(14px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: i * 28, easing: EASE_OUT, fill: 'backwards' }); }); } },
    'hall-add': function () { hallModal(); },
    'rep-open': function (el) { var id = el.getAttribute('data-id'); UI.repOpen = UI.repOpen === id ? null : id; var li = el.closest('li'); if (li) { $$('.rep-li.open').forEach(function (x) { if (x !== li) x.classList.remove('open'); }); li.classList.toggle('open', UI.repOpen === id); } },
    'hall-hab': function () { UI.hh = { hid: '', icon: '🏆', why: '' }; hallHabModal(); },
    'hh-pick': function (el) { UI.hh.why = ($('#hh-why') || {}).value || ''; UI.hh.hid = el.getAttribute('data-id'); hallHabModal(); },
    'hh-ic': function (el) { UI.hh.why = ($('#hh-why') || {}).value || ''; UI.hh.icon = el.getAttribute('data-e'); hallHabModal(); },
    'hh-save': function () {
      var I = UI.hh, hb = byId(S.habits, I.hid); if (!hb) { toast('Выбери привычку'); return; }
      S.hall.push({ id: uid(), kind: 'hab', hid: hb.id, name: hb.name, icon: I.icon, why: (($('#hh-why') || {}).value || '').trim(), names: [hb.name], from: today(), to: '', days: 0, at: Date.now(), date: today() });
      closeModal(); save(); render(); toast('Привычка на доске почёта', true);
    },
    'hall-win': function (el) {
      var h = byId(S.hall, el.getAttribute('data-id')); if (!h) return;
      confirmBox('Отметить победу над привычкой «' + h.name + '»? Счётчик остановится на ' + hallDays(h) + ' ' + plural(hallDays(h), ['день', 'дня', 'дней']) + '.', function () { h.days = hallDays(h); h.won = true; h.to = today(); h.at = Date.now(); save(); render(); toast('Победа записана на доску!', true); }, 'Победа');
    },
    'hall-ic': function (el) { UI.hall.icon = el.getAttribute('data-e'); $$('#modal .ic-b').forEach(function (b) { b.classList.toggle('on', b === el && UI.hall.icon === b.getAttribute('data-e')); }); },
    'hall-ice': function (el) { var I = UI.hall.edit; I.icon = el.getAttribute('data-e'); I.photo = ''; weRefresh(); },
    'hall-tab': function (el) { UI.hall.tab = el.getAttribute('data-s'); $$('#modal .seg-b').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-s') === UI.hall.tab); }); hallPaint(); },
    'hall-pick': function (el) { var k = el.getAttribute('data-key'); if (UI.hall.sel[k]) delete UI.hall.sel[k]; else UI.hall.sel[k] = 1; hallPaint(); },
    'hall-open': function (el) { var id = el.getAttribute('data-id'); UI.hallOpen[id] = !UI.hallOpen[id]; render(); },
    'hall-save': function () {
      var H0 = UI.hall, keys = Object.keys(H0.sel); if (!keys.length) { toast('Выбери хотя бы одно действие'); return; }
      var picked = H0.list.filter(function (o) { return H0.sel[o.key]; }), days = {}, from = '', to = '';
      picked.forEach(function (o) { Object.keys(o.days).forEach(function (d) { days[d] = 1; }); if (!from || o.first < from) from = o.first; if (!to || o.last > to) to = o.last; });
      var title = ($('#hall-title').value || '').trim() || picked.map(function (o) { return o.name; }).join(' + ');
      var e = { id: uid(), icon: H0.icon || '', name: title.slice(0, 80), why: ($('#hall-why').value || '').trim(), names: picked.map(function (o) { return o.name; }), keys: keys, days: Object.keys(days).length, from: from, to: to, at: Date.now(), date: today() };
      S.hall.push(e);
      keys.forEach(function (k) { S.hallClosed[k] = e.id; });
      if (keys.some(function (k) { return k.indexOf('s:') === 0; })) {
        S.pinned.forEach(function (p) { if (!p.subs) return; var ns = [], no = []; p.subs.forEach(function (x, i) { if (!S.hallClosed['s:' + normAct(x)]) { ns.push(x); no.push(!!(p.subOpt && p.subOpt[i])); } }); p.subs = ns; p.subOpt = no; });
        S.tasks.forEach(function (k) { if (k.subs && k.date >= today()) k.subs = k.subs.filter(function (s) { return s.done || !S.hallClosed['s:' + normAct(s.text)]; }); });
      }
      S.pinned = S.pinned.filter(function (p) { return !S.hallClosed[normAct(p.text)]; });
      S.tasks.forEach(function (k) { if (k.tpl && !byId(S.pinned, k.tpl)) k.tpl = null; });
      S.tasks = S.tasks.filter(function (k) { return k.done || !S.hallClosed[normAct(k.text)]; });
      closeModal(); save(); render(); toast('Добавлено на доску почёта', true);
    },
    'hall-edit': function (el) { var h = byId(S.hall, el.getAttribute('data-id')); if (h) hallEditModal(h); },
    'hall-det': function (el) { var h = byId(S.hall, el.getAttribute('data-id')); if (h) hallDetModal(h); },
    'hall-menu': function (el, e) { if (e && e.stopPropagation) e.stopPropagation(); var h = byId(S.hall, el.getAttribute('data-id')); if (h) hallMenuModal(h); },
    'hall-style': function (el) { var h = byId(S.hall, el.getAttribute('data-id')); if (h) hallStyleModal(h); },
    'hall-size': function (el) { var h = byId(S.hall, el.getAttribute('data-id')); if (!h) return; var o = ['s', 'm', 'l'], i = o.indexOf(h.size || 'm'); h.size = o[(i + 1) % 3]; save(); render(); hallMenuModal(h); },
    'hall-prof': function (el) { var h = byId(S.hall, el.getAttribute('data-id')); if (!h) return; closeModal(); H['show-toggle']({ getAttribute: function () { return 'h:' + h.id; } }); },
    'wl-aw': function (el) { var h = byId(S.hall, el.getAttribute('data-id')); if (!h) return; h.award = el.getAttribute('data-a'); var wo = $('#ws-opt'); if (wo) wo.__a = null; wlRefresh(h); },
    'wl-badge': function (el) { var h = byId(S.hall, el.getAttribute('data-id')); if (!h) return; h.badge = el.getAttribute('data-b'); wlRefresh(h); $$('#modal [data-action=wl-badge]').forEach(function (b) { b.classList.toggle('on', b === el); }); },
    'wl-side': function (el) { var h = byId(S.hall, el.getAttribute('data-id')); if (!h) return; h.side = el.getAttribute('data-s'); wlRefresh(h); $$('#modal [data-action=wl-side]').forEach(function (b) { b.classList.toggle('on', b === el); }); },
    'wl-mt': function (el) { var h = byId(S.hall, el.getAttribute('data-id')); if (!h) return; h.metal = el.getAttribute('data-m'); wlRefresh(h); },
    'wl-frame': function (el) { var h = byId(S.hall, el.getAttribute('data-id')); if (!h) return; h.frame = el.getAttribute('data-f'); wlRefresh(h); },
    'wl-mat': function (el) { var h = byId(S.hall, el.getAttribute('data-id')); if (!h) return; h.mat = el.getAttribute('data-m'); wlRefresh(h); },
    'wl-size': function (el) { var h = byId(S.hall, el.getAttribute('data-id')); if (!h) return; h.size = el.getAttribute('data-z'); wlRefresh(h); },
    'hall-photo': function () { $('#file-hall').click(); },
    'hall-photo-del': function () { UI.hall.edit.photo = ''; weRefresh(); },
    'he-save': function () { var I = UI.hall.edit, h = byId(S.hall, I.id); if (!h) return; var n = ($('#he-n').value || '').trim(); if (!n) return; h.name = n; h.why = ($('#he-w').value || '').trim(); h.icon = I.icon; h.photo = I.photo || ''; closeModal(); save(); render(); },
    'hall-del': function (el) {
      var h = byId(S.hall, el.getAttribute('data-id')); if (!h) return;
      confirmBox('Убрать «' + h.name + '» с доски? Закрытые действия останутся закрытыми.', function () { S.hall = S.hall.filter(function (x) { return x.id !== h.id; }); save(); render(); }, 'Убрать');
    },
    'show-open': function () { showModal(); },
    'show-toggle': function (el) {
      var k = el.getAttribute('data-k'), L = S.profile.show || (S.profile.show = []), i = L.indexOf(k);
      if (i >= 0) L.splice(i, 1); else { if (L.length >= 6) { toast('В профиле максимум 6 — убери что-нибудь'); return; } L.push(k); flag('show'); }
      save(); if ($('#modal.open .show-pick')) showModal(); render();
    },
    'ach-f': function (el) { UI.achF = el.getAttribute('data-f'); render(); },
    'week-reset': function () { confirmBox('Начать счёт недель заново с сегодняшнего дня?', function () { S.phaseStart = today(); save(); render(); }, 'Начать заново'); },
    'hab-lib': function () { habLibModal(); },
    'hl-tab': function (el) { UI.hlTab = el.getAttribute('data-s'); $$('#modal .seg-b').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-s') === UI.hlTab); }); hlPaint(); },
    'hl-add': function (el) {
      var x = HLIB[+el.getAttribute('data-i')]; if (!x) return;
      S.habits.push({ id: uid(), name: x.name, goal: '', type: x.type, icon: x.icon, created: today(), log: {}, lib: true }); save();
      el.classList.add('has'); el.disabled = true; var m = el.querySelector('i'); if (m) m.textContent = '✓'; toast('Привычка добавлена: ' + x.name);
      if (UI.view === 'habits') render();
    },
    'hl-own': function () { closeModal(); H['hab-add'](); },
    'ta-opt': function () { taRead(); UI.ta.opt = !UI.ta.opt; taskModal(); },
    'ta-sub-opt': function (el) { taRead(); var i = +el.getAttribute('data-i'); UI.ta.subOpt = UI.ta.subOpt || []; UI.ta.subOpt[i] = !UI.ta.subOpt[i]; taskModal(); },
    'ta-sub-add': function () { taRead(); var inp = $('#ta-sub'); var v = inp ? inp.value.trim() : ''; if (v) { UI.ta.subs.push(v); (UI.ta.subOpt = UI.ta.subOpt || []).push(false); } taskModal(); var i2 = $('#ta-sub'); if (i2) i2.focus(); },
    'ta-sub-del': function (el) { taRead(); UI.ta.subs.splice(+el.getAttribute('data-i'), 1); if (UI.ta.subOpt) UI.ta.subOpt.splice(+el.getAttribute('data-i'), 1); taskModal(); },
    'ta-save': function () {
      taRead(); var T = UI.ta; if (!T.text.trim()) { toast('Введи название'); return; }
      var inp = $('#ta-sub'); if (T.cx && inp && inp.value.trim()) { T.subs.push(inp.value.trim()); (T.subOpt = T.subOpt || []).push(false); }
      var subs = T.cx ? T.subs : [];
      var fAt = T.tm === 'at' && /^\d\d:\d\d$/.test(T.at || '') ? T.at : '', fEv = T.tm === 'every' ? Math.max(1, Math.min(72, +T.ev || 4)) : 0, fNote = (T.note || '').trim();
      var k = T.id ? byId(S.tasks, T.id) : null;
      if (k) {
        k.text = T.text.trim(); k.icon = T.icon; k.ind = T.ind; k.at = fAt; k.ev = fEv; k.note = fNote; k.opt = !!T.opt; k.ints = (T.ints || []).slice(); if (!fEv) delete k.lastAt;
        var old = k.subs || []; k.subs = subs.map(function (tx, i) { var o = old.filter(function (s) { return s.text === tx; })[0]; return { id: o ? o.id : uid(), text: tx, done: o ? o.done : false, opt: !!(T.subOpt && T.subOpt[i]) }; });
        k.done = k.subs.length ? subsDone(k.subs) : k.done;
        if (T.pin && !k.tpl) { var pid = uid(); S.pinned.push({ id: pid, text: k.text, icon: k.icon, ind: k.ind, subs: subs.slice(), at: fAt, ev: fEv, note: fNote, opt: !!T.opt, subOpt: (T.subOpt || []).slice() }); k.tpl = pid; }
        else if (!T.pin && k.tpl) { S.pinned = S.pinned.filter(function (p) { return p.id !== k.tpl; }); k.tpl = null; }
        else if (k.tpl) { var pp = byId(S.pinned, k.tpl); if (pp) { pp.text = k.text; pp.icon = k.icon; pp.ind = k.ind; pp.subs = subs.slice(); pp.at = fAt; pp.ev = fEv; pp.note = fNote; pp.opt = !!T.opt; pp.subOpt = (T.subOpt || []).slice(); } }
      } else {
        var nk = { id: uid(), cat: Date.now(), text: T.text.trim(), icon: T.icon, done: false, date: today(), ind: T.ind, at: fAt, ev: fEv, note: fNote, opt: !!T.opt, ints: (T.ints || []).slice(), subs: subs.map(function (tx, i) { return { id: uid(), text: tx, done: false, opt: !!(T.subOpt && T.subOpt[i]) }; }) };
        if (T.pin) { var pid2 = uid(); S.pinned.push({ id: pid2, text: nk.text, icon: nk.icon, ind: nk.ind, subs: subs.slice(), at: fAt, ev: fEv, note: fNote, opt: !!T.opt, subOpt: (T.subOpt || []).slice() }); nk.tpl = pid2; }
        S.tasks.push(nk);
      }
      UI.ta = null; closeModal(); save(); render();
    },

    /* мотивации */
    'mot-expand': function (el) { var id = el.getAttribute('data-id'); UI.motOpen[id] = !UI.motOpen[id]; render(); },
    'mot-add': function () {
      formModal({
        title: 'Новая мотивация', values: { icon: '🚀', iconOn: 'no', bg: 'none' },
        fields: [{ key: 'text', label: 'Текст или цитата', type: 'textarea', required: true }, { key: 'author', label: 'Автор (необязательно)', type: 'text' },
          { key: 'bg', label: 'Фон плашки', type: 'select', options: [['none', 'Обычный'], ['snow', 'Снеговик ⛄'], ['hween', 'Хэллоуин 🎃'], ['easter', 'Пасха 🐣'], ['sun', 'Закат'], ['ocean', 'Океан'], ['rose', 'Роза'], ['mono', 'Графит']] }, { key: 'iconOn', label: 'Показывать иконку на карточке', type: 'select', options: [['no', 'Нет'], ['yes', 'Да']] }, { key: 'icon', label: 'Иконка (если включена)', type: 'icon' }],
        onSubmit: function (v) {
          var before = dayStats(today()).total;
          S.motivations.push({ id: uid(), text: v.text, author: v.author || '', icon: v.icon || '🚀', iconOn: v.iconOn === 'yes', bg: v.bg || 'none', at: Date.now(), cdate: today(), liked: false, pinned: false });
          save(); render(); gainToast('Мотивация добавлена!', dayStats(today()).total - before);
        }
      });
    },
    'mot-edit': function (el) {
      var m = byId(S.motivations, el.getAttribute('data-id')); if (!m) return;
      formModal({
        title: 'Изменить мотивацию', values: { text: m.text, author: m.author, icon: m.icon, iconOn: m.iconOn ? 'yes' : 'no', bg: m.bg || 'none' },
        fields: [{ key: 'text', label: 'Текст или цитата', type: 'textarea', required: true }, { key: 'author', label: 'Автор (необязательно)', type: 'text' },
          { key: 'bg', label: 'Фон плашки', type: 'select', options: [['none', 'Обычный'], ['snow', 'Снеговик ⛄'], ['hween', 'Хэллоуин 🎃'], ['easter', 'Пасха 🐣'], ['sun', 'Закат'], ['ocean', 'Океан'], ['rose', 'Роза'], ['mono', 'Графит']] }, { key: 'iconOn', label: 'Показывать иконку на карточке', type: 'select', options: [['no', 'Нет'], ['yes', 'Да']] }, { key: 'icon', label: 'Иконка (если включена)', type: 'icon' }],
        onSubmit: function (v) { m.text = v.text; m.author = v.author || ''; m.icon = v.icon || m.icon; m.iconOn = v.iconOn === 'yes'; m.bg = v.bg || 'none'; save(); render(); }
      });
    },
    'mot-like': function (el) {
      var m = byId(S.motivations, el.getAttribute('data-id')); if (!m) return;
      var before = dayStats(today()).total;
      m.liked = !m.liked;
      if (m.liked) { m.likedAt = Date.now(); m.likedDate = today(); } else { delete m.likedAt; delete m.likedDate; }
      save(); render();
      if (m.liked) gainToast('Добавлено в избранное!', dayStats(today()).total - before);
    },
    'mot-pin': function (el) {
      var m = byId(S.motivations, el.getAttribute('data-id')); if (!m) return;
      m.pinned = !m.pinned; save(); render();
      toast(m.pinned ? 'Цитата закреплена' : 'Цитата откреплена');
    },
    'mot-del': function (el) {
      var id = el.getAttribute('data-id');
      confirmBox('Удалить эту мотивацию?', function () { S.motivations = S.motivations.filter(function (m) { return m.id !== id; }); save(); render(); });
    },

    /* проекты */
    'proj-tab': function (el) { UI.projTab = el.getAttribute('data-t'); render(); },
    'act-today': function (el) { var a = findAction(el.getAttribute('data-id')); if (!a) return; a.plan = a.plan === today() ? null : today(); save(); render(); },
    'plan-auto': function () {
      var p = curProj(); if (!p) return; var t = today(), cap = (S.settings.caps && +S.settings.caps.p) || 3;
      var have = p.actions.filter(function (a) { return a.plan === t; }).length;
      p.actions.filter(function (a) { return !a.done && a.plan !== t; }).slice(0, Math.max(0, cap - have)).forEach(function (a) { a.plan = t; });
      save(); render();
    },
    'bm-rot': function (el) { var p = curProj(); p.map.rot = (p.map.rot || 0) + (+el.getAttribute('data-d')); save(); bmRedraw(); },
    'bm-center': function () { var p = curProj(); if (!p) return; p.map.px = 0; p.map.py = 0; bmApply(p.map); save(); },
    'bm-zoom': function (el) { var p = curProj(); p.map.zoom = Math.max(.4, Math.min(2.2, +((p.map.zoom || 1) + (+el.getAttribute('data-d'))).toFixed(2))); save(); bmApply(p.map); },
    'bm-full': function () { UI.bmFull = !UI.bmFull; render(); },
    'bm-done': function () {
      var p = curProj(), f = bmFind(p.actions, UI.bmSel); if (!f) return;
      if (!f.parent) { H['act-toggle']({ getAttribute: function () { return f.n.id; } }); return; }
      var before = dayStats(today()).total, was = bmFind(p.actions, UI.bmSel); var root = p.actions.filter(function (a) { return a.done; }).length;
      bmSetAll(f.n, !f.n.done); bmRecalc(p, f.n.id); syncProjStatus(p); save(); render();
      var g = dayStats(today()).total - before; if (g > 0) gainToast('Действие выполнено!', g);
    },
    'bmc': function (el) {
      var k = el.getAttribute('data-k'), C = UI.bmCtx, p = curProj(); if (!C || !p) return;
      if (k === 'sub' || k === 'sib' || k === 'root') { C.mode = 'input'; C.kind = k; bmCtxPaint(); return; }
      if (k === 'back') { C.mode = 'menu'; bmCtxPaint(); return; }
      if (k === 'ok') { bmCtxCreate(); return; }
      if (k === 'center') { var M = p.map; M.px = 0; M.py = 0; bmApply(M); save(); bmCtxClose(); return; }
      var nid = C.nid; UI.bmSel = nid; bmCtxClose();
      if (k === 'done') H['bm-done'](); else if (k === 'edit') H['bm-edit'](); else if (k === 'shape') H['bm-shape'](); else if (k === 'col') H['bm-col'](); else if (k === 'del') H['bm-del']();
      else if (k === 'dup') { var f = bmFind(p.actions, nid); if (!f) return; var cp = JSON.parse(JSON.stringify(f.n)); (function re(n) { n.id = uid(); delete n.ang; delete n.len; (n.subs || []).forEach(re); })(cp); cp.text += ' (копия)'; f.list.splice(f.i + 1, 0, cp); if (f.parent) bmRecalc(p, f.parent.id); syncProjStatus(p); save(); render(); }
    },
    'bm-add': function () {
      var p = curProj(), id = UI.bmSel; if (!p) return;
      if (!id || id === 'root') { H['act-add'](); return; }
      formModal({ title: 'Новая ветка', values: { icon: '' }, fields: [{ key: 'text', label: 'Название', type: 'text', required: true }, { key: 'icon', label: 'Иконка', type: 'icon' }],
        onSubmit: function (v) { var f = bmFind(p.actions, id); if (!f) return; f.n.subs = f.n.subs || []; f.n.subs.push({ id: uid(), text: v.text, icon: v.icon || '', done: false, subs: [] }); f.n.done = false; bmRecalc(p, id); syncProjStatus(p); save(); render(); } });
    },
    'bm-edit': function () {
      var p = curProj(), f = bmFind(p.actions, UI.bmSel); if (!f) return;
      formModal({ title: 'Изменить', values: { text: f.n.text, icon: f.n.icon || '' }, fields: [{ key: 'text', label: 'Название', type: 'text', required: true }, { key: 'icon', label: 'Иконка', type: 'icon' }],
        onSubmit: function (v) { f.n.text = v.text; f.n.icon = v.icon || ''; save(); render(); } });
    },
    'bm-shape': function () { var p = curProj(), L = bmLayout(p), o = L.pos[UI.bmSel]; if (!o) return; o.n.shape = BM_SHAPES[(BM_SHAPES.indexOf(o.shape) + 1) % BM_SHAPES.length]; save(); render(); },
    'bm-col': function () { var p = curProj(), L = bmLayout(p), o = L.pos[UI.bmSel]; if (!o) return; o.n.col = BM_COLS[(BM_COLS.indexOf(o.col) + 1) % BM_COLS.length]; save(); render(); },
    'bm-reset': function () { var p = curProj(), f = bmFind(p.actions, UI.bmSel); if (!f) return; (function r(n) { delete n.ang; delete n.len; (n.subs || []).forEach(r); })(f.n); save(); render(); },
    'bm-del': function () {
      var p = curProj(), f = bmFind(p.actions, UI.bmSel); if (!f) return;
      confirmBox('Удалить «' + f.n.text + '» вместе с ветками?', function () { f.list.splice(f.i, 1); if (f.parent) bmRecalc(p, f.parent.id); UI.bmSel = null; syncProjStatus(p); save(); render(); });
    },
    'bm-list': function () {
      var p = curProj(), seen = {}, items = S.tasks.filter(function (k) { var kk = (k.text || '').toLowerCase(); if (!kk || seen[kk]) return false; seen[kk] = 1; return true; }).slice(-60).reverse();
      UI.bmPick = {};
      openModal('<h3>Добавить из списка</h3><div class="pick-list">' + (items.length ? items.map(function (k) { return '<button class="ta-chk" data-action="bm-pick" data-id="' + k.id + '"><i></i><span><b>' + esc(k.icon || '') + ' ' + esc(k.text) + '</b></span></button>'; }).join('') : '<div class="empty">В Ежедневнике пока нет действий</div>') + '</div>' +
        '<div class="modal-actions"><button class="btn-soft" data-action="modal-close">Отмена</button><button class="btn-primary" data-action="bm-pick-ok">Добавить</button></div>', true);
    },
    'bm-pick': function (el) { var id = el.getAttribute('data-id'); UI.bmPick[id] = !UI.bmPick[id]; el.classList.toggle('on', !!UI.bmPick[id]); el.querySelector('i').innerHTML = UI.bmPick[id] ? ic('tick') : ''; },
    'bm-pick-ok': function () {
      var p = curProj(), ids = Object.keys(UI.bmPick || {}).filter(function (k) { return UI.bmPick[k]; }); if (!p || !ids.length) { closeModal(); return; }
      var par = UI.bmSel && UI.bmSel !== 'root' ? bmFind(p.actions, UI.bmSel) : null;
      ids.forEach(function (id) { var k = byId(S.tasks, id); if (!k) return;
        if (par) { par.n.subs = par.n.subs || []; par.n.subs.push({ id: uid(), text: k.text, icon: k.icon || '', done: false, subs: [] }); par.n.done = false; }
        else p.actions.push({ id: uid(), cat: Date.now(), text: k.text, icon: k.icon || '🧩', done: false, doneDate: null, subs: [] }); });
      syncProjStatus(p); save(); closeModal(); render();
    },
    'proj-filter': function (el) { UI.projFilter = el.getAttribute('data-f'); render(); },
    'proj-select': function (el) { UI.projId = el.getAttribute('data-id'); render(); },
    'proj-add': function () {
      formModal({
        title: 'Новый проект', values: { icon: '🎯' },
        fields: [{ key: 'name', label: 'Название', type: 'text', required: true }, { key: 'desc', label: 'Описание', type: 'textarea', rows: 2 },
          { key: 'icon', label: 'Иконка', type: 'icon' }, { key: 'avatar', label: 'Или своя аватарка', type: 'avatar' }],
        submit: 'Создать',
        onSubmit: function (v) {
          var p = { id: uid(), name: v.name, desc: v.desc || '', icon: v.icon || '🎯', avatar: v.avatar || '', status: 'active', created: today(), actions: [] };
          S.projects.push(p); UI.projId = p.id; UI.projFilter = 'all'; save(); render();
        }
      });
    },
    'proj-edit': function () {
      var p = curProj(); if (!p) return;
      formModal({
        title: 'Изменить проект', values: { name: p.name, desc: p.desc, icon: p.icon, avatar: p.avatar },
        fields: [{ key: 'name', label: 'Название', type: 'text', required: true }, { key: 'desc', label: 'Описание', type: 'textarea', rows: 2 },
          { key: 'icon', label: 'Иконка', type: 'icon' }, { key: 'avatar', label: 'Или своя аватарка', type: 'avatar' }],
        onSubmit: function (v) { p.name = v.name; p.desc = v.desc || ''; p.icon = v.icon || p.icon; p.avatar = v.avatar || ''; save(); render(); }
      });
    },
    'proj-del': function () {
      var p = curProj(); if (!p) return;
      confirmBox('Удалить проект «' + p.name + '» вместе со всеми действиями?', function () {
        S.projects = S.projects.filter(function (x) { return x.id !== p.id; }); UI.projId = null; save(); render();
      });
    },
    'proj-status': function (el) {
      var p = curProj(); if (!p) return;
      p.status = el.getAttribute('data-s'); save(); render();
    },
    'menu-toggle': function (el) { el.parentNode.classList.toggle('open'); },
    'act-add': function () {
      var p = curProj(); if (!p) return;
      formModal({
        title: 'Новое действие', values: { icon: '🧩' },
        fields: [{ key: 'text', label: 'Действие', type: 'text', required: true }, { key: 'icon', label: 'Иконка', type: 'icon' }],
        onSubmit: function (v) { p.actions.push({ id: uid(), cat: Date.now(), text: v.text, icon: v.icon || '🧩', done: false, doneDate: null, subs: [] }); syncProjStatus(p); save(); render(); }
      });
    },
    'act-edit': function (el) {
      var a = findAction(el.getAttribute('data-id')); if (!a) return;
      formModal({
        title: 'Изменить действие', values: { text: a.text, icon: a.icon },
        fields: [{ key: 'text', label: 'Действие', type: 'text', required: true }, { key: 'icon', label: 'Иконка', type: 'icon' }],
        onSubmit: function (v) { a.text = v.text; a.icon = v.icon || a.icon; save(); render(); }
      });
    },
    'act-toggle': function (el) {
      var p = curProj(), a = findAction(el.getAttribute('data-id'));
      if (!a) return;
      var before = dayStats(today()).total;
      a.done = !a.done; a.doneDate = a.done ? today() : null;
      if (a.done && a.cat && Date.now() - a.cat < QUICK_SEC * 1000 && !(a.subs && a.subs.length)) { a.noKpd = true; toast('Закрыто сразу после создания — очки КПД не начисляются'); } else delete a.noKpd;
      bmSetAll(a, a.done); a.doneDate = a.done ? today() : null;
      syncProjStatus(p); save(); render();
      if (a.done && !a.noKpd) gainToast('Действие выполнено!', dayStats(today()).total - before);
    },
    'node-add': function (el) {
      var p = curProj(), f = p ? bmFind(p.actions, el.getAttribute('data-id')) : null; if (!f) return;
      formModal({ title: 'Новое поддействие', values: { icon: '' }, fields: [{ key: 'text', label: 'Название', type: 'text', required: true }, { key: 'icon', label: 'Иконка (необязательно)', type: 'icon' }],
        onSubmit: function (v) { f.n.subs = f.n.subs || []; f.n.subs.push({ id: uid(), text: v.text, icon: v.icon || '', done: false, subs: [] }); f.n.done = false; f.n.doneDate = null; bmRecalc(p, f.n.id); syncProjStatus(p); save(); render(); } });
    },
    'node-toggle': function (el) {
      var p = curProj(), id = el.getAttribute('data-id'), f = p ? bmFind(p.actions, id) : null; if (!f) return;
      if (!f.parent) { H['act-toggle'](el); return; }
      var before = dayStats(today()).total;
      bmSetAll(f.n, !f.n.done); bmRecalc(p, id); syncProjStatus(p); save(); render();
      var g = dayStats(today()).total - before; if (g > 0) gainToast('Действие выполнено!', g);
    },
    'node-del': function (el) {
      var p = curProj(), id = el.getAttribute('data-id'), f = p ? bmFind(p.actions, id) : null; if (!f) return;
      confirmBox('Удалить «' + f.n.text + '»' + (f.n.subs && f.n.subs.length ? ' вместе с поддействиями' : '') + '?', function () { f.list.splice(f.i, 1); if (f.parent) bmRecalc(p, f.parent.id); syncProjStatus(p); save(); render(); });
    },
    'act-del': function (el) {
      var p = curProj(), id = el.getAttribute('data-id');
      if (!p) return;
      p.actions = p.actions.filter(function (a) { return a.id !== id; });
      syncProjStatus(p); save(); render();
    },

    /* привычки */
    'hab-filter': function (el) { UI.habFilter = el.getAttribute('data-f'); render(); },
    'hab-toggle': function (el) {
      var h = byId(S.habits, el.getAttribute('data-id')), d = el.getAttribute('data-date');
      if (!h || d > today()) return;
      var before = dayStats(today()).total;
      if (h.fail) delete h.fail[d];
      if (h.log[d]) { delete h.log[d]; if (h.late) delete h.late[d]; } else { h.log[d] = true; if (d < today()) { h.late = h.late || {}; h.late[d] = true; toast('Отметка за прошлый день сохранена, но в КПД не идёт'); } }
      save(); softRender();
      if (h.log[d] && d === today()) gainToast('Привычка отмечена!', dayStats(today()).total - before);
    },
    /* привычка по кнопке: «Сделал / Пропустил» (полезная) и «Воздержался / Сорвался» (вредная) */
    'hab-set': function (el) {
      var h = byId(S.habits, el.getAttribute('data-id')), v = el.getAttribute('data-v'), d = today(); if (!h) return;
      h.fail = h.fail || {}; var cur = habSt(h, d), before = dayStats(d).total;
      if (cur === v) { delete h.log[d]; delete h.fail[d]; } else if (v === 'ok') { h.log[d] = true; delete h.fail[d]; } else { delete h.log[d]; h.fail[d] = true; }
      save(); softRender('[data-action="hab-set"][data-id="' + h.id + '"][data-v="' + v + '"]');
      if (v === 'ok' && h.log[d]) gainToast(h.type === 'bad' ? 'Удержался!' : 'Привычка отмечена!', dayStats(d).total - before);
    },
    'hab-add': function () { habitForm(null); },
    'hab-edit': function (el) { habitForm(byId(S.habits, el.getAttribute('data-id'))); },
    'hab-del': function (el) {
      var id = el.getAttribute('data-id'), h = byId(S.habits, id); if (!h) return;
      confirmBox('Удалить привычку «' + h.name + '»?', function () { S.habits = S.habits.filter(function (x) { return x.id !== id; }); save(); render(); });
    },
    'hab-pick': function () { var d = parse(UI.habDate || today()); UI.hpY = d.getFullYear(); UI.hpM = d.getMonth(); habPicker(); },
    'hcal-prev': function () { UI.hpM--; if (UI.hpM < 0) { UI.hpM = 11; UI.hpY--; } habPicker(true); },
    'hcal-next': function () { UI.hpM++; if (UI.hpM > 11) { UI.hpM = 0; UI.hpY++; } habPicker(true); },
    'hab-set': function (el) { var d = el.getAttribute('data-date'); if (!d || d > today() || d < habMin()) return; UI.habDate = d; closeModal(); render(); },
    'hab-day': function (el) {
      var d = addDays(UI.habDate, +el.getAttribute('data-n'));
      if (d > today() || d < habMin()) return;
      UI.habDate = d; render();
    },

    /* КПД */
    'kpd-range': function (el) { UI.kpdRange = +el.getAttribute('data-r'); render(); chartIntro(); },
    'kpd-cat': function (el) {
      var k = el.getAttribute('data-k');
      UI.kpdCats[k] = !UI.kpdCats[k];
      el.classList.toggle('on', UI.kpdCats[k]);
      el.querySelector('i').innerHTML = UI.kpdCats[k] ? ic('tick') : '';
      kpdUpdateChart();
    },

    /* заметки */
    'ncal-prev': function () { var m = UI.noteMonth; m[1]--; if (m[1] < 0) { m[1] = 11; m[0]--; } render(); },
    'ncal-next': function () { var m = UI.noteMonth; m[1]++; if (m[1] > 11) { m[1] = 0; m[0]++; } render(); },
    'note-day': function (el) { UI.noteDate = el.getAttribute('data-date'); UI.noteEditId = null; render(); },
    'note-today': function () { UI.noteDate = today(); UI.noteMonth = null; UI.noteEditId = null; render(); },
    'note-save': function () {
      if (UI.noteDate !== today()) { toast('Писать можно только сегодня'); return; }
      var ta = $('#note-text'), text = ta ? ta.value.trim() : '';
      if (!text) { toast('Напиши что-нибудь'); return; }
      var gain = 0;
      if (UI.noteEditId) {
        var n = byId(S.notes, UI.noteEditId); if (n) n.text = text;
        UI.noteEditId = null;
        save(); render(); toast('Запись обновлена', true);
      } else {
        var now = new Date(), before = dayStats(today()).total;
        S.notes.push({ id: uid(), date: UI.noteDate, cdate: today(), at: now.getTime(), text: text, time: pad(now.getHours()) + ':' + pad(now.getMinutes()) });
        save(); gain = dayStats(today()).total - before; render();
        gainToast('Запись сохранена!', gain);
      }
      var ta2 = $('#note-text'); if (ta2) ta2.focus();
    },
    'note-edit': function (el) { if (UI.noteDate !== today()) return; UI.noteEditId = el.getAttribute('data-id'); render(); var ta = $('#note-text'); if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } },
    'note-cancel': function () { UI.noteEditId = null; render(); },
    'note-del': function (el) {
      var id = el.getAttribute('data-id');
      confirmBox('Удалить эту запись?', function () { S.notes = S.notes.filter(function (n) { return n.id !== id; }); if (UI.noteEditId === id) UI.noteEditId = null; save(); render(); });
    },

    /* настройки */
    'caps-edit': function () { capsModal(); },
    'caps-reset': function () { $$('#modal [data-cap]').forEach(function (i) { i.value = CAPS_DEF[i.getAttribute('data-cap')]; }); capsCalc(); },
    'caps-save': function () { S.settings.caps = capsRead(); applyCaps(); save(); closeModal(); render(); if ($('#streak-pop.open')) renderPop(); toast('Нагрузка обновлена', true); },
    'set-ui': function (el) { S.settings.ui = el.getAttribute('data-s'); applySettings(); save(); render(); },
    'set-tsh': function (el) { S.settings.tsh = el.getAttribute('data-s'); applySettings(); save(); render(); },
    'set-qfont': function (el) { S.settings.qfont = el.getAttribute('data-s'); applySettings(); save(); render(); },
    'set-gfx': function (el) { S.settings.gfx = el.getAttribute('data-s'); applySettings(); save(); render(); },
    'set-bgpreset': function (el) { S.settings.bgPreset = el.getAttribute('data-s'); flag('style'); applySettings(); save(); render(); },
    'set-hideweek': function () { var L = S.settings.layout; if (L.custom) { L.hidden = L.hidden || []; if (L.hidden.indexOf('week') < 0) L.hidden.push('week'); } else S.settings.hideWeek = !S.settings.hideWeek; save(); render(); },
    'lang-open': function () { langModal(); },
    'set-lang': function (el) { S.settings.lang = el.getAttribute('data-s'); flag('lang'); closeModal(); applySettings(); save(); render(); },
    'look-tgrad': function () { S.settings.look.textGrad = !S.settings.look.textGrad; applyLook(); save(); render(); },
    'set-skin': function (el) { S.settings.skin = el.getAttribute('data-s'); S.settings.look.waveCol = ''; applySettings(); save(); render(); },
    'help-card': function (el) { var c = el.closest('.hw-c'); if (c) c.classList.toggle('open'); },
    'uiscale-reset': function () { S.settings.uiScale = 100; applySettings(); save(); stylesRefresh(); },
    'set-size': function (el) { S.settings.size = el.getAttribute('data-s'); applySettings(); save(); render(); },
    'set-notif': function () {
      S.settings.notifications = !S.settings.notifications;
      if (S.settings.notifications) { try { new Notification('Life Owl', { body: 'Уведомления включены' }); } catch (e) { /* ignore */ } }
      save(); render();
    },
    'look-set': function (el) { S.settings.look[el.getAttribute('data-k')] = el.getAttribute('data-v'); applyLook(); save(); render(); },
    'look-reset': function () { S.settings.look = Object.assign({}, LOOK_DEF); applyLook(); save(); render(); toast('Внешний вид сброшен'); },
    'bg-pick': function () { $('#file-bg').click(); },
    'bg-edit': function () { bgEditStart(); },
    'bg-edit-done': function () { bgEditEnd(); },
    'bg-edit-reset': function () { var L = S.settings.look; L.bgX = 0; L.bgY = 0; L.bgScale = 100; L.bgRot = 0; var pic = $('#bg-img img'); if (pic) pic.style.transform = bgTf(L); bgEditSync(); },
    'bg-clear': function () { delete S.settings.look.bgImage; applyLook(); save(); render(); },
    'reset-all': function () {
      confirmBox('Сбросить весь прогресс? Задачи, проекты, мотивации, записи, привычки и серия будут удалены. Логин, пароль и настройки останутся.', function () {
        var d = defaultState();
        ['tasks', 'projects', 'motivations', 'notes', 'habits', 'completed', 'frozen', 'talk', 'created', 'hall', 'hallClosed'].forEach(function (k) { S[k] = d[k]; });
        delete S.motDay; delete S.draft; UI.n3 = null; UI.talkStart = null;
        UI.projId = null; UI.todayDate = null; UI.noteEditId = null; UI.noteMonth = null; UI.noteDate = today(); UI.habDate = today();
        ensureSysHabit(); save(); closePop(); render(); toast('Прогресс сброшен', true);
      }, 'Сбросить');
    },
    'avatar-pick': function () { $('#file-avatar').click(); },
    'set-s': function (el) {
      var k0 = el.getAttribute('data-k'), v0 = el.getAttribute('data-s');
      S.settings[k0] = v0; if (['flame', 'flameCol', 'flameFx', 'doneCol', 'pad', 'nstyle', 'nfont', 'greet'].indexOf(k0) >= 0) flag('style'); if (k0 === 'flame') flag('shapes', v0); if (k0 === 'pad') flag('pads', v0);
      applySettings(); save(); render();
    },
    'lay-edit': function () { flag('layout'); var L = S.settings.layout; L.custom = true; L.hidden = L.hidden || []; if (!L.v34) { L.v34 = 1; ['int', 'choice'].forEach(function (h) { if (L.hidden.indexOf(h) < 0) L.hidden.push(h); }); } L.items = layItems(); UI.layEdit = true; save(); render(); var vw = $('#view'); if (vw) vw.scrollTop = 0; },
    'lay-btns': function () { layBtns(); },
    'lay-tog': function (el) {
      var L = S.settings.layout, b = el.getAttribute('data-b'); L.hidden = L.hidden || [];
      if (L.hidden.indexOf(b) < 0) L.hidden.push(b); else { if (b === 'week') S.settings.hideWeek = false; H['lay-show'](el); }
      save(); render(); layBtns();
    },
    'int-quick': function () { UI.iq = { tab: 'proj', sel: { proj: {}, hab: {} }, name: '' }; iqModal(); },
    'int-edit': function (el) {
      var k = byId(S.tasks, el.getAttribute('data-id')); if (!k || !k.ints) return;
      var sel = { proj: {}, hab: {} }; k.ints.forEach(function (x) { if (x.k === 'hab') sel.hab[x.hid] = 1; else sel.proj[x.pid] = 1; });
      UI.iq = { tab: Object.keys(sel.proj).length || !Object.keys(sel.hab).length ? 'proj' : 'hab', sel: sel, name: k.text, icon: k.icon || '🔗', edit: k.id }; iqModal();
    },
    'iq-emo-tog': function () { iqRead(); UI.iq.emo = !UI.iq.emo; iqModal(true); },
    'iq-emo-tab': function (el) { iqRead(); UI.iq.ecat = +el.getAttribute('data-i'); iqModal(true); },
    'iq-emo': function (el) { iqRead(); UI.iq.icon = el.getAttribute('data-e'); UI.iq.emo = false; iqModal(true); },
    'iq-tab': function (el) { iqRead(); UI.iq.tab = el.getAttribute('data-t'); iqModal(); },
    'iq-tog': function (el) {
      iqRead(); var Q = UI.iq, k = el.getAttribute('data-k'), id = el.getAttribute('data-id');
      if (Q.sel[k][id]) delete Q.sel[k][id]; else Q.sel[k][id] = 1; iqModal(true);
    },
    'iq-ok': function () {
      iqRead(); var Q = UI.iq, ints = [];
      Object.keys(Q.sel.proj).forEach(function (id) { ints.push({ id: uid(), k: 'proj', pid: id }); });
      Object.keys(Q.sel.hab).forEach(function (id) { ints.push({ id: uid(), k: 'hab', hid: id }); });
      if (!ints.length) { toast('Выбери хотя бы один проект или привычку'); return; }
      var nm = (Q.name || '').trim() || (Object.keys(Q.sel.proj).length >= Object.keys(Q.sel.hab).length ? 'Проекты' : 'Привычки');
      if (Q.edit) {
        var ek = byId(S.tasks, Q.edit); if (ek) {
          var old = ek.ints || [], keep = [];
          ints.forEach(function (x) { var m = old.filter(function (y) { return y.k === x.k && (x.k === 'hab' ? y.hid === x.hid : y.pid === x.pid); })[0]; keep.push(m || x); });
          ek.ints = keep; ek.text = nm; ek.icon = Q.icon || '🔗'; closeModal(); save(); render(); return;
        }
      }
      S.tasks.push({ id: uid(), text: nm, icon: Q.icon || '🔗', done: false, date: today(), cat: Date.now(), ints: ints });
      UI.taskOpen[S.tasks[S.tasks.length - 1].id] = true; closeModal(); save(); render();
    },
    'ch-add': function () { UI.chm = { opts: [{ text: '', subs: [], icon: '' }, { text: '', subs: [], icon: '' }], act: 0, src: 'act', cfg: null }; chModal(); },
    'ch-src': function (el) { chRead(); UI.chm.src = el.getAttribute('data-t'); chModal(); },
    'ch-act': function (el) { chRead(); UI.chm.act = +el.getAttribute('data-i'); chModal(); },
    'ch-cfg': function (el) { chRead(); UI.chm.act = UI.chm.cfg = +el.getAttribute('data-i'); chModal(); var n = $('#modal .chs-in'); if (n) n.focus(); },
    'ch-back': function () { chRead(); UI.chm.cfg = null; chModal(); },
    'ch-emo-tab': function (el) { chRead(); UI.chm.ecat = +el.getAttribute('data-i'); chModal(); },
    'ch-emo': function (el) { chRead(); var o = UI.chm.opts[UI.chm.cfg], e = el.getAttribute('data-e'); o.icon = o.icon === e ? '' : e; chModal(); },
    'ch-fill': function (el) {
      chRead(); var M = UI.chm, o = M.opts[M.act], v = el.getAttribute('data-v'), id = el.getAttribute('data-id');
      o.text = v; o.tid = M.src === 'act' ? id : '';
      if (M.src === 'act') { var k = byId(S.tasks, id); if (k) { if (k.icon && !o.icon) o.icon = k.icon; if (!o.subs.length && k.subs) o.subs = k.subs.map(function (x) { return x.text; }); } }
      var nx = -1; M.opts.forEach(function (x, i) { if (nx < 0 && !x.text) nx = i; }); if (nx >= 0) M.act = nx;
      chModal();
    },
    'ch-slot-add': function () { chRead(); if (UI.chm.opts.length < 4) { UI.chm.opts.push({ text: '', subs: [], icon: '' }); UI.chm.act = UI.chm.opts.length - 1; } chModal(); },
    'ch-slot-del': function (el) { chRead(); var M = UI.chm; if (M.opts.length > 2) { M.opts.splice(+el.getAttribute('data-i'), 1); M.cfg = null; M.act = 0; } chModal(); },
    'ch-sub-add': function (el) { chRead(); var i = el.getAttribute('data-i'), o = UI.chm.opts[+i], inp = $('#modal .chs-in[data-i="' + i + '"]'); var v = inp ? inp.value.trim() : ''; if (v) o.subs.push(v); chModal(); var n = $('#modal .chs-in[data-i="' + i + '"]'); if (n) n.focus(); },
    'ch-sub-del': function (el) { chRead(); UI.chm.opts[+el.getAttribute('data-i')].subs.splice(+el.getAttribute('data-j'), 1); chModal(); },
    'ch-save': function () {
      chRead(); var opts = UI.chm.opts.filter(function (o) { return o.text; });
      if (opts.length < 2) { toast('Заполни минимум два варианта'); return; }
      S.choices = S.choices || []; var tpn = chTplOf(opts, true); tpn.pin = true; S.choices.push({ id: uid(), opts: opts, date: today(), rep: true, tpl: tpn.id });
      opts.forEach(function (o) { if (o.tid) { var tk = byId(S.tasks, o.tid); if (tk && !tk.done) histPush(tk, 'ch'); } });
      if ((S.settings.layout.hidden || []).indexOf('choice') >= 0) H['lay-show']({ getAttribute: function () { return 'choice'; } });
      closeModal(); save(); render();
    },
    'ch-fold': function (el) { var id = el.getAttribute('data-id'); UI.chOpen = UI.chOpen || {}; UI.chOpen[id] = UI.chOpen[id] === false; render(); },
    'ch-pick': function (el) {
      var c = byId(S.choices || [], el.getAttribute('data-id')), i = +el.getAttribute('data-i'); if (!c || !c.opts[i] || c.picked) return;
      (c.opts || []).forEach(function (x, j) { if (x.tid) { var hh = (S.hist || []).filter(function (e) { return e.k.id === x.tid; })[0]; if (hh) hh.why = j === i ? 'chd' : 'nch'; } });
      var o = c.opts[i]; c.picked = today();
      var k = { id: uid(), text: o.text, icon: o.icon || '', done: false, date: today(), cat: Date.now(), ch: true, subs: (o.subs || []).map(function (x) { return { id: uid(), text: x, done: false }; }) };
      k.chTpl = c.tpl; S.tasks.push(k); UI.taskOpen[k.id] = true; save(); render();
    },
    'ch-rep': function (el) { var c = byId(S.choices || [], el.getAttribute('data-id')); if (!c) return; var tp = byId(S.chTpl || [], c.tpl) || chTplOf(c.opts, true); c.tpl = tp.id; tp.pin = !tp.pin; c.rep = tp.pin; save(); render(); toast(tp.pin ? 'Выбор закреплён: будет появляться каждый день' : 'Выбор откреплён. Он остался в «Выборах»', true); },
    'ch-tpl': function (el) { chRead(); var t = byId(S.chTpl || [], el.getAttribute('data-id')); if (!t) return; UI.chm.opts = JSON.parse(JSON.stringify(t.opts)); UI.chm.act = 0; chModal(); },
    'chh-open': function () { chhModal(); },
    'chh-pin': function (el) {
      var tp = byId(S.chTpl || [], el.getAttribute('data-id')); if (!tp) return; tp.pin = !tp.pin;
      (S.choices || []).forEach(function (c) { if (c.tpl === tp.id) c.rep = tp.pin; });
      if (tp.pin && !(S.choices || []).some(function (c) { return c.tpl === tp.id; })) S.choices.push(chWin(tp, today()));
      save(); render(); chhModal(); toast(tp.pin ? 'Закреплено: выбор появляется каждый день' : 'Откреплено', true);
    },
    'chh-add': function (el) {
      var tp = byId(S.chTpl || [], el.getAttribute('data-id')); if (!tp) return; S.choices = S.choices || [];
      if (!S.choices.some(function (c) { return c.tpl === tp.id && !c.picked; })) S.choices.push(chWin(tp, today()));
      if ((S.settings.layout.hidden || []).indexOf('choice') >= 0) H['lay-show']({ getAttribute: function () { return 'choice'; } });
      save(); closeModal(); render(); toast('Выбор добавлен на сегодня', true);
    },
    'chh-del': function (el) {
      var id = el.getAttribute('data-id'); S.chTpl = (S.chTpl || []).filter(function (x) { return x.id !== id; });
      S.choices = (S.choices || []).filter(function (c) { return !(c.tpl === id && !c.picked); }); save(); render(); chhModal();
    },
    'ch-tpl-del': function (el) { S.chTpl = (S.chTpl || []).filter(function (x) { return x.id !== el.getAttribute('data-id'); }); save(); chRead(); chModal(); },
    'ch-del': function (el) { var id = el.getAttribute('data-id'), c0 = byId(S.choices || [], id); if (c0) chTplOf(c0.opts, true); S.choices = (S.choices || []).filter(function (c) { return c.id !== id; }); save(); render(); toast('Выбор убран с сегодняшнего дня и сохранён в «Выборах»'); },
    'n3-zoom': function (el) { var z = Math.max(.7, Math.min(2.4, Math.round(((S.settings.n3z || 1) + +el.getAttribute('data-d') * .15) * 100) / 100)); S.settings.n3z = z; var c = $('.composer3'); if (c) c.style.setProperty('--n3z', z); var l = $('#n3z-v'); if (l) l.textContent = Math.round(z * 100) + '%'; save(); },
    'ord-open': function (el) { ordModal(el.getAttribute('data-o')); },
    'ord-mv': function (el) {
      var key = el.getAttribute('data-o'), D = ORD[key], arr = ordGet(key), i = +el.getAttribute('data-i'), j = i + +el.getAttribute('data-d');
      if (j < 0 || j >= arr.length) return; var t = arr[i]; arr[i] = arr[j]; arr[j] = t; S.settings[D.key] = arr; save(); ordModal(key, true); render();
    },
    'lay-done': function () { UI.layEdit = false; render(); },
    'lay-reset': function () { S.settings.layout = { custom: false, items: {}, hidden: [] }; UI.layEdit = false; save(); render(); },
    'lay-hide': function (el) { var L = S.settings.layout, b = el.getAttribute('data-b'); if (L.hidden.indexOf(b) < 0) L.hidden.push(b); save(); render(); },
    'lay-show': function (el) {
      var L = S.settings.layout, b = el.getAttribute('data-b'); L.hidden = L.hidden.filter(function (x) { return x !== b; });
      var it = layItems(), ids = Object.keys(LAY_DEF).filter(function (id) { return L.hidden.indexOf(id) < 0 && id !== b; }), me = it[b], done = false;
      for (var yy = 0; yy < 80 && !done; yy++) for (var xx = 0; xx + me.w <= 12 && !done; xx++) {
        me.x = xx; me.y = yy;
        if (!ids.some(function (o) { return layHit(me, it[o]); })) done = true;
      }
      L.items = it; save(); render();
    },
    'model-open': function () { modelModal(); },
    'ov-add': function (el) {
      flag('model');
      var L = S.settings.layout; if (!L.custom) { L.custom = true; L.items = layItems(); } UI.layEdit = true;
      L.models.push({ id: uid(), key: el.getAttribute('data-m'), x: 38, y: 60, s: 150, r: 0 }); save(); closeModal(); render();
    },
    'ov-del': function (el) { var L = S.settings.layout, id = el.getAttribute('data-id'); L.models = L.models.filter(function (o) { return o.id !== id; }); save(); render(); },
    'model-pick': function (el) { S.settings.model = el.getAttribute('data-m'); save(); closeModal(); render(); },
    'model-add': function () { $('#file-model').click(); },
    'model-del': function (el) {
      var id = el.getAttribute('data-m'); S.models = S.models.filter(function (m) { return m.id !== id; });
      if (S.settings.model === id) S.settings.model = 'none';
      save(); modelModal(); render();
    },
    'n3-filter': function (el) { UI.nFilter = el.getAttribute('data-f'); render(); },
    'dr-open': function () { var t = $('#n3-text'); if (t) UI.n3.textDraft = t.value; draftSave(); drawOpen(UI.n3.drawData ? { data: UI.n3.drawData } : null); },
    'dr-remove': function () { var t = $('#n3-text'); if (t) UI.n3.textDraft = t.value; UI.n3.drawData = ''; UI.n3.drawn = false; draftSave(); render(); },
    'dr-sz': function (el) { var N = UI.n3; N.size = szFromV(Math.max(0, Math.min(100, vFromSz(N.size) + +el.getAttribute('data-d') * 2))); var s = $('#dr-size'); if (s) s.value = vFromSz(N.size); drPv(); },
    'dr-zoom': function (el) {
      var d = +el.getAttribute('data-d'), w = $('#dr-wrap'); if (!w || !DR) return; var r = w.getBoundingClientRect();
      if (!d) { DR.z = 1; DR.px = 0; DR.py = 0; drView(); } else drZoomAt(DR.z * (d > 0 ? 1.25 : .8), r.left + r.width / 2, r.top + r.height / 2);
    },
    'dr-brush': function (el) { UI.n3.brush = el.getAttribute('data-b'); drRefreshBar(); },
    'dr-color': function (el) { UI.n3.color = el.getAttribute('data-c'); if (UI.n3.brush === 'eraser') UI.n3.brush = 'pencil'; drRefreshBar(); },
    'dr-paper': function (el) { UI.n3.paper = el.getAttribute('data-p'); UI.n3.paperSet = true; drPaper(); drRefreshBar(); },
    'dr-mode': function () { UI.n3.half = !UI.n3.half; var ov = $('#draw-ov'); ov.classList.toggle('half', UI.n3.half); drFit(); drRefreshBar(); },
    'dr-undo': function () { drUndo(); },
    'dr-redo': function () { drRedo(); },
    'dr-clear': function () { if (!DR) return; drPush(); var cv = $('#dr-canvas'); cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); },
    'dr-image': function () { var f = $('#dr-file'); if (!f) { f = document.createElement('input'); f.type = 'file'; f.id = 'dr-file'; f.accept = 'image/*'; f.style.display = 'none'; document.body.appendChild(f); } f.click(); },
    'dr-fl-ok': function () { drFloatCommit(); },
    'dr-fl-x': function () { drFloatCancel(); },
    'n3-draw-edit': function (el) { var n = byId(S.notes, el.getAttribute('data-id')); if (!n || !n.draw) return; UI.n3 = UI.n3 || {}; drawOpen({ data: n.draw, noteId: n.id }); },
    'dr-ok': function () { drClose(true); },
    'dr-cancel': function () { drClose(false); },
    'n3-fav': function (el) { UI.n3.fav = !UI.n3.fav; el.classList.toggle('on', UI.n3.fav); draftSave(); },
    'n3-pin-new': function (el) { UI.n3.pin = !UI.n3.pin; el.classList.toggle('on', UI.n3.pin); draftSave(); },
    'n3-save': function () {
      var N = UI.n3, ta = $('#n3-text'), text = ta ? ta.value.trim() : '', draw = '';
      draw = N.drawData || '';
      if (!text && !draw) { toast('Напиши что-нибудь или нарисуй'); return; }
      var warn = '';
      var now = new Date(), before = dayStats(today()).total, nt = { id: uid(), date: today(), cdate: today(), at: now.getTime(), time: pad(now.getHours()) + ':' + pad(now.getMinutes()), text: text, draw: draw, pinned: N.pin, liked: N.fav };
      if (N.pin || N.fav) nt.markDate = today();
      UI.n3full = false; document.body.classList.remove('n3-fs'); S.notes.push(nt); N.fav = false; N.pin = false; N.drawn = false; N.draw = false; N.drawData = ''; N.textDraft = ''; S.draft = null; save();
      render(); toast('Заметка сохранена');
    },
    'n3-toggle': function (el) { var n = byId(S.notes, el.getAttribute('data-id')); if (!n) return; n.open = !noteOpen(n); save(); render(); },
    'n3-all': function (el) { var o = el.getAttribute('data-o') === '1'; S.notes.forEach(function (n) { n.open = o; }); save(); render(); },
    'n3-like': function (el) { var n = byId(S.notes, el.getAttribute('data-id')); if (!n) return; var b = dayStats(today()).total; n.liked = !n.liked; if ((n.liked || n.pinned) && !n.markDate) n.markDate = today(); save(); var g = dayStats(today()).total - b; render(); if (n.liked && g) gainToast('В избранном!', g); },
    'n3-pin': function (el) { var n = byId(S.notes, el.getAttribute('data-id')); if (!n) return; var b = dayStats(today()).total; n.pinned = !n.pinned; if ((n.liked || n.pinned) && !n.markDate) n.markDate = today(); save(); var g = dayStats(today()).total - b; render(); if (n.pinned && g) gainToast('Закреплено!', g); },
    'n3-del': function (el) { var id = el.getAttribute('data-id'); confirmBox('Удалить эту заметку?', function () { S.notes = S.notes.filter(function (n) { return n.id !== id; }); save(); render(); }); },
    'n3-full-on': function () { var t = $('#n3-text'); UI.n3full = true; var c = $('.composer3'); if (c) c.classList.add('full'); document.body.classList.add('n3-fs'); if (t) setTimeout(function () { t.focus(); }, 60); },
    'n3-full-off': function () { UI.n3full = false; var c = $('.composer3'); if (c) c.classList.remove('full'); document.body.classList.remove('n3-fs'); var t = $('#n3-text'); if (t) t.blur(); },
    'n3-append': function (el) {
      var n = byId(S.notes, el.getAttribute('data-id')); if (!n) return;
      noteEditor({ title: 'Дополнить заметку', value: '', ph: 'Новые мысли…', onSave: function (t) { t = t.trim(); if (!t) return false; var d = new Date(); n.text = (n.text ? n.text + '\n\n' : '') + t; n.edited = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ', ' + fmtLong(today()); save(); render(); } });
    },
    'n3-edit': function (el) {
      var n = byId(S.notes, el.getAttribute('data-id')); if (!n) return;
      noteEditor({ title: 'Заметка', value: n.text || '', ph: 'Текст заметки…', onSave: function (t) { t = t.trim(); if (!t && !n.draw) { toast('Заметка не может быть пустой'); return false; } if (t === (n.text || '')) return; var d = new Date(); n.text = t; n.edited = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ', ' + fmtLong(today()); save(); render(); } });
    },
    'talk-toggle': function () { UI.talkPaused = !UI.talkPaused; talkSync(); talkPaint(); },
    'styles-open': function () { stylesModal(); },
    'sty-tab': function (el) { var nt = el.getAttribute('data-t'); if (nt === UI.stylesTab) return; UI.stylesTab = nt; stylesRefresh(); var sb = $('#modal .sty-body'); if (sb) { var sc0 = sb.querySelectorAll('.sty-sec'); enterAnim(sb, { flat: true, dy: 10, dur: 380, gap: 35 }); if (sc0.length) { /* секции едут по очереди */ } } },
    'fx-tog': function (el) { var f = Object.assign({}, fxOf()), k = el.getAttribute('data-k'); f[k] = !f[k]; S.settings.fxs = f; applyFx(); save(); stylesRefresh(); },
    'prof-toggle': function () { UI.profOpen = !UI.profOpen; if (UI.profOpen) { closePop(); closeHelp(); renderProf(); } else closeProf(); },
    'help-toggle': function () { UI.helpOpen = true; closePop(); closeProf(); renderHelp(); },
    'prof-view': function () { closeProf(); go('profile'); },
    'prof-kpd': function () { closeProf(); go('kpd'); },
    'cloud-cfg': function () {
      cloudLoad();
      formModal({ title: 'Сервер синхронизации', values: { url: CLOUD.url }, fields: [{ key: 'url', label: 'Адрес сервера (например https://life-owl.onrender.com). Пусто — без синхронизации', type: 'text', max: 200 }],
        onSubmit: function (v) { var u = (v.url || '').trim().replace(/\/+$/, ''); if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u; if (u !== CLOUD.url) { CLOUD.token = ''; CLOUD.ver = 0; } CLOUD.url = u; cloudStore(); cloudSetStatus(u ? 'off' : 'off'); if (S) { cloudStart(); render(); } toast(u ? 'Сервер сохранён' : 'Синхронизация выключена'); } });
    },
    'cloud-now': function () { cloudSetStatus('sync'); cloudPull().then(function () { return cloudPush(); }).then(function () { toast(CLOUD.status === 'ok' ? 'Синхронизировано' : cloudLabel(true)); }); },
    logout: function () {
      talkCommit(); UI.talkStart = null; clearInterval(CLOUD.poll); clearTimeout(CLOUD.timer);
      (cloudOn() && CLOUD.token ? cloudPush() : Promise.resolve()).then(function () { CLOUD.token = ''; CLOUD.pw = null; CLOUD.ver = 0; CLOUD.pushedRev = -1; cloudStore(); return flush(); }).then(function () { return window.lifeOwlApi.logout(); }).then(function () { showLogin(); });
    }
  };

  function habitForm(h) {
    formModal({
      title: h ? 'Изменить привычку' : 'Новая привычка',
      values: h ? { name: h.name, goal: h.goal, type: h.type, icon: h.icon } : { type: 'good', icon: '' },
      fields: [{ key: 'name', label: 'Название', type: 'text', required: true }, { key: 'goal', label: 'Цель (например: 2 л в день)', type: 'text' },
        { key: 'type', label: 'Тип', type: 'select', options: [['good', 'Полезная'], ['bad', 'Вредная']] },
        { key: 'icon', label: 'Иконка', type: 'icon' }],
      submit: h ? 'Сохранить' : 'Добавить',
      onSubmit: function (v) {
        if (h) { h.name = v.name; h.goal = v.goal || ''; h.type = v.type || 'good'; h.icon = v.icon || ''; }
        else S.habits.push({ id: uid(), name: v.name, goal: v.goal || '', type: v.type || 'good', icon: v.icon || '', created: today(), log: {} });
        save(); render();
      }
    });
  }

  /* ---------- вход ---------- */
  function showLogin() {
    S = null; USER = '';
    $('#app').classList.add('hidden');
    $('#login').classList.remove('hidden');
    $('#lg-pass').value = '';
    $('#lg-err').textContent = '';
    closePop();
    applySettings();
    closeModal();
  }
  function enterApp(res) {
    S = normalize(res.state);
    USER = res.username;
    cache = { rev: -1, data: null }; ucache = { rev: -1, ix: null };
    UI.popOpen = false; UI.n3 = null;
    applySettings();
    applyFreezes();
    ensureSysHabit(); ensurePinned();
    UI.habDate = today(); UI.noteDate = today(); UI.noteMonth = null; UI.noteEditId = null; UI.projId = null; UI.todayDate = null;
    save();
    $('#login').classList.add('hidden');
    $('#app').classList.remove('hidden');
    go('today');
    cloudStart(); achSchedule();
  }
  function doAuth(mode) {
    var u = $('#lg-user').value, p = $('#lg-pass').value, err = $('#lg-err'), L = window.lifeOwlApi;
    err.textContent = ''; cloudLoad();
    function fail(e) { err.textContent = e || 'Не удалось войти'; }
    function enter(res) { CLOUD.pw = p; CLOUD.pushedRev = -1; enterApp(res); }
    if (mode === 'register') {
      var go = cloudOn() ? cloudAuth('register', u, p) : Promise.resolve({ ok: true, local: true });
      go.then(function (r) {
        if (!r.ok) { fail(r.offline ? 'Нет связи с сервером. Проверь адрес («☁ Сервер») или отключи синхронизацию.' : r.error); return; }
        return L.register(u, p).then(function (res) {
          if (!res || !res.ok) { fail(res && res.error); return; }
          enter(res);
        });
      }).catch(function () { fail('Ошибка связи с приложением'); });
      return;
    }
    L.login(u, p).then(function (res) {
      if (res && res.ok) { enter(res); return; }
      if (!cloudOn()) { fail(res && res.error); return; }
      /* на этом устройстве аккаунта нет — пробуем облако */
      return cloudAuth('login', u, p).then(function (r) {
        if (!r.ok) { fail(r.offline ? 'Нет связи с сервером' : (r.code === 'no_user' ? (res && res.error) : r.error)); return; }
        return cloudApi('/api/state', 'GET').then(function (st) {
          return L.register(r.username || u, p).then(function (loc) {
            if (!loc || !loc.ok) { fail(loc && loc.error === 'Такой пользователь уже есть' ? 'На этом устройстве есть аккаунт с таким именем, но другим паролем' : (loc && loc.error)); return; }
            if (st && st.ok && st.state) { CLOUD.ver = st.ver; cloudStore(); loc.state = st.state; }
            enter(loc);
          });
        });
      });
    }).catch(function () { fail('Ошибка связи с приложением'); });
  }

  /* ---------- события ---------- */
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('dragstart', function (e) { e.preventDefault(); });
  document.addEventListener('selectstart', function (e) {
    var t = e.target;
    if (t && t.nodeType === 1 && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    if (t && t.nodeType === 3 && t.parentNode && (t.parentNode.tagName === 'INPUT' || t.parentNode.tagName === 'TEXTAREA')) return;
    e.preventDefault();
  });

  document.addEventListener('click', function (e) {
    // закрыть меню проекта при клике вне
    var onToggle = e.target.closest('[data-action="menu-toggle"]');
    $$('.menu-wrap.open').forEach(function (m) { if (!onToggle || !m.contains(onToggle)) m.classList.remove('open'); });
    // закрыть плашку серии при клике вне её
    if (UI.profOpen && !e.target.closest('.prof-wrap')) closeProf();
    if (UI.popOpen && !e.target.closest('.streak-wrap') && !e.target.closest('[data-action="open-calendar"]') && !e.target.closest('#modal.open')) closePop();
    var win = e.target.closest('[data-win]');
    if (win) {
      var w = win.getAttribute('data-win');
      if (w === 'min') window.lifeOwlApi.minimize();
      else if (w === 'max') window.lifeOwlApi.toggleMaximize().then(setMaxIcon);
      else if (w === 'full') window.lifeOwlApi.toggleFullscreen();
      else if (w === 'close') { flush().then(function () { window.lifeOwlApi.close(); }, function () { window.lifeOwlApi.close(); }); }
      return;
    }
    var el = e.target.closest('[data-action]');
    if (!el || el.disabled) return;
    var a = el.getAttribute('data-action');
    if (H[a]) {
      if (a === 'menu-toggle') e.stopPropagation();
      H[a](el, e);
      if (window.__loBase !== undefined && /^(hab-filter|hall-tab|hl-tab|proj-filter|proj-tab|ta-int-tab|iq-tab|ch-emo-tab|iq-emo-tab|ta-emo-tab)$/.test(a)) catAnim(a);
    }
  });
  /* смена категории: вкладки остаются на месте, содержимое под ними мягко выплывает по очереди (только opacity/transform) */
  function catAnim(a) {
    var v = $('#view'); if (!v || !v.animate) return;
    var me = v.querySelector('[data-action="' + a + '"]'), top = me; while (top && top.parentNode !== v) top = top.parentNode;
    var root = v; if (v.children.length === 1) { root = v.children[0]; top = me; while (top && top.parentNode !== root) top = top.parentNode; }
    var kids = [].slice.call(root.children).filter(function (e) { return e !== top && e.offsetHeight > 0 && getComputedStyle(e).position !== 'fixed'; });
    kids.slice(0, 6).forEach(function (el, i) { el.animate([{ opacity: 0, transform: 'translate3d(0,14px,0) scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: i * 40, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }); });
  }
  // клик по меню проекта: закрыть после выбора
  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'hab-date') {
      var v = e.target.value;
      if (v && v <= today() && v >= habMin()) { UI.habDate = v; } render();
    }
    if (e.target && e.target.id === 'file-bg') {
      var fb = e.target.files && e.target.files[0];
      if (fb && S) loadBgImage(fb, function (url) { S.settings.look.bgImage = url; S.settings.look.bgX = 0; S.settings.look.bgY = 0; S.settings.look.bgScale = 100; S.settings.look.bgRot = 0; if (S.settings.look.bgOpacity == null) S.settings.look.bgOpacity = 60; applyLook(); save(); render(); });
      e.target.value = '';
    }
    if (e.target && e.target.id === 'file-model') {
      var fm = e.target.files && e.target.files[0];
      if (fm && S) {
        if (fm.size > 2 * 1024 * 1024) toast('Файл больше 2 МБ');
        else resizeImage(fm, 256, function (url) { var id = uid(); S.models.push({ id: id, name: (fm.name || 'Моя').replace(/\.[^.]+$/, '').slice(0, 20), data: url }); S.settings.model = id; save(); modelModal(); render(); });
      }
      e.target.value = '';
    }
    if (e.target && e.target.id === 'file-hall') {
      var fh = e.target.files && e.target.files[0];
      if (fh && S && UI.hall && UI.hall.edit) resizeImageMax(fh, 560, 560, .86, function (url) { UI.hall.edit.photo = url; weRefresh(); });
      e.target.value = '';
    }
    if (e.target && e.target.id === 'file-avatar') {
      var f = e.target.files && e.target.files[0];
      if (f && S) resizeImage(f, 160, function (url) { S.profile.avatar = url; save(); render(); });
      e.target.value = '';
    }
  });
  /* ---------- черновик заметки (сохраняется между вкладками и запусками) ---------- */
  function draftSave() {
    var N = UI.n3; if (!N || !S) return;
    var any = (N.textDraft || '').trim() || N.drawData || N.fav || N.pin;
    S.draft = any ? { textDraft: N.textDraft || '', fav: !!N.fav, pin: !!N.pin, drawData: N.drawData || '', drawn: !!N.drawData, paper: N.paper, brush: N.brush, color: N.color, size: N.size } : null;
    save();
  }
  var draftTimer = 0;
  document.addEventListener('input', function (e) {
    if (e.target.id !== 'n3-text' || !UI.n3) return;
    UI.n3.textDraft = e.target.value; clearTimeout(draftTimer); draftTimer = setTimeout(draftSave, 500);
  });
  window.addEventListener('beforeunload', function () { var t = $('#n3-text'); if (t && UI.n3) { UI.n3.textDraft = t.value; draftSave(); } });
  /* ---------- рисование: полный экран / пол-экрана ---------- */
  var DRI = {
    pencil: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
    pen: '<path d="M12 3l5 8-3 8h-4l-3-8z"/><path d="M12 12v4"/><circle cx="12" cy="9.5" r="1.2"/><path d="M8 21h8"/>',
    marker: '<path d="M5 18l3-1 9-9-2-2-9 9z"/><path d="M15 6l2 2 2-2-2-2z"/><path d="M4 21h9"/>',
    soft: '<path d="M20 4c-6 1-10 5-11 9l2 2c4-1 8-5 9-11z"/><path d="M9 14c-3 0-4 2-4 4 0 1-1 2-2 2 3 1 7 0 7-4"/>',
    spray: '<rect x="7" y="10" width="9" height="11" rx="2"/><path d="M9 10V7h5v3M10 4h3"/><path d="M18 6h2M18 9l2 1M18 3l2-1"/>',
    eraser: '<path d="M4 15l8-9 8 8-5 5H8z"/><path d="M9 11l7 7"/><path d="M13 20h8"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    check: '<path d="M5 12l5 5 9-10"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    half: '<rect x="3" y="12" width="18" height="8" rx="2"/><path d="M3 8h18"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'
  };
  function dri(k) { return '<svg viewBox="0 0 24 24" class="dr-svg">' + DRI[k] + '</svg>'; }
  var BRUSHES = [['pencil', 'Карандаш'], ['pen', 'Каллиграфическое перо'], ['marker', 'Маркер'], ['soft', 'Мягкая кисть'], ['spray', 'Спрей'], ['eraser', 'Ластик']];
  var PAPERS = [['none', 'Прозрачная'], ['dark', 'Тёмная'], ['white', 'Белая'], ['kraft', 'Крафт']];
  var PAPER_COL = { none: 'transparent', dark: '#161a3e', white: '#ffffff', kraft: '#d8b98a' };
  var DR_COLS = ['#ffffff', '#1c1f3a', '#ff4d4d', '#ff9a3c', '#ffd23f', '#4be08d', '#6fd0ff', '#6a5cff', '#ff7bb8', '#8a5a3c'];
  var DR = null;
  function isLight() { return document.body.getAttribute('data-bg') === 'light-matte'; }
  function drTop() {
    var N = UI.n3, ed = DR && DR.edit;
    function b(a, k, t, on) { return '<button class="dr-t' + (on ? ' on' : '') + '" data-action="' + a + '" title="' + t + '">' + dri(k) + '</button>'; }
    return '<div class="dr-grp">' + b('dr-undo', 'undo', 'Отменить (Ctrl+Z)') + b('dr-redo', 'redo', 'Вернуть (Ctrl+Y)') + b('dr-clear', 'trash', 'Очистить всё') + '</div>' +
      '<div class="dr-grp">' + b('dr-image', 'image', 'Вставить изображение') + '</div>' +
      '<div class="dr-grp dr-zoom"><button class="dr-t" data-action="dr-zoom" data-d="-1" title="Отдалить">−</button><button class="chip-t" data-action="dr-zoom" data-d="0" id="dr-zv" title="Сбросить вид">' + Math.round((DR ? DR.z : 1) * 100) + '%</button><button class="dr-t" data-action="dr-zoom" data-d="1" title="Приблизить">＋</button></div>' +
      (ed ? '' : '<div class="dr-grp">' + PAPERS.map(function (p) { return '<button class="chip-t ' + (N.paper === p[0] ? 'on' : '') + '" data-action="dr-paper" data-p="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div>') +
      '<div class="dr-grp dr-end">' + b('dr-mode', N.half ? 'full' : 'half', N.half ? 'На весь экран' : 'Пол-экрана') + '<button class="btn-soft sm" data-action="dr-cancel">Закрыть без сохранения</button><button class="btn-primary sm" data-action="dr-ok">' + dri('check') + ' Готово</button></div>';
  }
  function drSide() {
    var N = UI.n3, cols = DR_COLS.map(function (c) { return '<button class="dot ' + (N.color === c ? 'on' : '') + '" style="background:' + c + '" data-action="dr-color" data-c="' + c + '"></button>'; }).join('');
    return '<div class="dr-tools">' + BRUSHES.map(function (b) { return '<button class="dr-b ' + (N.brush === b[0] ? 'on' : '') + '" data-action="dr-brush" data-b="' + b[0] + '" title="' + b[1] + '">' + dri(b[0]) + '</button>'; }).join('') + '</div>' +
      '<div class="dr-size"><span class="dr-l">Размер</span><button class="dr-t sm" data-action="dr-sz" data-d="1" title="Толще">＋</button><div class="dr-slide"><input type="range" min="0" max="100" step="1" value="' + vFromSz(N.size) + '" id="dr-size"></div><button class="dr-t sm" data-action="dr-sz" data-d="-1" title="Тоньше">−</button><div class="dr-prev"><i id="dr-pv"></i></div><b id="dr-sv">' + fmtSz(N.size) + '</b></div>' +
      '<div class="dr-cols">' + cols + '<label class="dot custom"><input type="color" id="dr-col" value="' + N.color + '"><span>+</span></label></div>';
  }
  /* размер кисти: от 0,25 до ~70 px, шаг плавный (степенная шкала) */
  function szFromV(v) { return Math.round(0.25 * Math.pow(1.0575, v) * 100) / 100; }
  function vFromSz(s) { return Math.max(0, Math.min(100, Math.round(Math.log(Math.max(.25, s) / 0.25) / Math.log(1.0575)))); }
  function fmtSz(s) { return s < 10 ? String(Math.round(s * 100) / 100) : String(Math.round(s * 10) / 10); }
  function drView() { var cv = $('#dr-canvas'); if (cv && DR) cv.style.transform = 'translate(' + DR.px + 'px,' + DR.py + 'px) scale(' + DR.z + ')'; var z = $('#dr-zv'); if (z && DR) z.textContent = Math.round(DR.z * 100) + '%'; }
  function drZoomAt(nz, cx, cy) {
    var cv = $('#dr-canvas'); if (!cv || !DR) return; nz = Math.max(.25, Math.min(14, nz)); var k = nz / DR.z, r = cv.getBoundingClientRect();
    DR.px += (cx - r.left) * (1 - k); DR.py += (cy - r.top) * (1 - k); DR.z = nz; drView();
  }
  function drPv() { var N = UI.n3, p = $('#dr-pv'), v = $('#dr-sv'); if (p) { var d = Math.max(2, Math.min(52, N.size * (DR ? DR.z : 1))); p.style.width = p.style.height = d + 'px'; p.style.background = N.brush === 'eraser' ? 'transparent' : N.color; p.style.border = N.brush === 'eraser' ? '1px dashed currentColor' : 'none'; } if (v) v.textContent = fmtSz(N.size); }
  function drRefreshBar() { var b = $('#dr-bar'), s = $('#dr-side'); if (b) b.innerHTML = drTop(); if (s) { s.innerHTML = drSide(); drPv(); } }
  function drFit() {
    var cv = $('#dr-canvas'), wrap = $('#dr-wrap'); if (!cv || DR.edit) return;
    var w = wrap.clientWidth, h = wrap.clientHeight, tmp = null;
    if (cv.width > 2 && cv.height > 2) { tmp = document.createElement('canvas'); tmp.width = cv.width; tmp.height = cv.height; tmp.getContext('2d').drawImage(cv, 0, 0); }
    cv.width = w; cv.height = h; if (tmp) cv.getContext('2d').drawImage(tmp, 0, 0);
  }
  function drPaper() { var cv = $('#dr-canvas'); if (!cv) return; cv.style.background = PAPER_COL[UI.n3.paper] || 'transparent'; if (UI.n3.paper === 'none') cv.style.background = 'repeating-conic-gradient(#8a90c8 0% 25%, #6d73ab 0% 50%) 50% / 24px 24px'; }
  /* opts: {data, noteId}: открыть уже сохранённый рисунок для правки */
  function drawOpen(opts) {
    opts = opts || {}; var N = UI.n3, light = isLight();
    N.brush = N.brush || 'pencil'; if (!N.paperSet) { N.paper = light ? 'white' : 'dark'; if (light && (N.color === '#ffffff' || !N.color)) N.color = '#1c1f3a'; if (!light && N.color === '#1c1f3a') N.color = '#ffffff'; }
    if (!N.color) N.color = light ? '#1c1f3a' : '#ffffff';
    var ov = document.createElement('div'); ov.id = 'draw-ov'; ov.className = (N.half ? 'half ' : '') + (light ? 'lt' : '');
    DR = { strokes: 0, undo: [], redo: [], drawing: false, last: null, edit: !!opts.data, noteId: opts.noteId || null, fl: null, z: 1, px: 0, py: 0, tp: {} };
    ov.innerHTML = '<div class="dr-top" id="dr-bar">' + drTop() + '</div><div class="dr-main"><aside class="dr-side" id="dr-side">' + drSide() + '</aside><div class="dr-wrap" id="dr-wrap"><canvas id="dr-canvas" width="2" height="2"></canvas><i id="dr-cur"></i></div></div>';
    document.body.appendChild(ov); drPv();
    if (opts.data) {
      var im = new Image(); im.onload = function () {
        var cv = $('#dr-canvas'), wrap = $('#dr-wrap'); if (!cv) return; cv.width = im.naturalWidth; cv.height = im.naturalHeight;
        var sc = Math.min(wrap.clientWidth / cv.width, wrap.clientHeight / cv.height, 1.6); cv.style.width = Math.round(cv.width * sc) + 'px'; cv.style.height = Math.round(cv.height * sc) + 'px'; cv.classList.add('fixed');
        cv.getContext('2d').drawImage(im, 0, 0); drPaper(); cv.style.background = 'repeating-conic-gradient(#8a90c8 0% 25%, #6d73ab 0% 50%) 50% / 24px 24px';
      }; im.src = opts.data;
    } else { drFit(); drPaper(); if (N.drawData) { var im2 = new Image(); im2.onload = function () { var c2 = $('#dr-canvas'); if (c2) c2.getContext('2d').drawImage(im2, 0, 0); }; im2.src = N.drawData; } }
  }
  function drClose(ok) {
    var ov = $('#draw-ov'); if (!ov) return;
    if (DR && DR.fl) drFloatCommit();
    if (ok && !DR.edit && !DR.strokes) { ok = false; toast('Пустой рисунок не сохранён'); }
    if (ok) {
      var cv = $('#dr-canvas'), out = document.createElement('canvas'); out.width = cv.width; out.height = cv.height; var g = out.getContext('2d');
      if (!DR.edit && UI.n3.paper !== 'none') { g.fillStyle = PAPER_COL[UI.n3.paper]; g.fillRect(0, 0, out.width, out.height); }
      g.drawImage(cv, 0, 0);
      if (out.width > 1400) { var sc = 1400 / out.width, o2 = document.createElement('canvas'); o2.width = 1400; o2.height = Math.round(out.height * sc); o2.getContext('2d').drawImage(out, 0, 0, o2.width, o2.height); out = o2; }
      var url = out.toDataURL('image/png'), nid = DR.noteId;
      if (nid) { var nn = byId(S.notes, nid); if (nn) { nn.draw = url; nn.open = true; save(); } }
      else { UI.n3.drawData = url; UI.n3.drawn = true; var t = $('#n3-text'); if (t) UI.n3.textDraft = t.value; draftSave(); }
    }
    ov.remove(); DR = null; render();
  }
  function drPt(e) { var c = $('#dr-canvas'), r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * c.width / r.width, y: (e.clientY - r.top) * c.height / r.height }; }
  function drPush() { var cv = $('#dr-canvas'); DR.undo.push(cv.getContext('2d').getImageData(0, 0, cv.width, cv.height)); if (DR.undo.length > 14) DR.undo.shift(); DR.redo = []; }
  function drUndo() { if (!DR || !DR.undo.length) return; var cv = $('#dr-canvas'), g = cv.getContext('2d'); DR.redo.push(g.getImageData(0, 0, cv.width, cv.height)); g.putImageData(DR.undo.pop(), 0, 0); }
  function drRedo() { if (!DR || !DR.redo.length) return; var cv = $('#dr-canvas'), g = cv.getContext('2d'); DR.undo.push(g.getImageData(0, 0, cv.width, cv.height)); g.putImageData(DR.redo.pop(), 0, 0); }
  function drStroke(g, a, b, pr) {
    var N = UI.n3, sz = N.size * (pr || 1); g.lineCap = 'round'; g.lineJoin = 'round'; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.shadowBlur = 0; g.strokeStyle = N.color; g.fillStyle = N.color; g.lineWidth = sz;
    if (N.brush === 'eraser') { g.globalCompositeOperation = 'destination-out'; g.lineWidth = sz * 2; }
    else if (N.brush === 'marker') { g.globalAlpha = .4; g.lineWidth = sz * 2.2; g.lineCap = 'square'; }
    else if (N.brush === 'soft') { g.shadowBlur = sz * 1.4; g.shadowColor = N.color; }
    else if (N.brush === 'pen') {
      var w = Math.max(2, sz * 1.6), ox = Math.cos(Math.PI / 4) * w / 2, oy = -Math.sin(Math.PI / 4) * w / 2;
      g.beginPath(); g.moveTo(a.x - ox, a.y - oy); g.lineTo(a.x + ox, a.y + oy); g.lineTo(b.x + ox, b.y + oy); g.lineTo(b.x - ox, b.y - oy); g.closePath(); g.fill(); g.lineWidth = 1; g.stroke(); return;
    }
    if (N.brush === 'spray') { for (var i = 0; i < 14; i++) { var an = Math.random() * 6.28, rr = Math.random() * sz * 2.2; g.fillRect(b.x + Math.cos(an) * rr, b.y + Math.sin(an) * rr, 1.6, 1.6); } return; }
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.globalAlpha = 1; g.shadowBlur = 0; g.globalCompositeOperation = 'source-over';
  }
  /* вставка изображения: двигаем и масштабируем, потом «Вставить» */
  function drFloatStart(url) {
    if (!DR) return; if (DR.fl) drFloatCommit();
    var im = new Image(); im.onload = function () {
      var wrap = $('#dr-wrap'), cv = $('#dr-canvas'); if (!wrap || !cv || !DR) return;
      var cr = cv.getBoundingClientRect(), wr = wrap.getBoundingClientRect(), mw = cr.width * .6, mh = cr.height * .6, sc = Math.min(mw / im.naturalWidth, mh / im.naturalHeight, 1), w = im.naturalWidth * sc, h = im.naturalHeight * sc;
      var el = document.createElement('div'); el.id = 'dr-float'; el.innerHTML = '<img alt="" src="' + url + '"><span class="drf-rs"></span><div class="drf-bar"><button data-action="dr-fl-ok" title="Вставить (Enter)">' + dri('check') + '</button><button data-action="dr-fl-x" title="Отмена (Esc)">' + dri('x') + '</button></div>';
      el.style.cssText = 'left:' + (cr.left - wr.left + (cr.width - w) / 2) + 'px;top:' + (cr.top - wr.top + (cr.height - h) / 2) + 'px;width:' + w + 'px;height:' + h + 'px';
      wrap.appendChild(el); DR.fl = { el: el, im: im, ar: im.naturalWidth / im.naturalHeight };
    }; im.src = url;
  }
  function drFloatCommit() {
    var f = DR && DR.fl; if (!f) return; var cv = $('#dr-canvas'), cr = cv.getBoundingClientRect(), er = f.el.getBoundingClientRect(), k = cv.width / cr.width;
    DR.strokes++; drPush(); cv.getContext('2d').drawImage(f.im, (er.left - cr.left) * k, (er.top - cr.top) * k, er.width * k, er.height * k); f.el.remove(); DR.fl = null;
  }
  function drFloatCancel() { if (DR && DR.fl) { DR.fl.el.remove(); DR.fl = null; } }
  /* приближение и перемещение холста: колесо, пробел+тяни / средняя кнопка, два пальца */
  document.addEventListener('wheel', function (e) {
    if (!DR || !(e.target.closest && e.target.closest('#dr-wrap'))) return; e.preventDefault();
    drZoomAt(DR.z * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016)), e.clientX, e.clientY);
  }, { passive: false });
  document.addEventListener('keydown', function (e) { if (DR && e.code === 'Space' && !/INPUT|TEXTAREA/.test((e.target.tagName || ''))) { DR.space = true; var w = $('#dr-wrap'); if (w) w.classList.add('pan'); e.preventDefault(); } }, true);
  document.addEventListener('keyup', function (e) { if (DR && e.code === 'Space') { DR.space = false; var w = $('#dr-wrap'); if (w) w.classList.remove('pan'); } }, true);
  function tpDist() { var k = Object.keys(DR.tp), a = DR.tp[k[0]], b = DR.tp[k[1]]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  document.addEventListener('pointerdown', function (e) {
    if (!DR || !(e.target.closest && e.target.closest('#dr-wrap')) || e.target.closest('#dr-float')) return;
    if (e.pointerType === 'touch') {
      DR.tp[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (Object.keys(DR.tp).length === 2) {
        if (DR.drawing) { DR.drawing = false; var cv0 = $('#dr-canvas'); if (DR.undo.length) { cv0.getContext('2d').putImageData(DR.undo.pop(), 0, 0); DR.strokes = Math.max(0, DR.strokes - 1); } }
        var t0 = tpDist(); DR.pinch = { d: t0.d, x: t0.x, y: t0.y }; e.preventDefault(); e.stopPropagation(); return;
      }
    }
    if (e.button === 1 || DR.space) { DR.pan = { sx: e.clientX, sy: e.clientY, px: DR.px, py: DR.py }; e.preventDefault(); e.stopPropagation(); }
  }, true);
  document.addEventListener('pointermove', function (e) {
    if (!DR) return;
    DR.mx = e.clientX; DR.my = e.clientY; DR.mt = e.pointerType; DR.mo = !!(e.target.closest && e.target.closest('#dr-wrap') && !e.target.closest('#dr-float'));
    if (!DR.raf) DR.raf = requestAnimationFrame(function () {
      DR.raf = 0; var ring = $('#dr-cur'), cv = $('#dr-canvas'); if (!ring || !cv) return;
      if (DR.mt !== 'touch' && DR.mo && !DR.space) {
        var N = UI.n3, wr = DR.wr || (DR.wr = $('#dr-wrap').getBoundingClientRect()), cw = DR.cw || (DR.cw = cv.getBoundingClientRect().width), m = N.brush === 'eraser' ? 2 : N.brush === 'marker' ? 2.2 : N.brush === 'spray' ? 4.4 : N.brush === 'pen' ? 1.6 : 1;
        var dia = Math.max(3, N.size * m * (cw / cv.width)), key = Math.round(dia * 10) + N.brush;
        if (DR.rk !== key) {
          DR.rk = key; ring.style.width = dia + 'px'; ring.style.height = dia + 'px'; ring.style.borderStyle = N.brush === 'eraser' ? 'dashed' : 'solid';
          /* системный курсор рисуется самой ОС без задержки; кольцо на JS — только для очень больших кистей */
          if (dia <= 118) { var D = Math.ceil(dia) + 6, c = D / 2, dash = N.brush === 'eraser' ? ' stroke-dasharray="3 2"' : ''; DR.cur = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + D + '" height="' + D + '"><circle cx="' + c + '" cy="' + c + '" r="' + (dia / 2 + 1) + '" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="3"/><circle cx="' + c + '" cy="' + c + '" r="' + (dia / 2 + 1) + '" fill="none" stroke="#fff" stroke-width="1.5"' + dash + '/><circle cx="' + c + '" cy="' + c + '" r="1.4" fill="#fff"/></svg>') + '") ' + c + ' ' + c + ', crosshair'; } else DR.cur = '';
          cv.style.cursor = DR.cur || 'none';
        }
        ring.style.opacity = '0';
        if (!DR.cur) { ring.style.transform = 'translate3d(' + (DR.mx - wr.left - dia / 2) + 'px,' + (DR.my - wr.top - dia / 2) + 'px,0)'; ring.style.opacity = '1'; }
      } else ring.style.opacity = '0';
    });
    if (DR.tp && DR.tp[e.pointerId]) {
      DR.tp[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (DR.pinch && Object.keys(DR.tp).length >= 2) { var t1 = tpDist(); DR.px += t1.x - DR.pinch.x; DR.py += t1.y - DR.pinch.y; drZoomAt(DR.z * t1.d / DR.pinch.d, t1.x, t1.y); DR.pinch = { d: t1.d, x: t1.x, y: t1.y }; e.preventDefault(); e.stopPropagation(); return; }
    }
    if (DR.pan) { DR.px = DR.pan.px + e.clientX - DR.pan.sx; DR.py = DR.pan.py + e.clientY - DR.pan.sy; drView(); e.stopPropagation(); }
  }, true);
  function drUp(e) { if (!DR) return; DR.wr = DR.cw = null; if (DR.tp) { delete DR.tp[e.pointerId]; if (Object.keys(DR.tp).length < 2) DR.pinch = null; } DR.pan = null; }
  document.addEventListener('pointerup', drUp, true); document.addEventListener('pointercancel', drUp, true);
  var FD = null;
  document.addEventListener('pointerdown', function (e) {
    if (!DR) return;
    var fl = e.target.closest && e.target.closest('#dr-float');
    if (fl && !e.target.closest('.drf-bar')) { var rs = e.target.closest('.drf-rs'); FD = { rs: !!rs, sx: e.clientX, sy: e.clientY, l: fl.offsetLeft, t: fl.offsetTop, w: fl.offsetWidth, h: fl.offsetHeight }; e.preventDefault(); try { fl.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } return; }
    if (e.target.id !== 'dr-canvas') return;
    var N = UI.n3, g = e.target.getContext('2d'), p = drPt(e); drPush(); DR.strokes++;
    DR.drawing = true; DR.last = p; try { e.target.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
    drStroke(g, p, { x: p.x + .01, y: p.y }, e.pointerType === 'pen' ? Math.max(.3, e.pressure * 1.6) : 1);
  });
  document.addEventListener('pointermove', function (e) {
    if (FD && DR && DR.fl) {
      var dx = e.clientX - FD.sx, dy = e.clientY - FD.sy, el = DR.fl.el;
      if (FD.rs) { var w = Math.max(30, FD.w + dx); el.style.width = w + 'px'; el.style.height = (w / DR.fl.ar) + 'px'; } else { el.style.left = (FD.l + dx) + 'px'; el.style.top = (FD.t + dy) + 'px'; }
      return;
    }
    if (!DR || !DR.drawing || e.target.id !== 'dr-canvas') return;
    var p = drPt(e); drStroke(e.target.getContext('2d'), DR.last, p, e.pointerType === 'pen' ? Math.max(.3, e.pressure * 1.6) : 1); DR.last = p;
  });
  document.addEventListener('pointerup', function () { FD = null; if (DR) DR.drawing = false; });
  document.addEventListener('keydown', function (e) {
    if (!DR) return; var k = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && (k === 'z' || k === 'я') && !e.shiftKey) { e.preventDefault(); drUndo(); }
    else if (ctrl && (k === 'y' || k === 'н' || ((k === 'z' || k === 'я') && e.shiftKey))) { e.preventDefault(); drRedo(); }
    else if (e.key === 'Enter' && DR.fl) { e.preventDefault(); drFloatCommit(); }
    else if (e.key === 'Escape' && DR.fl) { e.preventDefault(); e.stopPropagation(); drFloatCancel(); }
  }, true);
  document.addEventListener('input', function (e) {
    if (e.target.id === 'dr-size' && UI.n3) { UI.n3.size = szFromV(+e.target.value); drPv(); }
    if (e.target.id === 'dr-col' && UI.n3) { UI.n3.color = e.target.value; drPv(); }
  });
  document.addEventListener('change', function (e) {
    if (e.target.id !== 'dr-file' || !DR) return; var f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    var rd = new FileReader(); rd.onload = function () { drFloatStart(rd.result); }; rd.readAsDataURL(f);
  });
  document.addEventListener('focusin', function (e) { if (e.target.id === 'n3-text' && window.matchMedia('(pointer: coarse)').matches && !UI.n3full) H['n3-full-on'](); });
  var OD = null;
  document.addEventListener('pointerdown', function (e) {
    if (!UI.layEdit || !S || e.button > 0 || e.target.closest('.ov-x')) return;
    var box = e.target.closest('.ov.edit'); if (!box) return;
    var o = byId(S.settings.layout.models, box.getAttribute('data-ov')); if (!o) return;
    var grid = $('#lgrid'), r = box.getBoundingClientRect();
    OD = { o: o, box: box, grid: grid, gw: grid.clientWidth, gh: grid.clientHeight, sx: e.clientX, sy: e.clientY, s0: Object.assign({}, o), cx: r.left + r.width / 2, cy: r.top + r.height / 2,
      mode: e.target.closest('.ov-rs') ? 'sc' : e.target.closest('.ov-rot') ? 'rot' : 'mv' };
    e.preventDefault(); try { box.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
  });
  document.addEventListener('pointermove', function (e) {
    if (!OD) return;
    var o = OD.o, s0 = OD.s0, dx = e.clientX - OD.sx, dy = e.clientY - OD.sy;
    if (OD.mode === 'mv') { o.x = Math.max(-10, Math.min(105, s0.x + dx / OD.gw * 100)); o.y = Math.max(-40, Math.min(OD.gh + 100, s0.y + dy)); }
    else if (OD.mode === 'sc') o.s = Math.round(Math.max(40, Math.min(800, s0.s + (dx + dy) / 2)));
    else { var ang = Math.atan2(e.clientY - OD.cy, e.clientX - OD.cx) * 180 / Math.PI + 90; o.r = Math.round(e.shiftKey ? Math.round(ang / 15) * 15 : ang); }
    OD.box.style.cssText = ovStyle(o);
  });
  function odEnd() { if (OD) { OD = null; save(); } }
  document.addEventListener('pointerup', odEnd); document.addEventListener('pointercancel', odEnd);
  /* перетаскивание и изменение размера блоков (мышь/перо/палец) */
  var LD = null, lpT = 0, lpX = 0, lpY = 0;
  document.addEventListener('pointerdown', function (e) {
    clearTimeout(lpT);
    if (!S || UI.layEdit || UI.view !== 'today' || e.button > 0 || e.target.closest('button, input, textarea, a, .modal, .fab-dock')) return;
    if (!e.target.closest('.today') || UI.todayDate) return;
    lpX = e.clientX; lpY = e.clientY;
    lpT = setTimeout(function () { H['lay-edit'](); }, 650);
  });
  document.addEventListener('pointermove', function (e) { if (lpT && (Math.abs(e.clientX - lpX) > 8 || Math.abs(e.clientY - lpY) > 8)) { clearTimeout(lpT); lpT = 0; } });
  document.addEventListener('pointerup', function () { clearTimeout(lpT); lpT = 0; });
  document.addEventListener('pointerdown', function (e) {
    if (!UI.layEdit || !S || e.button > 0) return;
    var rs = e.target.closest('.lb-rs'); if (e.target.closest('.lb-x')) return;
    var box = e.target.closest('.lb'); if (!box || e.target.closest('.ov')) return;
    var grid = $('#lgrid'), id = box.getAttribute('data-b'), it = layItems();
    LD = { id: id, c: rs ? rs.getAttribute('data-c') : '', mode: rs ? 'rs' : 'mv', sx: e.clientX, sy: e.clientY, o: Object.assign({}, it[id]), items: it, grid: grid, colW: grid.clientWidth / 12, box: box };
    e.preventDefault(); try { box.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
    box.classList.add('drag');
    if (LD.mode === 'mv') { LD.ghost = document.createElement('div'); LD.ghost.className = 'lb-ghost'; LD.ghost.style.cssText = layStyle(it[id]); grid.insertBefore(LD.ghost, grid.firstChild); }
  });
  document.addEventListener('pointermove', function (e) {
    if (!LD) return;
    var dc = Math.round((e.clientX - LD.sx) / LD.colW), dr = Math.round((e.clientY - LD.sy) / LROW), it = LD.items, me = it[LD.id], o = LD.o, mn = LAY_MIN[LD.id];
    Object.keys(it).forEach(function (k) { if (k !== LD.id) it[k] = Object.assign({}, (S.settings.layout.items || {})[k] || LAY_DEF[k]); });
    if (LD.mode === 'mv') { me.x = Math.max(0, Math.min(12 - o.w, o.x + dc)); me.y = Math.max(0, o.y + dr); }
    else {
      var cc = LD.c, nx = o.x, ny = o.y, nw = o.w, nh = o.h;
      if (cc.indexOf('e') >= 0) nw = Math.max(mn[0], Math.min(12 - o.x, o.w + dc));
      if (cc.indexOf('w') >= 0) { var rr = o.x + o.w; nx = Math.max(0, Math.min(rr - mn[0], o.x + dc)); nw = rr - nx; }
      if (cc.indexOf('s') >= 0) nh = Math.max(mn[1], o.h + dr);
      if (cc.indexOf('n') >= 0) { var bb = o.y + o.h; ny = Math.max(0, Math.min(bb - mn[1], o.y + dr)); nh = bb - ny; }
      me.x = nx; me.y = ny; me.w = nw; me.h = nh;
    }
    var ids = Object.keys(LAY_DEF).filter(function (id) { return S.settings.layout.hidden.indexOf(id) < 0; }), Hh = 0;
    layResolve(it, ids, LD.id);
    ids.forEach(function (id) { var el = LD.grid.querySelector('.lb[data-b="' + id + '"]'); if (el && !(LD.mode === 'mv' && id === LD.id)) el.style.cssText = layStyle(it[id]); Hh = Math.max(Hh, it[id].y + it[id].h); });
    if (LD.mode === 'mv') { LD.ghost.style.cssText = layStyle(me); LD.box.style.transform = 'translate(' + (e.clientX - LD.sx) + 'px,' + (e.clientY - LD.sy) + 'px) scale(1.03)'; }
    LD.grid.style.height = (Hh + (LD.mode === 'mv' ? 2 : 0)) * LROW + 'px';
  });
  function layEnd() {
    if (!LD) return;
    S.settings.layout.items = LD.items; var b = LD.grid.querySelector('.drag'); if (b) { b.classList.remove('drag'); b.style.transform = ''; } if (LD.ghost) LD.ghost.remove();
    LD = null; save(); render();
  }
  document.addEventListener('pointerup', layEnd); document.addEventListener('pointercancel', layEnd);
  // живое применение цветов и ползунков из «Внешнего вида»
  /* Перекраска всего текста/цветов на каждое движение ползунка заставляла перерисовывать весь экран по 60-120 раз в секунду
     и сохранять данные — отсюда зависание. Теперь живое применение не чаще ~14 раз в секунду, сохранение — после паузы. */
  var lkT = 0, lkTm = 0, lkSv = 0;
  function lookLive() {
    var n = performance.now();
    if (n - lkT >= 70) { lkT = n; applyLook(); } else { clearTimeout(lkTm); lkTm = setTimeout(function () { lkT = performance.now(); applyLook(); }, 70); }
    clearTimeout(lkSv); lkSv = setTimeout(function () { applyLook(); save(); }, 350);
  }
  document.addEventListener('input', function (e) {
    var t = e.target, k = t && t.getAttribute && t.getAttribute('data-look');
    if (!k || !S) return;
    S.settings.look[k] = t.type === 'range' ? +t.value : t.value;
    if (k === 'waveCol' && t.nextElementSibling) t.nextElementSibling.style.setProperty('--c', t.value);
    lookLive();
    if (t.type === 'range') { var rv = t.parentNode.querySelector('.rv'); if (rv) rv.textContent = t.value + '%'; }
    else { var row = t.closest('.sw-row'); if (row) $$('.sw.on', row).forEach(function (b) { b.classList.remove('on'); }); }
  });
  document.addEventListener('input', function (e) { if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-cap')) capsCalc(); });
  window.addEventListener('resize', function () {
    clearTimeout(window._rz);
    window._rz = setTimeout(function () { if (S) { fitCharts(); chartReg.forEach(attachHover); } }, 160);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if ($('#modal').classList.contains('open')) closeModal();
      else if (UI.popOpen) closePop();
      else if (UI.profOpen) closeProf();
      else if (UI.helpOpen) closeHelp();
    }
    if (e.key === 'Enter' && !$('#login').classList.contains('hidden')) doAuth('login');
    // Enter в «Разговорах с собой» сохраняет запись, Shift+Enter — перенос строки
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target && e.target.id === 'note-text') {
      e.preventDefault();
      H['note-save']();
    }
  });
  function setMaxIcon(isMax) {
    var b = $('[data-win="max"]');
    if (b) { b.innerHTML = '<svg viewBox="0 0 24 24">' + (isMax ? SVG.restore : SVG.maxi) + '</svg>'; b.title = isMax ? 'Свернуть в окно' : 'Развернуть'; }
  }
  window.lifeOwlApi.onMaximizeChange(setMaxIcon);
  document.addEventListener('dblclick', function (e) {
    if (e.target.closest && (e.target.closest('.logo') || e.target.id === 'view' === false && e.target.classList && e.target.classList.contains('topbar'))) window.lifeOwlApi.toggleFullscreen();
  });

  $('#btn-login').addEventListener('click', function () { doAuth('login'); });
  $('#btn-register').addEventListener('click', function () { doAuth('register'); });

  /* ограничитель скорости прокрутки: слишком быстрый «взмах» гасится плавно, чтобы картинки успевали прорисоваться */
  (function () {
    var v = $('#view'); if (!v) return; var last = v.scrollTop, lt = performance.now(), touching = false, own = false, vel = 0, CAP = 2.1;
    document.addEventListener('touchstart', function (e) { if (v.contains(e.target)) { touching = true; own = false; } }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function (n) { document.addEventListener(n, function () { touching = false; }, { passive: true }); });
    function step(t) { if (!own) return; var dt = Math.min(34, t - lt); lt = t; var before = v.scrollTop; v.scrollTop = before + vel * dt; vel *= Math.pow(.93, dt / 16.7); last = v.scrollTop; if (Math.abs(vel) < .04 || last === before) { own = false; return; } requestAnimationFrame(step); }
    v.addEventListener('scroll', function () {
      var t = performance.now(), dt = Math.max(1, t - lt), st = v.scrollTop, sp = (st - last) / dt;
      if (own) { return; }
      if (!touching && Math.abs(sp) > CAP && dt < 80) { own = true; vel = sp > 0 ? CAP : -CAP; v.scrollTop = last + vel * Math.min(dt, 20); lt = t; requestAnimationFrame(step); return; }
      last = st; lt = t;
    }, { passive: true });
  })();
  window.addEventListener('beforeunload', function () {
    try { talkCommit(); } catch (e) { /* ignore */ }
    if (S) { try { window.lifeOwlApi.saveStateSync(S); } catch (e) { /* ignore */ } }
  });

  /* новый день / уведомления */
  var lastDay = today(), notifiedDay = '';
  setInterval(function () {
    if (!S) return;
    var t = today();
    if (t !== lastDay) {
      lastDay = t; applyFreezes(); ensureSysHabit(); ensurePinned(); save(); render();
    }
    var now = new Date();
    if (S.settings.notifications && now.getHours() >= 20 && !S.completed[t] && notifiedDay !== t) {
      notifiedDay = t;
      try { new Notification('Life Owl', { body: 'Не забудь завершить день и сохранить серию' }); } catch (e) { /* ignore */ }
    }
  }, 60000);
  setInterval(function () {
    if (!S) return;
    var t = today();
    if (UI.talkStart) {
      if (UI.talkDay !== t) { talkCommit(); UI.talkStart = Date.now(); UI.talkDay = t; }
      else if (talkLive() >= 30) talkCommit();
    }
    talkPaint();
  }, 1000);

  /* старт */
  if (window.lifeOwlApi.isMaximized) window.lifeOwlApi.isMaximized().then(setMaxIcon).catch(function () { });
  cloudLoad(); cloudSetStatus('off');
  window.lifeOwlApi.lastUser().then(function (u) { if (u) $('#lg-user').value = u; $('#lg-' + (u ? 'pass' : 'user')).focus(); }).catch(function () { });
  /* свои «степперы» вместо стрелок у числовых полей */
  function enhanceNums() {
    $$('input[type=number]:not([data-ns])').forEach(function (i) {
      i.setAttribute('data-ns', '1'); var w = document.createElement('span'); w.className = 'numst';
      i.parentNode.insertBefore(w, i); var m = document.createElement('button'), pl = document.createElement('button');
      m.type = pl.type = 'button'; m.textContent = '−'; pl.textContent = '+';
      function go(d) { return function () { var v = +i.value || 0, st = +i.step || 1, mn = i.min !== '' ? +i.min : -1e9, mx = i.max !== '' ? +i.max : 1e9; i.value = Math.max(mn, Math.min(mx, v + d * st)); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }; }
      m.addEventListener('click', go(-1)); pl.addEventListener('click', go(1));
      w.appendChild(m); w.appendChild(i); w.appendChild(pl);
    });
  }
  new MutationObserver(function () { if (enhanceNums.q) return; enhanceNums.q = requestAnimationFrame(function () { enhanceNums.q = 0; enhanceNums(); }); }).observe(document.body, { childList: true, subtree: true });
})();
