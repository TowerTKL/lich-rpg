/* ============ o que cada tipo de ficha precisa, e onde cada coisa fica na tela ============
   Os valores continuam em e.fields ({k,v,s}); o modelo só diz a ordem, o lugar e o jeito de mostrar.
   Lugares: 'info' (quadro ao lado, fatos curtos), ou o id de uma seção do corpo.
   Jeitos: short (uma linha), long (parágrafo), list (uma linha por item), link (nome de outra ficha),
   num (número), scale (0 a N), read (texto para ler em voz alta), senses (os sentidos).
   Baseado em: Universal NPC Roleplaying Template (The Alexandrian), modelos do World Anvil e do Kanka,
   "três de cinco sentidos" para lugares, e facções no estilo Blades in the Dark / Worlds Without Number. */

export const SHEETS={
  character:{
    sections:[
      {id:'mesa',title:'Na mesa',icon:'🎭',hint:'O que você precisa para interpretar sem ler muito.'},
      {id:'motivo',title:'O que move',icon:'🔥',hint:'Sem um querer, o NPC é cenário.'},
      {id:'historia',title:'História',icon:'📜',hint:'Três batidas bastam: origem, virada, agora.'},
      {id:'sabe',title:'O que sabe e o que oferece',icon:'🗝️',hint:'Pistas, informações e o que ele pode dar ao grupo.'},
    ],
    fields:[
      {k:'Papel',at:'info',kind:'short',alias:['função','profissão','ocupação'],ph:'Capitão dos Falcões Noturnos'},
      {k:'Situação',at:'info',kind:'choice',opts:['vivo','ferido','desaparecido','morto','desconhecido'],alias:['status','estado']},
      {k:'Jogador',at:'info',kind:'short',alias:['player']},
      {k:'Caminho',at:'info',kind:'short',alias:['classe','caminho e sequência','sequência']},
      {k:'Idade',at:'info',kind:'short',alias:['fase da vida']},
      {k:'Onde está',at:'info',kind:'link',alias:['local','mora em','base']},
      {k:'Facção',at:'info',kind:'link',alias:['organização','grupo']},
      {k:'Aparência',at:'mesa',kind:'long',alias:['visual'],ph:'Um detalhe que fica na cabeça: sobretudo preto, sempre esquece o guarda-chuva.'},
      {k:'Voz',at:'mesa',kind:'quote',alias:['fala','citação','frase'],ph:'“Não abandonamos ninguém. Nem quem já morreu.”'},
      {k:'Maneirismo',at:'mesa',kind:'short',alias:['jeito','tique'],ph:'Esfrega as têmporas quando pensa.'},
      {k:'Personalidade',at:'mesa',kind:'short',alias:['traços'],ph:'Calmo, protetor, esquecido.'},
      {k:'Quer',at:'motivo',kind:'long',alias:['desejo','objetivo','motivação'],ph:'Proteger Tingen sem que ninguém saiba do que protege.'},
      {k:'Teme',at:'motivo',kind:'long',alias:['medo']},
      {k:'Segredo',at:'motivo',kind:'long',secret:true,alias:['segredos']},
      {k:'Origem',at:'historia',kind:'long',alias:['passado']},
      {k:'Virada',at:'historia',kind:'long',alias:['ferida do passado']},
      {k:'Agora',at:'historia',kind:'long',alias:['situação atual','arco']},
      {k:'Sabe',at:'sabe',kind:'list',alias:['informações','pistas'],ph:'Uma coisa por linha.'},
      {k:'Oferece',at:'sabe',kind:'list',alias:['recompensa','serviços']},
    ]},
  location:{
    sections:[
      {id:'chegada',title:'Ao chegar',icon:'👁️',hint:'Leia em voz alta. Três dos cinco sentidos bastam.'},
      {id:'gente',title:'Quem está lá',icon:'👥',hint:''},
      {id:'explorar',title:'O que há para fazer',icon:'🧭',hint:'Pontos de interesse, ganchos e para onde leva.'},
      {id:'perigo',title:'Perigos e segredos',icon:'⚠️',hint:'Só você vê.'},
    ],
    fields:[
      {k:'Tipo de lugar',at:'info',kind:'choice',opts:['região','cidade','bairro','rua','prédio','sala','ermo','ruína','navio','sonho'],alias:['tipo']},
      {k:'Fica em',at:'info',kind:'link',alias:['região','parte de','localização']},
      {k:'Quem manda',at:'info',kind:'link',alias:['dono','governo','líder']},
      {k:'Clima do lugar',at:'info',kind:'short',alias:['atmosfera','clima']},
      {k:'Perigo',at:'info',kind:'scale',max:3,labels:['seguro','tenso','perigoso','mortal']},
      {k:'Primeira impressão',at:'chegada',kind:'read',alias:['descrição','ao chegar'],ph:'Névoa baixa sobre o rio, cheiro de carvão molhado; ao longe, um sino de navio.'},
      {k:'Sentidos',at:'chegada',kind:'senses'},
      {k:'Quem está lá',at:'gente',kind:'long',alias:['habitantes','npcs']},
      {k:'Pontos de interesse',at:'explorar',kind:'list',alias:['o que há']},
      {k:'Cena forte',at:'explorar',kind:'long',secret:true},
      {k:'Ganchos',at:'explorar',kind:'list',alias:['aventuras']},
      {k:'Leva a',at:'explorar',kind:'list',secret:true,alias:['saídas','conexões']},
      {k:'Testes',at:'perigo',kind:'list',secret:true},
      {k:'Perigos',at:'perigo',kind:'list',secret:true,alias:['perigo do lugar','armadilhas']},
      {k:'Segredo',at:'perigo',kind:'long',secret:true},
    ]},
  faction:{
    sections:[
      {id:'quer',title:'O que querem agora',icon:'🎯',hint:'Objetivos deste mês, não deste século.'},
      {id:'como',title:'Como agem',icon:'♟️',hint:'Métodos, recursos e território.'},
      {id:'gente',title:'Gente e laços',icon:'🕸️',hint:'Membros, aliados e inimigos aparecem pelas conexões.'},
      {id:'oculto',title:'Por trás da cortina',icon:'🔒',hint:'Só você vê.'},
    ],
    fields:[
      {k:'Tipo de grupo',at:'info',kind:'choice',opts:['igreja','culto','ordem secreta','governo','guilda','empresa','gangue','família','exército'],alias:['tipo']},
      {k:'Líder',at:'info',kind:'link',alias:['chefe']},
      {k:'Base',at:'info',kind:'link',alias:['sede','fortaleza']},
      {k:'Lema',at:'info',kind:'quote'},
      {k:'Símbolo',at:'info',kind:'short'},
      {k:'Força',at:'info',kind:'scale',max:5,labels:['minúscula','pequena','local','regional','nacional','mundial']},
      {k:'Com o grupo',at:'info',kind:'attitude',alias:['atitude','relação com o grupo']},
      {k:'Objetivos',at:'quer',kind:'list',alias:['objetivo','meta']},
      {k:'Primeiro contato',at:'quer',kind:'long',secret:true},
      {k:'Métodos',at:'como',kind:'long'},
      {k:'Recursos',at:'como',kind:'list',alias:['ativos','bens']},
      {k:'Território',at:'como',kind:'list',alias:['turf']},
      {k:'Quem são',at:'gente',kind:'long',alias:['membros']},
      {k:'O que querem',at:'oculto',kind:'long',secret:true,alias:[]},
      {k:'Segredo',at:'oculto',kind:'long',secret:true},
    ]},
  item:{
    sections:[
      {id:'ver',title:'Como é',icon:'👁️',hint:''},
      {id:'faz',title:'O que faz',icon:'✨',hint:'E o preço de usar.'},
      {id:'hist',title:'De onde veio',icon:'📜',hint:''},
    ],
    fields:[
      {k:'Tipo de item',at:'info',kind:'choice',opts:['arma','artefato','documento','ferramenta','ingrediente','poção','relíquia','tesouro'],alias:['tipo']},
      {k:'Grau',at:'info',kind:'short',alias:['raridade','nível de perigo']},
      {k:'Valor',at:'info',kind:'short',alias:['preço']},
      {k:'Dono atual',at:'info',kind:'link',alias:['dono']},
      {k:'Onde está',at:'info',kind:'link',alias:['paradeiro','local']},
      {k:'Aparência',at:'ver',kind:'read'},
      {k:'Efeito',at:'faz',kind:'long',alias:['poder','o que faz']},
      {k:'Custo de uso',at:'faz',kind:'long',alias:['custo','risco']},
      {k:'Origem',at:'hist',kind:'long',alias:['história']},
      {k:'Segredo',at:'hist',kind:'long',secret:true},
    ]},
  lore:{
    sections:[
      {id:'conta',title:'O que se conta',icon:'🗣️',hint:'A versão que corre por aí.'},
      {id:'verdade',title:'O que é verdade',icon:'🔒',hint:'Só você vê.'},
    ],
    fields:[
      {k:'Período',at:'info',kind:'short',alias:['época']},
      {k:'Origem das fórmulas',at:'info',kind:'short'},
      {k:'Papel no grupo',at:'info',kind:'short'},
      {k:'Ameaça',at:'info',kind:'short'},
      {k:'Fontes',at:'info',kind:'short'},
      {k:'O que se conta',at:'conta',kind:'long',alias:['lenda']},
      {k:'O que é verdade',at:'verdade',kind:'long',secret:true},
      {k:'Sequências altas',at:'verdade',kind:'long',secret:true},
    ]},
};
/* atributos de jogo: vão para o bloco de estatísticas, compactos */
export const STAT_KEYS=['vida','pv','hp','defesa','def','ca','for','agi','vig','int','hab','espírito','espirito','carisma','espiritualidade','energia','sanidade','digestão','digestao','ataque','iniciativa','nível','nivel'];
export const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase();
export const isStat=k=>STAT_KEYS.map(norm).includes(norm(k));

