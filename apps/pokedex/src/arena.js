// Tela de batalha em tela cheia, no estilo dos jogos: adversário em cima, o seu Pokémon embaixo,
// caixa de texto e o menu Lutar / Mochila / Pokémon / Fugir.
// Todos veem a mesma batalha (/pkx/bat). O jogador da vez manda o comando (/pkx/bcmd/<treinador>)
// e o aparelho do Mestre resolve com as regras de regras-batalha.js. O Mestre tem um painel ao lado.
import { SFX } from './sfx.js';
import { BALLS, POTIONS, act, aliveIdx, newBattle, step, parseTeam } from './regras-batalha.js';

const TERRENOS = { grama: 'Grama', caverna: 'Caverna', agua: 'Água', ginasio: 'Ginásio', cidade: 'Cidade', noite: 'Noite' };
const wait = ms => new Promise(r => setTimeout(r, ms));

export function installArena(C) {
  const { $, esc, byNo, img, toast, FB, TC } = C;
  const S = { bat: null, bcmd: {}, live: null, closed: '', min: false, menu: 'main', gmFor: false, lastCmd: 0 };
  try { S.closed = sessionStorage.getItem('dexArenaClosed') || ''; } catch (e) { }
  const master = () => C.canEdit() && !C.isP();
  const pilot = () => C.isP() && S.bat && S.bat.A.t === C.ME();
  const writeM = (p, v) => FB.write(p, v).catch(() => toast('Não deu para salvar. Confira a internet e a conta do Mestre (🔑).'));
  const writeO = (p, v) => FB.writeOpen(p, v).catch(() => toast('Não deu para enviar. Confira a internet.'));

  /* ---------- estrutura da tela ---------- */
  const root = document.createElement('div'); root.className = 'arena'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Batalha Pokémon');
  root.innerHTML = `<div class="ar-stage">
    <div class="ar-field">
      <div class="ar-bg"></div>
      <div class="ar-plat foe"></div><div class="ar-plat ally"></div>
      <div class="ar-mon foe"><img alt=""></div><div class="ar-mon ally"><img alt=""></div>
      <div class="ar-ballfx" aria-hidden="true"></div>
      <div class="ar-hud foe"><div class="ar-hn"><b></b><span class="ar-lv"></span></div><div class="ar-hb"><span>PS</span><div class="ar-bar"><i></i></div></div><div class="ar-pk"></div></div>
      <div class="ar-hud ally"><div class="ar-hn"><b></b><span class="ar-lv"></span></div><div class="ar-hb"><span>PS</span><div class="ar-bar"><i></i></div></div><div class="ar-hpn"></div><div class="ar-pk"></div></div>
      <div class="ar-top"><span class="ar-tag"></span><span class="ar-sp"></span><button type="button" class="ar-snd" aria-label="Som">🔊</button><button type="button" class="ar-gmbtn">🎛 Mestre</button><button type="button" class="ar-x"></button></div>
    </div>
    <div class="ar-bottom"><div class="ar-text" aria-live="polite"><p></p><span class="ar-more" aria-hidden="true">▼</span></div><div class="ar-menu"></div></div>
  </div><aside class="ar-gm" aria-label="Painel do Mestre"></aside>`;
  document.body.appendChild(root);
  const pill = document.createElement('button'); pill.type = 'button'; pill.className = 'ar-pill'; pill.hidden = true; document.body.appendChild(pill);
  const q = s => root.querySelector(s);
  const hud = k => q('.ar-hud.' + (k === 'A' ? 'ally' : 'foe')), mon = k => q('.ar-mon.' + (k === 'A' ? 'ally' : 'foe'));

  /* ---------- mostrar / esconder ---------- */
  function visible(on) {
    root.hidden = !on; pill.hidden = on || !S.bat;
    document.body.classList.toggle('arena-on', on);
    if (S.bat) pill.textContent = S.bat.st === 'fim' ? '⚔️ Ver o fim da batalha' : `⚔️ Batalha: ${act(S.bat.A).nm} × ${act(S.bat.B).nm} · voltar`;
  }
  pill.onclick = () => { S.min = false; S.closed = ''; try { sessionStorage.removeItem('dexArenaClosed'); } catch (e) { } visible(true); };
  q('.ar-x').onclick = () => {
    if (master()) { S.min = true; visible(false); return; }
    S.closed = S.bat ? S.bat.id + (S.bat.st === 'fim' ? ':fim' : '') : ''; try { sessionStorage.setItem('dexArenaClosed', S.closed); } catch (e) { } visible(false);
  };
  q('.ar-snd').onclick = () => { SFX.set(!SFX.on); q('.ar-snd').textContent = SFX.on ? '🔊' : '🔇'; };
  q('.ar-gmbtn').onclick = () => root.classList.toggle('gm-open');

  /* ---------- fila de mensagens e animações ---------- */
  let curId = '', played = 0, playing = false, queue = [], disp = { A: null, B: null };
  function mount(b) {
    curId = b.id; S.menu = 'main'; S.gmFor = false; queue = []; disp = { A: null, B: null };
    root.className = 'arena ter-' + (TERRENOS[b.ter] ? b.ter : 'grama') + (master() ? ' is-gm' : '') + (root.classList.contains('gm-open') ? ' gm-open' : '');
    q('.ar-text p').textContent = '';
    const fresh = Date.now() - (b.t || 0) < 15000;          // começou agora: toca a apresentação inteira
    played = fresh ? 0 : Math.max(0, (b.log || []).length - 1);
    if (!fresh) { setSide('A', b, b.A.i, act(b.A).hp, true); setSide('B', b, b.B.i, act(b.B).hp, true); }
    else { mon('A').classList.add('gone'); mon('B').classList.add('gone'); hud('A').classList.add('gone'); hud('B').classList.add('gone'); }
  }
  function setSide(k, b, i, hp, instant) {
    const sd = b[k], x = sd.team[i]; if (!x) return;
    const el = mon(k), im = el.querySelector('img'), h = hud(k);
    if (im.dataset.n != x.n) { im.src = img(x.n); im.dataset.n = x.n; im.alt = byNo(x.n).nm; }
    h.querySelector('b').textContent = x.nm; h.querySelector('.ar-lv').textContent = 'Nv' + x.lv;
    h.querySelector('.ar-pk').innerHTML = b.kind === 'trein' || k === 'A' ? sd.team.map(y => `<i class="${y.hp > 0 ? 'ok' : 'ko'}"></i>`).join('') : '';
    setHp(k, hp, x.max, instant); disp[k] = { i, hp, max: x.max };
  }
  function setHp(k, hp, max, instant) {
    const h = hud(k), bar = h.querySelector('.ar-bar i'), num = h.querySelector('.ar-hpn');
    const pct = Math.max(0, Math.min(100, hp / max * 100)), cls = pct <= 20 ? 'r' : pct <= 50 ? 'y' : '';
    bar.style.transition = instant ? 'none' : ''; bar.style.width = pct + '%'; bar.className = cls;
    if (!num) return;
    const from = disp[k] && disp[k].max === max ? disp[k].hp : hp;
    if (instant || from === hp) { num.textContent = `${hp}/${max}`; return; }
    const t0 = performance.now(), dur = 700;
    const tick = t => { const p = Math.min(1, (t - t0) / dur); num.textContent = `${Math.round(from + (hp - from) * p)}/${max}`; if (p < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  const anim = (el, cls, ms) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); return wait(ms).then(() => el.classList.remove(cls)); };
  async function type(tx, fast) {
    const p = q('.ar-text p'); q('.ar-more').classList.remove('on');
    if (fast) { p.textContent = tx; return; }
    p.textContent = ''; for (let k = 0; k < tx.length; k++) { p.textContent = tx.slice(0, k + 1); if (k % 2 === 0) await wait(18); }
  }
  async function play() {
    if (playing) return; playing = true; drawMenu();
    while (queue.length) {
      const e = queue.shift(), b = S.bat, fast = queue.length > 5 || root.hidden;
      const fx = e.fx || {};
      try {
        if (fx.k === 'in') { mon('B').classList.remove('gone'); await anim(mon('B'), 'enter', fast ? 0 : 700); setSide('B', b, e.ib, e.h[1], true); SFX.cry && !fast && SFX.cry(b.B.team[e.ib].n); hud('B').classList.remove('gone'); }
        if (fx.k === 'out') { const k = fx.s; setSide(k, b, k === 'A' ? e.ia : e.ib, e.h[k === 'A' ? 0 : 1], true); mon(k).classList.remove('gone', 'ko'); hud(k).classList.remove('gone'); if (!fast) { SFX.ballOut && SFX.ballOut(); await anim(mon(k), 'sendout', 600); SFX.cry && SFX.cry(b[k].team[k === 'A' ? e.ia : e.ib].n); } }
        if (fx.k === 'back') { if (!fast) await anim(mon(fx.s), 'recall', 450); mon(fx.s).classList.add('gone'); }
        await type(e.tx, fast);
        if (!fast) {
          if (fx.k === 'hit' || fx.k === 'miss' || fx.k === 'fxmv') {
            const atk = fx.s, def = atk === 'A' ? 'B' : 'A';
            await anim(mon(atk), 'lunge-' + (atk === 'A' ? 'a' : 'b'), 320);
            if (fx.k === 'hit') { (fx.mul >= 2 || fx.crit ? SFX.hitBig : SFX.hit)?.(); if (fx.mul >= 2 || fx.crit) anim(q('.ar-field'), 'quake', 400); await anim(mon(def), 'hurt', 600); }
            else if (fx.k === 'miss') { SFX.miss && SFX.miss(); await anim(mon(def), 'dodge', 400); }
          }
          if (fx.k === 'heal') { SFX.heal && SFX.heal(); await anim(mon(fx.s), 'glow', 700); }
          if (fx.k === 'ball') await ballThrow(fx);
          if (fx.k === 'faint') { SFX.faint && SFX.faint(); await anim(mon(fx.s), 'faint', 800); mon(fx.s).classList.add('ko'); }
          if (fx.k === 'run' && fx.ok) { await anim(mon('A'), 'flee', 500); mon('A').classList.add('gone'); }
          if (fx.k === 'flee') { await anim(mon('B'), 'flee-b', 500); mon('B').classList.add('gone'); }
          if (fx.k === 'cap') { SFX.caught && SFX.caught(); }
          if (fx.k === 'end') (fx.win === 'A' ? SFX.win : SFX.lose)?.();
        } else if (fx.k === 'faint') mon(fx.s).classList.add('ko');
        // Vida e Pokémon ativo como estavam nesse momento
        if (e.ia != null && disp.A && (disp.A.i !== e.ia) && fx.k !== 'back') setSide('A', b, e.ia, e.h[0], true);
        if (e.ib != null && disp.B && (disp.B.i !== e.ib) && fx.k !== 'back') setSide('B', b, e.ib, e.h[1], true);
        if (disp.A && e.h) { setHp('A', e.h[0], disp.A.max); disp.A.hp = e.h[0]; }
        if (disp.B && e.h) { setHp('B', e.h[1], disp.B.max); disp.B.hp = e.h[1]; }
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
    for (const k of ['A', 'B']) { const x = act(b[k]); if (!disp[k] || disp[k].i !== b[k].i) setSide(k, b, b[k].i, x.hp, true); else { setHp(k, x.hp, x.max); disp[k].hp = x.hp; } hud(k).querySelector('.ar-pk').innerHTML = b.kind === 'trein' || k === 'A' ? b[k].team.map(y => `<i class="${y.hp > 0 ? 'ok' : 'ko'}"></i>`).join('') : ''; if (x.hp > 0 && b.end !== 'cap') mon(k).classList.remove('ko', 'inball'); }
    if (b.end !== 'cap') q('.ar-ballfx').className = 'ar-ballfx';
  }

  /* ---------- menus ---------- */
  const typeChip = t => `<span class="tchip" style="--tc:${TC[t] || '#888'}">${esc(t)}</span>`;
  function movesHTML(x) {
    return C.knownIdx(x.n, x.lv).map(i => { const m = C.MV[i]; return `<button type="button" class="mvbtn" data-mv="${i}" style="--tc:${TC[m[1]] || '#888'}"><b>${esc(m[0])}</b><small>${typeChip(m[1])} ${m[4] ? 'Dano ' + esc(m[4]) : 'Efeito'}</small></button>`; }).join('') || '<p class="ar-note">Este Pokémon ainda não conhece golpes.</p>';
  }
  function teamHTML(sd, forced, rev) {
    return `<div class="ar-team">${sd.team.map((x, j) => { const pct = Math.round(x.hp / x.max * 100), off = rev ? x.hp > 0 : x.hp <= 0 || j === sd.i; return `<button type="button" class="tmb ${j === sd.i ? 'cur' : ''}" data-j="${j}" ${off ? 'disabled' : ''}><img src="${img(x.n)}" alt=""><span><b>${esc(x.nm)}</b> <small>Nv${x.lv}</small><span class="mbar"><i style="width:${pct}%" class="${pct <= 20 ? 'r' : pct <= 50 ? 'y' : ''}"></i></span><small>${x.hp}/${x.max}${x.hp <= 0 ? ' · desmaiado' : j === sd.i ? ' · em campo' : ''}</small></span></button>`; }).join('')}</div>${forced ? '' : '<button type="button" class="ar-back" data-m="main">Voltar</button>'}`;
  }
  function bagHTML(b, t) {
    const bag = C.bagOf ? C.bagOf(t) : {}, items = [];
    if (b.kind === 'selv') for (const [k, [nm]] of Object.entries(BALLS)) items.push([k, nm, bag[k] || 0, 'ball']);
    for (const [k, [nm]] of Object.entries(POTIONS)) items.push([k, nm, bag[k] || 0, 'pot']);
    return `<div class="ar-bag">${items.map(([k, nm, n, cls]) => `<button type="button" class="bgi ${cls} i-${k}" data-it="${k}" ${n > 0 ? '' : 'disabled'}><i aria-hidden="true"></i><b>${esc(nm)}</b><small>× ${n}</small></button>`).join('')}</div><button type="button" class="ar-back" data-m="main">Voltar</button>`;
  }
  function mainHTML(x, b) {
    return `<p class="ar-ask">O que ${esc(x.nm)} vai fazer?</p><div class="ar-main">
      <button type="button" class="cmd c-fight" data-m="fight">Lutar</button><button type="button" class="cmd c-bag" data-m="bag">Mochila</button>
      <button type="button" class="cmd c-mon" data-m="team">Pokémon</button><button type="button" class="cmd c-run" data-k="fuga" ${b.kind === 'selv' ? '' : 'disabled title="Não dá para fugir de treinador"'}>Fugir</button></div>`;
  }
  const waitHTML = tx => `<div class="ar-wait"><span class="ar-dots"><i></i><i></i><i></i></span>${tx}</div>`;

  function drawMenu() {
    const b = S.bat, m = q('.ar-menu'); if (!b) return;
    q('.ar-x').textContent = master() ? '⬅ Pokédex' : 'Fechar';
    q('.ar-tag').textContent = master() ? 'Mestre' : pilot() ? 'Sua batalha' : 'Assistindo';
    q('.ar-gmbtn').hidden = !master();
    if (playing) { m.innerHTML = ''; m.className = 'ar-menu busy'; return; }
    m.className = 'ar-menu';
    if (b.st === 'fim') {
      const tx = { A: 'Vitória!', B: 'Derrota…', cap: 'Capturado!', fuga: 'Fim da batalha.' }[b.end] || 'Fim da batalha.';
      const x = act(b.A);
      m.innerHTML = `<div class="ar-end"><b class="e-${b.end || 'x'}">${tx}</b>${master() ? `${b.end === 'A' && b.A.t ? `<button type="button" data-lvup>⬆ ${esc(x.nm)} sobe para o nível ${x.lv + 1}</button>` : ''}<button type="button" data-close>Fechar a batalha para todos</button>` : '<button type="button" data-hide>Voltar para a Pokédex</button>'}</div>`;
      const lu = m.querySelector('[data-lvup]'); if (lu) lu.onclick = () => levelUp(lu);
      const cl = m.querySelector('[data-close]'); if (cl) cl.onclick = () => { writeM('bat', null); writeM('bcmd', null); };
      const hd = m.querySelector('[data-hide]'); if (hd) hd.onclick = () => q('.ar-x').click();
      return;
    }
    // quem controla o lado A agora: o próprio jogador, ou o Mestre "escolhendo por ele"
    const sideA = pilot() || (master() && S.gmFor);
    const pend = S.bcmd[b.A.t] && S.bcmd[b.A.t].ts > (b.lc || 0);
    if (b.need === 'A' || b.turn === 'A') {
      if (sideA && !(pilot() && pend)) {
        if (b.need === 'A') { m.innerHTML = `<p class="ar-ask">Escolha o próximo Pokémon.</p>${teamHTML(b.A, true)}`; }
        else if (S.menu === 'fight') m.innerHTML = `<div class="ar-moves">${movesHTML(act(b.A))}</div><button type="button" class="ar-back" data-m="main">Voltar</button>`;
        else if (S.menu === 'bag') m.innerHTML = bagHTML(b, b.A.t);
        else if (S.menu === 'team') m.innerHTML = teamHTML(b.A, false);
        else if (S.menu === 'rev') m.innerHTML = `<p class="ar-ask">Usar Reviver em quem?</p>${teamHTML(b.A, false, true)}`;
        else m.innerHTML = mainHTML(act(b.A), b);
        if (master()) m.insertAdjacentHTML('beforeend', '<button type="button" class="ar-link" data-gmfor="0">Deixar o jogador escolher</button>');
      } else if (pilot()) m.innerHTML = waitHTML('Comando enviado. O Mestre está resolvendo…');
      else if (master()) m.innerHTML = waitHTML(`${pend ? 'Comando recebido…' : `Esperando ${esc(b.A.nm)} escolher no celular`}`) + '<button type="button" class="ar-link" data-gmfor="1">Escolher por ele</button>';
      else m.innerHTML = waitHTML(`Vez de ${esc(b.A.nm)}…`);
    } else {
      if (master()) {
        const x = act(b.B);
        m.innerHTML = S.menu === 'bteam' ? teamHTML(b.B, false).replace(/data-j=/g, 'data-bj=') : `<p class="ar-ask">Vez de ${esc(x.nm)} (adversário). Escolha o golpe:</p><div class="ar-moves">${movesHTML(x)}</div><div class="ar-gmrow"><button type="button" data-rand>🎲 Golpe aleatório</button>${b.kind === 'trein' && aliveIdx(b.B).length > 1 ? '<button type="button" data-m="bteam">Trocar Pokémon</button>' : ''}</div>`;
      } else m.innerHTML = waitHTML(pilot() ? `${esc(act(b.B).nm)} está se preparando…` : `Vez de ${esc(act(b.B).nm)}…`);
    }
    bindMenu(m);
  }
  function bindMenu(m) {
    const b = S.bat, sideB = master() && b.turn === 'B' && !b.need;
    m.querySelectorAll('[data-m]').forEach(x => x.onclick = () => { SFX.menu && SFX.menu(); S.menu = x.dataset.m; drawMenu(); });
    m.querySelectorAll('[data-gmfor]').forEach(x => x.onclick = () => { S.gmFor = x.dataset.gmfor === '1'; S.menu = 'main'; drawMenu(); });
    m.querySelectorAll('[data-mv]').forEach(x => x.onclick = () => send(sideB ? 'B' : 'A', { k: 'mv', mv: +x.dataset.mv }));
    m.querySelectorAll('[data-k="fuga"]').forEach(x => x.onclick = () => send('A', { k: 'fuga' }));
    m.querySelectorAll('[data-j]').forEach(x => x.onclick = () => send('A', S.menu === 'rev' ? { k: 'bag', it: 'rev', j: +x.dataset.j } : { k: 'troca', j: +x.dataset.j }));
    m.querySelectorAll('[data-bj]').forEach(x => x.onclick = () => send('B', { k: 'troca', j: +x.dataset.bj }));
    m.querySelectorAll('[data-it]').forEach(x => x.onclick = () => { const it = x.dataset.it; if (it === 'rev') { S.menu = 'rev'; drawMenu(); return; } send('A', { k: 'bag', it }); });
    const rd = m.querySelector('[data-rand]'); if (rd) rd.onclick = () => { const ks = C.knownIdx(act(b.B).n, act(b.B).lv); if (ks.length) send('B', { k: 'mv', mv: ks[Math.floor(Math.random() * ks.length)] }); };
  }

  /* ---------- enviar e resolver ---------- */
  function send(side, ac) {
    SFX.menu && SFX.menu(); S.menu = 'main';
    if (master()) return resolve(side, ac);
    if (!pilot()) return;
    const cmd = { k: ac.k, mv: ac.mv ?? -1, ts: Date.now() }; if (ac.it) cmd.it = ac.it; if (ac.j != null) cmd.j = ac.j;
    S.bcmd[C.ME()] = cmd; drawMenu(); writeO('bcmd/' + C.ME(), cmd);
  }
  let busy = false;
  async function resolve(side, ac) {
    if (busy || !S.bat) return; busy = true;
    try {
      const r = step(C, S.bat, { ...ac, side });
      if (r.err) { toast(r.err); return; }
      S.bat = r.bat; S.gmFor = false; onBat(r.bat);
      await writeM('bat', r.bat);
      for (const f of r.fx) {
        if (f.k === 'hp') await writeM(`hp/${f.t}/${f.n}`, f.v);
        if (f.k === 'bag' && C.bagOf) { const bg = C.bagOf(f.t); bg[f.it] = Math.max(0, (bg[f.it] || 0) + f.d); await C.setBag(f.t, bg).catch(() => { }); }
        if (f.k === 'cap' && C.registerCapture) await C.registerCapture(f.t, f.n, f.lv).catch(() => toast('Capturado, mas não deu para registrar. Marque na Pokédex.'));
      }
      const b = r.bat;
      if (b.st === 'fim') {
        if (b.B.live && ['cap', 'fuga', 'A'].includes(b.end)) writeM('live', null);
        if (b.A.t && C.journal && (b.end === 'A' || b.end === 'B')) C.journal(b.A.t, 'bat', b.end === 'A' ? `${act(b.A).nm} venceu ${b.kind === 'trein' ? b.B.nm : act(b.B).nm + ' (nível ' + act(b.B).lv + ')'}` : `Perdeu para ${b.kind === 'trein' ? b.B.nm : act(b.B).nm}`);
      }
    } finally { busy = false; }
  }
  function checkCmd() {
    const b = S.bat; if (!master() || !b || b.st === 'fim' || !b.A.t) return;
    const c = S.bcmd[b.A.t]; if (!c || c.ts <= (b.lc || 0) || c.ts === S.lastCmd) return;
    S.lastCmd = c.ts; writeM('bcmd/' + b.A.t, null);
    resolve('A', { k: c.k || 'mv', mv: c.mv, it: c.it, j: c.j });
  }
  async function levelUp(btn) {
    const b = S.bat, x = act(b.A), t = b.A.t, tr = C.TR()[t]; if (!tr) return;
    btn.disabled = true; tr.lvs = { ...(tr.lvs || {}), [x.n]: x.lv + 1 };
    try { await C.saveTr(t); C.journal && C.journal(t, 'bat', `${x.nm} subiu para o nível ${x.lv + 1}`); const nb = JSON.parse(JSON.stringify(b)); act(nb.A).lv++; nb.log.push({ tx: `${x.nm} subiu para o nível ${x.lv + 1}!`, t: Date.now(), fx: { k: 'lvup' }, h: [act(nb.A).hp, act(nb.B).hp], ia: nb.A.i, ib: nb.B.i }); await writeM('bat', nb); SFX.badge && SFX.badge(); C.render(); }
    catch (e) { toast('Não deu para salvar o nível.'); btn.disabled = false; }
  }

  /* ---------- painel do Mestre ---------- */
  function drawGM() {
    const g = q('.ar-gm'), b = S.bat; if (!master() || !b) { g.innerHTML = ''; return; }
    const a = act(b.A), f = act(b.B), rolls = (b.log || []).filter(l => l.fx && l.fx.roll).slice(-8).reverse();
    g.innerHTML = `<h3>Painel do Mestre</h3>
     <p class="gmturn">${b.st === 'fim' ? 'Batalha encerrada' : b.need ? `${esc(b.A.nm)} escolhe o próximo Pokémon` : `Vez de <b>${esc(act(b[b.turn]).nm)}</b>`}</p>
     ${[['A', a, b.A.nm], ['B', f, b.kind === 'trein' ? b.B.nm : 'Selvagem']].map(([k, x, who]) => `<div class="gmhp"><span><b>${esc(x.nm)}</b> <small>${esc(who)}</small></span><div class="gmctl"><button type="button" data-hp="${k}" data-d="-5">−5</button><button type="button" data-hp="${k}" data-d="-1">−1</button><input type="number" value="${x.hp}" min="0" max="${x.max}" data-hpv="${k}" aria-label="Vida de ${esc(x.nm)}"><small>/${x.max}</small><button type="button" data-hp="${k}" data-d="1">+1</button><button type="button" data-hp="${k}" data-d="5">+5</button></div></div>`).join('')}
     <form class="gmnar"><input maxlength="200" placeholder="Narrar: “Começa a chover…”" aria-label="Narrar"><button>Enviar</button></form>
     <div class="gmrow2"><label>Terreno <select data-ter>${Object.entries(TERRENOS).map(([k, v]) => `<option value="${k}" ${b.ter === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      ${b.kind === 'selv' ? `<label>Bônus de captura <input type="number" value="${b.capB ?? 3}" data-capb style="width:56px"></label>` : ''}</div>
     <div class="gmbtns">${b.st !== 'fim' ? '<button type="button" data-pass>Passar a vez</button><button type="button" data-stop>Encerrar sem vencedor</button>' : ''}<button type="button" class="danger" data-wipe>Fechar a batalha para todos</button></div>
     <h4>Rolagens</h4><ul class="gmrolls">${rolls.map(l => `<li><span>${esc(l.tx)}</span><small>${esc(l.fx.roll)}</small></li>`).join('') || '<li><small>As rolagens aparecem aqui.</small></li>'}</ul>
     <p class="gmnote">Os jogadores escolhem no próprio celular e o seu aparelho resolve. Deixe esta tela aberta durante a luta.</p>`;
    g.querySelectorAll('[data-hp]').forEach(x => x.onclick = () => { const k = x.dataset.hp, y = act(S.bat[k]); resolve(k, { k: 'hp', v: y.hp + +x.dataset.d }); });
    g.querySelectorAll('[data-hpv]').forEach(x => x.onchange = () => resolve(x.dataset.hpv, { k: 'hp', v: +x.value }));
    g.querySelector('.gmnar').onsubmit = e => { e.preventDefault(); const i = e.target.querySelector('input'); if (i.value.trim()) { resolve('A', { k: 'narra', tx: i.value.trim() }); i.value = ''; } };
    g.querySelector('[data-ter]').onchange = e => { const nb = { ...S.bat, ter: e.target.value }; S.bat = nb; root.className = root.className.replace(/ter-\w+/, 'ter-' + nb.ter); writeM('bat', nb); };
    const cb = g.querySelector('[data-capb]'); if (cb) cb.onchange = () => { const nb = { ...S.bat, capB: +cb.value || 0 }; S.bat = nb; writeM('bat', nb); };
    const ps = g.querySelector('[data-pass]'); if (ps) ps.onclick = () => resolve('A', { k: 'pass' });
    const sp = g.querySelector('[data-stop]'); if (sp) sp.onclick = () => resolve('A', { k: 'sai', tx: 'O Mestre encerrou a batalha.' });
    g.querySelector('[data-wipe]').onclick = e => { if (e.target.dataset.sure !== '1') { e.target.dataset.sure = '1'; e.target.textContent = 'Confirmar: fechar para todos'; return; } writeM('bat', null); writeM('bcmd', null); };
  }

  /* ---------- chegou uma versão nova da batalha ---------- */
  function onBat(b) {
    const old = S.bat; S.bat = b;
    if (!b) { root.hidden = true; pill.hidden = true; document.body.classList.remove('arena-on'); curId = ''; return; }
    if (b.id !== curId) { mount(b); if (!master()) { S.min = false; } }
    // fechou durante a luta: volta a aparecer no fim, para ver o resultado; fechou no fim: fica fechada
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
    if (S.bat && S.bat.st !== 'fim') return base + `<div class="lvpanel xbt arsetup"><h3 class="th">⚔️ Batalha</h3><p>Batalha em andamento: <b>${esc(act(S.bat.A).nm)}</b> × <b>${esc(act(S.bat.B).nm)}</b>.</p><button type="button" class="main" id="aropen">Abrir a tela de batalha</button></div>`;
    const liveOk = L && L.st !== 'fuga' && L.st !== 'pego';
    return base + `<div class="lvpanel xbt arsetup"><h3 class="th">⚔️ Batalha</h3>
     ${ids.length ? `<div class="row2"><div><label for="art">Treinador</label><select id="art">${ids.map(id => `<option value="${id}">${esc(TR[id].nome)}</option>`).join('')}</select></div><div><label for="arl">Primeiro Pokémon</label><select id="arl"></select></div></div>
     <label for="ark">Adversário</label><select id="ark">${liveOk ? `<option value="live">${esc(byNo(L.n).nm)} selvagem do encontro (Nv ${L.lv})</option>` : ''}<option value="selv">Pokémon selvagem…</option><option value="trein">Treinador do Mestre (até 6 Pokémon)…</option></select>
     <div id="ar_selv" class="row2"><div><label for="arn">Espécie</label><input id="arn" list="arlist" placeholder="nome ou nº"></div><div><label for="arv">Nível</label><input id="arv" type="number" min="1" max="100" value="10"></div></div>
     <div id="ar_trein"><div class="row2"><div><label for="arnm">Nome do treinador</label><input id="arnm" maxlength="30" placeholder="Ex.: Líder Brock"></div><div></div></div><label for="artm">Pokémon do treinador (um por linha ou separados por vírgula)</label><textarea id="artm" rows="3" placeholder="Geodude 12&#10;Onix 14"></textarea></div>
     <datalist id="arlist">${C.P.map(p => `<option value="${p.n} · ${esc(p.nm)}">`).join('')}</datalist>
     <label for="arter">Terreno</label><select id="arter">${Object.entries(TERRENOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
     <button type="button" class="main" id="argo">⚔️ Começar a batalha</button>
     <p class="note">A tela de batalha abre para todos. Cada jogador escolhe Lutar, Mochila, Pokémon ou Fugir no próprio celular e o seu aparelho rola os dados. Você controla o adversário.</p>` : '<p class="note">Para batalhar, o jogador precisa montar a equipe no aparelho dele (aba Treinador, com os Pokémon que já capturou).</p>'}</div>`;
  };
  C.hooks.bindCap = () => {
    prevBC(); const op = $('aropen'); if (op) op.onclick = () => { S.min = false; visible(true); };
    const go = $('argo'); if (!go) return;
    const fillLead = () => { const t = $('art').value; $('arl').innerHTML = C.teamOf(t).map((n, j) => { const x = C.mon(t, n); return `<option value="${j}" ${x.hp <= 0 ? 'disabled' : ''}>${esc(x.nm)} · Nv ${x.lv} · ${x.hp}/${x.max}</option>`; }).join(''); const f = [...$('arl').options].find(o => !o.disabled); if (f) f.selected = true; };
    const kind = () => { const k = $('ark').value; $('ar_selv').hidden = k !== 'selv'; $('ar_trein').hidden = k !== 'trein'; };
    fillLead(); kind(); $('art').onchange = fillLead; $('ark').onchange = kind;
    go.onclick = () => {
      const t = $('art').value, team = C.teamOf(t).map(n => C.mon(t, n)), i = +$('arl').value;
      if (!team[i] || team[i].hp <= 0) return toast('Escolha um Pokémon que ainda pode lutar. Leve os desmaiados ao Centro Pokémon.');
      const k = $('ark').value; let B;
      if (k === 'trein') {
        const ls = parseTeam(C.P, $('artm').value); if (!ls.length) return toast('Escreva os Pokémon do treinador, por exemplo: Geodude 12, Onix 14.');
        const nm = $('arnm').value.trim() || 'Treinador';
        B = { nm, i: 0, wild: false, team: ls.map(({ n, lv }) => { const max = C.st(byNo(n), lv).vida; return { n, lv, hp: max, max, nm: byNo(n).nm }; }) };
      } else {
        let n, lv, sh = false, live = false;
        if (k === 'live' && S.live) { n = S.live.n; lv = S.live.lv; sh = !!S.live.sh; live = true; }
        else { const v = $('arn').value.trim().toLowerCase(), num = parseInt(v, 10); const p = C.P.find(x => x.n === num) || C.P.find(x => x.nm.toLowerCase() === v.replace(/^\d+\s*·\s*/, '')) || C.P.find(x => x.nm.toLowerCase().startsWith(v)); if (!p) return toast('Escolha a espécie do Pokémon selvagem.'); n = p.n; lv = Math.max(1, Math.min(100, +$('arv').value || 10)); }
        const max = C.st(byNo(n), lv).vida; B = { nm: 'Selvagem', i: 0, wild: true, live, team: [{ n, lv, hp: max, max, nm: byNo(n).nm + ' selvagem', sh }] };
      }
      const b = newBattle(C, { kind: k === 'trein' ? 'trein' : 'selv', ter: $('arter').value, A: { t, nm: C.trainerName(t), i, team }, B });
      S.min = false; S.closed = ''; onBat(b); writeM('bcmd/' + t, null); writeM('bat', b);
    };
  };
  C.hooks.start = () => {
    prevStart && prevStart(); if (!C.FBMODE()) return;
    FB.stream('bat', v => { onBat(v && typeof v === 'object' && v.A && v.B && v.A.team ? v : null); checkCmd(); if (C.tab() === 'cap' && !document.activeElement?.closest?.('.arsetup')) C.render(); }, () => { });
    FB.stream('bcmd', v => { S.bcmd = v && typeof v === 'object' ? v : {}; checkCmd(); if (S.bat && !playing) drawMenu(); }, () => { });
    FB.stream('live', v => { S.live = v && typeof v === 'object' ? v : null; }, () => { });
  };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !root.hidden && master()) q('.ar-x').click(); });
}
