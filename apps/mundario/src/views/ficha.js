/* ============ a ficha: lê como uma página, edita no lugar ============ */
import { TYPES } from '../config.js';
import { put } from '../db.js';
import { md, mdInline } from '../markdown.js';
import { S, entById, entByTitle } from '../state.js';
import { renderMain, renderNav } from '../ui/shell.js';
import { $, esc, now, shrinkImage, toast } from '../util.js';
import { DICE_RE, SENSES, norm, parseSenses, sensesToText, setField, splitFields } from './ficha-modelo.js';
import { rollExpr } from './campanhas.js';
import { wikiCats } from './fichas.js';

const TYPE_NOTE={character:'Personagem',location:'Lugar',faction:'Facção',item:'Item',lore:'Lore'};
const save=async e=>{e.updatedAt=now();await put('entities',e);};

/* texto curto com [[links]] e rolagens clicáveis */
export function rich(t){return mdInline(t).replace(DICE_RE,m=>`<button type="button" class="dice" data-roll="${esc(m)}" title="Rolar">${m}</button>`);}
function richBlock(t){return md(t).replace(/(<(?:p|li|h3)[^>]*>)([\s\S]*?)(<\/(?:p|li|h3)>)/g,(m,a,b,c)=>a+b.replace(DICE_RE,x=>`<button type="button" class="dice" data-roll="${esc(x)}">${x}</button>`)+c);}
export function bindDice(root){
  root.querySelectorAll('[data-roll]').forEach(b=>b.addEventListener('click',ev=>{ev.stopPropagation();const s=b.dataset.roll;
    const cd=s.match(/CD\s*(\d+)/i);if(cd){const r=rollExpr('1d20');const ok=r.total>=+cd[1];toast(`🎲 d20 = ${r.total} contra CD ${cd[1]}: ${r.total===20?'crítico! ':''}${ok?'passou':'falhou'} (some o bônus do jogador)`);return;}
    const r=rollExpr(s.replace(/\s+/g,''));if(r)toast(`🎲 ${s} = ${r.total}  (${r.detail})`);}));
}

/* ---------- valor de um campo, de acordo com o jeito ---------- */
function valueHTML(def,v){
  if(!String(v||'').trim())return'';
  if(def.kind==='list')return`<ul class="fl">${String(v).split(/\r?\n/).filter(x=>x.trim()).map(x=>`<li>${rich(x.replace(/^\s*[-*•]\s*/,''))}</li>`).join('')}</ul>`;
  if(def.kind==='quote')return`<blockquote class="fq">${rich(v)}</blockquote>`;
  if(def.kind==='read')return`<div class="fread"><span class="fread-l">Leia em voz alta</span>${rich(v)}</div>`;
  if(def.kind==='link'){const e=entByTitle(v);return e?`<button type="button" class="elink" data-peek="${e.id}">${e.img?`<img src="${esc(e.img)}" alt="">`:TYPES[e.type].icon} ${esc(e.title)}</button>`:rich(v);}
  if(def.kind==='scale'){const n=+v||0;return`<span class="scale" title="${esc(def.labels?.[n]||'')}">${Array.from({length:def.max},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('')}<small>${esc(def.labels?.[n]||'')}</small></span>`;}
  if(def.kind==='attitude'){const n=+v||0;const L={'-3':'inimigo mortal','-2':'hostil','-1':'desconfiado','0':'neutro','1':'simpático','2':'aliado','3':'leal'};return`<span class="att a${n<0?'n':n>0?'p':'z'}">${n>0?'+':''}${n} · ${L[n]||''}</span>`;}
  if(def.kind==='senses'){const o=parseSenses(v);return`<dl class="senses">${SENSES.filter(([id])=>o[id]).map(([id,ic,lab])=>`<dt title="${lab}">${ic}</dt><dd>${rich(o[id])}</dd>`).join('')}</dl>`;}
  if(def.kind==='choice')return`<span class="pillv">${esc(v)}</span>`;
  if(def.kind==='long')return`<div class="flong">${rich(v).replace(/\n/g,'<br>')}</div>`;
  return rich(v);
}
/* ---------- editor de um campo ---------- */
function editorHTML(def,v){
  const val=esc(v||'');
  if(def.kind==='choice')return`<select data-ed>${['',...def.opts].map(o=>`<option ${o===v?'selected':''} value="${esc(o)}">${o||'—'}</option>`).join('')}</select>`;
  if(def.kind==='scale')return`<div class="scale edit" data-ed-scale>${Array.from({length:def.max+1},(_,i)=>`<button type="button" data-n="${i}" class="${i===+v?'on':''}">${i}<small>${esc(def.labels?.[i]||'')}</small></button>`).join('')}</div>`;
  if(def.kind==='attitude')return`<div class="scale edit" data-ed-scale>${[-3,-2,-1,0,1,2,3].map(i=>`<button type="button" data-n="${i}" class="${i===+(v||0)?'on':''}">${i>0?'+':''}${i}</button>`).join('')}</div>`;
  if(def.kind==='link')return`<input data-ed list="dl-ents" value="${val}" placeholder="nome de uma ficha">`;
  if(def.kind==='senses'){const o=parseSenses(v);return`<div class="sensed">${SENSES.map(([id,ic,lab])=>`<label>${ic} ${lab}<input data-sense="${id}" value="${esc(o[id]||'')}"></label>`).join('')}<button type="button" class="btn sm primary" data-ok>OK</button></div>`;}
  if(['long','list','read','quote'].includes(def.kind))return`<textarea data-ed rows="${def.kind==='list'?4:3}" placeholder="${esc(def.ph||(def.kind==='list'?'Uma por linha':''))}">${val}</textarea>`;
  return`<input data-ed value="${val}" placeholder="${esc(def.ph||'')}">`;
}

