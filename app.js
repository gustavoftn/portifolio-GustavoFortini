(function(){
  // --- Skills filter tabs ---
  var btns = document.querySelectorAll('#tabs button'),
      items = document.querySelectorAll('#skills .skill');
  btns.forEach(function(b){
    b.addEventListener('click', function(){
      btns.forEach(function(x){ x.setAttribute('aria-pressed', x === b); });
      items.forEach(function(i){
        i.hidden = !(b.dataset.c === 'all' || i.dataset.c === b.dataset.c);
      });
    });
  });

  // --- Lanyard swing physics (original + polish) ---
  var sw = document.getElementById('swing'),
      th = 0.35, om = 0, drag = false, lt = 0, lm = 0,
      W2 = 7, DMP = 0.9;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) th = 0;

  function ang(e){
    var r = sw.getBoundingClientRect(),
        dx = e.clientX - r.left,
        dy = Math.max(60, e.clientY - r.top);
    return Math.max(-1.3, Math.min(1.3, Math.atan2(-dx, dy)));
  }

  sw.addEventListener('pointerdown', function(e){
    drag = true; lm = performance.now();
    sw.classList.add('g');
    sw.setPointerCapture(e.pointerId);
    om = 0; th = ang(e);
    e.preventDefault();
  });

  sw.addEventListener('pointermove', function(e){
    if (!drag) return;
    var n = ang(e), now = performance.now(),
        dt = Math.max((now - lm) / 1000, 0.008);
    var v = (n - th) / dt;
    om = Math.max(-14, Math.min(14, 0.5 * om + 0.5 * v));
    th = n; lm = now;
  });

  function rel(){ drag = false; sw.classList.remove('g'); }
  sw.addEventListener('pointerup', rel);
  sw.addEventListener('pointercancel', rel);
  sw.addEventListener('lostpointercapture', rel);

  // Double-click / double-tap to reset
  var lastTap = 0;
  sw.addEventListener('pointerdown', function(e){
    var now = performance.now();
    if (now - lastTap < 320) {
      th = 0; om = 0;
    }
    lastTap = now;
  });

  function step(t){
    var dt = Math.min((t - lt) / 1000 || 0.016, 0.04); lt = t;
    if (!drag) {
      om += (-W2 * Math.sin(th) - DMP * om) * dt;
      th += om * dt;
      if (Math.abs(th) < 0.0004 && Math.abs(om) < 0.002) { th = 0; om = 0; }
    }
    sw.style.transform = 'rotate(' + th + 'rad)';
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);

  // --- Theme toggle ---
  var themeBtn = document.getElementById('theme-btn');
  var root = document.documentElement;

  function getPreferred() {
    var stored = localStorage.getItem('theme');
    if (stored) return stored;
    return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  function applyTheme(t) {
    root.setAttribute('data-theme', t);
    localStorage.setItem('theme', t);
  }

  applyTheme(getPreferred());

  themeBtn.addEventListener('click', function(){
    var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    applyTheme(next);
  });

  // --- Typing effect ---
  var typedEl = document.getElementById('typed-role');
  var phrases = [
    'Estudante de Sistemas de Informação',
    'Suporte técnico',
    'Apaixonado por tecnologia',
    'Em constante aprendizado'
  ];
  var pIdx = 0, cIdx = 0, deleting = false, typeDelay = 70;

  function type() {
    if (!typedEl) return;
    var current = phrases[pIdx];
    if (!deleting) {
      typedEl.textContent = current.slice(0, ++cIdx);
      if (cIdx === current.length) {
        deleting = true;
        typeDelay = 1800;
      } else {
        typeDelay = 65 + Math.random() * 40;
      }
    } else {
      typedEl.textContent = current.slice(0, --cIdx);
      typeDelay = 32;
      if (cIdx === 0) {
        deleting = false;
        pIdx = (pIdx + 1) % phrases.length;
        typeDelay = 400;
      }
    }
    setTimeout(type, typeDelay);
  }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    setTimeout(type, 600);
  } else if (typedEl) {
    typedEl.textContent = phrases[0];
  }

  // --- Scroll reveal ---
  var reveals = document.querySelectorAll('.reveal, .project-card, .time li, .int .panel');
  var skillCards = document.querySelectorAll('.skill');

  var observer = new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        if (entry.target.classList.contains('skill')) {
          entry.target.classList.add('in-view');
        }
      }
    });
  }, { threshold: 0.05, rootMargin: '0px 0px -10px 0px' });

  reveals.forEach(function(el){ observer.observe(el); });
  skillCards.forEach(function(el){ observer.observe(el); });

  // Hero reveals immediately
  document.querySelectorAll('.hero .reveal').forEach(function(el, i){
    setTimeout(function(){ el.classList.add('visible'); }, 120 + i * 90);
  });

  // --- Active nav link (scroll spy) ---
  var sections = document.querySelectorAll('section[id], #home');
  var navLinks = document.querySelectorAll('nav ul a');

  function updateActiveNav() {
    var scrollY = window.scrollY + 120;
    var current = '';
    sections.forEach(function(sec){
      if (sec.offsetTop <= scrollY) current = sec.id;
    });
    navLinks.forEach(function(link){
      link.classList.toggle('active', link.getAttribute('href') === '#' + current);
    });
  }
  window.addEventListener('scroll', updateActiveNav, { passive: true });
  updateActiveNav();

  // --- Back to top ---
  var backTop = document.getElementById('back-top');
  window.addEventListener('scroll', function(){
    backTop.classList.toggle('show', window.scrollY > 500);
  }, { passive: true });

  backTop.addEventListener('click', function(){
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // --- Smooth hover magnetic-ish effect on buttons (subtle) ---
  document.querySelectorAll('.btn').forEach(function(btn){
    btn.addEventListener('mousemove', function(e){
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var r = btn.getBoundingClientRect();
      var x = e.clientX - r.left - r.width / 2;
      var y = e.clientY - r.top - r.height / 2;
      btn.style.transform = 'translateY(-4px) translate(' + (x * 0.08) + 'px,' + (y * 0.08) + 'px)';
    });
    btn.addEventListener('mouseleave', function(){
      btn.style.transform = '';
    });
  });

  
  
})();
