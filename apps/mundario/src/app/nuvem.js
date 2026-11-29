/* ============ nuvem: sincroniza o Mundário entre aparelhos pelo Firebase do LICH ============
   /mund/data/<tabela>/<id> = {t, j}   (j = registro em JSON; t = carimbo da última gravação)
   /mund/del/<tabela>/<id>  = t         (lápide: o registro foi apagado em t)
   Só o Mestre lê e grava /mund. O que os jogadores veem sai filtrado em /mundpub (ver publicar.js). */
import { setWriteHook, putRaw, delRaw, getAll, getOne } from '../db.js';
import { B_STORES, S } from '../state.js';
import { $, esc, modal, closeModal, toast } from '../util.js';

const KEY='AIzaSyC4tdyVJ3Wsbh3ZIOkWMtvLOekrKyRZOXw';
export const ROOT='https://pokedex-lich-default-rtdb.firebaseio.com';
export const SYNC=['projects','entities','links','events','manuscripts','docnodes','sessions','todos','templates',...B_STORES];
const LS={get:k=>{try{return localStorage.getItem(k);}catch{return null;}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);}catch{}}};

/* ---- login (o mesmo da Pokédex e do Grimório: no site, entrar num entra em todos) ---- */
export const AUTH={tok:null,exp:0,
  async signIn(email,password){const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});
    const j=await r.json();if(!r.ok)throw new Error((j.error&&j.error.message)||'erro');AUTH.tok=j.idToken;AUTH.exp=Date.now()+(+j.expiresIn-60)*1000;LS.set('dexFBrt',j.refreshToken);return true;},
  async token(){if(AUTH.tok&&Date.now()<AUTH.exp)return AUTH.tok;const rt=LS.get('dexFBrt');if(!rt)return null;
    try{const r=await fetch('https://securetoken.googleapis.com/v1/token?key='+KEY,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(rt)});
      const j=await r.json();if(!r.ok){if(r.status===400)LS.set('dexFBrt',null);return null;}AUTH.tok=j.id_token;AUTH.exp=Date.now()+(+j.expires_in-60)*1000;return AUTH.tok;}catch{return null;}},
  signOut(){AUTH.tok=null;AUTH.exp=0;LS.set('dexFBrt',null);}
};
export async function fbPatch(path,obj){const tk=await AUTH.token();if(!tk)throw new Error('sem login');
  const r=await fetch(`${ROOT}/${path}.json?auth=${encodeURIComponent(tk)}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(obj)});if(!r.ok)throw new Error('HTTP '+r.status);}
export async function fbPut(path,val){const tk=await AUTH.token();if(!tk)throw new Error('sem login');
  const r=await fetch(`${ROOT}/${path}.json?auth=${encodeURIComponent(tk)}`,{method:val===null?'DELETE':'PUT',headers:{'Content-Type':'application/json'},body:val===null?undefined:JSON.stringify(val)});if(!r.ok)throw new Error('HTTP '+r.status);}

/* ---- estado da sincronização ---- */
export const CLOUD={state:'off',listeners:new Set(),on(fn){this.listeners.add(fn);},set(s){this.state=s;this.listeners.forEach(f=>{try{f(s);}catch{}});paintBtn();}};
let queue={},flushT=0,es=null,remote=null,ready=false,refreshFn=null,refreshT=0,pendingRefresh=false;
const tombs=()=>{try{return JSON.parse(LS.get('mundTombs')||'{}');}catch{return{};}};
const saveTombs=t=>LS.set('mundTombs',JSON.stringify(t));
const pack=v=>({t:v._t||0,j:JSON.stringify(v)});
const keyOf=(name,v)=>name==='meta'?v.key:v.id;
const safe=k=>/^[^.$#[\]/]+$/.test(String(k));

/* toda gravação local entra na fila e sobe em lote */
setWriteHook((op,name,v)=>{
  if(!SYNC.includes(name))return;
  if(op==='put'){const id=keyOf(name,v);if(!id||!safe(id))return;queue[`data/${name}/${id}`]=pack(v);delete queue[`del/${name}/${id}`];}
  else{const id=v;if(!safe(id))return;const t=Date.now();queue[`data/${name}/${id}`]=null;queue[`del/${name}/${id}`]=t;const tb=tombs();tb[`${name}/${id}`]=t;saveTombs(tb);}
  schedule();
});
function schedule(){clearTimeout(flushT);flushT=setTimeout(flush,900);}
async function flush(){
  if(!ready||!Object.keys(queue).length)return;
  const batch=queue;queue={};
  try{CLOUD.set('saving');await fbPatch('mund',batch);CLOUD.set('ok');}
  catch(e){for(const k in batch)if(!(k in queue))queue[k]=batch[k];CLOUD.set(navigator.onLine===false?'offline':'error');setTimeout(schedule,5000);}
}

/* aplica o que chegou da nuvem no banco local */
async function applyRemote(fullData,fullDel){
  let changed=false;const up={};
  // aparelho novo: o "Meu primeiro mundo" de exemplo não sobe se a nuvem já tem projetos
  const rp=Object.keys((fullData&&fullData.projects)||{});
  if(rp.length){for(const p of await getAll('projects'))if(p.seed&&!rp.includes(p.id)&&p.name==='Meu primeiro mundo'&&(await getAll('entities')).filter(e=>e.projectId===p.id).length<=1){
    for(const n of SYNC)if(n!=='projects')for(const x of await getAll(n))if(x.projectId===p.id)await delRaw(n,keyOf(n,x));
    await delRaw('projects',p.id);changed=true;}}
  for(const name of SYNC){
    const rd=(fullData&&fullData[name])||{},rdel=(fullDel&&fullDel[name])||{};
    const local=await getAll(name);const lmap=new Map(local.map(x=>[keyOf(name,x),x]));
    for(const [id,r] of Object.entries(rd)){
      if(!r||typeof r!=='object')continue;const l=lmap.get(id);
      if(!l||(l._t||0)<(r.t||0)){try{const v=JSON.parse(r.j);await putRaw(name,v);changed=true;}catch{}}
      else if((l._t||0)>(r.t||0))up[`data/${name}/${id}`]=pack(l);
    }
    for(const [id,t] of Object.entries(rdel)){const l=lmap.get(id);if(l&&(l._t||0)<=t&&!rd[id]){await delRaw(name,id);lmap.delete(id);changed=true;}}
    // só aqui: sobe o que existe neste aparelho e a nuvem nunca viu
    for(const [id,l] of lmap)if(!rd[id]&&!(rdel[id]>=(l._t||0))&&safe(id))up[`data/${name}/${id}`]=pack(l);
  }
  // lápides locais que ainda não subiram
  const tb=tombs();for(const [k,t] of Object.entries(tb)){const [name,id]=k.split('/');if(!(fullDel&&fullDel[name]&&fullDel[name][id]>=t)){up[`del/${k}`]=t;up[`data/${k}`]=null;}}
  saveTombs({});
  Object.assign(queue,up);
  return changed;
}
async function applyOne(name,id,r,isDel){
  const local=await getOne(name,id);
  if(isDel){if(local&&(local._t||0)<=r){await delRaw(name,id);return true;}return false;}
  if(!r){return false;}
  if(!local||(local._t||0)<(r.t||0)){try{await putRaw(name,JSON.parse(r.j));return true;}catch{return false;}}
  return false;
}
const setAt=(o,parts,v)=>{if(!parts.length)return v;o=(o&&typeof o==='object')?{...o}:{};const[k,...rest]=parts;const nv=setAt(o[k],rest,v);if(nv===null||nv===undefined)delete o[k];else o[k]=nv;return o;};

async function onEvent(type,m){
  const parts=m.path.split('/').filter(Boolean);
  if(type==='put'&&!parts.length){ // primeira carga (ou reconexão): mescla tudo
    remote=m.data||{};const ch=await applyRemote(remote.data,remote.del);ready=true;CLOUD.set('ok');schedule();if(ch)scheduleRefresh();return;}
  const items=type==='put'?[[parts,m.data]]:Object.entries(m.data||{}).map(([k,v])=>[[...parts,...k.split('/').filter(Boolean)],v]);
  let ch=false;
  for(const [ps,v] of items){remote=setAt(remote,ps,v);
    // ps = [data|del, tabela, id] ou mais curto (lote)
    const walk=async(ps,v)=>{if(ps.length>=3){const [kind,name,id]=ps;if(!SYNC.includes(name))return;
        const node=kind==='data'?(remote.data?.[name]?.[id]??null):(remote.del?.[name]?.[id]??null);
        if(kind==='data'){if(node&&await applyOne(name,id,node,false))ch=true;}else if(node&&await applyOne(name,id,node,true))ch=true;return;}
      if(v&&typeof v==='object')for(const [k,x] of Object.entries(v))await walk([...ps,k],x);};
    await walk(ps,v);
  }
  if(ch)scheduleRefresh();
}

/* atualiza a tela sem atrapalhar quem está digitando */
export function onRemoteChange(fn){refreshFn=fn;}
const typing=()=>{const a=document.activeElement;return a&&(a.matches?.('input,textarea,select,[contenteditable="true"]'))&&a.closest('#main,#modal');};
function scheduleRefresh(){clearTimeout(refreshT);refreshT=setTimeout(async()=>{if(typing()){pendingRefresh=true;return;}pendingRefresh=false;if(refreshFn)await refreshFn();},500);}

async function connect(){
  const tk=await AUTH.token();if(!tk){CLOUD.set('off');return;}
  if(es)es.close();ready=false;CLOUD.set('connecting');
  es=new EventSource(`${ROOT}/mund.json?auth=${encodeURIComponent(tk)}`);
  let chain=Promise.resolve();
  const h=e=>{let m;try{m=JSON.parse(e.data);}catch{return;}chain=chain.then(()=>onEvent(e.type,m)).catch(()=>{});};
  es.addEventListener('put',h);es.addEventListener('patch',h);
  es.addEventListener('auth_revoked',()=>{es.close();AUTH.tok=null;setTimeout(connect,500);});
  es.addEventListener('cancel',()=>{es.close();CLOUD.set('error');});
  es.onerror=()=>{if(es.readyState===2){CLOUD.set('offline');setTimeout(connect,5000);}};
}
export async function startCloud(){
  document.addEventListener('focusout',()=>{if(pendingRefresh)setTimeout(()=>{if(!typing()&&pendingRefresh)scheduleRefresh();},300);});
  addEventListener('online',()=>{if(CLOUD.state==='offline')connect();});if(await AUTH.token())connect();else CLOUD.set('off');}
export function cloudReady(){return ready;}
/* depois de importar um backup que SUBSTITUI tudo: a nuvem passa a ser cópia exata deste aparelho */
export async function replaceCloudWithLocal(){
  if(!(await AUTH.token()))return;
  const data={};for(const n of SYNC){data[n]={};for(const v of await getAll(n)){const id=keyOf(n,v);if(id&&safe(id))data[n][id]=pack(v);}}
  saveTombs({});queue={};await fbPut('mund',{data,del:{}});
}

/* ---- botão da nuvem no cabeçalho ---- */
const LABEL={off:'☁ Entrar',connecting:'☁ Conectando…',ok:'☁ Sincronizado',saving:'☁ Salvando…',offline:'☁ Sem internet',error:'☁ Erro ao sincronizar'};
function paintBtn(){const b=$('#cloudbtn');if(!b)return;b.textContent=LABEL[CLOUD.state]||'☁';b.dataset.st=CLOUD.state;
  b.title=CLOUD.state==='off'?'Entre com a conta do Mestre para usar o Mundário em qualquer aparelho e publicar para os jogadores':'Conta do Mestre conectada. Clique para opções.';}
export function mountCloudButton(){
  const anchor=$('#themebtn');if(!anchor||$('#cloudbtn'))return;
  const b=document.createElement('button');b.className='btn ghost cloudbtn';b.id='cloudbtn';anchor.parentNode.insertBefore(b,anchor);paintBtn();
  b.addEventListener('click',()=>CLOUD.state==='off'?loginModal():accountModal());
}
function loginModal(){
  modal(`<h3>☁ Conta do Mestre</h3><p class="muted" style="font-size:13px">A mesma conta do Firebase da Pokédex e do Grimório. Com ela o Mundário fica igual no PC e no celular, e você publica o mundo para os jogadores.</p>
   <form id="lgf"><div class="field"><label>E-mail</label><input id="lge" type="email" autocomplete="username" required></div>
   <div class="field"><label>Senha</label><input id="lgp" type="password" autocomplete="current-password" required></div>
   <p class="muted" id="lgerr" role="alert" style="min-height:1.2em;font-size:13px"></p>
   <div class="rowend"><button type="button" class="btn ghost" id="mc">Cancelar</button><button class="btn primary">Entrar</button></div></form>`);
  $('#lge').focus();$('#mc').addEventListener('click',closeModal);
  $('#lgf').addEventListener('submit',async e=>{e.preventDefault();$('#lgerr').textContent='Conectando…';
    try{await AUTH.signIn($('#lge').value.trim(),$('#lgp').value);closeModal();toast('Conta conectada. Sincronizando…');connect();}
    catch(err){$('#lgerr').textContent=/INVALID|PASSWORD|EMAIL|USER/.test(err.message)?'E-mail ou senha errados.':'Não deu para conectar. Confira a internet.';}});
}
function accountModal(){
  modal(`<h3>☁ Sincronização</h3><p>Situação: <b>${esc(LABEL[CLOUD.state]||'')}</b></p>
   <p class="muted" style="font-size:13px">Tudo o que você grava aqui vai para a nuvem em segundos e chega nos outros aparelhos onde você entrou. O histórico de versões das cenas e fichas fica só neste aparelho.</p>
   <div class="rowend"><button class="btn danger" id="lgout">Sair da conta</button><span class="grow"></span><button class="btn primary" id="mc">Fechar</button></div>`);
  $('#mc').addEventListener('click',closeModal);
  $('#lgout').addEventListener('click',()=>{AUTH.signOut();if(es)es.close();es=null;ready=false;CLOUD.set('off');closeModal();toast('Conta desconectada. Os dados continuam neste aparelho.');});
}
