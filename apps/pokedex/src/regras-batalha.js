// Regras da batalha de RPG (sem tela, dá para testar).
// A batalha mora em /pkx/bat e só o aparelho do Mestre grava nela. Cada jogador manda o comando em
// /pkx/bcmd/<treinador> ({k, mv, it, j, ts}) e o Mestre resolve com step().
//
// Vários jogadores podem lutar juntos (até 4) contra um Pokémon selvagem, um treinador ou um BOSS.
// bat = { id, st:'on'|'fim', kind:'selv'|'trein'|'boss', ter, round, ord:['p0','B','p1',...], k, turn, need:['p1'],
//         end:null|'P'|'B'|'cap'|'fuga',
//         P:[{t, nm, i, team:[{n,lv,hp,max,nm}]}],          ← os jogadores (lados p0, p1, …)
//         B:{nm, i, team, wild, boss, acts, live},           ← o adversário do Mestre
//         log:[{tx, t, fx?, h:{B, P:[...]}, ia:[...], ib}], lc, capB }

export const BALLS = { pb: ['Poké Bola', 0], gb: ['Great Ball', 3], ub: ['Ultra Ball', 6], mb: ['Master Ball', 99] };
export const POTIONS = { pot: ['Poção', 20], spot: ['Super Poção', 50], hpot: ['Hiper Poção', 200], rev: ['Reviver', 0] };
export const BOSS_DC = 5; // capturar um BOSS é mais difícil

export const dieOf = m => m && m[4] ? [+m[4][0], +m[4].slice(1)] : null;
const d = (rnd, f) => 1 + Math.floor(rnd() * f);

/* um golpe: d20 + FOR (ou INT se especial) contra a CD do alvo; dano = dado do golpe + atributo (+2 se do mesmo tipo) × tipo */
export function attack({ MV, st, byNo, mult, SPEC }, atk, def, i, rnd = Math.random) {
  const m = MV[i], pa = byNo(atk.n), pd = byNo(def.n), sp = SPEC.includes(m[1]), s = st(pa, atk.lv), a = sp ? s.INT : s.FOR, cd = st(pd, def.lv).CD;
  const r = d(rnd, 20), who = atk.nm || pa.nm, out = { r, a, tot: r + a, cd, dmg: 0, hit: false, mul: 1, crit: false, txt: '', mv: m[0], ty: m[1] };
  const die = dieOf(m);
  if (!die) { out.txt = `${who} usou ${m[0]}! ${m[5] || 'Efeito à escolha do Mestre.'}`; out.fx = true; return out; }
  out.hit = r === 20 || (r !== 1 && r + a >= cd);
  if (!out.hit) { out.txt = `${who} usou ${m[0]}! ${r === 1 ? 'Errou feio…' : 'Mas errou!'}`; return out; }
  out.crit = r === 20 || (r === 19 && /Crítico com 19/.test(m[5] || ''));
  const n = die[0] * (out.crit ? 2 : 1); let sum = 0; for (let k = 0; k < n; k++) sum += d(rnd, die[1]);
  const stab = pa.t.includes(m[1]) ? 2 : 0; out.mul = mult(m[1], pd.t);
  out.dmg = out.mul === 0 ? 0 : Math.max(1, Math.floor((sum + a + stab) * out.mul));
  out.txt = `${who} usou ${m[0]}!${out.crit ? ' Um golpe crítico!' : ''}${out.mul === 0 ? ' Não afeta…' : out.mul >= 2 ? ' É super eficaz!' : out.mul < 1 ? ' Não é muito eficaz…' : ''}`;
  return out;
}

export const act = sd => sd.team[sd.i];
export const aliveIdx = sd => sd.team.map((x, j) => x.hp > 0 ? j : -1).filter(j => j >= 0);
export const isOut = sd => !aliveIdx(sd).length;
export const pKeys = b => b.P.map((_, j) => 'p' + j);
export const sideOf = (b, k) => k === 'B' ? b.B : b.P[+String(k).slice(1)];
export const keyOfTrainer = (b, t) => { const j = b.P.findIndex(p => p.t === t); return j < 0 ? null : 'p' + j; };
const norm = k => k === 'A' ? 'p0' : k;   // compatibilidade com batalhas de um jogador só

