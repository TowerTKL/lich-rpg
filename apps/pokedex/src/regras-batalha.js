// Regras da batalha de RPG (sem tela, dá para testar).
// A batalha mora em /pkx/bat e só o aparelho do Mestre grava nela. Cada jogador manda o comando em
// /pkx/bcmd/<treinador> ({k, mv, it, j, ts}) e o Mestre resolve com step().
//
// Vários jogadores podem lutar juntos (até 4) contra um Pokémon selvagem, um treinador ou um BOSS.
// bat = { id, st:'on'|'fim', kind:'selv'|'trein'|'boss', ter, round, ord:['p0','B','p1',...], k, turn, need:['p1'],
//         end:null|'P'|'B'|'cap'|'fuga', sf:{P:{ref,tl,nev}, B:{...}} (barreiras do lado, até a rodada indicada),
//         P:[{t, nm, i, team:[{n,lv,hp,max,nm, ...estado}]}],  B:{nm, i, team, wild, boss, acts, live},
//         log:[{tx, t, fx?, h:{B, P:[...]}, ia:[...], ib}], lc, capB }
// Estado de cada Pokémon durante a luta: s (queimado qm, congelado cg, paralisado pa, envenenado ev), sn (sono),
// cf (confusão), pr (preso), fl (hesitou), rc (recarregar), car (golpe carregando), dig (escondido), lk (golpe travado),
// fur (Fúria), dis (golpe bloqueado), seed (Semente Sanguessuga), sub (boneco), tf (Transformação), ty (tipo trocado),
// lp (último dano físico recebido), ult (último golpe), m (bônus: dF dE dmg cd cdE hit eva agi c19 pri).

export const BALLS = { pb: ['Poké Bola', 0], gb: ['Great Ball', 3], ub: ['Ultra Ball', 6], mb: ['Master Ball', 99] };
export const POTIONS = { pot: ['Poção', 20], spot: ['Super Poção', 50], hpot: ['Hiper Poção', 200], rev: ['Reviver', 0] };
export const BOSS_DC = 5; // capturar um BOSS é mais difícil
export const STATUS = { qm: ['QUE', 'queimado'], cg: ['CON', 'congelado'], pa: ['PAR', 'paralisado'], ev: ['ENV', 'envenenado'] };

/* O que cada texto de golpe da Pokédex faz na batalha. Todo texto que existe nos dados tem uma regra aqui
   (o teste de unidade confere). Campos: c19 crítico com 19 · hits [mín,máx] · st+sv+dc status com teste ·
   self/tgt bônus · sono, cf, pr, fl · fix dano fixo · e casos especiais em `k`. */
