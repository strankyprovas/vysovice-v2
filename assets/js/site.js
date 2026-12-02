/* Veřejná část webu: situační plán, 3D model, karty domů, detail, formulář. Bez knihoven. */
(function () {
  'use strict';
  var P = window.PROJEKT || { domy: [], stavy: {} };
  var HS = P.domy, CL = P.stavy;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dum(id) { for (var i = 0; i < HS.length; i++) if (HS[i].id == id) return HS[i]; return null; }
  var reduk = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SIPKA = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  // domy zakreslené v plánu: horní a dolní řada podél komunikace
  var radaA = HS.filter(function (h) { return h.rada === 1; }), radaB = HS.filter(function (h) { return h.rada === 2; });
  var COLS = Math.max(radaA.length, radaB.length, 1);

  /* ---------- situační plán ---------- */
  var svg = $('siteSvg');
  if (svg) (function () {
    var gapX = 16, W = (760 - 60 - (COLS - 1) * gapX) / COLS, H = 86, startX = 30, parts = '';
    parts += '<rect width="760" height="460" fill="#EDEFE4"/>';
    parts += '<path d="M0 232 H760" stroke="#D9CFB8" stroke-width="30" fill="none"/>';
    parts += '<path d="M380 0 V232" stroke="#D9CFB8" stroke-width="22" fill="none"/>';
    parts += '<g fill="#C7D0B6" opacity=".8"><circle cx="40" cy="40" r="22"/><circle cx="720" cy="420" r="26"/><circle cx="700" cy="40" r="18"/></g>';
    function lot(x, y, h) {
      var cl = CL[h.stav];
      return '<g class="plot" data-id="' + h.id + '" tabindex="0" role="button" aria-label="Dům ' + esc(h.oz) + ', ' + esc(cl.t) + '">' +
        '<rect class="lot" x="' + x + '" y="' + y + '" width="' + W + '" height="' + H + '" rx="4" fill="' + cl.c + '"/>' +
        '<text x="' + (x + W / 2) + '" y="' + (y + H / 2 - 4) + '" text-anchor="middle">' + esc(h.oz) + '</text>' +
        '<text x="' + (x + W / 2) + '" y="' + (y + H / 2 + 14) + '" text-anchor="middle" font-size="9" font-weight="700" opacity=".9">' + esc(h.disp) + '</text>' +
        '</g>';
    }
    radaA.forEach(function (h, i) { parts += lot(startX + i * (W + gapX), 40, h); });
    radaB.forEach(function (h, i) { parts += lot(startX + i * (W + gapX), 262, h); });
    if (P.cesta) parts += '<text x="380" y="232" fill="#8a8372" font-size="11" font-weight="700" text-anchor="middle" dominant-baseline="middle">' + esc(P.cesta.toUpperCase()) + '</text>';
    svg.innerHTML = parts;
    svg.querySelectorAll('.plot').forEach(function (p) {
      p.addEventListener('click', function () { select(p.dataset.id); });
      p.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(p.dataset.id); } });
    });
  })();

  /* ---------- detail domu ---------- */
  var detail = $('planDetail');
  function renderDetail(h) {
    var cl = CL[h.stav], sold = h.stav === 'prodano';
    var rows = [['Užitná plocha', h.uzitna], ['Zastavěná plocha', h.zastavena], ['Plocha pozemku', h.pozemek], ['Dispozice', h.disp], ['Typ', h.typ], ['Standard', P.standard]]
      .filter(function (r) { return r[1]; })
      .map(function (r) { return '<div class="pd-row"><span>' + r[0] + '</span><b>' + esc(r[1]) + '</b></div>'; }).join('');
    detail.innerHTML =
      '<span class="pd-status" style="background:' + cl.bg + ';color:' + cl.c + '"><i style="background:' + cl.c + '"></i>' + cl.t + '</span>' +
      '<h3>Dům č. ' + esc(h.oz) + '</h3><div class="disp">' + esc(h.disp ? h.disp + ' • ' : '') + 'samostatný rodinný dům</div>' +
      (h.popis ? '<p class="pd-popis">' + esc(h.popis) + '</p>' : '') +
      '<div class="pd-rows">' + rows + '</div>' +
      '<div class="pd-price">' + esc(h.cena) + (P.cenaPozn && /\d/.test(h.cena) ? ' <small>' + esc(P.cenaPozn) + '</small>' : '') + '</div>' +
      (h.pudorys ? '<a class="pd-pudorys" href="' + esc(h.pudorys) + '" target="_blank" rel="noopener">Zobrazit půdorys domu ' + SIPKA + '</a>' : '') +
      (sold ? '<a class="btn btn-g" style="pointer-events:none;opacity:.6">Dům je prodán</a>'
        : '<a href="#kontakt" class="btn btn-b" data-dum="' + esc(h.oz) + '">Mám zájem o dům č. ' + esc(h.oz) + '</a>') +
      '<p class="plan-hint">Kliknutím na jiný pozemek v plánu zobrazíte další dům.</p>';
  }
  function select(id) {
    var h = dum(id); if (!h || !detail) return;
    document.querySelectorAll('.plot, .cenik tbody tr').forEach(function (p) { p.classList.toggle('sel', p.dataset.id == id); });
    renderDetail(h);
  }
  window.select = select;
  function kPlanu() { var p = $('plan'); if (p) p.scrollIntoView({ behavior: reduk ? 'auto' : 'smooth', block: 'start' }); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-dum]');
    if (a) { var sel = $('f-dum'); if (sel) sel.value = a.getAttribute('data-dum'); }
    var z = e.target.closest('[data-zprava]');
    if (z) { var ta = $('f-zprava'); if (ta && !ta.value) ta.value = z.getAttribute('data-zprava'); }
  });

  /* ---------- karty domů ---------- */
  var grid = $('houseGrid');
  if (grid) {
    grid.innerHTML = HS.map(function (h) {
      var cl = CL[h.stav], na = h.stav === 'prodano';
      return '<article class="hcard' + (na ? ' na' : '') + '">' +
        '<div class="vis"><span class="bdg" style="background:' + cl.bg + ';color:' + cl.c + '"><i style="background:' + cl.c + '"></i>' + cl.t + '</span>' +
        (h.foto ? '<img src="' + esc(h.foto) + '" alt="Rodinný dům č. ' + esc(h.oz) + '">' : '') +
        '<span class="no">' + esc(h.oz) + '</span></div>' +
        '<div class="bd"><h3>Dům č. ' + esc(h.oz) + '</h3><div class="disp">' + esc(h.disp ? h.disp + ' • ' : '') + 'rodinný dům</div>' +
        '<div class="params">' + (h.uzitna ? '<span>Užitná <b>' + esc(h.uzitna) + '</b></span>' : '') + (h.pozemek ? '<span>Pozemek <b>' + esc(h.pozemek) + '</b></span>' : '') + '</div>' +
        '<div class="foot"><span class="pr">' + esc(h.cena) + (P.cenaPozn && /\d/.test(h.cena) ? '<small>' + esc(P.cenaPozn) + '</small>' : '') + '</span>' +
        (na ? '<span class="go" style="color:var(--ink2)">Prodáno</span>' : '<a href="#plan" class="go" data-vyber="' + h.id + '">Detail ' + SIPKA + '</a>') +
        '</div></div></article>';
    }).join('');
    grid.addEventListener('click', function (e) { var a = e.target.closest('[data-vyber]'); if (a) select(a.getAttribute('data-vyber')); });
  }
  document.querySelectorAll('.cenik tbody tr').forEach(function (tr) {
    function jdi() { select(tr.dataset.id); kPlanu(); }
    tr.addEventListener('click', jdi);
    tr.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); jdi(); } });
  });

  /* ---------- 3D izometrický model areálu ---------- */
  var iso3 = $('isoSvg');
  if (iso3) (function () {
    var U = 34, CELLW = 2.3, CELLD = 1.85, WH = 0.9, GAP = 1.35, ROAD = 2.8;
    function iso(gx, gy, gz) { return [(gx - gy) * 0.866 * U, (gx + gy) * 0.5 * U - gz * U]; }
    function Pt(a) { return a[0].toFixed(1) + ',' + a[1].toFixed(1); }
    function pl(arr, fill, extra) { var p = arr.map(function (g) { return Pt(iso(g[0], g[1], g[2] || 0)); }).join(' '); return '<polygon points="' + p + '" fill="' + fill + '" ' + (extra || '') + '/>'; }
    var houses = [];
    [radaA, radaB].forEach(function (rada, row) {
      rada.forEach(function (h, c) { houses.push({ h: h, bx: c * (CELLW + GAP), by: row === 0 ? 0 : (CELLD + ROAD), row: row, w: 2.2, d: 1.75, flat: true, garage: true }); });
    });
    var maxX = (COLS - 1) * (CELLW + GAP) + CELLW, maxY = CELLD + ROAD + CELLD;
    var pts = [];
    [[-1.4, -1.4], [maxX + 1.4, -1.4], [maxX + 1.4, maxY + 1.4], [-1.4, maxY + 1.4]].forEach(function (g) { pts.push(iso(g[0], g[1], 0)); });
    houses.forEach(function (o) { pts.push(iso(o.bx + 1, o.by + 1, WH + 1.3)); pts.push(iso(o.bx, o.by, 0)); pts.push(iso(o.bx + CELLW, o.by + CELLD, 0)); });
    var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
    var minX = Math.min.apply(null, xs) - 20, maxXX = Math.max.apply(null, xs) + 20, minY = Math.min.apply(null, ys) - 22, maxYY = Math.max.apply(null, ys) + 20;
    iso3.setAttribute('viewBox', minX + ' ' + minY + ' ' + (maxXX - minX) + ' ' + (maxYY - minY));
    var out = '';
    out += pl([[-1.4, -1.4], [maxX + 1.4, -1.4], [maxX + 1.4, maxY + 1.4], [-1.4, maxY + 1.4]], '#CFDDC0');
    out += pl([[-1.4, CELLD], [maxX + 1.4, CELLD], [maxX + 1.4, CELLD + ROAD], [-1.4, CELLD + ROAD]], '#C7BFAD');
    for (var cx = -1; cx < maxX + 1; cx += 1.5) { out += pl([[cx, CELLD + ROAD / 2 - 0.05], [cx + 0.8, CELLD + ROAD / 2 - 0.05], [cx + 0.8, CELLD + ROAD / 2 + 0.05], [cx, CELLD + ROAD / 2 + 0.05]], '#E8E1D2'); }
    function treeAt(gx, gy, sc) {
      sc = sc || 1; var t = iso(gx, gy, 1.1 * sc), l = iso(gx - 0.28 * sc, gy, 0), r = iso(gx + 0.28 * sc, gy, 0), fb = iso(gx, gy + 0.28 * sc, 0), ft = iso(gx, gy - 0.28 * sc, 0);
      return '<polygon points="' + Pt(t) + ' ' + Pt(l) + ' ' + Pt(fb) + '" fill="#6E7E5E"/><polygon points="' + Pt(t) + ' ' + Pt(fb) + ' ' + Pt(r) + '" fill="#59693F"/><polygon points="' + Pt(t) + ' ' + Pt(ft) + ' ' + Pt(l) + '" fill="#7B8C66"/>';
    }
    out += treeAt(-0.8, -0.8) + treeAt(maxX + 0.8, -0.8) + treeAt(-0.8, maxY + 0.8) + treeAt(maxX + 0.8, maxY + 0.6) + treeAt(maxX / 2, -1.1, 1.2);
    function parcel(o) {
      var cl = CL[o.h.stav].c, tint = { volny: '#DCE8D2', rezervace: '#F2E6C8', prodano: '#EAD9D3' }[o.h.stav];
      var x0 = o.bx - GAP / 2 + 0.08, x1 = o.bx + CELLW + GAP / 2 - 0.08, y0 = o.by - 0.45, y1 = o.by + CELLD + 0.45;
      if (o.row === 0) { y1 = Math.min(y1, CELLD - 0.05); } else { y0 = Math.max(y0, CELLD + ROAD + 0.05); }
      return pl([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], tint, 'stroke="' + cl + '" stroke-width="1" stroke-opacity=".5"');
    }
    function box(bx, by, w, d, h, topC, eC, sC) {
      var v = iso, A = v(bx, by, h), B = v(bx + w, by, h), C = v(bx + w, by + d, h), D = v(bx, by + d, h), b0 = v(bx + w, by, 0), c0 = v(bx + w, by + d, 0), d0 = v(bx, by + d, 0);
      return '<polygon points="' + Pt(B) + ' ' + Pt(C) + ' ' + Pt(c0) + ' ' + Pt(b0) + '" fill="' + eC + '"/>' +
        '<polygon points="' + Pt(D) + ' ' + Pt(C) + ' ' + Pt(c0) + ' ' + Pt(d0) + '" fill="' + sC + '"/>' +
        (topC ? '<polygon points="' + Pt(A) + ' ' + Pt(B) + ' ' + Pt(C) + ' ' + Pt(D) + '" fill="' + topC + '"/>' : '');
    }
    function house(o) {
      var w = o.w, d = o.d, cl = CL[o.h.stav].c, bx = o.bx + (CELLW - w) / 2, by = o.by + (CELLD - d) / 2, v = iso, g = '';
      g += pl([[bx - 0.12, by + 0.22], [bx + w + 0.5, by + 0.22], [bx + w + 0.5, by + d + 0.5], [bx - 0.12, by + d + 0.5]], 'rgba(26,24,19,.13)');
      if (o.garage) { // kryté stání
        var gw = 0.9, gd = 1.0, gh = 0.6, gbx = bx + w - 0.05, gby = by + d - gd;
        g += box(gbx, gby, gw, gd, gh, '#DAD2C0', '#D7CEBC', '#E6E0D2');
        g += '<polygon points="' + Pt(v(gbx, gby + gd, 0.05)) + ' ' + Pt(v(gbx + gw, gby + gd, 0.05)) + ' ' + Pt(v(gbx + gw, gby + gd, 0.45)) + ' ' + Pt(v(gbx, gby + gd, 0.45)) + '" fill="#8C7F67"/>';
      }
      g += box(bx, by, w, d, WH, null, '#E0D7C4', '#F1ECDF');
      function qS(x1, x2, z1, z2, col) { return '<polygon points="' + Pt(v(x1, by + d, z1)) + ' ' + Pt(v(x2, by + d, z1)) + ' ' + Pt(v(x2, by + d, z2)) + ' ' + Pt(v(x1, by + d, z2)) + '" fill="' + col + '"/>'; }
      function qE(y1, y2, z1, z2, col) { return '<polygon points="' + Pt(v(bx + w, y1, z1)) + ' ' + Pt(v(bx + w, y2, z1)) + ' ' + Pt(v(bx + w, y2, z2)) + ' ' + Pt(v(bx + w, y1, z2)) + '" fill="' + col + '"/>'; }
      var gl = '#52697A', dr = '#6B5742';
      g += qS(bx + 0.2, bx + 0.2 + w * 0.22, 0.34, 0.64, gl) + qS(bx + w * 0.5, bx + w * 0.5 + w * 0.22, 0.34, 0.64, gl) + qS(bx + w - 0.42, bx + w - 0.2, 0.02, 0.7, dr);
      g += qE(by + 0.28, by + 0.28 + d * 0.26, 0.34, 0.64, gl) + qE(by + d - 0.6, by + d - 0.28, 0.34, 0.64, gl);
      // plochá zelená střecha
      g += '<polygon points="' + Pt(v(bx - 0.08, by - 0.08, WH + 0.06)) + ' ' + Pt(v(bx + w + 0.08, by - 0.08, WH + 0.06)) + ' ' + Pt(v(bx + w + 0.08, by + d + 0.08, WH + 0.06)) + ' ' + Pt(v(bx - 0.08, by + d + 0.08, WH + 0.06)) + '" fill="#D5CDBA" stroke="#B9B09A" stroke-width="0.8"/>';
      g += '<polygon points="' + Pt(v(bx + 0.14, by + 0.14, WH + 0.07)) + ' ' + Pt(v(bx + w - 0.14, by + 0.14, WH + 0.07)) + ' ' + Pt(v(bx + w - 0.14, by + d - 0.14, WH + 0.07)) + ' ' + Pt(v(bx + 0.14, by + d - 0.14, WH + 0.07)) + '" fill="#B9C9A2"/>';
      g += pl([[bx + w - 0.5, by + d + 0.05], [bx + w + 0.05, by + d + 0.05], [bx + w + 0.05, by + d + 0.4], [bx + w - 0.5, by + d + 0.4]], '#CFC7B4');
      g += treeAt(bx + 0.22, by + d + 0.26, 0.62);
      var pin = v(bx + w / 2, by + d / 2, WH + 0.6), fs = String(o.h.oz).length > 2 ? 9 : 11;
      g += '<g style="pointer-events:none"><line x1="' + pin[0].toFixed(1) + '" y1="' + (pin[1] + 9).toFixed(1) + '" x2="' + pin[0].toFixed(1) + '" y2="' + (pin[1] + 2).toFixed(1) + '" stroke="' + cl + '" stroke-width="2"/><circle cx="' + pin[0].toFixed(1) + '" cy="' + pin[1].toFixed(1) + '" r="12" fill="#fff" stroke="' + cl + '" stroke-width="2.6"/><text x="' + pin[0].toFixed(1) + '" y="' + (pin[1] + fs * 0.36).toFixed(1) + '" text-anchor="middle" font-family="Helvetica" font-weight="800" font-size="' + fs + '" fill="' + cl + '">' + esc(o.h.oz) + '</text></g>';
      return '<g class="iso-house" data-id="' + o.h.id + '" tabindex="0" role="button" aria-label="Dům ' + esc(o.h.oz) + ', ' + esc(CL[o.h.stav].t) + '">' + g + '</g>';
    }
    houses.sort(function (a, b) { return (a.bx + a.by) - (b.bx + b.by); });
    houses.forEach(function (o) { out += parcel(o); });
    houses.forEach(function (o) { out += house(o); });
    iso3.innerHTML = out;
    var stage = $('isoStage'), tip = $('isoTip');
    stage.addEventListener('mousemove', function (e) { var r = stage.getBoundingClientRect(); tip.style.left = (e.clientX - r.left) + 'px'; tip.style.top = (e.clientY - r.top) + 'px'; });
    iso3.querySelectorAll('.iso-house').forEach(function (g) {
      var h = dum(g.dataset.id), cl = CL[h.stav];
      g.addEventListener('mouseenter', function () { tip.innerHTML = '<span class="st" style="background:' + cl.c + '"></span><b>Dům č. ' + esc(h.oz) + '</b> &bull; ' + esc(h.disp) + ' &bull; ' + (h.stav === 'prodano' ? 'Prodáno' : esc(h.cena)); tip.style.opacity = 1; });
      g.addEventListener('mouseleave', function () { tip.style.opacity = 0; });
      function jdi() { select(g.dataset.id); kPlanu(); }
      g.addEventListener('click', jdi);
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); jdi(); } });
    });
  })();

  // výchozí výběr: první volný dům v plánu, jinak první dům
  (function () {
    var v = radaA.concat(radaB), prvni = v.filter(function (h) { return h.stav === 'volny'; })[0] || v[0] || HS[0];
    if (prvni) select(prvni.id);
  })();

  /* ---------- formulář ---------- */
  var form = $('poptavka');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var stav = $('formStav'), btn = form.querySelector('button[type=submit]');
    function hlas(text, ok) { stav.hidden = false; stav.textContent = text; stav.className = 'form-stav ' + (ok ? 'ok' : 'chyba'); }
    if (!form.jmeno.value.trim() || !form.email.value.trim()) { hlas('Vyplňte prosím jméno a e-mail, ať se vám můžeme ozvat.', false); return; }
    btn.disabled = true; var puvodni = btn.textContent; btn.textContent = 'Odesílám…';
    fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'X-Requested-With': 'fetch' } })
      .then(function (r) { return r.json(); })
      .then(function (d) { hlas(d.zprava, !!d.ok); if (d.ok) form.reset(); })
      .catch(function () { hlas('Poptávku se nepodařilo odeslat. Zkuste to prosím znovu, nebo nám zavolejte.', false); })
      .then(function () { btn.disabled = false; btn.textContent = puvodni; });
  });

  /* ---------- menu, plynulé objevování, souhlas s měřením ---------- */
  var burger = $('burger'), mnav = $('mnav'), mnavX = $('mnavX');
  function mopen(o) { mnav.classList.toggle('open', o); document.body.style.overflow = o ? 'hidden' : ''; }
  if (burger && mnav) {
    burger.addEventListener('click', function () { mopen(true); });
    mnavX.addEventListener('click', function () { mopen(false); });
    mnav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { mopen(false); }); });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (e) { e.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, { threshold: 0.1 });
    document.querySelectorAll('.rv').forEach(function (el) { io.observe(el); });
  } else document.querySelectorAll('.rv').forEach(function (el) { el.classList.add('in'); });

  if (window.GA_ID) (function () {
    var lista = $('cookie'), volba = null;
    try { volba = localStorage.getItem('mereni'); } catch (e) {}
    function spust() {
      var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(window.GA_ID); document.head.appendChild(s);
      window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date()); window.gtag('config', window.GA_ID, { anonymize_ip: true });
    }
    function uloz(v) { try { localStorage.setItem('mereni', v); } catch (e) {} lista.hidden = true; if (v === 'ano') spust(); }
    if (volba === 'ano') spust(); else if (volba !== 'ne') lista.hidden = false;
    $('cookieAno').addEventListener('click', function () { uloz('ano'); });
    $('cookieNe').addEventListener('click', function () { uloz('ne'); });
  })();
})();
