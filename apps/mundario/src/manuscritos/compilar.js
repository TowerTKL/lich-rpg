import { put } from '../db.js';
import { exportDocx } from './docx.js';
import { chaptersOf, san, scenesOf } from './manuscritos.js';
import { md } from '../markdown.js';
import { S, curProject } from '../state.js';
import { $, closeModal, esc, modal, now, toast, uid } from '../util.js';

/* ---- perfis de compilação: numeração, ornamento entre cenas, folha de rosto, só cenas prontas ---- */
export const DEFAULT_PROFILE={id:'padrao',name:'Padrão',chapterTitles:true,numbering:'none',sep:'* * *',titlePage:true,onlyReady:false};
export const ORNAMENTS=['* * *','⁂','❦','✦ ✦ ✦','~','———','§','#',''];
export const NUM_WORDS=['Um','Dois','Três','Quatro','Cinco','Seis','Sete','Oito','Nove','Dez','Onze','Doze','Treze','Catorze','Quinze','Dezesseis','Dezessete','Dezoito','Dezenove','Vinte'];
export function toRoman(n){const t=[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];let r='';for(const[v,s]of t)while(n>=v){r+=s;n-=v;}return r;}
export function chapterHeading(i,title,pr){
  const n=i+1,num=pr.numbering==='arabic'?'Capítulo '+n:pr.numbering==='roman'?toRoman(n):pr.numbering==='words'?(NUM_WORDS[i]||String(n)):'';
  if(pr.chapterTitles)return num?(title?num+' — '+title:num):(title||null);return num||null;
}
export function compileProfiles(){const p=curProject();return p&&p.compile&&p.compile.profiles&&p.compile.profiles.length?p.compile.profiles:[DEFAULT_PROFILE];}
export function currentProfile(){const p=curProject(),l=compileProfiles();return l.find(x=>p&&p.compile&&x.id===p.compile.current)||l[0];}
/* o que exportar: o manuscrito inteiro, ou só um capítulo (only = id do capítulo) */
export function exportPlan(ms,only,pr){
  pr=pr||currentProfile();
  const keep=sc=>pr.onlyReady?sc.filter(s=>s.status==='pronto'):sc,author=(S.settings&&S.settings.author)||'';
  if(only){const ch=S.docnodes.find(n=>n.id===only),i=chaptersOf(ms.id).findIndex(c=>c.id===only);
    return{title:ch?(chapterHeading(Math.max(0,i),ch.title,{...pr,chapterTitles:true})||ch.title):ms.title,author,file:san(ms.title+' - '+(ch?ch.title:'')),
      sections:[{h:null,scenes:keep(scenesOf(ms.id,only))}],sep:pr.sep,titlePage:false};}
  const sections=chaptersOf(ms.id).map((ch,i)=>({h:chapterHeading(i,ch.title,pr),scenes:keep(scenesOf(ms.id,ch.id))}));
  const loose=keep(scenesOf(ms.id,null));if(loose.length)sections.push({h:null,scenes:loose});
  return{title:ms.title,author,file:san(ms.title),sections,sep:pr.sep,titlePage:pr.titlePage};
}
export const bodiesOf=sc=>sc.map(s=>(s.body||'').trim()).filter(Boolean);
export function planToText(p,md){
  let out=md?'# '+p.title+'\n\n'+(p.titlePage&&p.author?'*por '+p.author+'*\n\n':''):p.title+'\n'+(p.titlePage&&p.author?'por '+p.author+'\n':'')+'\n';
  p.sections.forEach(x=>{const b=bodiesOf(x.scenes);if(!x.h&&!b.length)return;
    if(x.h)out+=(md?'## '+x.h:x.h.toUpperCase())+'\n\n';
    if(b.length)out+=b.join(p.sep?`\n\n${p.sep}\n\n`:'\n\n')+'\n\n';});
  return out.replace(/\n{3,}/g,'\n\n').trimEnd()+'\n';
}
export function compile(ms,only){const p=exportPlan(ms,only);downloadText(planToText(p,true),p.file+'.md','text/markdown');toast('Compilado (.md) · perfil “'+currentProfile().name+'”.');}
export function compileTxt(ms,only){const p=exportPlan(ms,only);downloadText(planToText(p,false),p.file+'.txt','text/plain');toast('Exportado (.txt) · perfil “'+currentProfile().name+'”.');}
export function openProfiles(){
  const p=curProject();
  if(!p.compile||!p.compile.profiles||!p.compile.profiles.length)p.compile={profiles:[{...DEFAULT_PROFILE}],current:'padrao'};
  const draw=()=>{
    const pr=currentProfile();
    modal(`<h3>⚙️ Perfis de compilação</h3>
     <p class="muted" style="font-size:12px;margin-top:-6px">Valem para Word, Markdown e Texto. Ex.: um perfil “Revisão” com tudo, outro “Editora” só com cenas prontas.</p>
     <div class="inline" style="margin-bottom:10px"><select id="pf_sel">${p.compile.profiles.map(x=>`<option value="${x.id}" ${x.id===pr.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select><button class="btn sm" id="pf_new">+ Novo</button>${p.compile.profiles.length>1?'<button class="btn sm ghost" id="pf_del" title="apagar perfil">🗑️</button>':''}</div>
     <div class="two"><div class="field"><label>Nome do perfil</label><input id="pf_name" value="${esc(pr.name)}"></div>
       <div class="field"><label>Numeração dos capítulos</label><select id="pf_num">${[['none','Sem número'],['arabic','Capítulo 1, 2, 3'],['roman','I, II, III'],['words','Um, Dois, Três']].map(([k,l])=>`<option value="${k}" ${pr.numbering===k?'selected':''}>${l}</option>`).join('')}</select></div></div>
     <div class="field"><label>Ornamento entre cenas</label><input id="pf_sep" value="${esc(pr.sep)}" placeholder="vazio = só uma linha em branco">
       <div class="chips" style="margin-top:6px">${ORNAMENTS.map(o=>`<span class="chip mlink" data-orn="${esc(o)}">${o?esc(o):'(nenhum)'}</span>`).join('')}</div></div>
     <label class="chk"><input type="checkbox" id="pf_ct" ${pr.chapterTitles?'checked':''}> mostrar o título dos capítulos</label>
     <label class="chk"><input type="checkbox" id="pf_tp" ${pr.titlePage?'checked':''}> folha de rosto (título + autor${S.settings.author?': '+esc(S.settings.author):' — defina seu nome em ⚙️ Configurações'})</label>
     <label class="chk"><input type="checkbox" id="pf_rd" ${pr.onlyReady?'checked':''}> só cenas com status “Pronto”</label>
     <div class="field" style="margin-top:12px"><label>Prévia do começo (texto)</label><pre class="pfprev" id="pf_prev"></pre></div>
     <div class="rowend"><button class="btn primary" id="mc">Pronto</button></div>`);
    const save=async()=>{p.updatedAt=now();await put('projects',p);};
    const prev=()=>{const ms=S.manuscripts.find(x=>x.id===S.manuscriptId)||S.manuscripts[0];$('#pf_prev').textContent=ms?planToText(exportPlan(ms,null,pr),false).slice(0,700):'(nenhum manuscrito ainda)';};
    prev();
    $('#pf_sel').addEventListener('change',async()=>{p.compile.current=$('#pf_sel').value;await save();draw();});
    $('#pf_new').addEventListener('click',async()=>{const n={...pr,id:uid(),name:'Novo perfil'};p.compile.profiles.push(n);p.compile.current=n.id;await save();draw();$('#pf_name').select();});
    if($('#pf_del'))$('#pf_del').addEventListener('click',async()=>{p.compile.profiles=p.compile.profiles.filter(x=>x.id!==pr.id);p.compile.current=p.compile.profiles[0].id;await save();draw();});
    $('#pf_name').addEventListener('change',async()=>{pr.name=$('#pf_name').value.trim()||pr.name;await save();draw();});
    $('#pf_num').addEventListener('change',async()=>{pr.numbering=$('#pf_num').value;await save();prev();});
    $('#pf_sep').addEventListener('input',async()=>{pr.sep=$('#pf_sep').value.trim();await save();prev();});
    $('#modal').querySelectorAll('[data-orn]').forEach(c=>c.addEventListener('click',async()=>{pr.sep=c.dataset.orn;$('#pf_sep').value=pr.sep;await save();prev();}));
    [['#pf_ct','chapterTitles'],['#pf_tp','titlePage'],['#pf_rd','onlyReady']].forEach(([s,k])=>$(s).addEventListener('change',async()=>{pr[k]=$(s).checked;await save();prev();}));
    $('#mc').addEventListener('click',closeModal);
  };
  draw();
}
export function chapterExport(ms,chId){
  const ch=S.docnodes.find(n=>n.id===chId);if(!ch)return;
  const sc=scenesOf(ms.id,chId),w=sc.reduce((a,s)=>a+(s.wordCount||0),0);
  modal(`<h3>⬇ Exportar capítulo</h3><p class="muted">“${esc(ch.title)}” — ${sc.length} cena(s), ${w} palavras. Só este capítulo, sem o resto do manuscrito.</p>
    <div class="toolbar"><button class="btn" data-f="docx">📄 Word (.docx)</button><button class="btn" data-f="md">🔖 Markdown (.md)</button><button class="btn" data-f="txt">📃 Texto (.txt)</button></div>
    <div class="rowend"><button class="btn ghost" id="mc">Fechar</button></div>`);
  $('#mc').addEventListener('click',closeModal);
  $('#modal').querySelectorAll('[data-f]').forEach(b=>b.addEventListener('click',()=>{const f=b.dataset.f;closeModal();if(f==='md')compile(ms,chId);else if(f==='txt')compileTxt(ms,chId);else exportDocx(ms,chId);}));
}
export function downloadBlob(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
export function downloadText(txt,name,mime){downloadBlob(new Blob([txt],{type:mime}),name);}
