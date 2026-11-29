import { AMB, SOUNDS, ambPlay, bindAmbPanel } from '../app/sons.js';
import { put } from '../db.js';
import { applyBody, bindDrag, openDocEditor, renameManuscript, snapshotNow, treeClick } from './arrastar.js';
import { compile, compileTxt, currentProfile, openProfiles } from './compilar.js';
import { exportDocx } from './docx.js';
import { maybeSnapshot } from './versoes.js';
import { S, spellAttr } from '../state.js';
import { renderMain, renderNav } from '../ui/shell.js';
import { $, closeModal, debounce, esc, modal, now, toast, uid } from '../util.js';


/* ============ manuscritos ============ */
export const today=()=>new Date().toISOString().slice(0,10);
export const wordCount=s=>((s||'').trim().match(/\S+/g)||[]).length;
export const STATUS={rascunho:{l:'Rascunho',c:'#9aa3b2'},revisao:{l:'Revisão',c:'#f59e0b'},pronto:{l:'Pronto',c:'#10b981'}};
export function totalWords(){return S.docnodes.filter(n=>n.kind==='scene').reduce((a,n)=>a+(n.wordCount||0),0);}
export function msNodes(mid){return S.docnodes.filter(n=>n.manuscriptId===mid);}
export function chaptersOf(mid){return msNodes(mid).filter(n=>n.kind==='folder'&&!n.parentId).sort((a,b)=>a.order-b.order);}
export function scenesOf(mid,parentId){return msNodes(mid).filter(n=>n.kind==='scene'&&(n.parentId||null)===(parentId||null)).sort((a,b)=>a.order-b.order);}
export function msWords(mid){return msNodes(mid).filter(n=>n.kind==='scene').reduce((a,n)=>a+(n.wordCount||0),0);}
export function wordsToday(){const id=S.projectId+'|'+today();const s=S.sessions.find(x=>x.id===id);return s?s.words:0;}
export const dayStr=d=>d.toISOString().slice(0,10);
export function wordsOnDay(ds){const s=S.sessions.find(x=>x.id===S.projectId+'|'+ds);return s?s.words:0;}
export function last7Days(){const out=[];const wk=['dom','seg','ter','qua','qui','sex','sáb'];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);out.push({ds:dayStr(d),label:wk[d.getDay()],words:wordsOnDay(dayStr(d))});}return out;}
export function streakDays(goal){if(goal<=0)return 0;let n=0;const d=new Date();if(wordsOnDay(dayStr(d))<goal)d.setDate(d.getDate()-1);while(wordsOnDay(dayStr(d))>=goal){n++;d.setDate(d.getDate()-1);}return n;}
export function countOcc(text,q){if(!q)return 0;const t=(text||'').toLowerCase(),s=q.toLowerCase();if(!s)return 0;let i=0,n=0;while((i=t.indexOf(s,i))>=0){n++;i+=s.length;}return n;}
export function replaceAllStr(text,q,rep){if(!q)return text;const re=new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi');return(text||'').replace(re,()=>rep);}
export function labelColor(s){let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return`hsl(${h%360} 62% ${S.theme==='light'?'42%':'63%'})`;}
export const san=t=>(t||'').replace(/[^\p{L}\p{N}\- ]+/gu,'').replace(/\s+/g,' ').trim()||'manuscrito';
export async function addWords(delta){if(!delta)return;const id=S.projectId+'|'+today();let s=S.sessions.find(x=>x.id===id);if(!s){s={id,projectId:S.projectId,day:today(),words:0};S.sessions.push(s);}s.words+=delta;await put('sessions',s);}
export function renderManuscripts(m){
  const ms=S.manuscripts.find(x=>x.id===S.manuscriptId);
  if(!ms)return renderMsList(m);
  return renderBinder(m,ms);
}
export function renderMsList(m){
  const list=[...S.manuscripts].sort((a,b)=>b.updatedAt-a.updatedAt);
  m.innerHTML=`<div class="viewhead"><h1>✍️ Manuscritos</h1><span class="grow"></span><button class="btn primary" id="newms">+ Novo manuscrito</button></div>
   <div class="cards">${list.length?list.map(x=>`<div class="card" data-ms="${x.id}"><h3>📘 ${esc(x.title)}</h3><div class="sm">${msWords(x.id)} palavras · ${chaptersOf(x.id).length} capítulo(s)</div></div>`).join(''):'<div class="empty"><div class="big">📘</div>Crie seu primeiro manuscrito. O mundo que você montou nas outras abas vive ao lado do texto.</div>'}</div>`;
  $('#newms').addEventListener('click',newManuscript);
  m.querySelectorAll('[data-ms]').forEach(c=>c.addEventListener('click',()=>{S.manuscriptId=c.dataset.ms;S.selNode=null;S.msQuery='';S.msLabel='';renderMain();}));
}
export function newManuscript(){
  modal(`<h3>Novo manuscrito</h3><div class="field"><label>Título</label><input id="nm" placeholder="ex.: Livro I — O Véu"></div>
   <div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Criar</button></div>`);
  $('#nm').focus();$('#mc').addEventListener('click',closeModal);
  $('#mo').addEventListener('click',async()=>{const t=$('#nm').value.trim()||'Sem título';const x={id:uid(),projectId:S.projectId,title:t,createdAt:now(),updatedAt:now()};S.manuscripts.push(x);await put('manuscripts',x);S.manuscriptId=x.id;S.selNode=null;closeModal();renderNav();renderMain();});
}
export async function renderBinder(m,ms){
  const wt=wordsToday(),g=S.dailyGoal;
  const todayHTML=g>0
    ?`<span class="goalpill" title="meta diária"><span class="gbar"><span class="gfill" id="gfill" style="width:${Math.min(100,Math.round(100*wt/g))}%"></span></span><b id="gtext">${wt}/${g}</b>${streakDays(g)?` · 🔥${streakDays(g)}`:''}</span>`
    :`<span class="pill" id="ptoday" style="color:var(--ok)">hoje +${wt}</span>`;
  m.innerHTML=`
   <div class="viewhead">
     <button class="btn ghost sm" id="backms">← Manuscritos</button>
     <h1 id="mstitle" title="clique para renomear" style="cursor:pointer">📘 ${esc(ms.title)}</h1>
     <span class="grow"></span>
     <span class="pill" id="pwords">${msWords(ms.id)} palavras</span>
     ${todayHTML}
     <div class="menu" id="ambmenu"><button class="btn" id="ambbtn" title="Sons ambientes">🎧${AMB.cur?' '+SOUNDS[AMB.cur].label.split(' ')[0]:''}</button><div class="pop" id="ambpop"></div></div>
     <div class="menu" id="expmenu"><button class="btn" id="compile">⧉ Compilar ▾</button>
       <div class="pop" id="exppop"><button data-exp="docx">📄 Word (.docx)</button><button data-exp="md">🔖 Markdown (.md)</button><button data-exp="txt">📃 Texto (.txt)</button><div class="navsep"></div><button data-exp="prof">⚙️ Perfil: ${esc(currentProfile().name)}…</button></div></div>
   </div>
   <div class="binder">
     <div class="leftcol">
       <div class="msfind"><input id="msq" placeholder="🔎 localizar no manuscrito…" value="${esc(S.msQuery)}" autocomplete="off"><button class="btn sm ghost" id="msrep" title="localizar e substituir">⇄</button></div>
       <div class="msreprow" id="msreprow" style="display:none"><input id="msr" placeholder="substituir por…"><button class="btn sm" id="msrall">Substituir tudo</button></div>
       <div class="tree" id="tree"></div>
     </div>
     <div class="editor" id="doceditor"><div class="empty"><div class="big">📝</div>Escolha uma cena na esquerda, ou crie um capítulo e uma cena.</div></div>
   </div>`;
  $('#backms').addEventListener('click',()=>{S.manuscriptId=null;S.selNode=null;S.msQuery='';S.msLabel='';renderMain();});
  $('#mstitle').addEventListener('click',()=>renameManuscript(ms));
  const em=$('#expmenu');$('#compile').addEventListener('click',e=>{e.stopPropagation();em.classList.toggle('open');});
  $('#exppop').addEventListener('click',e=>{const x=e.target.closest('button')?.dataset.exp;if(x){em.classList.remove('open');if(x==='prof')openProfiles();else if(x==='md')compile(ms);else if(x==='txt')compileTxt(ms);else exportDocx(ms);}});
  document.addEventListener('click',e=>{if(!em.contains(e.target))em.classList.remove('open');});
  const am=$('#ambmenu');
  $('#ambbtn').addEventListener('click',e=>{e.stopPropagation();am.classList.toggle('open');if(am.classList.contains('open'))bindAmbPanel($('#ambpop'));});
  document.addEventListener('click',e=>{if(am.isConnected&&!am.contains(e.target))am.classList.remove('open');});
  $('#msq').addEventListener('input',debounce(()=>{S.msQuery=$('#msq').value;renderTree(ms);},180));
  $('#msrep').addEventListener('click',()=>{const r=$('#msreprow');r.style.display=r.style.display==='none'?'flex':'none';if(r.style.display==='flex')$('#msr').focus();});
  $('#msrall').addEventListener('click',()=>replaceAll(ms));
  $('#tree').addEventListener('click',treeClick);
  bindDrag(ms);
  renderTree(ms);
  if(S.selNode&&S.docnodes.find(n=>n.id===S.selNode&&n.kind==='scene'))openDocEditor();
}
export async function replaceAll(ms){
  const q=S.msQuery.trim();if(!q){$('#msq').focus();return toast('Escreva o que localizar.');}
  const rep=$('#msr').value;const targets=[];let total=0;
  msNodes(ms.id).filter(n=>n.kind==='scene').forEach(s=>{const c=countOcc(s.body,q);if(c){total+=c;targets.push(s);}});
  if(!total)return toast('Nada a substituir.');
  modal(`<h3>Substituir tudo?</h3><p class="muted">Trocar “<b>${esc(q)}</b>” por “<b>${esc(rep)||'(vazio)'}</b>” — ${total} ocorrência(s) em ${targets.length} cena(s), sem diferenciar maiúsculas. Cada cena vira uma versão antes, então dá pra desfazer pelo 🕓 Histórico.</p><div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Substituir</button></div>`);
  $('#mc').addEventListener('click',closeModal);
  $('#mo').addEventListener('click',async()=>{
    for(const s of targets){await snapshotNow(s);const nb=replaceAllStr(s.body,q,rep);s.body=nb;s.wordCount=wordCount(nb);s.updatedAt=now();await put('docnodes',s);}
    closeModal();renderTree(ms);
    const pw=$('#pwords');if(pw)pw.textContent=msWords(ms.id)+' palavras';
    if(S.selNode&&targets.find(t=>t.id===S.selNode))openDocEditor();
    toast(total+' substituição(ões) feitas.');
  });
}
export function cBadge(s){const n=(s.comments||[]).filter(c=>!c.done).length;return n?`<span class="cbadge" title="${n} nota(s) de revisão aberta(s)">💬${n}</span>`:'';}
export function lblDots(s){return(s.labels&&s.labels.length)?`<span class="lbls">${s.labels.slice(0,4).map(l=>`<i class="ldot" style="background:${labelColor(l)}" title="${esc(l)}"></i>`).join('')}</span>`:'';}
export function sceneRow(s,cnt,drag=true){
  const st=STATUS[s.status||'rascunho'];
  const wc=cnt!=null?`<span class="wc" style="color:var(--accent)">${cnt}×</span>`:`<span class="wc">${s.wordCount||0}</span>`;
  return `<div class="scene ${s.id===S.selNode?'active':''}" data-scene="${s.id}" ${drag?`draggable="true" data-kind="scene" data-id="${s.id}"`:''}><span class="dot" style="background:${st.c}"></span><span class="sname">${esc(s.title||'(sem título)')}</span>${lblDots(s)}${cBadge(s)}${wc}
   <span class="tacts"><button data-act="s-up" data-id="${s.id}" title="subir">↑</button><button data-act="s-down" data-id="${s.id}" title="descer">↓</button><button data-act="s-del" data-id="${s.id}" title="excluir">✕</button></span></div>`;
}
export function renderTree(ms){
  const bar=`<div class="treebar"><button class="btn sm" data-act="addchap">+ Capítulo</button><button class="btn sm" data-act="addscene">+ Cena</button></div>`;
  const allScenes=msNodes(ms.id).filter(n=>n.kind==='scene');
  const labels=[...new Set(allScenes.flatMap(s=>s.labels||[]))].sort((a,b)=>a.localeCompare(b));
  if(S.msLabel&&!labels.includes(S.msLabel))S.msLabel='';
  const lblBar=labels.length?`<div class="lblbar">${labels.map(l=>`<span class="lchip ${S.msLabel===l?'on':''}" data-lbl="${esc(l)}" style="--lc:${labelColor(l)}">${esc(l)}</span>`).join('')}${S.msLabel?'<span class="lchip clear" data-lbl="">✕ limpar</span>':''}</div>`:'';
  const q=S.msQuery.trim(),lbl=S.msLabel;
  if(q||lbl){
    const hit=s=>q?countOcc(s.title,q)+countOcc(s.body,q):0;
    const pass=s=>(!lbl||(s.labels||[]).includes(lbl))&&(!q||hit(s)>0);
    let total=0,scenes=0;
    const row=s=>{if(!pass(s))return'';const c=hit(s);total+=c;scenes++;return sceneRow(s,q?c:null,false);};
    const chapHTML=chaptersOf(ms.id).map(ch=>{const rows=scenesOf(ms.id,ch.id).map(row).join('');return rows?`<div class="chap"><span class="chname">📂 ${esc(ch.title)}</span></div>${rows}`:'';}).join('');
    const looseRows=scenesOf(ms.id,null).map(row).join('');
    const sum=q?(total?`${total} ocorrência(s) em ${scenes} cena(s)`:'nenhuma ocorrência'):`${scenes} cena(s) com “${esc(lbl)}”`;
    $('#tree').innerHTML=bar+lblBar+`<div class="findsum">${sum}</div>`+chapHTML+(looseRows?`<div class="chap muted"><span class="chname">🗂️ Cenas soltas</span></div>${looseRows}`:'');
    return;
  }
  let html=bar+lblBar;
  chaptersOf(ms.id).forEach(ch=>{
    const cw=scenesOf(ms.id,ch.id).reduce((a,s)=>a+(s.wordCount||0),0);
    html+=`<div class="chap" draggable="true" data-kind="folder" data-id="${ch.id}"><span class="chname" data-ren-chap="${ch.id}">📂 ${esc(ch.title)}</span><span class="wc">${cw}</span>
     <span class="tacts"><button data-act="chap-add" data-id="${ch.id}" title="nova cena">＋</button><button data-act="chap-exp" data-id="${ch.id}" title="exportar capítulo">⬇</button><button data-act="up" data-id="${ch.id}" title="subir">↑</button><button data-act="down" data-id="${ch.id}" title="descer">↓</button><button data-act="del" data-id="${ch.id}" title="excluir">✕</button></span></div>`;
    scenesOf(ms.id,ch.id).forEach(s=>{html+=sceneRow(s);});
  });
  const loose=scenesOf(ms.id,null);
  html+=`<div class="chap muted" data-kind="loose" data-id="__loose"><span class="chname">🗂️ Cenas soltas${loose.length?'':' <span style="font-weight:400;font-size:11px">(solte aqui)</span>'}</span></div>`;
  loose.forEach(s=>{html+=sceneRow(s);});
  $('#tree').innerHTML=html;
}
/* ---- modo foco ---- */
export function openFocus(s){
  const bg=document.getElementById('focusbg');
  bg.innerHTML=`<div class="fx"><div class="fxbar"><span id="fx_wc">${s.wordCount||0} palavras</span><span class="grow"></span>
     <select id="fx_amb" style="width:auto;padding:4px 8px;font-size:12px" title="som ambiente">${['',...Object.keys(SOUNDS)].map(k=>`<option value="${k}" ${(AMB.cur||'')===k?'selected':''}>${k?SOUNDS[k].label:'🎧 sem som'}</option>`).join('')}</select>
     <span id="fx_today">hoje +${wordsToday()}</span><button class="btn sm" id="fx_exit">✕ Sair do foco (Esc)</button></div>
     <textarea id="fx_body" class="fxbody" placeholder="Só você e o texto…" spellcheck="${spellAttr()}" lang="pt-BR">${esc(s.body||'')}</textarea></div>`;
  bg.classList.add('open');
  const ta=document.getElementById('fx_body');ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length);
  ta.addEventListener('input',async()=>{await applyBody(s,ta.value);const t=document.getElementById('fx_today');if(t)t.textContent='hoje +'+wordsToday();});
  const fa=document.getElementById('fx_amb');fa.addEventListener('change',()=>{ambPlay(fa.value);ta.focus();});
  function onKey(e){if(e.key==='Escape')exit();}
  function exit(){bg.classList.remove('open');bg.innerHTML='';document.removeEventListener('keydown',onKey);const mb=$('#d_body');if(mb)mb.value=s.body;maybeSnapshot(s,false);}
  document.getElementById('fx_exit').addEventListener('click',exit);
  document.addEventListener('keydown',onKey);
}
