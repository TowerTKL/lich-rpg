// Primeiro acesso do jogador: antes da Pokédex, o Professor conversa com ele no laboratório, o jogador
// escolhe o Pokémon inicial numa das três Poké Bolas da mesa e ganha a Pokédex.
// O jogador só pede (/pkx/bcmd/<treinador> com k:'inicial'); o aparelho do Mestre registra a captura,
// coloca o Pokémon na equipe e dá as primeiras Poké Bolas. O Mestre escolhe o nome do Professor e os
// três iniciais em Configurações (/pkx/inicial).
import { SFX } from './sfx.js';

export const INICIAL_PADRAO = { prof: 'Carvalho', ops: [1, 4, 7], lv: 5, pb: 5 };
const TIPO = { Grass: 'Planta', Fire: 'Fogo', Water: 'Água', Electric: 'Elétrico', Normal: 'Normal', Bug: 'Inseto', Poison: 'Veneno', Flying: 'Voador', Ground: 'Terra', Rock: 'Pedra', Fighting: 'Lutador', Psychic: 'Psíquico', Ghost: 'Fantasma', Ice: 'Gelo', Dragon: 'Dragão', Fairy: 'Fada' };
const COR = { Planta: '#4caf50', Fogo: '#f07a2a', 'Água': '#3c8fe0', 'Elétrico': '#e7b800' };

