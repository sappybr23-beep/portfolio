/* ============================================================
   «Написать»: кнопки [data-contact] — ссылки на телеграм,
   клавиша C (и «С» в русской раскладке) открывает тот же чат.
   ============================================================ */
(function () {
  var TELEGRAM = 'https://t.me/antwentythree';

  function isTyping(el) {
    return el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  }

  document.addEventListener('keydown', function (e) {
    if (e.code !== 'KeyC' || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.repeat) return;
    if (isTyping(e.target) || document.documentElement.classList.contains('loading')) return;
    e.preventDefault();
    window.open(TELEGRAM, '_blank', 'noopener');
  });
})();
