/* ============================================================
   Стекло у краёв при прокрутке (как на hanumatori.com):
   — сверху постепенное размытие, появляется после начала прокрутки;
   — снизу «линза»: картинка изгибается у края, исчезает в конце страницы.
   Изгиб (SVG-фильтр в backdrop-filter) умеют только Chrome/Edge и т.п.,
   в Safari и Firefox снизу вместо него такое же постепенное размытие.
   ============================================================ */
(function () {
  var panel = document.querySelector('.feed, .doc');
  if (!panel || !window.CSS ||
      !(CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)'))) return;

  var scroller = panel.classList.contains('feed') ? panel : panel.querySelector('.doc-scroll');
  var mobile = window.matchMedia('(max-width: 900px)');
  var canRefract = !!(navigator.userAgentData && CSS.supports('backdrop-filter', 'url("#a")'));
  var LENS_H = 44, FADE = 64;   /* высота линзы; за сколько px прокрутки эффект проявляется */

  var BLUR = [[3, 0, 20, 40, 60], [4.5, 20, 40, 60, 80], [6, 40, 60, 80, 100], [7.5, 60, 80, 100, 100], [9, 80, 100, 100, 100]];
  function add(parent, cls) {
    var d = document.createElement('div');
    d.className = cls;
    d.setAttribute('aria-hidden', 'true');
    parent.appendChild(d);
    return d;
  }
  function gradual(box, dir) {
    BLUR.forEach(function (b, i) {
      var layer = add(box, 'glass__layer');
      var end = i >= 3 ? 'black 100%' : 'black ' + b[3] + '%, transparent ' + b[4] + '%';
      var mask = 'linear-gradient(' + dir + ', transparent ' + b[1] + '%, black ' + b[2] + '%, ' + end + ')';
      layer.style.webkitMaskImage = layer.style.maskImage = mask;
      layer.style.webkitBackdropFilter = layer.style.backdropFilter = 'blur(' + b[0] + 'px)';
    });
  }

  var top = add(panel, 'glass glass--top');
  gradual(top, 'to top');

  var bottom = add(panel, 'glass glass--bottom');
  var image = null, filter = null;
  if (canRefract) {
    bottom.style.height = LENS_H + 'px';
    var holder = add(document.body, 'glass-defs');
    holder.innerHTML =
      '<svg width="0" height="0"><filter id="glass-lens" x="0" y="0" height="' + LENS_H + '" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">' +
      '<feImage x="0" y="0" height="' + LENS_H + '" preserveAspectRatio="none" result="map"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="map" scale="18" xChannelSelector="R" yChannelSelector="G"/></filter></svg>';
    filter = holder.querySelector('filter');
    image = holder.querySelector('feImage');
    image.setAttribute('href', lensMap());
    var lens = add(bottom, 'glass__layer');
    lens.style.backdropFilter = 'url("#glass-lens")';
    /* мягкое начало: без него на стыке виден сдвиг на пиксель */
    lens.style.webkitMaskImage = lens.style.maskImage = 'linear-gradient(to bottom, transparent, black 14px)';
    var soft = add(bottom, 'glass__layer');
    soft.style.backdropFilter = 'blur(1.25px)';
    soft.style.webkitMaskImage = soft.style.maskImage = 'linear-gradient(to bottom, transparent, black)';
  } else {
    gradual(bottom, 'to bottom');
  }

  /* карта смещений: к нижнему краю картинка тянется вниз и расходится к бокам */
  function lensMap() {
    var c = document.createElement('canvas'), w = c.width = 256, h = c.height = LENS_H;
    var ctx = c.getContext('2d'), img = ctx.createImageData(w, h);
    for (var y = 0; y < h; y++) {
      var t = Math.pow(y / (h - 1), 2);
      for (var x = 0; x < w; x++) {
        var nx = x / (w - 1) * 2 - 1, i = (y * w + x) * 4;
        img.data[i] = Math.round(128 - 122 * t * nx * nx * nx);
        img.data[i + 1] = Math.round(128 - 122 * t);
        img.data[i + 2] = 128;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL();
  }

  var width = -1;
  function layout() {
    var left = 0, w = document.documentElement.clientWidth;
    if (!mobile.matches) { var r = panel.getBoundingClientRect(); left = r.left; w = r.width; }
    [top, bottom].forEach(function (el) { el.style.left = left + 'px'; el.style.width = w + 'px'; });
    if (filter && w !== width) {
      filter.setAttribute('width', w);
      image.setAttribute('width', w);
    }
    width = w;
    update();
  }

  var frame = 0;
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function update() {
    frame = 0;
    var el = mobile.matches ? document.documentElement : scroller;
    var rest = el.scrollHeight - el.clientHeight - el.scrollTop;
    set(top, clamp(el.scrollTop / FADE));
    set(bottom, clamp(rest / FADE));
  }
  function set(box, v) {
    box.style.setProperty('--glass', v.toFixed(3));
    box.style.visibility = v > 0 ? 'visible' : 'hidden';   /* скрытый слой не тратит ресурсы */
  }
  function queue() { if (!frame) frame = requestAnimationFrame(update); }

  document.addEventListener('scroll', queue, { passive: true, capture: true });
  window.addEventListener('resize', layout);
  window.addEventListener('load', layout);
  /* высота текста меняется при смене языка и загрузке картинок */
  if ('ResizeObserver' in window) {
    var inner = panel.querySelector('.feed-inner, .doc-col');
    var ro = new ResizeObserver(layout);
    ro.observe(panel);
    if (inner) ro.observe(inner);
  }
  layout();
})();