/* Professor em pixel art (desenho próprio: jaleco, óculos, cabelo castanho) */
export const PROF = (() => {
  const M = [
    '.....HHHHHH.....', '....HHHHHHHH....', '...HHHHHHHHHH...', '...HHSSSSSSHH...', '...HSSSSSSSSH...', '...SGGSSSSGGS...', '...SGWSSSSGWS...',
    '...SSSSSSSSSS...', '....SSSMMSSS....', '.....SSSSSS.....', '...CCCCTTCCCC...', '..CCCCCTTCCCCC..', '.CCCCCCRRCCCCCC.', '.CCSCCCRRCCCSCC.',
    '.CC.SCCRRCCS.CC.', '.SS..CCCCCC..SS.', '.....CCCCCC.....', '.....PPPPPP.....', '.....PP..PP.....', '.....PP..PP.....', '....KKK..KKK....',
  ];
  const c = { H: '#7a4a24', S: '#f2c79a', G: '#2b2b2b', W: '#ffffff', M: '#b5654a', C: '#f6f6f6', T: '#4a6fa5', R: '#c0392b', P: '#5b5b66', K: '#2a2a2a' };
  let r = '';
  M.forEach((row, y) => [...row].forEach((ch, x) => { if (c[ch]) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${c[ch]}"/>`; }));
  return `<svg viewBox="0 0 16 21" shape-rendering="crispEdges" aria-hidden="true">${r}<rect x="2" y="11" width="12" height="9" fill="none" stroke="#9aa3ad" stroke-width=".25"/></svg>`;
})();
const BOLA = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#fff" stroke="#222" stroke-width="1.6"/><path d="M1 10a9 9 0 0 1 18 0z" fill="#e3242b" stroke="#222" stroke-width="1.6"/><path d="M1 10h18" stroke="#222" stroke-width="1.6"/><circle cx="10" cy="10" r="2.8" fill="#fff" stroke="#222" stroke-width="1.4"/></svg>';
const DEX = '<svg viewBox="0 0 60 80" aria-hidden="true"><rect x="2" y="2" width="56" height="76" rx="6" fill="#d8202f" stroke="#6b0710" stroke-width="3"/><circle cx="15" cy="15" r="8" fill="#8fd3ff" stroke="#fff" stroke-width="2.5"/><circle cx="30" cy="10" r="2.5" fill="#ff5a5a"/><circle cx="37" cy="10" r="2.5" fill="#ffd23f"/><circle cx="44" cy="10" r="2.5" fill="#5bd16b"/><rect x="10" y="28" width="40" height="28" rx="3" fill="#dfe6ea" stroke="#222" stroke-width="2"/><rect x="14" y="32" width="32" height="20" fill="#5cb8f7"/><circle cx="16" cy="66" r="4" fill="#222"/><rect x="28" y="63" width="22" height="6" rx="2" fill="#2e8b3c"/></svg>';

export function installInicial(C) {
  const { esc, toast, FB } = C;
  const S = { cfg: { ...INICIAL_PADRAO }, bcmd: {}, open: false, loaded: false };
  const me = () => C.isP() ? C.ME() : null;
  const doneKey = t => 'dexIni:' + t;
  const tipos = n => (C.byNo(n).t || []).map(t => TIPO[t] || t);
  const nm = n => C.byNo(n).nm;

  /* ---------- o aparelho do Mestre atende o pedido ---------- */
  const handling = new Set();
  async function atender() {
    if (C.isP() || !C.canEdit()) return;
    for (const [t, c] of Object.entries(S.bcmd)) {
      if (!c || c.k !== 'inicial' || !C.TR()[t] || handling.has(t + c.ts)) continue;
      const n = +c.n; if (!(n >= 1 && n <= 151)) continue;
      handling.add(t + c.ts);
      try {
        await C.registerCapture(t, n, S.cfg.lv || 5);
        if (!C.teamOf(t).length) { C.setEQP(t, [n]); await FB.write('eqp/' + t, [n]); }
        if (S.cfg.pb && C.bagOf && C.setBag) { const b = C.bagOf(t); await C.setBag(t, { ...b, pb: (b.pb || 0) + S.cfg.pb }); }
        C.journal && C.journal(t, 'cap', `Escolheu ${nm(n)} como Pokémon inicial e ganhou a Pokédex`);
        await FB.write('bcmd/' + t, null);
        toast(`${(C.TR()[t] || {}).nome || 'Um jogador'} escolheu ${nm(n)} como inicial!`);
        C.render();
      } catch (e) { handling.delete(t + c.ts); }
    }
  }

  /* ---------- a cena ---------- */
  const ov = document.createElement('div'); ov.className = 'ini-ov'; ov.hidden = true; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Laboratório do Professor');
  document.body.appendChild(ov);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let skipType = false;
  async function say(t, { tap = true } = {}) {
    const box = ov.querySelector('.ini-say'), tx = box.querySelector('p'), more = box.querySelector('.ini-more');
    more.hidden = true; tx.textContent = ''; skipType = false;
    for (let k = 0; k < t.length; k++) { if (skipType) { tx.textContent = t; break; } tx.textContent = t.slice(0, k + 1); if (k % 2 === 0) await wait(22); }
    if (!tap) return;
    more.hidden = false;
    await new Promise(r => { const go = e => { e.preventDefault(); box.removeEventListener('click', go); document.removeEventListener('keydown', key); SFX.menu && SFX.menu(); r(); }; const key = e => { if (e.key === 'Enter' || e.key === ' ') go(e); }; box.addEventListener('click', go); document.addEventListener('keydown', key); });
  }
  function choice(opts) {
    const box = ov.querySelector('.ini-opts');
    box.innerHTML = opts.map((o, i) => `<button type="button" data-i="${i}">${esc(o)}</button>`).join(''); box.hidden = false;
    box.querySelector('button').focus();
    return new Promise(r => box.querySelectorAll('button').forEach(b => b.onclick = () => { SFX.menu && SFX.menu(); box.hidden = true; r(+b.dataset.i); }));
  }
  function pickBall() {
    ov.classList.add('pick');
    return new Promise(r => ov.querySelectorAll('.ini-ball').forEach(b => b.onclick = () => { ov.classList.remove('pick'); r(+b.dataset.n); }));
  }

  async function cena(t, { preview = false } = {}) {
    if (S.open) return; S.open = true;
    const tr = C.TR()[t] || { nome: 'Treinador' }, nome = tr.nome || 'Treinador', prof = 'Professor ' + (S.cfg.prof || INICIAL_PADRAO.prof);
    const ops = (S.cfg.ops || INICIAL_PADRAO.ops).map(Number).filter(n => n >= 1 && n <= 151).slice(0, 3);
    ov.innerHTML = `<div class="ini-lab"><div class="ini-wall"><i></i><i></i><i></i></div>
      <div class="ini-prof">${PROF}</div>
      <div class="ini-table">${ops.map(n => `<button type="button" class="ini-ball" data-n="${n}" aria-label="Poké Bola de ${esc(nm(n))}">${BOLA}<img src="${C.img(n)}" alt=""></button>`).join('')}</div>
      <div class="ini-dex">${DEX}</div>
      <div class="ini-say"><b>${esc(prof)}</b><p></p><span class="ini-more" hidden>▼</span></div>
      <div class="ini-opts" hidden></div>
      ${preview ? '<button type="button" class="ini-x">Fechar a prévia</button>' : ''}</div>`;
    ov.hidden = false; ov.className = 'ini-ov in';
    document.body.classList.add('ini-on');
    const x = ov.querySelector('.ini-x'); if (x) x.onclick = () => fechar();
    await wait(700);
    await say(`Olá, ${nome}! Bem-vindo ao mundo dos Pokémon!`);
    await say(`Meu nome é ${S.cfg.prof || INICIAL_PADRAO.prof}. As pessoas me chamam de Professor Pokémon.`);
    await say('Este mundo é cheio de criaturas chamadas Pokémon. Algumas pessoas lutam ao lado delas; outras só querem a sua amizade.');
    await say(`Hoje começa a sua jornada, ${nome}! Nesta mesa há três Poké Bolas, e cada uma guarda um Pokémon.`);
    let n = 0;
    for (; ;) {
      say('Pode escolher. Qual deles vai ser o seu parceiro?', { tap: false });
      n = await pickBall();
      ov.querySelectorAll('.ini-ball').forEach(b => b.classList.toggle('on', +b.dataset.n === n));
      SFX.ballOut && SFX.ballOut(); await wait(250); SFX.cry && SFX.cry(n);
      const ty = tipos(n);
      await say(`Ah, o ${nm(n).toUpperCase()}! Um Pokémon do tipo ${ty.join(' e ')}. Você quer ele?`, { tap: false });
      if (await choice(['Sim, quero!', 'Deixa eu ver os outros']) === 0) break;
      ov.querySelectorAll('.ini-ball').forEach(b => b.classList.remove('on'));
    }
    ov.querySelectorAll('.ini-ball').forEach(b => b.classList.toggle('gone', +b.dataset.n !== n));
    if (!preview) {
      try { localStorage.setItem(doneKey(t), String(n)); } catch (e) { }
      try { await FB.writeOpen('bcmd/' + t, { k: 'inicial', n, mv: -1, ts: Date.now() }); } catch (e) { toast('Não deu para avisar o Mestre agora. Confira a internet.'); }
    }
    SFX.caught && SFX.caught();
    await say(`${nome} recebeu ${nm(n).toUpperCase()}!`);
    await say(`Este ${nm(n)} parece animado! Cuide bem dele, e ele vai cuidar de você.`);
    await say('Ah, já ia esquecendo! Tenho mais uma coisa para você…');
    ov.classList.add('ini-dexon'); SFX.shine && SFX.shine();
    await say('Esta é a POKÉDEX! Ela registra os dados de cada Pokémon que você vir ou capturar.');
    await say('O meu sonho é um guia completo de todos os Pokémon do mundo. Conto com você!');
    SFX.badge && SFX.badge();
    await say(`${nome} recebeu a POKÉDEX!`);
    if (S.cfg.pb) await say(`E leve também estas ${S.cfg.pb} Poké Bolas. Boa sorte, ${nome}!`);
    ov.classList.add('zoom'); await wait(1100);
    fechar(!preview);
  }
  function fechar(depois) { ov.hidden = true; ov.className = 'ini-ov'; ov.innerHTML = ''; S.open = false; document.body.classList.remove('ini-on'); C.render && C.render(); if (depois) setTimeout(() => C.tutorialAuto && C.tutorialAuto(), 900); }
  C.inicialPreview = () => cena(me() || Object.keys(C.TR())[0] || '', { preview: true });
  C.inicialAberto = () => S.open;
  C.inicialCfg = () => S.cfg;
  C.inicialPendente = () => {
    const t = me(); if (!t || !C.FBMODE()) return false;
    try { if (localStorage.getItem(doneKey(t)) || localStorage.getItem('dexSemInicial') === '1') return false; } catch (e) { }
    const reg = (C.TREG() || {})[t] || {};
    return !Object.values(reg).some(v => v === 2) && !C.teamOf(t).length;
  };

  /* quando mostrar: jogador entrou, já carregou os dados e ainda não tem nenhum Pokémon */
  function check() {
    const t = me(); if (!t || S.open || !C.FBMODE() || !S.loaded) return;
    if (!C.TR()[t]) return;
    try { if (localStorage.getItem(doneKey(t)) || localStorage.getItem('dexSemInicial') === '1') return; } catch (e) { }
    if (S.bcmd[t] && S.bcmd[t].k === 'inicial') return;
    const reg = (C.TREG() || {})[t] || {};
    if (Object.values(reg).some(v => v === 2) || C.teamOf(t).length) { try { localStorage.setItem(doneKey(t), 'ja'); } catch (e) { } return; }
    const tm = document.getElementById('tmodal'); if (tm && !tm.hidden) return;
    cena(t);
  }
  setInterval(check, 1500);

  /* ---------- configuração do Mestre ---------- */
  const opts = sel => Array.from({ length: 151 }, (_, i) => `<option value="${i + 1}" ${i + 1 === sel ? 'selected' : ''}>${esc(nm(i + 1))}</option>`).join('');
  C.inicialCfgHTML = () => `<h4 class="pf-h">Primeiro acesso dos jogadores</h4>
    <label class="pf-vol">Professor <input data-ini="prof" maxlength="20" value="${esc(S.cfg.prof || '')}" placeholder="Carvalho"></label>
    <div class="pf-row ini-cfg">${[0, 1, 2].map(i => `<select data-ini="op${i}" aria-label="Inicial ${i + 1}">${opts(+(S.cfg.ops || [])[i] || INICIAL_PADRAO.ops[i])}</select>`).join('')}</div>
    <div class="pf-row"><button type="button" data-ini="ver">▶ Ver a cena do inicial</button></div>`;
  C.inicialCfgBind = o => {
    const save = () => { const v = { prof: (o.querySelector('[data-ini=prof]').value.trim() || INICIAL_PADRAO.prof).slice(0, 20), ops: [0, 1, 2].map(i => +o.querySelector(`[data-ini=op${i}]`).value), lv: S.cfg.lv || 5, pb: S.cfg.pb ?? 5 }; S.cfg = v; if (C.FBMODE() && C.canEdit()) FB.write('inicial', v).catch(() => toast('Não deu para salvar. Confira a conta do Mestre (🔑).')); };
    o.querySelectorAll('[data-ini=prof],[data-ini^=op]').forEach(x => x.onchange = save);
    const ver = o.querySelector('[data-ini=ver]'); if (ver) ver.onclick = () => { o.querySelector('.pf-close')?.click(); C.inicialPreview(); };
  };

  const prevStart = C.hooks.start;
  C.hooks.start = () => {
    prevStart && prevStart(); if (!C.FBMODE()) return;
    FB.stream('bcmd', v => { S.bcmd = v && typeof v === 'object' ? v : {}; if (!S.loaded) setTimeout(() => { S.loaded = true; }, 3000); atender(); }, () => { });
    FB.stream('inicial', v => { if (v && typeof v === 'object') S.cfg = { ...INICIAL_PADRAO, ...v, ops: Object.values(v.ops || INICIAL_PADRAO.ops) }; }, () => { });
  };
}
