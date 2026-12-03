/* ============================================================
   Чип-курсор на обложках проектов (как на hanumatori.com):
   над .work-thumb[data-chip-en] курсор заменяется чипом «открыть кейс».
   Только мышь/трекпад. Текст: data-chip-en / data-chip-ru.
   ============================================================ */
(function () {
  var root = document.documentElement;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var SELECTOR = '.work-thumb[data-chip-en]';
  var EASE = 0.35;   /* доля пути до курсора за кадр (при 60 fps) */

  if (!document.querySelector(SELECTOR)) return;

  var chip = document.createElement('span');
  chip.className = 'cursor-chip';
  chip.setAttribute('aria-hidden', 'true');
  var label = document.createElement('span');
  label.className = 'cursor-chip__label';
  chip.appendChild(label);
  document.body.appendChild(chip);
  root.classList.add('has-cursor-chip');   /* прячем обычный курсор, только если скрипт работает */

  var tx = 0, ty = 0, x = 0, y = 0, frame = 0, last = 0, current = null, known = false;

  function place() { chip.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'; }

  function tick(now) {
    var k = 1 - Math.pow(1 - EASE, Math.min(50, now - last) / 16.67);
    last = now;
    x += (tx - x) * k;
    y += (ty - y) * k;
    var done = Math.abs(tx - x) < 0.1 && Math.abs(ty - y) < 0.1;
    if (done) { x = tx; y = ty; }
    place();
    frame = done ? 0 : requestAnimationFrame(tick);
  }

  function follow() {
    if (reduced.matches) { x = tx; y = ty; place(); return; }
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }

  function hide() {
    current = null;
    chip.classList.remove('is-visible');
  }

  function update(target) {
    var thumb = target && target.closest ? target.closest(SELECTOR) : null;
    if (!thumb || !fine.matches) { hide(); return; }
    if (!current) { x = tx; y = ty; place(); }   /* появляется сразу под курсором */
    if (thumb !== current) {
      current = thumb;
      label.textContent = thumb.getAttribute(root.getAttribute('lang') === 'ru' ? 'data-chip-ru' : 'data-chip-en');
      chip.classList.add('is-visible');
    }
    follow();
  }

  function onPointer(e) {
    if (e.pointerType === 'touch') { known = false; hide(); return; }
    tx = e.clientX; ty = e.clientY; known = true;
    update(e.target);
  }
  document.addEventListener('pointermove', onPointer, { passive: true });
  document.addEventListener('pointerover', onPointer, { passive: true });
  document.addEventListener('pointerout', function (e) { if (!e.relatedTarget) { known = false; hide(); } });

  /* лента прокрутилась под неподвижной мышью */
  document.addEventListener('scroll', function () {
    if (known) update(document.elementFromPoint(tx, ty));
  }, { passive: true, capture: true });

  window.addEventListener('blur', hide);
  window.addEventListener('pagehide', hide);
})();