export const EFEITOS = {
  '': {},
  'Crítico com 19 ou 20.': { c19: 1 },
  'Acerta 2 a 5 vezes (role 1d4+1).': { hits: [2, 5] },
  'Ganha moedas ao fim da luta (nível × 2).': { k: 'pay' },
  'Vigor CD 13 ou Queimado.': { st: 'qm', sv: 'VIG', dc: 13 },
  'Vigor CD 13 ou Congelado.': { st: 'cg', sv: 'VIG', dc: 13 },
  'Vigor CD 13 ou Paralisado.': { st: 'pa', sv: 'VIG', dc: 13 },
  'Golpe de nocaute: acerta só com 20 natural e derruba o alvo.': { k: 'ohko' },
  '+2 de dano nos ataques físicos até o fim da luta.': { self: { dF: 2 } },
  'Expulsa o Pokémon selvagem da luta (o encontro termina).': { k: 'roar' },
  'Prende o alvo por 1d4 rodadas (ele não age).': { pr: 4 },
  'Vontade CD 12 ou o alvo hesita e perde a ação.': { fl: 1, sv: 'INT', dc: 12 },
  'Acerta 2 vezes.': { hits: [2, 2] },
  'Se errar, o usuário leva 1d6 de dano.': { crash: 6 },
  'Alvo: −2 nos acertos (acumula até −6).': { tgt: { hit: -2 }, cap: { hit: -6 } },
  'Vigor CD 12 ou Paralisado.': { st: 'pa', sv: 'VIG', dc: 12 },
  'O usuário leva 1/4 do dano causado.': { recoil: 4 },
  'Ataca 2 a 3 rodadas seguidas e fica confuso.': { k: 'thrash' },
  'Alvo: −1 na CD até o fim da luta (acumula).': { tgt: { cd: -1 } },
  'Vigor CD 12 ou Envenenado.': { st: 'ev', sv: 'VIG', dc: 12 },
  'Acerta 2 vezes; Vigor CD 11 ou Envenenado.': { hits: [2, 2], st: 'ev', sv: 'VIG', dc: 11 },
  'Alvo: −2 de dano até o fim da luta.': { tgt: { dmg: -2 } },
  'Vontade CD 12 ou o alvo dorme 1d4 rodadas.': { sono: 4, sv: 'INT', dc: 12 },
  'Vontade CD 12 ou o alvo fica confuso 1d4 rodadas.': { cf: 4, sv: 'INT', dc: 12 },
  'Dano fixo de 6.': { fix: 6 },
  'Um golpe do alvo fica bloqueado por 1d4 rodadas.': { k: 'disable' },
  'Alvo: −1 na CD até o fim da luta.': { tgt: { cd: -1 } },
  'O grupo fica imune a reduções de atributo por 5 rodadas.': { k: 'mist' },
  'Vontade CD 13 ou confuso 1 rodada.': { cf: 1, sv: 'INT', dc: 13 },
  'Alvo: −1 de dano até o fim da luta.': { tgt: { dmg: -1 } },
  'O usuário perde a próxima ação.': { k: 'recharge' },
  'Devolve em dobro o último dano físico recebido.': { k: 'counter' },
  'Dano igual ao nível ÷ 3.': { fix: 'lv3' },
  'Cura metade do dano causado.': { drain: 2 },
  'Drena 1d4 de Vida do alvo a cada rodada e cura quem usou.': { k: 'seed' },
  '+2 nos golpes especiais até o fim da luta.': { self: { dE: 2 } },
  'Carrega 1 rodada e ataca na seguinte.': { k: 'charge' },
  'Vigor CD 12 ou o alvo fica Envenenado.': { st: 'ev', sv: 'VIG', dc: 12 },
  'Vigor CD 12 ou o alvo fica Paralisado (−4 AGI, 25% de perder a ação).': { st: 'pa', sv: 'VIG', dc: 12 },
  'Vigor CD 13 ou o alvo dorme 1d4 rodadas.': { sono: 4, sv: 'VIG', dc: 13 },
  'Alvo: −2 em Agilidade até o fim da luta.': { tgt: { agi: -2 } },
  'Dano fixo de 12.': { fix: 12 },
  'Paralisa o alvo (−4 AGI, 25% de perder a ação). Não afeta Terra.': { st: 'pa', not: 'Terra' },
  'Some na 1ª rodada e ataca na 2ª.': { k: 'charge', dig: 1 },
  'Alvo: −1 na defesa especial.': { tgt: { cdE: -1 } },
  'Vontade CD 13 ou o alvo dorme 1d4 rodadas.': { sono: 4, sv: 'INT', dc: 13 },
  '+1 de dano físico até o fim da luta (acumula).': { self: { dF: 1 } },
  '+4 em Agilidade até o fim da luta.': { self: { agi: 4 } },
  'Sempre age primeiro na rodada.': { k: 'prio' },
  'Fica preso a este golpe; +1 de dano cada vez que for atingido.': { k: 'rage' },
  'Foge de qualquer luta contra selvagem.': { k: 'teleport' },
  'Alvo: −2 na CD até o fim da luta.': { tgt: { cd: -2 } },
  'Ataques contra ele têm −2 (acumula até −6).': { self: { eva: 2 }, cap: { eva: 6 } },
  'Cura metade da Vida máxima.': { k: 'recover' },
  '+1 na CD até o fim da luta (acumula).': { self: { cd: 1 } },
  'O alvo fica confuso 1d4 rodadas, sem teste.': { cf: 4 },
  '+2 na CD até o fim da luta.': { self: { cd: 2 } },
  'Grupo leva metade do dano especial por 5 rodadas.': { k: 'screen', f: 'tl' },
  'Anula todos os bônus e penalidades da luta.': { k: 'haze' },
  'Grupo leva metade do dano físico por 5 rodadas.': { k: 'screen', f: 'ref' },
  'Crítico com 19 ou 20 no dado até o fim da luta.': { self: { c19: 1 } },
  'Role um golpe aleatório da Pokédex e use-o.': { k: 'metronome' },
  'Copia o último golpe usado pelo alvo.': { k: 'mirror' },
  'Dano enorme, mas o usuário desmaia.': { k: 'boom' },
  'Vigor CD 11 ou Envenenado.': { st: 'ev', sv: 'VIG', dc: 11 },
  'Nunca erra.': { sure: 1 },
  'Alvo: −1 em Agilidade.': { tgt: { agi: -1 } },
  '+4 na defesa contra golpes especiais até o fim da luta.': { self: { cdE: 4 } },
  'Se errar, o usuário leva 1d8 de dano.': { crash: 8 },
  'Paralisa o alvo, sem teste.': { st: 'pa' },
  'Só funciona em alvo dormindo; cura metade do dano causado.': { drain: 2, k: 'dream' },
  'Vigor CD 11 ou o alvo fica Envenenado.': { st: 'ev', sv: 'VIG', dc: 11 },
  'Vira uma cópia do adversário: tipos, golpes e atributos. Mantém a própria Vida.': { k: 'transform' },
  'O alvo dorme 1d4 rodadas, sem teste.': { sono: 4 },
  'Não faz nada.': { k: 'splash' },
  'Cura toda a Vida e dorme 2 rodadas.': { k: 'rest' },
  'Muda o próprio tipo para o tipo de um dos seus golpes.': { k: 'conversion' },
  'Tira metade da Vida atual do alvo.': { k: 'halve' },
  'Gasta 1/4 da Vida para criar um boneco que leva os golpes.': { k: 'sub' },
};
const IMUNE = { qm: 'Fogo', cg: 'Gelo', ev: 'Veneno' };
/* vantagens do terreno: dano por tipo do golpe e ajuste nos acertos */
export const TERRENO_FX = {
  grama: { dmg: { Planta: 2, Inseto: 2 } },
  agua: { dmg: { 'Água': 2, Fogo: -2, 'Elétrico': 1 } },
  caverna: { dmg: { Pedra: 2, Terra: 2 }, hit: { Voador: -2 } },
  noite: { dmg: { Fantasma: 2, 'Psíquico': 2 }, hitAll: -1, livre: ['Fantasma', 'Psíquico'] },
  cidade: { dmg: { 'Elétrico': 1, Normal: 1 } },
  ginasio: {},
};
export function terrainMods(ter, ty) {
  const t = TERRENO_FX[ter] || {};
  const dmg = (t.dmg || {})[ty] || 0, hit = ((t.hit || {})[ty] || 0) + (t.hitAll && !(t.livre || []).includes(ty) ? t.hitAll : 0);
  return { dmg, hit };
}
const SV_NOME = { VIG: 'Vigor', INT: 'Vontade' };

export const dieOf = m => m && m[4] ? [+m[4][0], +m[4].slice(1)] : null;
const d = (rnd, f) => 1 + Math.floor(rnd() * f);
export const efeitoDe = m => EFEITOS[(m[5] || '').trim()];

export const act = sd => sd.team[sd.i];
export const aliveIdx = sd => sd.team.map((x, j) => x.hp > 0 ? j : -1).filter(j => j >= 0);
export const isOut = sd => !aliveIdx(sd).length;
export const pKeys = b => b.P.map((_, j) => 'p' + j);
export const sideOf = (b, k) => k === 'B' ? b.B : b.P[+String(k).slice(1)];
export const keyOfTrainer = (b, t) => { const j = b.P.findIndex(p => p.t === t); if (j < 0 && t && b.B && b.B.t === t) return 'B'; return j < 0 ? null : 'p' + j; };
const norm = k => k === 'A' ? 'p0' : k;
const grp = k => k === 'B' ? 'B' : 'P';
export const spOf = x => x.tf || x.n;                       // espécie em uso (Transformação)
const mods = x => (x.m = x.m || {});
const typesOf = (C, x) => x.ty || C.byNo(spOf(x)).t;
/* bônus de status (x.bs): +1 em cada atributo de batalha por vez que o Pokémon foi recuperado da Equipe Rocket */
export const ATRS_BONUS = ['FOR', 'INT', 'VIG', 'AGI', 'HAB', 'CD'];
export const comBonus = (s, bs) => { if (bs > 0) for (const k of ATRS_BONUS) s[k] += bs; return s; };
const statsOf = (C, x) => comBonus(C.st(C.byNo(spOf(x)), x.lv), x.bs | 0);
/* golpes que este Pokémon pode escolher agora (Transformação usa os da cópia; Desabilitar bloqueia um) */
export const movesOf = (C, x) => C.knownIdx(spOf(x), x.lv).filter(i => !(x.dis && x.dis.mv === i && x.dis.t > 0));
/* golpe forçado: carregando, travado (Debater-se) ou Fúria */
export const forcedMove = x => x.car != null ? x.car : x.lk ? x.lk.mv : x.fur != null ? x.fur : null;

