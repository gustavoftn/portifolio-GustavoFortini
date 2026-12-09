(function(){
  'use strict';
  var root = document.documentElement;
  var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');

  // --- Tema claro/escuro ---
  var themeBtn = document.getElementById('theme-btn');
  function applyTheme(t){
    root.setAttribute('data-theme', t);
    try { localStorage.setItem('theme', t); } catch(e){}
  }
  if (!root.getAttribute('data-theme')) applyTheme('dark');
  themeBtn.addEventListener('click', function(){
    applyTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
  });

  // --- Crachá com física de pêndulo ---
  var sw = document.getElementById('swing');
  if (sw) {
    var th = reduceMotion ? 0 : 0.35, om = 0, drag = false, lt = 0, lm = 0, W2 = 7, DMP = 0.9, lastTap = 0;
    var ang = function(e){
      var r = sw.getBoundingClientRect(),
          dx = e.clientX - r.left,
          dy = Math.max(60, e.clientY - r.top);
      return Math.max(-1.3, Math.min(1.3, Math.atan2(-dx, dy)));
    };
    sw.addEventListener('pointerdown', function(e){
      var now = performance.now();
      if (now - lastTap < 320) { th = 0; om = 0; lastTap = now; return; } // toque duplo centraliza
      lastTap = now;
      drag = true; lm = now;
      sw.classList.add('g');
      sw.setPointerCapture(e.pointerId);
      om = 0; th = ang(e);
      e.preventDefault();
    });
    sw.addEventListener('pointermove', function(e){
      if (!drag) return;
      var n = ang(e), now = performance.now(), dt = Math.max((now - lm) / 1000, 0.008);
      om = Math.max(-14, Math.min(14, 0.5 * om + 0.5 * (n - th) / dt));
      th = n; lm = now;
    });
    var rel = function(){ drag = false; sw.classList.remove('g'); };
    sw.addEventListener('pointerup', rel);
    sw.addEventListener('pointercancel', rel);
    sw.addEventListener('lostpointercapture', rel);
    var step = function(t){
      var dt = Math.min((t - lt) / 1000 || 0.016, 0.04); lt = t;
      if (!drag) {
        om += (-W2 * Math.sin(th) - DMP * om) * dt;
        th += om * dt;
        if (Math.abs(th) < 0.0004 && Math.abs(om) < 0.002) { th = 0; om = 0; }
      }
      sw.style.transform = 'rotate(' + th + 'rad)';
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // --- Efeito de digitação ---
  var typedEl = document.getElementById('typed-role');
  var phrases = [
    'Estudante de Sistemas de Informação',
    'Técnico de Informática',
    'Suporte, redes e infraestrutura',
    'Desenvolvimento web'
  ];
  if (typedEl && !reduceMotion) {
    var pIdx = 0, cIdx = phrases[0].length, deleting = true, delay = 2200;
    var type = function(){
      var cur = phrases[pIdx];
      if (deleting) {
        typedEl.textContent = cur.slice(0, --cIdx);
        delay = 30;
        if (cIdx === 0) { deleting = false; pIdx = (pIdx + 1) % phrases.length; delay = 350; }
      } else {
        cur = phrases[pIdx];
        typedEl.textContent = cur.slice(0, ++cIdx);
        delay = 55 + Math.random() * 40;
        if (cIdx === cur.length) { deleting = true; delay = 2200; }
      }
      setTimeout(type, delay);
    };
    setTimeout(type, delay);
  }

  // --- Revelar ao rolar ---
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function(el, i){
      var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.transitionDelay = Math.min(sib, 4) * 70 + 'ms';
      io.observe(el);
    });
  } else {
    reveals.forEach(function(el){ el.classList.add('visible'); });
  }

  // --- Cabeçalho, link ativo e botão de voltar ao topo ---
  var header = document.querySelector('header.top');
  var backTop = document.getElementById('back-top');
  var sections = document.querySelectorAll('main section[id]');
  var navLinks = document.querySelectorAll('nav ul a');
  var onScroll = function(){
    var y = window.scrollY;
    header.classList.toggle('scrolled', y > 10);
    backTop.classList.toggle('show', y > 600);
    var current = '';
    sections.forEach(function(sec){ if (sec.offsetTop <= y + 140) current = sec.id; });
    navLinks.forEach(function(a){ a.classList.toggle('active', a.getAttribute('href') === '#' + current); });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  backTop.addEventListener('click', function(){ window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); });

  // --- Ano no rodapé ---
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
