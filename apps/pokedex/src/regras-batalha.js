// Regras da batalha de RPG (sem tela, dá para testar).
// A batalha mora em /pkx/bat e só o aparelho do Mestre grava nela. O jogador manda o comando em
// /pkx/bcmd/<treinador> ({k, mv, it, j, ts}) e o Mestre resolve com step().
//
// bat = { id, st:'on'|'fim', kind:'selv'|'trein', ter, turn:'A'|'B', need:null|'A', end:null|'A'|'B'|'cap'|'fuga',
//         A:{t, nm, i, team:[{n,lv,hp,max,nm}]},      ← o treinador do jogador
//         B:{nm, i, team:[...], wild, sh, live},       ← Pokémon selvagem ou treinador do Mestre
//         log:[{tx, t, fx?, h:[hpA, hpB], ia, ib}], lc, capB }

export const BALLS = { pb: ['Poké Bola', 0], gb: ['Great Ball', 3], ub: ['Ultra Ball', 6], mb: ['Master Ball', 99] };
export const POTIONS = { pot: ['Poção', 20], spot: ['Super Poção', 50], hpot: ['Hiper Poção', 200], rev: ['Reviver', 0] };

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
export const other = k => k === 'A' ? 'B' : 'A';

/* dificuldade e bônus de captura (o mesmo do encontro ao vivo, com a Vida que o Pokémon tem agora) */
export function captureRoll({ spMod }, foe, ballK, extra = 3, rnd = Math.random) {
  const ball = BALLS[ballK] || BALLS.pb, pct = foe.hp / foe.max;
  const dc = 8 + Math.floor(foe.lv / 2) + (spMod ? spMod(foe.n) : 0) + (foe.sh ? 2 : 0);
  if (ball[1] === 99) return { ok: true, shakes: 3, dc, r: 20, bonus: 0, flee: false };
  const bonus = ball[1] + (pct <= .2 ? 6 : pct <= .5 ? 3 : 0) + extra, r = d(rnd, 20);
  const ok = r !== 1 && r + bonus >= dc, flee = !ok && r === 1;
  return { ok, flee, r, bonus, dc, shakes: ok ? 3 : flee ? 0 : Math.min(2, Math.max(0, Math.floor((r + bonus - dc + 8) / 4))) };
}

/* começa a batalha: quem tem mais Agilidade age primeiro */
export function newBattle(C, { A, B, kind, ter = 'grama', capB = 3, live = false }) {
  const a = act(A), b = act(B), sa = C.st(C.byNo(a.n), a.lv).AGI, sb = C.st(C.byNo(b.n), b.lv).AGI, first = sa >= sb ? 'A' : 'B';
  const intro = kind === 'selv' ? `Um ${b.nm.replace(/ selvagem$/, '')} selvagem apareceu!` : `${B.nm} quer batalhar!`;
  const bat = { id: 'b' + Date.now().toString(36), st: 'on', kind, ter, turn: first, need: null, end: null, A, B, capB, live, lc: Date.now(), t: Date.now(), log: [] };
  push(bat, intro, { k: 'in', s: 'B' });
  if (kind === 'trein') push(bat, `${B.nm} enviou ${b.nm}!`, { k: 'out', s: 'B' });
  push(bat, `Vai, ${a.nm}!`, { k: 'out', s: 'A' });
  if (first === 'B' && kind === 'selv') push(bat, `${b.nm} é mais rápido!`);
  return bat;
}

function push(b, tx, fx) {
  b.log = [...(b.log || []), { tx, t: Date.now(), fx: fx || null, h: [act(b.A).hp, act(b.B).hp], ia: b.A.i, ib: b.B.i }].slice(-40);
}

/* resolve uma ação. Devolve {bat, fx} com os efeitos que precisam ser gravados fora da batalha.
   ação: {side, k:'mv'|'bag'|'troca'|'fuga'|'hp'|'pass'|'narra'|'sai', mv, it, j, v, tx} */
