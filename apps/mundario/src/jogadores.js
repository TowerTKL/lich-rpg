// Página dos jogadores: o mundo que o Mestre liberou, ao vivo. Só leitura.
import './jogadores.css';
import { registerSW } from 'virtual:pwa-register';
if (location.protocol.startsWith('http')) registerSW({ immediate: true });

const ROOT = 'https://pokedex-lich-default-rtdb.firebaseio.com/mundpub';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const LS = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
const TYPES = { character: ['🧑', 'Personagens'], location: ['🗺️', 'Locais'], faction: ['⚔️', 'Facções'], item: ['💎', 'Itens & Artefatos'], lore: ['📖', 'Lore'] };
const QST = { ativa: 'Ativa', concluida: 'Concluída', falhou: 'Falhou' };
const TABS = [['fichas', 'Fichas'], ['tempo', 'Linha do tempo'], ['missoes', 'Missões'], ['diario', 'Diário']];

let W = null, pid = new URLSearchParams(location.search).get('m') || LS.get('mundoPid') || '', tab = LS.get('mundoTab') || 'fichas', seen = 0, es = null;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 5000); }

/* ---- escolher o mundo (quando o link não diz qual) ---- */
async function pick() {
  $('main').innerHTML = '<p class="muted">Procurando mundos publicados…</p>';
  try {
    const r = await fetch(ROOT + '.json'); const all = (await r.json()) || {};
    const list = Object.entries(all).map(([k, v]) => [k, v && v.name]).filter(x => x[1]);
    $('wname').textContent = 'Escolha o mundo';
    $('main').innerHTML = list.length ? `<div class="picks">${list.map(([k, n]) => `<button type="button" data-p="${esc(k)}">${esc(n)}</button>`).join('')}</div>` : '<p class="muted">O Mestre ainda não publicou nenhum mundo.</p>';
    $('main').querySelectorAll('[data-p]').forEach(b => b.onclick = () => { pid = b.dataset.p; LS.set('mundoPid', pid); open(); });
    $('sync').textContent = 'Conectado'; $('sync').classList.add('ok');
  } catch { $('sync').textContent = 'Sem conexão: confira a internet'; }
}

