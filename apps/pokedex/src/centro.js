// "Minha equipe" sempre à vista para o jogador (quem está sem Vida aparece na hora) e o Centro Pokémon:
// o jogador pede pelo celular (/pkx/bcmd/<treinador> com k:'centro'), o Mestre cura e todos os
// aparelhos daquele treinador veem a cena da cura (/pkx/centro = {ts, ids:[...]|'todos'}).
import { SFX } from './sfx.js';

export function installCentro(C) {
  const { $, esc, img, toast, FB } = C;
  const S = { bcmd: {}, centro: null, seen: 0, asked: {} };
  try { S.seen = +(sessionStorage.getItem('dexCentroSeen') || 0); } catch (e) { }
  const master = () => C.canEdit() && !C.isP();
  const tname = t => (C.TR()[t] || {}).nome || '?';

  /* ---------- faixa "Minha equipe" (jogador) ---------- */
  const bar = document.createElement('div'); bar.className = 'myteam'; bar.hidden = true; bar.setAttribute('aria-label', 'Minha equipe');
  const top = document.querySelector('.topbar'); (top ? top.after(bar) : document.body.prepend(bar));
  function drawBar() {
    const me = C.ME();
    const tinha = document.body.classList.contains('tem-equipe');
    const mostra = C.FBMODE() && C.isP() && me && C.TR()[me];
    document.body.classList.toggle('tem-equipe', !!mostra); if (tinha !== !!mostra) setTimeout(() => dispatchEvent(new Event('resize')), 30);
    if (!mostra) { bar.hidden = true; return; }
    const team = C.teamOf(me).map(n => C.mon(me, n)).filter(Boolean);
    if (!team.length) { bar.hidden = false; bar.innerHTML = '<span class="mt-t">Minha equipe</span><span class="mt-empty">Monte a sua equipe na aba Treinador.</span>'; return; }
    const ko = team.filter(x => x.hp <= 0), low = team.filter(x => x.hp > 0 && x.hp / x.max <= .25), pend = S.bcmd[me] && S.bcmd[me].k === 'centro';
    bar.hidden = false;
    bar.className = 'myteam' + (ko.length ? ' alert' : '');
    bar.innerHTML = `<span class="mt-t">Minha equipe</span><div class="mt-list">${team.map(x => { const pc = Math.round(x.hp / x.max * 100); return `<div class="mt-m ${x.hp <= 0 ? 'ko' : ''}" title="${esc(x.nm)}: ${x.hp}/${x.max} de Vida"><img src="${img(x.n)}" alt="" class="${x.sh ? 'shiny' : ''}" style="${x.sh ? C.shStyle(x.n) : ''}"><span class="mt-n">${x.sh ? '✦ ' : ''}${esc(x.nm)}</span><span class="mt-b"><i style="width:${pc}%" class="${pc <= 20 ? 'r' : pc <= 50 ? 'y' : ''}"></i></span><span class="mt-v">${x.hp <= 0 ? '✖ Sem Vida' : x.hp + '/' + x.max}</span></div>`; }).join('')}</div>
      ${ko.length || low.length ? `<div class="mt-warn"><span>${ko.length ? `⚠️ ${ko.map(x => esc(x.nm)).join(', ')} ${ko.length > 1 ? 'estão' : 'está'} sem Vida e não ${ko.length > 1 ? 'podem' : 'pode'} lutar.` : `⚠️ ${low.map(x => esc(x.nm)).join(', ')} com pouca Vida.`}</span>${pend ? '<span class="mt-ok">Pedido enviado. Aguarde o Mestre…</span>' : '<button type="button" class="mt-ask">🏥 Pedir o Centro Pokémon</button>'}</div>` : ''}`;
    const ask = bar.querySelector('.mt-ask');
    if (ask) ask.onclick = async () => { ask.disabled = true; const c = { k: 'centro', mv: -1, ts: Date.now() }; S.bcmd[me] = c; drawBar(); try { await FB.writeOpen('bcmd/' + me, c); } catch (e) { toast('Não deu para pedir agora. Confira a internet.'); } };
  }
  const later = () => setTimeout(drawBar, 30);

  /* ---------- Centro Pokémon: curar ---------- */
  C.centro = async ids => {
    const all = ids === 'todos', list = all ? Object.keys(C.TR()) : [].concat(ids);
    try {
      if (all) await FB.write('hp', null); else for (const t of list) await FB.write('hp/' + t, null);
      for (const t of list) if (S.bcmd[t] && S.bcmd[t].k === 'centro') await FB.write('bcmd/' + t, null);
      await FB.write('centro', { ts: Date.now(), ids: all ? 'todos' : list });
      for (const t of list) C.journal && C.journal(t, 'cen', 'Foi ao Centro Pokémon e curou a equipe');
      SFX.heal && SFX.heal(); toast(all ? 'Centro Pokémon: todos curados!' : `Centro Pokémon: equipe de ${list.map(tname).join(', ')} curada!`);
    } catch (e) { toast('Não deu para curar agora. Confira a conta do Mestre (🔑).'); }
  };

  /* ---------- pedido chegando no aparelho do Mestre ---------- */
  const req = document.createElement('div'); req.className = 'cen-req'; req.hidden = true; req.setAttribute('role', 'status'); document.body.appendChild(req);
  function drawReq() {
    if (!master()) { req.hidden = true; return; }
    const ts = Object.entries(S.bcmd).filter(([t, c]) => c && c.k === 'centro' && C.TR()[t]).map(([t]) => t);
    if (!ts.length) { req.hidden = true; return; }
    for (const t of ts) if (!S.asked[t]) { S.asked[t] = 1; SFX.ping && SFX.ping(); }
    req.hidden = false;
    req.innerHTML = `<b>🏥 Pedidos de Centro Pokémon</b>${ts.map(t => `<div class="cr"><span>${esc(tname(t))}</span><button type="button" data-cure="${t}">Curar a equipe</button><button type="button" class="cr-no" data-no="${t}">Agora não</button></div>`).join('')}`;
    req.querySelectorAll('[data-cure]').forEach(b => b.onclick = () => { b.disabled = true; C.centro(b.dataset.cure); });
    req.querySelectorAll('[data-no]').forEach(b => b.onclick = () => { FB.write('bcmd/' + b.dataset.no, null).catch(() => { }); });
  }

  /* ---------- a cena da cura (todos os aparelhos daquele treinador) ---------- */
  const ov = document.createElement('div'); ov.className = 'cen-ov'; ov.hidden = true; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Centro Pokémon'); document.body.appendChild(ov);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function scene(v) {
    if (!v || !v.ts || v.ts <= S.seen || Date.now() - v.ts > 60000) return;
    const me = C.isP() ? C.ME() : null;
    if (!me || !(v.ids === 'todos' || (Array.isArray(v.ids) ? v.ids : Object.values(v.ids || {})).includes(me))) return;
    S.seen = v.ts; try { sessionStorage.setItem('dexCentroSeen', v.ts); } catch (e) { }
    const team = C.teamOf(me), nb = Math.max(1, Math.min(6, team.length));
    ov.innerHTML = `<div class="cen-box"><div class="cen-room"><div class="cen-sign">✚ Centro Pokémon</div><div class="cen-counter"></div>
      <div class="cen-machine"><div class="cen-slots">${Array.from({ length: 6 }, (_, i) => `<i class="${i < nb ? 'use' : ''}"></i>`).join('')}</div><div class="cen-screen"></div></div></div>
      <p class="cen-tx"></p><button type="button" class="cen-close" hidden>Obrigado!</button></div>`;
    ov.hidden = false; const tx = ov.querySelector('.cen-tx'), say = async t => { tx.textContent = ''; for (let k = 0; k < t.length; k++) { tx.textContent = t.slice(0, k + 1); if (k % 2 === 0) await wait(18); } };
    await say('Olá! Bem-vindo ao Centro Pokémon. Pode deixar os seus Pokémon com a gente.');
    await wait(500);
    const slots = ov.querySelectorAll('.cen-slots i.use');
    for (const s of slots) { s.classList.add('on'); SFX.ping && SFX.ping(); await wait(330); }
    ov.querySelector('.cen-machine').classList.add('heal'); SFX.centro && SFX.centro(); await say('Cuidando de todos…'); await wait(1500);
    ov.querySelector('.cen-machine').classList.remove('heal'); slots.forEach(s => s.classList.add('done'));
    await say('Prontinho! A sua equipe está com a Vida cheia. Boa jornada!');
    const cl = ov.querySelector('.cen-close'); cl.hidden = false; cl.focus(); cl.onclick = () => { ov.hidden = true; };
    setTimeout(() => { ov.hidden = true; }, 12000);
  }

  /* ---------- botão por treinador na aba Treinador (Mestre) ---------- */
  const prevTE = C.hooks.trainerExtra, prevBT = C.hooks.bindTrainer;
  C.hooks.trainerExtra = (id, edit) => {
    const base = prevTE(id, edit); if (!C.FBMODE() || C.isP() || !edit) return base;
    const ko = C.teamOf(id).map(n => C.mon(id, n)).filter(x => x.hp < x.max);
    return `<div class="xtr"><button type="button" class="go" data-centro="${id}">🏥 Levar ${esc(tname(id))} ao Centro Pokémon${ko.length ? ` (${ko.length} ferido${ko.length > 1 ? 's' : ''})` : ''}</button></div>` + base;
  };
  C.hooks.bindTrainer = t => { prevBT(t); document.querySelectorAll('[data-centro]').forEach(b => b.onclick = () => { b.disabled = true; C.centro(b.dataset.centro); }); };

  /* ---------- assinaturas ---------- */
  const prevStart = C.hooks.start;
  C.hooks.start = () => {
    prevStart && prevStart(); if (!C.FBMODE()) return;
    FB.stream('bcmd', v => { S.bcmd = v && typeof v === 'object' ? v : {}; drawReq(); later(); }, () => { });
    FB.stream('centro', v => { S.centro = v; scene(v); }, () => { });
    for (const p of ['hp', 'eqp', 'trainers', 'nick']) FB.stream(p, later, () => { });
  };
  const prevRender = C.hooks.afterRender;
  C.hooks.afterRender = () => { prevRender && prevRender(); drawBar(); drawReq(); };
}
