// Tela de batalha em tela cheia, no estilo clássico dos jogos de portátil: adversário em cima, os Pokémon
// dos jogadores embaixo, caixa de texto e o menu LUTAR / MOCHILA / POKÉMON / FUGIR.
// Pode ser 1 jogador ou um grupo (até 4) contra um Pokémon selvagem, um treinador ou um BOSS.
// Todos veem a mesma batalha (/pkx/bat). Cada jogador manda o comando (/pkx/bcmd/<treinador>) e o aparelho
// do Mestre resolve com as regras de regras-batalha.js. O Mestre tem um painel ao lado.
import { SFX } from './sfx.js';
import { TREINADORES_KANTO } from './treinadores.js';
import { BALLS, POTIONS, STATUS, act, aliveIdx, isOut, newBattle, step, parseTeam, pKeys, sideOf, keyOfTrainer, movesOf, forcedMove, spOf, terrainMods } from './regras-batalha.js';

const TERRENOS = { grama: 'Grama', caverna: 'Caverna', agua: 'Água', ginasio: 'Ginásio', cidade: 'Cidade', noite: 'Noite' };
const wait = ms => new Promise(r => setTimeout(r, ms));

export function installArena(C) {
  const { $, esc, byNo, img, toast, FB, TC } = C;
  const S = { bat: null, bcmd: {}, live: null, closed: '', min: false, menu: 'main', gmFor: null, pendMv: null, lastCmd: {} };
  try { S.closed = sessionStorage.getItem('dexArenaClosed') || ''; } catch (e) { }
  const master = () => C.canEdit() && !C.isP();
  const myKey = () => C.isP() && S.bat ? keyOfTrainer(S.bat, C.ME()) : null;
  const writeM = (p, v) => FB.write(p, v).catch(() => toast('Não deu para salvar. Confira a internet e a conta do Mestre (🔑).'));
  const writeO = (p, v) => FB.writeOpen(p, v).catch(() => toast('Não deu para enviar. Confira a internet.'));

  /* ---------- estrutura da tela ---------- */
  const root = document.createElement('div'); root.className = 'arena'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Batalha Pokémon');
  root.innerHTML = `<div class="ar-stage">
    <div class="ar-field"><div class="ar-bg"></div><div class="ar-units"></div><div class="ar-ballfx" aria-hidden="true"></div>
      <div class="ar-top"><button type="button" class="ar-x"></button><span class="ar-sp"></span><span class="ar-round"></span><button type="button" class="ar-mus" hidden aria-label="Música">🎵</button><button type="button" class="ar-next" hidden aria-label="Próxima música" title="Próxima música">⏭</button><button type="button" class="ar-snd" aria-label="Som">🔊</button><button type="button" class="ar-gmbtn">🎛 Mestre</button><span class="ar-tag"></span></div>
      <div class="ar-over" hidden></div></div>
    <div class="ar-bottom"><div class="ar-text" aria-live="polite"><p></p><span class="ar-more" aria-hidden="true">▼</span></div><div class="ar-menu"></div></div>
  </div><aside class="ar-gm" aria-label="Painel do Mestre"></aside>`;
  document.body.appendChild(root);
  const pill = document.createElement('button'); pill.type = 'button'; pill.className = 'ar-pill'; pill.hidden = true; document.body.appendChild(pill);
  const q = s => root.querySelector(s);
  const mon = k => q(`.ar-mon[data-k="${k}"]`), hud = k => q(`.ar-hud[data-k="${k}"]`);
  const nameB = b => b.kind === 'trein' ? b.B.nm : act(b.B).nm;

  /* ---------- mostrar / esconder ---------- */
  function visible(on) {
    root.hidden = !on; pill.hidden = on || !S.bat;
    document.body.classList.toggle('arena-on', on);
    if (S.bat) pill.textContent = S.bat.st === 'fim' ? '⚔️ Ver o fim da batalha' : `⚔️ Batalha contra ${nameB(S.bat)} · voltar`;
  }
  pill.onclick = () => { S.min = false; S.closed = ''; try { sessionStorage.removeItem('dexArenaClosed'); } catch (e) { } visible(true); };
  q('.ar-x').onclick = () => {
    if (master()) { S.min = true; visible(false); return; }
    S.closed = S.bat ? S.bat.id + (S.bat.st === 'fim' ? ':fim' : '') : ''; try { sessionStorage.setItem('dexArenaClosed', S.closed); } catch (e) { } visible(false);
  };
  q('.ar-snd').onclick = () => { SFX.set(!SFX.on); q('.ar-snd').textContent = SFX.on ? '🔊' : '🔇'; };
  q('.ar-gmbtn').onclick = () => root.classList.toggle('gm-open');
  q('.ar-mus').onclick = () => { C.musicaToggle && C.musicaToggle(); };
  q('.ar-next').onclick = () => C.musicaProxima && C.musicaProxima();
  C.batAtual = () => S.bat && S.bat.st !== 'fim' ? S.bat : null;

  /* ---------- montar o campo para esta batalha ---------- */
  let curId = '', played = 0, playing = false, queue = [], disp = {};
  function mount(b) {
    curId = b.id; S.menu = 'main'; S.gmFor = null; S.pendMv = null; queue = []; disp = {};
    const n = b.P.length;
    root.className = `arena ter-${TERRENOS[b.ter] ? b.ter : 'grama'} n${n}${b.kind === 'boss' ? ' is-boss' : ''}${master() ? ' is-gm' : ''}${root.classList.contains('gm-open') ? ' gm-open' : ''}`;
    const hudHTML = (k, cls) => `<div class="ar-hud ${cls}" data-k="${k}"><div class="ar-hn"><b></b><span class="ar-lv"></span></div><div class="ar-hb"><span>PS</span><div class="ar-bar"><i></i></div></div>${cls === 'ally' ? '<div class="ar-hpn"></div>' : ''}<div class="ar-pk"></div><span class="ar-who"></span><span class="ar-st"></span></div>`;
    q('.ar-units').innerHTML = `<div class="ar-plat foe"></div><div class="ar-mon foe" data-k="B"><img alt=""></div>${hudHTML('B', 'foe')}
      <div class="ar-allies">${b.P.map((p, j) => `<div class="ar-slot s${j}"><div class="ar-plat ally"></div><div class="ar-mon ally" data-k="p${j}"><img alt=""><span class="ar-turnmk" aria-hidden="true">▼</span></div></div>`).join('')}</div>
      <div class="ar-ahuds">${b.P.map((p, j) => hudHTML('p' + j, 'ally')).join('')}</div>`;
    q('.ar-text p').textContent = '';
    const fresh = Date.now() - (b.t || 0) < 15000;
    played = fresh ? 0 : Math.max(0, (b.log || []).length - 1);
    for (const k of ['B', ...pKeys(b)]) {
      if (fresh) { mon(k).classList.add('gone'); hud(k).classList.add('gone'); }
      else setSide(k, b, sideOf(b, k).i, act(sideOf(b, k)).hp, true);
    }
  }
  function setSide(k, b, i, hp, instant) {
    const sd = sideOf(b, k), x = sd && sd.team[i]; if (!x) return;
    const el = mon(k), im = el.querySelector('img'), h = hud(k);
    const sp = spOf(x); if (im.dataset.n != sp) { im.src = img(sp); im.dataset.n = sp; im.alt = byNo(sp).nm; }
    im.classList.toggle('shiny', !!x.sh); im.style.cssText = x.sh ? C.shStyle(sp) : '';
    drawStatus(k, x);
    h.querySelector('b').textContent = (x.sh ? '✦ ' : '') + x.nm; h.querySelector('.ar-lv').innerHTML = `<small>Nv</small>${x.lv}`;
    h.querySelector('.ar-who').textContent = k === 'B' ? (b.kind === 'boss' ? 'BOSS' : '') : (b.P.length > 1 ? sd.nm : '');
    drawBalls(k, b);
    disp[k] = { i, hp: disp[k] && disp[k].i === i ? disp[k].hp : hp, max: x.max };
    setHp(k, hp, x.max, instant);
  }
  function drawStatus(k, x) {
    const el = hud(k) && hud(k).querySelector('.ar-st'); if (!el) return;
    const tags = [];
    if (x.s && STATUS[x.s]) tags.push([x.s, STATUS[x.s][0]]); if (x.sn > 0) tags.push(['sn', 'DOR']); if (x.cf > 0) tags.push(['cf', 'CNF']);
    if (x.pr > 0) tags.push(['pr', 'PRESO']); if (x.sub > 0) tags.push(['sub', 'BONECO']); if (x.seed) tags.push(['seed', 'SEMENTE']); if (x.car != null) tags.push(['car', x.dig ? 'SUBSOLO' : 'CARREGANDO']);
    const m = x.m || {}, plus = Object.entries(m).filter(([k2, v]) => k2 !== 'pri' && v).length; if (plus) tags.push(['mod', '±' + plus]);
    el.innerHTML = tags.map(([c, t]) => `<i class="s-${c}" title="${t}">${t}</i>`).join('');
  }
  function drawBalls(k, b) { const sd = sideOf(b, k); hud(k).querySelector('.ar-pk').innerHTML = (k !== 'B' || b.kind !== 'selv') && sd.team.length > 1 ? sd.team.map(y => `<i class="${y.hp > 0 ? 'ok' : 'ko'}"></i>`).join('') : ''; }
  function setHp(k, hp, max, instant) {
    const h = hud(k), bar = h.querySelector('.ar-bar i'), num = h.querySelector('.ar-hpn');
    const pct = Math.max(0, Math.min(100, hp / max * 100));
    bar.style.transition = instant ? 'none' : ''; bar.style.width = pct + '%'; bar.className = pct <= 20 ? 'r' : pct <= 50 ? 'y' : '';
    const from = disp[k] && disp[k].max === max ? disp[k].hp : hp; if (disp[k]) disp[k].hp = hp;
    if (!num) return;
    if (instant || from === hp) { num.textContent = `${hp}/${max}`; return; }
    const t0 = performance.now(), dur = 700;
    const tick = t => { const p = Math.min(1, (t - t0) / dur); num.textContent = `${Math.round(from + (hp - from) * p)}/${max}`; if (p < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  function markTurn(b) {
    root.querySelectorAll('.ar-hud,.ar-mon').forEach(x => x.classList.remove('turn'));
    if (!b || b.st === 'fim' || playing) return;
    const ks = b.need && b.need.length ? b.need : [b.turn];
    ks.forEach(k => { hud(k)?.classList.add('turn'); mon(k)?.classList.add('turn'); });
    q('.ar-round').textContent = b.P.length > 1 || b.kind === 'boss' ? `Rodada ${b.round || 1}` : '';
  }

  /* ---------- fila de mensagens e animações ---------- */
  const anim = (el, cls, ms) => { if (!el) return wait(0); el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); return wait(ms).then(() => el.classList.remove(cls)); };
  async function type(tx, fast) {
    const p = q('.ar-text p'); q('.ar-more').classList.remove('on');
    if (fast) { p.textContent = tx; return; }
    p.textContent = ''; for (let k = 0; k < tx.length; k++) { p.textContent = tx.slice(0, k + 1); if (k % 2 === 0) await wait(18); }
  }
  const hpAt = (e, k) => k === 'B' ? e.h.B : e.h.P[+k.slice(1)];
  const idxAt = (e, k) => k === 'B' ? e.ib : e.ia[+k.slice(1)];
  async function play() {
    if (playing) return; playing = true; drawMenu(); markTurn(null);
    while (queue.length) {
      const e = queue.shift(), b = S.bat, fast = queue.length > 6 || root.hidden, fx = e.fx || {};
      if (!e.h || !e.h.P) continue;
      try {
        if (fx.k === 'in') { setSide('B', b, e.ib, e.h.B, true); mon('B').classList.remove('gone'); if (!fast) { await anim(mon('B'), 'enter', 700); SFX.cry && SFX.cry(b.B.team[e.ib].n); if (b.B.team[e.ib].sh) { SFX.shine && SFX.shine(); await anim(mon('B'), 'sparkle', 1100); } } hud('B').classList.remove('gone'); }
        if (fx.k === 'out') { const k = fx.s; setSide(k, b, idxAt(e, k), hpAt(e, k), true); mon(k).classList.remove('gone', 'ko'); hud(k).classList.remove('gone'); if (!fast) { SFX.ballOut && SFX.ballOut(); await anim(mon(k), 'sendout', 600); SFX.cry && SFX.cry(sideOf(b, k).team[idxAt(e, k)].n); if (sideOf(b, k).team[idxAt(e, k)].sh) { SFX.shine && SFX.shine(); await anim(mon(k), 'sparkle', 1100); } } }
        if (fx.k === 'back') { if (!fast) await anim(mon(fx.s), 'recall', 450); mon(fx.s).classList.add('gone'); }
        await type(e.tx, fast);
        if (!fast) {
          if (fx.k === 'hit' || fx.k === 'miss' || fx.k === 'fxmv') {
            const atk = fx.s, def = fx.d || (atk === 'B' ? 'p0' : 'B');
            await anim(mon(atk), atk === 'B' ? 'lunge-b' : 'lunge-a', 320);
            if (fx.k === 'hit') { (fx.mul >= 2 || fx.crit ? SFX.hitBig : SFX.hit)?.(); if (fx.mul >= 2 || fx.crit) anim(q('.ar-field'), 'quake', 400); await anim(mon(def), 'hurt', 600); }
            else if (fx.k === 'miss') { SFX.miss && SFX.miss(); await anim(mon(def), 'dodge', 400); }
          }
          if (fx.k === 'charge') await anim(mon(fx.s), 'glow', 700);
          if (fx.k === 'stat') await anim(mon(fx.s), 'dodge', 400);
          if (fx.k === 'heal') { SFX.heal && SFX.heal(); await anim(mon(fx.s), 'glow', 700); }
          if (fx.k === 'ball') await ballThrow(fx);
          if (fx.k === 'faint') { SFX.faint && SFX.faint(); await anim(mon(fx.s), 'faint', 800); mon(fx.s).classList.add('ko'); }
          if (fx.k === 'run' && fx.ok) { for (const k of pKeys(b)) anim(mon(k), 'flee', 500); await wait(500); pKeys(b).forEach(k => mon(k).classList.add('gone')); }
          if (fx.k === 'flee') { await anim(mon('B'), 'flee-b', 500); mon('B').classList.add('gone'); }
          if (fx.k === 'cap') SFX.caught && SFX.caught();
          if (fx.k === 'end') (fx.win === 'P' ? SFX.win : SFX.lose)?.();
        } else if (fx.k === 'faint') mon(fx.s).classList.add('ko');
        // Vida e Pokémon ativo como estavam nesse momento
        for (const k of ['B', ...pKeys(b)]) {
          const i = idxAt(e, k); if (i == null || fx.k === 'back' && fx.s === k) continue;
          if (!disp[k] || disp[k].i !== i) { if (!mon(k).classList.contains('gone')) setSide(k, b, i, hpAt(e, k), true); }
          else setHp(k, hpAt(e, k), disp[k].max);
        }
        if (!fast) { q('.ar-more').classList.add('on'); await wait(fx.k === 'hit' ? 650 : 750); }
      } catch (err) { console.warn(err); }
    }
    playing = false; finalSync(); drawMenu(); drawGM();
  }
  async function ballThrow(fx) {
    const ball = q('.ar-ballfx'); ball.className = 'ar-ballfx b-' + fx.it; await anim(ball, 'ar-throw', 700);
    mon('B').classList.add('inball'); ball.classList.add('sit');
    for (let k = 0; k < fx.shakes; k++) { SFX.shake && SFX.shake(); await anim(ball, 'wobble', 650); }
    if (fx.ok) { ball.classList.add('click'); await wait(500); }
    else { ball.className = 'ar-ballfx'; mon('B').classList.remove('inball'); await anim(mon('B'), 'sendout', 400); }
  }
  function finalSync() {
    const b = S.bat; if (!b) return;
    for (const k of ['B', ...pKeys(b)]) {
      const sd = sideOf(b, k), x = act(sd);
      if (!disp[k] || disp[k].i !== sd.i) setSide(k, b, sd.i, x.hp, true); else setHp(k, x.hp, x.max);
      drawBalls(k, b); drawStatus(k, x);
      if (x.hp > 0 && !(k === 'B' && b.end === 'cap') && !(b.end === 'fuga')) mon(k).classList.remove('ko', 'inball', 'gone');
      if (x.hp > 0) hud(k).classList.remove('gone');
      if (k !== 'B') mon(k).closest('.ar-slot').classList.toggle('out', isOut(sd));
    }
    if (b.end !== 'cap') q('.ar-ballfx').className = 'ar-ballfx';
    markTurn(b);
  }

  /* ---------- menus ---------- */
  const typeChip = t => `<span class="tchip" style="--tc:${TC[t] || '#888'}">${esc(t)}</span>`;
  function movesHTML(x) {
    const f = forcedMove(x);
    if (f != null) { const m = C.MV[f]; return `<button type="button" class="mvbtn" data-mv="${f}" style="--tc:${TC[m[1]] || '#888'}"><b>Continuar: ${esc(m[0])}</b><small>${x.car != null ? (x.dig ? 'sai do subsolo e ataca' : 'solta o golpe carregado') : x.lk ? 'não consegue parar' : 'está tomado pela fúria'}</small></button>`; }
    const ok = movesOf(C, x), ter = S.bat ? S.bat.ter : null;
    return C.knownIdx(spOf(x), x.lv).map(i => { const m = C.MV[i], off = !ok.includes(i), tm = ter ? terrainMods(ter, m[1]) : { dmg: 0, hit: 0 }; return `<button type="button" class="mvbtn" data-mv="${i}" data-desc="${esc(m[5] || '')}" style="--tc:${TC[m[1]] || '#888'}" ${off ? 'disabled title="Bloqueado"' : ''}><b>${esc(m[0])}${off ? ' 🔒' : ''}</b><small>${typeChip(m[1])} ${m[4] ? 'Dano ' + esc(m[4][0] + 'd' + m[4].slice(1)) : 'Efeito'}${tm.dmg || tm.hit ? ` <span class="tbon ${tm.dmg + tm.hit > 0 ? 'up' : 'dn'}">${tm.dmg + tm.hit > 0 ? '▲' : '▼'} terreno</span>` : ''}</small>${m[5] ? `<em>${esc(m[5])}</em>` : ''}</button>`; }).join('') || '<p class="ar-note">Este Pokémon ainda não conhece golpes.</p>';
  }
  function teamHTML(sd, { forced, rev, attr = 'data-j' } = {}) {
    return `<div class="ar-team">${sd.team.map((x, j) => { const pct = Math.round(x.hp / x.max * 100), off = rev ? x.hp > 0 : x.hp <= 0 || j === sd.i; return `<button type="button" class="tmb ${j === sd.i ? 'cur' : ''}" ${attr}="${j}" ${off ? 'disabled' : ''}><img src="${img(x.n)}" alt=""><span><b>${esc(x.nm)}</b> <small>Nv${x.lv}</small><span class="mbar"><i style="width:${pct}%" class="${pct <= 20 ? 'r' : pct <= 50 ? 'y' : ''}"></i></span><small>${x.hp}/${x.max}${x.hp <= 0 ? ' · desmaiado' : j === sd.i ? ' · em campo' : ''}</small></span></button>`; }).join('')}</div>${forced ? '' : '<button type="button" class="ar-back" data-m="main">Voltar</button>'}`;
  }
  function bagHTML(b, t) {
    const bag = C.bagOf ? C.bagOf(t) : {}, items = [];
    if (b.B.wild) for (const [k, [nm]] of Object.entries(BALLS)) items.push([k, nm, bag[k] || 0, 'ball']);
    for (const [k, [nm]] of Object.entries(POTIONS)) items.push([k, nm, bag[k] || 0, 'pot']);
    return `<div class="ar-bag">${items.map(([k, nm, n, cls]) => `<button type="button" class="bgi ${cls} i-${k}" data-it="${k}" ${n > 0 ? '' : 'disabled'}><i aria-hidden="true"></i><b>${esc(nm)}</b><small>× ${n}</small></button>`).join('')}</div><button type="button" class="ar-back" data-m="main">Voltar</button>`;
  }
  const mainHTML = (x, b) => `<div class="ar-ask">O que <b>${esc(x.nm)}</b> vai fazer?</div><div class="ar-main">
      <button type="button" class="cmd" data-m="fight">LUTAR</button><button type="button" class="cmd" data-m="bag">MOCHILA</button>
      <button type="button" class="cmd" data-m="team">POKÉMON</button><button type="button" class="cmd" data-k="fuga" ${b.kind === 'selv' ? '' : 'disabled'}>FUGIR</button></div>`;
  const waitHTML = tx => `<div class="ar-wait"><span class="ar-dots"><i></i><i></i><i></i></span>${tx}</div>`;
  /* menu: a descrição do golpe aparece embaixo; setas do teclado andam pela grade 2×2 */
  let menuPronto = false;
  function prepMenu() {
    const mm = q('.ar-menu'); if (!mm || menuPronto) return; menuPronto = true;
    const info = e => { const b = e.target.closest && e.target.closest('.mvbtn'), i = mm.querySelector('.ar-mvinfo'); if (b && i) i.textContent = b.dataset.desc || 'Sem efeito extra.'; };
    mm.addEventListener('mouseover', info); mm.addEventListener('focusin', info);
    mm.addEventListener('keydown', e => {
      if (!/^Arrow/.test(e.key)) return;
      const bs = [...mm.querySelectorAll('.ar-main .cmd, .ar-moves .mvbtn')].filter(b => !b.disabled); const i = bs.indexOf(document.activeElement); if (i < 0) return;
      const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 2, ArrowUp: -2 }[e.key]; const n = bs[i + d]; if (n) { e.preventDefault(); n.focus(); }
    });
  }
  function over(html) { const o = q('.ar-over'); if (!html) { o.hidden = true; o.innerHTML = ''; return o; } o.hidden = false; o.innerHTML = `<div class="ar-ovbox">${html}</div>`; return o; }

  /* quem este aparelho controla agora: o próprio lado do jogador, o lado que o Mestre assumiu, ou o adversário */
  function controlled(b) {
    const mk = myKey(), need = b.need || [];
    if (mk) return (b.turn === mk || need.includes(mk)) ? mk : null;
    if (!master()) return null;
    if (need.includes('B') && !b.B.t) return 'B';
    if (S.gmFor && (b.turn === S.gmFor || need.includes(S.gmFor))) return S.gmFor;
    if (!need.length && b.turn === 'B' && !b.B.t) return 'B';
    return null;
  }
  function drawMenu() {
    const b = S.bat, m = q('.ar-menu'); if (!b) return;
    prepMenu();
    queueMicrotask(() => {
      const i = m.querySelector('.ar-mvinfo'), f = m.querySelector('.ar-moves .mvbtn:not(:disabled)'); if (i && !i.textContent && f) i.textContent = f.dataset.desc || 'Sem efeito extra.';
      const c = m.querySelector('.ar-main .cmd:not(:disabled), .ar-moves .mvbtn:not(:disabled)'); if (c && !m.contains(document.activeElement) && matchMedia('(hover: hover)').matches) c.focus({ preventScroll: true });
    });
    q('.ar-x').textContent = master() ? '⬅ Pokédex' : 'Fechar';
    q('.ar-tag').textContent = master() ? 'Mestre' : myKey() ? (b.P.length > 1 ? 'Seu grupo' : 'Sua batalha') : 'Assistindo';
    q('.ar-gmbtn').hidden = !master();
    over(null);
    if (playing) { m.innerHTML = '<div class="ar-wait"><span class="ar-dots"><i></i><i></i><i></i></span></div>'; m.className = 'ar-menu busy'; return; }
    m.className = 'ar-menu';
    if (b.st === 'fim') {
      const ven = b.pvp ? (b.end === 'P' ? b.P[0] : b.end === 'B' ? b.B : null) : null;
      const tx = b.pvp ? (ven ? `${ven.nm} venceu!` : 'Fim do duelo.') : { P: b.kind === 'boss' ? 'BOSS derrotado!' : 'Vitória!', B: 'Derrota…', cap: 'Capturado!', fuga: 'Fim da batalha.' }[b.end] || 'Fim da batalha.';
      const aposta = b.pvp && b.pvp.ap && ven ? (b.pvp.pago ? `<p class="ar-ap">💰 Aposta paga: ₽ ${b.pvp.ap} para ${esc(ven.nm)}.</p>` : master() ? `<button type="button" data-aposta>💰 Pagar a aposta (₽ ${b.pvp.ap} para ${esc(ven.nm)})</button>` : `<p class="ar-ap">💰 Aposta: ₽ ${b.pvp.ap} para ${esc(ven.nm)}.</p>`) : '';
      m.innerHTML = `<div class="ar-end"><b class="e-${b.pvp ? (b.end === 'P' || b.end === 'B' ? 'P' : 'x') : b.end || 'x'}">${esc(tx)}</b>${aposta}${master() ? `${C.xpFimHTML && !b.pvp ? C.xpFimHTML(b, act) : ''}<button type="button" data-close>Fechar a batalha para todos</button>` : '<button type="button" data-hide>Voltar para a Pokédex</button>'}</div>`;
      C.xpFimBind && C.xpFimBind(m);
      const cl = m.querySelector('[data-close]'); if (cl) cl.onclick = () => { writeM('bat', null); writeM('bcmd', null); };
      const hd = m.querySelector('[data-hide]'); if (hd) hd.onclick = () => q('.ar-x').click();
      const pa = m.querySelector('[data-aposta]'); if (pa) pa.onclick = () => pagarAposta(pa);
      return;
    }
    const k = controlled(b), mk = myKey(), pend = mk && S.bcmd[C.ME()] && !/^(centro|inicial|est|loja|item)$/.test(S.bcmd[C.ME()].k) && S.bcmd[C.ME()].ts > (b.lc || 0);
    if (k && !(mk && pend)) {
      const sd = sideOf(b, k), x = act(sd);
      if ((b.need || []).includes(k)) { m.innerHTML = `<div class="ar-ask">${k === 'B' ? esc(sd.nm) + ': próximo Pokémon' : 'Escolha o próximo Pokémon.'}</div>`; over(`<h4>${esc(sd.nm || '')}: quem entra agora?</h4>${teamHTML(sd, { forced: true })}`); }
      else if (k === 'B' && !b.B.t) {
        if (S.pendMv != null) {
          m.innerHTML = `<div class="ar-ask">Em quem ${esc(x.nm)} vai usar <b>${esc(C.MV[S.pendMv][0])}</b>?</div><div class="ar-tgts">${b.P.map((p, j) => isOut(p) ? '' : `<button type="button" data-tg="${j}">${esc(act(p).nm)} <small>${esc(p.nm)}</small></button>`).join('')}<button type="button" data-tg="r">🎲 Sorteio</button><button type="button" class="ar-back" data-m="main">Voltar</button></div>`;
        } else if (S.menu === 'bteam') { m.innerHTML = '<div class="ar-ask">Trocar o Pokémon do adversário</div><button type="button" class="ar-back" data-m="main">Voltar</button>'; over(`<h4>${esc(sd.nm)}</h4>${teamHTML(sd, { attr: 'data-bj' })}`); }
        else m.innerHTML = `<div class="ar-ask">Vez de <b>${esc(x.nm)}</b>${b.kind === 'boss' ? ' (BOSS)' : ''}. Escolha o golpe:</div><div class="ar-moves">${movesHTML(x)}</div><div class="ar-gmrow"><button type="button" data-rand>🎲 Golpe e alvo sorteados</button>${b.kind === 'trein' && aliveIdx(b.B).length > 1 ? '<button type="button" data-m="bteam">Trocar Pokémon</button>' : ''}</div>`;
      }
      else if (S.menu === 'fight') m.innerHTML = `<div class="ar-mvhead"><span>Escolha o golpe</span><button type="button" class="ar-back" data-m="main">◀ Voltar</button></div><div class="ar-moves">${movesHTML(x)}</div><p class="ar-mvinfo" aria-live="polite"></p>`;
      else if (S.menu === 'bag') { m.innerHTML = '<div class="ar-ask">MOCHILA</div><button type="button" class="ar-back" data-m="main">Voltar</button>'; over(`<h4>Mochila de ${esc(sd.nm)}</h4>${bagHTML(b, sd.t)}`); }
      else if (S.menu === 'team') { m.innerHTML = '<div class="ar-ask">POKÉMON</div><button type="button" class="ar-back" data-m="main">Voltar</button>'; over(`<h4>Equipe de ${esc(sd.nm)}</h4>${teamHTML(sd)}`); }
      else if (S.menu === 'rev') { m.innerHTML = '<div class="ar-ask">Reviver em quem?</div><button type="button" class="ar-back" data-m="main">Voltar</button>'; over(`<h4>Usar Reviver em quem?</h4>${teamHTML(sd, { rev: true })}`); }
      else m.innerHTML = mainHTML(x, b);
      if (master() && (k !== 'B' || b.B.t)) m.insertAdjacentHTML('beforeend', '<button type="button" class="ar-link" data-gmfor="">Deixar o jogador escolher</button>');
    } else if (mk && pend) m.innerHTML = waitHTML('Comando enviado. O Mestre está resolvendo…');
    else {
      const ks = (b.need || []).length ? b.need : [b.turn], who = ks.map(z => z === 'B' ? act(b.B).nm : sideOf(b, z).nm).join(', ');
      if (master()) m.innerHTML = waitHTML(ks.some(z => sideOf(b, z).t && S.bcmd[sideOf(b, z).t] && !/^(centro|inicial|est|loja|item)$/.test(S.bcmd[sideOf(b, z).t].k)) ? 'Comando recebido…' : `Esperando ${esc(who)} escolher no celular`) + ks.filter(z => z !== 'B' || b.B.t).map(z => `<button type="button" class="ar-link" data-gmfor="${z}">Escolher por ${esc(sideOf(b, z).nm)}</button>`).join('');
      else m.innerHTML = waitHTML(`Vez de ${esc(who)}…`);
    }
    bindMenu(k);
  }
  function bindMenu(k) {
    const b = S.bat;
    root.querySelectorAll('.ar-menu [data-m], .ar-over [data-m]').forEach(x => x.onclick = () => { SFX.menu && SFX.menu(); S.menu = x.dataset.m; S.pendMv = null; drawMenu(); });
    root.querySelectorAll('[data-gmfor]').forEach(x => x.onclick = () => { S.gmFor = x.dataset.gmfor || null; S.menu = 'main'; drawMenu(); });
    root.querySelectorAll('.ar-menu [data-mv]').forEach(x => x.onclick = () => {
      const mv = +x.dataset.mv;
      if (k === 'B' && b.P.filter(p => !isOut(p)).length > 1) { S.pendMv = mv; SFX.menu && SFX.menu(); drawMenu(); return; }
      send(k, { k: 'mv', mv });
    });
    root.querySelectorAll('[data-tg]').forEach(x => x.onclick = () => { const tg = x.dataset.tg === 'r' ? undefined : +x.dataset.tg; const mv = S.pendMv; S.pendMv = null; send('B', { k: 'mv', mv, tg }); });
    root.querySelectorAll('.ar-menu [data-k="fuga"]').forEach(x => x.onclick = () => send(k, { k: 'fuga' }));
    root.querySelectorAll('.ar-over [data-j]').forEach(x => x.onclick = () => send(k, S.menu === 'rev' ? { k: 'bag', it: 'rev', j: +x.dataset.j } : { k: 'troca', j: +x.dataset.j }));
    root.querySelectorAll('.ar-over [data-bj]').forEach(x => x.onclick = () => send('B', { k: 'troca', j: +x.dataset.bj }));
    root.querySelectorAll('.ar-over [data-it]').forEach(x => x.onclick = () => { const it = x.dataset.it; if (it === 'rev') { S.menu = 'rev'; drawMenu(); return; } send(k, { k: 'bag', it }); });
    const rd = root.querySelector('.ar-menu [data-rand]'); if (rd) rd.onclick = () => { const f = forcedMove(act(b.B)); const ks = f != null ? [f] : movesOf(C, act(b.B)); if (ks.length) send('B', { k: 'mv', mv: ks[Math.floor(Math.random() * ks.length)] }); };
  }

  /* ---------- enviar e resolver ---------- */
  function send(side, ac) {
    if (!side) return;
    SFX.menu && SFX.menu(); S.menu = 'main';
    if (master()) return resolve(side, ac);
    const mk = myKey(); if (!mk || side !== mk) return;
    const cmd = { k: ac.k, mv: ac.mv ?? -1, ts: Date.now() }; if (ac.it) cmd.it = ac.it; if (ac.j != null) cmd.j = ac.j;
    S.bcmd[C.ME()] = cmd; drawMenu(); writeO('bcmd/' + C.ME(), cmd);
  }
  let busy = false;
  async function resolve(side, ac) {
    if (busy || !S.bat) return; busy = true;
    try {
      const r = step(C, S.bat, { ...ac, side });
      if (r.err) { toast(r.err); return; }
      S.gmFor = null; onBat(r.bat);
      await writeM('bat', r.bat);
      for (const f of r.fx) {
        if (f.k === 'hp') await writeM(`hp/${f.t}/${f.n}`, f.v);
        if (f.k === 'bag' && C.bagOf) { const bg = C.bagOf(f.t); bg[f.it] = Math.max(0, (bg[f.it] || 0) + f.d); await C.setBag(f.t, bg).catch(() => { }); }
        if (f.k === 'money' && C.bagOf) { const bg = C.bagOf(f.t); bg.money = (bg.money || 0) + f.v; await C.setBag(f.t, bg).catch(() => { }); }
        if (f.k === 'cap' && C.registerCapture) await C.registerCapture(f.t, f.n, f.lv, f.sh).catch(() => toast('Capturado, mas não deu para registrar. Marque na Pokédex.'));
      }
      const b = r.bat;
      if (b.st === 'fim') {
        if (b.B.live && ['cap', 'fuga', 'P'].includes(b.end)) writeM('live', null);
        if (b.rocket && C.rocketFim) C.rocketFim(b);
        if (C.journal && b.pvp && b.B.t && (b.end === 'P' || b.end === 'B')) C.journal(b.B.t, 'bat', b.end === 'B' ? `Venceu ${b.P[0].nm} num duelo` : `Perdeu o duelo para ${b.P[0].nm}`);
        if (C.journal && (b.end === 'P' || b.end === 'B')) for (const p of b.P) if (p.t) C.journal(p.t, 'bat', b.pvp ? (b.end === 'P' ? `Venceu ${b.B.nm} num duelo` : `Perdeu o duelo para ${b.B.nm}`) : b.end === 'P' ? `${b.kind === 'boss' ? 'Derrotou o BOSS' : 'Venceu'} ${nameB(b)}${b.P.length > 1 ? ' em grupo' : ''}` : `Perdeu para ${nameB(b)}`);
      }
    } finally { busy = false; setTimeout(checkCmd, 50); }
  }
  function checkCmd() {
    const b = S.bat; if (!master() || !b || b.st === 'fim' || busy) return;
    for (const k of [...pKeys(b), ...(b.B.t ? ['B'] : [])]) {
      const sd = sideOf(b, k), c = sd.t && S.bcmd[sd.t]; if (!c || /^(centro|inicial|est|loja|item)$/.test(c.k) || c.ts <= (b.lc || 0) || S.lastCmd[sd.t] === c.ts) continue;
      const ok = b.turn === k || ((b.need || []).includes(k) && c.k === 'troca'); if (!ok) continue;
      S.lastCmd[sd.t] = c.ts; writeM('bcmd/' + sd.t, null);
      resolve(k, { k: c.k || 'mv', mv: c.mv, it: c.it, j: c.j }); return;
    }
  }
  /* ---------- painel do Mestre ---------- */
  function drawGM() {
    const g = q('.ar-gm'), b = S.bat; if (!master() || !b) { g.innerHTML = ''; return; }
    const rolls = (b.log || []).filter(l => l.fx && l.fx.roll).slice(-8).reverse();
    const ks = ['B', ...pKeys(b)];
    const turnTx = b.st === 'fim' ? 'Batalha encerrada' : (b.need || []).length ? `${b.need.map(k => esc(sideOf(b, k).nm || act(sideOf(b, k)).nm)).join(', ')} escolhe o próximo Pokémon` : `Vez de <b>${esc(act(sideOf(b, b.turn)).nm)}</b>`;
    g.innerHTML = `<h3>Painel do Mestre</h3>
     <p class="gmturn">${turnTx}${b.P.length > 1 || b.kind === 'boss' ? ` · rodada ${b.round || 1}` : ''}</p>
     ${b.ord && b.st !== 'fim' ? `<ol class="gmord">${b.ord.map((k, j) => `<li class="${j === b.k ? 'on' : ''} ${isOut(sideOf(b, k)) ? 'out' : ''}">${esc(act(sideOf(b, k)).nm)}</li>`).join('')}</ol>` : ''}
     ${ks.map(k => { const sd = sideOf(b, k), x = act(sd); return `<div class="gmhp"><span><b>${esc(x.nm)}</b> <small>${k === 'B' ? (b.kind === 'boss' ? 'BOSS' : b.kind === 'trein' ? esc(b.B.nm) : 'Selvagem') : esc(sd.nm)}</small></span><div class="gmctl"><button type="button" data-hp="${k}" data-d="-5">−5</button><button type="button" data-hp="${k}" data-d="-1">−1</button><input type="number" value="${x.hp}" min="0" max="${x.max}" data-hpv="${k}" aria-label="Vida de ${esc(x.nm)}"><small>/${x.max}</small><button type="button" data-hp="${k}" data-d="1">+1</button><button type="button" data-hp="${k}" data-d="5">+5</button></div><div class="gmctl"><select data-stv="${k}" aria-label="Status de ${esc(x.nm)}"><option value="">Sem status</option>${[['qm', 'Queimado'], ['cg', 'Congelado'], ['pa', 'Paralisado'], ['ev', 'Envenenado'], ['sn', 'Dormindo'], ['cf', 'Confuso']].map(([v, t]) => `<option value="${v}" ${(x.s === v || (v === 'sn' && x.sn > 0) || (v === 'cf' && x.cf > 0 && !x.s && !(x.sn > 0))) ? 'selected' : ''}>${t}</option>`).join('')}</select>${Object.entries(x.m || {}).filter(([q, v]) => q !== 'pri' && v).map(([q, v]) => `<small class="gmmod">${({ dF: 'dano físico', dE: 'especial', dmg: 'dano', cd: 'CD', cdE: 'def. especial', hit: 'acerto', eva: 'esquiva', agi: 'AGI', c19: 'crítico 19' })[q] || q} ${q === 'c19' ? '' : (v > 0 ? '+' : '') + v}</small>`).join('')}</div></div>`; }).join('')}
     <form class="gmnar"><input maxlength="200" placeholder="Narrar: “O chão treme…”" aria-label="Narrar"><button>Enviar</button></form>
     <div class="gmrow2"><label>Terreno <select data-ter>${Object.entries(TERRENOS).map(([k, v]) => `<option value="${k}" ${b.ter === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      ${b.B.wild ? `<label>Bônus de captura <input type="number" value="${b.capB ?? 3}" data-capb style="width:56px"></label>` : ''}</div>
     <div class="gmbtns">${b.st !== 'fim' ? '<button type="button" data-pass>Passar a vez</button><button type="button" data-stop>Encerrar sem vencedor</button>' : ''}<button type="button" class="danger" data-wipe>Fechar a batalha para todos</button></div>
     <h4>Rolagens</h4><ul class="gmrolls">${rolls.map(l => `<li><span>${esc(l.tx)}</span><small>${esc(l.fx.roll)}</small></li>`).join('') || '<li><small>As rolagens aparecem aqui.</small></li>'}</ul>
     <p class="gmnote">Os jogadores escolhem no próprio celular e o seu aparelho resolve. Deixe esta tela aberta durante a luta.</p>`;
    g.querySelectorAll('[data-hp]').forEach(x => x.onclick = () => { const k = x.dataset.hp, y = act(sideOf(S.bat, k)); resolve(k, { k: 'hp', v: y.hp + +x.dataset.d }); });
    g.querySelectorAll('[data-hpv]').forEach(x => x.onchange = () => resolve(x.dataset.hpv, { k: 'hp', v: +x.value }));
    g.querySelectorAll('[data-stv]').forEach(x => x.onchange = () => resolve(x.dataset.stv, { k: 'status', v: x.value }));
    g.querySelector('.gmnar').onsubmit = e => { e.preventDefault(); const i = e.target.querySelector('input'); if (i.value.trim()) { resolve('B', { k: 'narra', tx: i.value.trim() }); i.value = ''; } };
    g.querySelector('[data-ter]').onchange = e => { const nb = { ...S.bat, ter: e.target.value }; S.bat = nb; root.className = root.className.replace(/ter-\w+/, 'ter-' + nb.ter); writeM('bat', nb); };
    const cb = g.querySelector('[data-capb]'); if (cb) cb.onchange = () => { const nb = { ...S.bat, capB: +cb.value || 0 }; S.bat = nb; writeM('bat', nb); };
    const ps = g.querySelector('[data-pass]'); if (ps) ps.onclick = () => resolve('B', { k: 'pass' });
    const sp = g.querySelector('[data-stop]'); if (sp) sp.onclick = () => resolve('B', { k: 'sai', tx: 'O Mestre encerrou a batalha.' });
    g.querySelector('[data-wipe]').onclick = e => { if (e.target.dataset.sure !== '1') { e.target.dataset.sure = '1'; e.target.textContent = 'Confirmar: fechar para todos'; return; } writeM('bat', null); writeM('bcmd', null); };
  }

  /* ---------- chegou uma versão nova da batalha ---------- */
  function onBat(b) {
    const old = S.bat; S.bat = b;
    try { C.musicaBatalha && C.musicaBatalha(b); C.musicaDraw && C.musicaDraw(); } catch (e) { }
    if (!b) { root.hidden = true; pill.hidden = true; document.body.classList.remove('arena-on'); curId = ''; return; }
    if (b.id !== curId) { mount(b); if (!master()) S.min = false; }
    const closed = (S.closed === b.id && b.st !== 'fim') || S.closed === b.id + ':fim';
    visible(!(S.min || closed));
    if (b.log && b.log.length > played) { queue.push(...b.log.slice(played)); played = b.log.length; }
    else if (b.log && b.log.length < played) played = b.log.length;
    if (queue.length) play(); else if (!playing) { finalSync(); drawMenu(); }
    drawGM();
    if (old && old.ter !== b.ter) root.className = root.className.replace(/ter-\w+/, 'ter-' + b.ter);
  }

  /* ---------- aba Captura: preparar a batalha (Mestre) ---------- */
  const prevCE = C.hooks.capExtra, prevBC = C.hooks.bindCap, prevStart = C.hooks.start;
  C.hooks.capExtra = () => {
    const base = prevCE(); if (!C.FBMODE() || C.isP() || !C.canEdit()) return base;
    const TR = C.TR(), ids = Object.keys(TR).filter(id => C.teamOf(id).length).sort((a, b) => TR[a].nome.localeCompare(TR[b].nome)), L = S.live;
    if (S.bat && S.bat.st !== 'fim') return base + `<div class="lvpanel xbt arsetup"><h3 class="th">⚔️ Batalha</h3><p>Batalha em andamento contra <b>${esc(nameB(S.bat))}</b>.</p><button type="button" class="main" id="aropen">Abrir a tela de batalha</button></div>`;
    const liveOk = L && L.st !== 'fuga' && L.st !== 'pego';
    const kinds = [...(liveOk ? [['live', '⚡', 'Do encontro', `${esc(byNo(L.n).nm)} Nv ${L.lv}`, img(L.n)]] : []), ['selv', '🌿', 'Selvagem', 'um Pokémon do mato'], ['trein', '🧢', 'Treinador', 'até 6 Pokémon'], ['boss', '👑', 'BOSS', 'em grupo, várias ações']];
    const k0 = kinds[0][0];
    return base + `<div class="lvpanel xbt arsetup">
     <div class="as-head"><span class="as-ball" aria-hidden="true"></span><h3 class="th">Preparar batalha</h3></div>
     ${ids.length ? `<div class="as-sec"><h4>1 · Quem luta <small>até 4 jogadores</small></h4>
     <div class="arpart">${ids.map((id, j) => { const team = C.teamOf(id).map(n => C.mon(id, n)); const f = team.findIndex(x => x.hp > 0); return `<label class="arp as-tr"><input type="checkbox" data-pt="${id}" ${j === 0 ? 'checked' : ''}>
       <img class="as-mon ${team[f] && team[f].sh ? 'shiny' : ''}" data-plimg="${id}" src="${img((team[Math.max(0, f)] || {}).n || 25)}" alt="" style="${team[f] && team[f].sh ? C.shStyle(team[f].n) : ''}">
       <span class="as-tn"><b>${esc(TR[id].nome)}</b><select data-pl="${id}" aria-label="Primeiro Pokémon de ${esc(TR[id].nome)}">${team.map((x, k) => `<option value="${k}" ${x.hp <= 0 ? 'disabled' : ''}>${esc(x.nm)} · Nv ${x.lv} · ${x.hp}/${x.max}${x.hp <= 0 ? ' (sem Vida)' : ''}</option>`).join('')}</select></span></label>`; }).join('')}</div></div>
     <div class="as-sec"><h4>2 · Adversário</h4>
     <input type="hidden" id="ark" value="${k0}">
     <div class="as-kinds" role="radiogroup" aria-label="Tipo de adversário">${kinds.map(([k, ic, t, sub, im]) => `<button type="button" class="as-k${k === k0 ? ' on' : ''}" data-ark="${k}" role="radio" aria-checked="${k === k0}">${im ? `<img src="${im}" alt="">` : `<i>${ic}</i>`}<b>${t}</b><small>${sub}</small></button>`).join('')}</div>
     <div class="as-foe"><div class="as-prev" aria-live="polite"></div><div class="as-fields">
     <div id="ar_selv" class="row2"><div><label for="arn">Espécie</label><input id="arn" list="arlist" placeholder="nome ou nº"></div><div><label for="arv">Nível</label><input id="arv" type="number" min="1" max="100" value="10"></div></div>
     <div id="ar_boss"><div class="row2"><div><label for="arbn">Nome do BOSS (opcional)</label><input id="arbn" maxlength="30" placeholder="Ex.: Mewtwo enfurecido"></div><div><label for="arbx">Vida do BOSS</label><select id="arbx"><option value="2">× 2</option><option value="3" selected>× 3</option><option value="4">× 4</option><option value="5">× 5</option></select></div></div>
       <div class="row2"><div><label for="arba">Ações por rodada</label><select id="arba"><option value="1">1</option><option value="2" selected>2</option><option value="3">3</option></select></div><div><label class="arp"><input type="checkbox" id="arbc" checked> Dá para capturar no fim</label></div></div></div>
     <div id="ar_trein"><div class="as-npcs"><select id="arnpc" aria-label="Treinadores salvos"><option value="">📋 Treinadores salvos…</option>${TREINADORES_KANTO.map(([g, l]) => `<optgroup label="${esc(g)}">${l.map(([nm, tm], i) => `<option value="k:${esc(g)}:${i}">${esc(nm)}</option>`).join('')}</optgroup>`).join('')}${Object.keys(S.npcs || {}).length ? `<optgroup label="Os seus">${Object.entries(S.npcs).map(([id, x]) => `<option value="c:${esc(id)}">${esc(x.nm)}</option>`).join('')}</optgroup>` : ''}</select><button type="button" id="arsave" title="Guardar este treinador para usar de novo">💾 Salvar</button><button type="button" id="ardel" hidden title="Apagar este treinador salvo">✕</button></div><label for="arnm">Nome do treinador</label><input id="arnm" maxlength="30" placeholder="Ex.: Líder Brock"><label for="artm">Pokémon do treinador (um por linha ou separados por vírgula)</label><textarea id="artm" rows="3" placeholder="Geodude 12&#10;Onix 14"></textarea></div>
     <label class="arp" id="ar_shw"><input type="checkbox" id="arsh"> ✦ Shiny (brilhante, raro)</label>
     </div></div></div>
     <datalist id="arlist">${C.P.map(p => `<option value="${p.n} · ${esc(p.nm)}">`).join('')}</datalist>
     <div class="as-sec"><h4>3 · Terreno</h4><select id="arter">${Object.entries(TERRENOS).map(([k, v]) => `<option value="${k}" ${C.locTerrain && C.locTerrain() === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
     <button type="button" class="main as-go" id="argo">⚔️ Começar a batalha</button>
     <p class="note">A tela de batalha abre para todos. Cada jogador escolhe LUTAR, MOCHILA, POKÉMON ou FUGIR no próprio celular, na ordem da Agilidade, e o seu aparelho rola os dados. Você controla o adversário e escolhe o alvo de cada ataque do BOSS.</p>` : '<p class="note">Para batalhar, o jogador precisa montar a equipe no aparelho dele (aba Treinador, com os Pokémon que já capturou).</p>'}</div>`;
  };
  /* duelo entre dois jogadores: o desafiante fica embaixo, o desafiado em cima e cada um comanda o seu lado */
  C.duelo = (ta, tb, ap) => {
    const lado = t => { const team = C.teamOf(t).map(n => C.mon(t, n)), i = team.findIndex(x => x.hp > 0); return { t, nm: C.trainerName(t), i: Math.max(0, i), team }; };
    const A = lado(ta), Bs = lado(tb); if (!A.team[A.i] || A.team[A.i].hp <= 0 || !Bs.team[Bs.i] || Bs.team[Bs.i].hp <= 0) return toast('Os dois precisam de um Pokémon que possa lutar.');
    const b = newBattle(C, { kind: 'trein', ter: (C.locTerrain && C.locTerrain()) || 'grama', P: [A], B: { ...Bs, wild: false } });
    b.pvp = { ap: Math.max(0, ap | 0) };
    S.min = false; S.closed = ''; onBat(b); writeM('bcmd/' + ta, null); writeM('bcmd/' + tb, null); writeM('bat', b);
  };
  async function pagarAposta(btn) {
    const b = S.bat; if (!b || !b.pvp || b.pvp.pago || !C.bagOf) return;
    const ven = b.end === 'P' ? b.P[0].t : b.end === 'B' ? b.B.t : null, per = ven === b.P[0].t ? b.B.t : b.P[0].t; if (!ven || !per) return;
    btn.disabled = true;
    const bp = { ...C.bagOf(per) }, v = Math.min(b.pvp.ap, bp.money || 0), bv = { ...C.bagOf(ven) };
    bp.money = (bp.money || 0) - v; bv.money = (bv.money || 0) + v;
    try { await C.setBag(per, bp); await C.setBag(ven, bv); } catch (e) { btn.disabled = false; return toast('Não deu para pagar a aposta.'); }
    C.journal && C.journal(ven, 'bat', `Ganhou ₽ ${v} na aposta do duelo`); C.journal && C.journal(per, 'bat', `Pagou ₽ ${v} da aposta do duelo`);
    b.pvp.pago = 1; onBat(b); writeM('bat', b); toast(`💰 ₽ ${v} para ${C.trainerName(ven)}.`);
  }
  /* evento de ginásio: abre a preparação já com o líder */
  C.arenaPreset = (nm, tm, extra) => { S.form = { v: { ark: 'trein', arnm: nm, artm: tm }, pt: {}, pl: {}, extra: extra || null }; const k = document.querySelector('[data-t="cap"]'); if (k) k.click(); else C.render(); };
  C.hooks.bindCap = () => {
    prevBC(); const op = $('aropen'); if (op) op.onclick = () => { S.min = false; visible(true); };
    const go = $('argo'); if (!go) return;
    const prev = () => {
      const k = $('ark').value, box = document.querySelector('.as-prev'); if (!box) return;
      const sp = () => { const v = $('arn').value.trim().toLowerCase(), num = parseInt(v, 10); return v ? (C.P.find(x => x.n === num) || C.P.find(x => x.nm.toLowerCase() === v.replace(/^\d+\s*·\s*/, '')) || C.P.find(x => x.nm.toLowerCase().startsWith(v))) : null; };
      let h = '';
      if (k === 'live' && S.live) h = `<img src="${img(S.live.n)}" alt=""><b>${esc(byNo(S.live.n).nm)}</b><small>Nv ${S.live.lv}${S.live.sh ? ' · ✦' : ''}</small>`;
      else if (k === 'trein') { const ls = parseTeam(C.P, $('artm').value); h = ls.length ? `<span class="as-tteam">${ls.slice(0, 6).map(x => `<img src="${img(x.n)}" alt="" title="${esc(byNo(x.n).nm)} Nv ${x.lv}">`).join('')}</span><b>${esc($('arnm').value.trim() || 'Treinador')}</b><small>${ls.length} Pokémon</small>` : '<i>🧢</i><small>Escreva os Pokémon do treinador</small>'; }
      else { const p = sp(); h = p ? `<img src="${img(p.n)}" alt="" class="${$('arsh').checked ? 'shiny' : ''}" style="${$('arsh').checked ? C.shStyle(p.n) : ''}"><b>${k === 'boss' ? '👑 ' : ''}${esc(p.nm)}</b><small>Nv ${+$('arv').value || 10}${k === 'boss' ? ' · BOSS' : ''}</small>` : `<i>${k === 'boss' ? '👑' : '🌿'}</i><small>Digite a espécie</small>`; }
      box.innerHTML = h; box.classList.toggle('boss', k === 'boss');
    };
    const kind = () => { const k = $('ark').value; $('ar_shw').hidden = !(k === 'selv' || k === 'boss'); $('ar_selv').hidden = !(k === 'selv' || k === 'boss'); $('ar_boss').hidden = k !== 'boss'; $('ar_trein').hidden = k !== 'trein';
      document.querySelectorAll('[data-ark]').forEach(b => { const on = b.dataset.ark === k; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); prev(); };
    kind(); $('ark').onchange = kind;
    document.querySelectorAll('[data-ark]').forEach(b => b.onclick = () => { $('ark').value = b.dataset.ark; SFX.menu && SFX.menu(); kind(); });
    ['arn', 'arv', 'arnm', 'artm'].forEach(id => { const e = $(id); if (e) e.oninput = prev; }); const shc = $('arsh'); if (shc) shc.onchange = prev;
    /* a aba se redesenha quando chegam dados novos: a preparação guarda e devolve o que o Mestre já escolheu */
    const form = document.querySelector('.arsetup');
    if (form) {
      const F = S.form || {};
      for (const [id, v] of Object.entries(F.v || {})) { const e = $(id); if (e && e.type !== 'hidden') { if (e.type === 'checkbox') e.checked = v; else e.value = v; } }
      if (F.v && F.v.ark && document.querySelector(`[data-ark="${F.v.ark}"]`)) { $('ark').value = F.v.ark; kind(); }
      for (const [t, on] of Object.entries(F.pt || {})) { const c = document.querySelector(`[data-pt="${t}"]`); if (c) c.checked = on; }
      for (const [t, v] of Object.entries(F.pl || {})) { const c = document.querySelector(`[data-pl="${t}"]`); if (c) { c.value = v; c.dispatchEvent(new Event('change')); } }
      prev();
      const guarda = () => {
        const v = {}; ['ark', 'arn', 'arv', 'arnm', 'artm', 'arter', 'arsh', 'arbn', 'arbx', 'arba', 'arbc'].forEach(id => { const e = $(id); if (e) v[id] = e.type === 'checkbox' ? e.checked : e.value; });
        S.form = { v, pt: Object.fromEntries([...document.querySelectorAll('[data-pt]')].map(c => [c.dataset.pt, c.checked])), pl: Object.fromEntries([...document.querySelectorAll('[data-pl]')].map(c => [c.dataset.pl, c.value])), extra: (S.form && S.form.extra) || null };
      };
      form.addEventListener('input', guarda); form.addEventListener('change', guarda); form.addEventListener('click', () => setTimeout(guarda, 0));
    }
    const npc = $('arnpc');
    if (npc) {
      const pega = v => { if (!v) return null; if (v.startsWith('k:')) { const [, g, i] = v.split(':'); const l = (TREINADORES_KANTO.find(x => x[0] === g) || [, []])[1][+i]; return l ? { nm: l[0], tm: l[1] } : null; } return (S.npcs || {})[v.slice(2)] || null; };
      npc.onchange = () => { const x = pega(npc.value); $('ardel').hidden = !npc.value.startsWith('c:'); if (!x) return; $('arnm').value = x.nm; $('artm').value = x.tm; prev(); };
      $('arsave').onclick = async () => {
        const nm = $('arnm').value.trim(), tm = $('artm').value.trim();
        if (!nm || !parseTeam(C.P, tm).length) return toast('Escreva o nome e os Pokémon do treinador antes de salvar.');
        const id = (Object.entries(S.npcs || {}).find(([, x]) => x.nm.toLowerCase() === nm.toLowerCase()) || [Date.now().toString(36)])[0];
        S.npcs = { ...(S.npcs || {}), [id]: { nm, tm } };
        try { await writeM('npcs/' + id, { nm, tm }); toast(`💾 ${nm} salvo.`); } catch (e) { toast('Não deu para salvar.'); }
      };
      $('ardel').onclick = async () => { const b = $('ardel'); if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Apagar?'; return; } const id = npc.value.slice(2); delete S.npcs[id]; await writeM('npcs/' + id, null).catch(() => { }); toast('Treinador apagado.'); C.render(); };
    }
    document.querySelectorAll('[data-pl]').forEach(sel => sel.onchange = () => { const t = sel.dataset.pl, x = C.mon(t, C.teamOf(t)[+sel.value]), im = document.querySelector(`[data-plimg="${t}"]`); if (im && x) { im.src = img(x.n); im.className = 'as-mon' + (x.sh ? ' shiny' : ''); im.style.cssText = x.sh ? C.shStyle(x.n) : ''; } });
    document.querySelectorAll('.arpart select').forEach(s => { const f = [...s.options].find(o => !o.disabled); if (f) f.selected = true; });
    go.onclick = () => {
      const chosen = [...document.querySelectorAll('[data-pt]:checked')].map(x => x.dataset.pt).slice(0, 4);
      if (!chosen.length) return toast('Marque quem vai lutar.');
      const P = [];
      for (const t of chosen) {
        const team = C.teamOf(t).map(n => C.mon(t, n)), i = +document.querySelector(`[data-pl="${t}"]`).value;
        if (!team[i] || team[i].hp <= 0) return toast(`${C.trainerName(t)}: escolha um Pokémon que ainda pode lutar.`);
        P.push({ t, nm: C.trainerName(t), i, team });
      }
      const k = $('ark').value; let B;
      const species = () => { const v = $('arn').value.trim().toLowerCase(), num = parseInt(v, 10); return C.P.find(x => x.n === num) || C.P.find(x => x.nm.toLowerCase() === v.replace(/^\d+\s*·\s*/, '')) || C.P.find(x => x.nm.toLowerCase().startsWith(v)); };
      if (k === 'trein') {
        const ls = parseTeam(C.P, $('artm').value); if (!ls.length) return toast('Escreva os Pokémon do treinador, por exemplo: Geodude 12, Onix 14.');
        B = { nm: $('arnm').value.trim() || 'Treinador', i: 0, wild: false, team: ls.map(({ n, lv }) => { const max = C.st(byNo(n), lv).vida; return { n, lv, hp: max, max, nm: byNo(n).nm }; }) };
      } else if (k === 'boss') {
        const p = species(); if (!p) return toast('Escolha a espécie do BOSS.');
        const lv = Math.max(1, Math.min(100, +$('arv').value || 30)), max = C.st(byNo(p.n), lv).vida * (+$('arbx').value || 3), nm = $('arbn').value.trim() || p.nm;
        B = { nm, i: 0, wild: $('arbc').checked, boss: true, acts: +$('arba').value || 1, team: [{ n: p.n, lv, hp: max, max, nm, boss: true, ...($('arsh').checked ? { sh: 1 } : {}) }] };
      } else {
        let n, lv, sh = false, live = false;
        if (k === 'live' && S.live) { n = S.live.n; lv = S.live.lv; sh = !!S.live.sh; live = true; }
        else { const p = species(); if (!p) return toast('Escolha a espécie do Pokémon selvagem.'); n = p.n; lv = Math.max(1, Math.min(100, +$('arv').value || 10)); sh = $('arsh').checked; }
        const max = C.st(byNo(n), lv).vida; B = { nm: 'Selvagem', i: 0, wild: true, live, team: [{ n, lv, hp: max, max, nm: byNo(n).nm + ' selvagem', ...(sh ? { sh: 1 } : {}) }] };
      }
      const b = newBattle(C, { kind: k === 'trein' ? 'trein' : k === 'boss' ? 'boss' : 'selv', ter: $('arter').value, P, B });
      // batalha preparada por um evento (Equipe Rocket): guarda a marca se o Mestre não trocou o adversário
      const ex = S.form && S.form.extra; if (ex && k === 'trein' && B.nm === (S.form.v || {}).arnm) Object.assign(b, ex);
      S.min = false; S.closed = ''; onBat(b); for (const p of P) writeM('bcmd/' + p.t, null); writeM('bat', b);
    };
  };
  C.hooks.start = () => {
    prevStart && prevStart(); if (!C.FBMODE()) return;
    FB.stream('npcs', v => { S.npcs = v && typeof v === 'object' ? v : {}; }, () => { });
    FB.stream('bat', v => { onBat(v && typeof v === 'object' && Array.isArray(v.P) && v.B && v.B.team ? v : null); checkCmd(); if (C.tab() === 'cap' && !document.activeElement?.closest?.('.arsetup')) C.render(); }, () => { });
    FB.stream('bcmd', v => { S.bcmd = v && typeof v === 'object' ? v : {}; checkCmd(); if (S.bat && !playing) drawMenu(); }, () => { });
    FB.stream('live', v => { S.live = v && typeof v === 'object' ? v : null; }, () => { });
  };
  addEventListener('keydown', e => { if (e.key !== 'Escape' || root.hidden) return; if (!q('.ar-over').hidden && S.menu !== 'main' && !(S.bat?.need || []).length) { S.menu = 'main'; drawMenu(); return; } if (master()) q('.ar-x').click(); });
}
