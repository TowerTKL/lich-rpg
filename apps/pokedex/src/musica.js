// Trilha sonora das batalhas a partir de uma pasta de músicas no computador do Mestre.
// As músicas NÃO vão para o site: o navegador lê a pasta local (com permissão do Mestre) e toca no aparelho
// dele, que é a caixa de som da mesa. A pasta fica lembrada (no Chrome/Edge) e as escolhas ficam salvas aqui.
import { act } from './regras-batalha.js';

export const CATS = {
  selvagem: 'Pokémon selvagem', raro: 'Selvagem raro / shiny', treinador: 'Treinador', rival: 'Rival',
  lider: 'Líder de Ginásio', elite: 'Elite 4 e Campeão', vilao: 'Equipe Rocket e vilões', lendario: 'Lendário e BOSS', vida: 'Vida baixa (opcional)',
};
const AUDIO = /\.(mp3|ogg|m4a|wav|flac|aac|opus|webm)$/i;
const KANTO = /Red[⧸/ ]Blue|Yellow|FireRed|LeafGreen|\(Kanto\)|Kanto |Let'?s Go|Origins/i;
const RX = [
  ['vida', /Critical Health|Low HP/i],
  ['raro', /Rare Wild|Totem/i],
  ['selvagem', /Wild Pok|Wild Battle/i],
  ['lendario', /Legend(?!.*Red & Blue)|Legendary|Titan|Mewtwo|Mew Battle|Deoxys|Suicune|Raikou|Entei|Ho-?oh|Rayquaza|Kyogre|Groudon|Giratina|Arceus|Reshiram|Zekrom|Solgaleo|Lunala|Necrozma|Eternatus|Eternamax|Zacian|Zamazenta|Calyrex|Dynamax|Ultra Beast|Guardian Deities|Cobalion|Palkia|Dialga|Uxie|Heatran|Regigigas|Spectrier|Legendary Birds|Superboss|Super.?Ancient|Mother Beast/i],
  ['vilao', /Team Rocket|Rocket Boss|Giovanni|Rainbow Rocket|Team Aqua|Magma|Maxie|Archie|Galactic|Cyrus|Team Plasma|Ghetsis|Team Flare|Lysandre|Team Skull|Guzma|Lusamine|Oleana|Chairman Rose|Zinnia|Aether/i],
  ['elite', /Elite|Champion|Battle Legend|World Champion|Frontier|Battle Tower|Anabel|Mustard|Peony|Royal/i],
  ['lider', /Gym Leader|Gym⧸Elite|Kahuna|Piers|Leader Battle/i],
  ['rival', /Rival|Wally|Hau|Gladion|Hop|Bede|Marnie|N Battle|N Final|Klara|Avery|Barry/i],
  ['treinador', /Trainer|Subway|Grunt|Admin|Employee|Recon|Commander|Towers of/i],
];
export function classify(name) {
  const n = name.replace(/\.[^.]+$/, '');
  for (const [c, rx] of RX) if (rx.test(n)) return c;
  return 'treinador';
}
const kanto = n => KANTO.test(n);

