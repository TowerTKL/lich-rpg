import { byIndex, getAll, put } from './db.js';

/* variáveis que vários módulos reatribuem ficam num objeto, porque import é só leitura */
export const V={openSceneId:null,dragItem:null,openEntId:null};

/* ============ estado ============ */
export const S={projects:[],projectId:null,view:'overview',entities:[],links:[],events:[],manuscripts:[],docnodes:[],sessions:[],snapshots:[],manuscriptId:null,selNode:null,sel:null,selEvent:null,search:'',tagFilter:null,dailyGoal:0,theme:'dark',msQuery:'',msLabel:'',todos:[],templates:[],todoFilter:'open',nameStyle:'arcano',
  trees:[],plots:[],moodboards:[],mooditems:[],groups:[],treeId:null,treeSel:null,plotId:null,moodId:null,groupFilter:null,loreCat:null,tlMode:'list',
  langs:[],lexicon:[],campaigns:[],langId:null,lexSel:null,lexQuery:'',lexDir:'word',campId:null,campTab:'quests',campSel:null,diceLog:[],
  settings:null,lastBackup:0};
export const DEFAULT_SETTINGS={author:'',edFont:'serif',edSize:16,spell:true,backupDays:7};
export const FONTS={serif:"Georgia,'Iowan Old Style','Palatino Linotype','Times New Roman',serif",sans:"system-ui,'Segoe UI',Roboto,Helvetica,sans-serif",mono:"'Cascadia Code',Consolas,'Courier New',monospace"};
export const spellAttr=()=>S.settings&&S.settings.spell===false?'false':'true';
/* tabelas por projeto que entram em carregar / backup / excluir projeto */
export const B_STORES=['trees','plots','moodboards','mooditems','groups','langs','lexicon','campaigns'];
export async function loadProject(pid){
  S.projectId=pid;
  S.entities=(await byIndex('entities','projectId',pid)).sort((a,b)=>b.updatedAt-a.updatedAt);
  S.links=await byIndex('links','projectId',pid);
  S.events=(await byIndex('events','projectId',pid)).sort((a,b)=>(a.sort-b.sort)||a.title.localeCompare(b.title));
  S.manuscripts=await byIndex('manuscripts','projectId',pid);
  S.docnodes=await byIndex('docnodes','projectId',pid);
  S.sessions=await byIndex('sessions','projectId',pid);
  S.snapshots=await byIndex('snapshots','projectId',pid);
  S.todos=await byIndex('todos','projectId',pid);
  for(const n of B_STORES)S[n]=await byIndex(n,'projectId',pid);
  S.treeId=null;S.treeSel=null;S.plotId=null;S.moodId=null;S.groupFilter=null;S.loreCat=null;
  S.langId=null;S.lexSel=null;S.lexQuery='';S.campId=null;S.campSel=null;
  S.templates=await getAll('templates');
  S.sel=null;S.selEvent=null;S.manuscriptId=null;S.selNode=null;V.openSceneId=null;
  await put('meta',{key:'current',value:pid});
}
export const curProject=()=>S.projects.find(p=>p.id===S.projectId);
export const entById=id=>S.entities.find(e=>e.id===id);
export const entByTitle=t=>S.entities.find(e=>e.title.trim().toLowerCase()===String(t).trim().toLowerCase());
/* recarrega os dados do projeto aberto sem mexer no que está selecionado (usado quando chega mudança da nuvem) */
export async function refreshProject(){
  S.projects=await getAll('projects');
  if(!S.projects.find(p=>p.id===S.projectId)){if(S.projects.length)await loadProject([...S.projects].sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0))[0].id);return;}
  const pid=S.projectId;
  S.entities=(await byIndex('entities','projectId',pid)).sort((a,b)=>b.updatedAt-a.updatedAt);
  S.links=await byIndex('links','projectId',pid);
  S.events=(await byIndex('events','projectId',pid)).sort((a,b)=>(a.sort-b.sort)||a.title.localeCompare(b.title));
  S.manuscripts=await byIndex('manuscripts','projectId',pid);
  S.docnodes=await byIndex('docnodes','projectId',pid);
  S.sessions=await byIndex('sessions','projectId',pid);
  S.todos=await byIndex('todos','projectId',pid);
  for(const n of B_STORES)S[n]=await byIndex(n,'projectId',pid);
  S.templates=await getAll('templates');
}
