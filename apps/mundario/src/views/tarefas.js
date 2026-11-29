import { del, put } from '../db.js';
import { S } from '../state.js';
import { renderNav } from '../ui/shell.js';
import { $, closeModal, esc, modal, now, toast, uid } from '../util.js';


/* ============ tarefas ============ */
export const localDay=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
export function renderTodos(m){
  const f=S.todoFilter,hoje=localDay();
  const open=S.todos.filter(t=>!t.done).length,done=S.todos.length-open;
  let list=f==='open'?S.todos.filter(t=>!t.done):f==='done'?S.todos.filter(t=>t.done):[...S.todos];
  const dk=t=>t.due||'9999-99-99';
  list.sort((a,b)=>(a.done-b.done)||(dk(a)<dk(b)?-1:dk(a)>dk(b)?1:0)||(b.createdAt-a.createdAt));
  m.innerHTML=`<div class="viewhead"><h1>✅ Tarefas</h1><span class="grow"></span>
     <div class="seg">${[['open',`Abertas (${open})`],['done',`Feitas (${done})`],['all','Todas']].map(([k,l])=>`<button class="${f===k?'on':''}" data-tf="${k}">${l}</button>`).join('')}</div></div>
   <div class="inline" style="margin-bottom:14px"><input id="tdnew" placeholder="Nova tarefa — ex.: revisar o capítulo 3, desenhar o mapa de Valdor…"><input id="tddue" type="date" style="width:auto" title="prazo (opcional)"><button class="btn primary" id="tdadd">Adicionar</button></div>
   <div class="tdlist">${list.length?list.map(t=>{const late=!t.done&&t.due&&t.due<hoje;
     return`<div class="tdrow ${t.done?'done':''}" data-td="${t.id}"><input type="checkbox" data-tdtog ${t.done?'checked':''}><span class="tdtext" data-tdedit title="clique pra editar">${esc(t.text)}</span>${t.due?`<span class="pill ${late?'late':''}">${late?'⚠️ atrasada · ':''}📅 ${t.due.split('-').reverse().join('/')}</span>`:''}<button class="btn sm ghost" data-tddel title="apagar">✕</button></div>`;}).join('')
     :`<div class="empty"><div class="big">✅</div>${f==='done'?'Nada concluído ainda.':'Nenhuma tarefa aberta. Anote aqui o que falta fazer no seu mundo.'}</div>`}</div>`;
  const add=()=>{
    const inp=$('#tdnew'),text=inp.value.trim();if(!text)return;
    const t={id:uid(),projectId:S.projectId,text,due:$('#tddue').value||'',done:false,createdAt:now()};
    inp.value='';$('#tddue').value='';            // limpa ANTES de gravar: Enter duplo não duplica nem gruda texto
    S.todos.push(t);renderNav();renderTodos(m);$('#tdnew').focus();
    put('todos',t).catch(()=>toast('Não consegui salvar a tarefa.'));
  };
  $('#tdadd').addEventListener('click',add);$('#tdnew').addEventListener('keydown',e=>{if(e.key==='Enter')add();});
  m.querySelectorAll('[data-tf]').forEach(b=>b.addEventListener('click',()=>{S.todoFilter=b.dataset.tf;renderTodos(m);}));
  m.querySelector('.tdlist').onclick=async e=>{
    const row=e.target.closest('[data-td]');if(!row)return;const t=S.todos.find(x=>x.id===row.dataset.td);if(!t)return;const d=e.target.dataset;
    if('tdtog' in d){t.done=e.target.checked;t.doneAt=t.done?now():null;await put('todos',t);renderNav();renderTodos(m);}
    else if('tddel' in d){S.todos=S.todos.filter(x=>x.id!==t.id);await del('todos',t.id);renderNav();renderTodos(m);}
    else if('tdedit' in d){modal(`<h3>Editar tarefa</h3><div class="field"><input id="te" value="${esc(t.text)}"></div><div class="field"><label>Prazo</label><input id="te2" type="date" value="${t.due||''}"></div><div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Salvar</button></div>`);
      $('#te').focus();$('#mc').addEventListener('click',closeModal);
      $('#mo').addEventListener('click',async()=>{t.text=$('#te').value.trim()||t.text;t.due=$('#te2').value||'';await put('todos',t);closeModal();renderTodos(m);});}
  };
}
