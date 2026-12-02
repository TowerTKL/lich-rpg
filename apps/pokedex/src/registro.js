// Registro do jogo: conquistas da Pokédex (o Professor avalia e dá prêmios), resumo da sessão pronto para o
// WhatsApp e backup de tudo num arquivo (baixar e restaurar). Só o aparelho do Mestre grava.
// Dados: trainers/<t>.cq {10: data, 25: data…}; /pkx/conq {t, q, ts}; /pkx/sessao {ini}.
import { CONQUISTAS, conquistasNovas, proximaConquista, resumoTexto } from './aventura-regras.js';
import { PROF } from './inicial.js';
import { SFX } from './sfx.js';

export function installRegistro(C) {
  const { esc, toast, FB } = C;
  const S = { seen: 0, sessao: 0, ok: false };
  try { S.seen = +(sessionStorage.getItem('dexConqSeen') || 0); } catch (e) { }
  const isMestre = () => !C.isP() && C.FBMODE() && C.canEdit();
  const NM = () => Object.fromEntries((C.BAGITENS || []).map(([k, nm]) => [k, nm]));
  const premioTx = p => Object.entries(p || {}).map(([k, v]) => k === 'money' ? `₽ ${v}` : `${v} ${NM()[k] || k}`).join(', ');
  const prof = () => 'Professor ' + ((C.inicialCfg && C.inicialCfg().prof) || 'Carvalho');
  const estado = () => (FB.hub && FB.hub.state && typeof FB.hub.state === 'object') ? FB.hub.state : null;

  /* ======================= conquistas ======================= */
  let ocupado = false;
  async function conferir() {
    if (!isMestre() || ocupado || !S.ok) return; ocupado = true;
    try {
      for (const t of Object.keys(C.TR())) {
        const novas = conquistasNovas(C.capOf(t).length, (C.TR()[t] || {}).cq); if (!novas.length) continue;
        const T = C.TR()[t]; T.cq = { ...(T.cq || {}) }; for (const c of novas) T.cq[c.q] = Date.now();
        await C.saveTr(t);
        const tot = {}; for (const c of novas) for (const [k, v] of Object.entries(c.p)) tot[k] = (tot[k] || 0) + v;
        if (C.bagOf && C.setBag) { const b = { ...C.bagOf(t) }; for (const [k, v] of Object.entries(tot)) b[k] = (b[k] || 0) + v; await C.setBag(t, b); }
        const c = novas[novas.length - 1];
        C.journal && C.journal(t, 'ins', `Conquista da Pokédex: ${c.nm} (${c.q} espécies). Prêmio: ${premioTx(tot)}`);
        await FB.write('conq', { t, q: c.q, p: tot, ts: Date.now() }).catch(() => { });
        toast(`📘 ${T.nome}: ${c.nm}!`);
      }
    } finally { ocupado = false; }
  }
  setInterval(conferir, 6000);

  C.conqHTML = id => {
    if (!C.FBMODE()) return '';
    const T = C.TR()[id]; if (!T) return '';
    const n = C.capOf(id).length, prox = proximaConquista(n), feitas = T.cq || {};
    return `<div class="xbt cq"><h3 class="th">📘 Conquistas da Pokédex <small>${n} espécies</small></h3>
      <ul class="cq-l">${CONQUISTAS.map(c => `<li class="${feitas[c.q] ? 'ok' : ''}" title="${esc(c.nm)} · prêmio: ${esc(premioTx(c.p))}"><b>${c.q}</b><small>${esc(c.nm)}</small></li>`).join('')}</ul>
      ${prox ? `<div class="mi-bar" role="img" aria-label="${n} de ${prox.q}"><i style="width:${(n / prox.q * 100).toFixed(1)}%"></i></div><p class="note">Faltam ${prox.q - n} para "${esc(prox.nm)}" · prêmio: <b>${esc(premioTx(prox.p))}</b></p>` : '<p class="note">🏆 Pokédex completa!</p>'}</div>`;
  };

  /* tela do Professor para o jogador */
  const ov = document.createElement('div'); ov.className = 'cq-ov'; ov.hidden = true; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Avaliação da Pokédex'); document.body.appendChild(ov);
  function mostrar(e) {
    if (!e || !e.ts || e.ts <= S.seen || Date.now() - e.ts > 600000) return;
    if (!C.isP() || e.t !== C.ME()) return;
    const c = CONQUISTAS.find(x => x.q === +e.q); if (!c) return;
    S.seen = e.ts; try { sessionStorage.setItem('dexConqSeen', e.ts); } catch (x) { }
    ov.innerHTML = `<div class="tlv-box cq-box"><div class="cq-prof">${PROF}</div><h3>${esc(c.nm)}</h3><p class="cq-say"><b>${esc(prof())}:</b> ${esc(c.fala)}</p><p>Você registrou <b>${c.q}</b> espécies. Prêmio guardado na mochila:</p>
      <ul>${Object.entries(e.p || c.p).map(([k, v]) => `<li><b>${k === 'money' ? '₽ ' + v : v + '×'}</b> ${k === 'money' ? 'Dinheiro' : esc(NM()[k] || k)}</li>`).join('')}</ul><button type="button">Obrigado, Professor!</button></div>`;
    ov.hidden = false; SFX.badge && SFX.badge();
    const b = ov.querySelector('button'); b.onclick = () => { ov.hidden = true; }; b.focus();
  }

  /* ======================= resumo da sessão ======================= */
  const md = document.createElement('div'); md.className = 'ev-ov rs-ov'; md.hidden = true; md.setAttribute('role', 'dialog'); md.setAttribute('aria-label', 'Resumo da sessão'); document.body.appendChild(md);
  function resumo() {
    const st = estado() || {}, nomes = Object.fromEntries(Object.entries(C.TR()).map(([t, x]) => [t, x.nome || 'Treinador']));
    const L = C.curLoc && C.curLoc(), lugar = L ? (L.kind === 'cidade' && L.nm !== 'Planalto Índigo' ? 'Cidade de ' + L.nm : L.nm) : '';
    const per = [['sessao', S.sessao ? 'Desde o início da sessão' : 'Últimas 12 horas', S.sessao || Date.now() - 12 * 3600e3], ['24h', 'Últimas 24 horas', Date.now() - 24 * 3600e3], ['7d', 'Últimos 7 dias', Date.now() - 7 * 86400e3], ['tudo', 'Tudo', 0]];
    const draw = k => {
      const p = per.find(x => x[0] === k) || per[0], dt = new Date().toLocaleDateString('pt-BR');
      const tx = resumoTexto(st.hist, nomes, { desde: p[2], titulo: `Pokémon: resumo da sessão (${dt})`, lugar });
      md.innerHTML = `<div class="ev-box rs-box"><div class="ev-top">📋 Resumo da sessão</div><label>Período<select data-rsp>${per.map(x => `<option value="${x[0]}" ${x[0] === p[0] ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></label>
        <textarea readonly rows="14" aria-label="Texto do resumo">${esc(tx)}</textarea>
        <div class="ev-act"><button type="button" data-rsc>📋 Copiar</button><a class="rs-wa" href="https://wa.me/?text=${encodeURIComponent(tx)}" target="_blank" rel="noopener">Abrir no WhatsApp</a><button type="button" data-x>Fechar</button></div></div>`;
      md.querySelector('[data-rsp]').onchange = e => draw(e.target.value);
      md.querySelector('[data-x]').onclick = () => { md.hidden = true; };
      md.querySelector('[data-rsc]').onclick = async () => { const ta = md.querySelector('textarea'); try { await navigator.clipboard.writeText(ta.value); } catch (e) { ta.select(); document.execCommand && document.execCommand('copy'); } toast('📋 Resumo copiado. É só colar no grupo.'); };
    };
    draw('sessao'); md.hidden = false; md.className = 'ev-ov rs-ov in';
  }

  /* ======================= backup ======================= */
  function baixar(st, nomeArq) {
    const blob = new Blob([JSON.stringify({ app: 'pokedex-lich', v: 1, ts: Date.now(), pkx: st }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nomeArq; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const hoje = () => new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-');
  C.backupBaixar = () => { const st = estado(); if (!st) return toast('Ainda carregando os dados. Tente em alguns segundos.'); baixar(st, `pokedex-backup-${hoje()}.json`); toast('💾 Backup baixado. Guarde o arquivo num lugar seguro.'); };
  /* confere um arquivo de backup: { ok, pkx, resumo, erro } */
  function lerBackup(txt) {
    let j; try { j = JSON.parse(txt); } catch (e) { return { ok: false, erro: 'O arquivo não é um backup da Pokédex.' }; }
    const pkx = j && j.app === 'pokedex-lich' && j.pkx && typeof j.pkx === 'object' ? j.pkx : null;
    if (!pkx || !pkx.trainers || typeof pkx.trainers !== 'object') return { ok: false, erro: 'O arquivo não é um backup da Pokédex (faltam os treinadores).' };
    const nms = Object.values(pkx.trainers).map(x => x && x.nome).filter(Boolean);
    return { ok: true, pkx, resumo: `${nms.length} treinador(es): ${nms.join(', ')} · salvo em ${new Date(j.ts || 0).toLocaleString('pt-BR')}` };
  }
  C.lerBackup = lerBackup;
  async function restaurar(file, info) {
    const r = lerBackup(await file.text()); if (!r.ok) { info.textContent = r.erro; return; }
    info.innerHTML = `<b>Restaurar?</b> ${esc(r.resumo)}.<br>Tudo o que está no jogo agora será trocado por isso. Antes, a Pokédex baixa um backup do estado atual. <button type="button" data-bkok>Sim, restaurar</button> <button type="button" data-bkno>Cancelar</button>`;
    info.querySelector('[data-bkno]').onclick = () => { info.textContent = ''; };
    info.querySelector('[data-bkok]').onclick = async e => {
      e.target.disabled = true; const st = estado(); if (st) baixar(st, `pokedex-antes-de-restaurar-${hoje()}.json`);
      try { await FB.write('', r.pkx); toast('✔ Backup restaurado.'); info.textContent = 'Restaurado.'; } catch (x) { toast('Não deu para restaurar. Confira a conta do Mestre (🔑).'); info.textContent = ''; }
    };
  }

  /* ======================= painel do Mestre: seção Sessão ======================= */
  (C.painelSecoes = C.painelSecoes || []).push({
    id: 'sessao', titulo: '📒 Sessão',
    html: () => !C.FBMODE() ? '<p class="mp-note">Conecte o Firebase para usar.</p>' : `<button type="button" class="mp-ev" data-ss="ini">▶️ Começar a sessão <small>${S.sessao ? 'desde ' + new Date(S.sessao).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'marca o início'}</small></button>
      <button type="button" class="mp-ev" data-ss="res">📋 Resumo para o WhatsApp</button>
      <details class="mp-det"><summary>💾 Backup do jogo</summary><button type="button" data-ss="bk">💾 Baixar backup</button><label class="mp-file">📂 Restaurar de um arquivo<input type="file" accept=".json,application/json" data-ss-file></label><p class="mp-note" data-bkinfo aria-live="polite"></p></details>`,
    bind: root => {
      root.querySelectorAll('[data-ss]').forEach(b => b.onclick = async () => {
        const k = b.dataset.ss;
        if (k === 'res') return resumo();
        if (k === 'bk') return C.backupBaixar();
        if (k === 'ini') { if (b.dataset.sure !== '1' && S.sessao && Date.now() - S.sessao < 12 * 3600e3) { b.dataset.sure = '1'; b.querySelector('small').textContent = 'toque de novo para começar outra'; return; } S.sessao = Date.now(); await FB.write('sessao', { ini: S.sessao }).catch(() => { }); toast('▶️ Sessão começou. O resumo conta a partir de agora.'); C.render(); }
      });
      const f = root.querySelector('[data-ss-file]'); if (f) f.onchange = () => { const x = f.files[0]; if (x) restaurar(x, root.querySelector('[data-bkinfo]')); f.value = ''; };
    },
  });

  const prevStart = C.hooks.start;
  C.hooks.start = () => {
    prevStart && prevStart(); if (!C.FBMODE()) return;
    FB.stream('sessao', v => { S.sessao = v && +v.ini > 0 ? +v.ini : 0; }, () => { });
    FB.stream('conq', v => { if (v && typeof v === 'object') mostrar(v); }, () => { });
    FB.stream('trainers', () => { S.ok = true; }, () => { });
  };
}