/* dificuldade e bônus de captura (o mesmo do encontro ao vivo, com a Vida que o Pokémon tem agora) */
export function captureRoll({ spMod }, foe, ballK, extra = 3, rnd = Math.random) {
  const ball = BALLS[ballK] || BALLS.pb, pct = foe.hp / foe.max;
  const dc = 8 + Math.floor(foe.lv / 2) + (spMod ? spMod(foe.n) : 0) + (foe.sh ? 2 : 0) + (foe.boss ? BOSS_DC : 0);
  if (ball[1] === 99) return { ok: true, shakes: 3, dc, r: 20, bonus: 0, flee: false };
  const bonus = ball[1] + (pct <= .2 ? 6 : pct <= .5 ? 3 : 0) + extra, r = d(rnd, 20);
  const ok = r !== 1 && r + bonus >= dc, flee = !ok && r === 1 && !foe.boss;
  return { ok, flee, r, bonus, dc, shakes: ok ? 3 : flee ? 0 : Math.min(2, Math.max(0, Math.floor((r + bonus - dc + 8) / 4))) };
}

/* ordem da rodada: Agilidade do Pokémon em campo (empate: jogadores primeiro). O BOSS pode agir mais de uma vez. */
export function roundOrder(C, b) {
  const agi = x => C.st(C.byNo(x.n), x.lv).AGI;
  const es = pKeys(b).filter(k => !isOut(sideOf(b, k))).map(k => [k, agi(act(sideOf(b, k))), 1]);
  if (!isOut(b.B)) es.push(['B', agi(act(b.B)), 0]);
  es.sort((x, y) => y[1] - x[1] || y[2] - x[2]);
  const ord = es.map(e => e[0]), extra = Math.max(0, (b.B.acts || 1) - 1);
  for (let k = 0; k < extra; k++) ord.splice(Math.min(ord.length, Math.round((k + 1) * ord.length / (extra + 1)) + k), 0, 'B');
  return ord;
}

