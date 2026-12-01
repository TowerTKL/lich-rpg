// Painel do Mestre, fora da Pokédex (à esquerda no computador, em cima no celular), como a equipe e a mochila
// do jogador ficam à direita. Leva para fora: "Liberando para", Treinadores, o registro (Oculto/Visto/Capturado)
// e as ferramentas só do Mestre (Onde achar, Mato, Captura, Duelo, Tipos). A Pokédex fica com os mesmos
// 8 botões do jogador. Os elementos são MOVIDOS (não copiados), então tudo continua ligado como antes.
const FERRAMENTAS = [['mato', '🌿'], ['cap', '⚔️'], ['duel', '🎲'], ['hab', '📍'], ['tipos', '🔥']];

export function installPainel(C) {
  const dex = document.querySelector('.dex'); if (!dex) return;
  const p = document.createElement('aside'); p.className = 'mpanel'; p.hidden = true; p.setAttribute('aria-label', 'Painel do Mestre');
  p.innerHTML = `<h4>🎲 Mestre</h4><div class="mp-reg"></div><h4>Ferramentas</h4><div class="mp-tools" role="group" aria-label="Ferramentas do Mestre"></div>`;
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

  const draw = () => {
    const m = !C.isP();
    p.hidden = !m;
    document.body.classList.toggle('com-painel', m);
    // quando a aba aberta é uma ferramenta, a Pokédex mostra qual é
    p.querySelectorAll('.mp-tool').forEach(b => b.classList.toggle('on', b.dataset.t === C.tab()));
  };
  const prev = C.hooks.afterRender;
  C.hooks.afterRender = () => { prev && prev(); draw(); };
  draw(); setInterval(draw, 2000);
}
