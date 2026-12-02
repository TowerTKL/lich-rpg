// Eventos que o Mestre abre para a mesa: Poké Mart (loja), Ginásio (com entrega de insígnia animada) e o uso de
// itens fora da batalha (Poção, Super Poção, Hiper Poção, Reviver) na aba Treinador.
// O jogador só pede (/pkx/bcmd/<t> com k:'loja' ou k:'item'); o aparelho do Mestre confere e grava.
// Dados: /pkx/loja {on,ts}; /pkx/gin {i,on,ts}; /pkx/insig {ts,b,para:[t]}; /pkx/evres/<t> {tx,k,req}.
import { LOJA, CURA, comprar, usarItem } from './eventos-regras.js';
import { TREINADORES_KANTO } from './treinadores.js';
import { SFX } from './sfx.js';

const CIDADES = ['Pewter', 'Cerulean', 'Vermilion', 'Celadon', 'Fuchsia', 'Saffron', 'Cinnabar', 'Viridian'];

export function installEventos(C) {
  const { esc, img, toast, FB } = C;
  const S = { loja: null, gin: null, bcmd: {}, pend: 0, seen: {} };
  const isMestre = () => !C.isP() && C.FBMODE() && C.canEdit();
  const BAG = () => Object.fromEntries((C.BAGITENS || []).map(([k, nm]) => [k, nm]));
  const nome = t => (C.TR()[t] || {}).nome || 'Treinador';
  const lider = i => (TREINADORES_KANTO[0][1][i] || [])[0] || 'Líder';
  const W = (p, v) => FB.write(p, v);
  const vez = (k, ts) => { if (!ts || S.seen[k] === ts) return false; let o = 0; try { o = +sessionStorage.getItem('dexEv:' + k) || 0; } catch (e) { } if (o === ts) { S.seen[k] = ts; return false; } S.seen[k] = ts; try { sessionStorage.setItem('dexEv:' + k, ts); } catch (e) { } return Date.now() - ts < 6 * 3600e3; };

  /* ======================= aparelho do Mestre: atende os pedidos ======================= */
  const feito = new Set();
  async function resp(t, tx, k, req) { S.ultimo = { tx, k }; await W('evres/' + t, { tx, k, req: req || 0, ts: Date.now() }).catch(() => { }); }
  async function executar(t, c) {
    const b = C.bagOf ? C.bagOf(t) : {};
    if (c.k === 'loja') {
      if (!(S.loja && S.loja.on)) return resp(t, 'A loja está fechada.', 'erro', c.ts);
      const r = comprar(b, c.itens); if (!r.ok) return resp(t, r.erro, 'erro', c.ts);
      await C.setBag(t, r.bag); C.journal && C.journal(t, 'cap', `Comprou no Poké Mart por ₽ ${r.total}`);
      return resp(t, `Compra feita por ₽ ${r.total}. Está na mochila!`, 'ok', c.ts);
    }
    if (c.k === 'item') {
      const n = +c.n; if (!C.teamOf(t).includes(n)) return resp(t, 'Esse Pokémon não está na equipe.', 'erro', c.ts);
      const m = C.mon(t, n), r = usarItem(b, c.it, m.hp, m.max); if (!r.ok) return resp(t, r.erro, 'erro', c.ts);
      await C.setBag(t, r.bag); await W(`hp/${t}/${n}`, r.hp >= m.max ? null : r.hp);
      return resp(t, `${m.nm} recuperou Vida: ${r.hp}/${m.max}.`, 'ok', c.ts);
    }
  }
  async function atender() {
    if (!isMestre()) return;
    for (const [t, c] of Object.entries(S.bcmd)) {
      if (!c || !/^(loja|item)$/.test(c.k) || !C.TR()[t] || feito.has(t + c.ts)) continue;
      feito.add(t + c.ts);
      try { await executar(t, c); } catch (e) { await resp(t, 'Não deu certo agora. Tente de novo.', 'erro', c.ts); }
      await W('bcmd/' + t, null).catch(() => { }); C.render();
    }
  }
  async function pedir(t, c) {
    if (isMestre()) { S.ultimo = null; await executar(t, { ...c, ts: Date.now() }); if (S.ultimo) toast((S.ultimo.k === 'erro' ? '⚠️ ' : '✔ ') + S.ultimo.tx); C.render(); return; }
    S.pend = Date.now();
    try { await FB.writeOpen('bcmd/' + t, { mv: -1, ts: S.pend, ...c }); } catch (e) { S.pend = 0; toast('Não deu para enviar. Confira a internet.'); return; }
    setTimeout(() => { if (S.pend && Date.now() - S.pend >= 14000) { S.pend = 0; toast('O Mestre precisa estar com a Pokédex aberta para isso.'); } }, 14500);
  }

  /* ======================= itens fora da batalha (aba Treinador) ======================= */
  C.itemBtns = (t, n) => {
    if (!C.FBMODE() || !C.bagOf) return '';
    const dono = C.isP() && C.ME() === t; if (!dono && !isMestre()) return '';
    const b = C.bagOf(t), m = C.mon(t, n), NM = BAG();
    const its = m.hp <= 0 ? (b.rev > 0 ? ['rev'] : []) : m.hp < m.max ? Object.keys(CURA).filter(k => b[k] > 0) : [];
    return its.map(k => `<button type="button" class="itb" data-item="${k}" data-itn="${n}" title="Usar ${esc(NM[k] || k)} (${b[k]} na mochila)">🧪 ${esc(NM[k] || k)}</button>`).join('');
  };
  C.itemBind = (root, t) => { if (!root) return; root.querySelectorAll('[data-item]').forEach(x => x.onclick = () => { x.disabled = true; pedir(t, { k: 'item', it: x.dataset.item, n: +x.dataset.itn }); }); };

  /* ======================= controles do Mestre (painel da esquerda) ======================= */
  C.eventosHTML = () => {
    const lab = C.labAberto && C.labAberto(), loja = !!(S.loja && S.loja.on), g = S.gin && S.gin.on ? S.gin : null;
    return `<button type="button" class="mp-ev${lab ? ' on' : ''}" data-ev="lab">🧪 Laboratório <small>${lab ? 'aberto' : 'fechado'}</small></button>
      <button type="button" class="mp-ev${loja ? ' on' : ''}" data-ev="loja">🛒 Poké Mart <small>${loja ? 'aberta' : 'fechada'}</small></button>
      <div class="mp-gin${g ? ' on' : ''}"><label for="mpgin">🏟️ Ginásio</label><select id="mpgin" ${g ? 'disabled' : ''}>${TREINADORES_KANTO[0][1].map(([nm], i) => `<option value="${i}" ${g && g.i === i ? 'selected' : ''}>${esc(CIDADES[i])} · ${esc(nm.replace(/^Líder |\s*\(.*\)$/g, ''))}</option>`).join('')}</select>
        ${g ? `<button type="button" data-ev="ginbat">⚔️ Preparar a batalha</button><button type="button" data-ev="insig">🏅 Entregar a insígnia</button><button type="button" data-ev="ginx">Fechar o ginásio</button>` : '<button type="button" data-ev="gin">Abrir o ginásio</button>'}</div>`;
  };
  C.eventosBind = root => {
    if (!root) return;
    root.querySelectorAll('[data-ev]').forEach(b => b.onclick = async () => {
      const k = b.dataset.ev;
      if (k === 'lab') return C.setLab && C.setLab(!(C.labAberto && C.labAberto()));
      if (k === 'loja') { const on = !(S.loja && S.loja.on); S.loja = on ? { on: 1, ts: Date.now() } : null; await W('loja', S.loja).catch(() => toast('Não deu para mudar a loja.')); toast(on ? '🛒 Poké Mart aberta para todos.' : 'Poké Mart fechada.'); return C.render(); }
      if (k === 'gin') { const i = +document.getElementById('mpgin').value; S.gin = { i, on: 1, ts: Date.now() }; await W('gin', S.gin).catch(() => { }); toast(`🏟️ Ginásio de ${CIDADES[i]} aberto.`); return C.render(); }
      if (k === 'ginx') { S.gin = null; await W('gin', null).catch(() => { }); return C.render(); }
      if (k === 'ginbat') { const l = TREINADORES_KANTO[0][1][S.gin.i]; C.arenaPreset && C.arenaPreset(l[0], l[1]); return; }
      if (k === 'insig') return entregar(b);
    });
  };
  async function entregar(btn) {
    const i = S.gin && S.gin.i; if (i == null) return;
    const sel = C.curT && C.curT(), para = sel && C.TR()[sel] ? [sel] : Object.keys(C.TR());
    if (btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.textContent = `Dar a ${para.length === 1 ? nome(para[0]) : 'todos (' + para.length + ')'}?`; return; }
    for (const t of para) { const T = C.TR()[t]; if (!T) continue; T.ins = (T.ins | 0) | (1 << i); await C.saveTr(t); C.journal && C.journal(t, 'ins', `Ganhou a Insígnia ${C.BADGE()[i][0]} de ${lider(i).replace(/\s*\(.*\)$/, '')}`); }
    await W('insig', { ts: Date.now(), b: i, para }).catch(() => { });
    SFX.badge && SFX.badge(); toast(`🏅 Insígnia ${C.BADGE()[i][0]} entregue.`); C.render();
  }

  /* ======================= cenas para os jogadores ======================= */
  const ov = document.createElement('div'); ov.className = 'ev-ov'; ov.hidden = true; ov.setAttribute('role', 'dialog'); document.body.appendChild(ov);
  const fechar = () => { ov.hidden = true; ov.className = 'ev-ov'; };
  function cenaLoja() {
    const t = C.ME(); if (!t || !C.bagOf) return;
    const b = C.bagOf(t), q = {};
    const draw = () => {
      const total = LOJA.reduce((s, [k, , p]) => s + (q[k] || 0) * p, 0);
      ov.innerHTML = `<div class="ev-box mart"><div class="ev-top">🛒 Poké Mart</div><p class="ev-hi">Olá! Bem-vindo ao Poké Mart. Em que posso ajudar?</p>
        <ul class="mart-l">${LOJA.map(([k, nm, p]) => `<li><span>${esc(nm)}</span><small>₽ ${p} · tem ${b[k] || 0}</small><span class="mart-q"><button type="button" data-q="${k}" data-d="-1" aria-label="Menos ${esc(nm)}">−</button><b>${q[k] || 0}</b><button type="button" data-q="${k}" data-d="1" aria-label="Mais ${esc(nm)}">+</button></span></li>`).join('')}</ul>
        <p class="mart-t">Total <b>₽ ${total}</b> · você tem <b>₽ ${b.money || 0}</b></p>
        <div class="ev-act"><button type="button" data-buy ${total && total <= (b.money || 0) ? '' : 'disabled'}>Comprar</button><button type="button" data-x>Sair da loja</button></div></div>`;
      ov.querySelectorAll('[data-q]').forEach(x => x.onclick = () => { const k = x.dataset.q; q[k] = Math.max(0, Math.min(99, (q[k] || 0) + +x.dataset.d)); SFX.menu && SFX.menu(); draw(); });
      ov.querySelector('[data-x]').onclick = fechar;
      ov.querySelector('[data-buy]').onclick = () => { pedir(t, { k: 'loja', itens: { ...q } }); fechar(); toast('🛒 Pedido enviado…'); };
    };
    draw(); ov.hidden = false; ov.className = 'ev-ov in';
  }
  function cenaGin(g) {
    const i = g.i, b = C.BADGE()[i];
    ov.innerHTML = `<div class="ev-box gin"><div class="ev-top">🏟️ Ginásio de ${esc(CIDADES[i])}</div><div class="gin-badge">${C.badgeSvg(b, true)}</div>
      <p class="ev-hi"><b>${esc(lider(i).replace(/\s*\(.*\)$/, ''))}</b> aceita o desafio de vocês! Vençam e a <b>Insígnia ${esc(b[0])}</b> será de vocês.</p>
      <div class="ev-act"><button type="button" data-x>Que comece a batalha!</button></div></div>`;
    ov.hidden = false; ov.className = 'ev-ov in'; SFX.ping && SFX.ping();
    ov.querySelector('[data-x]').onclick = fechar;
  }
  function cenaInsig(e) {
    const b = C.BADGE()[e.b];
    ov.innerHTML = `<div class="ev-box ins"><div class="ins-badge">${C.badgeSvg(b, true)}</div><h3>Insígnia ${esc(b[0])}!</h3><p class="ev-hi">${esc(nome(C.ME()))} recebeu a Insígnia ${esc(b[0])} de ${esc(lider(e.b).replace(/\s*\(.*\)$/, ''))}!</p><div class="ev-act"><button type="button" data-x>Uhul!</button></div></div>`;
    ov.hidden = false; ov.className = 'ev-ov in'; SFX.badge && SFX.badge(); setTimeout(() => SFX.caught && SFX.caught(), 600);
    ov.querySelector('[data-x]').onclick = fechar;
  }
  /* botão da loja na mochila do jogador */
  C.lojaBtn = () => S.loja && S.loja.on && C.isP() ? '<button type="button" class="mb-loja" data-loja>🛒 Poké Mart aberta</button>' : '';
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-loja]')) cenaLoja(); });

  const prevStart = C.hooks.start;
  C.hooks.start = () => {
    prevStart && prevStart(); if (!C.FBMODE()) return;
    const obj = v => (v && typeof v === 'object' ? v : null);
    FB.stream('loja', v => { S.loja = obj(v); if (S.loja && S.loja.on && C.isP() && vez('loja', S.loja.ts)) cenaLoja(); if (!S.loja && ov.querySelector('.mart')) fechar(); C.render(); }, () => { });
    FB.stream('gin', v => { S.gin = obj(v); if (S.gin && S.gin.on && C.isP() && vez('gin', S.gin.ts)) cenaGin(S.gin); C.render(); }, () => { });
    FB.stream('insig', v => { const e = obj(v); if (e && C.isP() && (e.para || []).includes(C.ME()) && vez('insig', e.ts)) cenaInsig(e); }, () => { });
    FB.stream('evres', v => { const r = (obj(v) || {})[C.ME()]; if (C.isP() && r && r.req && r.req === S.pend) { S.pend = 0; toast((r.k === 'erro' ? '⚠️ ' : '✔ ') + r.tx); if (r.k === 'ok') SFX.ping && SFX.ping(); } }, () => { });
    FB.stream('bcmd', v => { S.bcmd = obj(v) || {}; atender(); }, () => { });
  };
}