/* ---------- onde a ficha aparece nas campanhas ---------- */
export function appearances(e){
  const out=[],has=t=>String(t||'').toLowerCase().includes('[['+e.title.toLowerCase());
  for(const c of S.campaigns){
    for(const l of c.logs||[]){
      const why=[];if((l.npcs||[]).includes(e.id)||(l.lugares||[]).includes(e.id))why.push('preparo');
      if((l.cenas||[]).some(s=>has(s.t))||has(l.inicio))why.push('cenas');if(has(l.summary))why.push('diário');
      if(why.length)out.push({k:'sess',c:c.id,id:l.id,t:`Sessão ${l.num}${l.title?' — '+l.title:''}`,s:`${c.name} · ${l.st==='planejada'?'planejada':'jogada'} · ${why.join(', ')}`});}
    for(const q of c.quests||[])if(q.giver===e.id||q.place===e.id||has(q.desc))out.push({k:'quest',c:c.id,id:q.id,t:q.title,s:`${c.name} · missão${q.giver===e.id?' (quem dá)':q.place===e.id?' (onde)':''}`});
    for(const s of c.secrets||[])if(has(s.text))out.push({k:'secret',c:c.id,t:s.text.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,(m,a,b)=>b||a),s:`${c.name} · pista ${s.rev?'descoberta':'escondida'}`});
    for(const k of c.clocks||[])if(k.ent===e.id)out.push({k:'clock',c:c.id,t:k.name,s:`${c.name} · ameaça ${k.fill}/${k.seg}`});
  }
  for(const ev of S.events)if((ev.entityIds||[]).includes(e.id))out.push({k:'event',id:ev.id,t:ev.title,s:ev.when||'linha do tempo'});
  return out;
}

