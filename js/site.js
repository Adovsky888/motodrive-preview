/* Мотошкола: форма заявки + атрибуция трафика из ИИ-ассистентов. */
(function () {
  var AI = [
    ['chatgpt.com', 'ChatGPT'], ['chat.openai.com', 'ChatGPT'], ['openai.com', 'ChatGPT'],
    ['perplexity.ai', 'Perplexity'], ['claude.ai', 'Claude'], ['gemini.google.com', 'Gemini'],
    ['bard.google.com', 'Gemini'], ['copilot.microsoft.com', 'Copilot'], ['bing.com/chat', 'Copilot'],
    ['alice.yandex.ru', 'Алиса'], ['giga.chat', 'GigaChat'], ['gigachat', 'GigaChat'],
    ['deepseek.com', 'DeepSeek'], ['chat.deepseek', 'DeepSeek'], ['you.com', 'You.com'],
    ['phind.com', 'Phind'], ['grok.com', 'Grok'], ['x.ai', 'Grok'], ['mistral.ai', 'Mistral'],
    ['meta.ai', 'Meta AI'], ['poe.com', 'Poe'], ['kimi', 'Kimi'], ['qwen', 'Qwen']
  ];
  function detectAI(ref, utm) {
    var s = ((ref || '') + ' ' + (utm || '')).toLowerCase();
    for (var i = 0; i < AI.length; i++) if (s.indexOf(AI[i][0]) !== -1) return AI[i][1];
    return '';
  }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  var qs = new URLSearchParams(location.search);
  var utm = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']
    .filter(function (k) { return qs.get(k); }).map(function (k) { return k + '=' + qs.get(k); }).join('&');
  var ref = document.referrer && document.referrer.indexOf(location.host) === -1 ? document.referrer : '';
  var ai = detectAI(ref, utm);

  // first touch: сохраняем один раз
  if (!store('m_first')) {
    store('m_first', JSON.stringify({ ref: ref, landing: location.pathname + location.search, utm: utm, ai: ai, t: Date.now() }));
  }
  if (ai) store('m_ai', ai);
  if (ai && window.ym && window.METRIKA_ID) ym(window.METRIKA_ID, 'reachGoal', 'ai_visit', { ai: ai });

  function first() { try { return JSON.parse(store('m_first') || '{}'); } catch (e) { return {}; } }

  // маска телефона (мягкая)
  document.querySelectorAll('input[name=phone]').forEach(function (inp) {
    inp.addEventListener('focus', function () { if (!inp.value) inp.value = '+7 '; });
    inp.addEventListener('input', function () {
      var v = inp.value, i = v.lastIndexOf('+7'); if (i > 0) v = v.slice(i);
      var d = v.replace(/\D/g, '');
      if (d.length > 11 && (d[1] === '7' || d[1] === '8')) d = '7' + d.slice(2);
      if (d[0] === '8') d = '7' + d.slice(1);
      if (d && d[0] !== '7') d = '7' + d;
      d = d.slice(0, 11);
      var out = '+7';
      if (d.length > 1) out += ' (' + d.slice(1, 4);
      if (d.length >= 4) out += ') ' + d.slice(4, 7);
      if (d.length >= 7) out += '-' + d.slice(7, 9);
      if (d.length >= 9) out += '-' + d.slice(9, 11);
      inp.value = out;
    });
  });

  document.querySelectorAll('form[data-lead]').forEach(function (form) {
    // сохраняем введённое: ушёл назад или перезагрузил - данные на месте
    ['name', 'phone', 'place'].forEach(function (k) {
      var el = form.elements[k]; if (!el) return;
      try { var v = localStorage.getItem('m_f_' + k); if (v && !el.value) el.value = v; } catch (e) {}
      el.addEventListener('input', function () { try { localStorage.setItem('m_f_' + k, el.value); } catch (e) {} });
    });
    var ph = form.elements.phone;
    if (ph) ph.addEventListener('blur', function () {
      var n = ph.value.replace(/\D/g, '').length, bad = n > 0 && n < 11;
      ph.classList.toggle('is-bad', bad); ph.classList.toggle('is-ok', n >= 11);
      var m = form.querySelector('.form__msg');
      if (bad) { m.textContent = 'В номере не хватает цифр.'; m.className = 'form__msg err'; }
      else if (m.className.indexOf('err') > -1) { m.textContent = ''; m.className = 'form__msg'; }
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = form.querySelector('.form__msg');
      var btn = form.querySelector('button[type=submit]');
      var data = Object.fromEntries(new FormData(form).entries());
      var digits = (data.phone || '').replace(/\D/g, '');
      if (digits.length < 11) { msg.textContent = 'Проверьте номер телефона.'; msg.className = 'form__msg err'; ph && ph.focus(); return; }
      var cs = form.elements.consent;
      if (cs && !cs.checked) { msg.textContent = 'Отметьте согласие на обработку данных.'; msg.className = 'form__msg err'; cs.focus(); return; }
      var f = first();
      data.page = location.pathname;
      data.referrer = ref;
      data.utm = utm || f.utm || '';
      data.first_referrer = f.ref || '';
      data.first_landing = f.landing || '';
      data.ai_source = ai || store('m_ai') || f.ai || '';
      btn.disabled = true; btn.classList.add('is-loading'); msg.textContent = 'Отправляем...'; msg.className = 'form__msg';
      fetch(window.LEAD_ENDPOINT || form.action, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(data)
      }).then(function (r) { return r.json().catch(function () { return { ok: r.ok }; }); })
        .then(function (r) {
          if (!r.ok) throw new Error('fail');
          if (window.ym && window.METRIKA_ID) {
            ym(window.METRIKA_ID, 'reachGoal', 'lead');
            if (data.ai_source) ym(window.METRIKA_ID, 'reachGoal', 'lead_ai', { ai: data.ai_source });
          }
          btn.classList.remove('is-loading'); btn.classList.add('is-done'); btn.textContent = 'Заявка принята ✓';
          try { ['name', 'phone', 'place'].forEach(function (k) { localStorage.removeItem('m_f_' + k); }); } catch (e) {}
          setTimeout(function () { location.href = '/motodrive-preview/spasibo/'; }, 600);
        })
        .catch(function () {
          btn.disabled = false; btn.classList.remove('is-loading');
          msg.textContent = 'Не получилось отправить. Проверьте интернет и нажмите ещё раз.';
          msg.className = 'form__msg err';
        });
    });
  });

  // видео RuTube: открываем плеер на месте
  document.querySelectorAll('a[data-rutube]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var f = document.createElement('iframe');
      f.src = 'https://rutube.ru/play/embed/' + a.dataset.rutube + '/?autoplay=1';
      f.allow = 'autoplay; fullscreen; encrypted-media'; f.allowFullscreen = true; f.className = 'video__frame';
      a.replaceWith(f);
    });
  });

  // ===== живой интерфейс (приёмы beUI) =====
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && matchMedia('(pointer: fine)').matches;
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }

  // появление при прокрутке + счётчики
  var counters = document.querySelectorAll('[data-count]');
  function count(el) {
    var to = +el.dataset.count, suf = el.dataset.suffix || '', t0 = null, dur = 1200;
    if (still || !to) return;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur); k = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(Math.round(to * k)) + suf;
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window) {
    document.documentElement.classList.add('js');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        if (e.target.dataset.count) count(e.target);
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
    counters.forEach(function (el) { if (!el.closest('[data-moto]')) io.observe(el); });
  }

  // магнитные кнопки
  if (fine && !still) document.querySelectorAll('[data-magnet]').forEach(function (b) {
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect();
      var x = (e.clientX - r.left - r.width / 2) * 0.18, y = (e.clientY - r.top - r.height / 2) * 0.3;
      b.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    });
    b.addEventListener('pointerleave', function () { b.style.transform = ''; });
  });

  // наклон фото в первом экране
  if (fine && !still) document.querySelectorAll('[data-tilt]').forEach(function (w) {
    var img = w.querySelector('img');
    w.addEventListener('pointermove', function (e) {
      var r = w.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      img.style.transform = 'rotateY(' + (x * 8) + 'deg) rotateX(' + (-y * 8) + 'deg) scale(1.02)';
    });
    w.addEventListener('pointerleave', function () { img.style.transform = ''; });
  });

  // веер отзывов: клик листает
  document.querySelectorAll('[data-fan]').forEach(function (fan) {
    fan.removeAttribute('aria-hidden');
    var hint = fan.nextElementSibling; if (hint) hint.hidden = false;
    fan.addEventListener('click', function () { fan.appendChild(fan.firstElementChild); });
  });

  // сегменты с бегунком для площадок
  document.querySelectorAll('.seg').forEach(function (seg) {
    var chips = seg.parentNode.querySelectorAll('[data-chips] .chip');
    var isMap = seg.classList.contains('seg--map');
    var thumb = seg.querySelector('.seg__thumb');
    seg.hidden = false;
    function move(b) { thumb.style.width = b.offsetWidth + 'px'; thumb.style.transform = 'translateX(' + (b.offsetLeft - 4) + 'px)'; }
    seg.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        seg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
        move(b);
        if (!isMap) chips.forEach(function (c) { c.hidden = b.dataset.f === 'in' && !c.classList.contains('chip--in'); });
      });
    });
    move(seg.querySelector('[aria-pressed=true]'));
    thumb.style.left = '4px';
  });

  // ===== оглавление: подсветка текущего раздела =====
  var tocLinks = [].slice.call(document.querySelectorAll('.toc a'));
  if (tocLinks.length && 'IntersectionObserver' in window) {
    var heads = tocLinks.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); }).filter(Boolean);
    var tio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) {
          tocLinks.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id); });
        }
      });
    }, { rootMargin: '-80px 0px -70% 0px' });
    heads.forEach(function (h) { tio.observe(h); });
  }

  // ===== «Пять шагов»: карточки улетают по скроллу =====
  var story = document.querySelector('[data-story]');
  if (story && !still && window.requestAnimationFrame) {
    var cards = [].slice.call(story.querySelectorAll('.story__card'));
    var navs = [].slice.call(story.querySelectorAll('.story__nav li'));
    var numEl = story.querySelector('[data-story-n]');
    var N = cards.length;
    story.style.setProperty('--n', N);
    story.classList.add('story--live');
    var spos = 0, slast = -1;
    var starget = function () {
      var r = story.getBoundingClientRect();
      var t = Math.max(0, Math.min(1, -r.top / (r.height - innerHeight)));
      var raw = Math.max(0, Math.min(N - 1, t * (N - 0.4) - 0.15));
      var base = Math.floor(raw), fr = raw - base;
      var g = Math.max(0, Math.min(1, (fr - 0.3) / 0.45));
      return Math.min(N - 1, base + g * g * (3 - 2 * g));
    };
    spos = starget();
    (function sframe() {
      var t = starget();
      spos += (t - spos) * 0.12;
      if (Math.abs(t - spos) < 0.0005) spos = t;
      if (Math.abs(spos - slast) > 0.0002) {
        slast = spos;
        var cur = Math.round(spos), mob = innerWidth < 901;
        cards.forEach(function (c, i) {
          var d = i - spos, tr, op;
          var cont = 1;
          if (d < 0) {
            var k = Math.min(1, -d);
            tr = 'translate3d(' + (-k * (mob ? 120 : 135)) + '%,' + (-k * 70) + 'px,0) rotate(' + (-k * 16) + 'deg) scale(' + (1 - k * 0.08) + ')';
            op = k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45;
          } else {
            var e = Math.min(d, 3);
            tr = 'translate3d(0,' + (e * (mob ? 14 : 24)) + 'px,0) scale(' + (1 - e * 0.05) + ')';
            op = d > 2.6 ? Math.max(0, 1 - (d - 2.6) / 0.4) : 1;
            cont = Math.max(0, 1 - d * 1.6);
          }
          c.style.transform = tr;
          c.style.opacity = Math.max(0, op).toFixed(3);
          c.style.zIndex = 100 - i;
          c.style.setProperty('--c', cont.toFixed(3));
          c.style.setProperty('--dim', (d > 0 ? Math.min(d, 3) * 0.12 : 0).toFixed(3));
          c.classList.toggle('on', i === cur);
          c.setAttribute('aria-hidden', i === cur ? 'false' : 'true');
        });
        navs.forEach(function (n, i) {
          n.style.setProperty('--f', Math.max(0, Math.min(1, spos - i + 1)).toFixed(3));
          n.classList.toggle('on', i === cur);
        });
        if (numEl) numEl.textContent = '0' + (cur + 1);
      }
      requestAnimationFrame(sframe);
    })();
  }

  // ===== сцена: мотоцикл выезжает по скроллу =====
  var moto = document.querySelector('[data-moto]');
  if (moto && !still && window.requestAnimationFrame) {
    moto.classList.add('moto--live');
    var tags = moto.querySelectorAll('.moto__tags li');
    var stickyCta = document.querySelector('.sticky-cta');
    var fin = moto.querySelector('.moto__final');
    var cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
    var eo = function (x) { return 1 - Math.pow(1 - x, 3); };
    var sp = 0, prev = 0, vel = 0, last = '';
    var set = function (k, v) { moto.style.setProperty(k, v); };
    var target = function () {
      var r = moto.getBoundingClientRect();
      return cl(-r.top / (r.height - innerHeight));
    };
    sp = prev = target();
    (function frame() {
      var t = target();
      sp += (t - sp) * 0.1;
      if (Math.abs(t - sp) < 0.0004) sp = t;
      vel += (Math.min(1, Math.abs(sp - prev) * 60) - vel) * 0.25;
      prev = sp;
      var mob = innerWidth < 761;
      var d = eo(cl(sp / 0.42));
      var f = eo(cl((sp - 0.72) / 0.14));
      var f2 = eo(cl((sp - 0.8) / 0.12));
      var bounce = sp > 0.42 && sp < 0.52 ? Math.sin((sp - 0.42) / 0.1 * Math.PI) * 6 : 0;
      var l = cl((sp - 0.4) / 0.07);
      var lamp = l >= 1 ? 1 : (l > 0.25 && l < 0.4) || (l > 0.55 && l < 0.65) ? 0.15 : l;
      var key = [sp.toFixed(4), vel.toFixed(3)].join();
      if (key !== last) {
        last = key;
        set('--p', sp.toFixed(4));
        var wide = innerWidth >= 1100;
        var bx0 = mob ? 85 : wide ? 23 : 46, bs0 = mob ? 0.9 : wide ? 0.74 : 0.8;
        set('--bx', ((1 - d) * bx0).toFixed(2));
        set('--bs', (bs0 + (1 - bs0) * d - f * (mob ? 0.32 : 0.46)).toFixed(4));
        set('--by', (bounce - f * innerHeight * (mob ? 0.11 : 0.27)).toFixed(1));
        set('--v', vel.toFixed(3));
        set('--tilt', (-vel * 2.2 * (d < 1 ? 1 : 0.3)).toFixed(3));
        set('--out', eo(cl((sp - 0.06) / 0.2)).toFixed(3));
        set('--lamp', lamp.toFixed(3));
        set('--stop', lamp.toFixed(3));
        set('--fin', f.toFixed(3));
        set('--fin2', f2.toFixed(3));
        tags.forEach(function (li, i) { li.classList.toggle('on', sp > 0.46 + i * 0.05 && sp < 0.76); });
        fin.classList.toggle('on', f2 > 0.5);
        if (f2 > 0.5 && !moto.dataset.counted) { moto.dataset.counted = 1; fin.querySelectorAll('[data-count]').forEach(count); }
      }
      if (stickyCta) stickyCta.classList.toggle('off', moto.getBoundingClientRect().bottom > innerHeight * 0.6);
      requestAnimationFrame(frame);
    })();
  }

  // ===== карта площадок (Leaflet + OpenStreetMap, затемнение фильтром) =====
  function initMaps() {
    if (!window.L) return;
    var base = (document.querySelector('.logo') || {}).getAttribute ? document.querySelector('.logo').getAttribute('href').replace(/\/$/, '') : '';
    var NAME = { krytaya: 'Крытая площадка', ploshchadka: 'Открытая площадка', ofis: 'Офис', klass: 'Учебный класс' };
    document.querySelectorAll('[data-map]').forEach(function (el) {
      var pts = JSON.parse(el.dataset.map), focus = el.dataset.focus;
      var map = L.map(el, { scrollWheelZoom: false, zoomControl: true, attributionControl: true });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, className: 'tiles-dark',
        attribution: '&copy; OpenStreetMap'
      }).addTo(map);
      map.attributionControl.setPrefix(false);
      var layers = [];
      pts.forEach(function (p) {
        var icon = L.divIcon({ className: 'pin pin--' + p.k + (p.s === focus ? ' pin--focus' : ''), html: '<span></span>', iconSize: [26, 26], iconAnchor: [13, 13] });
        var mk = L.marker([p.lat, p.lng], { icon: icon, title: p.m }).addTo(map);
        mk.bindPopup('<b>' + NAME[p.k] + '</b><br>м. ' + p.m + '<br>' + p.a + (p.h ? '<br><small>' + p.h + '</small>' : '') +
          (p.s === focus ? '' : '<br><a href="' + base + '/address/' + p.s + '/">Подробнее →</a>'));
        layers.push({ k: p.k, mk: mk });
      });
      var fit = function () {
        var vis = layers.filter(function (x) { return map.hasLayer(x.mk); }).map(function (x) { return x.mk.getLatLng(); });
        if (focus) { var f = pts.filter(function (p) { return p.s === focus; })[0]; map.setView([f.lat, f.lng], 13); }
        else if (vis.length) map.fitBounds(L.latLngBounds(vis), { padding: [30, 30], maxZoom: 14 });
      };
      fit();
      el.addEventListener('click', function () { map.scrollWheelZoom.enable(); });
      var seg = el.parentNode.querySelector('.seg--map');
      if (seg) {
        seg.querySelectorAll('button').forEach(function (b) {
          b.addEventListener('click', function () {
            layers.forEach(function (x) {
              var on = b.dataset.f === 'all' || x.k === b.dataset.f;
              if (on && !map.hasLayer(x.mk)) x.mk.addTo(map);
              if (!on && map.hasLayer(x.mk)) map.removeLayer(x.mk);
            });
            fit();
          });
        });
      }
    });
  }
  if (document.querySelector('[data-map]')) {
    if (window.L) initMaps(); else window.addEventListener('load', initMaps);
  }
})();

