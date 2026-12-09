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
    document.title = T('Gustavo Fortini · Sistemas de Informação e Suporte de TI', 'Gustavo Fortini · Information Systems and IT Support');
    if (langBtn) {
      langBtn.textContent = l === 'en' ? 'PT' : 'EN';
      langBtn.setAttribute('lang', l === 'en' ? 'pt-BR' : 'en');
      langBtn.setAttribute('aria-label', l === 'en' ? 'Mudar para português' : 'Switch to English');
    }
    try { localStorage.setItem('lang', l); } catch(e){}
    langListeners.forEach(function(fn){ fn(); });
  };
  if (langBtn) langBtn.addEventListener('click', function(){ applyLang(lang === 'en' ? 'pt' : 'en'); });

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
  var PHRASES = {
    pt: ['Estudante de Sistemas de Informação', 'Técnico de Informática', 'Suporte, redes e infraestrutura', 'Desenvolvimento web'],
    en: ['Information Systems student', 'IT Technician', 'Support, networking and infrastructure', 'Web development']
  };
  var phrases = PHRASES[lang];
  langListeners.push(function(){ phrases = PHRASES[lang]; if (typedEl) typedEl.textContent = phrases[0]; pIdx = 0; cIdx = phrases[0].length; deleting = true; });
  var pIdx = 0, cIdx = phrases[0].length, deleting = true;
  if (typedEl && !reduceMotion) {
    var delay = 2200;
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


  // --- Detalhes dos projetos (modal com galeria) ---
  var PROJECTS = {
    odontologico: {
      kicker: 'Gestão clínica e saúde',
      title: 'Sistema Odontológico',
      desc: 'Sistema web desenvolvido para otimizar a rotina de consultórios odontológicos. Reúne controle de pacientes, agenda inteligente, prontuário eletrônico com evolução clínica e relatórios de produtividade por profissional. Acesso demo: gustavofortini952@gmail.com | Senha: gfortini12',
      points: [
        'Dashboard operacional com contagem de pacientes ativos, consultas do dia, agendamentos futuros e atendimentos realizados no mês.',
        'Fluxo de agendamento em duas etapas (Paciente → Data e Horário) com bloqueio automático de horários já ocupados por profissional e duração.',
        'Prontuário eletrônico completo com dados cadastrais, abas de evolução clínica e consultas, além de opção de impressão.',
        'Histórico de atendimentos com filtros avançados, alerta de consultas sem evolução registrada e relatórios gerenciais com taxa de cancelamento por dentista.'
      ],
      tech: ['JavaScript', 'HTML', 'CSS', 'Autenticação', 'Vercel'],
      links: [{ label: 'Abrir site', label_en: 'Open site', href: 'https://sistemaodontologico-ten.vercel.app/Dashboard.html', primary: true }],
      en: {
        kicker: 'Clinic & healthcare management',
        title: 'Dental Clinic System',
        desc: 'Web application built to streamline daily workflows in dental clinics. Combines patient management, smart scheduling, electronic health records with clinical progress, and productivity reports per dentist. Demo login: gustavofortini952@gmail.com | Password: gfortini12',
        points: [
          'Operational dashboard displaying active patients, today’s appointments, upcoming schedules, and monthly completed procedures.',
          'Two-step booking workflow (Patient → Date & Time) with automatic time-slot blocking based on practitioner availability and duration.',
          'Electronic health record featuring personal details, clinical notes, appointment history, and print-ready layout.',
          'Appointment audit log with filters, missing-notes alerts, and management reports tracking cancellation rates and performance per practitioner.'
        ],
        tech: ['JavaScript', 'HTML', 'CSS', 'Authentication', 'Vercel'],
        caps: [
          'Operational dashboard and upcoming appointments',
          'Two-step appointment booking with slot availability',
          'Electronic patient record and summary',
          'Appointment history and clinical audit modal',
          'Management reports by period and practitioner'
        ]
      },
      images: [
        ['odontologico/dashboard.webp', 'Dashboard operacional e próximas consultas'],
        ['odontologico/agendamento.webp', 'Agendamento em etapas com verificação de horários'],
        ['odontologico/prontuario.webp', 'Prontuário eletrônico e resumo do paciente'],
        ['odontologico/historico.webp', 'Histórico de consultas e detalhes clínicos'],
        ['odontologico/relatorios.webp', 'Relatórios gerenciais por período e profissional']
      ]
    },
    brasileirao: {
      kicker: 'Dados e visualização',
      title: 'Dashboard Brasileirão',
      desc: 'Painel de análise do Campeonato Brasileiro Série A. Consome uma API pública de futebol e transforma os resultados em classificação, estatísticas e gráficos que se atualizam sozinhos ao longo da temporada.',
      points: [
        'Classificação calculada a partir dos resultados, com os critérios de desempate da CBF e filtros de mandante e visitante.',
        'Gráficos de gols por rodada, média de gols e corrida pelo título.',
        'Comparador entre dois clubes e evolução de posição rodada a rodada, com até três times ao mesmo tempo.',
        'Detalhe de cada partida com gols, cartões e estatísticas, além de tema claro e escuro.'
      ],
      tech: ['JavaScript', 'API REST', 'Gráficos', 'HTML', 'CSS', 'Vercel'],
      links: [{ label: 'Abrir site', label_en: 'Open site', href: 'https://brstats.vercel.app/#visao-geral', primary: true }],
      en: {
        kicker: 'Data and visualization',
        title: 'Brasileirão Dashboard',
        desc: "Analytics dashboard for Brazil's Série A football league. It consumes a public football API and turns the results into standings, stats and charts that update on their own throughout the season.",
        points: [
          "Standings computed from match results, using the Brazilian federation's tie-breaker rules, with home and away filters.",
          'Charts for goals per round, average goals and the title race.',
          'Head-to-head club comparison and round-by-round position tracking for up to three teams at once.',
          'Per-match details with goals, cards and stats, plus light and dark themes.'
        ],
        tech: ['JavaScript', 'REST API', 'Charts', 'HTML', 'CSS', 'Vercel'],
        caps: ['Season overview', 'Standings with continental and relegation zones', 'Stats and club highlights', 'Team comparison', 'Round-by-round performance', 'Match details']
      },
      images: [
        ['brasileirao/visao-geral.webp', 'Visão geral da temporada'],
        ['brasileirao/classificacao.webp', 'Classificação com zonas de Libertadores e rebaixamento'],
        ['brasileirao/estatisticas.webp', 'Estatísticas e destaques dos clubes'],
        ['brasileirao/comparador.webp', 'Comparador de times'],
        ['brasileirao/desempenho.webp', 'Desempenho rodada a rodada'],
        ['brasileirao/partida.webp', 'Detalhe de uma partida']
      ]
    },
    galoday: {
      kicker: 'Calendário e dados',
      title: 'Galoday',
      desc: 'Agenda completa do Atlético-MG: todos os jogos da temporada em um calendário mensal, com resultados, escalações e desempenho em cada competição.',
      points: [
        'Calendário mensal com os jogos de todas as competições e filtros por campeonato e situação.',
        'Detalhe de cada jogo com placar, local e escalação desenhada no campo.',
        'Aproveitamento por competição, calculado só com partidas finalizadas.',
        'Lista cronológica de jogos e classificação do Brasileirão com o Galo em destaque.'
      ],
      tech: ['JavaScript', 'API REST', 'Banco de dados', 'HTML', 'CSS', 'Vercel'],
      links: [{ label: 'Abrir site', label_en: 'Open site', href: 'https://galoday.vercel.app/', primary: true }],
      en: {
        kicker: 'Calendar and data',
        title: 'Galoday',
        desc: "Full schedule for Atlético-MG: every match of the season in a monthly calendar, with results, lineups and performance in each competition.",
        points: [
          'Monthly calendar covering every competition, with filters by tournament and match status.',
          'Match details with score, venue and the lineup drawn on the pitch.',
          'Win rate per competition, computed from finished matches only.',
          'Chronological match list and league table with Atlético-MG highlighted.'
        ],
        tech: ['JavaScript', 'REST API', 'Database', 'HTML', 'CSS', 'Vercel'],
        caps: ['Monthly match calendar', 'Match details with lineup', 'Win rate per competition', 'Chronological match list', 'League table']
      },
      images: [
        ['galoday/calendario.webp', 'Calendário mensal de jogos'],
        ['galoday/escalacao.webp', 'Detalhe do jogo com escalação'],
        ['galoday/aproveitamento.webp', 'Aproveitamento por competição'],
        ['galoday/lista.webp', 'Lista de jogos em ordem cronológica'],
        ['galoday/classificacao.webp', 'Classificação do Brasileirão']
      ]
    }
  };

  var modal = document.getElementById('project-modal');
  if (modal && typeof modal.showModal === 'function') {
    var $ = function(id){ return document.getElementById(id); };
    var cap = function(p, i){ return lang === 'en' ? p.en.caps[i] : p.images[i][1]; };
    var showImage = function(p, i){
      var img = p.images[i];
      $('modal-img').src = 'assets/projetos/' + img[0];
      $('modal-img').alt = cap(p, i);
      $('modal-cap').textContent = cap(p, i);
      $('modal-thumbs').querySelectorAll('button').forEach(function(b, j){ b.setAttribute('aria-current', j === i); });
    };
    var openProject = function(key){
      var p = PROJECTS[key]; if (!p) return;
      var c = lang === 'en' ? p.en : p;
      $('modal-kicker').textContent = c.kicker;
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
        a.textContent = (lang === 'en' ? l.label_en : l.label) + ' ↗';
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
    var USER = 'gustavoftn', HIDE = ['portifolio-GustavoFortini'];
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
        var p = document.createElement('p'); p.textContent = r.description || T('Sem descrição.', 'No description.');
        var meta = document.createElement('div'); meta.className = 'repo-meta';
        if (r.language) { var l = document.createElement('span'); l.className = 'lang'; l.textContent = r.language; meta.appendChild(l); }
        var d = document.createElement('span');
        d.textContent = T('Atualizado em ', 'Updated ') + new Date(r.pushed_at).toLocaleDateString(T('pt-BR', 'en-US'), { month: 'short', year: 'numeric' });
        meta.appendChild(d);
        a.appendChild(b); a.appendChild(p); a.appendChild(meta);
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
        reposEl.innerHTML = '<p class="repos-empty">' + T('Não foi possível carregar agora.', "Couldn't load right now.") + ' <a class="lnk" href="https://github.com/' + USER + '?tab=repositories" target="_blank" rel="noopener">' + T('Ver no GitHub', 'View on GitHub') + ' ↗</a></p>';
      });
  }

  // --- Formulário de contato (FormSubmit, sem servidor) ---
  var form = document.getElementById('contact-form');
  if (form && window.fetch) {
    var status = document.getElementById('form-status');
    form.addEventListener('submit', function(e){
      e.preventDefault();
      if (form._honey && form._honey.value) return;
      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true; btn.textContent = T('Enviando…', 'Sending…');
      status.className = 'form-status'; status.textContent = '';
      fetch(form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), {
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
        status.innerHTML = T('Não foi possível enviar agora. Tente pelo ', "Couldn't send right now. Please try ") + '<a href="mailto:gustavofortini013@gmail.com">' + T('e-mail', 'email') + '</a>.';
      })
      .then(function(){ btn.disabled = false; btn.textContent = T('Enviar mensagem', 'Send message'); });
    });
  }

  if (lang === 'en') applyLang('en');

  // --- Ano no rodapé ---
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
