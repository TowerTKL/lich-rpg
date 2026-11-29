/* ============ calendário do mundo (igual aos do LICH: meses, era e "hoje na campanha") ============ */
import { put } from '../db.js';
import { curProject } from '../state.js';
import { $, closeModal, esc, modal, now, toast } from '../util.js';

export const TERRESTRE=[['Janeiro',31],['Fevereiro',28],['Março',31],['Abril',30],['Maio',31],['Junho',30],['Julho',31],['Agosto',31],['Setembro',30],['Outubro',31],['Novembro',30],['Dezembro',31]];
export const PRESETS={
  loen:{name:'Calendário de Loen',era:'Quinta Época',months:TERRESTRE,today:{y:1349,m:6,d:28}},
  kanto:{name:'Calendário de Kanto',era:'Ano da Jornada',months:TERRESTRE,today:{y:1,m:6,d:2}},
  terra:{name:'Calendário',era:'',months:TERRESTRE,today:{y:1,m:1,d:1}},
};
export const daysIn=(cal,m)=>(cal.months[m-1]||['',30])[1];
export function fmtCal(cal,dt,short=false){if(!cal||!dt)return'';const mo=cal.months[dt.m-1];if(!mo)return'';
  return short?`${dt.d}/${String(dt.m).padStart(2,'0')}/${dt.y}`:`${dt.d} de ${mo[0].toLowerCase()} de ${dt.y}${cal.era?', '+cal.era:''}`;}
export const dateKey=dt=>dt?dt.y*10000+dt.m*100+dt.d:0;
export function addDays(cal,dt,n){let {y,m,d}=dt;d+=n;
  while(d>daysIn(cal,m)){d-=daysIn(cal,m);m++;if(m>cal.months.length){m=1;y++;}}
  while(d<1){m--;if(m<1){m=cal.months.length;y--;}d+=daysIn(cal,m);}
  return {y,m,d};}
/* "Janeiro:31, Fevereiro:28" ⇄ lista de meses */
export const monthsToText=ms=>ms.map(([n,d])=>`${n}:${d}`).join(', ');
export function textToMonths(t){const out=String(t||'').split(',').map(x=>x.trim()).filter(Boolean).map(x=>{const [n,d]=x.split(':');return [n.trim(),Math.max(1,Math.min(99,parseInt(d,10)||30))];}).filter(x=>x[0]);return out.length?out:null;}

export function calendarModal(onDone){
  const p=curProject();const cal=p.calendar?JSON.parse(JSON.stringify(p.calendar)):null;
  modal(`<h3>📅 Calendário do mundo</h3><p class="muted" style="font-size:13px">Com um calendário, os eventos ganham data de verdade, a linha do tempo se ordena sozinha e os jogadores veem “hoje na campanha”.</p>
   <div class="field"><label>Modelo</label><select id="cl_pre"><option value="">— sem calendário (datas em texto livre) —</option><option value="loen">Loen · Quinta Época (Lord of Mysteries)</option><option value="kanto">Kanto · Ano da Jornada (Pokémon)</option><option value="terra">Meses da Terra, era própria</option><option value="keep" ${cal?'selected':''}>${cal?'Manter o atual: '+esc(cal.name):'—'}</option></select></div>
   <div id="cl_box"></div>
   <div class="rowend">${cal?'<button class="btn danger" id="cl_off">Tirar calendário</button>':''}<span class="grow"></span><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Salvar</button></div>`);
  let work=cal;
  const box=()=>{if(!work){$('#cl_box').innerHTML='';return;}
    $('#cl_box').innerHTML=`<div class="two"><div class="field"><label>Nome</label><input id="cl_n" value="${esc(work.name)}"></div><div class="field"><label>Era (vem depois do ano)</label><input id="cl_e" value="${esc(work.era)}" placeholder="ex.: Quinta Época"></div></div>
     <div class="field"><label>Meses — nome:dias, separados por vírgula</label><textarea id="cl_m" style="min-height:70px">${esc(monthsToText(work.months))}</textarea></div>
     <div class="field"><label>Hoje na campanha</label><div class="inline"><input id="cl_d" type="number" min="1" value="${work.today.d}" style="width:70px"><select id="cl_mo">${work.months.map((m,i)=>`<option value="${i+1}" ${work.today.m===i+1?'selected':''}>${esc(m[0])}</option>`).join('')}</select><input id="cl_y" type="number" value="${work.today.y}" style="width:96px"></div></div>`;};
  box();
  $('#cl_pre').addEventListener('change',()=>{const v=$('#cl_pre').value;work=v==='keep'?cal:v?JSON.parse(JSON.stringify(PRESETS[v])):null;box();});
  $('#mc').addEventListener('click',closeModal);
  if($('#cl_off'))$('#cl_off').addEventListener('click',async()=>{delete p.calendar;p.updatedAt=now();await put('projects',p);closeModal();onDone&&onDone();});
  $('#mo').addEventListener('click',async()=>{
    if(work){const ms=textToMonths($('#cl_m').value);if(!ms)return toast('Escreva pelo menos um mês, ex.: Janeiro:31');
      work={name:$('#cl_n').value.trim()||'Calendário',era:$('#cl_e').value.trim(),months:ms,today:{d:+$('#cl_d').value||1,m:Math.min(ms.length,+$('#cl_mo').value||1),y:+$('#cl_y').value||1}};
      work.today.d=Math.min(work.today.d,daysIn(work,work.today.m));p.calendar=work;}
    else delete p.calendar;
    p.updatedAt=now();await put('projects',p);closeModal();onDone&&onDone();toast('Calendário salvo.');});
}
export async function passTime(n,onDone){const p=curProject();if(!p.calendar)return;p.calendar.today=addDays(p.calendar,p.calendar.today,n);p.updatedAt=now();await put('projects',p);onDone&&onDone();}
