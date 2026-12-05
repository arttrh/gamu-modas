/* Medição da loja (sem cookies). Vê página, origem, rolagem e onde as pessoas tocam. */
(function () {
  if (window.top !== window.self) return; // ignora o painel em iframe (mapa de calor)
  var p = location.pathname;
  if (/(^|\/)(admin|api)(\/|$)/i.test(p)) return;
  var cfg = document.currentScript || {};
  var clarity = cfg.getAttribute && cfg.getAttribute('data-clarity');

  // ── Microsoft Clarity: só carrega depois do "Aceitar" ──
  function carregarClarity() {
    if (!clarity || window.clarity) return;
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', clarity);
  }
  function consentimento() {
    var v = null;
    try { v = localStorage.getItem('gamu-analise'); } catch (e) {}
    if (v === 'sim') return carregarClarity();
    if (v === 'nao') return;
    var b = document.createElement('div');
    b.className = 'aviso-dados';
    b.setAttribute('role', 'dialog');
    b.setAttribute('aria-label', 'Aviso de privacidade');
    b.innerHTML =
      '<p>Usamos o <b>Microsoft Clarity</b> para ver como o site é usado (toques e rolagem, sem dados pessoais) e melhorar a loja.</p>' +
      '<div><button type="button" data-ok="sim">Aceitar</button><button type="button" data-ok="nao">Recusar</button></div>';
    b.addEventListener('click', function (e) {
      var o = e.target && e.target.getAttribute && e.target.getAttribute('data-ok');
      if (!o) return;
      try { localStorage.setItem('gamu-analise', o); } catch (x) {}
      b.remove();
      if (o === 'sim') carregarClarity();
    });
    document.body.appendChild(b);
  }
  if (clarity) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', consentimento);
    else consentimento();
  }

  // ── Medição própria ──
  if (navigator.doNotTrack === '1') return;
  function enviar(o) {
    try {
      var corpo = JSON.stringify(o);
      if (!(navigator.sendBeacon && navigator.sendBeacon('/api/a', new Blob([corpo], { type: 'text/plain' }))))
        fetch('/api/a', { method: 'POST', body: corpo, keepalive: true, headers: { 'Content-Type': 'text/plain' } });
    } catch (e) {}
  }
  var q = new URLSearchParams(location.search);
  enviar({ k: 'v', p: p, r: document.referrer, w: innerWidth, u: q.get('utm_source') || '' });

  var marcou = false;
  window.addEventListener('gamu:evento', function (e) {
    if (e.detail === 'sacola' && !marcou) { marcou = true; enviar({ k: 'e', e: 'sacola', p: p }); }
  });
  var inicio = Date.now(), maxSc = 0, cliques = [], mandou = false;
  var docH = function () { return Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0); };
  function rolagem() {
    var h = docH() - innerHeight;
    var s = h > 0 ? (scrollY / h) * 100 : 100;
    if (s > maxSc) maxSc = Math.min(100, s);
  }
  addEventListener('scroll', rolagem, { passive: true });
  rolagem();
  var camadas = [], rotulos = [];
  function texto(el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, out = [];
    while ((n = w.nextNode())) out.push(n.nodeValue);
    return out.join(' ').replace(/\s+/g, ' ').trim();
  }
  function rotulo(el) {
    var a = el.closest && el.closest('button,a,[role=button],input,select,label,summary');
    if (!a) return '';
    var t = a.getAttribute('aria-label') || a.getAttribute('data-nome-clique') || texto(a) || a.getAttribute('name') || a.tagName.toLowerCase();
    return t.slice(0, 40);
  }
  addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest || t.closest('.aviso-dados')) return;
    var cam = t.closest('dialog[open], #menu');
    var r = rotulo(t);
    var camada = cam ? (cam.id || 'camada') : '';
    if (r && rotulos.length < 40) rotulos.push(camada + '|' + r);
    if (cam) {
      var b = cam.getBoundingClientRect();
      if (camadas.length < 40 && b.width > 0) camadas.push([Math.round(((e.clientX - b.left) / b.width) * 1000), Math.round(e.clientY - b.top), camada, Math.round(b.height)]);
    } else if (cliques.length < 40)
      cliques.push([Math.round((e.pageX / document.documentElement.clientWidth) * 1000), Math.round(e.pageY)]);
  }, { capture: true, passive: true });
  function fim() {
    if (mandou) return;
    mandou = true;
    rolagem();
    enviar({ k: 'f', p: p, w: innerWidth, h: docH(), sc: Math.round(maxSc), tm: Math.round((Date.now() - inicio) / 1000), cl: cliques, cc: camadas, el: rotulos });
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') fim(); });
  addEventListener('pagehide', fim);
})();