// ===== переключатель темы =====
(function () {
  var b = document.querySelector('[data-theme-tgl]'); if (!b) return;
  var d = document.documentElement, m = document.querySelector('meta[name=theme-color]');
  b.addEventListener('click', function () {
    var t = d.dataset.theme === 'light' ? 'dark' : 'light';
    d.classList.add('theme-anim'); d.dataset.theme = t;
    if (m) m.content = t === 'light' ? '#f6f5f2' : '#0d0d0f';
    try { localStorage.setItem('theme', t); } catch (e) {}
    setTimeout(function () { d.classList.remove('theme-anim'); }, 450);
  });
})();

// ===== таблицы: на телефоне строки-карточки (3+ столбца с шапкой) =====
(function () {
  document.querySelectorAll('.tbl table').forEach(function (t) {
    var th = t.querySelectorAll('thead th'); if (th.length < 3) return;
    var lbl = [].map.call(th, function (x) { return x.textContent.trim(); });
    t.querySelectorAll('tbody tr').forEach(function (tr) {
      [].forEach.call(tr.children, function (td, i) { if (lbl[i]) td.setAttribute('data-label', lbl[i]); });
    });
    t.closest('.tbl').classList.add('tbl--stack');
  });
})();

// ===== липкая кнопка записи: не дублирует форму и не лезет на футер =====
(function () {
  var cta = document.querySelector('.sticky-cta'); if (!cta) return;
  if (/^\/spasibo\//.test(location.pathname)) { cta.remove(); document.body.style.paddingBottom = '0'; return; }
  var targets = [document.getElementById('zayavka'), document.querySelector('.ftr')].filter(Boolean);
  if (!targets.length || !window.IntersectionObserver) return;
  var vis = new Set();
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { e.isIntersecting ? vis.add(e.target) : vis.delete(e.target); });
    cta.classList.toggle('hide', vis.size > 0);
  }, { rootMargin: '0px 0px -10% 0px' });
  targets.forEach(function (t) { io.observe(t); });
})();
