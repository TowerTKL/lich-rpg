// Nível do treinador, missões e prêmios (funções puras, testadas em testes/missoes.test.js).
// O treinador ganha XP de treinador cumprindo missões. Do nível N para o N+1 são precisos 100 × N pontos.
// Ao subir, ele recebe o prêmio do nível novo (itens e Poké Bolas variadas) direto na mochila.

export const NV_MAX = 50;
export const txpPara = nv => 100 * Math.max(1, nv);
/* XP total que leva até o começo do nível nv */
export const txpBase = nv => { let s = 0; for (let i = 1; i < Math.max(1, Math.min(NV_MAX, nv)); i++) s += txpPara(i); return s; };
/* nível e progresso a partir da XP total */
export function nivelDe(txp) {
  let nv = 1, x = Math.max(0, Math.round(+txp || 0));
  while (nv < NV_MAX && x >= txpPara(nv)) { x -= txpPara(nv); nv++; }
  return { nv, falta: nv >= NV_MAX ? 0 : txpPara(nv) - x, dentro: x, precisa: txpPara(nv) };
}

export const TIERS = { facil: 'Fácil', media: 'Média', dificil: 'Difícil', lendaria: 'Lendária' };

/* missões que a Pokédex confere sozinha. ctx: { caps:[nº], ins:nº de insígnias, team:nº, lvMax, shiny:nº, evoluidos:nº } */
const temTodos = (caps, ns) => ns.every(n => caps.includes(n));
export const MISSOES = [
  { id: 'cap1', tier: 'facil', xp: 50, tx: 'Capturar o primeiro Pokémon', prog: c => [Math.min(1, c.caps.length), 1] },
  { id: 'eq3', tier: 'facil', xp: 50, tx: 'Ter 3 Pokémon na equipe', prog: c => [Math.min(3, c.team), 3] },
  { id: 'cap5', tier: 'facil', xp: 100, tx: 'Capturar 5 espécies diferentes', prog: c => [Math.min(5, c.caps.length), 5] },
  { id: 'eq6', tier: 'facil', xp: 100, tx: 'Montar uma equipe completa (6)', prog: c => [Math.min(6, c.team), 6] },
  { id: 'ins1', tier: 'media', xp: 200, tx: 'Ganhar a primeira insígnia', prog: c => [Math.min(1, c.ins), 1] },
  { id: 'cap15', tier: 'media', xp: 200, tx: 'Capturar 15 espécies diferentes', prog: c => [Math.min(15, c.caps.length), 15] },
  { id: 'lv20', tier: 'media', xp: 150, tx: 'Levar um Pokémon ao nível 20', prog: c => [Math.min(20, c.lvMax), 20] },
  { id: 'evo1', tier: 'media', xp: 150, tx: 'Ter um Pokémon evoluído', prog: c => [Math.min(1, c.evoluidos), 1] },
  { id: 'ins4', tier: 'dificil', xp: 400, tx: 'Ganhar 4 insígnias', prog: c => [Math.min(4, c.ins), 4] },
  { id: 'cap40', tier: 'dificil', xp: 400, tx: 'Capturar 40 espécies diferentes', prog: c => [Math.min(40, c.caps.length), 40] },
  { id: 'lv40', tier: 'dificil', xp: 300, tx: 'Levar um Pokémon ao nível 40', prog: c => [Math.min(40, c.lvMax), 40] },
  { id: 'shiny1', tier: 'dificil', xp: 300, tx: 'Capturar um Pokémon shiny', prog: c => [Math.min(1, c.shiny), 1] },
  { id: 'ins8', tier: 'lendaria', xp: 800, tx: 'Ganhar as 8 insígnias de Kanto', prog: c => [Math.min(8, c.ins), 8] },
  { id: 'aves', tier: 'lendaria', xp: 1000, tx: 'Capturar Articuno, Zapdos e Moltres', prog: c => [[144, 145, 146].filter(n => c.caps.includes(n)).length, 3] },
  { id: 'mewtwo', tier: 'lendaria', xp: 1200, tx: 'Capturar Mewtwo', prog: c => [temTodos(c.caps, [150]) ? 1 : 0, 1] },
  { id: 'mew', tier: 'lendaria', xp: 1500, tx: 'Capturar Mew', prog: c => [temTodos(c.caps, [151]) ? 1 : 0, 1] },
  { id: 'cap100', tier: 'lendaria', xp: 800, tx: 'Capturar 100 espécies diferentes', prog: c => [Math.min(100, c.caps.length), 100] },
  { id: 'dex151', tier: 'lendaria', xp: 3000, tx: 'Completar a Pokédex de Kanto (151)', prog: c => [Math.min(151, c.caps.length), 151] },
];
export const cumprida = (m, c) => { const [a, b] = m.prog(c); return a >= b; };

/* prêmio ao chegar em cada nível (chaves da mochila: pb gb ub mb pot spot hpot rev money) */
const P = (o) => o;
export const PREMIOS = {
  2: P({ pb: 5, pot: 2 }), 3: P({ gb: 3, pot: 2 }), 4: P({ pb: 5, spot: 2, money: 500 }), 5: P({ gb: 5, rev: 1 }),
  6: P({ ub: 2, spot: 2 }), 7: P({ gb: 5, money: 1000 }), 8: P({ ub: 3, rev: 1 }), 9: P({ hpot: 2, money: 1500 }),
  10: P({ ub: 5, rev: 2, money: 2000 }), 12: P({ ub: 5, hpot: 3 }), 15: P({ mb: 1, rev: 3 }), 18: P({ ub: 10, money: 5000 }),
  20: P({ mb: 1, hpot: 5, rev: 3 }), 25: P({ ub: 15, money: 10000 }), 30: P({ mb: 2, rev: 5 }),
};
export const premioDe = nv => PREMIOS[nv] || (nv > 1 ? { pb: 3, money: 200 * nv } : {});
/* soma os prêmios de todos os níveis de (de, para] */
export function premiosEntre(de, para) {
  const tot = {};
  for (let nv = de + 1; nv <= para; nv++) for (const [k, v] of Object.entries(premioDe(nv))) tot[k] = (tot[k] || 0) + v;
  return tot;
}
