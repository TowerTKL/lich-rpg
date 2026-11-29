import { showWelcome } from './boas-vindas.js';
import { APP_NAME, ic } from '../config.js';
import { getAll, getOne, put } from '../db.js';
import { DEFAULT_SETTINGS, FONTS, S, loadProject, refreshProject } from '../state.js';
import { mountCloudButton, onRemoteChange, startCloud } from './nuvem.js';
import { mountPlayersButton } from './publicar.js';
import { renderMain, renderNav, renderShell } from '../ui/shell.js';
import { $, now, uid } from '../util.js';


/* ============ boot ============ */
export function renderAll(){renderNav();renderMain();}
export async function seedFirst(){
  const p={id:uid(),seed:true,name:'Meu primeiro mundo',description:'Um espaço para dar forma à sua história. Edite esta descrição na Visão geral.',createdAt:now(),updatedAt:now()};
  await put('projects',p);S.projects.push(p);
  const c={id:uid(),projectId:p.id,type:'character',title:'Protagonista',summary:'A figura central da sua história.',body:'Escreva aqui. Use **negrito**, listas com "- " e ligue entidades com [[Nome]].',tags:['exemplo'],fields:[{k:'Idade',v:'—'}],createdAt:now(),updatedAt:now()};
  await put('entities',c);
  const ms={id:uid(),projectId:p.id,title:'Rascunho sem título',createdAt:now(),updatedAt:now()};await put('manuscripts',ms);
  const ch={id:uid(),projectId:p.id,manuscriptId:ms.id,parentId:null,kind:'folder',title:'Capítulo 1',order:0,createdAt:now(),updatedAt:now()};await put('docnodes',ch);
  const sc={id:uid(),projectId:p.id,manuscriptId:ms.id,parentId:ch.id,kind:'scene',title:'Cena de abertura',order:0,body:'',synopsis:'',status:'rascunho',povId:'',target:0,wordCount:0,createdAt:now(),updatedAt:now()};await put('docnodes',sc);
}
export async function boot(reload){
  S.projects=await getAll('projects');
  if(!S.projects.length){await seedFirst();S.projects=await getAll('projects');}
  const meta=await getOne('meta','current');
  const pid=(meta&&S.projects.find(p=>p.id===meta.value))?meta.value:S.projects[0].id;
  await loadProject(pid);
  const th=await getOne('meta','theme');S.theme=th?th.value:'dark';document.documentElement.setAttribute('data-theme',S.theme);
  const dg=await getOne('meta','dailyGoal');S.dailyGoal=dg?(+dg.value||0):0;
  const st=await getOne('meta','settings');S.settings={...DEFAULT_SETTINGS,...(st?st.value:{})};applySettings();
  const lb=await getOne('meta','lastBackup');S.lastBackup=lb?+lb.value:0;
  if(!reload){renderShell();mountPlayersButton();mountCloudButton();onRemoteChange(async()=>{await refreshProject();renderAll();});startCloud();}
  applyTheme(S.theme);
  document.title=APP_NAME;
  renderAll();
  if(!reload){const ob=await getOne('meta','onboarded');if(!ob){await put('meta',{key:'onboarded',value:now()});showWelcome();}}
}
export function applySettings(){const r=document.documentElement.style;r.setProperty('--edfont',FONTS[S.settings.edFont]||FONTS.serif);r.setProperty('--edsize',(+S.settings.edSize||16)+'px');}
export async function saveSettings(){await put('meta',{key:'settings',value:S.settings});applySettings();}
export function applyTheme(t){S.theme=t;document.documentElement.setAttribute('data-theme',t);const b=$('#themebtn');if(b){b.innerHTML=ic(t==='light'?'moon':'sun');b.title=t==='light'?'Mudar para o tema escuro':'Mudar para o tema claro';}}