/* ---------- a ficha inteira ---------- */
export function sheetHTML(e,{peek=false}={}){
  const {sheet,slots,stats,rest}=splitFields(e);const t=TYPES[e.type];const editable=!peek;
  const filled=(d)=>slots.find(s=>s.def===d)?.f;
  const slotHTML=(s,i)=>{const v=s.f?.v,has=String(v||'').trim()!=='';const sec=s.def.secret||s.f?.s;
    if(!has&&!editable)return'';
    if(!has)return`<button type="button" class="fadd" data-slot="${i}">+ ${esc(s.def.k)}${s.def.secret?' 🔒':''}</button>`;
    return`<div class="fv ${sec?'sec':''} k-${s.def.kind}" data-slot="${i}" ${editable?'tabindex="0" role="button" title="Clique para editar"':''}><span class="fk">${esc(s.def.k)}${sec?' <span class="lock" title="Só o Mestre vê">🔒</span>':''}</span>${valueHTML(s.def,v)}</div>`;};
  const info=slots.map((s,i)=>s.def.at==='info'?slotHTML(s,i):'').join('');
  const sections=sheet.sections.map(sec=>{const anyFilled=slots.some(s=>s.def.at===sec.id&&String(s.f?.v||'').trim());if(!anyFilled)return'';
    const items=slots.map((s,i)=>s.def.at===sec.id&&String(s.f?.v||'').trim()?slotHTML(s,i):'').join('');
    const adds=editable?slots.map((s,i)=>s.def.at===sec.id&&!String(s.f?.v||'').trim()?slotHTML(s,i):'').join(''):'';
    return`<section class="shc"><h3><span>${sec.icon}</span>${esc(sec.title)}</h3><div class="shc-b">${items}</div>${adds?`<div class="adds">${adds}</div>`:''}</section>`;}).join('');
  const todo=editable?sheet.sections.filter(sec=>!slots.some(s=>s.def.at===sec.id&&String(s.f?.v||'').trim())).map(sec=>`<div class="todo-g"><b>${sec.icon} ${esc(sec.title)}</b>${sec.hint?`<small>${esc(sec.hint)}</small>`:''}<div class="adds">${slots.map((s,i)=>s.def.at===sec.id?slotHTML(s,i):'').join('')}</div></div>`).join(''):'';
  const outL=S.links.filter(l=>l.fromId===e.id).map(l=>[l,entById(l.toId),1]),inL=S.links.filter(l=>l.toId===e.id).map(l=>[l,entById(l.fromId),0]);
  const links=[...outL,...inL].filter(x=>x[1]);
  const app=appearances(e);
  const groups=e.type==='character'?S.groups.filter(g=>g.memberIds.includes(e.id)):[];
  const cat=e.type==='lore'&&e.category?(wikiCats().find(c=>c.id===e.category)):null;
  return`<article class="sheet t-${e.type}" style="--tc:${t.color}">
   <header class="sh-head">
     <button type="button" class="sh-img ${e.img?'has':''}" ${editable?'data-img':''} aria-label="Retrato">${e.img?`<img src="${esc(e.img)}" alt="">`:`<span>${t.icon}</span>${editable?'<small>retrato</small>':''}`}</button>
     <div class="sh-id"><div class="sh-eye">${t.icon} ${cat?esc(cat.icon+' '+cat.name):TYPE_NOTE[e.type]}${groups.map(g=>` · <span class="gdot" style="--gc:${g.color}">${esc(g.name)}</span>`).join('')}</div>
       <h2 class="sh-title" ${editable?'data-edtitle tabindex="0"':''}>${esc(e.title||'(sem título)')}</h2>
       <p class="sh-sum ${e.summary?'':'ph'}" ${editable?'data-edsum tabindex="0"':''}>${e.summary?rich(e.summary):(editable?'Uma linha que resume — clique para escrever':'')}</p>
       <div class="sh-tags">${(e.tags||[]).map(x=>`<span class="tg">${esc(x)}</span>`).join('')}${editable?`<label class="pubchk ${e.pub?'on':''}"><input type="checkbox" data-pub ${e.pub?'checked':''}> 👁 ${e.pub?'Jogadores veem':'Só você vê'}</label>`:(e.pub?'<span class="tg pubt">👁 jogadores veem</span>':'')}</div></div>
     ${editable?`<div class="sh-act"><button class="btn sm" data-form title="Editar tudo num formulário: tipo, tags, grupos, conexões, modelos">✏️ Editar tudo</button>${e.type==='character'?'<button class="btn sm" data-tolich>⬇ LICH</button>':''}<button class="btn sm ghost" data-hist title="Histórico de versões">🕓</button></div>`:`<div class="sh-act"><button class="btn sm" data-open="${e.id}">Abrir ficha</button></div>`}
   </header>
   <div class="sh-grid">
     <div class="sh-main">${sections}${todo?`<section class="shc todo"><h3><span>✍️</span>Para completar</h3><div class="todo-list">${todo}</div></section>`:''}
       <section class="shc notes"><h3><span>📝</span>Notas</h3>${editable?'<p class="hint">Aceita **negrito**, listas, [[links]] e %%segredo%%. Clique para editar.</p>':''}<div class="shc-b sh-body" ${editable?'data-edbody tabindex="0"':''}>${e.body?richBlock(e.body):(editable?'<span class="muted">Clique para escrever.</span>':'')}</div></section>
       ${rest.length?`<section class="shc"><h3><span>🗂️</span>Outros campos</h3><dl class="kvread">${rest.map(f=>`<dt>${esc(f.k)}${f.s?' 🔒':''}</dt><dd>${rich(f.v)}</dd>`).join('')}</dl></section>`:''}
     </div>
     <aside class="sh-side">
       <section class="infobox"><h3>Num relance</h3>${info||'<p class="muted">—</p>'}</section>
       ${stats.length?`<section class="statbox"><h3>Na ficha de jogo</h3><div class="stats-g">${stats.map(f=>`<div class="st ${/vida|pv|hp/i.test(f.k)?'hp':''}"><b>${esc(f.v)}</b><small>${esc(f.k)}</small></div>`).join('')}</div></section>`:''}
       <section class="linkbox"><h3>Laços</h3>${links.length?`<div class="links">${links.map(([l,o,out])=>`<button type="button" class="lrow" data-peek="${o.id}">${o.img?`<img src="${esc(o.img)}" alt="">`:`<span class="li">${TYPES[o.type].icon}</span>`}<span><small>${out?esc(l.label||'ligado a'):'← '+esc(l.label||'ligado a')}</small>${esc(o.title)}</span></button>`).join('')}</div>`:'<p class="muted">Sem conexões ainda.</p>'}${editable?'<button class="btn sm ghost" data-form>+ conexão</button>':''}</section>
       <section class="appbox"><h3>Aparece em</h3>${app.length?`<ul class="apps">${app.map(a=>`<li ${a.k==='sess'?`data-gosess="${a.c}|${a.id}" role="button" tabindex="0"`:''}><b>${esc(a.t)}</b><small>${esc(a.s)}</small></li>`).join('')}</ul>`:'<p class="muted">Ainda não aparece em sessões, missões ou pistas.</p>'}</section>
     </aside>
   </div></article>`;
}

