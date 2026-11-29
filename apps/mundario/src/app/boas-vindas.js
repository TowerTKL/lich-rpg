import { renderAll, saveSettings } from './boot.js';
import { APP_NAME, ic } from '../config.js';
import { getAll, put } from '../db.js';
import { wordCount } from '../manuscritos/manuscritos.js';
import { S, loadProject } from '../state.js';
import { $, closeModal, esc, modal, now, toast, uid } from '../util.js';
import { treeLayout } from '../views/arvores.js';
import { bindLichCards, lichCardsHTML } from './lich-ui.js';


/* ============ boas-vindas + mundo de exemplo ============ */
export function showWelcome(){
  modal(`<div class="welcome"><div class="wlogo">${ic('globe',30)}</div><h2>Bem-vindo ao ${esc(APP_NAME)}</h2>
   <p class="muted">Um lugar para construir mundos e escrever as histórias que acontecem neles. Funciona sem internet. Entrando com a conta do Mestre (☁ no topo), o mundo fica igual em todos os seus aparelhos e você mostra aos jogadores só o que quiser. Suas campanhas do LICH já vêm prontas aqui embaixo.</p>
   ${lichCardsHTML()}
   <ul class="wlist"><li>🧑 <b>Fichas</b> de personagens, lugares, facções, itens e lore, ligadas com <code>[[nome]]</code></li>
     <li>🌳 <b>Árvores genealógicas</b>, 🕰️ <b>linha do tempo</b> com causa→efeito, 🧵 <b>tramas</b> e 🖼️ <b>moodboards</b></li>
     <li>✍️ <b>Manuscritos</b> com metas, versões, modo foco e exportação para Word</li>
     <li>🗣️ <b>Idiomas</b> inventados e ⚔️ <b>campanhas</b> de RPG</li></ul>
   <div class="field"><label>Seu nome — aparece na folha de rosto dos livros (opcional)</label><input id="wl_a" value="${esc(S.settings.author)}"></div>
   <div class="rowend"><button class="btn" id="wl_ex">🗺️ Explorar um mundo de exemplo</button><button class="btn primary" id="wl_go">Começar</button></div></div>`);
  $('#modal').classList.add('wide');
  const saveA=async()=>{S.settings.author=$('#wl_a').value.trim();await saveSettings();};
  $('#wl_go').addEventListener('click',async()=>{await saveA();closeModal();});
  bindLichCards($('#modal'),async()=>{await saveA();closeModal();});
  $('#wl_ex').addEventListener('click',async()=>{await saveA();closeModal();toast('Criando o mundo de exemplo…');const pid=await createSampleWorld();
    S.projects=await getAll('projects');await loadProject(pid);S.view='overview';renderAll();toast('Pronto! Troque de projeto no topo (📁) quando quiser.');});
}
export async function createSampleWorld(){
  const P=uid(),t=now(),mk=(o)=>({id:uid(),projectId:P,createdAt:t,updatedAt:t,...o});
  await put('projects',{id:P,name:'Exemplo — As Terras do Véu',description:'Um reino partido entre casas nobres. Há trinta anos o Tratado das Cinzas mantém a paz — até que alguém o rasga. Explore à vontade: este projeto é só para conhecer o app.',createdAt:t,updatedAt:t});
  const E={};
  const ent=async(key,type,title,summary,body,fields,extra)=>{E[key]=mk({type,title,summary,body,tags:[],fields:(fields||[]).map(([k,v])=>({k,v})),...(extra||{})});await put('entities',E[key]);};
  await ent('lyra','character','Lyra Voss','Herdeira relutante da Casa Voss.','Cresceu longe da corte, entre os mapas do pai. Desconfia do [[O Véu]] e de quem fala demais sobre ele.\n\n- Teimosa\n- Leal a [[Thorg]] e à Companhia',[['Idade','19'],['Desejo','Provar que o pai é inocente'],['Medo','Virar o que a mãe foi']]);
  await ent('aldric','character','Aldric Voss','Patriarca acusado de rasgar o tratado.','Cartógrafo antes de ser lorde. Guarda o [[O Selo dos Voss]].',[['Idade','52']]);
  await ent('mira','character','Mira Voss','Mãe de Lyra, presa no Forte de Ferro.','Ninguém sabe o que ela viu na noite do tratado.',[]);
  await ent('corvina','character','Lady Corvina','Conselheira do Conselho das Cinzas.','Sorri mais do que deveria. Quer o selo — e sabe onde ele está.',[['Lema','“Toda chama precisa de alguém que a sopre.”']]);
  await ent('thorg','character','Thorg','Mercenário anão que deve a vida a Aldric.','',[['Raça','Anão'],['Arma','Martelo de duas cabeças']]);
  await ent('forte','location','Forte de Ferro','Prisão nas montanhas, cercada de ferrugem e silêncio.','Ninguém volta do [[Forte de Ferro]] inteiro.',[['Clima','Chuva fria, vento constante'],['Perigos','Guardas, desfiladeiros']]);
  await ent('vale','location','Vale das Brumas','Terras da Casa Voss.','',[['Atmosfera','Névoa todas as manhãs']]);
  await ent('voss','faction','Casa Voss','Casa nobre de cartógrafos.','',[['Lema','“Todo caminho tem um mapa.”'],['Símbolo','Uma bússola partida']]);
  await ent('conselho','faction','Conselho das Cinzas','Quem governa desde o tratado.','',[]);
  await ent('selo','item','O Selo dos Voss','Selo de bronze que valida o tratado.','Sem ele, o tratado não pode ser refeito.',[['Paradeiro','Desconhecido']]);
  await ent('veu','lore','O Véu','A névoa que separa o mundo dos vivos da Terra das Cinzas.','Diz-se que quem atravessa o Véu volta com as lembranças trocadas.',[['Fonte do poder','A névoa do vale']],{category:'magia'});
  await ent('guerra','lore','A Guerra das Cinzas','Conflito que terminou com o tratado, há trinta anos.','',[['Período','Ano 300–310']],{category:'historia'});
  const link=async(a,b,label)=>put('links',mk({fromId:E[a].id,toId:E[b].id,label}));
  await link('corvina','lyra','rival de');await link('thorg','lyra','protege');await link('lyra','voss','herdeira de');await link('corvina','conselho','fala por');
  const ev=[mk({title:'O tratado é rasgado',when:'Ano 340',sort:10,description:'Na Noite das Cinzas, o documento aparece rasgado no salão do Conselho.',entityIds:[E.aldric.id,E.corvina.id],leadsTo:[]}),
    mk({title:'Aldric é acusado',when:'Ano 340',sort:20,description:'',entityIds:[E.aldric.id],leadsTo:[]}),
    mk({title:'Cerco ao Forte de Ferro',when:'Ano 341',sort:30,description:'',entityIds:[E.lyra.id,E.thorg.id,E.forte.id],leadsTo:[]}),
    mk({title:'A queda da Casa Voss',when:'Ano 342',sort:40,description:'',entityIds:[E.voss.id],leadsTo:[]})];
  ev[0].leadsTo=[ev[1].id];ev[1].leadsTo=[ev[2].id,ev[3].id];ev[2].leadsTo=[ev[3].id];for(const x of ev)await put('events',x);
  await put('groups',mk({name:'A Companhia',color:'#10b981',memberIds:[E.lyra.id,E.thorg.id]}));
  await put('groups',mk({name:'Casa Voss',color:'#8b5cf6',memberIds:[E.lyra.id,E.aldric.id,E.mira.id]}));
  const ma={id:uid(),entityId:E.aldric.id,name:'',x:40,y:40,note:''},mi={id:uid(),entityId:E.mira.id,name:'',x:230,y:40,note:''},ly={id:uid(),entityId:E.lyra.id,name:'',x:135,y:170,note:'a herdeira'},gr={id:uid(),entityId:null,name:'Edran Voss',x:40,y:-90,note:'avô · m. 330'};
  const tree=mk({name:'Casa Voss',members:[gr,ma,mi,ly],edges:[{id:uid(),kind:'parent',a:gr.id,b:ma.id},{id:uid(),kind:'partner',a:ma.id,b:mi.id},{id:uid(),kind:'parent',a:ma.id,b:ly.id},{id:uid(),kind:'parent',a:mi.id,b:ly.id}]});
  const pos=treeLayout(tree.members,tree.edges);tree.members.forEach(x=>{x.x=pos[x.id].x;x.y=pos[x.id].y;});await put('trees',tree);
  const ms=mk({title:'O Véu'});await put('manuscripts',ms);
  const c1=mk({manuscriptId:ms.id,parentId:null,kind:'folder',title:'A noite das cinzas',order:0}),c2=mk({manuscriptId:ms.id,parentId:null,kind:'folder',title:'O caminho do forte',order:10});
  await put('docnodes',c1);await put('docnodes',c2);
  const sc=async(ch,order,title,body,status,pov,labels,synopsis)=>put('docnodes',mk({manuscriptId:ms.id,parentId:ch.id,kind:'scene',title,order,body,synopsis:synopsis||'',status,povId:pov?E[pov].id:'',target:0,wordCount:wordCount(body),labels:labels||[],comments:[]}));
  await sc(c1,0,'O salão vazio','A névoa entrou no salão antes dos guardas. Lyra viu o tratado rasgado sobre a mesa e, pela primeira vez, entendeu por que o pai nunca confiava em papéis.','pronto','lyra',['abertura']);
  await sc(c1,10,'A acusação','Lady Corvina não levantou a voz. Não precisava. "Foi Aldric", disse, e o Conselho inteiro ouviu como se fosse uma verdade antiga.','revisao','lyra',['revisar']);
  await sc(c2,0,'Ferrugem e chuva','Thorg cuspiu na lama. "Ninguém volta do Forte de Ferro inteiro." Lyra apertou o mapa do pai e seguiu em frente.','rascunho','lyra',[],'Lyra e Thorg chegam ao forte.');
  const lanes=[{id:uid(),name:'Trama principal',color:'#8b5cf6'},{id:uid(),name:'Mistério do selo',color:'#f59e0b'}],cols=[{id:uid(),name:'Ato I — Começo'},{id:uid(),name:'Ato II — Confronto'},{id:uid(),name:'Ato III — Desfecho'}];
  await put('plots',mk({name:'Tramas do Véu',source:'custom',lanes,cols,cards:[{id:uid(),laneId:lanes[0].id,colId:cols[0].id,text:'O tratado é rasgado; Aldric é acusado',color:'#8b5cf6',sceneId:'',order:0},{id:uid(),laneId:lanes[0].id,colId:cols[1].id,text:'Resgate de Mira no Forte de Ferro',color:'',sceneId:'',order:0},{id:uid(),laneId:lanes[1].id,colId:cols[1].id,text:'Lyra descobre que o selo nunca saiu do vale',color:'#f59e0b',sceneId:'',order:0}]}));
  await put('todos',mk({text:'Decidir o que Mira viu na noite do tratado',due:'',done:false}));
  await put('todos',mk({text:'Desenhar o mapa do Vale das Brumas',due:'',done:false}));
  const L=mk({name:'Língua das Cinzas',phon:{C:'k kh r s sh th v z',V:'a e o u',P:'CV CVC VC',min:2,max:3},notes:'Falada pelos antigos guardiões do Véu.'});await put('langs',L);
  for(const[w,ipa,pos,def]of[['vael','/vaˈel/','substantivo','luz; clareza'],['kesh','/keʃ/','adjetivo','cinza, acinzentado'],['thoras','/ˈθo.ras/','substantivo','cidade, lugar de muitos']])
    await put('lexicon',mk({langId:L.id,word:w,ipa,pos,senses:[{id:uid(),def,ex:''}],etym:'',notes:''}));
  await put('campaigns',mk({name:'A Queda da Casa Voss',system:'sistema próprio',notes:'',quests:[{id:uid(),title:'Resgatar Mira Voss',status:'ativa',giver:E.aldric.id,place:E.forte.id,reward:'O selo da Casa Voss',desc:'',objectives:[{id:uid(),text:'Entrar no Forte de Ferro',done:false},{id:uid(),text:'Achar a cela',done:false}]}],encounters:[],logs:[]}));
  return P;
}
