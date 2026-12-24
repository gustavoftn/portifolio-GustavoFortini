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
    notafacil: {
      kicker: 'Vida acadêmica',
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
        kicker: 'Student life',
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
    },
    odontologico: {
      kicker: 'Gestão clínica e saúde',
      title: 'Sistema Odontológico',
      desc: 'Sistema web desenvolvido para otimizar a rotina de consultórios odontológicos. Reúne controle de pacientes, agenda inteligente, prontuário eletrônico com evolução clínica e relatórios de produtividade por profissional.',
      points: [
        'Dashboard operacional com contagem de pacientes ativos, consultas do dia, agendamentos futuros e atendimentos realizados no mês.',
        'Fluxo de agendamento em duas etapas (Paciente → Data e Horário) com bloqueio automático de horários já ocupados por profissional e duração.',
        'Prontuário eletrônico completo com dados cadastrais, abas de evolução clínica e consultas, além de opção de impressão.',
        'Histórico de atendimentos com filtros avançados, alerta de consultas sem evolução registrada e relatórios gerenciais com taxa de cancelamento por dentista.'
      ],
      tech: ['JavaScript', 'HTML', 'CSS', 'Autenticação', 'Vercel'],
      links: [],
      en: {
        kicker: 'Clinic & healthcare management',
        title: 'Dental Clinic System',
        desc: 'Web application built to streamline daily workflows in dental clinics. Combines patient management, smart scheduling, electronic health records with clinical progress, and productivity reports per dentist.',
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
      desc: 'Painel de análise do Campeonato Brasileiro Série A feito em JavaScript puro, sem frameworks. Consome a API pública da ESPN e transforma os resultados em classificação, partidas, estatísticas e gráficos que se atualizam sozinhos, com temporadas desde 2021.',
      points: [
        'Classificação calculada a partir dos resultados, com os critérios de desempate da CBF, recortes de mandante e visitante e zonas de Libertadores e rebaixamento.',
        'Todos os 380 jogos com filtros por rodada, clube e status. Cada partida abre com gols, cartões, estatísticas, estádio e histórico de confrontos.',
        'Comparador entre dois clubes com confronto direto, e evolução de posição e pontuação de até três times ao mesmo tempo.',
        'Atualização automática (a cada minuto com jogo ao vivo), cache local com aviso quando a conexão cai, tema claro e escuro e layout responsivo.'
      ],
      tech: ['JavaScript', 'API REST', 'Chart.js', 'HTML', 'CSS', 'Vercel'],
      links: [{ label: 'Abrir site', label_en: 'Open site', href: 'https://brstats.vercel.app/#visao-geral', primary: true }],
      en: {
        kicker: 'Data and visualization',
        title: 'Brasileirão Dashboard',
        desc: "Analytics dashboard for Brazil's Série A football league, built in plain JavaScript with no frameworks. It consumes ESPN's public API and turns the results into standings, matches, stats and charts that update on their own, with seasons going back to 2021.",
        points: [
          "Standings computed from match results using the Brazilian federation's tie-breaker rules, with home and away splits and continental and relegation zones.",
          'All 380 matches with filters by round, club and status. Each match opens with goals, cards, stats, venue and head-to-head history.',
          'Head-to-head club comparison, plus position and points tracking for up to three teams at once.',
          'Automatic updates (every minute during live matches), local cache with a warning when the connection drops, light and dark themes and a responsive layout.'
        ],
        tech: ['JavaScript', 'REST API', 'Chart.js', 'HTML', 'CSS', 'Vercel'],
        caps: ['Season overview', 'Standings with continental and relegation zones', 'Matches filtered by round, club and status', 'Match details with goals, cards and stats', 'Competition stats and charts', 'Club comparison', 'Round-by-round performance of up to three clubs']
      },
      images: [
        ['brasileirao/visao-geral.webp', 'Visão geral da temporada'],
        ['brasileirao/classificacao.webp', 'Classificação com zonas de Libertadores e rebaixamento'],
        ['brasileirao/partidas.webp', 'Partidas com filtros por rodada, clube e status'],
        ['brasileirao/partida.webp', 'Detalhe da partida com gols, cartões e estatísticas'],
        ['brasileirao/estatisticas.webp', 'Estatísticas e gráficos do campeonato'],
        ['brasileirao/comparador.webp', 'Comparador de clubes'],
        ['brasileirao/desempenho.webp', 'Desempenho rodada a rodada de até três clubes']
      ]
    },
    galoday: {
      kicker: 'Calendário e dados',
      title: 'Galoday',
      desc: 'Agenda completa do Atlético-MG: todos os jogos da temporada (Brasileirão, Copa do Brasil, Sul-Americana e Campeonato Mineiro) em um calendário mensal, com resultados, escalações e desempenho em cada competição. Pode ser instalado como app no celular.',
      points: [
        'Ingresso do próximo jogo com contagem regressiva, data, horário e local, além dos últimos 5 resultados e da posição no Brasileirão.',
        'Detalhe de cada jogo com placar, autores dos gols, local e escalação desenhada no campo, com reservas e substituições.',
        'Classificação do Brasileirão com simulador da rodada: preencha os placares e veja a tabela mudar.',
        'Aproveitamento geral, em casa, fora e por competição, tema claro e escuro, avisos dos jogos no celular e app instalável (PWA).'
      ],
      tech: ['JavaScript', 'API REST', 'Serverless', 'Supabase', 'PWA', 'Vercel'],
      links: [{ label: 'Abrir site', label_en: 'Open site', href: 'https://galoday.vercel.app/', primary: true }],
      en: {
        kicker: 'Calendar and data',
        title: 'Galoday',
        desc: 'Full schedule for Atlético-MG: every match of the season (Brazilian league, Brazilian Cup, Copa Sudamericana and the state championship) in a monthly calendar, with results, lineups and performance in each competition. It can be installed as an app on your phone.',
        points: [
          'Next-match ticket with a countdown, date, time and venue, plus the last 5 results and the current league position.',
          'Match details with score, goal scorers, venue and the lineup drawn on the pitch, including substitutes and substitutions.',
          'League table with a round simulator: fill in the scores and watch the table change.',
          'Overall, home, away and per-competition win rate, light and dark themes, match alerts on your phone and an installable app (PWA).'
        ],
        tech: ['JavaScript', 'REST API', 'Serverless', 'Supabase', 'PWA', 'Vercel'],
        caps: ['Next-match ticket and season summary', 'Monthly match calendar', 'Match details with lineup', 'Chronological match list', 'League table with round simulator', 'Win rate per competition']
      },
      images: [
        ['galoday/inicio.webp', 'Ingresso do próximo jogo e resumo da temporada'],
        ['galoday/calendario.webp', 'Calendário mensal de jogos'],
        ['galoday/escalacao.webp', 'Detalhe do jogo com escalação'],
        ['galoday/lista.webp', 'Lista de jogos em ordem cronológica'],
        ['galoday/classificacao.webp', 'Classificação do Brasileirão com simulador da rodada'],
        ['galoday/aproveitamento.webp', 'Aproveitamento por competição']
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