/* dificuldade e bônus de captura (o mesmo do encontro ao vivo, com a Vida e o status que o Pokémon tem agora) */
export function captureRoll({ spMod }, foe, ballK, extra = 3, rnd = Math.random) {
  const ball = BALLS[ballK] || BALLS.pb, pct = foe.hp / foe.max;
  const dc = 8 + Math.floor(foe.lv / 2) + (spMod ? spMod(foe.n) : 0) + (foe.sh ? 2 : 0) + (foe.boss ? BOSS_DC : 0);
  if (ball[1] === 99) return { ok: true, shakes: 3, dc, r: 20, bonus: 0, flee: false };
  const stt = foe.s || (foe.sn > 0 ? 'sn' : null);
  const bonus = ball[1] + (pct <= .2 ? 6 : pct <= .5 ? 3 : 0) + (stt ? 3 : 0) + extra, r = d(rnd, 20);
  const ok = r !== 1 && r + bonus >= dc, flee = !ok && r === 1 && !foe.boss;
  return { ok, flee, r, bonus, dc, shakes: ok ? 3 : flee ? 0 : Math.min(2, Math.max(0, Math.floor((r + bonus - dc + 8) / 4))) };
}

/* ordem da rodada: Agilidade (+ bônus, − paralisia; Ataque Rápido passa na frente). O BOSS pode agir mais de uma vez. */
export function agiOf(C, x) { const m = x.m || {}; return statsOf(C, x).AGI + (m.agi || 0) - (x.s === 'pa' ? 4 : 0); }
export function roundOrder(C, b) {
  const es = pKeys(b).filter(k => !isOut(sideOf(b, k))).map(k => { const x = act(sideOf(b, k)); return [k, agiOf(C, x) + ((x.m || {}).pri ? 100 : 0), 1]; });
  if (!isOut(b.B)) { const x = act(b.B); es.push(['B', agiOf(C, x) + ((x.m || {}).pri ? 100 : 0), 0]); }
  es.sort((x, y) => y[1] - x[1] || y[2] - x[2]);
  const ord = es.map(e => e[0]), extra = Math.max(0, (b.B.acts || 1) - 1);
  for (let k = 0; k < extra; k++) ord.splice(Math.min(ord.length, Math.round((k + 1) * ord.length / (extra + 1)) + k), 0, 'B');
  for (const k of ['B', ...pKeys(b)]) { const x = act(sideOf(b, k)); if (x.m && x.m.pri) delete x.m.pri; }
  return ord;
}

/* começa a batalha */
export function newBattle(C, { P, A, B, kind, ter = 'grama', capB = 3 }) {
  P = (P || [A]).filter(Boolean).slice(0, 4);
  const bat = { id: 'b' + Date.now().toString(36), st: 'on', kind, ter, round: 1, need: [], end: null, P, B, capB, sf: {}, lc: Date.now(), t: Date.now(), log: [] };
  const b0 = act(B);
  if (kind === 'boss') { B.boss = true; B.team.forEach(x => { x.boss = true; }); }
  push(bat, kind === 'boss' ? `${B.nm || b0.nm}${b0.sh ? ' ✦ brilhante' : ''} apareceu! É um BOSS!` : kind === 'trein' ? `${B.nm} quer batalhar!` : `Um ${b0.nm.replace(/ selvagem$/, '')} selvagem${b0.sh ? ' ✦ brilhante' : ''} apareceu!`, { k: 'in', s: 'B' });
  if (kind === 'trein') push(bat, `${B.nm} enviou ${b0.nm}!`, { k: 'out', s: 'B' });
  P.forEach((p, j) => push(bat, P.length > 1 ? `${p.nm}: vai, ${act(p).nm}!` : `Vai, ${act(p).nm}!`, { k: 'out', s: 'p' + j }));
  bat.ord = roundOrder(C, bat); bat.k = 0; bat.turn = bat.ord[0];
  if (bat.turn === 'B' && kind !== 'trein') push(bat, `${b0.nm} é mais rápido!`);
  return bat;
}

function push(b, tx, fx) {
  b.log = [...(b.log || []), { tx, t: Date.now(), fx: fx || null, h: { B: act(b.B).hp, P: b.P.map(p => act(p).hp) }, ia: b.P.map(p => p.i), ib: b.B.i }].slice(-60);
}
function advance(C, b) {
  if (b.st === 'fim') return;
  for (let guard = 0; guard < 20; guard++) {
    b.k++;
    if (b.k >= b.ord.length) { b.round = (b.round || 1) + 1; b.ord = roundOrder(C, b); b.k = 0; if (b.P.length > 1 || b.kind === 'boss') push(b, `Rodada ${b.round}!`, { k: 'round' }); }
    const k = b.ord[b.k];
    if (!isOut(sideOf(b, k))) { b.turn = k; return; }
  }
}
/* limpa o estado de luta quando o Pokémon sai de campo (troca ou desmaio) */
function leaveField(x) { for (const f of ['cf', 'pr', 'fl', 'rc', 'car', 'dig', 'lk', 'fur', 'dis', 'seed', 'sub', 'tf', 'ty', 'lp', 'm', 'lastTg']) delete x[f]; }

/* resolve uma ação. Devolve {bat, fx} com os efeitos que precisam ser gravados fora da batalha.
   ação: {side:'p0'|'p1'|…|'B', k:'mv'|'bag'|'troca'|'fuga'|'hp'|'status'|'pass'|'narra'|'sai', mv, it, j, v, tx, tg} */
