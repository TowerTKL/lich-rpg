import { TYPES, TYPE_KEYS } from '../config.js';
import { S } from '../state.js';
import { $, closeModal, esc, modal, toast } from '../util.js';
import { createEntity } from './fichas.js';


/* ============ gerador de nomes — sílabas próprias, combinadas ao acaso ============ */
export const NAMEGEN={
  arcano:{label:'Arcano / élfico',a:['Ae','Ela','Fae','Ili','Lae','Sil','Thal','Vae','Yri','Cae','Ny','Ser','Ith','Ely'],m:['la','ri','nae','the','va','li','re','sha','dri','ue'],z:['wen','riel','thas','nor','lith','iel','andra','yth','ion','ara']},
  nordico:{label:'Nórdico',a:['Bjor','Sig','Hal','Ul','Ragn','Grim','As','Ey','Solv','Ing','Hroth','Tor','Fen'],m:['a','e','i','ul','ar','in'],z:['ri','mund','vald','dis','gerd','ulf','rik','hild','borg','stein']},
  anao:{label:'Anão',a:['Dur','Bal','Grun','Thrak','Kaz','Dorn','Brom','Gim','Hur','Mord','Bof'],m:['in','ga','ur','o','a'],z:['dek','grim','dun','rak','li','bur','gar','nok','rum','dal']},
  sombrio:{label:'Sombrio',a:['Mal','Vor','Xar','Nyx','Mor','Zael','Kael','Drav','Sar','Vex','Ul'],m:['ga','tho','zu','ra','ne','sha'],z:['thos','vex','gul','zar','mora','ith','rax','neth','oth']},
  imperial:{label:'Imperial',a:['Aur','Cass','Val','Luc','Oct','Ser','Mar','Fla','Tib','Cor','Dom'],m:['e','i','a','ian','ell'],z:['ius','ia','ianus','ina','us','ella','ilia','or','ix']},
  lugar:{label:'Lugares (pt)',place:true,a:['Porto','Vale','Monte','Pedra','Rio','Torre','Bosque','Forte','Ilha','Passo','Lago','Ponte','Serra'],z:['das Brumas','de Prata','do Corvo','das Cinzas','dos Reis','das Marés','do Lobo','de Ferro','dos Ecos','da Aurora','do Silêncio','das Sete Luas','do Juramento','dos Espinhos']},
  inventado:{label:'Lugares inventados',a:['Val','Kess','Mor','Ash','Dra','Lun','Sel','Thar','Ost','Ery','Brae','Cal'],m:['an','e','o','ir',''],z:['dor','mere','gard','holm','vale','spire','wick','ia','ara','eth','mund']},
};
export const pickOne=a=>a[Math.floor(Math.random()*a.length)];
export function genName(st){const g=NAMEGEN[st]||NAMEGEN.arcano;if(g.place)return pickOne(g.a)+' '+pickOne(g.z);
  const n=(pickOne(g.a)+(Math.random()<0.45?pickOne(g.m):'')+pickOne(g.z)).toLowerCase();return n.charAt(0).toUpperCase()+n.slice(1);}
export function renderNames(m){
  if(!NAMEGEN[S.nameStyle])S.nameStyle='arcano';
  const st=S.nameStyle,names=[...new Set(Array.from({length:40},()=>genName(st)))].slice(0,18);
  m.innerHTML=`<div class="viewhead"><h1>🎲 Gerador de nomes</h1><span class="grow"></span><button class="btn primary" id="ngen">🎲 Gerar de novo</button></div>
   <div class="seg" style="margin-bottom:14px;flex-wrap:wrap">${Object.entries(NAMEGEN).map(([k,v])=>`<button class="${st===k?'on':''}" data-ns="${k}">${v.label}</button>`).join('')}</div>
   <div class="cards" id="ncards">${names.map(n=>`<div class="card namecard"><h3>${esc(n)}</h3><div class="row"><button class="btn sm" data-ncopy="${esc(n)}">📋 Copiar</button><button class="btn sm" data-nuse="${esc(n)}">+ Usar</button></div></div>`).join('')}</div>
   <p class="muted" style="font-size:12px;margin-top:14px">Combina sílabas ao acaso — gere quantas vezes quiser. “Usar” cria uma ficha nova com o nome.</p>`;
  $('#ngen').addEventListener('click',()=>renderNames(m));
  m.querySelectorAll('[data-ns]').forEach(b=>b.addEventListener('click',()=>{S.nameStyle=b.dataset.ns;renderNames(m);}));
  $('#ncards').onclick=async e=>{
    const c=e.target.closest('[data-ncopy]'),u=e.target.closest('[data-nuse]');
    if(c){try{await navigator.clipboard.writeText(c.dataset.ncopy);toast('Copiado: '+c.dataset.ncopy);}catch(err){toast(c.dataset.ncopy);}}
    if(u){const name=u.dataset.nuse,isPlace=!!NAMEGEN[S.nameStyle].place||S.nameStyle==='inventado';
      modal(`<h3>Usar “${esc(name)}”</h3><p class="muted">Criar uma ficha nova com este nome:</p><div class="toolbar">${TYPE_KEYS.map(k=>`<button class="btn ${(isPlace?k==='location':k==='character')?'primary':''}" data-nt="${k}">${TYPES[k].icon} ${TYPES[k].one}</button>`).join('')}</div><div class="rowend"><button class="btn ghost" id="mc">Cancelar</button></div>`);
      $('#mc').addEventListener('click',closeModal);
      $('#modal').querySelectorAll('[data-nt]').forEach(b=>b.addEventListener('click',()=>{closeModal();createEntity(b.dataset.nt,name);}));}
  };
}
