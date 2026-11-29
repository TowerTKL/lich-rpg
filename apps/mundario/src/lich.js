/* ============ ponte com o LICH (lichrpg.com.br): ficha JSON ⇄ ficha do Mundário ============
   Sem navegador: o script das campanhas prontas também usa este módulo. */
const NATIVE={strength:'FOR',agility:'AGI',vigor:'VIG',intelligence:'INT',skill:'HAB'};
const KEYS={strength:['for','força','forca','strength'],agility:['agi','agilidade','agility'],vigor:['vig','vigor'],intelligence:['int','intelecto','inteligência','inteligencia','intelligence'],skill:['hab','habilidade','skill']};
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase();
const num=v=>{const m=String(v??'').match(/-?\d+/);return m?+m[0]:null;};
/* frases que começam com "Segredo" viram segredo do Mestre (%%…%%) */
export const markSecrets=t=>String(t||'').replace(/(Segredo[s]?\s*[:(][^.]*\.?)/g,'%%$1%%');

/* LICH → Mundário */
export function fromLich(d){
  const c=d&&d.character;if(!c||!c.name)throw new Error('Não parece uma ficha do LICH.');
  const full=String(c.name).replace(/^NPC\s*·\s*/,'').replace(/\s*\(Importado\)\s*$/,'');
  const m=full.match(/^(.*?)\s*\((.*)\)\s*$/);const title=m?m[1]:full,role=m?m[2]:'';
  const dis=new Set(c.disabled_attributes||[]);
  const fields=[];
  if(role)fields.push({k:'Papel',v:role});
  const desc=String(c.description||'');const cam=desc.match(/Caminho d[oa]s?\s+([^,.]+),\s*Sequ[eê]ncia\s*(\d+)(?::\s*([^.]+))?/i);
  if(cam)fields.push({k:'Caminho',v:`${cam[1].trim()} · Seq. ${cam[2]}${cam[3]?' '+cam[3].trim():''}`});
  fields.push({k:c.health_bar_name||'Vida',v:String(c.max_health??'')});
  if(c.max_effort>1||!dis.has('effort'))fields.push({k:c.effort_bar_name||'Esforço',v:String(c.max_effort??'')});
  if(c.default_defense!=null)fields.push({k:'Defesa',v:String(c.default_defense)});
  for(const [k,l] of Object.entries(NATIVE))if(!dis.has(k)&&c[k]!=null)fields.push({k:l,v:String(c[k])});
  for(const a of d.custom_attributes||[])fields.push({k:a.name,v:String(a.value)});
  for(const b of d.custom_bars||[])fields.push({k:b.name,v:String(b.max_value)});
  const abil=[...(d.character_abilities||[]),...(d.character_combat_abilities||[])].map(a=>a.name).filter(Boolean);
  const pas=(d.character_passives||[]).map(p=>p.name).filter(Boolean);
  const items=(d.character_items||[]).map(i=>i.name+(i.quantity>1?` ×${i.quantity}`:'')).filter(Boolean);
  const weap=(d.weapons||[]).map(w=>w.name).filter(Boolean);
  let body=markSecrets(desc);
  if(abil.length)body+=`\n\n### Habilidades\n${abil.map(a=>'- '+a).join('\n')}`;
  if(pas.length)body+=`\n\n### Passivas\n${pas.map(a=>'- '+a).join('\n')}`;
  if(weap.length)body+=`\n\n### Armas\n${weap.map(a=>'- '+a).join('\n')}`;
  if(items.length)body+=`\n\n### Mochila\n${items.map(a=>'- '+a).join('\n')}`;
  const summary=(desc.split(/(?<=\.)\s/)[0]||'').slice(0,140);
  return {type:'character',title,summary,body:body.trim(),fields:fields.filter(f=>f.v!==''&&f.v!=='undefined'),img:/^https?:/.test(c.photo_url||'')?c.photo_url:'',tags:['LICH']};
}

/* Mundário → LICH (formato de importação "lich-character-backup") */
export function toLich(e,{system='1d20 + ATR + BONUS',systemName='Sistema d20 (1d20 + atributo + perícia)'}={}){
  const f=(e.fields||[]).filter(x=>(x.k||'').trim());
  const find=list=>f.find(x=>list.includes(norm(x.k)));
  const used=new Set();
  const take=list=>{const x=find(list);if(x)used.add(x);return x?num(x.v):null;};
  const ch={name:e.title||'Sem nome',description:'',photo_url:/^https?:/.test(e.img||'')?e.img:null,theme_color:'#0f172a',is_private:true,
    strength:1,agility:1,vigor:1,intelligence:1,skill:0,current_health:10,max_health:10,current_effort:5,max_effort:5,
    attribute_system:'custom:'+JSON.stringify({formula:system,name:systemName,critMode:'max',failMode:'all_ones',minTotal:null,maxTotal:null,rounding:'floor'}),
    health_bar_name:'Vida',effort_bar_name:'Esforço',disabled_attributes:[],health_bar_color:'#b91c1c',effort_bar_color:'#6366f1',
    dice_type:'d20',custom_dice_faces:20,is_boss_spawn:false,currency:0,default_defense:10,health_shield_current:0,health_shield_max:0,health_shield_color:'#94a3b8',health_shield_name:'Escudo',
    progression:{heal_abilities:[],ability_effects:{}},__old_active_transformation_id:null};
  for(const k of Object.keys(NATIVE)){const v=take(KEYS[k]);if(v!=null)ch[k]=v;}
  if(find(KEYS.skill)==null)ch.disabled_attributes=['skill'];
  const hp=take(['vida','pv','hp','pontos de vida']);if(hp!=null){ch.max_health=hp;ch.current_health=hp;}
  const ef=find(['espiritualidade','energia','esforco','mana','pe']);if(ef){used.add(ef);const v=num(ef.v);if(v!=null){ch.max_effort=v;ch.current_effort=v;}ch.effort_bar_name=ef.k.trim();}
  const df=take(['defesa','def','ca']);if(df!=null)ch.default_defense=df;
  const bars=[],attrs=[],text=[];let i=0;
  for(const x of f){if(used.has(x))continue;const v=num(x.v);const isNum=v!=null&&/^\s*-?\d+\s*$/.test(String(x.v));
    if(isNum&&/^(sanidade|digest|fome|fadiga|corrup|loucura|f[eé])/i.test(norm(x.k)))bars.push({__old_id:'b'+(++i),name:x.k.trim(),current_value:/digest/.test(norm(x.k))?0:v,max_value:v,color:/sanidade/.test(norm(x.k))?'#0891b2':'#16a34a',shield_current:0,shield_max:0,shield_color:'#94a3b8',shield_name:'Escudo'});
    else if(isNum)attrs.push({__old_id:'a'+(++i),name:x.k.trim(),value:v});
    else text.push(`${x.k.trim()}: ${x.v}`);}
  const plain=s=>String(s||'').replace(/%%/g,'').replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,(m,a,b)=>b||a);
  ch.description=[plain(e.summary),...text.map(plain),plain(e.body)].filter(x=>x&&x.trim()).join('\n\n').slice(0,6000);
  return {type:'lich-character-backup',version:1,exported_at:new Date().toISOString(),character:ch,custom_bars:bars,custom_attributes:attrs,custom_skills:[],skill_bonuses:[],
    character_abilities:[],character_passives:[],character_combat_abilities:[],character_items:[],weapons:[],transformations:[],skill_trees:[]};
}