export function step(C, bat, ac, rnd = Math.random) {
  const b = JSON.parse(JSON.stringify(bat)), fx = [], side = norm(ac.side || 'p0');
  b.need = b.need || []; b.sf = b.sf || {};
  const fail = msg => ({ bat, fx: [], err: msg });
  if (b.st === 'fim' && !['narra', 'hp'].includes(ac.k)) return fail('A batalha já acabou.');
  const me = sideOf(b, side); if (!me) return fail('Lado desconhecido.');
  const hpFx = k => { const sd = sideOf(b, k); if (sd.t) { const y = act(sd); fx.push({ k: 'hp', t: sd.t, n: y.n, v: y.hp }); } };
  const done = () => { b.lc = Date.now(); return { bat: b, fx }; };
  const nm = y => y.nm;

  // ferramentas do Mestre: não gastam a vez
  if (ac.k === 'narra') { push(b, String(ac.tx || '').slice(0, 200)); return done(); }
  if (ac.k === 'hp') {
    const y = act(me); y.hp = Math.max(0, Math.min(y.max, Math.round(+ac.v))); push(b, `${y.nm}: ${y.hp}/${y.max} de Vida.`, { k: 'adj', s: side }); hpFx(side);
    if (y.hp <= 0) { faint(side); if (b.turn === side && b.st !== 'fim' && isOut(me)) advance(C, b); }
    return done();
  }
  if (ac.k === 'status') {
    const y = act(me);
    if (ac.v === 'sn') { y.sn = 3; delete y.s; } else if (ac.v === 'cf') y.cf = 3; else if (STATUS[ac.v]) { y.s = ac.v; delete y.sn; } else { delete y.s; delete y.sn; delete y.cf; }
    push(b, ac.v ? `${y.nm} agora está ${ac.v === 'sn' ? 'dormindo' : ac.v === 'cf' ? 'confuso' : STATUS[ac.v][1]}.` : `${y.nm} está livre de efeitos.`, { k: 'adj', s: side });
    return done();
  }
  if (ac.k === 'pass') { advance(C, b); push(b, `Vez de ${act(sideOf(b, b.turn)).nm}.`); return done(); }
  if (ac.k === 'sai') { b.st = 'fim'; b.end = ac.end || null; push(b, ac.tx || 'A batalha foi encerrada.'); return done(); }

  // troca obrigatória (o Pokémon desmaiou): pode a qualquer momento, sem gastar a vez
  if (ac.k === 'troca' && b.need.includes(side)) {
    const j = +ac.j; if (!me.team[j] || me.team[j].hp <= 0) return fail('Escolha um Pokémon que ainda pode lutar.');
    leaveField(act(me)); me.i = j; b.need = b.need.filter(k => k !== side); push(b, b.P.length > 1 && side !== 'B' ? `${me.nm}: vai, ${act(me).nm}!` : `Vai, ${act(me).nm}!`, { k: 'out', s: side });
    return done();
  }
  if (b.need.includes(side)) return fail(`${me.nm || 'O treinador'} precisa escolher o próximo Pokémon.`);
  if (b.turn !== side) return fail('Não é a vez deste lado.');
  const x = act(me);

  if (ac.k === 'troca') {
    if (x.pr > 0 || x.lk || x.car != null) return fail(`${x.nm} não pode sair agora.`);
    const j = +ac.j;
    if (!me.team[j] || me.team[j].hp <= 0 || j === me.i) return fail('Escolha um Pokémon que ainda pode lutar.');
    leaveField(x); me.i = j;
    push(b, side === 'B' ? `${me.nm} recolheu ${x.nm}.` : `Volte, ${x.nm}!`, { k: 'back', s: side });
    push(b, side === 'B' ? `${me.nm} enviou ${act(me).nm}!` : `Vai, ${act(me).nm}!`, { k: 'out', s: side });
    advance(C, b); return done();
  }
  if (ac.k === 'fuga') {
    if (b.kind !== 'selv') return fail(b.kind === 'boss' ? 'Não dá para fugir de um BOSS!' : 'Não dá para fugir de uma batalha de treinador!');
    if (x.pr > 0) return fail(`${x.nm} está preso e não consegue fugir!`);
    const sa = agiOf(C, x), sf = agiOf(C, act(b.B)), r = d(rnd, 20);
    if (r + sa >= 10 + sf) { b.st = 'fim'; b.end = 'fuga'; push(b, b.P.length > 1 ? 'O grupo fugiu sem problemas!' : 'Fugiu sem problemas!', { k: 'run', ok: true, s: side, roll: `d20 ${r} + ${sa} contra ${10 + sf}` }); }
    else { push(b, 'Não conseguiu fugir!', { k: 'run', ok: false, s: side, roll: `d20 ${r} + ${sa} contra ${10 + sf}` }); endTurn(side); advance(C, b); }
    return done();
  }
  if (ac.k === 'bag') {
    if (side === 'B' && !b.B.t) return fail('A mochila é dos jogadores.');
    const it = ac.it;
    if (BALLS[it]) {
      if (!b.B.wild) return fail('Não dá para capturar o Pokémon de outro treinador!');
      const f = act(b.B); if (f.dig) return fail(`${f.nm} está escondido no subsolo!`);
      const cr = captureRoll(C, f, it, b.capB ?? 3, rnd);
      fx.push({ k: 'bag', t: me.t, it, d: -1 });
      push(b, `${me.nm} usou ${BALLS[it][0]}!`, { k: 'ball', s: side, it, ok: cr.ok, shakes: cr.shakes, roll: cr.bonus === 0 && cr.ok ? 'Master Ball' : `d20 ${cr.r} + ${cr.bonus} contra ${cr.dc}` });
      if (cr.ok) { b.st = 'fim'; b.end = 'cap'; b.capBy = side; push(b, `Peguei! ${f.nm.replace(/ selvagem$/, '')} foi capturado por ${me.nm}!`, { k: 'cap' }); fx.push({ k: 'cap', t: me.t, n: f.n, lv: f.lv, ...(f.sh ? { sh: 1 } : {}) }); }
      else if (cr.flee) { b.st = 'fim'; b.end = 'fuga'; push(b, 'Ah, não! O Pokémon escapou e fugiu!', { k: 'flee', s: 'B' }); }
      else { push(b, ['Ah, não! O Pokémon escapou!', 'Quase! Estava quase lá!', 'Droga! Foi por pouco!'][cr.shakes] || 'Escapou!'); endTurn(side); advance(C, b); }
      return done();
    }
    const p = POTIONS[it]; if (!p) return fail('Item desconhecido.');
    const j = ac.j == null ? me.i : +ac.j, y = me.team[j]; if (!y) return fail('Escolha um Pokémon.');
    if (it === 'rev') { if (y.hp > 0) return fail(`${y.nm} não está desmaiado.`); y.hp = Math.ceil(y.max / 2); }
    else { if (y.hp <= 0) return fail(`${y.nm} está desmaiado. Use Reviver.`); if (y.hp >= y.max) return fail(`${y.nm} já está com a Vida cheia.`); y.hp = Math.min(y.max, y.hp + p[1]); }
    if (me.t) { fx.push({ k: 'bag', t: me.t, it, d: -1 }); fx.push({ k: 'hp', t: me.t, n: y.n, v: y.hp }); }
    push(b, `${me.nm} usou ${p[0]}! ${y.nm} recuperou Vida.`, { k: 'heal', s: side, j });
    endTurn(side); advance(C, b); return done();
  }
  if (ac.k !== 'mv') return fail('Ação desconhecida.');

  /* ---------- golpe ---------- */
  const forced = forcedMove(x);
  const mv = forced != null ? forced : +ac.mv;
  if (forced == null) {
    if (x.dis && x.dis.mv === mv && x.dis.t > 0) return fail(`${C.MV[mv][0]} está bloqueado.`);
    if (!movesOf(C, x).includes(mv)) return fail('Este Pokémon não conhece esse golpe.');
  }
  let defK = 'B';
  if (side === 'B') {
    const alive = pKeys(b).filter(k => !isOut(sideOf(b, k)) && act(sideOf(b, k)).hp > 0);
    if (!alive.length) return fail('Não há alvo.');
    defK = ac.tg != null && alive.includes('p' + ac.tg) ? 'p' + ac.tg : (forced != null && x.lastTg && alive.includes(x.lastTg) ? x.lastTg : alive[Math.floor(rnd() * alive.length)]);
    x.lastTg = defK;
  }
  if (!canAct()) { endTurn(side); if (b.st !== 'fim') advance(C, b); return done(); }
  useMove(side, defK, mv, false);
  if (b.st !== 'fim') { endTurn(side); advance(C, b); }
  return done();

  /* o que impede o Pokémon de agir */
  function canAct() {
    if (x.rc) { delete x.rc; push(b, `${nm(x)} precisa recarregar!`, { k: 'stat', s: side }); return false; }
    if (x.sn > 0) { x.sn--; if (x.sn > 0) { push(b, `${nm(x)} está dormindo…`, { k: 'stat', s: side, st: 'sn' }); return false; } delete x.sn; push(b, `${nm(x)} acordou!`); }
    if (x.s === 'cg') { if (d(rnd, 4) === 1) { delete x.s; push(b, `${nm(x)} descongelou!`); } else { push(b, `${nm(x)} está congelado!`, { k: 'stat', s: side, st: 'cg' }); return false; } }
    if (x.pr > 0) { x.pr--; push(b, `${nm(x)} está preso e não consegue agir!`, { k: 'stat', s: side }); if (x.pr <= 0) delete x.pr; return false; }
    if (x.fl) { delete x.fl; push(b, `${nm(x)} hesitou e não agiu!`, { k: 'stat', s: side }); return false; }
    if (x.s === 'pa' && rnd() < .25) { push(b, `${nm(x)} está paralisado e não consegue se mexer!`, { k: 'stat', s: side, st: 'pa' }); return false; }
    if (x.cf > 0) {
      x.cf--;
      if (x.cf <= 0) { delete x.cf; push(b, `${nm(x)} não está mais confuso.`); }
      else {
        push(b, `${nm(x)} está confuso…`, { k: 'stat', s: side, st: 'cf' });
        if (rnd() < 1 / 3) { const dm = d(rnd, 6); x.hp = Math.max(0, x.hp - dm); push(b, `Ele se machucou na confusão! (${dm} de dano)`, { k: 'hit', s: side, d: side, dmg: dm }); hpFx(side); if (x.hp <= 0) faint(side); return false; }
      }
    }
    return true;
  }

  function useMove(sk, dk, i, called) {
    const m = C.MV[i], ef = efeitoDe(m) || {}, atk = act(sideOf(b, sk)), def = act(sideOf(b, dk));
    const shout = `${nm(atk)} usou ${m[0]}!`;
    if (!called) atk.ult = i;
    // golpes de dois turnos
    if (ef.k === 'charge' && atk.car == null) { atk.car = i; if (ef.dig) atk.dig = 1; push(b, `${nm(atk)} ${ef.dig ? 'cavou um buraco e sumiu!' : 'está carregando energia!'}`, { k: 'charge', s: sk }); return; }
    if (atk.car === i) { delete atk.car; delete atk.dig; }
    // golpes especiais que não seguem a regra do ataque
    switch (ef.k) {
      case 'splash': push(b, `${shout} Mas nada aconteceu…`, { k: 'fxmv', s: sk, d: sk }); return;
      case 'mist': { const g = grp(sk); b.sf[g] = { ...(b.sf[g] || {}), nev: b.round + 5 }; push(b, `${shout} Uma névoa protege ${g === 'B' ? 'o adversário' : 'o grupo'} de reduções por 5 rodadas.`, { k: 'fxmv', s: sk, d: sk }); return; }
      case 'screen': { const g = grp(sk); b.sf[g] = { ...(b.sf[g] || {}), [ef.f]: b.round + 5 }; push(b, `${shout} ${ef.f === 'ref' ? 'Uma barreira corta o dano físico' : 'Uma tela corta o dano especial'} pela metade por 5 rodadas.`, { k: 'fxmv', s: sk, d: sk }); return; }
      case 'haze': for (const k of ['B', ...pKeys(b)]) { const y = act(sideOf(b, k)); delete y.m; } push(b, `${shout} Todos os bônus e penalidades sumiram.`, { k: 'fxmv', s: sk, d: dk }); return;
      case 'recover': { if (atk.hp >= atk.max) { push(b, `${shout} Mas a Vida já está cheia.`); return; } atk.hp = Math.min(atk.max, atk.hp + Math.ceil(atk.max / 2)); push(b, `${shout} Recuperou Vida.`, { k: 'heal', s: sk }); hpFx(sk); return; }
      case 'rest': atk.hp = atk.max; delete atk.s; delete atk.cf; atk.sn = 3; push(b, `${shout} Dormiu e recuperou toda a Vida.`, { k: 'heal', s: sk }); hpFx(sk); return;
      case 'sub': { const c = Math.floor(atk.max / 4); if (atk.sub > 0) { push(b, `${shout} Já tem um boneco.`); return; } if (atk.hp <= c) { push(b, `${shout} Mas não tem Vida suficiente.`); return; } atk.hp -= c; atk.sub = c; push(b, `${shout} Criou um boneco com ${c} de Vida.`, { k: 'fxmv', s: sk, d: sk }); hpFx(sk); return; }
      case 'teleport': if (sk !== 'B' && b.kind === 'selv') { b.st = 'fim'; b.end = 'fuga'; push(b, `${shout} Teletransportou ${b.P.length > 1 ? 'o grupo ' : ''}para longe!`, { k: 'run', ok: true, s: sk }); } else push(b, `${shout} Mas não funcionou aqui.`); return;
      case 'conversion': { const ts = movesOf(C, atk).map(j => C.MV[j][1]).filter(t => !typesOf(C, atk).includes(t)); if (!ts.length) { push(b, `${shout} Mas falhou.`); return; } atk.ty = [ts[0]]; push(b, `${shout} Agora é do tipo ${ts[0]}.`, { k: 'fxmv', s: sk, d: sk }); return; }
      case 'transform': atk.tf = spOf(def); delete atk.ty; push(b, `${shout} Virou uma cópia de ${C.byNo(spOf(def)).nm}!`, { k: 'fxmv', s: sk, d: sk }); return;
      case 'metronome': { const pool = C.MV.map((_, j) => j).filter(j => !['metronome', 'mirror'].includes((efeitoDe(C.MV[j]) || {}).k)); const j = pool[Math.floor(rnd() * pool.length)]; push(b, `${shout} Saiu ${C.MV[j][0]}!`, { k: 'fxmv', s: sk, d: sk }); useMove(sk, dk, j, true); return; }
      case 'mirror': { if (def.ult == null || (efeitoDe(C.MV[def.ult]) || {}).k === 'mirror') { push(b, `${shout} Mas falhou.`); return; } push(b, `${shout} Copiou ${C.MV[def.ult][0]}!`, { k: 'fxmv', s: sk, d: dk }); useMove(sk, dk, def.ult, true); return; }
      case 'roar': {
        if (sk !== 'B') {
          if (b.kind === 'selv') { b.st = 'fim'; b.end = 'fuga'; push(b, `${shout} ${nm(def)} fugiu assustado!`, { k: 'flee', s: 'B' }); }
          else if (b.kind === 'boss') push(b, `${shout} Mas o BOSS não se assusta.`);
          else { const op = aliveIdx(b.B).filter(j => j !== b.B.i); if (!op.length) push(b, `${shout} Mas não funcionou.`); else { leaveField(def); b.B.i = op[Math.floor(rnd() * op.length)]; push(b, `${shout} ${b.B.nm} teve que mandar ${act(b.B).nm}!`, { k: 'out', s: 'B' }); } }
        } else { const sd = sideOf(b, dk), op = aliveIdx(sd).filter(j => j !== sd.i); if (!op.length) push(b, `${shout} Mas não funcionou.`); else { leaveField(def); sd.i = op[Math.floor(rnd() * op.length)]; push(b, `${shout} ${sd.nm} teve que trocar para ${act(sd).nm}!`, { k: 'out', s: dk }); } }
        return;
      }
      case 'disable': { if (def.ult == null) { push(b, `${shout} Mas falhou.`); return; } const sv = save(def, 'INT', 12); if (sv.ok) { push(b, `${shout} ${nm(def)} resistiu.`, { k: 'fxmv', s: sk, d: dk, roll: sv.tx }); return; } def.dis = { mv: def.ult, t: d(rnd, 4) }; push(b, `${shout} ${C.MV[def.ult][0]} de ${nm(def)} ficou bloqueado.`, { k: 'fxmv', s: sk, d: dk, roll: sv.tx }); return; }
      case 'seed': { if (typesOf(C, def).includes('Planta')) { push(b, `${shout} Não afeta ${nm(def)}.`); return; } if (def.dig) { push(b, `${shout} Mas errou!`, { k: 'miss', s: sk, d: dk }); return; } def.seed = sk; push(b, `${shout} ${nm(def)} foi semeado!`, { k: 'fxmv', s: sk, d: dk }); return; }
      case 'counter': { if (!atk.lp) { push(b, `${shout} Mas falhou.`); return; } const dm = atk.lp * 2; hurt(def, dm, true); push(b, `${shout} Devolveu ${dm} de dano!`, { k: 'hit', s: sk, d: dk, dmg: dm }); hpFx(dk); if (def.hp <= 0) faint(dk); return; }
      case 'prio': mods(atk).pri = 1; break;
    }
    const die = dieOf(m), sp = C.SPEC.includes(m[1]);
    // golpe de efeito (sem dado de dano)
    if (!die && ef.fix == null && ef.k !== 'ohko' && ef.k !== 'halve') {
      if (ef.self) { buff(atk, ef.self, ef.cap); push(b, `${shout} ${nm(atk)}: ${descr(ef.self)}`, { k: 'fxmv', s: sk, d: sk }); return; }
      if (def.dig) { push(b, `${shout} Mas errou!`, { k: 'miss', s: sk, d: dk }); return; }
      if (def.sub > 0) { push(b, `${shout} O boneco bloqueou o efeito.`, { k: 'fxmv', s: sk, d: dk }); return; }
      if (ef.tgt) { if (mist(dk)) { push(b, `${shout} A névoa protegeu ${nm(def)}.`); return; } buff(def, ef.tgt, ef.cap); push(b, `${shout} ${nm(def)}: ${descr(ef.tgt)}`, { k: 'fxmv', s: sk, d: dk }); return; }
      const r = inflict(def, ef);
      push(b, `${shout} ${r.tx}`, { k: 'fxmv', s: sk, d: dk, ...(r.roll ? { roll: r.roll } : {}) });
      return;
    }
    // ataque: rolagem de acerto (com a precisão do golpe e os bônus da luta)
    const s = statsOf(C, atk), a = sp ? s.INT : s.FOR, am = atk.m || {}, dm0 = def.m || {};
    const acc = Math.round((100 - (m[3] || 100)) / 10);
    const cd = statsOf(C, def).CD + (dm0.cd || 0) + (sp ? dm0.cdE || 0 : 0) + (dm0.eva || 0);
    const tm = terrainMods(b.ter, m[1]);
    const bonus = a + (am.hit || 0) - acc + tm.hit, r = d(rnd, 20);
    const rollTx = `d20 ${r} + ${bonus} = ${r + bonus} contra CD ${cd}${tm.hit ? ` (terreno ${tm.hit > 0 ? '+' : ''}${tm.hit} no acerto)` : ''}${tm.dmg ? ` (terreno ${tm.dmg > 0 ? '+' : ''}${tm.dmg} no dano)` : ''}`;
    if (def.dig) { push(b, `${shout} Mas ${nm(def)} está escondido no subsolo!`, { k: 'miss', s: sk, d: dk, roll: rollTx }); return; }
    if (ef.k === 'dream' && !(def.sn > 0)) { push(b, `${shout} Mas ${nm(def)} não está dormindo.`, { k: 'miss', s: sk, d: dk }); return; }
    if (ef.k === 'ohko') {
      if (r !== 20) { push(b, `${shout} Mas errou!`, { k: 'miss', s: sk, d: dk, roll: `d20 ${r} (precisa de 20)` }); return; }
      const dm = def.boss ? Math.ceil(def.max / 4) : def.hp; hurt(def, dm, false);
      push(b, def.boss ? `${shout} Um golpe brutal! O BOSS perdeu ${dm} de Vida.` : `${shout} Nocaute!`, { k: 'hit', s: sk, d: dk, dmg: dm, crit: true, roll: `d20 ${r}` }); hpFx(dk); if (def.hp <= 0) faint(dk); return;
    }
    const hit = ef.sure || r === 20 || (r !== 1 && r + bonus >= cd);
    if (!hit) {
      let tx = `${shout} ${r === 1 ? 'Errou feio…' : 'Mas errou!'}`;
      if (ef.crash) { const c2 = d(rnd, ef.crash); atk.hp = Math.max(0, atk.hp - c2); tx += ` E se machucou (${c2} de dano).`; }
      push(b, tx, { k: 'miss', s: sk, d: dk, roll: rollTx });
      if (ef.crash) { hpFx(sk); if (atk.hp <= 0) faint(sk); }
      if (ef.k === 'thrash') delete atk.lk;
      return;
    }
    const crit = r === 20 || (r === 19 && !!(ef.c19 || am.c19));
    const mult = C.mult(m[1], typesOf(C, def)), stab = typesOf(C, atk).includes(m[1]) ? 2 : 0;
    const g = grp(dk), wall = !!(b.sf[g] && ((!sp && b.sf[g].ref >= b.round) || (sp && b.sf[g].tl >= b.round)));
    const hits = ef.hits ? ef.hits[0] + Math.floor(rnd() * (ef.hits[1] - ef.hits[0] + 1)) : 1;
    let total = 0, k = 0;
    for (k = 0; k < hits && def.hp > 0; k++) {
      let dmg;
      if (ef.fix != null) dmg = mult === 0 ? 0 : ef.fix === 'lv3' ? Math.max(1, Math.floor(atk.lv / 3)) : ef.fix;
      else if (ef.k === 'halve') dmg = mult === 0 ? 0 : Math.max(1, Math.floor(def.hp / 2));
      else {
        const n = die[0] * (crit ? 2 : 1); let sum = 0; for (let q = 0; q < n; q++) sum += d(rnd, die[1]);
        const bon = a + stab + (sp ? am.dE || 0 : am.dF || 0) + (am.dmg || 0) - (!sp && atk.s === 'qm' ? 2 : 0) + (ef.k === 'boom' ? Math.ceil(a * 1.5) : 0) + tm.dmg;
        dmg = mult === 0 ? 0 : Math.max(1, Math.floor((sum + bon) * mult));
        if (wall && dmg > 0) dmg = Math.max(1, Math.floor(dmg / 2));
      }
      hurt(def, dmg, !sp);
      total += dmg;
    }
    let tx = shout + (crit ? ' Um golpe crítico!' : '') + (mult === 0 ? ' Não afeta…' : ef.fix == null && ef.k !== 'halve' ? (mult >= 2 ? ' É super eficaz!' : mult < 1 ? ' Não é muito eficaz…' : '') : '');
    if (hits > 1) tx += ` Acertou ${k} ${k > 1 ? 'vezes' : 'vez'}.`;
    if (sk === 'B' && b.P.length > 1) tx += ` Acertou ${nm(def)}.`;
    if (wall) tx += ' A barreira reduziu o dano.';
    push(b, tx, { k: 'hit', s: sk, d: dk, dmg: total, mul: mult, crit, ty: m[1], roll: rollTx });
    hpFx(dk);
    // efeitos depois do dano
    if (total > 0 && def.fur != null && def.hp > 0) { buff(def, { dF: 1 }); push(b, `A fúria de ${nm(def)} aumenta!`); }
    if (ef.drain && total > 0) { const h = Math.max(1, Math.floor(total / ef.drain)); atk.hp = Math.min(atk.max, atk.hp + h); push(b, `${nm(atk)} recuperou ${h} de Vida.`, { k: 'heal', s: sk }); hpFx(sk); }
    if (ef.recoil && total > 0) { const rc = Math.max(1, Math.floor(total / ef.recoil)); atk.hp = Math.max(0, atk.hp - rc); push(b, `${nm(atk)} sofreu ${rc} de dano do impacto.`, { k: 'hit', s: sk, d: sk, dmg: rc }); hpFx(sk); }
    if (def.s === 'cg' && m[1] === 'Fogo' && def.hp > 0) { delete def.s; push(b, `${nm(def)} descongelou com o calor!`); }
    if (def.hp > 0 && total > 0 && !(def.sub > 0)) {
      if (ef.st || ef.sono || ef.cf || ef.fl || ef.pr) { const rr = inflict(def, ef); if (!rr.quiet) push(b, rr.tx, { k: 'stat', s: dk, ...(rr.roll ? { roll: rr.roll } : {}), ...(ef.st ? { st: ef.st } : {}) }); }
      if (ef.tgt && !mist(dk)) { buff(def, ef.tgt, ef.cap); push(b, `${nm(def)}: ${descr(ef.tgt)}`); }
    }
    if (ef.self && total > 0) { buff(atk, ef.self, ef.cap); push(b, `${nm(atk)}: ${descr(ef.self)}`); }
    if (ef.k === 'pay' && sideOf(b, sk).t) { const v = atk.lv * 2; fx.push({ k: 'money', t: sideOf(b, sk).t, v }); push(b, `Moedas se espalharam pelo chão! (₽ ${v})`); }
    if (ef.k === 'recharge') atk.rc = 1;
    if (ef.k === 'rage' && atk.fur == null) atk.fur = i;
    if (ef.k === 'thrash') { if (!atk.lk) atk.lk = { mv: i, n: 1 + Math.floor(rnd() * 2) }; else if (--atk.lk.n <= 0) { delete atk.lk; atk.cf = 1 + d(rnd, 4); push(b, `${nm(atk)} ficou confuso de cansaço!`, { k: 'stat', s: sk, st: 'cf' }); } }
    if (ef.k === 'boom') { atk.hp = 0; push(b, `${nm(atk)} se esgotou com a explosão!`); hpFx(sk); }
    if (def.hp <= 0) faint(dk);
    if (atk.hp <= 0 && b.st !== 'fim') faint(sk);
  }

  function hurt(def, dmg, phys) {
    if (def.sub > 0) { const a = Math.min(def.sub, dmg); def.sub -= a; dmg -= a; if (def.sub <= 0) { delete def.sub; push(b, `O boneco de ${nm(def)} quebrou!`); } }
    def.hp = Math.max(0, def.hp - dmg);
    if (phys && dmg > 0) def.lp = dmg;
  }
  function save(def, attr, dc) { const r = d(rnd, 20), v = statsOf(C, def)[attr] || 0; return { ok: r + v >= dc, tx: `${SV_NOME[attr]} d20 ${r} + ${v} contra CD ${dc}` }; }
  function inflict(def, ef) {
    let roll = null;
    // imunidades primeiro (não gastam o teste)
    if (ef.st && ((IMUNE[ef.st] && typesOf(C, def).includes(IMUNE[ef.st])) || (ef.not && typesOf(C, def).includes(ef.not)))) return { tx: `Não afeta ${nm(def)}.`, quiet: !!(ef.hits || ef.sv) };
    if ((ef.st || ef.sono) && (def.s || def.sn > 0)) return { tx: 'Mas não teve efeito.', quiet: true };
    if (ef.sv) { const sv = save(def, ef.sv, ef.dc); roll = sv.tx; if (sv.ok) return { tx: `${nm(def)} resistiu.`, roll }; }
    if (ef.st) { def.s = ef.st; return { tx: `${nm(def)} ficou ${STATUS[ef.st][1]}!`, roll }; }
    if (ef.sono) { def.sn = 1 + d(rnd, ef.sono); return { tx: `${nm(def)} dormiu!`, roll }; }
    if (ef.cf) { if (def.cf > 0) return { tx: `${nm(def)} já está confuso.`, roll, quiet: true }; def.cf = 1 + (ef.cf > 1 ? d(rnd, ef.cf) : 1); return { tx: `${nm(def)} ficou confuso!`, roll }; }
    if (ef.fl) { def.fl = 1; return { tx: `${nm(def)} hesitou!`, roll }; }
    if (ef.pr) { if (!(def.pr > 0)) def.pr = d(rnd, ef.pr); return { tx: `${nm(def)} ficou preso!`, roll }; }
    return { tx: 'Mas nada aconteceu.', roll, quiet: true };
  }
  function mist(dk) { const g = grp(dk); return !!(b.sf[g] && b.sf[g].nev >= b.round); }
  function buff(y, o, cap) { const mm = mods(y); for (const [k, v] of Object.entries(o)) { if (k === 'c19') { mm.c19 = 1; continue; } mm[k] = (mm[k] || 0) + v; if (cap && cap[k] != null) mm[k] = cap[k] < 0 ? Math.max(cap[k], mm[k]) : Math.min(cap[k], mm[k]); } }
  function descr(o) {
    const t = { dF: 'de dano físico', dE: 'nos golpes especiais', dmg: 'de dano', cd: 'na CD', cdE: 'na defesa especial', hit: 'nos acertos', eva: 'de esquiva', agi: 'de Agilidade' };
    return Object.entries(o).map(([k, v]) => k === 'c19' ? 'crítico com 19 ou 20' : `${v > 0 ? '+' : '−'}${Math.abs(v)} ${t[k] || k}`).join(', ') + '.';
  }
  /* fim da ação: veneno, queimadura, semente e contadores */
  function endTurn(sk) {
    const y = act(sideOf(b, sk)); if (!y || y.hp <= 0 || b.st === 'fim') return;
    if (y.s === 'qm' || y.s === 'ev') { const dm = d(rnd, y.boss ? 6 : 4); y.hp = Math.max(0, y.hp - dm); push(b, `${nm(y)} sofreu ${dm} de dano ${y.s === 'qm' ? 'da queimadura' : 'do veneno'}.`, { k: 'hit', s: sk, d: sk, dmg: dm, st: y.s }); hpFx(sk); }
    if (y.seed && y.hp > 0) { const dm = Math.min(y.hp, d(rnd, 4)); y.hp -= dm; const src = act(sideOf(b, y.seed)); if (src && src.hp > 0) { src.hp = Math.min(src.max, src.hp + dm); hpFx(y.seed); } push(b, `A semente drenou ${dm} de Vida de ${nm(y)}.`, { k: 'hit', s: sk, d: sk, dmg: dm }); hpFx(sk); }
    if (y.dis && --y.dis.t <= 0) { push(b, `${C.MV[y.dis.mv][0]} de ${nm(y)} foi liberado.`); delete y.dis; }
    delete y.lp;
    if (y.hp <= 0) faint(sk);
  }

  function faint(k) {
    const sd = sideOf(b, k), y = act(sd);
    if (y.hp > 0 || y.ko) return;
    y.ko = 1;
    push(b, `${y.nm} desmaiou!`, { k: 'faint', s: k });
    leaveField(y); delete y.s; delete y.sn;
    const left = aliveIdx(sd);
    if (k === 'B') {
      if (!left.length) { b.st = 'fim'; b.end = 'P'; push(b, b.kind === 'boss' ? `O BOSS ${b.B.nm || y.nm} foi derrotado!` : b.pvp ? `${b.P[0].nm} venceu o duelo!` : b.kind === 'trein' ? `Vocês venceram ${b.B.nm}!` : 'Vitória!', { k: 'end', win: 'P' }); return; }
      sd.i = left[0]; push(b, `${sd.nm} enviou ${act(sd).nm}!`, { k: 'out', s: 'B' }); return;
    }
    if (!left.length) {
      push(b, `${sd.nm} não tem mais Pokémon para lutar!`);
      if (pKeys(b).every(q => isOut(sideOf(b, q)))) { b.st = 'fim'; b.end = 'B'; push(b, b.pvp ? `${b.B.nm} venceu o duelo!` : b.P.length > 1 ? 'Todo o grupo desmaiou…' : `${sd.nm} desmaiou…`, { k: 'end', win: 'B' }); }
      b.need = b.need.filter(q => q !== k);
      return;
    }
    if (!b.need.includes(k)) b.need.push(k);
    push(b, `${sd.nm}, escolha o próximo Pokémon.`);
  }
}

