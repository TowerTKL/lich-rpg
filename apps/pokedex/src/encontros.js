// Aventura: encontros na rota, rival recorrente, Equipe Rocket e duelo entre jogadores (com aposta).
// O Mestre comanda pelo painel da esquerda; os jogadores veem uma cena curta (/pkx/cena) e a batalha abre como sempre.
// Dados: /pkx/rival {nm, ini, enc}; /pkx/cena {ts, tit, ic, n, sh, linhas:[], para?:[t]}; /pkx/achado {ts, t, it, q}.
import { sortearEncontro, rivalEquipe, INICIAIS_RIVAL, ROCKET, rocketEquipe } from './aventura-regras.js';
import { terrainOf } from './localidade.js';
import { parseTeam } from './regras-batalha.js';
import { SFX } from './sfx.js';

export function installEncontros(C) {
  const { esc, toast, FB, byNo, img } = C;
  const S = { rival: { nm: 'Rival', ini: 7, enc: 0 }, enc: null, seen: {} };
  const isMestre = () => !C.isP() && C.FBMODE() && C.canEdit();
  const W = (p, v) => FB.write(p, v);
  const NM = () => Object.fromEntries((C.BAGITENS || []).map(([k, nm]) => [k, nm]));
  const ids = () => Object.keys(C.TR()).sort((a, b) => (C.TR()[a].nome || '').localeCompare(C.TR()[b].nome || ''));
  const nome = t => (C.TR()[t] || {}).nome || 'Treinador';
  /* nível médio das equipes do grupo */
  const nvGrupo = () => { const ls = ids().flatMap(t => C.teamOf(t).map(n => C.mon(t, n).lv)); return ls.length ? ls.reduce((a, b) => a + b, 0) / ls.length : 5; };
  const vez = (k, ts) => { if (!ts || S.seen[k] === ts) return false; let o = 0; try { o = +sessionStorage.getItem('dexCena:' + k) || 0; } catch (e) { } S.seen[k] = ts; if (o >= ts) return false; try { sessionStorage.setItem('dexCena:' + k, ts); } catch (e) { } return Date.now() - ts < 3 * 3600e3; };
  const cena = async c => { try { await W('cena', { ...c, ts: Date.now() }); } catch (e) { toast('Não deu para mostrar aos jogadores.'); } };

  /* ---------- encontro na rota ---------- */
  function sortear() {
    const L = C.curLoc && C.curLoc(), R = L && L.m >= 0 ? (C.REGS || [])[L.m] : null;
    const ter = L ? terrainOf(L.nm, L.kind) : 'grama';
    S.enc = { ...sortearEncontro({ ter, tabela: R ? R[2] : null, faixa: R ? R[1] : null, nvGrupo: nvGrupo() }), lugar: L ? L.nm : '' };
    SFX.menu && SFX.menu(); C.render();
  }
  function encHTML() {
    const e = S.enc; if (!e) return '';
    const NMs = NM(), sp = e.k === 'raro' ? C.P.find(p => p.nm === e.nm) : null;
    let corpo = `<p>${esc(e.tx)}</p>`, acoes = '';
    if (e.k === 'trein') { corpo += `<p><b>${esc(e.nm)}</b><br><small>${esc(e.tm)}</small></p>`; acoes = '<button type="button" data-en="bat">⚔️ Preparar a batalha</button>'; }
    if (e.k === 'item') { corpo += `<p><b>${e.it === 'money' ? '₽ ' + e.q : e.q + '× ' + esc(NMs[e.it] || e.it)}</b></p>`; acoes = `<select data-enpara aria-label="Quem pega">${ids().map(t => `<option value="${t}">${esc(nome(t))}</option>`).join('')}</select><button type="button" data-en="dar">🎁 Entregar</button>`; }
    if (e.k === 'raro' && sp) { corpo = `<p class="en-mon"><img src="${img(sp.n)}" alt="" class="${e.sh ? 'shiny' : ''}" style="${e.sh ? C.shStyle(sp.n) : ''}"><span>${esc(e.tx)}<br><small>Nível ${e.lv}</small></span></p>`; acoes = '<button type="button" data-en="live">⚡ Lançar para os jogadores</button>'; }
    return `<div class="en-card en-${e.k}">${corpo}<div class="en-act">${acoes}<button type="button" data-en="narra">📣 Contar aos jogadores</button><button type="button" class="mp-lnk" data-en="x">fechar</button></div></div>`;
  }
  async function encAcao(k, root) {
    const e = S.enc; if (!e) return;
    if (k === 'x') { S.enc = null; return C.render(); }
    if (k === 'narra') { await cena({ tit: e.k === 'trein' ? e.nm : 'Na rota', ic: e.k === 'trein' ? '🧢' : e.k === 'item' ? '✨' : e.k === 'raro' ? '🌿' : '🍃', ...(e.k === 'raro' ? { n: (C.P.find(p => p.nm === e.nm) || {}).n, sh: e.sh ? 1 : 0 } : {}), linhas: [e.tx] }); return toast('📣 Os jogadores viram.'); }
    if (k === 'bat') { C.arenaPreset && C.arenaPreset(e.nm, e.tm); return; }
    if (k === 'live') {
      const sp = C.P.find(p => p.nm === e.nm); if (!sp) return;
      try { await W('live', { id: Date.now(), n: sp.n, lv: e.lv, sh: e.sh ? 1 : 0, loc: e.lugar || 'Rota', st: 'aparece', t: Date.now() }); toast('⚡ Encontro lançado. A captura fica na aba Captura.'); S.enc = null; C.render(); } catch (x) { toast('Não deu para lançar.'); }
      return;
    }
    if (k === 'dar') {
      const t = root.querySelector('[data-enpara]').value; if (!C.TR()[t] || !C.bagOf) return;
      const b = { ...C.bagOf(t) }; b[e.it] = (b[e.it] || 0) + e.q;
      try { await C.setBag(t, b); } catch (x) { return toast('Não deu para entregar.'); }
      const tx = e.it === 'money' ? `₽ ${e.q}` : `${e.q}× ${NM()[e.it] || e.it}`;
      C.journal && C.journal(t, 'est', `Achou ${tx} na rota`);
      await W('achado', { ts: Date.now(), t, it: e.it, q: e.q }).catch(() => { });
      toast(`🎁 ${nome(t)} pegou ${tx}.`); S.enc = null; C.render();
    }
  }

  /* ---------- rival ---------- */
  async function rival() {
    const r = { ...S.rival, enc: (S.rival.enc | 0) + 1 }, tm = rivalEquipe(r.ini, r.enc, nvGrupo()), lead = parseTeam(C.P, tm).slice(-1)[0];
    S.rival = r; await W('rival', r).catch(() => { });
    const falas = r.enc === 1 ? [`Ei! Sou ${r.nm}. Vamos ver quem treinou melhor desde que saímos de casa!`] : r.enc < 4 ? [`Vocês de novo? Fiquei mais forte desde a última vez.`, `Desta vez não vou pegar leve!`] : [`Eu sabia que a gente ia se cruzar.`, `Quero ver se vocês aguentam a minha equipe completa!`];
    await cena({ tit: r.nm, ic: '😤', n: lead ? lead.n : r.ini, linhas: falas, cls: 'rival' });
    C.arenaPreset && C.arenaPreset(r.nm, tm);
    toast(`😤 ${r.nm} apareceu (encontro nº ${r.enc}).`);
  }
  /* ---------- Equipe Rocket ---------- */
  async function rocket(tipo) {
    const R = ROCKET[tipo] || ROCKET.recruta, tm = rocketEquipe(tipo, nvGrupo());
    const alvos = ids().flatMap(t => C.teamOf(t).map(n => [t, n])), alvo = alvos[Math.floor(Math.random() * alvos.length)];
    const linhas = [...R.fala]; if (alvo) linhas.push(`Os olhos ${tipo === 'dupla' ? 'deles' : 'dele'} estão no ${C.mon(alvo[0], alvo[1]).nm} de ${nome(alvo[0])}!`);
    await cena({ tit: R.nm, ic: '🚀', linhas, cls: 'rocket', ...(alvo ? { n: alvo[1] } : {}) });
    C.arenaPreset && C.arenaPreset(R.nm, tm);
    toast('🚀 A Equipe Rocket apareceu!');
  }
  /* ---------- duelo entre jogadores ---------- */
  async function duelo(root) {
    const a = root.querySelector('[data-dua]').value, b = root.querySelector('[data-dub]').value, ap = Math.max(0, Math.round(+root.querySelector('[data-duap]').value || 0));
    if (!a || !b || a === b) return toast('Escolha dois treinadores diferentes.');
    for (const t of [a, b]) {
      if (!C.teamOf(t).some(n => C.mon(t, n).hp > 0)) return toast(`${nome(t)} não tem Pokémon que possa lutar.`);
      if (ap && (C.bagOf(t).money || 0) < ap) return toast(`${nome(t)} não tem ₽ ${ap} para apostar.`);
    }
    if (!C.duelo) return toast('A tela de batalha não está pronta.');
    C.duelo(a, b, ap);   // a própria batalha anuncia o desafio (uma cena aqui ficaria por cima dela)
    toast(`🤝 Duelo: ${nome(a)} contra ${nome(b)}${ap ? ` valendo ₽ ${ap}` : ''}.`);
  }

  /* ---------- painel do Mestre: seção Aventura ---------- */
  (C.painelSecoes = C.painelSecoes || []).push({
    id: 'aventura', titulo: '🧭 Aventura',
    html: () => {
      if (!C.FBMODE()) return '<p class="mp-note">Conecte o Firebase para usar.</p>';
      const r = S.rival, tr = ids();
      return `<button type="button" class="mp-ev" data-av="enc">🎲 Encontro na rota</button>${encHTML()}
        <details class="mp-det"><summary>😤 Rival <small>${esc(r.nm)} · ${r.enc | 0} encontros</small></summary>
          <label>Nome<input data-rv="nm" value="${esc(r.nm)}" maxlength="20"></label>
          <label>Inicial<select data-rv="ini">${INICIAIS_RIVAL.map(([n, nm]) => `<option value="${n}" ${+r.ini === n ? 'selected' : ''}>${esc(nm)}</option>`).join('')}</select></label>
          <p class="mp-note">Próxima equipe: ${esc(rivalEquipe(+r.ini, (r.enc | 0) + 1, nvGrupo()))}</p>
          <button type="button" data-av="rival">😤 O rival aparece!</button>${r.enc ? '<button type="button" class="mp-lnk" data-av="rv0">recomeçar a contagem</button>' : ''}</details>
        <details class="mp-det"><summary>🚀 Equipe Rocket</summary>
          <select data-rk aria-label="Quem aparece">${Object.entries(ROCKET).map(([k, x]) => `<option value="${k}">${esc(x.nm)}</option>`).join('')}</select>
          <button type="button" data-av="rocket">🚀 A Equipe Rocket ataca!</button></details>
        ${tr.length >= 2 ? `<details class="mp-det"><summary>🤝 Duelo entre jogadores</summary>
          <label>Desafiante<select data-dua>${tr.map((t, i) => `<option value="${t}" ${i === 0 ? 'selected' : ''}>${esc(nome(t))}</option>`).join('')}</select></label>
          <label>Contra<select data-dub>${tr.map((t, i) => `<option value="${t}" ${i === 1 ? 'selected' : ''}>${esc(nome(t))}</option>`).join('')}</select></label>
          <label>Aposta (₽)<input type="number" min="0" step="50" value="0" data-duap></label>
          <button type="button" data-av="duelo">🤝 Começar o duelo</button></details>` : ''}`;
    },
    bind: root => {
      root.querySelectorAll('[data-av]').forEach(b => b.onclick = async () => {
        const k = b.dataset.av;
        if (k === 'enc') return sortear();
        if (k === 'rival') { b.disabled = true; await rival(); return; }
        if (k === 'rv0') { S.rival = { ...S.rival, enc: 0 }; await W('rival', S.rival).catch(() => { }); return C.render(); }
        if (k === 'rocket') { b.disabled = true; await rocket(root.querySelector('[data-rk]').value); return; }
        if (k === 'duelo') return duelo(root);
      });
      root.querySelectorAll('[data-en]').forEach(b => b.onclick = () => encAcao(b.dataset.en, root));
      root.querySelectorAll('[data-rv]').forEach(x => x.onchange = async () => { const v = x.dataset.rv === 'ini' ? +x.value : (x.value.trim().slice(0, 20) || 'Rival'); S.rival = { ...S.rival, [x.dataset.rv]: v }; await W('rival', S.rival).catch(() => { }); C.render(); });
      root.querySelectorAll('details.mp-det').forEach(d => { d.open = !!(S.abre || {})[d.querySelector('summary').textContent.slice(0, 6)]; d.ontoggle = () => { S.abre = { ...(S.abre || {}), [d.querySelector('summary').textContent.slice(0, 6)]: d.open }; }; });
    },
  });

  /* ---------- cenas para os jogadores ---------- */
  const ov = document.createElement('div'); ov.className = 'ev-ov'; ov.hidden = true; ov.setAttribute('role', 'dialog'); document.body.appendChild(ov);
  async function mostrar(c) {
    if (!c || !C.isP() || !vez('cena', c.ts)) return;
    if (c.para && !c.para.includes(C.ME())) return;
    const linhas = (Array.isArray(c.linhas) ? c.linhas : []).map(String).slice(0, 4);
    const sp = c.n ? byNo(+c.n) : null;
    ov.innerHTML = `<div class="ev-box cena ${esc(c.cls || '')}"><div class="ev-top">${esc(c.ic || '')} ${esc(c.tit || '')}</div>${sp ? `<img class="cena-mon ${c.sh ? 'shiny' : ''}" style="${c.sh ? C.shStyle(sp.n) : ''}" src="${img(sp.n)}" alt="${esc(sp.nm)}">` : ''}<div class="cena-tx">${linhas.map(l => `<p>${esc(l)}</p>`).join('')}</div><div class="ev-act"><button type="button" data-x>OK</button></div></div>`;
    ov.hidden = false; ov.className = 'ev-ov in'; SFX.ping && SFX.ping();
    const bt = ov.querySelector('[data-x]'); bt.onclick = () => { ov.hidden = true; }; bt.focus();
  }
  function achado(a) {
    if (!a || !C.isP() || a.t !== C.ME() || !vez('achado', a.ts)) return;
    const tx = a.it === 'money' ? `₽ ${a.q}` : `${a.q}× ${NM()[a.it] || a.it}`;
    ov.innerHTML = `<div class="ev-box ins"><div class="ins-badge">🎁</div><h3>Você achou ${esc(tx)}!</h3><p class="ev-hi">Já está na sua mochila.</p><div class="ev-act"><button type="button" data-x>Oba!</button></div></div>`;
    ov.hidden = false; ov.className = 'ev-ov in'; SFX.caught && SFX.caught();
    ov.querySelector('[data-x]').onclick = () => { ov.hidden = true; };
  }

  const prevStart = C.hooks.start;
  C.hooks.start = () => {
    prevStart && prevStart(); if (!C.FBMODE()) return;
    const obj = v => (v && typeof v === 'object' ? v : null);
    FB.stream('rival', v => { const r = obj(v); if (r) S.rival = { nm: String(r.nm || 'Rival').slice(0, 20), ini: INICIAIS_RIVAL.some(x => x[0] === +r.ini) ? +r.ini : 7, enc: Math.max(0, +r.enc | 0) }; }, () => { });
    FB.stream('cena', v => mostrar(obj(v)), () => { });
    FB.stream('achado', v => achado(obj(v)), () => { });
  };
}