/* começa a batalha */
export function newBattle(C, { P, A, B, kind, ter = 'grama', capB = 3 }) {
  P = (P || [A]).filter(Boolean).slice(0, 4);
  const bat = { id: 'b' + Date.now().toString(36), st: 'on', kind, ter, round: 1, need: [], end: null, P, B, capB, lc: Date.now(), t: Date.now(), log: [] };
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
  b.log = [...(b.log || []), { tx, t: Date.now(), fx: fx || null, h: { B: act(b.B).hp, P: b.P.map(p => act(p).hp) }, ia: b.P.map(p => p.i), ib: b.B.i }].slice(-50);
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

/* resolve uma ação. Devolve {bat, fx} com os efeitos que precisam ser gravados fora da batalha.
   ação: {side:'p0'|'p1'|…|'B', k:'mv'|'bag'|'troca'|'fuga'|'hp'|'pass'|'narra'|'sai', mv, it, j, v, tx, tg} */
export function step(C, bat, ac, rnd = Math.random) {
  const b = JSON.parse(JSON.stringify(bat)), fx = [], side = norm(ac.side || 'p0');
  b.need = b.need || [];
  const fail = msg => ({ bat, fx: [], err: msg });
  if (b.st === 'fim' && !['narra', 'hp'].includes(ac.k)) return fail('A batalha já acabou.');
  const me = sideOf(b, side); if (!me) return fail('Lado desconhecido.');
  const hpFx = k => { const sd = sideOf(b, k); if (k !== 'B' && sd.t) { const x = act(sd); fx.push({ k: 'hp', t: sd.t, n: x.n, v: x.hp }); } };
  const done = () => { b.lc = Date.now(); return { bat: b, fx }; };

  // ferramentas do Mestre: não gastam a vez
  if (ac.k === 'narra') { push(b, String(ac.tx || '').slice(0, 200)); return done(); }
  if (ac.k === 'hp') {
    const x = act(me); x.hp = Math.max(0, Math.min(x.max, Math.round(+ac.v))); push(b, `${x.nm}: ${x.hp}/${x.max} de Vida.`, { k: 'adj', s: side }); hpFx(side);
    if (x.hp <= 0) { faint(side); if (b.turn === side && b.st !== 'fim' && isOut(me)) advance(C, b); }
    return done();
  }
  if (ac.k === 'pass') { advance(C, b); push(b, `Vez de ${act(sideOf(b, b.turn)).nm}.`); return done(); }
  if (ac.k === 'sai') { b.st = 'fim'; b.end = ac.end || null; push(b, ac.tx || 'A batalha foi encerrada.'); return done(); }

  // troca obrigatória (o Pokémon desmaiou): pode a qualquer momento, sem gastar a vez
  if (ac.k === 'troca' && b.need.includes(side)) {
    const j = +ac.j; if (!me.team[j] || me.team[j].hp <= 0) return fail('Escolha um Pokémon que ainda pode lutar.');
    me.i = j; b.need = b.need.filter(k => k !== side); push(b, b.P.length > 1 && side !== 'B' ? `${me.nm}: vai, ${act(me).nm}!` : `Vai, ${act(me).nm}!`, { k: 'out', s: side });
    return done();
  }
  if (b.need.includes(side)) return fail(`${me.nm || 'O treinador'} precisa escolher o próximo Pokémon.`);
  if (b.turn !== side) return fail('Não é a vez deste lado.');

  if (ac.k === 'mv') {
    const known = C.knownIdx(act(me).n, act(me).lv);
    if (!known.includes(+ac.mv)) return fail('Este Pokémon não conhece esse golpe.');
    let defK = 'B';
    if (side === 'B') {
      const alive = pKeys(b).filter(k => !isOut(sideOf(b, k)) && act(sideOf(b, k)).hp > 0);
      if (!alive.length) return fail('Não há alvo.');
      defK = ac.tg != null && alive.includes('p' + ac.tg) ? 'p' + ac.tg : alive[Math.floor(rnd() * alive.length)];
    }
    const res = attack(C, act(me), act(sideOf(b, defK)), +ac.mv, rnd), tgt = act(sideOf(b, defK));
    tgt.hp = Math.max(0, tgt.hp - res.dmg);
    const into = side === 'B' && b.P.length > 1 && res.hit ? ` Acertou ${tgt.nm}.` : '';
    push(b, res.txt + into, { k: res.hit ? 'hit' : res.fx ? 'fxmv' : 'miss', s: side, d: defK, dmg: res.dmg, mul: res.mul, crit: res.crit, ty: res.ty, roll: `d20 ${res.r} + ${res.a} = ${res.tot} contra CD ${res.cd}` });
    hpFx(defK);
    if (tgt.hp <= 0) faint(defK);
    advance(C, b);
    return done();
  }
  if (ac.k === 'troca') {
    const j = +ac.j;
    if (!me.team[j] || me.team[j].hp <= 0 || j === me.i) return fail('Escolha um Pokémon que ainda pode lutar.');
    const old = act(me); me.i = j;
    push(b, side === 'B' ? `${me.nm} recolheu ${old.nm}.` : `Volte, ${old.nm}!`, { k: 'back', s: side });
    push(b, side === 'B' ? `${me.nm} enviou ${act(me).nm}!` : `Vai, ${act(me).nm}!`, { k: 'out', s: side });
    advance(C, b); return done();
  }
  if (ac.k === 'fuga') {
    if (b.kind !== 'selv') return fail(b.kind === 'boss' ? 'Não dá para fugir de um BOSS!' : 'Não dá para fugir de uma batalha de treinador!');
    const sa = C.st(C.byNo(act(me).n), act(me).lv).AGI, sf = C.st(C.byNo(act(b.B).n), act(b.B).lv).AGI, r = d(rnd, 20);
    if (r + sa >= 10 + sf) { b.st = 'fim'; b.end = 'fuga'; push(b, b.P.length > 1 ? 'O grupo fugiu sem problemas!' : 'Fugiu sem problemas!', { k: 'run', ok: true, s: side, roll: `d20 ${r} + ${sa} contra ${10 + sf}` }); }
    else { push(b, 'Não conseguiu fugir!', { k: 'run', ok: false, s: side, roll: `d20 ${r} + ${sa} contra ${10 + sf}` }); advance(C, b); }
    return done();
  }
  if (ac.k === 'bag') {
    if (side === 'B') return fail('A mochila é dos jogadores.');
    const it = ac.it;
    if (BALLS[it]) {
      if (!b.B.wild) return fail('Não dá para capturar o Pokémon de outro treinador!');
      const f = act(b.B), cr = captureRoll(C, f, it, b.capB ?? 3, rnd);
      fx.push({ k: 'bag', t: me.t, it, d: -1 });
      push(b, `${me.nm} usou ${BALLS[it][0]}!`, { k: 'ball', s: side, it, ok: cr.ok, shakes: cr.shakes, roll: cr.bonus === 0 && cr.ok ? 'Master Ball' : `d20 ${cr.r} + ${cr.bonus} contra ${cr.dc}` });
      if (cr.ok) { b.st = 'fim'; b.end = 'cap'; b.capBy = side; push(b, `Peguei! ${f.nm.replace(/ selvagem$/, '')} foi capturado por ${me.nm}!`, { k: 'cap' }); fx.push({ k: 'cap', t: me.t, n: f.n, lv: f.lv, ...(f.sh ? { sh: 1 } : {}) }); }
      else if (cr.flee) { b.st = 'fim'; b.end = 'fuga'; push(b, 'Ah, não! O Pokémon escapou e fugiu!', { k: 'flee', s: 'B' }); }
      else { push(b, ['Ah, não! O Pokémon escapou!', 'Quase! Estava quase lá!', 'Droga! Foi por pouco!'][cr.shakes] || 'Escapou!'); advance(C, b); }
      return done();
    }
    const p = POTIONS[it]; if (!p) return fail('Item desconhecido.');
    const j = ac.j == null ? me.i : +ac.j, x = me.team[j]; if (!x) return fail('Escolha um Pokémon.');
    if (it === 'rev') { if (x.hp > 0) return fail(`${x.nm} não está desmaiado.`); x.hp = Math.ceil(x.max / 2); }
    else { if (x.hp <= 0) return fail(`${x.nm} está desmaiado. Use Reviver.`); if (x.hp >= x.max) return fail(`${x.nm} já está com a Vida cheia.`); x.hp = Math.min(x.max, x.hp + p[1]); }
    if (me.t) { fx.push({ k: 'bag', t: me.t, it, d: -1 }); fx.push({ k: 'hp', t: me.t, n: x.n, v: x.hp }); }
    push(b, `${me.nm} usou ${p[0]}! ${x.nm} recuperou Vida.`, { k: 'heal', s: side, j });
    advance(C, b); return done();
  }
  return fail('Ação desconhecida.');

  function faint(k) {
    const sd = sideOf(b, k), x = act(sd);
    push(b, `${x.nm} desmaiou!`, { k: 'faint', s: k });
    const left = aliveIdx(sd);
    if (k === 'B') {
      if (!left.length) { b.st = 'fim'; b.end = 'P'; push(b, b.kind === 'boss' ? `O BOSS ${b.B.nm || x.nm} foi derrotado!` : b.kind === 'trein' ? `Vocês venceram ${b.B.nm}!` : 'Vitória!', { k: 'end', win: 'P' }); return; }
      sd.i = left[0]; push(b, `${sd.nm} enviou ${act(sd).nm}!`, { k: 'out', s: 'B' }); return;
    }
    if (!left.length) {
      push(b, `${sd.nm} não tem mais Pokémon para lutar!`);
      if (pKeys(b).every(q => isOut(sideOf(b, q)))) { b.st = 'fim'; b.end = 'B'; push(b, b.P.length > 1 ? 'Todo o grupo desmaiou…' : `${sd.nm} desmaiou…`, { k: 'end', win: 'B' }); }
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