/* "Geodude 12, Onix 14" ou uma por linha → [{n,lv}] */
export function parseTeam(P, txt) {
  return String(txt || '').split(/[\n,;]+/).map(s => s.trim()).filter(Boolean).slice(0, 6).map(s => {
    const m = s.match(/^(.*?)(?:\s*(?:nv|nível|lv)?\.?\s*(\d{1,3}))?$/i), q = (m[1] || '').trim().toLowerCase().replace(/^\d+\s*·\s*/, ''), num = parseInt(q, 10);
    const p = P.find(x => x.n === num) || P.find(x => x.nm.toLowerCase() === q) || P.find(x => x.nm.toLowerCase().startsWith(q));
    return p ? { n: p.n, lv: Math.max(1, Math.min(100, +(m[2] || 10))) } : null;
  }).filter(Boolean);
}

/* um golpe isolado, sem estado (usado só para simulações rápidas) */
export function attack(C, atk, def, i, rnd = Math.random) {
  const m = C.MV[i], pa = C.byNo(atk.n), pd = C.byNo(def.n), sp = C.SPEC.includes(m[1]), s = comBonus(C.st(pa, atk.lv), atk.bs | 0), a = sp ? s.INT : s.FOR, cd = comBonus(C.st(pd, def.lv), def.bs | 0).CD;
  const r = d(rnd, 20), who = atk.nm || pa.nm, out = { r, a, tot: r + a, cd, dmg: 0, hit: false, mul: 1, crit: false, txt: '', mv: m[0], ty: m[1] };
  const die = dieOf(m);
  if (!die) { out.txt = `${who} usou ${m[0]}! ${m[5] || ''}`; out.fx = true; return out; }
  out.hit = r === 20 || (r !== 1 && r + a >= cd);
  if (!out.hit) { out.txt = `${who} usou ${m[0]}! Mas errou!`; return out; }
  out.crit = r === 20 || (r === 19 && /Crítico com 19/.test(m[5] || ''));
  const n = die[0] * (out.crit ? 2 : 1); let sum = 0; for (let k = 0; k < n; k++) sum += d(rnd, die[1]);
  const stab = pa.t.includes(m[1]) ? 2 : 0; out.mul = C.mult(m[1], pd.t);
  out.dmg = out.mul === 0 ? 0 : Math.max(1, Math.floor((sum + a + stab) * out.mul));
  out.txt = `${who} usou ${m[0]}!`; return out;
}
