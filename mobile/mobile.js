(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var mq = window.matchMedia('(orientation: portrait)');
  /* масштаб интерфейса: горизонтально — «виртуальный ПК-экран», вертикально — по ширине телефона */
  function scale() {
    var pt = innerHeight > innerWidth, w = pt ? innerWidth * 2.35 : Math.max(innerWidth, innerHeight), b = Math.min(1, Math.max(pt ? .6 : .78, w / 1120));
    window.__loBase = b; document.documentElement.style.fontSize = (16 * b) + 'px';
    document.body.classList.toggle('pt', pt);
  }
  scale();
  function cur() { var o = document.querySelector('#nav .nav-i.on'); return o ? o.getAttribute('data-view') : ''; }
  function goView(v) { var n = document.querySelector('#nav .nav-i[data-view="' + v + '"]'); if (n) n.click(); }
  /* ---------- нижняя полоса разделов (вертикальный режим): листается пальцем влево-вправо ---------- */
  var COL = { today: '#7b8cff', notes: '#ff7ac8', projects: '#ffb14a', habits: '#3ddc97', kpd: '#4ac7ff', ach: '#ffd05a', hall: '#ff8a7a', settings: '#b6a4ff' };
  var bar = document.createElement('nav'); bar.id = 'mtab'; document.body.appendChild(bar);
  var sheet = { classList: { contains: function () { return false; } } }, sheetOpen = function () {};
  function paintBar() {
    var items = [].slice.call(document.querySelectorAll('#nav .nav-i')); if (!items.length) return;
    var c = cur(), key = items.map(function (n) { return n.getAttribute('data-view'); }).join(',');
    if (bar.getAttribute('data-k') !== key) {
      bar.setAttribute('data-k', key);
      bar.innerHTML = '<div class="mt-in">' + items.map(function (n) {
        var v = n.getAttribute('data-view');
        return '<button data-mv="' + v + '" style="--c:' + (COL[v] || '#7b8cff') + '"><i>' + (n.querySelector('svg') || { outerHTML: '' }).outerHTML + '</i><span>' + (n.querySelector('span') || { textContent: v }).textContent + '</span></button>';
      }).join('') + '</div>';
    }
    var on = null;
    [].slice.call(bar.querySelectorAll('[data-mv]')).forEach(function (b) { var is = b.getAttribute('data-mv') === c; b.classList.toggle('on', is); if (is) on = b; });
    if (on && bar.getAttribute('data-c') !== c) {
      bar.setAttribute('data-c', c);
      var left = on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2;
      bar.scrollLeft = Math.max(0, left);
    }
  }
  bar.addEventListener('click', function (e) { var b = e.target.closest('[data-mv]'); if (b) goView(b.getAttribute('data-mv')); });
  var navEl = $('#nav');
  if (navEl) new MutationObserver(function () { paintBar(); }).observe(navEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  /* ---------- свайп между разделами ---------- */
  var order = function () { return [].slice.call(document.querySelectorAll('#nav .nav-i')).map(function (n) { return n.getAttribute('data-view'); }); };
  var sw = null, view = $('#view');
  function blocked(t) {
    if (document.querySelector('.modal.open, .ned, .composer3.full, #dr-wrap, .help-pop.open, .prof-pop.open, .streak-pop.open')) return true;
    for (var e = t; e && e !== document.body; e = e.parentNode) {
      if (!e.matches) continue;
      if (e.matches('input, textarea, select, canvas, .bm-view, .lb.edit, .ov.edit, [data-noswipe]')) return true;
      if (e.scrollWidth > e.clientWidth + 6) { var ox = getComputedStyle(e).overflowX; if (ox === 'auto' || ox === 'scroll') return true; }
    }
    return false;
  }
  function onStart(e) {
    if (!document.body.classList.contains('pt') || e.touches.length !== 1) { sw = null; return; }
    var t = e.touches[0]; sw = { x: t.clientX, y: t.clientY, dx: 0, lock: 0, tg: e.target };
  }
  function onMove(e) {
    if (!sw) return; var t = e.touches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y;
    if (!sw.lock) { if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.6) { if (blocked(sw.tg)) { sw = null; return; } sw.lock = 1; } else if (Math.abs(dy) > 12) { sw = null; return; } else return; }
    sw.dx = dx;
    var o = order(), i = o.indexOf(cur()), edge = (dx > 0 && i <= 0) || (dx < 0 && i >= o.length - 1);
    view.style.transition = 'none'; view.style.transform = 'translate3d(' + (dx * (edge ? .12 : .35)) + 'px,0,0)'; view.style.opacity = String(1 - Math.min(.35, Math.abs(dx) / 700));
  }
  function onEnd() {
    if (!sw) return; var dx = sw.dx, lock = sw.lock; sw = null; if (!lock) return;
    var o = order(), i = o.indexOf(cur()), go = Math.abs(dx) > Math.min(90, innerWidth * .22) ? (dx < 0 ? 1 : -1) : 0, ni = i + go;
    view.style.transition = 'transform .22s cubic-bezier(.22,1,.36,1), opacity .22s'; view.style.opacity = '1';
    if (go && o[ni] && !window.__loBusy) {
      view.style.transition = 'none'; view.style.transform = ''; goView(o[ni]);
      if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) { /* ignore */ }
    } else { view.style.transform = ''; setTimeout(function () { view.style.transition = ''; view.style.opacity = ''; }, 240); }
  }
  document.addEventListener('touchstart', onStart, { passive: true });
  document.addEventListener('touchmove', onMove, { passive: true });
  document.addEventListener('touchend', onEnd, { passive: true });
  document.addEventListener('touchcancel', onEnd, { passive: true });
  /* системная кнопка «Назад» (Capacitor) и жест назад */
  function back() {
    var ned = $('#ned'); if (ned) { ned.querySelector('[data-ned="x"]').click(); return true; }
    if ($('.composer3.full')) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); var b = $('[data-action="n3-full-off"]'); if (b) b.click(); return true; }
    if ($('.modal') || $('.help-pop.open') || $('.prof-pop.open') || $('.streak-pop.open')) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return true; }
    var c = cur(); if (c && c !== 'today') { goView('today'); return true; }
    return false;
  }
  try {
    var cap = window.Capacitor, App = cap && cap.Plugins && cap.Plugins.App;
    if (App && App.addListener) App.addListener('backButton', function () { if (!back() && App.exitApp) App.exitApp(); });
  } catch (e) { /* ignore */ }
  addEventListener('resize', function () {
    var was = document.body.classList.contains('pt'); scale();
    if (was !== document.body.classList.contains('pt')) { bar.removeAttribute('data-c'); var c = cur(); if (c) goView(c); paintBar(); }
  });
  /* блокируем жест «щипок» и двойной тап-зум вне карты проектов */
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  paintBar();
  requestAnimationFrame(function () { requestAnimationFrame(function () { document.documentElement.classList.add('rdy'); }); });
})();
