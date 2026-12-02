// XP dos Pokémon, controlada pelo Mestre: barra de XP na ficha, "+XP" na aba Treinador e no fim da batalha,
// subida de nível automática e aviso de evolução quando o Pokémon chega ao nível certo (o Mestre decide).
// Dados: trainers/<t>.xp = { espécie: pontos }; /pkx/xpcfg = { base }; /pkx/lvup = último aviso de nível.
import { XP_BASE, xpPara, aplicarXP, sugestaoXP, evolucoesAlcancadas } from './xp-regras.js';
import { evolutionsOf } from './batalha.js';
import { SFX } from './sfx.js';

export function installXP(C) {
  const { esc, byNo, img, toast, FB } = C;
  const S = { base: XP_BASE, seen: 0 };
  try { S.seen = +(sessionStorage.getItem('dexLvSeen') || 0); } catch (e) { }
  const master = () => !C.isP() && (!C.FBMODE() || C.canEdit());
  const lvOf = (t, n) => ((C.TR()[t] || {}).lvs || {})[n] || 5;
  const xpOf = (t, n) => ((C.TR()[t] || {}).xp || {})[n] || 0;
  const nome = t => (C.TR()[t] || {}).nome || 'Treinador';
  C.xpOf = xpOf; C.xpPara = lv => xpPara(lv, S.base);

  C.xpBar = (t, n) => {
    const lv = lvOf(t, n); if (lv >= 100) return '';
    const x = xpOf(t, n), need = xpPara(lv, S.base);
    return `<span class="xpbar" role="img" aria-label="XP ${x} de ${need}"><i style="width:${Math.min(100, x / need * 100).toFixed(1)}%"></i></span><small class="xptx">XP ${x}/${need}</small>`;
  };

  /* dá XP a um Pokémon (o que está em uso daquela espécie) */
  C.darXP = async (t, n, ganho) => {
    const T = C.TR()[t]; ganho = Math.round(+ganho || 0); if (!T || !ganho) return null;
    const de = lvOf(t, n), r = aplicarXP(de, xpOf(t, n), ganho, S.base);
    T.lvs = { ...(T.lvs || {}), [n]: r.lv }; T.xp = { ...(T.xp || {}) }; if (r.xp) T.xp[n] = r.xp; else delete T.xp[n];
    await C.saveTr(t);
    const evos = evolutionsOf(byNo(n)).map(e => ({ ...e, to: C.P.find(q => q.nm === e.nm) })).filter(e => e.to);
    const alc = evolucoesAlcancadas(evos, de, r.lv);
    C.journal && C.journal(t, 'bat', `${byNo(n).nm} ganhou ${ganho} de XP${r.subiu ? ` e subiu para o nível ${r.lv}` : ''}`);
    if (r.subiu) {
      SFX.badge && SFX.badge();
      if (C.FBMODE()) await FB.write('lvup', { t, n, de, para: r.lv, evo: alc.map(e => e.to.n), ts: Date.now() }).catch(() => { });
      for (const e of alc) avisoEvo(t, n, e.to.n);
    }
    C.render();
    return r;
  };

  /* ---------- aviso de evolução para o Mestre ---------- */
  const box = document.createElement('div'); box.className = 'evo-avisos'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box);
  function avisoEvo(t, n, to) {
    const id = `${t}-${n}-${to}`; if (box.querySelector(`[data-av="${id}"]`)) return;
    const d = document.createElement('div'); d.className = 'evo-av'; d.dataset.av = id;
    d.innerHTML = `<img src="${img(n)}" alt=""><span>✨ <b>${esc(byNo(n).nm)}</b> de ${esc(nome(t))} chegou ao nível ${lvOf(t, n)} e pode evoluir para <b>${esc(byNo(to).nm)}</b>.</span><button type="button" data-ok>Evoluir agora</button><button type="button" data-no>Agora não</button>`;
    d.querySelector('[data-ok]').onclick = () => { d.remove(); C.evolve && C.evolve(t, n, to); };
    d.querySelector('[data-no]').onclick = () => d.remove();
    box.appendChild(d);
  }

  /* ---------- aviso de nível para o jogador ---------- */
  const lv = document.createElement('div'); lv.className = 'lvup-ov'; lv.hidden = true; lv.setAttribute('role', 'status'); document.body.appendChild(lv);
  let lvT = null;
  function mostrarLv(e) {
    if (!e || !e.ts || e.ts <= S.seen || Date.now() - e.ts > 120000) return;
    const me = C.isP() ? C.ME() : null; if (!me || e.t !== me) return;
    S.seen = e.ts; try { sessionStorage.setItem('dexLvSeen', e.ts); } catch (x) { }
    const sh = C.isShiny && C.isShiny(e.t, e.n);
    lv.innerHTML = `<div class="lvup-box"><img src="${img(e.n)}" alt="" class="${sh ? 'shiny' : ''}" style="${sh ? C.shStyle(e.n) : ''}"><p><b>${esc(byNo(e.n).nm)}</b> subiu para o <b>nível ${e.para}</b>!</p>${(e.evo || []).length ? `<p class="lvup-evo">✨ Ele pode evoluir para ${(e.evo || []).map(n => esc(byNo(n).nm)).join(' ou ')}! O Mestre decide quando.</p>` : ''}</div>`;
    lv.hidden = false; SFX.badge && SFX.badge();
    clearTimeout(lvT); lvT = setTimeout(() => { lv.hidden = true; }, 6000);
  }
  lv.onclick = () => { lv.hidden = true; };

  /* ---------- "+XP" na aba Treinador ---------- */
  C.xpBind = (root, t) => {
    if (!root || !master()) return;
    root.querySelectorAll('[data-xp]').forEach(b => b.onclick = () => {
      const n = +b.dataset.xp, f = document.createElement('form'); f.className = 'xp-form';
      f.innerHTML = `<input type="number" min="1" max="9999" value="10" aria-label="XP para ${esc(byNo(n).nm)}"><button type="submit">Dar</button>`;
      b.replaceWith(f); const i = f.querySelector('input'); i.focus(); i.select();
      f.onsubmit = async e => { e.preventDefault(); f.querySelector('button').disabled = true; const r = await C.darXP(t, n, i.value); if (r) toast(`${byNo(n).nm}: +${Math.round(+i.value)} XP${r.subiu ? ` · nível ${r.lv}!` : ''}`); };
    });
  };

  /* ---------- fim da batalha: dar XP aos vencedores ---------- */
  C.xpFimHTML = (b, act) => {
    if (!master() || !b || b.end !== 'P') return '';
    const ps = b.P.filter(p => p.t && C.TR()[p.t]), sug = sugestaoXP(b);
    if (!ps.length) return '';
    return `<div class="xp-fim"><b>XP da vitória</b>${ps.map(p => { const x = act(p); return `<label class="xp-row"><img src="${img(x.n)}" alt=""><span>${esc(x.nm)} <small>(${esc(p.nm)})</small></span><input type="number" min="0" max="9999" value="${sug}" data-xpq="${esc(p.t)}" data-xpn="${x.n}" aria-label="XP para ${esc(x.nm)}"></label>`; }).join('')}<button type="button" data-xpgo>Dar a XP</button></div>`;
  };
  C.xpFimBind = root => {
    const go = root && root.querySelector('[data-xpgo]'); if (!go) return;
    go.onclick = async () => {
      go.disabled = true; const out = [];
      for (const i of root.querySelectorAll('[data-xpq]')) { const v = Math.round(+i.value || 0); if (v > 0) { const r = await C.darXP(i.dataset.xpq, +i.dataset.xpn, v); if (r) out.push(`${byNo(+i.dataset.xpn).nm} +${v}${r.subiu ? ` (nível ${r.lv})` : ''}`); } }
      go.textContent = out.length ? '✔ XP entregue' : 'Nenhuma XP'; toast(out.join(' · ') || 'Nenhuma XP dada.');
    };
  };

  /* ---------- configuração (Mestre) ---------- */
  C.xpCfgHTML = () => `<h4 class="pf-h">XP dos Pokémon</h4><label class="pf-vol">Para subir de nível: nível × <input type="number" min="1" max="1000" data-xpbase value="${S.base}" style="width:80px"> de XP</label><small class="pf-hint">Ex.: com ${S.base}, do nível 10 para o 11 são ${xpPara(10, S.base)} de XP.</small>`;
  C.xpCfgBind = o => { const i = o.querySelector('[data-xpbase]'); if (i) i.onchange = () => { const v = Math.max(1, Math.min(1000, Math.round(+i.value || XP_BASE))); S.base = v; if (C.FBMODE() && C.canEdit()) FB.write('xpcfg', { base: v }).catch(() => toast('Não deu para salvar. Confira a conta do Mestre (🔑).')); C.render(); }; };

  const prevStart = C.hooks.start;
  C.hooks.start = () => {
    prevStart && prevStart(); if (!C.FBMODE()) return;
    FB.stream('xpcfg', v => { S.base = v && +v.base > 0 ? Math.round(+v.base) : XP_BASE; }, () => { });
    FB.stream('lvup', v => { if (v && typeof v === 'object') mostrarLv(v); }, () => { });
  };
}
