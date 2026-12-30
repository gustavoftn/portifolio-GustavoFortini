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

  // --- Menu no celular ---
  var menuBtn = document.getElementById('menu-btn');
  var menu = document.getElementById('menu');
  var setMenu = function(open){ menuBtn.setAttribute('aria-expanded', open); menu.classList.toggle('open', open); };
  menuBtn.addEventListener('click', function(){ setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
  menu.addEventListener('click', function(e){ if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
  });

  // --- Projetos: cada porta do switch conecta um projeto ao monitor ---
  var switchEl = document.getElementById('switch');
  if (switchEl) {
    var rack = document.getElementById('projetos'), wire = document.getElementById('wire');
    var ports = Array.prototype.slice.call(switchEl.querySelectorAll('.port'));
    var panelOf = function(p){ return document.getElementById(p.getAttribute('aria-controls')); };
    var current = ports[0];
    var drawWire = function(animate){
      var r = rack.getBoundingClientRect();
      var from = current.querySelector('svg').getBoundingClientRect();
      var to = panelOf(current).querySelector('.monitor').getBoundingClientRect();
      var x1 = from.left + from.width / 2 - r.left, y1 = from.top + from.height * .55 - r.top;
      var x2 = to.left + to.width / 2 - r.left, y2 = to.top - r.top + 4;
      var mid = switchEl.getBoundingClientRect().bottom - r.top + (y2 - (switchEl.getBoundingClientRect().bottom - r.top)) * .5;
      var d = 'M' + x1 + ' ' + y1 + 'C' + x1 + ' ' + (mid + 24) + ' ' + x2 + ' ' + (mid - 24) + ' ' + x2 + ' ' + y2;
      wire.querySelectorAll('path').forEach(function(p){
        p.setAttribute('d', d);
        if (animate && !reduceMotion && p.animate) {
          var len = p.getTotalLength();
          p.animate([{ strokeDasharray: len + ' ' + len, strokeDashoffset: len }, { strokeDasharray: len + ' ' + len, strokeDashoffset: 0 }], { duration: 420, easing: 'cubic-bezier(.3,.7,.2,1)' });
        }
      });
    };
    var connect = function(port, focus){
      current = port;
      ports.forEach(function(p){
        var on = p === port;
        p.setAttribute('aria-selected', on);
        p.tabIndex = on ? 0 : -1;
        panelOf(p).classList.toggle('on', on);
      });
      root.style.setProperty('--c', port.getAttribute('data-color'));
      if (focus) port.focus();
      drawWire(true);
    };
    ports.forEach(function(p, i){
      p.addEventListener('click', function(){ connect(p); });
      p.addEventListener('keydown', function(e){
        var n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: ports.length - 1 }[e.key];
        if (n === undefined) return;
        e.preventDefault();
        connect(ports[(n + ports.length) % ports.length], true);
      });
    });
    connect(current);
    if ('ResizeObserver' in window) new ResizeObserver(function(){ drawWire(); }).observe(rack);
    else window.addEventListener('resize', function(){ drawWire(); });
    // Carrega as outras telas depois da página, para a troca ser imediata
    window.addEventListener('load', function(){
      ports.forEach(function(p){ var im = panelOf(p).querySelector('img'); if (im) im.loading = 'eager'; });
    });
  }

  // --- Linha do tempo: a posição de cada barra sai das datas, e "até hoje" acompanha o mês atual ---
  var jobs = document.getElementById('jobs');
  if (jobs) {
    var START = 2022, today = new Date();
    var month = function(v){ var p = v.split('-'); return (p[0] - START) * 12 + (p[1] - 1); };
    var now = (today.getFullYear() - START) * 12 + today.getMonth() + 1;
    jobs.querySelectorAll('.job').forEach(function(li){
      var from = month(li.getAttribute('data-from')), to = li.getAttribute('data-to');
      var end = to ? month(to) + 1 : now;
      li.style.setProperty('--from', from / now * 100 + '%');
      li.style.setProperty('--size', (end - from) / now * 100 + '%');
    });
    var years = document.getElementById('years');
    for (var y = START; (y - START) * 12 < now; y++) {
      var s = document.createElement('span');
      s.textContent = now - (y - START) * 12 > 4 ? y : '';
      s.style.left = (y - START) * 12 / now * 100 + '%';
      years.appendChild(s);
    }
  }

  // --- Jogo: montar o cabo de rede (padrão T568B) ---
  var wiresEl = document.getElementById('cabo-fios');
  if (wiresEl) {
    // Já na ordem certa: nome em português, em inglês, cor e se o fio é branco com listra
    var WIRES = [
      ['Branco-laranja', 'White-orange', '#ff9838', true], ['Laranja', 'Orange', '#ff9838'],
      ['Branco-verde', 'White-green', '#2fb673', true], ['Azul', 'Blue', '#79a0ff'],
      ['Branco-azul', 'White-blue', '#79a0ff', true], ['Verde', 'Green', '#2fb673'],
      ['Branco-marrom', 'White-brown', '#a5663c', true], ['Marrom', 'Brown', '#a5663c']
    ];
    var bench = document.getElementById('cabo-bancada'), gameStatus = document.getElementById('cabo-status');
    var hintBtn = document.getElementById('cabo-dica'), order = [], picked = -1, hint = false;
    var wireName = function(w){ return T(WIRES[w][0], WIRES[w][1]); };
    var buttons = WIRES.map(function(_, i){
      var li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = '<span></span>';
      b.addEventListener('click', function(){ pick(i); });
      li.appendChild(b); wiresEl.appendChild(li);
      return b;
    });
    var draw = function(){
      var right = 0;
      order.forEach(function(w, i){
        var b = buttons[i], ok = w === i;
        if (ok) right++;
        b.className = (WIRES[w][3] ? 'striped' : '') + (hint && ok ? ' ok' : '');
        b.style.setProperty('--w', WIRES[w][2]);
        b.style.color = w === 7 ? '#fff' : ''; // marrom precisa de letra clara
        b.firstChild.textContent = wireName(w);
        b.setAttribute('aria-pressed', picked === i);
        b.setAttribute('aria-label', T('Pino ', 'Pin ') + (i + 1) + ': ' + wireName(w));
      });
      var done = right === 8;
      bench.classList.toggle('done', done);
      hintBtn.setAttribute('aria-pressed', hint);
      gameStatus.textContent = done ? T('Conectado! Os oito fios estão na ordem certa.', 'Connected! All eight wires are in the right order.')
        : hint ? T('Do pino 1 ao 8: ', 'From pin 1 to 8: ') + WIRES.map(function(_, w){ return wireName(w).toLowerCase(); }).join(', ') + '.'
        : right === 1 ? T('1 de 8 fios no lugar certo.', '1 of 8 wires in the right place.')
        : T(right + ' de 8 fios no lugar certo.', right + ' of 8 wires in the right place.');
    };
    var pick = function(i){
      if (picked === -1) { picked = i; draw(); return; }
      var from = picked; picked = -1;
      if (from !== i) {
        var w = order[from]; order[from] = order[i]; order[i] = w;
        if (!reduceMotion && buttons[i].animate) {
          var dx = buttons[from].getBoundingClientRect().left - buttons[i].getBoundingClientRect().left;
          var move = { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' };
          buttons[i].animate([{ transform: 'translateX(' + dx + 'px)' }, { transform: 'none' }], move);
          buttons[from].animate([{ transform: 'translateX(' + -dx + 'px)' }, { transform: 'none' }], move);
        }
      }
      draw();
    };
    var shuffle = function(){
      do {
        order = [0, 1, 2, 3, 4, 5, 6, 7];
        for (var i = 7; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
      } while (order.filter(function(w, i){ return w === i; }).length > 2);
      picked = -1; hint = false; draw();
    };
    hintBtn.addEventListener('click', function(){ hint = !hint; draw(); });
    document.getElementById('cabo-novo').addEventListener('click', shuffle);
    langListeners.push(draw);
    shuffle();
  }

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
    arquiba: {
      title: 'Arquiba',
      desc: 'Rede social para quem acompanha futebol. O torcedor escolhe um dos 24 clubes da Série A de 2026 ou 2027, vê jogos, tabela e desempenho e participa das partidas com a torcida.',
      points: [
        'Página de cada partida com nota de 1 a 10, craque do jogo, comentários e o torcidômetro, que mostra para que lado a torcida pende.',
        'Feed, rankings, perfis para seguir e uma retrospectiva do ano de cada torcedor.',
        'Calendário, jogos, tabela e desempenho do clube com dados da ESPN.',
        'Login com sessão em cookie HttpOnly. O navegador nunca acessa o banco direto: tudo passa pela API.',
        'Denúncia de comentários com moderação, avisos de jogo no celular e temas claro e escuro.'
      ],
      tech: ['JavaScript', 'Node.js', 'PostgreSQL', 'Neon', 'API REST', 'PWA', 'Vercel'],
      links: [
        { label: 'Abrir site', label_en: 'Open site', href: 'https://arquiba.vercel.app/', primary: true },
        { label: 'Ver código', label_en: 'View code', href: 'https://github.com/gustavoftn/arquiba' }
      ],
      en: {
        title: 'Arquiba',
        desc: 'Social network for football fans. You pick one of the 24 clubs from the 2026 or 2027 Brazilian top flight, follow matches, standings and performance, and join in with other fans.',
        points: [
          'A page for each match with a 1 to 10 rating, player of the match, comments and a meter showing which side the fans are on.',
          'Feed, rankings, profiles to follow and a year in review for each fan.',
          'Club calendar, matches, standings and performance with ESPN data.',
          'Sign-in with an HttpOnly session cookie. The browser never reaches the database directly: everything goes through the API.',
          'Comment reporting with moderation, match alerts on your phone and light and dark themes.'
        ],
        tech: ['JavaScript', 'Node.js', 'PostgreSQL', 'Neon', 'REST API', 'PWA', 'Vercel'],
        caps: ["Club home with the next match", 'Match page with rating and comments', 'Upcoming matches', 'League table', 'Club performance by competition', 'Choosing a club']
      },
      images: [
        ['arquiba/inicio.webp', 'Central do time com o próximo jogo'],
        ['arquiba/jogo.webp', 'Página da partida com nota e comentários'],
        ['arquiba/partidas.webp', 'Próximas partidas'],
        ['arquiba/tabela.webp', 'Tabela do campeonato'],
        ['arquiba/desempenho.webp', 'Desempenho do clube por competição'],
        ['arquiba/clubes.webp', 'Escolha do clube']
      ]
    },
    outfit: {
      title: 'Outfit',
      desc: 'Guarda-roupa digital: você fotografa suas roupas, o app recorta o fundo e monta looks com as peças. As imagens usam peças de exemplo desenhadas.',
      points: [
        'Recorte de fundo com IA rodando no próprio navegador. As fotos não são enviadas para nenhum serviço de recorte.',
        'Montagem do look peça por peça, sorteio com filtro de clima e ocasião e looks salvos.',
        'Uma colagem com várias roupas é separada em itens, com categoria sugerida automaticamente.',
        'Planejamento da semana com previsão do tempo e registro do que foi usado.',
        'Cada conta só acessa os próprios dados, com regras aplicadas no banco. Sem internet, dá para consultar a última cópia.'
      ],
      tech: ['JavaScript', 'Vite', 'ONNX Runtime Web', 'MediaPipe', 'PostgreSQL', 'Neon', 'PWA'],
      links: [
        { label: 'Abrir site', label_en: 'Open site', href: 'https://outfit-xi-amber.vercel.app', primary: true },
        { label: 'Ver código', label_en: 'View code', href: 'https://github.com/gustavoftn/outfit' }
      ],
      en: {
        title: 'Outfit',
        desc: 'Digital wardrobe: you photograph your clothes, the app removes the background and you build outfits from the pieces. The screenshots use drawn sample items.',
        points: [
          'AI background removal running in the browser. Photos are not sent to any background-removal service.',
          'Outfit builder piece by piece, shuffle with weather and occasion filters, and saved outfits.',
          'A collage with several clothes is split into items, with a suggested category for each.',
          'Weekly planner with weather forecast and a log of what you wore.',
          'Each account can only reach its own data, enforced by database rules. Offline, you can still browse the last copy.'
        ],
        tech: ['JavaScript', 'Vite', 'ONNX Runtime Web', 'MediaPipe', 'PostgreSQL', 'Neon', 'PWA'],
        caps: ['Building an outfit', 'Wardrobe with filters', 'Saved outfits', 'Weekly planner']
      },
      images: [
        ['outfit/montar.webp', 'Montagem de um look'],
        ['outfit/roupas.webp', 'Guarda-roupa com filtros'],
        ['outfit/looks.webp', 'Looks salvos'],
        ['outfit/semana.webp', 'Planejamento da semana']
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
    },
    odontologico: {
      title: 'Sistema Odontológico',
      desc: 'Sistema web para a rotina de um consultório, feito em grupo no curso de Sistemas de Informação da PUC Minas. Reúne controle de pacientes, agenda inteligente, prontuário eletrônico com evolução clínica e relatórios de produtividade por profissional.',
      points: [
        'Dashboard operacional com contagem de pacientes ativos, consultas do dia, agendamentos futuros e atendimentos realizados no mês.',
        'Fluxo de agendamento em duas etapas (Paciente → Data e Horário) com bloqueio automático de horários já ocupados por profissional e duração.',
        'Prontuário eletrônico completo com dados cadastrais, abas de evolução clínica e consultas, além de opção de impressão.',
        'Histórico de atendimentos com filtros avançados, alerta de consultas sem evolução registrada e relatórios gerenciais com taxa de cancelamento por dentista.'
      ],
      tech: ['JavaScript', 'Node.js', 'Express', 'PostgreSQL', 'Supabase', 'Vercel'],
      links: [],
      en: {
        title: 'Dental Clinic System',
        desc: 'Web application for the daily routine of a dental clinic, built as a group project in the Information Systems program at PUC Minas. Combines patient management, smart scheduling, electronic health records with clinical progress, and productivity reports per dentist.',
        points: [
          'Operational dashboard displaying active patients, today’s appointments, upcoming schedules, and monthly completed procedures.',
          'Two-step booking workflow (Patient → Date & Time) with automatic time-slot blocking based on practitioner availability and duration.',
          'Electronic health record featuring personal details, clinical notes, appointment history, and print-ready layout.',
          'Appointment audit log with filters, missing-notes alerts, and management reports tracking cancellation rates and performance per practitioner.'
        ],
        tech: ['JavaScript', 'Node.js', 'Express', 'PostgreSQL', 'Supabase', 'Vercel'],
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
      title: 'BRstats',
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
        title: 'BRstats',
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
    var USER = 'gustavoftn', HIDE = ['portifolio-GustavoFortini', 'gustavoftn'];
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