/* encontra o valor de um campo do modelo (pelo nome ou por um apelido) */
export function fieldFor(e,def){
  const names=[def.k,...(def.alias||[])].map(norm);
  return (e.fields||[]).find(f=>names.includes(norm(f.k)))||null;
}
/* divide a ficha: o que entra no modelo, o que é estatística e o que sobra */
export function splitFields(e){
  const sh=SHEETS[e.type]||SHEETS.lore;const used=new Set();
  const slots=sh.fields.map(d=>{const f=fieldFor(e,d);if(f)used.add(f);return {def:d,f};});
  const stats=(e.fields||[]).filter(f=>!used.has(f)&&isStat(f.k)&&String(f.v).trim()!=='');stats.forEach(f=>used.add(f));
  const rest=(e.fields||[]).filter(f=>!used.has(f)&&(f.k||f.v));
  return {sheet:sh,slots,stats,rest};
}
/* grava um valor no campo certo (cria se não existe, apaga se ficou vazio) */
export function setField(e,def,v,secret){
  e.fields=e.fields||[];const f=fieldFor(e,def);
  const val=String(v??'');
  if(f){if(val.trim()===''&&!secret){e.fields=e.fields.filter(x=>x!==f);return;}f.v=val;if(def.secret)f.s=true;return;}
  if(val.trim()==='')return;
  e.fields.push(def.secret?{k:def.k,v:val,s:true}:{k:def.k,v:val});
}
/* "Visão: …\nSom: …\nCheiro: …" ⇄ {visão,som,cheiro,tato,gosto} */
export const SENSES=[['visao','👁️','Visão'],['som','👂','Som'],['cheiro','👃','Cheiro'],['tato','✋','Tato'],['gosto','👅','Gosto']];
export function parseSenses(v){const o={};String(v||'').split(/\r?\n/).forEach(l=>{const m=l.match(/^\s*([^:]+):\s*(.*)$/);if(!m)return;const k=norm(m[1]);const s=SENSES.find(([id,,lab])=>norm(lab)===k||id===k);if(s)o[s[0]]=m[2];});return o;}
export const sensesToText=o=>SENSES.filter(([id])=>(o[id]||'').trim()).map(([id,,lab])=>`${lab}: ${o[id].trim()}`).join('\n');
/* rolagens escritas no texto: "CD 12", "1d6", "-1d4 Sanidade" viram botões */
export const DICE_RE=/(\b\d*d\d+(?:\s*[+-]\s*\d+)?\b)|(\bCD\s*\d+\b)/gi;
