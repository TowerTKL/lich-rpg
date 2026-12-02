// Tabela do Mato editável pelo Mestre: em cada lugar, quais Pokémon aparecem em cada faixa do d100 e a faixa
// de nível. As mudanças valem para a mesa toda (/pkx/mato/<índice do lugar>) e dá para voltar à tabela original.
// As faixas são as da Pokédex: 1–45 comum, 46–75 comum, 76–92 incomum, 93–97 raro, 98–99 evoluído, 100 shiny.
const FAIXAS = [['1–45', 'Comum'], ['46–75', 'Comum'], ['76–92', 'Incomum'], ['93–97', 'Raro'], ['98–99', 'Evoluído']];

export function installMatoTabela(C) {
  const { esc, toast, FB } = C;
  const R = C.REGS; if (!R) return;
  const ORIG = R.map(x => [x[1], [...x[2]]]);
  const S = { over: {}, edit: false };
  const nomeOk = nm => C.P.some(p => p.nm.toLowerCase() === String(nm).trim().toLowerCase());
  const canon = nm => (C.P.find(p => p.nm.toLowerCase() === String(nm).trim().toLowerCase()) || {}).nm;
  function aplicar() {
    R.forEach((x, i) => {
      const o = S.over[i];
      if (o && Array.isArray(o.s) && o.s.length === 5 && o.s.every(nomeOk) && /^\d+–\d+$/.test(o.nv || '')) { x[1] = o.nv; x[2] = o.s.map(canon); }
      else { x[1] = ORIG[i][0]; x[2] = [...ORIG[i][1]]; }
    });
  }

  const prev = C.hooks.afterRender;
  C.hooks.afterRender = () => {
    prev && prev();
    if (C.tab() !== 'mato' || C.isP()) return;
    const sel = document.getElementById('rt'), out = document.getElementById('omato'); if (!sel || !out) return;
    const i = +sel.value, x = R[i], mudou = !!S.over[i];
    let box = document.querySelector('.mt-tab');
    if (!box) { box = document.createElement('div'); box.className = 'mt-tab'; out.parentElement.insertBefore(box, out); }
    const pode = !C.FBMODE() || C.canEdit();
    if (!S.edit) {
      box.innerHTML = `<details><summary>📋 Tabela de ${esc(x[0])}${mudou ? ' <small>(sua versão)</small>' : ''}</summary><table><tbody>${FAIXAS.map(([d, t], k) => `<tr><td>${d}</td><td>${t}</td><td><b>${esc(x[2][k])}</b></td></tr>`).join('')}<tr><td>100</td><td>Shiny</td><td><b>${esc(x[2][0])}</b> ✦ shiny</td></tr></tbody></table><p class="note">Nível ${esc(x[1])}${pode ? '' : ''}</p>${pode ? `<button type="button" data-mted>✏️ Editar a tabela</button>${mudou ? '<button type="button" data-mtrs>Voltar à original</button>' : ''}` : ''}</details>`;
    } else {
      const [lo, hi] = x[1].split('–').map(Number);
      box.innerHTML = `<form class="mt-form"><b>Tabela de ${esc(x[0])}</b>${FAIXAS.map(([d, t], k) => `<label>${d} · ${t}<input list="mtlist" value="${esc(x[2][k])}" data-mts="${k}" required></label>`).join('')}
        <div class="mt-nv"><label>Nível de <input type="number" min="1" max="100" value="${lo}" data-mtlo></label><label>até <input type="number" min="1" max="100" value="${hi}" data-mthi></label></div>
        <datalist id="mtlist">${C.P.map(p => `<option value="${esc(p.nm)}">`).join('')}</datalist>
        <div class="mt-act"><button type="submit">Salvar para a mesa</button><button type="button" data-mtx>Cancelar</button></div></form>`;
    }
    const q = s => box.querySelector(s);
    const det = q('details'); if (det && S.aberto) det.open = true; if (det) det.ontoggle = () => { S.aberto = det.open; };
    const ed = q('[data-mted]'); if (ed) ed.onclick = () => { S.edit = true; C.render(); };
    const rs = q('[data-mtrs]'); if (rs) rs.onclick = async () => { delete S.over[i]; aplicar(); if (C.FBMODE()) await FB.write('mato/' + i, null).catch(() => { }); toast('Tabela original de volta.'); C.render(); };
    const cx = q('[data-mtx]'); if (cx) cx.onclick = () => { S.edit = false; C.render(); };
    const f = q('.mt-form'); if (f) f.onsubmit = async e => {
      e.preventDefault();
      const s = [...f.querySelectorAll('[data-mts]')].map(inp => inp.value.trim());
      const ruim = s.find(nm => !nomeOk(nm)); if (ruim) return toast(`“${ruim}” não é um Pokémon de Kanto.`);
      let a = Math.max(1, Math.min(100, +q('[data-mtlo]').value || 1)), b = Math.max(1, Math.min(100, +q('[data-mthi]').value || a)); if (b < a) [a, b] = [b, a];
      S.over[i] = { s: s.map(canon), nv: `${a}–${b}` }; aplicar(); S.edit = false; S.aberto = true;
      if (C.FBMODE()) { try { await FB.write('mato/' + i, S.over[i]); toast('Tabela salva para a mesa.'); } catch (x2) { toast('Não deu para salvar. Confira a conta do Mestre (🔑).'); } }
      C.render();
    };
    sel.addEventListener('change', () => { S.edit = false; setTimeout(() => C.render(), 0); }, { once: true });
  };

  const prevStart = C.hooks.start;
  C.hooks.start = () => {
    prevStart && prevStart(); if (!C.FBMODE()) return;
    FB.stream('mato', v => { S.over = {}; if (v && typeof v === 'object') for (const [k, o] of Object.entries(v)) if (o) S.over[+k] = o; aplicar(); if (C.tab() === 'mato') C.render(); }, () => { });
  };
}
