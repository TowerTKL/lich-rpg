// Localidade do grupo: o Mestre decide onde o grupo está (/pkx/loc) e todos os aparelhos veem a
// animação da viagem pelo mapa de Kanto e a placa com o nome do lugar, no estilo dos jogos.
import { SFX } from './sfx.js';

const MEIOS = { pe: ['🚶', 'a pé'], bike: ['🚲', 'de bicicleta'], voo: ['🕊️', 'voando'], surf: ['🌊', 'surfando'], barco: ['⛴️', 'de barco'], trem: ['🚄', 'de trem'] };
/* terreno da batalha que combina com o lugar */
export function terrainOf(nm, kind) {
  if (kind === 'cidade') return 'cidade';
  if (/Mt\. Moon|Caverna|Túnel|Seafoam|Estrada da Vitória|Rock/i.test(nm)) return 'caverna';
  if (/Mar|pescando|surfando/i.test(nm)) return 'agua';
  if (/Torre|Mansão/i.test(nm)) return 'noite';
  return 'grama';
}

export function installLocal(C) {
  const { $, esc, toast, FB, KANTO } = C;
  const S = { loc: null, seen: 0 };
  try { S.seen = +(sessionStorage.getItem('dexLocSeen') || 0); } catch (e) { }
  const master = () => C.canEdit() && !C.isP();
  const routes = () => (C.REGS || []).map((r, i) => ({ nm: r[0], sub: 'nível ' + r[1], kind: 'rota', m: i, q: C.MAPL[r[0]] })).filter(x => x.q);
  const cities = () => Object.entries(C.MAPC || {}).map(([nm, q]) => ({ nm, sub: nm === 'Planalto Índigo' ? 'Liga Pokémon' : 'Cidade', kind: 'cidade', m: -1, q }));
  const places = () => [...cities(), ...routes()];
  const find = nm => places().find(p => p.nm === nm);
  const cityName = nm => nm === 'Planalto Índigo' ? nm : 'Cidade de ' + nm;
  C.curLoc = () => S.loc;
  C.locTerrain = () => S.loc ? terrainOf(S.loc.nm, S.loc.kind) : null;

  /* ---------- chip "📍 lugar" no topo, para todos ---------- */
  const chip = document.createElement('button'); chip.type = 'button'; chip.className = 'locchip'; chip.hidden = true;
  document.body.appendChild(chip);
  chip.onclick = () => { C.setT('mapa'); };
  /* plaquinha na tela da Pokédex: a região e o lugar onde o grupo está */
  const reg = document.createElement('span'); reg.className = 'scr-reg'; reg.setAttribute('aria-live', 'polite');
  const scr = document.querySelector('.screen'); if (scr) scr.appendChild(reg);
  function drawChip() {
    const L = S.loc; chip.hidden = !C.FBMODE() || !L; if (L) { chip.innerHTML = `<small>📍 Kanto${C.ceuTag ? C.ceuTag() : ''}</small><b>${esc(L.kind === 'cidade' ? cityName(L.nm) : L.nm)}</b>`; chip.title = 'Onde o grupo está (o Mestre muda). Toque para ver o mapa.'; chip.setAttribute('aria-label', 'O grupo está em ' + (L.kind === 'cidade' ? cityName(L.nm) : L.nm)); }
    reg.innerHTML = '<b>Kanto</b>'; reg.title = 'Região de Kanto';
  }
  drawChip(); C.locChip = drawChip;

  /* ---------- marcador "vocês estão aqui" no mapa ---------- */
  C.hooks.mapHere = () => { const L = S.loc, p = L && find(L.nm); if (!p) return ''; return `<span class="khere" style="left:${p.q[0]}%;top:${p.q[1]}%" title="O grupo está aqui"><i></i><b>Vocês estão aqui</b></span>`; };

  /* ---------- painel do Mestre na aba Mapa ---------- */
  C.hooks.mapExtra = sel => {
    if (!C.FBMODE()) return '';
    const L = S.loc, R = (C.REGS || [])[sel];
    if (!master()) return L ? `<p class="lochere">📍 O grupo está em <b>${esc(L.kind === 'cidade' ? cityName(L.nm) : L.nm)}</b>.</p>` : '';
    return `<div class="lvpanel xbt locpanel"><h3 class="th">📍 Onde o grupo está</h3>
      <p style="margin:0 0 8px">${L ? `Agora: <b>${esc(L.kind === 'cidade' ? cityName(L.nm) : L.nm)}</b>` : 'Ainda não definido.'}</p>
      ${R && C.MAPL[R[0]] ? `<button type="button" class="main" data-goto="${esc(R[0])}">🚶 Levar o grupo para ${esc(R[0])}</button>` : ''}
      <div class="row2"><div><label for="locto">Ou escolha o destino</label><select id="locto"><optgroup label="Cidades">${cities().map(p => `<option ${L && L.nm === p.nm ? 'selected' : ''}>${esc(p.nm)}</option>`).join('')}</optgroup><optgroup label="Rotas e lugares">${routes().map(p => `<option ${L && L.nm === p.nm ? 'selected' : ''}>${esc(p.nm)}</option>`).join('')}</optgroup></select></div>
      <div><label for="locby">Como viajam</label><select id="locby">${Object.entries(MEIOS).map(([k, [ic, tx]]) => `<option value="${k}">${ic} ${tx}</option>`).join('')}</select></div></div>
      <label for="locnote">Frase na chegada (opcional)</label><input id="locnote" maxlength="90" placeholder="Ex.: A chuva não para desde que vocês chegaram.">
      <button type="button" class="main" id="locgo">✈️ Viajar</button>
      <p class="note">Todos os jogadores veem a viagem pelo mapa e a placa com o nome do lugar. O Mato passa a rolar neste lugar e a batalha usa o cenário que combina com ele.</p></div>`;
  };
  C.hooks.bindMap = () => {
    if (!master()) return;
    document.querySelectorAll('[data-goto]').forEach(b => b.onclick = () => travel(b.dataset.goto, $('locby') ? $('locby').value : 'pe', $('locnote') ? $('locnote').value : ''));
    const go = $('locgo'); if (go) go.onclick = () => travel($('locto').value, $('locby').value, $('locnote').value);
  };
  async function travel(nm, by, note) {
    const p = find(nm); if (!p) return toast('Escolha um lugar do mapa.');
    if (S.loc && S.loc.nm === nm) return toast('O grupo já está aí.');
    // MOs: lugar travado (Corte, Surf, Força, Flash) ou Voar para onde o grupo ainda não foi
    const bl = C.viagemBloqueio ? C.viagemBloqueio(p, by) : [];
    if (bl.length && S.forca !== nm + by) { S.forca = nm + by; toast('🚫 ' + bl.join(' · ') + '. Toque em Viajar de novo para ir mesmo assim.'); return; }
    S.forca = null;
    const v = { nm: p.nm, kind: p.kind, m: p.m, from: S.loc ? S.loc.nm : null, by: MEIOS[by] ? by : 'pe', note: String(note || '').trim().slice(0, 90), ts: Date.now() };
    try {
      await FB.write('loc', v);
      S.loc = v; drawChip(); C.aposViagem && C.aposViagem(v); if (C.tab() === 'mato') C.render();
      if (p.m >= 0) C.save('dexR', p.m);
      for (const t of Object.keys(C.TR())) C.journal && C.journal(t, 'loc', `Chegou em ${p.kind === 'cidade' ? cityName(p.nm) : p.nm}`);
      toast(`Grupo a caminho de ${p.nm}.`);
    } catch (e) { toast('Não deu para mudar o lugar. Confira a conta do Mestre (🔑).'); }
  }

  /* ---------- a animação (todos os aparelhos) ---------- */
  const ov = document.createElement('div'); ov.className = 'loc-ov'; ov.hidden = true; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-live', 'polite');
  document.body.appendChild(ov);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let skip = false;
  ov.onclick = () => { skip = true; ov.classList.add('out'); setTimeout(() => { ov.hidden = true; ov.classList.remove('out'); }, 400); };
  async function show(v) {
    if (!v || !v.ts || v.ts <= S.seen || Date.now() - v.ts > 90000) return;
    S.seen = v.ts; try { sessionStorage.setItem('dexLocSeen', v.ts); } catch (e) { }
    const to = find(v.nm), from = v.from && find(v.from); if (!to) return;
    skip = false;
    const a = from ? from.q : to.q, b = to.q, by = MEIOS[v.by] || MEIOS.pe, title = to.kind === 'cidade' ? cityName(to.nm) : to.nm;
    ov.innerHTML = `<div class="loc-map" style="--x:${a[0]};--y:${a[1]}"><img src="${KANTO}" alt=""><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${from ? `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>` : ''}</svg><span class="loc-dot from" style="left:${a[0]}%;top:${a[1]}%"></span><span class="loc-dot to" style="left:${b[0]}%;top:${b[1]}%"></span><span class="loc-trav" style="left:${a[0]}%;top:${a[1]}%">${by[0]}</span></div>
      <div class="loc-sign"><small>${to.kind === 'cidade' ? (to.nm === 'Planalto Índigo' ? 'Liga Pokémon' : 'Cidade') : esc(to.sub)}</small><b>${esc(title)}</b></div>
      ${v.note ? `<p class="loc-note">${esc(v.note)}</p>` : ''}<p class="loc-skip">toque para fechar</p>`;
    ov.hidden = false; ov.className = 'loc-ov in';
    const map = ov.querySelector('.loc-map'), trav = ov.querySelector('.loc-trav');
    await wait(500); if (skip) return;
    SFX.ping && SFX.ping();
    if (from) {
      map.style.setProperty('--x', b[0]); map.style.setProperty('--y', b[1]);   // a câmera acompanha a viagem
      trav.style.left = b[0] + '%'; trav.style.top = b[1] + '%';
      ov.classList.add('go'); await wait(1900); if (skip) return;
    } else { ov.classList.add('go'); await wait(600); }
    ov.classList.add('arrive'); SFX.local && SFX.local();
    await wait(v.note ? 4600 : 3400); if (skip) return;
    ov.classList.add('out'); await wait(500); ov.hidden = true; ov.className = 'loc-ov';
  }

  /* ---------- Mato: rola sempre no lugar onde o Mestre colocou o grupo ---------- */
  const prevAR = C.hooks.afterRender;
  C.hooks.afterRender = () => {
    prevAR && prevAR();
    if (C.tab() !== 'mato' || !C.FBMODE()) return;
    const sel = document.getElementById('rt'), L = S.loc; if (!sel || !L) return;
    const wrap = sel.parentElement; let nota = wrap.querySelector('.mato-loc');
    if (L.m >= 0) {
      sel.value = String(L.m); sel.disabled = true; C.save('dexR', L.m);
      if (!nota) { nota = document.createElement('small'); nota.className = 'mato-loc'; wrap.appendChild(nota); }
      nota.textContent = '📍 Onde o grupo está. Para rolar em outro lugar, mude o lugar no Mapa.';
    } else {
      sel.disabled = false;
      if (!nota) { nota = document.createElement('small'); nota.className = 'mato-loc'; wrap.appendChild(nota); }
      nota.textContent = `📍 O grupo está em ${cityName(L.nm)}, onde não tem mato. Escolha uma rota ou mude o lugar no Mapa.`;
    }
  };

  /* ---------- assinaturas ---------- */
  const prevStart = C.hooks.start;
  C.hooks.start = () => {
    prevStart && prevStart(); if (!C.FBMODE()) return;
    FB.stream('loc', v => {
      S.loc = v && typeof v === 'object' && v.nm ? v : null; drawChip(); if (C.tab() === 'mato') C.render();
      if (S.loc) { if (S.loc.m >= 0 && master()) C.save('dexR', S.loc.m); show(S.loc); }
      if (C.tab() === 'mapa') C.render();
    }, () => { });
  };
}
