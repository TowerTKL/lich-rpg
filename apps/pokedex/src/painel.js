// Painel do Mestre, fora da Pokédex (à esquerda no computador, em cima no celular), como a equipe e a mochila
// do jogador ficam à direita. Leva para fora: "Liberando para", Treinadores, o registro (Oculto/Visto/Capturado)
// e as ferramentas só do Mestre (Onde achar, Mato, Captura, Duelo, Tipos). A Pokédex fica com os mesmos
// 8 botões do jogador. Os elementos são MOVIDOS (não copiados), então tudo continua ligado como antes.
const FERRAMENTAS = [['mato', '🌿'], ['cap', '⚔️'], ['duel', '🎲'], ['hab', '📍'], ['tipos', '🔥']];

export function installPainel(C) {
  const dex = document.querySelector('.dex'); if (!dex) return;
  const p = document.createElement('aside'); p.className = 'mpanel'; p.hidden = true; p.setAttribute('aria-label', 'Painel do Mestre');
  p.innerHTML = `<h4>🎲 Mestre</h4><div class="mp-reg"></div><h4>Ferramentas</h4><div class="mp-tools" role="group" aria-label="Ferramentas do Mestre"></div><h4>Eventos</h4><div class="mp-evs"></div><div class="mp-extra"></div>`;
  // fica direto no corpo da página (dentro da Pokédex o efeito 3D prende o painel nela)
  document.body.insertBefore(p, document.body.firstChild);

  // registro dos jogadores (Liberando para, Treinadores, Oculto/Visto/Capturado)
  const reg = document.getElementById('reg'); if (reg) p.querySelector('.mp-reg').appendChild(reg);
  // ferramentas: os botões das abas só do Mestre saem da Pokédex
  const tools = p.querySelector('.mp-tools');
  for (const [t, ic] of FERRAMENTAS) {
    const b = document.querySelector(`.keys [data-t="${t}"]`); if (!b) continue;
    b.classList.add('mp-tool'); b.insertAdjacentHTML('afterbegin', `<i aria-hidden="true">${ic}</i>`);
    tools.appendChild(b);
  }

  /* visão do grupo (direita): cada treinador, o nível e a equipe com a Vida */
  const g = document.createElement('aside'); g.className = 'mgrupo'; g.hidden = true; g.setAttribute('aria-label', 'Grupo');
  document.body.insertBefore(g, p.nextSibling);
  let sig = '';
  const drawGrupo = m => {
    const TR = C.TR(), ids = Object.keys(TR).sort((a, b) => (TR[a].nome || '').localeCompare(TR[b].nome || ''));
    const on = m && C.FBMODE() && ids.length > 0; g.hidden = !on; document.body.classList.toggle('com-grupo', on); if (!on) return;
    const sel = C.curT && C.curT();
    const html = `<h4>👥 Grupo</h4>${ids.map(t => {
      const team = C.teamOf(t).map(n => C.mon(t, n));
      return `<button type="button" class="mg-tr${t === sel ? ' on' : ''}" data-mg="${t}" title="Ver a ficha de ${C.esc(TR[t].nome)}"><span class="mg-nm"><b>${C.esc(TR[t].nome)}</b><small>Nv. ${TR[t].nv || 1}</small></span>
        <span class="mg-team">${team.map(x => `<span class="mg-p${x.hp <= 0 ? ' ko' : ''}" title="${C.esc(x.nm)} · Nv ${x.lv} · ${x.hp}/${x.max}"><img src="${C.img(x.n)}" alt="${C.esc(x.nm)}" class="${x.sh ? 'shiny' : ''}" style="${x.sh ? C.shStyle(x.n) : ''}"><i style="width:${Math.max(0, Math.min(100, x.hp / x.max * 100)).toFixed(0)}%" class="${x.hp / x.max <= .2 ? 'low' : x.hp / x.max <= .5 ? 'mid' : ''}"></i></span>`).join('') || '<small class="mg-vz">sem equipe</small>'}</span></button>`;
    }).join('')}`;
    if (html === sig) return; sig = html; g.innerHTML = html;
    g.querySelectorAll('[data-mg]').forEach(b => b.onclick = () => {
      const s = document.getElementById('tgt'); if (s) { s.value = b.dataset.mg; s.dispatchEvent(new Event('change')); }
      const k = document.querySelector('.keys [data-t=trein]'); if (k) k.click();
    });
  };

  const draw = () => {
    const m = !C.isP();
    p.hidden = !m;
    document.body.classList.toggle('com-painel', m);
    drawGrupo(m);
    const ev = p.querySelector('.mp-evs'); if (m && C.eventosHTML && ev && !(ev.contains(document.activeElement) && document.activeElement.tagName === 'SELECT')) { const h = C.eventosHTML(); if (h !== ev.dataset.h) { ev.dataset.h = h; ev.innerHTML = h; C.eventosBind(ev); } }
    // seções a mais (Mundo, Aventura, Sessão): cada módulo registra a sua em C.painelSecoes
    const ex = p.querySelector('.mp-extra');
    if (m && ex) for (const sec of C.painelSecoes || []) {
      let box = ex.querySelector(`[data-sec="${sec.id}"]`);
      if (!box) { ex.insertAdjacentHTML('beforeend', `<h4>${sec.titulo}</h4><div class="mp-sec" data-sec="${sec.id}"></div>`); box = ex.querySelector(`[data-sec="${sec.id}"]`); }
      const foco = box.contains(document.activeElement) && /^(SELECT|INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
      if (!foco) { const h = sec.html(); if (h !== box.dataset.h) { box.dataset.h = h; box.innerHTML = h; sec.bind(box); } }
    }
    // quando a aba aberta é uma ferramenta, a Pokédex mostra qual é
    p.querySelectorAll('.mp-tool').forEach(b => b.classList.toggle('on', b.dataset.t === C.tab()));
  };
  const prev = C.hooks.afterRender;
  C.hooks.afterRender = () => { prev && prev(); draw(); };
  draw(); setInterval(draw, 2000);
}