/* ---------- liga a ficha (edição no lugar) ---------- */
export function bindSheet(root,e,{rerender,openForm,openHist,toLich}){
  const {slots}=splitFields(e);
  root.querySelectorAll('[data-peek]').forEach(b=>b.addEventListener('click',()=>openPeek(b.dataset.peek)));
  bindDice(root);
  if(!rerender)return;
  const edit=(el,def,i)=>{const cur=slots[i].f?.v||'';
    el.classList.add('editing');el.innerHTML=`<span class="fk">${esc(def.k)}${def.secret?' 🔒':''}</span>${editorHTML(def,cur)}${def.kind!=='scale'&&def.kind!=='attitude'&&def.kind!=='senses'?'<small class="edhint">Enter ou clique fora para salvar · Esc cancela</small>':''}`;
    let off=false;const cancel=()=>{off=true;rerender();};
    const done=async v=>{if(off)return;off=true;setField(e,def,v);await save(e);rerender();};
    const inp=el.querySelector('[data-ed]');
    if(inp){inp.focus();if(inp.select&&def.kind!=='long')try{inp.select();}catch{}
      inp.addEventListener('keydown',ev=>{if(ev.key==='Escape'){ev.preventDefault();cancel();}if(ev.key==='Enter'&&(inp.tagName==='INPUT'||(ev.ctrlKey||ev.metaKey))){ev.preventDefault();done(inp.value);}});
      inp.addEventListener('blur',()=>done(inp.value));if(inp.tagName==='SELECT')inp.addEventListener('change',()=>done(inp.value));}
    el.querySelectorAll('[data-ed-scale] [data-n]').forEach(b=>b.addEventListener('click',()=>done(b.dataset.n)));
    const ok=el.querySelector('[data-ok]');if(ok){const sv=()=>{const o={};el.querySelectorAll('[data-sense]').forEach(x=>o[x.dataset.sense]=x.value);done(sensesToText(o));};ok.addEventListener('click',sv);el.querySelector('[data-sense]').focus();el.querySelectorAll('[data-sense]').forEach(x=>x.addEventListener('keydown',ev=>{if(ev.key==='Enter')sv();if(ev.key==='Escape')cancel();}));}
  };
  root.querySelectorAll('[data-slot]').forEach(el=>{const i=+el.dataset.slot,def=slots[i].def;
    const go=ev=>{if(ev.target.closest('[data-peek],[data-roll],a'))return;if(el.classList.contains('editing'))return;
      if(el.classList.contains('fadd')){const box=document.createElement('div');box.className='fv';el.replaceWith(box);edit(box,def,i);return;}edit(el,def,i);};
    el.addEventListener('click',go);el.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&!el.classList.contains('editing'))go(ev);});});
  const inline=(sel,get,set,multi)=>{const el=root.querySelector(sel);if(!el)return;const go=()=>{if(el.querySelector('input,textarea'))return;
      el.innerHTML=multi?`<textarea class="sh-ta" rows="10">${esc(get()||'')}</textarea>`:`<input class="sh-in" value="${esc(get()||'')}">`;const i=el.querySelector('input,textarea');i.focus();
      let off=false;const done=async()=>{if(off)return;off=true;set(i.value);await save(e);rerender();};i.addEventListener('blur',done);i.addEventListener('keydown',ev=>{if(ev.key==='Escape'){off=true;rerender();}if(ev.key==='Enter'&&(!multi||ev.ctrlKey||ev.metaKey)){ev.preventDefault();done();}});};
    el.addEventListener('click',ev=>{if(ev.target.closest('.wikilink,[data-roll],a'))return;go();});el.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target===el){ev.preventDefault();go();}});};
  inline('[data-edtitle]',()=>e.title,v=>{e.title=v.trim()||e.title;},false);
  inline('[data-edsum]',()=>e.summary,v=>{e.summary=v.trim();},false);
  inline('[data-edbody]',()=>e.body,v=>{e.body=v;},true);
  const pub=root.querySelector('[data-pub]');if(pub)pub.addEventListener('change',async()=>{e.pub=pub.checked;if(e.pub)e.pubAt=now();await save(e);toast(e.pub?'Os jogadores passam a ver esta ficha.':'Ficha escondida dos jogadores.');rerender();});
  const img=root.querySelector('[data-img]');if(img){const fi=document.createElement('input');fi.type='file';fi.accept='image/*';fi.hidden=true;root.appendChild(fi);
    const setImg=async f=>{if(!f||!/^image\//.test(f.type))return;try{e.img=await shrinkImage(f);await save(e);rerender();}catch{toast('Não consegui ler essa imagem.');}};
    img.addEventListener('click',()=>fi.click());fi.addEventListener('change',()=>setImg(fi.files[0]));
    img.addEventListener('dragover',ev=>ev.preventDefault());img.addEventListener('drop',ev=>{ev.preventDefault();setImg(ev.dataTransfer.files[0]);});
    root.onpaste=ev=>{if(ev.target.closest&&ev.target.closest('input,textarea'))return;const f=[...(ev.clipboardData?.items||[])].find(i=>i.kind==='file');if(f){ev.preventDefault();setImg(f.getAsFile());}};}
  root.querySelectorAll('[data-form]').forEach(b=>b.addEventListener('click',openForm));
  const h=root.querySelector('[data-hist]');if(h)h.addEventListener('click',openHist);
  const l=root.querySelector('[data-tolich]');if(l)l.addEventListener('click',toLich);
  root.querySelectorAll('[data-gosess]').forEach(li=>li.addEventListener('click',()=>{const [c,s]=li.dataset.gosess.split('|');S.view='camp';S.campId=c;S.campTab='logs';S.campSel=s;renderNav();renderMain();}));
  root.querySelectorAll('.wikilink').forEach(w=>w.addEventListener('click',ev=>{const x=entByTitle(w.dataset.wiki);if(x){ev.stopPropagation();openPeek(x.id);}}));
}

/* ---------- espiada: a ficha numa gaveta, sem sair de onde você está ---------- */
export function openPeek(id){
  const e=entById(id);if(!e)return;
  let d=document.getElementById('peek');
  if(!d){d=document.createElement('div');d.id='peek';d.className='peek';d.setAttribute('role','dialog');d.setAttribute('aria-modal','false');d.setAttribute('aria-label','Ficha');document.body.appendChild(d);
    document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&d.classList.contains('open')){ev.stopPropagation();closePeek();}},true);}
  d.innerHTML=`<div class="peek-bar"><span>${TYPES[e.type].icon} Ficha</span><span class="grow"></span><button class="btn sm ghost" data-close aria-label="Fechar">✕</button></div><div class="peek-body">${sheetHTML(e,{peek:true})}</div>`;
  d.classList.add('open');
  d.querySelector('[data-close]').addEventListener('click',closePeek);
  const op=d.querySelector('[data-open]');if(op)op.addEventListener('click',()=>{closePeek();const bg=$('#modalbg');if(bg)bg.classList.remove('open');S.view='type:'+e.type;S.sel=e.id;renderNav();renderMain();});
  bindSheet(d,e,{});
  d.querySelectorAll('.wikilink').forEach(w=>w.addEventListener('click',()=>{const x=entByTitle(w.dataset.wiki);if(x)openPeek(x.id);}));
  d.querySelector('[data-close]').focus();
}
export function closePeek(){const d=document.getElementById('peek');if(d)d.classList.remove('open');}
export function entityDatalist(){return`<datalist id="dl-ents">${S.entities.map(x=>`<option value="${esc(x.title)}">`).join('')}</datalist>`;}
export { norm };