/* ---------- pastinha no IndexedDB para lembrar a pasta escolhida ---------- */
const idb = () => new Promise((res, rej) => { const r = indexedDB.open('dexMusica', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const kvGet = async k => { try { const db = await idb(); return await new Promise(r => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); } catch (e) { return null; } };
const kvSet = async (k, v) => { try { const db = await idb(); await new Promise(r => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = r; t.onerror = r; }); } catch (e) { } };

export function installMusica(C) {
  const { $, esc, toast } = C;
  const S = { files: [], handle: null, on: true, cur: null, curName: '', cfg: {}, fading: null, batId: '', lowMode: false };
  try { S.cfg = JSON.parse(localStorage.getItem('dexMusicaCfg') || '{}'); } catch (e) { }
  S.on = S.cfg.on !== false;
  const saveCfg = () => { try { localStorage.setItem('dexMusicaCfg', JSON.stringify({ ...S.cfg, on: S.on })); } catch (e) { } };
  const master = () => !C.isP();   // modo Mestre (a palavra secreta), mesmo antes de conectar
  const audio = new Audio(); audio.loop = true; audio.preload = 'auto';
  const vol = () => Math.max(0, Math.min(1, S.cfg.vol ?? .6));

  /* ---------- carregar a pasta ---------- */
  async function scan(dir) {
    const out = [];
    async function walk(h, path, depth) { for await (const [nm, e] of h.entries()) { if (e.kind === 'file' && AUDIO.test(nm)) out.push({ name: nm, path: path + nm, h: e, cat: classify(nm), kanto: kanto(nm) }); else if (e.kind === 'directory' && depth < 3) await walk(e, path + nm + '/', depth + 1); } }
    await walk(dir, '', 0); return out;
  }
  function fromInput(list) { return [...list].filter(f => AUDIO.test(f.name)).map(f => ({ name: f.name, path: f.webkitRelativePath || f.name, file: f, cat: classify(f.name), kanto: kanto(f.name) })); }
  async function connect(prompt) {
    const h = S.handle || await kvGet('pasta'); if (!h) return false;
    try {
      let p = await h.queryPermission({ mode: 'read' });
      if (p !== 'granted' && prompt) p = await h.requestPermission({ mode: 'read' });
      if (p !== 'granted') { S.handle = h; return false; }
      S.handle = h; S.files = await scan(h); drawBtn(); return true;
    } catch (e) { return false; }
  }
  async function pickFolder() {
    if (window.showDirectoryPicker) {
      try { const h = await window.showDirectoryPicker({ id: 'musicas-pokemon', mode: 'read' }); S.handle = h; await kvSet('pasta', h); S.files = await scan(h); toast(`🎵 ${S.files.length} músicas encontradas.`); drawBtn(); return true; }
      catch (e) { if (e && e.name === 'AbortError') return false; }
    }
    // navegadores sem acesso a pastas: escolher os arquivos (fica só nesta sessão)
    return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = 'audio/*'; i.setAttribute('webkitdirectory', ''); i.onchange = () => { S.files = fromInput(i.files); toast(`🎵 ${S.files.length} músicas carregadas (só nesta sessão).`); drawBtn(); res(true); }; i.click(); });
  }

  /* ---------- escolher a faixa certa ---------- */
  const inCat = c => S.files.filter(f => f.cat === c);
  function choose(cat, prefer) {
    const set = S.cfg.sel && S.cfg.sel[cat];
    if (set && set !== 'auto' && set !== 'rand') { const f = S.files.find(x => x.path === set); if (f) return f; }
    let list = inCat(cat);
    if (!list.length && cat === 'raro') list = inCat('selvagem');
    if (!list.length && cat === 'rival') list = inCat('treinador');
    if (!list.length && cat === 'vilao') list = inCat('treinador');
    if (!list.length && cat === 'lider') list = inCat('elite');
    if (!list.length) list = S.files.filter(f => f.cat !== 'vida');
    if (prefer) { const pr = list.filter(f => prefer.test(f.name)); if (pr.length) list = pr; }
    if (set !== 'rand') { const k = list.filter(f => f.kanto); if (k.length) list = k; }
    return list[Math.floor(Math.random() * list.length)] || null;
  }
  function catFor(b) {
    if (b.kind === 'boss') return ['lendario', new RegExp(C.byNo(act(b.B).n).nm.replace(/[^\w-]/g, '.?'), 'i')];
    if (b.kind === 'selv') { const f = act(b.B); return f.sh || f.boss ? ['raro'] : ['selvagem']; }
    const nm = b.B.nm || '';
    if (/l[ií]der|gin[aá]sio|gym|brock|misty|surge|erika|koga|sabrina|blaine/i.test(nm)) return ['lider'];
    if (/rival|blue|gary/i.test(nm)) return ['rival'];
    if (/rocket|giovanni|equipe|chefe|team|jessie|james/i.test(nm)) return ['vilao'];
    if (/elite|campe[aã]o|lance|lorelei|bruno|agatha|champion/i.test(nm)) return ['elite'];
    return ['treinador'];
  }

  /* ---------- tocar ---------- */
  async function play(f) {
    if (!f) return;
    try {
      const file = f.file || await f.h.getFile();
      if (S.cur) URL.revokeObjectURL(S.cur);
      S.cur = URL.createObjectURL(file); S.curName = f.name;
      audio.src = S.cur; audio.volume = 0; await audio.play();
      fade(vol(), 1200); drawBtn();
    } catch (e) { toast('Não deu para tocar a música. Clique em 🎵 e reconecte a pasta.'); }
  }
  function fade(to, ms, then) {
    clearInterval(S.fading); const from = audio.volume, t0 = Date.now();
    S.fading = setInterval(() => { const p = Math.min(1, (Date.now() - t0) / ms); audio.volume = Math.max(0, Math.min(1, from + (to - from) * p)); if (p >= 1) { clearInterval(S.fading); then && then(); } }, 50);
  }
  function stop(ms = 1500) { if (audio.paused) return; fade(0, ms, () => { audio.pause(); S.curName = ''; drawBtn(); }); }

  /* chamado pela tela de batalha a cada mudança */
  C.musicaBatalha = async b => {
    if (!master() || !S.on) { if (!S.on) stop(400); return; }
    if (!b) { stop(); S.batId = ''; return; }
    if (b.st === 'fim') { if (S.batId === b.id) { stop(2500); S.batId = b.id + ':fim'; } return; }
    if (!S.files.length && !(await connect(false))) return;
    // Vida baixa: troca para a música de tensão, se o Mestre ligou e se existe uma
    const low = S.cfg.vida && inCat('vida').length && b.P.some(p => { const x = act(p); return x.hp > 0 && x.hp / x.max <= .2; });
    if (b.id !== S.batId || low !== S.lowMode) {
      const first = b.id !== S.batId; S.batId = b.id; S.lowMode = low;
      if (low) return play(choose('vida'));
      if (!first && !low && S.lastBattleTrack) return play(S.lastBattleTrack);
      const [cat, prefer] = catFor(b); const f = choose(cat, prefer); S.lastBattleTrack = f; return play(f);
    }
  };
  C.musicaProxima = () => { const b = C.batAtual && C.batAtual(); if (!b) return; const [cat, prefer] = catFor(b); const f = choose(cat === 'lendario' ? 'lendario' : cat, null); S.lastBattleTrack = f; play(f); };

  /* ---------- botão e painel (Mestre) ---------- */
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'musbtn'; btn.hidden = true;
  const top = document.querySelector('.topbar'); if (top) top.appendChild(btn);
  btn.onclick = () => panel();
  function drawBtn() {
    btn.hidden = !master();
    btn.textContent = !S.files.length ? '🎵 Músicas' : S.on ? (S.curName ? '🎵 Tocando' : `🎵 ${S.files.length} músicas`) : '🔇 Músicas';
    btn.title = S.curName || '';
    document.querySelectorAll('.ar-mus').forEach(x => { x.hidden = !master() || !S.files.length; x.textContent = S.on ? '🎵' : '🔇'; x.title = S.curName ? 'Tocando: ' + S.curName.replace(/\.[^.]+$/, '') : 'Música'; });
  }
  C.musicaToggle = () => { S.on = !S.on; saveCfg(); if (!S.on) stop(400); else if (C.batAtual && C.batAtual()) { S.batId = ''; C.musicaBatalha(C.batAtual()); } drawBtn(); };
  C.musicaDraw = drawBtn;

  const ov = document.createElement('div'); ov.className = 'mus-ov'; ov.hidden = true; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Trilha sonora'); document.body.appendChild(ov);
  async function panel() {
    if (!S.files.length) await connect(false);
    const counts = Object.fromEntries(Object.keys(CATS).map(c => [c, inCat(c).length]));
    const short = f => f.name.replace(/\.[^.]+$/, '').replace(/^\d+\s*-\s*/, '').replace(/\s*\((HQ|Full)\)/g, '').replace(/⧸/g, '/');
    ov.innerHTML = `<div class="mus-box"><h3>🎵 Trilha sonora das batalhas</h3>
      <p class="mus-note">As músicas tocam a partir de uma pasta do seu computador, neste aparelho, que é a caixa de som da mesa. Elas não vão para o site nem para os jogadores.</p>
      <div class="mus-row"><button type="button" class="mus-pick">${S.files.length ? '📁 Trocar de pasta' : '📁 Escolher a pasta de músicas'}</button>${!S.files.length && S.handle ? '<button type="button" class="mus-re">🔓 Liberar a pasta de novo</button>' : ''}
        <label class="mus-on"><input type="checkbox" ${S.on ? 'checked' : ''} data-on> Tocar nas batalhas</label>
        <label>Volume <input type="range" min="0" max="1" step=".05" value="${vol()}" data-vol></label></div>
      ${S.files.length ? `<p class="mus-sum"><b>${S.files.length}</b> músicas encontradas${S.curName ? ` · tocando: <i>${esc(short({ name: S.curName }))}</i> <button type="button" class="mus-stop">⏹ Parar</button>` : ''}</p>
      <div class="mus-cats">${Object.entries(CATS).map(([c, t]) => `<div class="mus-cat"><div><b>${t}</b> <small>${counts[c]} faixa${counts[c] === 1 ? '' : 's'}</small></div>
        <select data-sel="${c}"><option value="auto">Automática (Kanto primeiro)</option><option value="rand" ${S.cfg.sel && S.cfg.sel[c] === 'rand' ? 'selected' : ''}>Aleatória de todos os jogos</option>${inCat(c).map(f => `<option value="${esc(f.path)}" ${S.cfg.sel && S.cfg.sel[c] === f.path ? 'selected' : ''}>${esc(short(f))}</option>`).join('')}</select>
        <button type="button" data-try="${c}" title="Ouvir">▶</button></div>`).join('')}</div>
      <label class="mus-on"><input type="checkbox" ${S.cfg.vida ? 'checked' : ''} data-vida> Trocar para a música de "Vida baixa" quando um Pokémon do grupo ficar com 20% ou menos</label>
      <p class="mus-note">Como escolhe: selvagem → "Pokémon selvagem" (shiny → raro); treinador com nome de líder (Brock, Misty…) → Líder; Rival/Blue → Rival; Rocket/Giovanni → vilões; Elite/Campeão/Lance → Elite; BOSS → a faixa do próprio Pokémon (Mewtwo, Suicune…), senão uma de lendário.</p>` : '<p class="mus-note">No Chrome ou Edge a pasta fica lembrada; nos outros navegadores, escolha a pasta de novo a cada sessão.</p>'}
      <div class="mus-row end"><button type="button" class="mus-close">Fechar</button></div></div>`;
    ov.hidden = false;
    ov.querySelector('.mus-close').onclick = () => { ov.hidden = true; if (!C.batAtual || !C.batAtual()) stop(600); };
    ov.querySelector('.mus-pick').onclick = async () => { if (await pickFolder()) panel(); };
    const re = ov.querySelector('.mus-re'); if (re) re.onclick = async () => { if (await connect(true)) panel(); };
    ov.querySelector('[data-on]').onchange = e => { S.on = e.target.checked; saveCfg(); if (!S.on) stop(400); drawBtn(); };
    ov.querySelector('[data-vol]').oninput = e => { S.cfg.vol = +e.target.value; audio.volume = vol(); saveCfg(); };
    const vd = ov.querySelector('[data-vida]'); if (vd) vd.onchange = e => { S.cfg.vida = e.target.checked; saveCfg(); };
    ov.querySelectorAll('[data-sel]').forEach(s => s.onchange = () => { S.cfg.sel = { ...(S.cfg.sel || {}), [s.dataset.sel]: s.value }; saveCfg(); });
    ov.querySelectorAll('[data-try]').forEach(b => b.onclick = () => { const f = choose(b.dataset.try); play(f).then(() => panel()); });
    const st = ov.querySelector('.mus-stop'); if (st) st.onclick = () => { stop(300); setTimeout(panel, 350); };
  }
  ov.addEventListener('click', e => { if (e.target === ov) ov.hidden = true; });

  const prevRender = C.hooks.afterRender;
  C.hooks.afterRender = () => { prevRender && prevRender(); drawBtn(); };
  connect(false).then(drawBtn);
}
