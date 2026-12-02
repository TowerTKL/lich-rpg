// Mundo: hora do dia e clima (mudam quem aparece no Mato e o cenário da batalha), MOs que abrem caminho e o
// mapa da jornada (lugares visitados e o caminho do grupo). Tudo controlado pelo Mestre, visto por todos.
// Dados: /pkx/ceu {h,c,ts}; /pkx/mos {corte:1,…}; /pkx/vis {lugar: ts}; /pkx/rota [lugares, do mais antigo ao mais novo].
import { HORAS, CLIMAS, trocaMato, terrenoDoCeu, MOS, bloqueiosDe, faltaMO } from './aventura-regras.js';
import { terrainOf } from './localidade.js';
import { SFX } from './sfx.js';

export function installMundo(C) {
  const { esc, toast, FB, byNo } = C;
  const S = { ceu: { h: 'dia', c: 'limpo' }, mos: {}, vis: {}, rota: [], ok: false };
  const isMestre = () => !C.isP() && C.FBMODE() && C.canEdit();
  const W = (p, v) => FB.write(p, v);

  /* ---------- céu ---------- */
  C.ceu = () => S.ceu;
  C.ceuTag = () => { const h = HORAS[S.ceu.h] || HORAS.dia, c = CLIMAS[S.ceu.c] || CLIMAS.limpo; return ` · <span class="ceu-tag" title="${esc(h[1])} · ${esc(c[1])}">${h[0]}${S.ceu.c && S.ceu.c !== 'limpo' ? c[0] : ''}</span>`; };
  C.hooks.matoTroca = (R, col, shiny) => trocaMato({ ter: terrainOf(R[0], 'rota'), ceu: S.ceu, col, shiny });
  const terOrig = C.locTerrain; C.locTerrain = () => { const t = terOrig ? terOrig() : null; return t ? terrenoDoCeu(t, S.ceu) : t; };
  const aplicaCeu = () => { document.body.dataset.hora = S.ceu.h || 'dia'; document.body.dataset.clima = S.ceu.c || 'limpo'; C.locChip && C.locChip(); };

  /* ---------- MOs ---------- */
  const ctxMO = () => {
    let ins = 0; const tipos = new Set();
    for (const t of Object.keys(C.TR())) { ins |= (C.TR()[t].ins | 0); for (const n of C.teamOf(t)) for (const ty of byNo(n).t) tipos.add(ty); }
    return { mos: S.mos, ins, tipos: [...tipos] };
  };
  C.moCtx = ctxMO;
  C.viagemBloqueio = (p, by) => {
    const out = bloqueiosDe(p.nm, ctxMO(), by).map(x => `${MOS[x.mo].ic} ${MOS[x.mo].nm}: ${x.falta.join(', ')}`);
    if (by === 'voo' && p.kind !== 'cidade') out.push('🕊️ Voar só leva para cidades');
    else if (by === 'voo' && Object.keys(S.vis).length && !S.vis[p.nm]) out.push(`🕊️ Voar só leva para cidades onde o grupo já esteve (${p.nm} ainda não)`);
    return out;
  };

  /* ---------- jornada ---------- */
  C.aposViagem = async v => {
    if (!isMestre() || !v) return;
    const vis = { ...S.vis }; if (v.from && !vis[v.from]) vis[v.from] = v.ts - 1; if (!vis[v.nm]) vis[v.nm] = v.ts;
    const rota = [...S.rota]; if (!rota.length && v.from) rota.push(v.from); if (rota[rota.length - 1] !== v.nm) rota.push(v.nm);
    const r40 = rota.slice(-40); S.vis = vis; S.rota = r40;
    // grava as cópias locais: a resposta de uma gravação pode trazer o valor antigo da outra antes de ela terminar
    await W('rota', r40).catch(() => { }); await W('vis', vis).catch(() => { });
  };
  const pos = nm => C.MAPC[nm] || C.MAPL[nm];
  function desenhaMapa() {
    const km = document.querySelector('.kmap'); if (!km || !C.FBMODE()) return;
    const temVis = Object.keys(S.vis).length > 0; km.classList.toggle('jornada', temVis);
    km.querySelectorAll('.kc').forEach(e => e.classList.toggle('nv', temVis && !S.vis[e.title]));
    km.querySelectorAll('.loc[data-m]').forEach(e => { const r = (C.REGS || [])[+e.dataset.m]; e.classList.toggle('nv', temVis && !!r && !S.vis[r[0]]); });
    km.querySelector('.kj-rota')?.remove();
    const pts = S.rota.map(pos).filter(Boolean); if (pts.length < 2) return;
    km.insertAdjacentHTML('beforeend', `<svg class="kj-rota" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts.map(q => q.join(',')).join(' ')}"/></svg>`);
  }

  /* ---------- painel do Mestre: seção Mundo ---------- */
  (C.painelSecoes = C.painelSecoes || []).push({
    id: 'mundo', titulo: '🌍 Mundo',
    html: () => {
      if (!C.FBMODE()) return '<p class="mp-note">Conecte o Firebase para usar.</p>';
      const ctx = ctxMO(), nVis = Object.keys(S.vis).length;
      return `<div class="mw-ceu"><label>Hora<select data-ceu="h">${Object.entries(HORAS).map(([k, [ic, nm]]) => `<option value="${k}" ${S.ceu.h === k ? 'selected' : ''}>${ic} ${nm}</option>`).join('')}</select></label>
        <label>Tempo<select data-ceu="c">${Object.entries(CLIMAS).map(([k, [ic, nm]]) => `<option value="${k}" ${S.ceu.c === k ? 'selected' : ''}>${ic} ${nm}</option>`).join('')}</select></label></div>
        <div class="mw-mos" role="group" aria-label="MOs do grupo">${Object.entries(MOS).map(([k, M]) => { const f = faltaMO(k, ctx), tem = !!S.mos[k]; return `<button type="button" class="mw-mo${tem ? ' on' : ''}${tem && !f.length ? ' pronta' : ''}" data-mo="${k}" aria-pressed="${tem}" title="${tem ? (f.length ? 'Ainda não dá para usar: ' + f.join('; ') : 'Pronta para usar fora da batalha') : 'Toque quando o grupo ganhar a MO ' + M.nm}">${M.ic} ${M.nm}</button>`; }).join('')}</div>
        <p class="mp-note">🗺️ ${nVis ? `${nVis} lugares visitados` : 'A jornada começa na próxima viagem'}${nVis ? ' · <button type="button" class="mp-lnk" data-mwx>zerar</button>' : ''}</p>`;
    },
    bind: root => {
      root.querySelectorAll('[data-ceu]').forEach(s => s.onchange = async () => {
        S.ceu = { ...S.ceu, [s.dataset.ceu]: s.value, ts: Date.now() }; aplicaCeu();
        try { await W('ceu', S.ceu); toast(`${(HORAS[S.ceu.h] || HORAS.dia)[0]} ${(HORAS[S.ceu.h] || HORAS.dia)[1]} · ${(CLIMAS[S.ceu.c] || CLIMAS.limpo)[1]}. O Mato já muda.`); } catch (e) { toast('Não deu para mudar o tempo.'); }
        C.render();
      });
      root.querySelectorAll('[data-mo]').forEach(b => b.onclick = async () => { const k = b.dataset.mo; S.mos = { ...S.mos }; if (S.mos[k]) delete S.mos[k]; else S.mos[k] = 1; await W('mos', S.mos).catch(() => toast('Não deu para salvar.')); if (S.mos[k]) { SFX.badge && SFX.badge(); toast(`${MOS[k].ic} O grupo ganhou a MO ${MOS[k].nm}!`); } C.render(); });
      const z = root.querySelector('[data-mwx]'); if (z) z.onclick = async () => { if (z.dataset.sure !== '1') { z.dataset.sure = '1'; z.textContent = 'apagar o mapa da jornada?'; return; } S.vis = {}; S.rota = []; await W('vis', null).catch(() => { }); await W('rota', null).catch(() => { }); C.render(); };
    },
  });

  /* ---------- MOs na aba Treinador (todos veem quais o grupo tem) ---------- */
  C.mosHTML = () => {
    if (!C.FBMODE() || !Object.keys(S.mos).length) return '';
    const ctx = ctxMO();
    return `<div class="xbt mw-tr"><h3 class="th">🎒 MOs do grupo</h3><p>${Object.keys(S.mos).filter(k => MOS[k]).map(k => { const f = faltaMO(k, ctx); return `<span class="mw-chip${f.length ? '' : ' ok'}" title="${esc(f.length ? f.join('; ') : 'Pronta para usar fora da batalha')}">${MOS[k].ic} ${MOS[k].nm}${f.length ? ' 🔒' : ''}</span>`; }).join(' ')}</p></div>`;
  };

  const prevAR = C.hooks.afterRender;
  C.hooks.afterRender = () => { prevAR && prevAR(); if (C.tab() === 'mapa') desenhaMapa(); };

  const prevStart = C.hooks.start;
  C.hooks.start = () => {
    prevStart && prevStart(); if (!C.FBMODE()) return;
    const obj = v => (v && typeof v === 'object' ? v : null);
    FB.stream('ceu', v => {
      const n = obj(v) || { h: 'dia', c: 'limpo' }, mudou = S.ok && (n.h !== S.ceu.h || n.c !== S.ceu.c);
      S.ceu = { h: HORAS[n.h] ? n.h : 'dia', c: CLIMAS[n.c] ? n.c : 'limpo', ts: n.ts || 0 }; S.ok = true; aplicaCeu();
      if (mudou && C.isP()) { const h = HORAS[S.ceu.h], c = CLIMAS[S.ceu.c]; toast(`${h[0]} ${h[1]}${S.ceu.c !== 'limpo' ? ` · ${c[0]} ${c[1]}` : ''} em Kanto.`); }
    }, () => { });
    FB.stream('mos', v => { S.mos = obj(v) || {}; if (C.tab() === 'trein') C.render(); }, () => { });
    FB.stream('vis', v => { S.vis = obj(v) || {}; if (C.tab() === 'mapa') desenhaMapa(); }, () => { });
    FB.stream('rota', v => { S.rota = (Array.isArray(v) ? v : Object.values(obj(v) || {})).filter(x => typeof x === 'string'); if (C.tab() === 'mapa') desenhaMapa(); }, () => { });
  };
}