/* ---- conexão ao vivo ---- */
function open() {
  if (es) es.close(); $('swap').hidden = false;
  seen = +(LS.get('mundoSeen:' + pid) || 0);
  es = new EventSource(`${ROOT}/${encodeURIComponent(pid)}.json`);
  let node = null;
  const h = e => {
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.path === '/') node = m.data; else { node = node || {}; const k = m.path.replace(/^\//, ''); if (e.type === 'patch') Object.assign(node, m.data); else node[k] = m.data; }
    if (!node) { $('wname').textContent = 'Mundo fora do ar'; $('main').innerHTML = '<p class="muted">O Mestre tirou este mundo do ar (ou o link mudou).</p>'; return; }
    try { const nw = JSON.parse(node.j); const first = !W; W = nw; render(); announce(first); } catch { }
    $('sync').textContent = 'Ao vivo'; $('sync').classList.add('ok');
  };
  es.addEventListener('put', h); es.addEventListener('patch', h);
  es.onerror = () => { $('sync').textContent = 'Reconectando…'; $('sync').classList.remove('ok'); };
}
$('swap').onclick = () => { if (es) es.close(); W = null; pid = ''; LS.set('mundoPid', ''); history.replaceState(null, '', location.pathname); pick(); };

/* avisa o que foi revelado desde a última visita */
function announce(first) {
  const items = [...Object.entries(W.ents || {}).map(([id, e]) => [e.at, e.ti]), ...(W.evs || []).map(e => [e.at, e.ti]), ...(W.logs || []).map(l => [l.at, 'Sessão ' + l.n])].filter(x => x[0] > seen);
  if (seen && items.length) toast((items.length === 1 ? 'Revelado: ' : `${items.length} coisas novas: `) + items.slice(0, 3).map(x => x[1]).join(', ') + (items.length > 3 ? '…' : ''));
  const mx = Math.max(seen, ...items.map(x => x[0] || 0));
  if (!seen && first) { seen = mx || 1; } // primeira visita: nada é "novo"
  setTimeout(() => { seen = Math.max(seen, mx); LS.set('mundoSeen:' + pid, seen); }, 1500);
}
const isNew = at => seen && at > seen;

/* ---- telas ---- */
function render() {
  document.title = W.name + ' · mundo da campanha';
  $('wname').textContent = W.name; $('wdesc').textContent = W.desc || '';
  const c = W.cal; $('today').hidden = !c; if (c && c.months && c.months[c.today.m - 1]) $('today').innerHTML = `📅 Hoje na campanha: <b>${c.today.d} de ${esc(c.months[c.today.m - 1][0].toLowerCase())} de ${c.today.y}${c.era ? ', ' + esc(c.era) : ''}</b>`;
  const counts = { fichas: Object.keys(W.ents || {}).length, tempo: (W.evs || []).length, missoes: (W.quests || []).length, diario: (W.logs || []).length };
  $('tabs').innerHTML = TABS.filter(([k]) => k === 'fichas' || counts[k]).map(([k, l]) => `<button type="button" role="tab" aria-selected="${tab === k}" data-t="${k}">${l} <small>${counts[k]}</small></button>`).join('');
  $('tabs').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; LS.set('mundoTab', tab); render(); });
  if (!counts[tab] && tab !== 'fichas') tab = 'fichas';
  const q = norm($('q').value);
  const m = $('main');
  if (tab === 'fichas') {
    const ents = Object.entries(W.ents || {}).filter(([, e]) => !q || norm(e.ti + ' ' + e.su + ' ' + e.h + ' ' + (e.f || []).flat().join(' ')).includes(q));
    m.innerHTML = ents.length ? Object.keys(TYPES).map(t => { const l = ents.filter(([, e]) => e.ty === t).sort((a, b) => a[1].ti.localeCompare(b[1].ti)); return l.length ? `<section><h2>${TYPES[t][0]} ${TYPES[t][1]}</h2><div class="grid">${l.map(([id, e]) => `<button type="button" class="ecard" data-e="${esc(id)}">${e.img ? `<img src="${esc(e.img)}" alt="">` : `<span class="ph">${TYPES[t][0]}</span>`}<span class="et">${esc(e.ti)}${isNew(e.at) ? ' <i class="new">novo</i>' : ''}</span>${e.su ? `<span class="es">${esc(e.su)}</span>` : ''}</button>`).join('')}</div></section>` : ''; }).join('')
      : `<p class="muted">${q ? 'Nada encontrado.' : 'O Mestre ainda não revelou nenhuma ficha. Fique de olho!'}</p>`;
  } else if (tab === 'tempo') {
    m.innerHTML = `<ol class="tl">${(W.evs || []).filter(e => !q || norm(e.ti + ' ' + e.d).includes(q)).map(e => `<li><span class="when">${esc(e.w || '—')}</span> <b>${esc(e.ti)}</b>${isNew(e.at) ? ' <i class="new">novo</i>' : ''}${e.d ? `<p>${esc(e.d)}</p>` : ''}${(e.e || []).length ? `<p class="lk">${e.e.map(id => W.ents[id] ? `<a href="#" data-e="${esc(id)}">${esc(W.ents[id].ti)}</a>` : '').join(' · ')}</p>` : ''}</li>`).join('')}</ol>`;
  } else if (tab === 'missoes') {
    const ord = { ativa: 0, concluida: 1, falhou: 2 };
    m.innerHTML = `<div class="quests">${[...(W.quests || [])].sort((a, b) => ord[a.st] - ord[b.st]).filter(x => !q || norm(x.ti + ' ' + x.d).includes(q)).map(x => `<article class="quest ${esc(x.st)}"><span class="qs">${esc(QST[x.st] || x.st)}</span><h3>${esc(x.ti)}</h3>${x.d ? `<p>${esc(x.d)}</p>` : ''}
      ${(x.ob || []).length ? `<ul>${x.ob.map(([t, d]) => `<li class="${d ? 'done' : ''}">${d ? '☑' : '☐'} ${esc(t)}</li>`).join('')}</ul>` : ''}
      <p class="lk">${x.gv && W.ents[x.gv] ? `Quem pediu: <a href="#" data-e="${esc(x.gv)}">${esc(W.ents[x.gv].ti)}</a>` : ''}${x.pl && W.ents[x.pl] ? ` · Onde: <a href="#" data-e="${esc(x.pl)}">${esc(W.ents[x.pl].ti)}</a>` : ''}${x.rw ? ` · Recompensa: ${esc(x.rw)}` : ''}</p></article>`).join('')}</div>`;
  } else {
    m.innerHTML = (W.logs || []).filter(l => !q || norm(l.ti + ' ' + l.sm).includes(q)).map(l => `<article class="log"><h3>Sessão ${l.n}${l.ti ? ' — ' + esc(l.ti) : ''}${isNew(l.at) ? ' <i class="new">novo</i>' : ''}</h3><p class="when">${esc(l.dt ? l.dt.split('-').reverse().join('/') : '')} · ${esc(l.c)}</p>${esc(l.sm).split('\n').map(p => p.trim() ? `<p>${p}</p>` : '').join('')}</article>`).join('');
  }
  m.querySelectorAll('[data-e]').forEach(b => b.addEventListener('click', ev => { ev.preventDefault(); detail(b.dataset.e); }));
}
$('q').addEventListener('input', () => W && render());

function detail(id) {
  const e = W.ents[id]; if (!e) return;
  $('detb').innerHTML = `${e.img ? `<img class="dimg" src="${esc(e.img)}" alt="">` : ''}<p class="kicker">${TYPES[e.ty]?.[0] || ''} ${esc(e.cat || TYPES[e.ty]?.[1] || '')}</p><h2 id="dett">${esc(e.ti)}</h2>${e.su ? `<p class="su">${esc(e.su)}</p>` : ''}
   ${(e.f || []).length ? `<dl>${e.f.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
   <div class="body">${e.h || ''}</div>
   ${(e.rel || []).length ? `<p class="lk">🔗 ${e.rel.map(([l, o, out]) => W.ents[o] ? (out ? `${esc(l)} <a href="#" data-e="${esc(o)}">${esc(W.ents[o].ti)}</a>` : `<a href="#" data-e="${esc(o)}">${esc(W.ents[o].ti)}</a> ${esc(l)}`) : '').join(' · ')}</p>` : ''}`;
  $('det').hidden = false; $('detx').focus();
  $('detb').querySelectorAll('[data-e]').forEach(a => a.addEventListener('click', ev => { ev.preventDefault(); detail(a.dataset.e); }));
}
$('detx').onclick = () => { $('det').hidden = true; };
$('det').addEventListener('click', e => { if (e.target.id === 'det') $('det').hidden = true; });
addEventListener('keydown', e => { if (e.key === 'Escape') $('det').hidden = true; });

if (pid) { LS.set('mundoPid', pid); open(); } else pick();
setTimeout(() => { if (!W && pid && $('sync').textContent === 'Conectando…') $('sync').textContent = 'Sem conexão: confira a internet'; }, 10000);