export function step(C, bat, ac, rnd = Math.random) {
  const b = JSON.parse(JSON.stringify(bat)), fx = [], side = ac.side || 'A';
  const fail = msg => ({ bat, fx: [], err: msg });
  if (b.st === 'fim' && !['narra', 'hp'].includes(ac.k)) return fail('A batalha já acabou.');
  const me = b[side], foeK = other(side), foe = b[foeK];
  const hpFx = sd => { if (sd === 'A' && b.A.t) { const x = act(b.A); fx.push({ k: 'hp', t: b.A.t, n: x.n, v: x.hp }); } };
  const done = () => { b.lc = Date.now(); return { bat: b, fx }; };

  // ferramentas do Mestre: não gastam a vez
  if (ac.k === 'narra') { push(b, String(ac.tx || '').slice(0, 200)); return done(); }
  if (ac.k === 'hp') { const x = act(b[side]); x.hp = Math.max(0, Math.min(x.max, Math.round(+ac.v))); push(b, `${x.nm}: ${x.hp}/${x.max} de Vida.`, { k: 'adj', s: side }); hpFx(side); if (x.hp <= 0) faint(side); else if (b.need === side && x.hp > 0) b.need = null; return done(); }
  if (ac.k === 'pass') { b.turn = other(b.turn); push(b, `Vez de ${act(b[b.turn]).nm}.`); return done(); }
  if (ac.k === 'sai') { b.st = 'fim'; b.end = ac.end || null; push(b, ac.tx || 'A batalha foi encerrada.'); return done(); }

  if (b.need && !(ac.k === 'troca' && side === b.need)) return fail(`${b[b.need].nm || 'O treinador'} precisa escolher o próximo Pokémon.`);
  if (!b.need && b.turn !== side) return fail('Não é a vez deste lado.');

  if (ac.k === 'mv') {
    const known = C.knownIdx(act(me).n, act(me).lv);
    if (!known.includes(+ac.mv)) return fail('Este Pokémon não conhece esse golpe.');
    const res = attack(C, act(me), act(foe), +ac.mv, rnd), tgt = act(foe);
    tgt.hp = Math.max(0, tgt.hp - res.dmg);
    push(b, res.txt, { k: res.hit ? 'hit' : res.fx ? 'fxmv' : 'miss', s: side, dmg: res.dmg, mul: res.mul, crit: res.crit, ty: res.ty, roll: `d20 ${res.r} + ${res.a} = ${res.tot} contra CD ${res.cd}` });
    hpFx(foeK);
    if (tgt.hp <= 0) faint(foeK); else b.turn = foeK;
    return done();
  }
  if (ac.k === 'troca') {
    const j = +ac.j, forced = b.need === side;
    if (!me.team[j] || me.team[j].hp <= 0 || j === me.i) return fail('Escolha um Pokémon que ainda pode lutar.');
    const old = act(me); me.i = j;
    if (!forced && old.hp > 0) push(b, side === 'A' ? `Volte, ${old.nm}!` : `${me.nm} recolheu ${old.nm}.`, { k: 'back', s: side });
    push(b, side === 'A' ? `Vai, ${act(me).nm}!` : `${me.nm} enviou ${act(me).nm}!`, { k: 'out', s: side });
    if (forced) b.need = null; else b.turn = foeK;
    return done();
  }
  if (ac.k === 'fuga') {
    if (b.kind !== 'selv') return fail('Não dá para fugir de uma batalha de treinador!');
    const sa = C.st(C.byNo(act(me).n), act(me).lv).AGI, sf = C.st(C.byNo(act(foe).n), act(foe).lv).AGI, r = d(rnd, 20);
    if (r + sa >= 10 + sf) { b.st = 'fim'; b.end = 'fuga'; push(b, 'Fugiu sem problemas!', { k: 'run', ok: true, roll: `d20 ${r} + ${sa} contra ${10 + sf}` }); }
    else { push(b, 'Não conseguiu fugir!', { k: 'run', ok: false, roll: `d20 ${r} + ${sa} contra ${10 + sf}` }); b.turn = foeK; }
    return done();
  }
  if (ac.k === 'bag') {
    const it = ac.it;
    if (BALLS[it]) {
      if (side !== 'A' || b.kind !== 'selv') return fail(b.kind !== 'selv' ? 'Não dá para capturar o Pokémon de outro treinador!' : 'Só o jogador usa Poké Bolas.');
      const f = act(foe), cr = captureRoll(C, f, it, b.capB ?? 3, rnd);
      fx.push({ k: 'bag', t: b.A.t, it, d: -1 });
      push(b, `${b.A.nm} usou ${BALLS[it][0]}!`, { k: 'ball', s: 'B', it, ok: cr.ok, shakes: cr.shakes, roll: cr.bonus === 0 && cr.ok ? 'Master Ball' : `d20 ${cr.r} + ${cr.bonus} contra ${cr.dc}` });
      if (cr.ok) { b.st = 'fim'; b.end = 'cap'; push(b, `Peguei! ${f.nm.replace(/ selvagem$/, '')} foi capturado!`, { k: 'cap' }); fx.push({ k: 'cap', t: b.A.t, n: f.n, lv: f.lv }); }
      else if (cr.flee) { b.st = 'fim'; b.end = 'fuga'; push(b, `Ah, não! O Pokémon escapou e fugiu!`, { k: 'flee', s: 'B' }); }
      else { push(b, ['Ah, não! O Pokémon escapou!', 'Quase! Estava quase lá!', 'Droga! Foi por pouco!'][cr.shakes] || 'Escapou!'); b.turn = foeK; }
      return done();
    }
    const p = POTIONS[it]; if (!p) return fail('Item desconhecido.');
    const j = ac.j == null ? me.i : +ac.j, x = me.team[j]; if (!x) return fail('Escolha um Pokémon.');
    if (it === 'rev') { if (x.hp > 0) return fail(`${x.nm} não está desmaiado.`); x.hp = Math.ceil(x.max / 2); }
    else { if (x.hp <= 0) return fail(`${x.nm} está desmaiado. Use Reviver.`); if (x.hp >= x.max) return fail(`${x.nm} já está com a Vida cheia.`); x.hp = Math.min(x.max, x.hp + p[1]); }
    if (side === 'A' && b.A.t) { fx.push({ k: 'bag', t: b.A.t, it, d: -1 }); fx.push({ k: 'hp', t: b.A.t, n: x.n, v: x.hp }); }
    push(b, `${me.nm} usou ${p[0]}! ${x.nm} recuperou Vida.`, { k: 'heal', s: side, j });
    b.turn = foeK;
    return done();
  }
  return fail('Ação desconhecida.');

  function faint(k) {
    const sd = b[k], x = act(sd);
    push(b, `${x.nm} desmaiou!`, { k: 'faint', s: k });
    const left = aliveIdx(sd);
    if (!left.length) {
      b.st = 'fim'; b.end = other(k);
      push(b, k === 'B' ? (b.kind === 'trein' ? `Você venceu ${b.B.nm}!` : 'Você venceu!') : `${b.A.nm} não tem mais Pokémon para lutar… e desmaiou!`, { k: 'end', win: other(k) });
      return;
    }
    if (k === 'A') { b.need = 'A'; b.turn = 'A'; push(b, 'Escolha o próximo Pokémon.'); }
    else { sd.i = left[0]; push(b, `${sd.nm} enviou ${act(sd).nm}!`, { k: 'out', s: 'B' }); b.turn = 'B'; }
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
