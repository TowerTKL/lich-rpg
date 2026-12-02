// Música da Pokédex para TODOS os aparelhos (Mestre e jogadores), tocada pelo YouTube.
// Fora de batalha toca o tema do lugar onde o grupo está; na batalha, um tema de batalha da playlist
// "All Pokémon Battle Themes"; no Centro Pokémon, o tema do Centro; ao vencer, a fanfarra de vitória.
// Como todos os aparelhos veem o mesmo lugar e a mesma batalha, todos tiram a mesma faixa. O Mestre pode
// forçar uma faixa para todos e escolher a faixa de cada tipo de batalha (/pkx/musica).
// Opcional, só para o Mestre: tocar as batalhas a partir de uma pasta de músicas do computador dele.
import { act } from './regras-batalha.js';
import { CATS, classify, isKanto, escolher, faixaFim, catDaLuta, FAIXAS, LUGAR, REPERTORIO, idDoLink } from './trilha.js';
export { CATS, classify };

const AUDIO = /\.(mp3|ogg|m4a|wav|flac|aac|opus|webm)$/i;

/* ---------- pastinha no IndexedDB para lembrar a pasta escolhida ---------- */
const idb = () => new Promise((res, rej) => { const r = indexedDB.open('dexMusica', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const kvGet = async k => { try { const db = await idb(); return await new Promise(r => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); } catch (e) { return null; } };
const kvSet = async (k, v) => { try { const db = await idb(); await new Promise(r => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = r; t.onerror = r; }); } catch (e) { } };

export function installMusica(C) {
  const { esc, toast, FB } = C;
  const S = { files: [], handle: null, cfg: {}, share: { forc: null, sel: {}, vida: false }, bat: null, batId: '', fimK: null, fimAte: 0, want: null, localKey: '', curName: '' };
  try { S.cfg = JSON.parse(localStorage.getItem('dexMusicaCfg') || '{}'); } catch (e) { }
  try { S.share = { ...S.share, ...JSON.parse(localStorage.getItem('dexMusicaShare') || '{}') }; } catch (e) { }
  const saveCfg = () => { try { localStorage.setItem('dexMusicaCfg', JSON.stringify(S.cfg)); } catch (e) { } };
  const on = () => S.cfg.on !== false;
  const vol = () => Math.max(0, Math.min(1, S.cfg.vol ?? .5));
  const master = () => !C.isP();
  const canShare = () => master() && (!C.FBMODE() || C.canEdit());

  /* escolhas que valem para todos (gravadas pelo Mestre em /pkx/musica) */
  async function setShare(path, v) {
    if (C.FBMODE()) { try { await FB.write('musica/' + path, v); } catch (e) { toast('Não deu para salvar. Confira a conta do Mestre (🔑).'); return; } }
    const [a, b] = path.split('/'); if (b) S.share[a] = { ...(S.share[a] || {}), [b]: v }; else S.share[a] = v;
    try { localStorage.setItem('dexMusicaShare', JSON.stringify(S.share)); } catch (e) { }
    tick();
  }

  /* ---------- o tocador do YouTube (escondido) ---------- */
  const host = document.createElement('div'); host.className = 'yt-host'; host.setAttribute('aria-hidden', 'true'); host.innerHTML = '<div id="ytp"></div>';
  document.body.appendChild(host);
  let P = null, apiP = null, playerP = null, playing = '', fadeT = null, warned = false, broken = '';
  const api = () => apiP || (apiP = new Promise(res => {
    if (window.YT && window.YT.Player) return res(true);
    const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { prev && prev(); res(true); };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => res(false); document.head.appendChild(s);
    setTimeout(() => res(!!(window.YT && window.YT.Player)), 20000);
  }));
  const player = () => playerP || (playerP = api().then(ok => !ok ? null : new Promise(res => {
    const p = new window.YT.Player('ytp', {
      width: 200, height: 200, playerVars: { autoplay: 0, controls: 0, disablekb: 1, fs: 0, playsinline: 1, rel: 0, iv_load_policy: 3 },
      events: { onReady: () => { P = p; res(p); }, onStateChange: onState, onError: onErr },
    });
    setTimeout(() => res(P), 20000);
  })));
  function onState(e) {
    if (e.data === 1) {
      tap.hidden = true;
      if (S.fadeIn) { S.fadeIn = false; try { P.unMute(); P.setVolume(0); } catch (x) { } fadeTo(Math.round(vol() * 100), 1200); }
      else { try { P.unMute(); if (!fadeT || P.getVolume() < vol() * 100 - 2) P.setVolume(Math.round(vol() * 100)); } catch (x) { } }
      // entrou no meio de uma faixa que repete: acerta o ponto para ficar igual ao do Mestre
      const t = S.sync; S.sync = null;
      if (t && t.loop && t.t0) { const d = P.getDuration(), el = (Date.now() - t.t0) / 1000; if (d > 5 && el > d) P.seekTo(el % d, true); }
      return;
    }
    if (e.data === 0) {   // acabou
      const w = S.want; if (!w) return;
      if (w.loop) { P.seekTo(0, true); P.playVideo(); } else if (!segueMestre()) { S.fimK = null; tick(); }
    }
  }
  function onErr(e) {
    broken = playing;
    if (!warned) { warned = true; toast(location.protocol === 'file:' ? '🎵 A música do YouTube só toca na Pokédex do site, não no arquivo.' : '🎵 Esta música do YouTube não quis tocar aqui.'); }
    if (e && e.data === 153) apiP = Promise.resolve(false);
  }
  function fadeTo(to, ms, then) {
    clearInterval(fadeT); if (!P || !P.setVolume) { then && then(); return; }
    const from = P.getVolume ? P.getVolume() : 0, t0 = Date.now();
    fadeT = setInterval(() => { const p = Math.min(1, (Date.now() - t0) / ms); try { P.setVolume(Math.round(from + (to - from) * p)); } catch (e) { } if (p >= 1) { clearInterval(fadeT); fadeT = null; then && then(); } }, 60);
  }
  async function playYT(t) {
    const key = t ? t.id : '';
    if (key === playing) return;
    playing = key;
    if (!t) { if (P) fadeTo(0, 900, () => { if (playing === '') try { P.pauseVideo(); } catch (e) { } }); return; }
    if (location.protocol === 'file:' && warned) return;
    const p = await player(); if (!p || playing !== key) return;
    // o volume só "pega" depois que o vídeo começa a tocar: a subida do volume acontece no estado PLAYING
    const go = () => { if (playing !== key) return; clearInterval(fadeT); fadeT = null; try { p.unMute(); p.loadVideoById({ videoId: t.id, startSeconds: Math.max(0, (Date.now() - (t.t0 || Date.now())) / 1000) }); S.sync = t; S.fadeIn = true; } catch (e) { return; } setTimeout(checkTap, 2500); };
    try { if (p.getPlayerState() === 1) fadeTo(0, 700, go); else go(); } catch (e) { go(); }
  }
  /* os navegadores só deixam tocar som depois de um toque: o botãozinho aparece quando foi bloqueado */
  const tap = document.createElement('button'); tap.type = 'button'; tap.className = 'mus-tap'; tap.hidden = true; tap.textContent = '🔊 Toque para ouvir a música';
  document.body.appendChild(tap);
  const unlock = () => { if (!P || !playing) return; try { P.unMute(); P.playVideo(); P.setVolume(Math.round(vol() * 100)); } catch (e) { } tap.hidden = true; };
  tap.onclick = unlock;
  addEventListener('pointerdown', () => { if (!tap.hidden) unlock(); }, true);
  function checkTap() { try { tap.hidden = !P || !playing || broken === playing || P.getPlayerState() === 1 || !on(); } catch (e) { tap.hidden = true; } }

  /* ---------- pasta do computador (opcional, só o Mestre, só as batalhas) ---------- */
  const audio = new Audio(); audio.loop = true; audio.preload = 'auto';
  let afade = null, cur = null;
  async function scan(dir) {
    const out = [];
    async function walk(h, path, depth) { for await (const [nm, e] of h.entries()) { if (e.kind === 'file' && AUDIO.test(nm)) out.push({ name: nm, path: path + nm, h: e, cat: classify(nm), kanto: isKanto(nm) }); else if (e.kind === 'directory' && depth < 3) await walk(e, path + nm + '/', depth + 1); } }
    await walk(dir, '', 0); return out;
  }
  async function connect(prompt) {
    const h = S.handle || await kvGet('pasta'); if (!h) return false;
    try {
      let p = await h.queryPermission({ mode: 'read' });
      if (p !== 'granted' && prompt) p = await h.requestPermission({ mode: 'read' });
      S.handle = h; if (p !== 'granted') return false;
      S.files = await scan(h); return true;
    } catch (e) { return false; }
  }
  async function pickFolder() {
    if (window.showDirectoryPicker) {
      try { const h = await window.showDirectoryPicker({ id: 'musicas-pokemon', mode: 'read' }); S.handle = h; await kvSet('pasta', h); S.files = await scan(h); toast(`🎵 ${S.files.length} músicas encontradas.`); return true; }
      catch (e) { if (e && e.name === 'AbortError') return false; }
    }
    return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = 'audio/*'; i.setAttribute('webkitdirectory', ''); i.onchange = () => { S.files = [...i.files].filter(f => AUDIO.test(f.name)).map(f => ({ name: f.name, path: f.webkitRelativePath || f.name, file: f, cat: classify(f.name), kanto: isKanto(f.name) })); toast(`🎵 ${S.files.length} músicas carregadas (só nesta sessão).`); res(true); }; i.click(); });
  }
  const inCat = c => S.files.filter(f => f.cat === c);
  function chooseLocal(cat, prefer) {
    let list = inCat(cat);
    for (const [a, b] of [['raro', 'selvagem'], ['rival', 'treinador'], ['vilao', 'treinador'], ['lider', 'elite']]) if (!list.length && cat === a) list = inCat(b);
    if (!list.length) list = S.files.filter(f => f.cat !== 'vida');
    if (prefer) { const rx = new RegExp(prefer.replace(/[^\wÀ-ú]/g, '.?'), 'i'); const pr = list.filter(f => rx.test(f.name)); if (pr.length) list = pr; }
    const k = list.filter(f => f.kanto); if (k.length) list = k;
    return list[Math.floor(Math.random() * list.length)] || null;
  }
  function afadeTo(to, ms, then) { clearInterval(afade); const from = audio.volume, t0 = Date.now(); afade = setInterval(() => { const p = Math.min(1, (Date.now() - t0) / ms); audio.volume = Math.max(0, Math.min(1, from + (to - from) * p)); if (p >= 1) { clearInterval(afade); then && then(); } }, 50); }
  async function playLocal(f) {
    if (!f) return;
    try { const file = f.file || await f.h.getFile(); if (cur) URL.revokeObjectURL(cur); cur = URL.createObjectURL(file); S.curName = f.name.replace(/\.[^.]+$/, ''); audio.src = cur; audio.volume = 0; await audio.play(); afadeTo(vol(), 1200); }
    catch (e) { toast('Não deu para tocar a música da pasta. Abra 🎵 Música e libere a pasta de novo.'); }
  }
  function stopLocal() { if (!S.localKey) return; S.localKey = ''; S.curName = ''; afadeTo(0, 1200, () => audio.pause()); }
  function localBattle(ctx) {
    const key = ctx.bat.id + (ctx.vidaBaixa ? ':low' : '');
    if (S.localKey === key) return; S.localKey = key;
    if (ctx.vidaBaixa && inCat('vida').length) return playLocal(chooseLocal('vida'));
    const [cat, prefer] = catDaLuta(ctx.bat, ctx.nomeDoBoss, ctx.shiny); playLocal(chooseLocal(cat, prefer));
  }

  /* ---------- o que deve tocar agora ---------- */
  function contexto() {
    const b = S.bat; let nomeDoBoss = '', shiny = false, low = false;
    if (b) {
      const f = act(b.B) || {};
      nomeDoBoss = b.kind === 'boss' ? ((C.byNo(f.n) || {}).nm || '') : '';
      shiny = !!f.sh;
      low = !!S.share.vida && b.P.some(p => { const x = act(p); return x && x.hp > 0 && x.hp / x.max <= .2; });
    }
    let forc = S.share.forc && S.share.forc.id ? S.share.forc : null;
    if (S.evt && Date.now() < S.evt.ate) forc = { id: S.evt.k };   // evolução: toca a música dela por alguns segundos
    if (forc && forc.bat && (!b || b.id !== forc.bat)) forc = null;   // a troca feita no ⏭ vale só para aquela luta
    const L = C.curLoc && C.curLoc();
    return { forcada: forc, bat: b, nomeDoBoss, shiny, vidaBaixa: low, sel: S.share.sel || {}, fim: S.fimK && Date.now() < S.fimAte ? S.fimK : null, centro: !!document.querySelector('.cen-ov:not([hidden])'), lugar: L && L.nm };
  }
  /* tudo parte do Mestre: o aparelho dele decide a faixa e publica em /pkx/musica/agora (com a hora em que
     começou); os jogadores tocam exatamente essa faixa, no mesmo ponto. Sem Firebase, cada aparelho decide sozinho. */
  const segueMestre = () => C.FBMODE() && !canShare();
  function publish(t) {
    const id = t ? t.id + ':' + t.t0 : '-';
    if (S.pub === id) return; S.pub = id;
    FB.write('musica/agora', t ? { id: t.id, nm: t.nm, loop: !!t.loop, t0: t.t0 } : { id: '-', t0: Date.now() }).catch(() => { S.pub = ''; });
  }
  function tick() {
    const ctx = contexto();
    let t;
    if (segueMestre()) {
      const a = S.share.agora;
      t = a && a.id && a.id !== '-' ? { k: 'agora', id: a.id, nm: a.nm || 'Música do Mestre', loop: a.loop !== false, t0: +a.t0 || Date.now() } : null;
    } else {
      t = escolher(ctx);
      if (t) { if (S.lastId !== t.id) { S.lastId = t.id; S.t0 = Date.now(); } t.t0 = S.t0; } else S.lastId = '';
      if (C.FBMODE() && canShare()) publish(t);
    }
    S.want = on() ? t : null;
    const local = master() && S.cfg.fonte === 'pasta' && S.files.length && ctx.bat && !ctx.forcada && on();
    if (local) { playYT(null); localBattle(ctx); } else { stopLocal(); playYT(S.want); }
    if (!S.want) tap.hidden = true;
    drawBtn();
  }
  setInterval(tick, 1000);

  /* chamado pela tela de batalha a cada mudança (em todos os aparelhos) */
  C.musicaBatalha = b => {
    if (b && b.st === 'fim') { if (S.batId === b.id) { S.fimK = faixaFim(b); S.fimAte = Date.now() + 30000; S.batId = b.id + ':fim'; } S.bat = null; }
    else if (b) { if (S.batId !== b.id) { S.batId = b.id; S.fimK = null; } S.bat = b; }
    else S.bat = null;
    tick();
  };
  /* ⏭ na batalha (Mestre): outra faixa do mesmo tipo, para todos, só nesta luta */
  C.musicaProxima = () => {
    const b = S.bat; if (!b || !canShare()) return;
    const ctx = contexto(); const [cat] = catDaLuta(b, ctx.nomeDoBoss, ctx.shiny);
    if (S.cfg.fonte === 'pasta' && S.files.length) { S.localKey = b.id; return playLocal(chooseLocal(cat)); }
    const list = REPERTORIO.filter(x => x.cat === cat); if (!list.length) return;
    const i = list.findIndex(x => S.want && x.id === S.want.id), n = list[(i + 1) % list.length];
    setShare('forc', { id: n.id, nm: n.nm, ts: Date.now(), bat: b.id });
    toast('🎵 ' + n.nm);
  };
  C.musicaEvento = (k, ms) => { S.evt = { k, ate: Date.now() + (ms || 12000) }; tick(); setTimeout(tick, (ms || 12000) + 200); };
  C.musicaToggle = () => { S.cfg.on = !on(); saveCfg(); tick(); if (on()) unlock(); };
  C.musicaVol = v => { if (v == null) return vol(); S.cfg.vol = Math.max(0, Math.min(1, +v)); saveCfg(); try { P && P.setVolume(Math.round(vol() * 100)); } catch (e) { } audio.volume = vol(); };
  C.musicaOn = v => { if (v == null) return on(); S.cfg.on = !!v; saveCfg(); tick(); if (v) unlock(); };
  C.musicaAgora = () => S.curName || (S.want ? S.want.nm : '');

  /* ---------- botão e painel ---------- */
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'musbtn';
  const top = document.querySelector('.topbar'); if (top) top.appendChild(btn);
  btn.onclick = () => panel();
  const ov = document.createElement('div'); ov.className = 'mus-ov'; ov.hidden = true; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Música'); document.body.appendChild(ov);
  function drawBtn() {
    btn.textContent = '🎵 Músicas para todos'; btn.hidden = !master();
    document.querySelectorAll('.pf-now').forEach(x => { x.textContent = C.musicaAgora() ? '▶ Tocando: ' + C.musicaAgora() : ''; });
    btn.title = C.musicaAgora() ? 'Tocando: ' + C.musicaAgora() : '';
    document.querySelectorAll('.ar-mus').forEach(x => { x.hidden = false; x.textContent = on() ? '🎵' : '🔇'; x.title = C.musicaAgora() ? 'Tocando: ' + C.musicaAgora() + ' (toque para desligar)' : 'Música'; });
    document.querySelectorAll('.ar-next').forEach(x => { x.hidden = !canShare() || !S.bat; });
    const now = ov.querySelector('.mus-now'); if (now) now.innerHTML = nowHTML();
  }
  C.musicaDraw = drawBtn;
  const ytUrl = id => 'https://www.youtube.com/watch?v=' + id;
  function nowHTML() { const t = S.curName ? { nm: S.curName } : S.want; return t ? `▶ Tocando: <b>${esc(t.nm)}</b>${t.id ? ` · <a href="${ytUrl(t.id)}" target="_blank" rel="noopener">ver no YouTube</a>` : ' (pasta do computador)'}` : on() ? 'Nada tocando agora.' : 'Música desligada neste aparelho.'; }

  const lugares = Object.entries(FAIXAS).filter(([k]) => !['vitoria', 'vitoriaLider', 'captura'].includes(k));
  async function panel() {
    if (master() && !S.files.length) await connect(false);
    const sh = S.share, f = sh.forc && sh.forc.id && !sh.forc.bat ? sh.forc.id : '';
    const opt = (v, t, sel) => `<option value="${esc(v)}" ${sel ? 'selected' : ''}>${esc(t)}</option>`;
    ov.innerHTML = `<div class="mus-box"><h3>🎵 Músicas para todos</h3>
      <p class="mus-now">${nowHTML()}</p>
      <p class="mus-note">A música vem do YouTube e parte de você: o tema do lugar onde o grupo está, a batalha, o Centro Pokémon e a vitória. Todos ouvem a mesma faixa, no mesmo ponto. Volume e liga/desliga ficam em ⚙️ Configurações.</p>
      ${canShare() ? `<h4>Para todos os jogadores</h4>
      <div class="mus-row"><select data-forc aria-label="Faixa para todos">${opt('', 'Automática (lugar e batalha)', !f)}${opt('-', '🔇 Silêncio para todos', f === '-')}
        <optgroup label="Lugares e momentos">${lugares.map(([k, [, nm]]) => opt(k, nm, f === k)).join('')}</optgroup>
        <optgroup label="Batalhas">${REPERTORIO.map(x => opt(x.id, x.nm, f === x.id)).join('')}</optgroup>
        ${f && !FAIXAS[f] && f !== '-' && !REPERTORIO.some(x => x.id === f) ? opt(f, sh.forc.nm || 'Link colado', true) : ''}</select></div>
      <form class="mus-row mus-link"><input placeholder="Ou cole um link do YouTube" aria-label="Link do YouTube" maxlength="200"><button type="submit">▶ Tocar para todos</button></form>
      <details><summary>Faixa de cada tipo de batalha</summary><div class="mus-cats">${Object.entries(CATS).filter(([c]) => c !== 'vida').map(([c, t]) => `<div class="mus-cat"><b>${t}</b>
        <select data-sel="${c}" aria-label="${esc(t)}">${opt('kanto', 'Kanto (sorteada entre as de Kanto)', !sh.sel[c] || sh.sel[c] === 'kanto')}${opt('todos', 'Sorteada entre todos os jogos', sh.sel[c] === 'todos')}${REPERTORIO.filter(x => x.cat === c).map(x => opt(x.id, x.nm, sh.sel[c] === x.id)).join('')}</select></div>`).join('')}</div>
        <label class="mus-on"><input type="checkbox" ${sh.vida ? 'checked' : ''} data-vida> Trocar para a música de "vida baixa" quando um Pokémon do grupo ficar com 20% ou menos</label></details>
      <details><summary>Tema de cada lugar</summary><ul class="mus-lug">${Object.entries(LUGAR).map(([l, k]) => `<li>${esc(l)} → <i>${esc(FAIXAS[k][1])}</i></li>`).join('')}</ul></details>
      <details><summary>Batalhas com a pasta do meu computador (só neste aparelho)</summary>
        <label class="mus-on"><input type="checkbox" ${S.cfg.fonte === 'pasta' ? 'checked' : ''} data-fonte> Nas batalhas, tocar da pasta neste aparelho (os jogadores continuam ouvindo pelo YouTube)</label>
        <div class="mus-row"><button type="button" class="mus-pick">${S.files.length ? `📁 Trocar de pasta (${S.files.length} músicas)` : '📁 Escolher a pasta de músicas'}</button>${!S.files.length && S.handle ? '<button type="button" class="mus-re">🔓 Liberar a pasta de novo</button>' : ''}</div></details>` : ''}
      <div class="mus-row end"><button type="button" class="mus-close">Fechar</button></div></div>`;
    ov.hidden = false;
    const q = s => ov.querySelector(s);
    q('.mus-close').onclick = () => { ov.hidden = true; };
    if (!canShare()) return;
    q('[data-forc]').onchange = e => { const v = e.target.value; setShare('forc', v ? { id: v, ts: Date.now() } : null); };
    q('.mus-link').onsubmit = e => { e.preventDefault(); const id = idDoLink(e.target.querySelector('input').value); if (!id) return toast('Esse link não parece ser de um vídeo do YouTube.'); setShare('forc', { id, nm: 'Link do Mestre', ts: Date.now() }); toast('🎵 Tocando para todos.'); setTimeout(panel, 300); };
    ov.querySelectorAll('[data-sel]').forEach(s => s.onchange = () => setShare('sel/' + s.dataset.sel, s.value === 'kanto' ? null : s.value));
    q('[data-vida]').onchange = e => setShare('vida', e.target.checked || null);
    q('[data-fonte]').onchange = e => { S.cfg.fonte = e.target.checked ? 'pasta' : 'yt'; saveCfg(); S.localKey = ''; tick(); };
    q('.mus-pick').onclick = async () => { if (await pickFolder()) panel(); };
    const re = q('.mus-re'); if (re) re.onclick = async () => { if (await connect(true)) panel(); };
  }
  ov.addEventListener('click', e => { if (e.target === ov) ov.hidden = true; });

  /* ---------- assinaturas ---------- */
  const prevStart = C.hooks.start;
  C.hooks.start = () => {
    prevStart && prevStart(); if (!C.FBMODE()) return;
    FB.stream('musica', v => { v = v && typeof v === 'object' ? v : {}; S.share = { forc: v.forc && v.forc.id ? v.forc : null, sel: v.sel && typeof v.sel === 'object' ? v.sel : {}, vida: !!v.vida, agora: v.agora && v.agora.id ? v.agora : null }; tick(); if (!ov.hidden && !ov.contains(document.activeElement)) panel(); }, () => { });
  };
  const prevRender = C.hooks.afterRender;
  C.hooks.afterRender = () => { prevRender && prevRender(); drawBtn(); };
  if (master()) connect(false);
  tick();
}
