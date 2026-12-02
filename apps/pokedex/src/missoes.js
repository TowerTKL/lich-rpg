// Nível do treinador com missões e prêmios.
// O aparelho do Mestre confere as missões automáticas (capturas, insígnias, níveis, lendários…), soma a XP de
// treinador, sobe o nível e põe os prêmios na mochila. O Mestre também cria missões próprias e marca como feitas.
// Dados: trainers/<t>.txp (XP total), .nv (nível), .mis ({id: data}); /pkx/mis = missões do Mestre;
// /pkx/tlvup = último aviso de nível (o jogador vê a tela de prêmio).
import { MISSOES, TIERS, NV_MAX, nivelDe, txpBase, cumprida, premiosEntre, premioDe } from './missoes-regras.js';
import { evolutionsOf } from './batalha.js';
import { SFX } from './sfx.js';

export function installMissoes(C) {
  const { esc, byNo, img, toast, FB } = C;
  const S = { custom: {}, seen: 0, ok: false };
  try { S.seen = +(sessionStorage.getItem('dexTlvSeen') || 0); } catch (e) { }
  const isMestre = () => !C.isP() && C.FBMODE() && C.canEdit();
  const NOMES = Object.fromEntries((C.BAGITENS || []).map(([k, nm]) => [k, nm]));
  const premioTx = p => Object.entries(p || {}).map(([k, v]) => k === 'money' ? `₽ ${v}` : `${v} ${NOMES[k] || k}`).join(', ');
  // espécies que são evolução de outra (para a missão "ter um Pokémon evoluído")
  const EVOLUIDOS = new Set(); for (const p of C.P) for (const e of evolutionsOf(p)) EVOLUIDOS.add(e.nm);

  const ctxDe = t => {
    const T = C.TR()[t] || {}, caps = C.capOf(t), lvs = T.lvs || {};
    let ins = 0; for (let i = 0; i < 8; i++) if ((T.ins | 0) >> i & 1) ins++;
    return { caps, ins, team: C.teamOf(t).length, lvMax: caps.reduce((m, n) => Math.max(m, lvs[n] || 5), 0), shiny: caps.filter(n => (T.sh || {})[n]).length, evoluidos: caps.filter(n => EVOLUIDOS.has(byNo(n).nm)).length };
  };
  const todas = () => [...MISSOES, ...Object.entries(S.custom).map(([id, m]) => ({ id: 'c_' + id, tier: m.tier in TIERS ? m.tier : 'media', xp: Math.max(0, Math.round(+m.xp || 0)), tx: String(m.tx || 'Missão do Mestre').slice(0, 80), custom: true }))];

  /* soma XP de treinador, sobe o nível e entrega os prêmios (aparelho do Mestre) */
  async function ganhar(t, xp, motivo, marca) {
    const T = C.TR()[t]; if (!T) return;
    const de = Math.max(1, T.nv || 1);
    T.txp = Math.max(0, (T.txp || 0) + xp); if (marca) T.mis = { ...(T.mis || {}), [marca]: Date.now() };
    const para = Math.max(de, nivelDe(T.txp).nv); T.nv = para;
    await C.saveTr(t);
    C.journal && C.journal(t, 'ins', `${motivo}: +${xp} XP de treinador`);
    if (para > de) {
      const p = premiosEntre(de, para);
      if (C.bagOf && C.setBag && Object.keys(p).length) { const b = { ...C.bagOf(t) }; for (const [k, v] of Object.entries(p)) b[k] = (b[k] || 0) + v; await C.setBag(t, b); }
      C.journal && C.journal(t, 'ins', `Subiu para o nível ${para} de treinador e ganhou: ${premioTx(p)}`);
      await FB.write('tlvup', { t, de, para, p, ts: Date.now() }).catch(() => { });
      toast(`🏅 ${T.nome} chegou ao nível ${para} de treinador!`);
    }
  }
  let ocupado = false;
  async function conferir() {
    if (!isMestre() || ocupado || !S.ok) return; ocupado = true;
    try {
      for (const t of Object.keys(C.TR())) {
        const c = ctxDe(t);
        for (const m of MISSOES) { const T = C.TR()[t]; if (T && !(T.mis || {})[m.id] && cumprida(m, c)) await ganhar(t, m.xp, `Missão cumprida: ${m.tx}`, m.id); }
        const T = C.TR()[t]; if (T && nivelDe(T.txp || 0).nv > (T.nv || 1)) await ganhar(t, 0, 'Nível de treinador', null);
      }
    } finally { ocupado = false; }
  }
  setInterval(conferir, 5000);
  C.misConferir = conferir;

  /* o Mestre muda o nível direto (aba Treinador): ajusta a XP e entrega os prêmios dos níveis ganhos */
  C.setNivelTreinador = async (t, nv) => {
    const T = C.TR()[t]; if (!T) return; nv = Math.max(1, Math.min(NV_MAX, Math.round(+nv || 1)));
    const base = txpBase(nv);
    if (nv > (T.nv || 1)) await ganhar(t, Math.max(0, base - (T.txp || 0)), `O Mestre colocou no nível ${nv}`, null);
    else { T.txp = base; T.nv = nv; await C.saveTr(t); }
    C.render();
  };

  /* ---------- aba Treinador ---------- */
  C.misHTML = id => {
    if (!C.FBMODE()) return '';
    const T = C.TR()[id]; if (!T) return '';
    const nv = Math.max(1, T.nv || 1), n = nivelDe(T.txp || 0), c = ctxDe(id), feitas = T.mis || {}, m = isMestre();
    const prox = nv < NV_MAX ? premioDe(nv + 1) : null;
    const grupos = Object.keys(TIERS).map(k => {
      const ms = todas().filter(x => x.tier === k); if (!ms.length) return '';
      const ok = ms.filter(x => feitas[x.id]).length;
      return `<details class="mi-tier mi-${k}" ${S.abrir === k || (ok < ms.length && k === Object.keys(TIERS).find(tk => todas().some(x => x.tier === tk && !feitas[x.id]))) ? 'open' : ''}><summary>${TIERS[k]} <small>${ok}/${ms.length}</small></summary><ul>${ms.map(x => {
        const f = !!feitas[x.id], pr = x.prog ? x.prog(c) : null;
        return `<li class="${f ? 'ok' : ''}"><span>${f ? '✔' : '○'} ${esc(x.tx)}${!f && pr && pr[1] > 1 ? ` <small>${pr[0]}/${pr[1]}</small>` : ''}</span><b>+${x.xp}</b>${m && !f && x.custom ? `<button type="button" data-mok="${esc(x.id)}">Concluir</button>` : ''}${m && x.custom ? `<button type="button" class="mi-del" data-mdel="${esc(x.id.slice(2))}" title="Apagar esta missão para todos">✕</button>` : ''}</li>`;
      }).join('')}</ul></details>`;
    }).join('');
    return `<div class="xbt mi"><h3 class="th">🏅 Nível de treinador <span class="tnv">Nv. ${nv}</span></h3>
      ${nv < NV_MAX ? `<div class="mi-bar" role="img" aria-label="${n.dentro} de ${n.precisa} XP"><i style="width:${(n.dentro / n.precisa * 100).toFixed(1)}%"></i></div><p class="note">XP de treinador ${n.dentro}/${n.precisa} · faltam ${n.falta} para o nível ${nv + 1}${prox ? ` · prêmio: <b>${esc(premioTx(prox))}</b>` : ''}</p>` : '<p class="note">Nível máximo!</p>'}
      ${grupos}
      ${m ? `<form class="mi-new"><input maxlength="80" placeholder="Nova missão (vale para todos)" aria-label="Texto da nova missão" required><select aria-label="Dificuldade">${Object.entries(TIERS).map(([k, v]) => `<option value="${k}" ${k === 'media' ? 'selected' : ''}>${v}</option>`).join('')}</select><input type="number" min="0" max="5000" value="150" aria-label="XP da missão"><button type="submit">+ Missão</button></form>` : ''}</div>`;
  };
  C.misBind = (root, t) => {
    if (!root || !isMestre()) return;
    root.querySelectorAll('[data-mok]').forEach(b => b.onclick = async () => { b.disabled = true; const x = todas().find(m => m.id === b.dataset.mok); if (x) await ganhar(t, x.xp, `Missão cumprida: ${x.tx}`, x.id); C.render(); });
    root.querySelectorAll('[data-mdel]').forEach(b => b.onclick = async () => { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Apagar?'; return; } await FB.write('mis/' + b.dataset.mdel, null).catch(() => { }); delete S.custom[b.dataset.mdel]; C.render(); });
    const f = root.querySelector('.mi-new'); if (f) f.onsubmit = async e => {
      e.preventDefault(); const [tx, tier, xp] = [f.querySelector('input').value.trim(), f.querySelector('select').value, +f.querySelector('input[type=number]').value];
      if (!tx) return; const id = Date.now().toString(36); S.custom[id] = { tx, tier, xp }; S.abrir = tier;
      try { await FB.write('mis/' + id, S.custom[id]); toast('Missão criada para todos.'); } catch (x) { toast('Não deu para salvar a missão.'); }
      C.render();
    };
  };

  /* ---------- tela de prêmio para o jogador ---------- */
  const ov = document.createElement('div'); ov.className = 'tlv-ov'; ov.hidden = true; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Nível de treinador'); document.body.appendChild(ov);
  function mostrar(e) {
    if (!e || !e.ts || e.ts <= S.seen || Date.now() - e.ts > 300000) return;
    const me = C.isP() ? C.ME() : null; if (!me || e.t !== me) return;
    S.seen = e.ts; try { sessionStorage.setItem('dexTlvSeen', e.ts); } catch (x) { }
    const itens = Object.entries(e.p || {});
    ov.innerHTML = `<div class="tlv-box"><div class="tlv-medal">🏅</div><h3>Nível ${e.para} de treinador!</h3><p>Prêmio guardado na sua mochila:</p>
      <ul>${itens.map(([k, v]) => `<li><b>${k === 'money' ? '₽ ' + v : v + '×'}</b> ${k === 'money' ? 'Dinheiro' : esc(NOMES[k] || k)}</li>`).join('') || '<li>—</li>'}</ul><button type="button">Oba!</button></div>`;
    ov.hidden = false; SFX.badge && SFX.badge(); setTimeout(() => SFX.caught && SFX.caught(), 500);
    ov.querySelector('button').onclick = () => { ov.hidden = true; }; ov.querySelector('button').focus();
  }

  const prevStart = C.hooks.start;
  C.hooks.start = () => {
    prevStart && prevStart(); if (!C.FBMODE()) return;
    FB.stream('mis', v => { S.custom = v && typeof v === 'object' ? v : {}; S.ok = true; if (C.tab() === 'trein') C.render(); }, () => { });
    FB.stream('tlvup', v => { if (v && typeof v === 'object') mostrar(v); }, () => { });
  };
}
