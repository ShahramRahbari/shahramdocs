/* shahramdocs: theme, font size, toc drawer, active toc link, reading progress */
(function () {
  var d = document, r = d.documentElement, w = window;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* theme */
  var tb = d.getElementById('themeBtn');
  if (tb) tb.addEventListener('click', function () {
    var cur = r.getAttribute('data-theme') || (w.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    var next = cur === 'dark' ? 'light' : 'dark';
    r.setAttribute('data-theme', next); set('sd-theme', next);
  });

  /* font size: s / m / l */
  var order = ['s', 'm', 'l'];
  function fs(step) {
    var cur = r.getAttribute('data-fs') || 'm';
    var i = Math.max(0, Math.min(2, order.indexOf(cur) + step));
    if (order[i] === 'm') r.removeAttribute('data-fs'); else r.setAttribute('data-fs', order[i]);
    set('sd-fs', order[i]);
  }
  var up = d.getElementById('fsUp'), dn = d.getElementById('fsDown');
  if (up) up.addEventListener('click', function () { fs(1); });
  if (dn) dn.addEventListener('click', function () { fs(-1); });

  /* toc drawer (mobile) */
  var toc = d.getElementById('toc'), btn = d.getElementById('tocBtn'), scrim = d.getElementById('scrim');
  function open(o) {
    if (!toc) return;
    toc.classList.toggle('open', o);
    if (btn) btn.setAttribute('aria-expanded', o);
    if (scrim) scrim.hidden = !o;
  }
  if (btn) btn.addEventListener('click', function () { open(!toc.classList.contains('open')); });
  if (scrim) scrim.addEventListener('click', function () { open(false); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') open(false); });

  /* active toc link */
  if (toc && 'IntersectionObserver' in w) {
    var links = [].slice.call(toc.querySelectorAll('a[href^="#"]'));
    links.forEach(function (a) { a.addEventListener('click', function () { open(false); }); });
    var tocObs = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) links.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-25% 0px -65% 0px' });
    links.forEach(function (a) { var t = d.getElementById(a.getAttribute('href').slice(1)); if (t) tocObs.observe(t); });
  }

  /* reading progress */
  var pr = d.getElementById('prog'), tm = d.getElementById('tocMeter');
  if (pr) {
    var onScroll = function () {
      var h = r.scrollHeight - r.clientHeight;
      var v = (h > 0 ? (r.scrollTop / h) * 100 : 0).toFixed(1) + '%';
      pr.style.width = v; if (tm) tm.style.width = v;
    };
    w.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }
})();
