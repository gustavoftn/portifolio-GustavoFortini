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
  if (!root.getAttribute('data-theme')) applyTheme('light');
  themeBtn.addEventListener('click', function(){
    applyTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
  });


  // --- Idioma (PT/EN) ---
  var EN = window.I18N_EN || {};
  var lang = 'pt';
  try {
    var qs = new URLSearchParams(location.search).get('lang');
    lang = qs || localStorage.getItem('lang') || ((navigator.language || 'pt').toLowerCase().indexOf('pt') === 0 ? 'pt' : 'en');
  } catch(e){}
  if (lang !== 'en') lang = 'pt';
  var T = function(pt, en){ return lang === 'en' ? en : pt; };
  var textNodes = null, attrEls = null, ATTRS = ['aria-label', 'alt', 'title'];
  var collect = function(){
    textNodes = [];
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function(n){
        var p = n.parentNode && n.parentNode.nodeName;
        if (p === 'SCRIPT' || p === 'STYLE') return NodeFilter.FILTER_REJECT;
        return EN[n.nodeValue.trim()] ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      }
    });
    while (w.nextNode()) { var n = w.currentNode; n._pt = n.nodeValue; textNodes.push(n); }
    attrEls = [];
    document.querySelectorAll('[aria-label],[alt],[title]').forEach(function(el){
      ATTRS.forEach(function(a){
        var v = el.getAttribute(a);
        if (v && EN[v]) { el['_pt_' + a] = v; attrEls.push([el, a]); }
      });
    });
  };
  var langBtn = document.getElementById('lang-btn');
  var langListeners = [];
  var applyLang = function(l){
    lang = l;
    if (!textNodes) collect();
    textNodes.forEach(function(n){
      var k = n._pt.trim();
      n.nodeValue = l === 'en' ? n._pt.replace(k, EN[k]) : n._pt;
    });
    attrEls.forEach(function(x){
      var pt = x[0]['_pt_' + x[1]];
      x[0].setAttribute(x[1], l === 'en' ? EN[pt] : pt);
    });
    root.setAttribute('lang', l === 'en' ? 'en' : 'pt-BR');
    document.title = T('Gustavo Fortini | Suporte de TI e desenvolvimento web', 'Gustavo Fortini | IT support and web development');
    if (langBtn) {
      langBtn.textContent = l === 'en' ? 'PT' : 'EN';
      langBtn.setAttribute('lang', l === 'en' ? 'pt-BR' : 'en');
      langBtn.setAttribute('aria-label', l === 'en' ? 'Mudar para português' : 'Switch to English');
    }
    try { localStorage.setItem('lang', l); } catch(e){}
    langListeners.forEach(function(fn){ fn(); });
  };
  if (langBtn) langBtn.addEventListener('click', function(){ applyLang(lang === 'en' ? 'pt' : 'en'); });

  // --- Fundo: traços que se viram para o cursor. Só se mexe em resposta à pessoa, depois para ---
  var field = document.getElementById('field'), ctx = field && field.getContext && field.getContext('2d');
  if (ctx) {
    var GAP = 36, REACH = 190, REST = -Math.PI / 4;
    var strokes = [], waves = [], pointer = null, frame = 0, colors = {}, W = 0, H = 0;
    var readColors = function(){
      var s = getComputedStyle(root);
      colors = { base: s.getPropertyValue('--field').trim(), accent: s.getPropertyValue('--accent').trim() };
    };
    var paint = function(){
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      var line = function(s){
        var l = 4 + 4 * s.glow, dx = Math.cos(s.angle) * l, dy = Math.sin(s.angle) * l;
        ctx.moveTo(s.x - dx, s.y - dy); ctx.lineTo(s.x + dx, s.y + dy);
      };
      ctx.strokeStyle = colors.base; ctx.beginPath(); strokes.forEach(line); ctx.stroke();
      ctx.strokeStyle = colors.accent;
      strokes.forEach(function(s){
        if (s.glow < .02) return;
        ctx.globalAlpha = s.glow * .8; ctx.beginPath(); line(s); ctx.stroke();
      });
      ctx.globalAlpha = 1;
    };
    var tick = function(t){
      var moving = false;
      waves = waves.filter(function(w){ return (t - w.t) * .9 < Math.max(W, H) * 1.3; });
      strokes.forEach(function(s){
        var target = REST, glow = 0;
        var pull = function(x, y, f){ if (f > glow) { glow = f; target = Math.atan2(y - s.y, x - s.x); } };
        if (pointer) pull(pointer.x, pointer.y, Math.max(0, 1 - Math.hypot(pointer.x - s.x, pointer.y - s.y) / REACH));
        waves.forEach(function(w){
          var ring = Math.abs(Math.hypot(w.x - s.x, w.y - s.y) - (t - w.t) * .9);
          pull(w.x, w.y, Math.max(0, 1 - ring / 110) * .5);
        });
        // O traço não tem frente nem verso: gira sempre pelo lado mais curto
        var turn = target - s.angle; turn -= Math.PI * Math.round(turn / Math.PI);
        s.angle += turn * .14; s.glow += (glow - s.glow) * .14;
        if (Math.abs(turn) > .01 || Math.abs(glow - s.glow) > .01) moving = true;
      });
      paint();
      frame = moving || waves.length ? requestAnimationFrame(tick) : 0;
    };
    var wake = function(){ if (!frame && !reduceMotion) frame = requestAnimationFrame(tick); };
    var layout = function(){
      var d = Math.min(window.devicePixelRatio || 1, 2);
      W = field.clientWidth; H = field.clientHeight;
      field.width = W * d; field.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      strokes = [];
      for (var y = GAP / 2; y < H + GAP; y += GAP) for (var x = GAP / 2; x < W + GAP; x += GAP) strokes.push({ x: x, y: y, angle: REST, glow: 0 });
      readColors(); paint(); wake();
    };
    var ripple = function(x, y){ if (!reduceMotion) { waves = waves.slice(-2); waves.push({ x: x, y: y, t: performance.now() }); wake(); } };
    window.addEventListener('pointermove', function(e){ pointer = { x: e.clientX, y: e.clientY }; wake(); }, { passive: true });
    window.addEventListener('pointerdown', function(e){ ripple(e.clientX, e.clientY); }, { passive: true });
    var leave = function(e){ if (e.type === 'mouseleave' || e.pointerType !== 'mouse') { pointer = null; wake(); } };
    root.addEventListener('mouseleave', leave);
    window.addEventListener('pointerup', leave);
    window.addEventListener('pointercancel', leave);
    window.addEventListener('resize', function(){ if (field.clientWidth !== W || field.clientHeight !== H) layout(); });
    new MutationObserver(function(){ readColors(); paint(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    layout();
    ripple(W * .75, H * .3);
  }

  // --- Menu no celular ---
  var menuBtn = document.getElementById('menu-btn');
  var menu = document.getElementById('menu');
  var setMenu = function(open){ menuBtn.setAttribute('aria-expanded', open); menu.classList.toggle('open', open); };
  menuBtn.addEventListener('click', function(){ setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
  menu.addEventListener('click', function(e){ if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
  });

  // --- Copiar e-mail ---
  var copyBtn = document.getElementById('copy-mail');
  if (copyBtn) {
    if (!navigator.clipboard) copyBtn.hidden = true;
    var copyLabel = function(){ copyBtn.textContent = T('Copiar e-mail', 'Copy email'); };
    copyBtn.addEventListener('click', function(){
      navigator.clipboard.writeText('gustavofortini.tech@gmail.com').then(function(){
        copyBtn.textContent = T('E-mail copiado', 'Email copied');
      }, function(){
        copyBtn.textContent = T('Não deu para copiar', "Couldn't copy");
      }).then(function(){ setTimeout(copyLabel, 2500); });
    });
  }

  // --- Cabeçalho e link ativo ---
  var header = document.querySelector('header.top');
  var sections = document.querySelectorAll('main section[id]');
  var navLinks = document.querySelectorAll('nav ul a');
  var onScroll = function(){
    var y = window.scrollY;
    header.classList.toggle('scrolled', y > 10);
    var current = '';
    sections.forEach(function(sec){ if (sec.offsetTop <= y + 140) current = sec.id; });
    navLinks.forEach(function(a){ a.classList.toggle('active', a.getAttribute('href') === '#' + current); });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();


  // --- Detalhes dos projetos (modal com galeria) ---
  var PROJECTS = {
    chamados: {
      title: 'Chamados de TI',
      desc: 'Sistema de help desk para abrir, atender e acompanhar chamados de suporte, com três perfis: usuário, técnico e gestor. As pessoas e os chamados das imagens são fictícios.',
      points: [
        'Fila ordenada por urgência, com filtros por status, prioridade e nível. O prazo depende da prioridade, de 4 a 72 horas.',
        'O técnico assume, comenta, escala do N1 para o N2 e resolve. Cada passo fica no histórico do chamado.',
        'Se dois técnicos mexem no mesmo chamado, o segundo recebe um aviso em vez de apagar o trabalho do primeiro.',
        'Painel do gestor com atrasos, chamados resolvidos no prazo e tempo médio por técnico.',
        '30 testes automáticos cobrem regras, login, permissões e prazos.'
      ],
      tech: ['C#', 'ASP.NET Core', 'Entity Framework Core', 'SQLite', 'React', 'TypeScript', 'JWT'],
      links: [{ label: 'Ver código', label_en: 'View code', href: 'https://github.com/gustavoftn/sistema-de-chamado', primary: true }],
      en: {
        title: 'IT Help Desk',
        desc: 'Help desk system to open, handle and track support tickets, with three roles: user, technician and manager. The people and tickets in the screenshots are fictional, and the interface is in Portuguese.',
        points: [
          'Queue sorted by urgency, with filters by status, priority and tier. The deadline depends on the priority, from 4 to 72 hours.',
          'Technicians take a ticket, comment, escalate it from tier 1 to tier 2 and resolve it. Every step is kept in the ticket history.',
          "If two technicians change the same ticket, the second one gets a warning instead of overwriting the first one's work.",
          'Manager dashboard with overdue tickets, on-time resolutions and average time per technician.',
          '30 automated tests cover rules, sign-in, permissions and deadlines.'
        ],
        tech: ['C#', 'ASP.NET Core', 'Entity Framework Core', 'SQLite', 'React', 'TypeScript', 'JWT'],
        caps: ['Ticket queue, most urgent first', 'Ticket details with history and deadline', 'Manager dashboard', 'Opening a ticket']
      },
      images: [
        ['chamados/fila.webp', 'Fila de chamados, os mais urgentes primeiro'],
        ['chamados/detalhe.webp', 'Detalhe do chamado com histórico e prazo'],
        ['chamados/painel.webp', 'Painel do gestor'],
        ['chamados/novo.webp', 'Abertura de um chamado']
      ]
    },
    galoday: {
      title: 'Galoday',
      desc: 'Agenda completa do Atlético-MG: todos os jogos da temporada (Brasileirão, Copa do Brasil, Sul-Americana e Campeonato Mineiro) em um calendário mensal, com resultados, escalações e desempenho em cada competição. Pode ser instalado como app no celular.',
      points: [
        'Ingresso do próximo jogo com contagem regressiva, data, horário e local, além dos últimos 5 resultados e da posição no Brasileirão.',
        'Detalhe de cada jogo com placar, autores dos gols, local e escalação desenhada no campo, com reservas e substituições.',
        'Classificação do Brasileirão com simulador da rodada: preencha os placares e veja a tabela mudar.',
        'Elenco com artilheiros, assistências e jogos do ano, além de número, idade e nacionalidade de cada jogador.',
        'Aproveitamento geral, em casa, fora e por competição, tema claro e escuro, avisos dos jogos no celular e app instalável (PWA).'
      ],
      tech: ['JavaScript', 'API REST', 'Serverless', 'Supabase', 'PWA', 'Vercel'],
      links: [{ label: 'Abrir site', label_en: 'Open site', href: 'https://galoday.vercel.app/', primary: true }],
      en: {
        title: 'Galoday',
        desc: 'Full schedule for Atlético-MG: every match of the season (Brazilian league, Brazilian Cup, Copa Sudamericana and the state championship) in a monthly calendar, with results, lineups and performance in each competition. It can be installed as an app on your phone.',
        points: [
          'Next-match ticket with a countdown, date, time and venue, plus the last 5 results and the current league position.',
          'Match details with score, goal scorers, venue and the lineup drawn on the pitch, including substitutes and substitutions.',
          'League table with a round simulator: fill in the scores and watch the table change.',
          "Squad page with the year's goals, assists and appearances, plus each player's number, age and nationality.",
          'Overall, home, away and per-competition win rate, light and dark themes, match alerts on your phone and an installable app (PWA).'
        ],
        tech: ['JavaScript', 'REST API', 'Serverless', 'Supabase', 'PWA', 'Vercel'],
        caps: ['Next-match ticket and season summary', 'Monthly match calendar', 'Match details with lineup', 'Squad with the leaders of the year', 'Chronological match list', 'League table with round simulator', 'Win rate per competition']
      },
      images: [
        ['galoday/inicio.webp', 'Ingresso do próximo jogo e resumo da temporada'],
        ['galoday/calendario.webp', 'Calendário mensal de jogos'],
        ['galoday/escalacao.webp', 'Detalhe do jogo com escalação'],
        ['galoday/elenco.webp', 'Elenco com os destaques do ano'],
        ['galoday/lista.webp', 'Lista de jogos em ordem cronológica'],
        ['galoday/classificacao.webp', 'Classificação do Brasileirão com simulador da rodada'],
        ['galoday/aproveitamento.webp', 'Aproveitamento por competição']
      ]
    },
    notafacil: {
      title: 'Nota Fácil',
      desc: 'Aplicação web para estudantes de instituições que usam o Canvas. Busca notas, provas e entregas direto da API do Canvas e mostra em que pé está cada matéria. As imagens usam um aluno fictício.',
      points: [
        'Painel com a nota lançada, o que ainda dá para alcançar e o aproveitamento necessário para passar em cada matéria.',
        'Simulador de notas, calendário de provas e entregas com exportação para a agenda (.ics) e guia de estudo com os materiais do curso.',
        'Plano de formatura com as matérias que faltam, distribuídas por semestre, e o horário da semana.',
        'Login próprio com senha guardada em hash, token do Canvas cifrado no servidor e limite de tentativas de acesso.'
      ],
      tech: ['TypeScript', 'React', 'Node.js', 'Express', 'PostgreSQL', 'API do Canvas', 'Vercel'],
      links: [
        { label: 'Abrir site', label_en: 'Open site', href: 'https://notafacil-one.vercel.app/', primary: true },
        { label: 'Ver código', label_en: 'View code', href: 'https://github.com/gustavoftn/Nota-Facil' }
      ],
      en: {
        title: 'Nota Fácil',
        desc: 'Web app for students at institutions that use Canvas. It pulls grades, exams and assignments from the Canvas API and shows where each course stands. The screenshots use a fictional student.',
        points: [
          'Dashboard with the current grade, what can still be reached and the score needed to pass each course.',
          'Grade simulator, calendar of exams and assignments with calendar export (.ics) and a study guide with the course materials.',
          'Graduation plan with the remaining courses spread across semesters, plus the weekly timetable.',
          'Its own login with hashed passwords, a Canvas token encrypted on the server and a limit on sign-in attempts.'
        ],
        tech: ['TypeScript', 'React', 'Node.js', 'Express', 'PostgreSQL', 'Canvas API', 'Vercel'],
        caps: ['Dashboard with grades per course', 'Courses with what is needed to pass', 'Calendar of exams and assignments', 'Graduation plan by semester', 'Study guide with course materials']
      },
      images: [
        ['notafacil/painel.webp', 'Painel com as notas por matéria'],
        ['notafacil/materias.webp', 'Matérias com o que falta para passar'],
        ['notafacil/calendario.webp', 'Calendário de provas e entregas'],
        ['notafacil/formatura.webp', 'Plano de formatura por semestre'],
        ['notafacil/estudo.webp', 'Guia de estudo com os materiais do curso']
      ]
    }
  };

  var modal = document.getElementById('project-modal');
  if (modal && typeof modal.showModal === 'function') {
    var $ = function(id){ return document.getElementById(id); };
    var cap = function(p, i){ return lang === 'en' ? p.en.caps[i] : p.images[i][1]; };
    var shown = null, shownIdx = 0;
    var showImage = function(p, i){
      shown = p; shownIdx = i;
      var img = p.images[i];
      $('modal-img').src = 'assets/projetos/' + img[0];
      $('modal-img').alt = cap(p, i);
      $('modal-cap').textContent = cap(p, i);
      $('modal-thumbs').querySelectorAll('button').forEach(function(b, j){ b.setAttribute('aria-current', j === i); });
    };
    var openProject = function(key){
      var p = PROJECTS[key]; if (!p) return;
      var c = lang === 'en' ? p.en : p;
      $('modal-title').textContent = c.title;
      $('modal-desc').textContent = c.desc;
      $('modal-points').innerHTML = '';
      c.points.forEach(function(t){ var li = document.createElement('li'); li.textContent = t; $('modal-points').appendChild(li); });
      $('modal-tech').innerHTML = '';
      c.tech.forEach(function(t){ var li = document.createElement('li'); li.textContent = t; $('modal-tech').appendChild(li); });
      $('modal-links').innerHTML = '';
      p.links.forEach(function(l){
        var a = document.createElement('a');
        a.className = 'btn' + (l.primary ? ' primary' : '');
        a.href = l.href; a.target = '_blank'; a.rel = 'noopener';
        a.textContent = (lang === 'en' ? l.label_en : l.label);
        $('modal-links').appendChild(a);
      });
      $('modal-thumbs').innerHTML = '';
      p.images.forEach(function(img, i){
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', T('Imagem ', 'Image ') + (i + 1) + ': ' + cap(p, i));
        b.innerHTML = '<img loading="lazy" alt="" src="assets/projetos/' + img[0] + '">';
        b.addEventListener('click', function(){ showImage(p, i); });
        $('modal-thumbs').appendChild(b);
      });
      showImage(p, 0);
      modal.showModal();
      document.body.classList.add('modal-open');
      modal.scrollTop = 0;
    };
    var stepImage = function(d){ if (shown) showImage(shown, (shownIdx + d + shown.images.length) % shown.images.length); };
    $('modal-prev').addEventListener('click', function(){ stepImage(-1); });
    $('modal-next').addEventListener('click', function(){ stepImage(1); });
    modal.addEventListener('keydown', function(e){
      if (e.key === 'ArrowLeft') stepImage(-1);
      if (e.key === 'ArrowRight') stepImage(1);
    });
    document.querySelectorAll('[data-open]').forEach(function(el){
      el.addEventListener('click', function(){ openProject(el.getAttribute('data-open')); });
    });
    modal.querySelector('[data-close]').addEventListener('click', function(){ modal.close(); });
    modal.addEventListener('click', function(e){ if (e.target === modal) modal.close(); });
    modal.addEventListener('close', function(){ document.body.classList.remove('modal-open'); });
  }

  // --- Prévia do currículo ---
  var cvModal = document.getElementById('cv-modal');
  if (cvModal && typeof cvModal.showModal === 'function') {
    document.querySelectorAll('[data-cv]').forEach(function(a){
      a.addEventListener('click', function(e){
        e.preventDefault();
        cvModal.showModal();
        cvModal.scrollTop = 0;
        document.body.classList.add('modal-open');
      });
    });
    cvModal.querySelector('[data-close]').addEventListener('click', function(){ cvModal.close(); });
    cvModal.addEventListener('click', function(e){ if (e.target === cvModal) cvModal.close(); });
    cvModal.addEventListener('close', function(){ document.body.classList.remove('modal-open'); });
  }

  // --- Repositórios públicos do GitHub ---
  var reposEl = document.getElementById('repos');
  if (reposEl && window.fetch) {
    var USER = 'gustavoftn', HIDE = ['portifolio-GustavoFortini', 'gustavoftn', 'Brasileirao-Analytics', 'arquiba', 'outfit', 'Sistema-odontologico'];
    var lastRepos = null;
    var renderRepos = function(list){
      lastRepos = list;
      list = list.filter(function(r){ return !r.fork && HIDE.indexOf(r.name) === -1; }).slice(0, 6);
      if (!list.length) { reposEl.innerHTML = '<p class="repos-empty">' + T('Nenhum repositório público por enquanto.', 'No public repositories yet.') + '</p>'; return; }
      reposEl.innerHTML = '';
      list.forEach(function(r){
        var a = document.createElement('a');
        a.className = 'repo'; a.href = r.html_url; a.target = '_blank'; a.rel = 'noopener';
        var b = document.createElement('b'); b.textContent = r.name;
        var p = document.createElement('p'); p.textContent = r.description || '';
        var meta = document.createElement('div'); meta.className = 'repo-meta';
        if (r.language) { var l = document.createElement('span'); l.className = 'lang'; l.textContent = r.language; meta.appendChild(l); }
        var d = document.createElement('span');
        d.textContent = T('Atualizado em ', 'Updated ') + new Date(r.pushed_at).toLocaleDateString(T('pt-BR', 'en-US'), { month: 'short', year: 'numeric' });
        meta.appendChild(d);
        a.appendChild(b); if (r.description) a.appendChild(p); a.appendChild(meta);
        reposEl.appendChild(a);
      });
    };
    langListeners.push(function(){ if (lastRepos) renderRepos(lastRepos.map(function(r){ return r; })); });
    var cached = null;
    try { cached = JSON.parse(sessionStorage.getItem('gh-repos') || 'null'); } catch(e){}
    if (cached) renderRepos(cached);
    else fetch('https://api.github.com/users/' + USER + '/repos?sort=pushed&per_page=30')
      .then(function(r){ if (!r.ok) throw r; return r.json(); })
      .then(function(data){
        var slim = data.map(function(r){ return { name: r.name, fork: r.fork, html_url: r.html_url, description: r.description, language: r.language, pushed_at: r.pushed_at }; });
        try { sessionStorage.setItem('gh-repos', JSON.stringify(slim)); } catch(e){}
        renderRepos(slim);
      })
      .catch(function(){
        reposEl.innerHTML = '<p class="repos-empty">' + T('Não foi possível carregar agora.', "Couldn't load right now.") + ' <a class="lnk" href="https://github.com/' + USER + '?tab=repositories" target="_blank" rel="noopener">' + T('Ver no GitHub', 'View on GitHub') + '</a></p>';
      });
  }

  // --- Formulário de contato (Web3Forms, sem servidor) ---
  var form = document.getElementById('contact-form');
  if (form && window.fetch) {
    var status = document.getElementById('form-status');
    form.addEventListener('submit', function(e){
      e.preventDefault();
      if (form.botcheck && form.botcheck.checked) return;
      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true; btn.textContent = T('Enviando…', 'Sending…');
      status.className = 'form-status'; status.textContent = '';
      fetch(form.action, {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: new FormData(form)
      })
      .then(function(r){ return r.json().then(function(d){ if (!r.ok || String(d.success) === 'false') throw d; }); })
      .then(function(){
        form.reset();
        status.className = 'form-status ok';
        status.textContent = T('Mensagem enviada! Respondo o mais rápido possível.', "Message sent! I'll get back to you soon.");
      })
      .catch(function(){
        status.className = 'form-status err';
        status.innerHTML = T('Não foi possível enviar agora. Tente pelo ', "Couldn't send right now. Please try ") + '<a href="mailto:gustavofortini.tech@gmail.com">' + T('e-mail', 'email') + '</a>.';
      })
      .then(function(){ btn.disabled = false; btn.textContent = T('Enviar mensagem', 'Send message'); });
    });
  }

  if (lang === 'en') applyLang('en');

  // --- Ano no rodapé ---
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
