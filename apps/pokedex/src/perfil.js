// Topo novo da Pokédex: foto + nome no canto (menu Perfil / Configurações / Sair), indicador de sincronizado ao
// lado, tela de login com Poké Bola, Poké Bola na telinha ao abrir e quando fica parada, e mini tutorial.
// Os botões antigos do topo (Conectar, Código, Sair do Mestre, Fechar Pokédex, Trocar treinador) foram
// movidos para dentro do menu, com os mesmos ids, então tudo o que já funcionava continua igual.
import { SFX } from './sfx.js';

const POKEBOLA = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#f4f4f4" stroke="#1c1c1c" stroke-width="6"/><path d="M4 50a46 46 0 0 1 92 0z" fill="#e3262f" stroke="#1c1c1c" stroke-width="6"/><path d="M4 50h92" stroke="#1c1c1c" stroke-width="6"/><circle cx="50" cy="50" r="13" fill="#f4f4f4" stroke="#1c1c1c" stroke-width="6"/><circle cx="50" cy="50" r="5" fill="#fff" stroke="#bbb" stroke-width="2"/><path d="M22 30a32 32 0 0 1 18-14" stroke="#fff8" stroke-width="5" fill="none" stroke-linecap="round"/></svg>';

export function installPerfil(C) {
  const { $, esc, toast, FB } = C;
  const S = { fotos: {}, open: false };
  const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const isMaster = () => !C.isP();
  const who = () => isMaster() ? 'mestre' : C.ME() && C.TR()[C.ME()] ? C.ME() : null;
  const nameOf = () => isMaster() ? 'Mestre' : who() ? C.TR()[who()].nome : 'Visitante';
  const fotoOf = id => (id && (S.fotos[id] || localStorage.getItem('dexFoto:' + id))) || '';
  const avatar = (id, nm, cls = '') => { const f = fotoOf(id); return f ? `<img class="pf-av ${cls}" src="${f}" alt="">` : `<span class="pf-av ${cls} pf-none" aria-hidden="true">${id === 'mestre' ? '🎲' : nm && nm !== 'Visitante' ? esc(nm.trim()[0].toUpperCase()) : POKEBOLA}</span>`; };
  C.avatarHTML = avatar;
  document.body.classList.add('novo-topo');

  /* ---------- canto superior esquerdo ---------- */
  const corner = mk('div', 'pf-corner');
  corner.innerHTML = `<button type="button" class="pf-chip" aria-haspopup="menu" aria-expanded="false" title="Perfil e configurações"><span class="pf-avw"></span><span class="pf-nm"></span><span class="pf-lv" hidden></span></button><span class="pf-sync"><i></i><span></span></span>`;
  document.body.appendChild(corner);
  const menu = mk('div', 'pf-menu'); menu.hidden = true; menu.setAttribute('role', 'menu');
  menu.innerHTML = `<div class="pf-head"></div>
    <button type="button" role="menuitem" data-pf="perfil">👤 Perfil</button>
    <button type="button" role="menuitem" data-pf="config">⚙️ Configurações</button>
    <div class="pf-extra"></div>
    <button type="button" role="menuitem" data-pf="tutorial">❓ Ver o tutorial</button>
    <button type="button" role="menuitem" data-pf="sair" class="pf-sair">🚪 Sair</button>`;
  corner.appendChild(menu);
  // os botões do topo antigo vão para dentro do menu (mesmos ids e funções)
  const extra = menu.querySelector('.pf-extra');
  for (const id of ['fbbtn', 'codebtn', 'whobtn', 'dexbtn']) { const b = $(id); if (b) { b.classList.add('pf-item'); b.setAttribute('role', 'menuitem'); extra.appendChild(b); } }
  const mus = document.querySelector('.musbtn'); if (mus) { mus.classList.add('pf-item'); extra.appendChild(mus); }
  const chip = corner.querySelector('.pf-chip');
  const setOpen = v => { S.open = v; menu.hidden = !v; chip.setAttribute('aria-expanded', v); if (v) draw(); };
  chip.onclick = e => { e.stopPropagation(); setOpen(!S.open); };
  document.addEventListener('click', e => { if (S.open && !corner.contains(e.target)) setOpen(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.open) setOpen(false); });
  menu.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.pf) action(b.dataset.pf); setTimeout(() => setOpen(false), 0); });
  C.abrirMenu = () => setOpen(true);

  function draw() {
    const id = who(), nm = nameOf();
    corner.querySelector('.pf-avw').innerHTML = avatar(id, nm);
    corner.querySelector('.pf-nm').textContent = nm;
    const T0 = id && id !== 'mestre' ? C.TR()[id] : null; const lv = corner.querySelector('.pf-lv'); lv.hidden = !T0; if (T0) lv.textContent = 'Nv. ' + (T0.nv || 1);
    const s = $('sync'), sp = corner.querySelector('.pf-sync');
    if (s) { sp.className = 'pf-sync ' + (s.className.match(/\b(ok|loading|err)\b/) || [''])[0]; sp.querySelector('span').textContent = s.textContent; }
    const T = id && id !== 'mestre' ? C.TR()[id] : null;
    menu.querySelector('.pf-head').innerHTML = `${avatar(id, nm, 'big')}<div><b>${esc(nm)}</b><small>${isMaster() ? (C.canEdit() ? 'Conta do Mestre conectada' : 'Modo Mestre') : T ? `${(T.ins | 0).toString(2).split('1').length - 1} insígnias · ${C.capOf(id).length} capturados` : 'Entre para ver a sua Pokédex'}</small></div>`;
    menu.querySelector('.pf-sair').textContent = isMaster() ? '🚪 Sair do modo Mestre' : id ? '🚪 Sair' : '🔑 Entrar';
    const mb = $('mbtn'); if (mb) mb.hidden = true;
  }
  new MutationObserver(draw).observe($('sync'), { attributes: true, childList: true, characterData: true, subtree: true });

  function action(a) {
    if (a === 'perfil') return perfil();
    if (a === 'config') return config();
    if (a === 'tutorial') return tutorial(true);
    if (a === 'sair') {
      if (isMaster()) { $('mbtn').click(); return; }
      if (who()) { try { localStorage.removeItem('dexMe'); } catch (e) { } location.reload(); return; }
      $('whobtn') && !$('whobtn').hidden ? $('whobtn').click() : C.openWho && C.openWho();
    }
  }

  /* ---------- foto (local + compartilhada) ---------- */
  async function shrink(file) {
    const url = URL.createObjectURL(file), im = new Image(); im.src = url; await im.decode();
    const c = document.createElement('canvas'), s = 128, k = Math.max(s / im.width, s / im.height); c.width = c.height = s;
    const g = c.getContext('2d'); g.drawImage(im, (s - im.width * k) / 2, (s - im.height * k) / 2, im.width * k, im.height * k); URL.revokeObjectURL(url);
    let d = c.toDataURL('image/webp', .8); if (!d.startsWith('data:image/webp')) d = c.toDataURL('image/jpeg', .8); return d;
  }
  async function saveFoto(id, data) {
    try { if (data) localStorage.setItem('dexFoto:' + id, data); else localStorage.removeItem('dexFoto:' + id); } catch (e) { }
    S.fotos[id] = data || ''; draw(); C.render();
    if (!C.FBMODE()) return;
    try { if (id === 'mestre') await FB.write('foto/mestre', data || null); else await FB.writeOpen('foto/' + id, data || null); }
    catch (e) { toast('A foto ficou salva neste aparelho.'); }
  }

  /* ---------- janelas ---------- */
  const ov = mk('div', 'pf-ov'); ov.hidden = true; ov.setAttribute('role', 'dialog'); document.body.appendChild(ov);
  ov.addEventListener('click', e => { if (e.target === ov) ov.hidden = true; });
  const box = (title, body) => { ov.innerHTML = `<div class="pf-box"><h3>${title}</h3>${body}<div class="pf-row end"><button type="button" class="pf-close">Fechar</button></div></div>`; ov.hidden = false; ov.querySelector('.pf-close').onclick = () => { ov.hidden = true; }; return ov; };
  function perfil() {
    const id = who(), nm = nameOf();
    if (!id) { $('whobtn') && $('whobtn').click(); return; }
    const T = id !== 'mestre' ? C.TR()[id] : null, team = T ? C.teamOf(id) : [];
    const o = box('👤 Perfil', `<div class="pf-prof">${avatar(id, nm, 'huge')}<div><b class="pf-pn">${esc(nm)}</b>
        ${T ? `<p>${(T.ins | 0).toString(2).split('1').length - 1} de 8 insígnias · ${C.capOf(id).length} Pokémon capturados</p>` : '<p>Mestre da mesa.</p>'}
        <div class="pf-row"><label class="pf-up">📷 Trocar a foto<input type="file" accept="image/*" hidden></label>${fotoOf(id) ? '<button type="button" class="pf-rm">Tirar a foto</button>' : ''}</div>
        <small class="pf-hint">A foto aparece no canto, na tela de entrada e para o Mestre.</small></div></div>`);
    o.querySelector('input[type=file]').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { await saveFoto(id, await shrink(f)); perfil(); toast('Foto atualizada!'); } catch (err) { toast('Não deu para usar essa imagem.'); } };
    const rm = o.querySelector('.pf-rm'); if (rm) rm.onclick = async () => { await saveFoto(id, ''); perfil(); };
  }
  function config() {
    const m = isMaster();
    const o = box('⚙️ Configurações', `<div class="pf-cfg">
      <h4 class="pf-h">Som</h4>
      <label class="pf-tg"><input type="checkbox" data-c="mon" ${C.musicaOn && C.musicaOn() ? 'checked' : ''}> 🎵 Música</label>
      <label class="pf-vol">Volume da música <input type="range" min="0" max="1" step=".05" data-c="mvol" value="${C.musicaVol ? C.musicaVol() : .5}"></label>
      <label class="pf-tg"><input type="checkbox" data-c="som" ${SFX.on ? 'checked' : ''}> 🔊 Efeitos sonoros (golpes, Poké Bola, menus)</label>
      <label class="pf-vol">Volume dos efeitos <input type="range" min="0" max="1" step=".05" data-c="svol" value="${SFX.vol}"></label>
      <p class="pf-now">${C.musicaAgora && C.musicaAgora() ? '▶ Tocando: ' + esc(C.musicaAgora()) : ''}</p>
      ${m && C.xpCfgHTML ? C.xpCfgHTML() : ''}
      ${m && C.inicialCfgHTML ? C.inicialCfgHTML() : ''}
      <h4 class="pf-h">Tela</h4>
      <label class="pf-tg"><input type="checkbox" data-c="anim" ${localStorage.getItem('dexPoucaAnim') === '1' ? 'checked' : ''}> 🐢 Menos animações</label>
      <label class="pf-tg"><input type="checkbox" data-c="bola" ${localStorage.getItem('dexSemBola') === '1' ? '' : 'checked'}> ⚪ Poké Bola na tela quando ficar parado</label>
      ${m ? `<h4 class="pf-h">Mesa</h4><div class="pf-row"><button type="button" data-c="trein">👥 Treinadores e senha do Mestre</button></div>` : ''}</div>`);
    o.querySelector('[data-c=som]').onchange = e => SFX.set(e.target.checked);
    if (m && C.inicialCfgBind) C.inicialCfgBind(o);
    if (m && C.xpCfgBind) C.xpCfgBind(o);
    o.querySelector('[data-c=mon]').onchange = e => C.musicaOn && C.musicaOn(e.target.checked);
    o.querySelector('[data-c=mvol]').oninput = e => C.musicaVol && C.musicaVol(e.target.value);
    o.querySelector('[data-c=svol]').oninput = e => SFX.setVol(e.target.value);
    o.querySelector('[data-c=svol]').onchange = () => SFX.bip();
    o.querySelector('[data-c=anim]').onchange = e => { localStorage.setItem('dexPoucaAnim', e.target.checked ? '1' : '0'); document.body.classList.toggle('pouca-anim', e.target.checked); };
    o.querySelector('[data-c=bola]').onchange = e => localStorage.setItem('dexSemBola', e.target.checked ? '0' : '1');
    const click = (sel, id) => { const b = o.querySelector(sel); if (b) b.onclick = () => { ov.hidden = true; const t = typeof id === 'string' ? (id[0] === '.' ? document.querySelector(id) : $(id)) : null; t && t.click(); }; };
    click('[data-c=conta]', 'fbbtn'); click('[data-c=mus]', '.musbtn'); click('[data-c=cod]', 'codebtn'); click('[data-c=trein]', 'gbtn'); click('[data-c=trocar]', 'whobtn'); click('[data-c=dex]', 'dexbtn');
  }
  document.body.classList.toggle('pouca-anim', localStorage.getItem('dexPoucaAnim') === '1');

  /* ---------- tela de entrada: a janela "Quem é você?" vira tela cheia com a Poké Bola ---------- */
  const tm = $('tmodal');
  if (tm) {
    tm.classList.add('pf-login');
    const bx = tm.querySelector('.box');
    bx.insertAdjacentHTML('afterbegin', `<div class="pf-ball" aria-hidden="true">${POKEBOLA}</div><p class="pf-brand">Pokédex <b>LICH</b></p>`);
    const t2 = $('ttl2'); if (t2) t2.textContent = 'Quem está jogando?';
    const ms = $('tmsg'); if (ms) ms.textContent = 'Toque no seu nome e digite o seu PIN.';
    bx.insertAdjacentHTML('beforeend', '<button type="button" class="pf-skip">Só olhar a Pokédex</button>');
    bx.querySelector('.pf-skip').onclick = () => { tm.hidden = true; };
    // fotos nos botões de cada treinador
    new MutationObserver(() => { tm.querySelectorAll('#tlist button[data-t]').forEach(b => { if (b.dataset.av) return; b.dataset.av = 1; const k = b.dataset.t, nm = k === 'mestre' ? 'Mestre' : (C.TR()[k] || {}).nome || ''; b.innerHTML = `${avatar(k, nm)}<span>${esc(nm)}</span>`; }); }).observe($('tlist'), { childList: true });
  }

  /* ---------- Poké Bola na telinha: ao abrir e quando fica parado ---------- */
  const scr = document.querySelector('.screen');
  const idle = mk('button', 'pb-idle', `${POKEBOLA}<span>toque para começar</span>`); idle.type = 'button'; idle.setAttribute('aria-label', 'Começar');
  if (scr) scr.appendChild(idle);
  let last = Date.now();
  const wake = () => { last = Date.now(); if (!idle.hidden) { idle.hidden = true; SFX.bip && SFX.bip(); } };
  idle.onclick = e => { e.stopPropagation(); wake(); };
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => addEventListener(ev, () => { last = Date.now(); if (!idle.hidden && ev !== 'wheel') wake(); }, { passive: true }));
  setInterval(() => { if (idle.hidden && localStorage.getItem('dexSemBola') !== '1' && Date.now() - last > 120000 && !document.body.classList.contains('arena-on') && !document.body.classList.contains('ini-on')) idle.hidden = false; }, 5000);
  // com a Poké Bola na tela, as outras telas da Pokédex ficam desligadas
  const dorme = () => document.body.classList.toggle('dex-dorme', !idle.hidden);
  new MutationObserver(dorme).observe(idle, { attributes: true, attributeFilter: ['hidden'] }); dorme();

  /* ---------- a Pokédex cabe na altura da janela (computador): sem barra de rolagem ---------- */
  const dex = document.querySelector('.dex');
  const COLUNA = matchMedia('(max-width:700px),(max-width:1024px) and (orientation:portrait)');
  function caber() {
    if (!dex) return;
    dex.style.zoom = '';
    if (COLUNA.matches) return; // no celular e no tablet em pé a Pokédex vira uma coluna só (CSS)
    // largura: tablet e janelas estreitas encolhem a Pokédex inteira, sem barra de lado
    const W = document.documentElement.clientWidth, w = Math.max(dex.offsetWidth, dex.scrollWidth) + 30; // + a sobra da tampa direita
    let z = w > W - 12 ? (W - 12) / w : 1;
    // altura (computador): cabe na janela sem barra de rolagem
    if (innerWidth >= 900 && innerHeight >= 480) {
      dex.style.zoom = z.toFixed(3);
      const H = document.documentElement.scrollHeight, h = dex.getBoundingClientRect().height;
      if (H > innerHeight + 1) z = Math.min(z, Math.max(.62, (innerHeight - (H - h) - 6) / h * z));
    }
    dex.style.zoom = z < .999 ? z.toFixed(3) : '';
  }
  let ct = null; addEventListener('resize', () => { clearTimeout(ct); ct = setTimeout(caber, 120); });
  C.caber = caber; setTimeout(caber, 300); document.fonts && document.fonts.ready.then(caber);

  /* ---------- mini tutorial ---------- */
  const PASSOS = {
    jogador: [
      ['.pf-chip', 'Este é você, com o seu nível de treinador. Toque na foto para ver o perfil, trocar a foto, ajustar o som e a tela, ou sair.'],
      ['.myteam', 'Esta é a sua equipe. A barra mostra a Vida de cada um. Quem estiver sem Vida fica cinza, e daqui você pede o Centro Pokémon.'],
      ['.screen', 'A tela da Pokédex. Use as setas (ou ▲▼◀▶) para passar os Pokémon. Os que você ainda não viu aparecem como “?”.'],
      ['.keys', 'Os botões azuis mostram os dados, golpes, fraquezas e evoluções. Em “Treinador” você monta a equipe; em “Estoque” ficam todos os seus Pokémon (até 20 com você; o resto fica com o Professor quando o Mestre abrir o Laboratório).'],
      ['.pf-sync', 'Quando o Mestre começar uma batalha, a tela de luta abre sozinha no seu celular. Na sua vez, escolha LUTAR, MOCHILA, POKÉMON ou FUGIR.'],
    ],
    mestre: [
      ['.pf-chip', 'O seu menu de Mestre: conectar a conta (para salvar e sincronizar), músicas para todos, código para os jogadores, configurações e sair. Deixe a Pokédex aberta durante a sessão: é o seu aparelho que atende os pedidos dos jogadores e escolhe a música.'],
      ['#reg', 'Este é o seu painel, fora da Pokédex. Em “Liberando para”, escolha o grupo ou um treinador e marque o Pokémon como Visto ou Capturado. Em “Treinadores” você cadastra os jogadores com um PIN.'],
      ['.mp-tools [data-t=mato]', 'As ferramentas só suas ficam aqui no painel. Mato: rola um encontro (d100) no lugar onde o grupo está e lança para os jogadores verem ao vivo.'],
      ['.mp-tools [data-t=cap]', 'Captura: o encontro ao vivo e o painel ⚔️ Batalha (selvagem, treinador ou BOSS, com até 4 jogadores).'],
      ['.keys [data-t=mapa]', 'Mapa: leve o grupo para outro lugar. Todo mundo vê a viagem e a música muda junto.'],
      ['.keys [data-t=trein]', 'Treinador: nível do treinador, insígnias, mochila, Vida, Centro Pokémon, evoluções e shiny de cada jogador.'],
      ['.keys [data-t=est]', 'Estoque: todos os Pokémon de cada jogador. Daqui você abre e fecha o Laboratório do Professor (guardar Pokémon sem limite e o altar).'],
    ],
  };
  const tip = mk('div', 'tut'); tip.hidden = true; document.body.appendChild(tip);
  function tutorial(force) {
    const role = isMaster() ? 'mestre' : who() ? 'jogador' : null; if (!role) return;
    const flag = 'dexTut:' + role; if (!force && localStorage.getItem(flag)) return;
    try { localStorage.setItem(flag, '1'); } catch (e) { }
    const passos = PASSOS[role].filter(([sel]) => { const el = document.querySelector(sel); return el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'; });
    let i = 0;
    const show = () => {
      document.querySelectorAll('.tut-on').forEach(x => x.classList.remove('tut-on'));
      if (i >= passos.length) { tip.hidden = true; document.body.classList.remove('tut-ativo'); return; }
      const [sel, txt] = passos[i], el = document.querySelector(sel);
      el.classList.add('tut-on'); el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      document.body.classList.add('tut-ativo');
      tip.innerHTML = `<p><b>${role === 'mestre' ? 'Mestre' : 'Jogador'} · ${i + 1} de ${passos.length}</b></p><p>${txt}</p><div class="pf-row end"><button type="button" class="tut-skip">Pular</button><button type="button" class="tut-next">${i === passos.length - 1 ? 'Começar!' : 'Próximo'}</button></div>`;
      tip.hidden = false;
      setTimeout(() => { const r = el.getBoundingClientRect(), w = Math.min(340, innerWidth - 20); let x = Math.min(innerWidth - w - 10, Math.max(10, r.left)), y = r.bottom + 12; if (y + 170 > innerHeight) y = Math.max(10, r.top - 180); tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.style.width = w + 'px'; tip.querySelector('.tut-next').focus(); }, 260);
      tip.querySelector('.tut-next').onclick = () => { i++; show(); };
      tip.querySelector('.tut-skip').onclick = () => { i = passos.length; show(); };
    };
    show();
  }
  C.tutorial = tutorial;

  /* ---------- assinaturas e redesenho ---------- */
  const prevStart = C.hooks.start;
  C.hooks.start = () => { prevStart && prevStart(); if (!C.FBMODE()) return; FB.stream('foto', v => { S.fotos = v && typeof v === 'object' ? v : {}; draw(); }, () => { }); };
  let lastRole = '';
  const prevRender = C.hooks.afterRender;
  const checkRole = () => {
    const role = isMaster() ? 'mestre' : who() ? 'jogador' : '';
    if (role !== lastRole) { lastRole = role; draw(); if (role) setTimeout(() => { if ((!tm || tm.hidden) && !document.body.classList.contains('arena-on') && !document.body.classList.contains('ini-on') && !(C.inicialPendente && C.inicialPendente()) && tip.hidden) tutorial(false); }, 900); }
  };
  C.hooks.afterRender = () => { prevRender && prevRender(); draw(); checkRole(); };
  setInterval(() => { if (dex && ((document.documentElement.scrollHeight > innerHeight + 1 && innerWidth >= 900) || document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)) caber(); }, 2000);
  setInterval(checkRole, 1500);
  C.tutorialAuto = () => { if (tip.hidden) tutorial(false); };
  draw();
}
