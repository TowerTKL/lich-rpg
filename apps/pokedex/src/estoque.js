// Estoque de Pokémon: cada Pokémon capturado é único (nível, shiny), pode haver repetidos.
// Com o treinador cabem 20 (contando a equipe); o resto fica com o Professor, sem limite.
// O Laboratório do Professor é um EVENTO que o Mestre abre (/pkx/lab): enquanto está aberto, o jogador
// guarda/retira Pokémon do Professor e pode levar até 5 iguais ao altar:
// eles viram uma essência com a soma dos níveis, que só a mesma espécie (ou família) consome.
//
// Dados (/pkx): est/<treinador>/<id> = {n,lv,sh,at,ativo,hp?,ts}; ess/<treinador>/<id> = {n,lv,ts};
// estres/<treinador> = {tx,k,ts} (resposta para o jogador). Só o aparelho do Mestre grava: o jogador pede
// por /pkx/bcmd/<treinador> com k:'est' (como no Centro e no inicial).
import { SFX } from './sfx.js';
import { PROF } from './inicial.js';
import { LIMITE, MAX_SACRIFICIO, ganhoEssencia, comTreinador, comProfessor, ativoDe, validarSacrificio, mesmaFamilia, novoId } from './estoque-regras.js';

export function installEstoque(C) {
  const { $, esc, toast, FB, byNo, img } = C;
  const S = { est: {}, ess: {}, res: {}, bcmd: {}, lab: null, labSeen: 0, ok: false, sel: new Set(), pend: 0, seenRes: 0 };
  const isMestre = () => !C.isP() && C.canEdit();
  const naLab = () => !!(S.lab && S.lab.on);
  const nome = t => (C.TR()[t] || {}).nome || 'Treinador';
  const sprite = (x, cls = '') => `<img src="${img(x.n)}" alt="" class="${cls} ${x.sh ? 'shiny' : ''}" style="${x.sh ? C.shStyle(x.n) : ''}">`;
  const W = (p, v) => FB.write(p, v);
  /* muda nível/shiny da espécie na ficha ATUAL do treinador (a ficha pode ter sido recarregada durante uma gravação) */
  async function fichaEspecie(t, n, lv, sh, xp) {
    const T = C.TR()[t]; if (!T) return;
    T.lvs = { ...(T.lvs || {}), [n]: lv }; T.sh = { ...(T.sh || {}) }; if (sh) T.sh[n] = 1; else delete T.sh[n];
    if (xp !== undefined) { T.xp = { ...(T.xp || {}) }; if (xp) T.xp[n] = xp; else delete T.xp[n]; }
    await C.saveTr(t);
  }

  /* ======================= aparelho do Mestre: manter tudo certo ======================= */
  let repT = null;
  const agendar = () => { clearTimeout(repT); repT = setTimeout(reparar, 1200); };
  async function reparar() {
    if (!isMestre() || !S.ok || !C.FBMODE()) return;
    const TR = C.TR(), REG = C.TREG();
    for (const t of Object.keys(TR)) {
      const E = S.est[t] || {}, R = REG[t] || {};
      // exemplar em uso de uma espécie que o treinador não tem mais (troca, Mestre desmarcou): sai do estoque
      for (const [id, x] of Object.entries(E)) if (x.ativo && R[x.n] !== 2) { delete E[id]; await W(`est/${t}/${id}`, null).catch(() => { }); }
      for (const [k, v] of Object.entries(R)) {
        if (v !== 2) continue; const n = +k;
        const a = ativoDe(E, n);
        if (a) {   // a ficha do treinador manda no exemplar em uso (o Mestre muda nível/shiny/evolução por lá)
          const T = C.TR()[t] || {}, lv = (T.lvs || {})[n] || 5, sh = (T.sh || {})[n] ? 1 : 0, xp = (T.xp || {})[n] || 0;
          if (a[1].lv !== lv || (a[1].sh ? 1 : 0) !== sh || (a[1].xp || 0) !== xp) { E[a[0]] = { ...a[1], lv, sh, xp }; if (!xp) delete E[a[0]].xp; await W(`est/${t}/${a[0]}`, E[a[0]]).catch(() => { }); }
          continue;
        }
        const cand = Object.entries(E).find(([, x]) => x.n === n && x.at !== 'prof');
        if (cand) {   // promove outro exemplar dele
          E[cand[0]] = { ...cand[1], ativo: 1 }; await W(`est/${t}/${cand[0]}`, E[cand[0]]).catch(() => { });
          await fichaEspecie(t, n, cand[1].lv, cand[1].sh, cand[1].xp || 0);
        } else if (!Object.values(E).some(x => x.n === n)) {   // primeira vez: cria o exemplar a partir da ficha
          const T = C.TR()[t] || {}, id = novoId(); E[id] = { n, lv: (T.lvs || {})[n] || 5, sh: (T.sh || {})[n] ? 1 : 0, at: 'eu', ativo: 1, ts: Date.now() };
          await W(`est/${t}/${id}`, E[id]).catch(() => { });
        }
      }
      S.est[t] = E;
    }
  }

  /* captura nova: se já tem a espécie, entra um exemplar novo no estoque (não substitui o que já tinha) */
  const capOrig = C.registerCapture;
  C.registerCapture = async (t, n, lv, sh) => {
    const E = S.est[t] = S.est[t] || {};
    if (!S.ok || !C.FBMODE()) return capOrig(t, n, lv, sh);
    if (!((C.TREG()[t] || {})[n] === 2) || !Object.values(E).some(x => x.n === n)) {
      // espécie nova: com 20 já levados, ela é registrada na Pokédex mas o Pokémon vai para o Professor
      if (comTreinador(E) >= LIMITE) {
        const id = novoId(); E[id] = { n, lv: lv || 5, sh: sh ? 1 : 0, at: 'prof', ativo: 0, ts: Date.now() };
        await W(`est/${t}/${id}`, E[id]); await capOrig(t, n, lv, sh);
        toast(`${nome(t)} já tem ${LIMITE} Pokémon: o ${byNo(n).nm} foi para o Professor.`);
        return;
      }
      return capOrig(t, n, lv, sh);
    }
    const cheio = comTreinador(E) >= LIMITE, id = novoId();
    E[id] = { n, lv: lv || 5, sh: sh ? 1 : 0, at: cheio ? 'prof' : 'eu', ativo: 0, ts: Date.now() }; S.est[t] = E;
    await W(`est/${t}/${id}`, E[id]);
    C.journal && C.journal(t, 'cap', `Capturou outro ${byNo(n).nm}${sh ? ' ✦ shiny' : ''} (nível ${lv})${cheio ? ' — foi para o Professor' : ''}`);
    if (cheio) toast(`${nome(t)} já tem ${LIMITE} Pokémon: o ${byNo(n).nm} foi para o Professor.`);
    C.render();
  };

  /* evolução: o exemplar em uso muda de espécie; se sobrar outro da espécie antiga, ela continua capturada */
  C.estEvolve = async (t, from, to) => {
    const E = S.est[t] || {}, a = ativoDe(E, from); if (!a) return false;
    const temAlvo = !!ativoDe(E, to);
    E[a[0]] = { ...a[1], n: to, ativo: temAlvo ? 0 : 1 }; await W(`est/${t}/${a[0]}`, E[a[0]]).catch(() => { });
    agendar();
    return { ainda: Object.values(E).some(x => x.n === from), temAlvo, lv: a[1].lv };
  };
  /* troca entre treinadores: o exemplar em uso vai junto. Decide na hora (sem esperar o banco, a troca muda tudo de uma vez)
     e devolve se quem deu ainda tem a espécie, se quem recebeu já tinha, e a gravação para fazer depois */
  C.estMove = (from, to, n) => {
    const A = S.est[from] || {}, B = S.est[to] = S.est[to] || {}, a = ativoDe(A, n);
    const jaTinha = Object.values(B).some(x => x.n === n);
    const w = [];
    if (a) {
      delete A[a[0]]; w.push([`est/${from}/${a[0]}`, null]);
      const id = novoId(); B[id] = { ...a[1], ativo: jaTinha ? 0 : 1, at: !jaTinha || comTreinador(B) < LIMITE ? 'eu' : 'prof', ts: Date.now() }; delete B[id].hp;
      w.push([`est/${to}/${id}`, B[id]]);
    }
    return { aindaTem: Object.values(A).some(x => x.n === n), jaTinha, gravar: async () => { for (const [p, v] of w) await W(p, v).catch(() => { }); agendar(); } };
  };

  /* bônus de status do exemplar em uso (vem de recuperar o Pokémon da Equipe Rocket) */
  C.bsOf = (t, n) => { const a = ativoDe(S.est[t] || {}, n); return a ? (a[1].bs | 0) : 0; };
  /* Equipe Rocket: tira o exemplar em uso (síncrono, como na troca); devolve { ex, aindaTem, gravar } */
  C.estTirar = (t, n) => {
    const A = S.est[t] = S.est[t] || {}, a = ativoDe(A, n), w = [];
    const T = C.TR()[t] || {}, ex = a ? { ...a[1] } : { n, lv: (T.lvs || {})[n] || 5, sh: (T.sh || {})[n] ? 1 : 0, ...((T.xp || {})[n] ? { xp: T.xp[n] } : {}) };
    if (a) { delete A[a[0]]; w.push([`est/${t}/${a[0]}`, null]); }
    delete ex.hp; delete ex.ativo; delete ex.at;
    return { ex, aindaTem: Object.values(A).some(x => x.n === n), gravar: async () => { for (const [p, v] of w) await W(p, v).catch(() => { }); agendar(); } };
  };
  /* devolve um exemplar ao treinador; se ele não tem outro da espécie, passa a ser o exemplar em uso */
  C.estPor = (t, ex) => {
    const B = S.est[t] = S.est[t] || {}, jaTinha = Object.values(B).some(x => x.n === ex.n), id = novoId();
    B[id] = { ...ex, ativo: jaTinha ? 0 : 1, at: !jaTinha || comTreinador(B) < LIMITE ? 'eu' : 'prof', ts: Date.now() }; delete B[id].hp;
    return { jaTinha, gravar: async () => { await W(`est/${t}/${id}`, B[id]).catch(() => { }); if (!jaTinha) await fichaEspecie(t, ex.n, ex.lv, ex.sh, ex.xp || 0); agendar(); } };
  };

  /* pedidos do jogador (ou o próprio Mestre clicando) */
  let reqAtual = 0;
  async function resp(t, tx, k) { S.res[t] = { tx, k, ts: Date.now(), req: reqAtual }; await W('estres/' + t, S.res[t]).catch(() => { }); }
  async function executar(t, c) {
    const E = S.est[t] = S.est[t] || {}, T = C.TR()[t]; if (!T) return;
    const x = c.id && E[c.id];
    switch (c.op) {
      case 'ativar': {
        if (!x || x.at === 'prof' || x.ativo) return resp(t, 'Não deu para usar este Pokémon.', 'erro');
        const a = ativoDe(E, x.n), m = C.mon(t, x.n);
        const xa = ((C.TR()[t] || {}).xp || {})[x.n] || 0;   // a XP do que sai de uso, antes de trocar
        await fichaEspecie(t, x.n, x.lv, x.sh, x.xp || 0);   // primeiro a ficha, depois o estoque
        if (a) { E[a[0]] = { ...a[1], ativo: 0, xp: xa, hp: m.hp < m.max ? m.hp : null }; if (!xa) delete E[a[0]].xp; if (E[a[0]].hp == null) delete E[a[0]].hp; await W(`est/${t}/${a[0]}`, E[a[0]]); }
        E[c.id] = { ...x, ativo: 1 }; const hp = x.hp; delete E[c.id].hp; await W(`est/${t}/${c.id}`, E[c.id]);
        await W(`hp/${t}/${x.n}`, hp == null ? null : hp).catch(() => { });
        return resp(t, `Agora você usa o ${byNo(x.n).nm} de nível ${x.lv}${x.sh ? ' ✦' : ''}.`, 'ok');
      }
      case 'prof': {
        if (!naLab()) return resp(t, 'Só dá para deixar Pokémon com o Professor quando o Mestre abrir o Laboratório.', 'erro');
        if (!x || x.at === 'prof' || x.ativo) return resp(t, 'Este Pokémon não pode ir para o Professor agora.', 'erro');
        E[c.id] = { ...x, at: 'prof' }; await W(`est/${t}/${c.id}`, E[c.id]);
        return resp(t, `${byNo(x.n).nm} ficou com o Professor.`, 'ok');
      }
      case 'pegar': {
        if (!naLab()) return resp(t, 'Só dá para buscar Pokémon do Professor quando o Mestre abrir o Laboratório.', 'erro');
        if (!x || x.at !== 'prof') return resp(t, 'Este Pokémon não está com o Professor.', 'erro');
        if (comTreinador(E) >= LIMITE) return resp(t, `Você já leva ${LIMITE} Pokémon. Deixe um com o Professor antes.`, 'erro');
        E[c.id] = { ...x, at: 'eu' }; await W(`est/${t}/${c.id}`, E[c.id]); agendar();
        return resp(t, `${byNo(x.n).nm} voltou com você.`, 'ok');
      }
      case 'sacrificar': {
        if (!naLab()) return resp(t, 'O altar só abre quando o Mestre abrir o Laboratório.', 'erro');
        const ids = (Array.isArray(c.ids) ? c.ids : Object.values(c.ids || {})).map(String);
        const v = validarSacrificio(E, ids); if (!v.ok) return resp(t, v.erro, 'erro');
        for (const id of new Set(ids)) { delete E[id]; await W(`est/${t}/${id}`, null); }
        const eid = 'e' + novoId().slice(1); S.ess[t] = { ...(S.ess[t] || {}), [eid]: { n: v.n, lv: v.lv, ts: Date.now() } };
        await W(`ess/${t}/${eid}`, S.ess[t][eid]);
        C.journal && C.journal(t, 'evo', `Levou ${ids.length} ${byNo(v.n).nm} ao altar e recebeu uma Essência de nível ${v.lv}`);
        return resp(t, `Do altar surgiu uma Essência de ${byNo(v.n).nm}, nível ${v.lv}.`, 'altar');
      }
      case 'essencia': {
        const e = (S.ess[t] || {})[c.eid];
        if (!e || !x) return resp(t, 'Não deu para usar esta essência.', 'erro');
        if (!mesmaFamilia(C.P, e.n, x.n)) return resp(t, `A essência de ${byNo(e.n).nm} só serve para a mesma espécie.`, 'erro');
        const g = ganhoEssencia(e.lv), de = x.lv, para = Math.min(100, de + g);
        if (x.ativo) await fichaEspecie(t, x.n, para, x.sh, 0);
        E[c.id] = { ...x, lv: para }; delete E[c.id].xp; await W(`est/${t}/${c.id}`, E[c.id]);
        delete S.ess[t][c.eid]; await W(`ess/${t}/${c.eid}`, null);
        C.journal && C.journal(t, 'evo', `${byNo(x.n).nm} absorveu uma essência e foi do nível ${de} para o ${para}`);
        return resp(t, para > de ? `${byNo(x.n).nm} absorveu a essência e subiu do nível ${de} para o ${para}!` : `${byNo(x.n).nm} absorveu a essência, mas não sentiu diferença.`, 'essencia');
      }
    }
  }
  const feito = new Set();
  async function atender() {
    if (!isMestre() || !S.ok) return;
    for (const [t, c] of Object.entries(S.bcmd)) {
      if (!c || c.k !== 'est' || !C.TR()[t] || feito.has(t + c.ts)) continue;
      feito.add(t + c.ts); reqAtual = +c.ts || 0;
      try { await executar(t, c); } catch (e) { await resp(t, 'Não deu certo agora. Tente de novo.', 'erro'); }
      await W('bcmd/' + t, null).catch(() => { });
      C.render();
    }
  }
  async function pedir(t, c) {
    if (isMestre()) { reqAtual = 0; await executar(t, { ...c, ts: Date.now() }); const r = S.res[t]; if (r && r.k !== 'altar') toast((r.k === 'erro' ? '⚠️ ' : '') + r.tx); if (r && r.k === 'altar') mostrarRes(t, { ...r, req: -1 }, true); C.render(); return; }
    S.pend = Date.now(); S.lastReq = S.pend; C.render();
    try { await FB.writeOpen('bcmd/' + t, { k: 'est', mv: -1, ts: S.pend, ...c }); } catch (e) { S.pend = 0; toast('Não deu para enviar. Confira a internet.'); C.render(); return; }
    setTimeout(() => { if (S.pend && Date.now() - S.pend >= 14000) { S.pend = 0; toast('O Mestre precisa estar com a Pokédex aberta para isso.'); C.render(); } }, 14500);
  }

  /* ======================= o que aparece na aba Treinador ======================= */
  C.estHTML = (t, owner) => {
    if (!C.FBMODE() || !S.ok) return '';
    const E = S.est[t] || {}, eq = C.teamOf(t), lab = naLab(), pode = owner || isMestre(), ocup = !!S.pend;
    const lista = Object.entries(E).filter(([, x]) => x.at !== 'prof').sort((a, b) => (b[1].ativo - a[1].ativo) || a[1].n - b[1].n || b[1].lv - a[1].lv);
    const prof = Object.entries(E).filter(([, x]) => x.at === 'prof').sort((a, b) => a[1].n - b[1].n || b[1].lv - a[1].lv);
    const card = ([id, x]) => {
      const naEq = x.ativo && eq.includes(x.n), sel = S.sel.has(id);
      const bt = [];
      if (pode && !ocup) {
        if (!x.ativo && x.at !== 'prof') bt.push(`<button type="button" data-ea="${id}" title="Usar este exemplar na equipe e nas batalhas">Usar este</button>`);
        if (owner && x.ativo && !naEq && eq.length < 6) bt.push(`<button type="button" data-toteam="${x.n}">→ Equipe</button>`);
        if (lab && !x.ativo && x.at !== 'prof') bt.push(`<button type="button" data-ep="${id}">→ Professor</button>`);
        if (lab && x.at === 'prof') bt.push(`<button type="button" data-eg="${id}">Trazer</button>`);
        if (lab && !x.ativo) bt.push(`<label class="es-alt" title="Levar ao altar"><input type="checkbox" data-es="${id}" ${sel ? 'checked' : ''}> 🕯️</label>`);
      }
      return `<div class="es-c${x.ativo ? ' on' : ''}${sel ? ' sel' : ''}">${sprite(x)}<b>${x.sh ? '✦ ' : ''}${esc(byNo(x.n).nm)}</b><small>Nv ${x.lv}${x.bs ? ` · <span class="es-bs" title="+${x.bs} em todos os atributos (recuperado da Equipe Rocket)">💪+${x.bs}</span>` : ''}${naEq ? ' · na equipe' : x.ativo ? ' · em uso' : ''}</small><span class="es-b">${bt.join('')}</span></div>`;
    };
    const ess = Object.entries(S.ess[t] || {});
    const selV = validarSacrificio(E, [...S.sel]);
    return `<div class="xbt est"><h3 class="th">🎒 Estoque <small class="${comTreinador(E) > LIMITE ? 'over' : ''}">${comTreinador(E)}/${LIMITE}</small></h3>
      ${ocup ? '<p class="note">⏳ Esperando o Mestre…</p>' : ''}
      <div class="es-g">${lista.map(card).join('') || '<p class="note">Os Pokémon capturados aparecem aqui.</p>'}</div>
      ${ess.length ? `<h3 class="th">✨ Essências</h3><div class="es-ess">${ess.map(([eid, e]) => { const alvos = Object.entries(E).filter(([, x]) => mesmaFamilia(C.P, e.n, x.n)); return `<div class="es-e"><img src="${img(e.n)}" alt=""><span><b>Essência de ${esc(byNo(e.n).nm)}</b><small>nível ${e.lv}</small></span>${pode && !ocup ? (alvos.length ? `<select data-eat="${eid}" aria-label="Quem recebe a essência">${alvos.map(([id, x]) => `<option value="${id}">${esc(byNo(x.n).nm)} Nv ${x.lv}${x.sh ? ' ✦' : ''}${x.at === 'prof' ? ' (Professor)' : ''}</option>`).join('')}</select><button type="button" data-eu="${eid}">Dar a essência</button>` : '<small>Nenhum Pokémon da mesma espécie para receber.</small>') : ''}</div>`; }).join('')}</div>` : ''}
      ${lab ? `<h3 class="th">🧪 Laboratório do Professor <small>${prof.length}</small></h3><div class="es-g prof">${prof.map(card).join('') || '<p class="note">Nenhum Pokémon guardado com o Professor.</p>'}</div>
        <div class="es-altar"><b>🕯️ Altar sombrio</b><span>${S.sel.size ? (selV.ok ? `${S.sel.size} ${esc(byNo(selV.n).nm)} escolhido${S.sel.size > 1 ? 's' : ''}` : esc(selV.erro)) : `Marque 🕯️ em até ${MAX_SACRIFICIO} Pokémon iguais.`}</span>${pode && !ocup ? `<button type="button" class="es-sac" data-sac ${selV.ok ? '' : 'disabled'}>Levar ao altar</button>` : ''}</div>`
        : prof.length ? `<p class="note">🧪 ${prof.length} Pokémon com o Professor. Ele recebe vocês quando o Mestre abrir o Laboratório.</p>` : ''}</div>`;
  };
  C.estBind = (root, t) => {
    if (!root) return;
    root.querySelectorAll('[data-ea]').forEach(b => b.onclick = () => pedir(t, { op: 'ativar', id: b.dataset.ea }));
    root.querySelectorAll('[data-ep]').forEach(b => b.onclick = () => pedir(t, { op: 'prof', id: b.dataset.ep }));
    root.querySelectorAll('[data-eg]').forEach(b => b.onclick = () => pedir(t, { op: 'pegar', id: b.dataset.eg }));
    root.querySelectorAll('[data-es]').forEach(c => c.onchange = () => { if (c.checked) S.sel.add(c.dataset.es); else S.sel.delete(c.dataset.es); C.render(); });
    root.querySelectorAll('[data-eu]').forEach(b => b.onclick = () => { const s = root.querySelector(`[data-eat="${b.dataset.eu}"]`); if (s) pedir(t, { op: 'essencia', eid: b.dataset.eu, id: s.value }); });
    const sac = root.querySelector('[data-sac]'); if (sac) sac.onclick = () => altar(t);
    root.querySelectorAll('[data-goest]').forEach(b => b.onclick = irEstoque);
    root.querySelectorAll('[data-lab]').forEach(b => b.onclick = () => setLab(b.dataset.lab === '1'));
  };

  /* resumo na aba Treinador (o estoque completo tem o botão próprio) */
  C.estResumo = t => {
    if (!C.FBMODE() || !S.ok) return '';
    const E = S.est[t] || {};
    return `<div class="xbt est-res"><h3 class="th">🎒 Estoque <small>${comTreinador(E)}/${LIMITE}</small></h3><p class="note">${comProfessor(E) ? `${comProfessor(E)} com o Professor. ` : ''}${Object.keys(S.ess[t] || {}).length ? `${Object.keys(S.ess[t]).length} essência(s). ` : ''}<button type="button" data-goest>Abrir o Estoque</button></p></div>`;
  };
  const irEstoque = () => { const k = document.querySelector('.keys [data-t=est]'); if (k) k.click(); };

  /* a aba Estoque */
  C.hooks.estView = () => {
    if (!C.FBMODE()) return '<h2>Estoque</h2><p class="note">O estoque funciona com a Pokédex conectada (Firebase).</p>';
    const t = C.isP() ? C.ME() : C.curT();
    const lab = naLab(), m = isMestre();
    const topo = `<h2>Estoque${t && C.TR()[t] ? ' de ' + esc(nome(t)) : ''}</h2>
      ${m ? `<div class="lab-ctl ${lab ? 'on' : ''}"><span>🧪 Laboratório do Professor: <b>${lab ? 'aberto para todos' : 'fechado'}</b></span><button type="button" data-lab="${lab ? 0 : 1}">${lab ? 'Fechar o Laboratório' : 'Abrir o Laboratório'}</button></div>`
        : lab ? '<p class="lab-on">🧪 O Laboratório do Professor está aberto: você pode deixar ou buscar Pokémon e usar o altar.</p>' : ''}`;
    if (!t || !C.TR()[t]) return topo + `<p class="note">${C.isP() ? 'Entre com o seu nome e PIN para ver o seu estoque.' : 'Escolha um treinador em “Liberando para” para ver o estoque dele.'}</p>`;
    if (!S.ok) return topo + '<p class="note">Carregando o estoque…</p>';
    return topo + C.estHTML(t, C.isP() && C.ME() === t);
  };
  C.setLab = on => setLab(on); C.labAberto = () => naLab();
  async function setLab(on) {
    if (!isMestre()) return;
    const v = on ? { on: 1, ts: Date.now() } : null;
    try { await W('lab', v); S.lab = v; if (on) for (const t of Object.keys(C.TR())) C.journal && C.journal(t, 'loc', 'Visitou o Laboratório do Professor'); toast(on ? '🧪 Laboratório aberto para todos.' : 'Laboratório fechado.'); }
    catch (e) { toast('Não deu para mudar o Laboratório. Confira a conta do Mestre (🔑).'); }
    C.render();
  }

  /* cena de chegada ao Laboratório (jogadores) */
  const lov = document.createElement('div'); lov.className = 'ini-ov lab-ov'; lov.hidden = true; lov.setAttribute('role', 'dialog'); lov.setAttribute('aria-label', 'Laboratório do Professor'); document.body.appendChild(lov);
  function cenaLab() {
    const prof = 'Professor ' + ((C.inicialCfg && C.inicialCfg().prof) || 'Carvalho');
    lov.innerHTML = `<div class="ini-lab"><div class="ini-wall"><i></i><i></i><i></i></div><div class="ini-prof">${PROF}</div>
      <div class="lab-pc" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="ini-say"><b>${esc(prof)}</b><p>Bem-vindos ao meu laboratório! Aqui vocês podem deixar Pokémon comigo, sem limite, e buscar os que estão guardados. E lá embaixo… bom, o altar fica para quem tiver coragem.</p></div>
      <div class="ini-opts"><button type="button" data-l="est">Ver o meu estoque</button><button type="button" data-l="x">Depois</button></div></div>`;
    lov.hidden = false; lov.className = 'ini-ov lab-ov in'; SFX.ping && SFX.ping();
    lov.querySelector('[data-l=est]').onclick = () => { lov.hidden = true; irEstoque(); };
    lov.querySelector('[data-l=x]').onclick = () => { lov.hidden = true; };
    lov.querySelector('[data-l=est]').focus();
  }

  /* ======================= cena do altar ======================= */
  const ov = document.createElement('div'); ov.className = 'alt-ov'; ov.hidden = true; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Altar sombrio'); document.body.appendChild(ov);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let esperaAltar = 0;
  async function altar(t) {
    const E = S.est[t] || {}, ids = [...S.sel], v = validarSacrificio(E, ids); if (!v.ok) return toast(v.erro);
    ov.innerHTML = `<div class="alt-box"><div class="alt-fog"></div><div class="alt-candles">${'<i></i>'.repeat(6)}</div>
      <div class="alt-ring">${ids.map((id, i) => `<span style="--a:${i * 360 / ids.length}deg">${sprite(E[id])}</span>`).join('')}</div>
      <div class="alt-orb"><img src="${img(v.n)}" alt=""></div>
      <p class="alt-tx">Vocês descem a escada atrás do laboratório. O ar fica frio, e as velas se acendem sozinhas…</p>
      <div class="alt-act"><button type="button" class="alt-no">Voltar</button><button type="button" class="alt-yes">Oferecer ${ids.length} ${esc(byNo(v.n).nm)}</button></div></div>`;
    ov.hidden = false; ov.className = 'alt-ov in';
    const tx = ov.querySelector('.alt-tx');
    const fim = () => { ov.hidden = true; ov.className = 'alt-ov'; };
    ov.querySelector('.alt-no').onclick = fim;
    ov.querySelector('.alt-yes').onclick = async () => {
      ov.querySelector('.alt-act').hidden = true;
      tx.textContent = 'Os Pokémon se deitam no círculo. Uma chama roxa sobe do chão…'; SFX.faint && SFX.faint();
      ov.classList.add('burn'); await wait(2600);
      tx.textContent = 'Quando a chama se apaga, só resta uma luz pulsando no centro do altar.'; ov.classList.add('orb'); SFX.shine && SFX.shine();
      esperaAltar = Date.now(); S.sel.clear();
      await pedir(t, { op: 'sacrificar', ids });
      await wait(1800);
      if (esperaAltar) tx.textContent = 'A luz está tomando forma…';
      setTimeout(() => { if (!ov.hidden && esperaAltar) { esperaAltar = 0; tx.textContent = 'Nada aconteceu. O Mestre precisa estar com a Pokédex aberta.'; ov.querySelector('.alt-act').hidden = false; ov.querySelector('.alt-yes').hidden = true; ov.querySelector('.alt-no').textContent = 'Fechar'; } }, 14000);
    };
  }
  function mostrarRes(t, r, local) {
    if (!r) return;
    if (!local) { if (!r.req || r.req !== S.lastReq || r.req === S.shownReq) return; S.shownReq = r.req; }
    if (r.k === 'altar' && !ov.hidden) {
      esperaAltar = 0; ov.classList.add('done'); ov.querySelector('.alt-tx').textContent = r.tx; SFX.caught && SFX.caught();
      const act = ov.querySelector('.alt-act'); act.hidden = false; act.innerHTML = '<button type="button" class="alt-yes">Sair do altar</button>'; act.querySelector('button').onclick = () => { ov.hidden = true; ov.className = 'alt-ov'; };
      return;
    }
    if (r.k === 'essencia') { SFX.badge && SFX.badge(); }
    toast((r.k === 'erro' ? '⚠️ ' : r.k === 'essencia' ? '✨ ' : '') + r.tx);
  }

  /* ======================= mochila na área azul (abaixo da equipe) ======================= */
  const bag = document.createElement('div'); bag.className = 'mybag'; bag.hidden = true; bag.setAttribute('aria-label', 'Minha mochila'); document.body.appendChild(bag);
  function drawBag() {
    const me = C.isP() ? C.ME() : null;
    if (!me || !C.FBMODE() || !C.TR()[me] || !C.bagOf) { bag.hidden = true; return; }
    const b = C.bagOf(me), its = (C.BAGITENS || []).filter(([k]) => b[k] > 0), ne = Object.keys(S.ess[me] || {}).length, E = S.est[me] || {};
    bag.innerHTML = `<h4>🎒 Mochila</h4><ul>${its.map(([k, nm]) => `<li><span>${esc(nm)}</span><b>${b[k]}</b></li>`).join('')}${ne ? `<li><span>Essências</span><b>${ne}</b></li>` : ''}${b.money ? `<li><span>Dinheiro</span><b>₽ ${b.money}</b></li>` : ''}${!its.length && !ne && !b.money ? '<li class="vz">Vazia</li>' : ''}</ul>
      ${S.ok ? `<p class="mb-est">Pokémon: <b>${comTreinador(E)}/${LIMITE}</b>${comProfessor(E) ? ` · ${comProfessor(E)} com o Professor` : ''}</p>` : ''}${C.lojaBtn ? C.lojaBtn() : ''}`;
    bag.hidden = false;
    const mt = document.querySelector('.myteam');
    if (mt && innerWidth >= 1180 && !mt.hidden) { const r = mt.getBoundingClientRect(); bag.style.top = Math.round(r.bottom + 10) + 'px'; bag.classList.add('lado'); }
    else bag.classList.remove('lado');
  }
  setInterval(drawBag, 1500);

  /* Centro Pokémon cura também os que estão guardados */
  const centroOrig = C.centro;
  if (centroOrig) C.centro = async ids => {
    await centroOrig(ids);
    const list = ids === 'todos' ? Object.keys(C.TR()) : [].concat(ids);
    for (const t of list) for (const [id, x] of Object.entries(S.est[t] || {})) if (x.hp != null) { const y = { ...x }; delete y.hp; S.est[t][id] = y; await W(`est/${t}/${id}`, y).catch(() => { }); }
  };

  /* ======================= assinaturas ======================= */
  const prevRender = C.hooks.afterRender;
  C.hooks.afterRender = () => {
    prevRender && prevRender(); drawBag();
    if (C.tab() === 'est') { const t = C.isP() ? C.ME() : C.curT(); C.estBind($('out'), t); }
  };
  /* na aba Estoque redesenha; na aba Treinador só troca o resumo (para não apagar o que o jogador está preenchendo) */
  const reEst = () => {
    if (C.tab() === 'est') { const a = document.activeElement; if (a && a.closest && a.closest('#out') && /SELECT|INPUT/.test(a.tagName)) return; C.render(); return; }
    if (C.tab() === 'trein') { const t = C.isP() ? C.ME() : C.curT(), r = document.querySelector('#out .est-res'); if (r && t) { const tmp = document.createElement('div'); tmp.innerHTML = C.estResumo(t); if (tmp.firstElementChild) { r.replaceWith(tmp.firstElementChild); C.estBind($('out'), t); } } }
  };
  const prevStart = C.hooks.start;
  C.hooks.start = () => {
    prevStart && prevStart(); if (!C.FBMODE()) return;
    const obj = v => (v && typeof v === 'object' ? v : {});
    FB.stream('est', v => { S.est = {}; for (const [t, m] of Object.entries(obj(v))) { S.est[t] = {}; for (const [id, x] of Object.entries(obj(m))) if (x && +x.n >= 1 && +x.n <= 151) S.est[t][id] = { ...x, n: +x.n, lv: Math.max(1, Math.min(100, +x.lv || 5)), sh: x.sh ? 1 : 0, ativo: x.ativo ? 1 : 0, at: x.at === 'prof' ? 'prof' : 'eu' }; } S.ok = true; agendar(); reEst(); drawBag(); }, () => { });
    FB.stream('ess', v => { S.ess = {}; for (const [t, m] of Object.entries(obj(v))) S.ess[t] = { ...obj(m) }; reEst(); drawBag(); }, () => { });
    FB.stream('estres', v => { const me = C.ME(); const r = obj(v)[me]; if (C.isP() && me && r) { if (r.req && r.req === S.pend) S.pend = 0; mostrarRes(me, r); reEst(); } }, () => { });
    FB.stream('bcmd', v => { S.bcmd = obj(v); atender(); }, () => { });
    FB.stream('reg', () => agendar(), () => { });
    FB.stream('lab', v => {
      S.lab = v && typeof v === 'object' && v.on ? v : null;
      if (S.lab && C.isP() && S.lab.ts !== S.labSeen && Date.now() - S.lab.ts < 6 * 3600e3) { let seen = 0; try { seen = +sessionStorage.getItem('dexLabSeen') || 0; } catch (e) { } if (seen !== S.lab.ts) { try { sessionStorage.setItem('dexLabSeen', S.lab.ts); } catch (e) { } cenaLab(); } }
      if (S.lab) S.labSeen = S.lab.ts; reEst();
    }, () => { });
  };
  setInterval(() => { if (isMestre()) agendar(); }, 20000);
}
