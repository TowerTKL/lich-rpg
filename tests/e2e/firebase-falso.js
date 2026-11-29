// Firebase de mentira para os testes: guarda o banco no localStorage da página e imita
// a API REST (GET/PUT/PATCH/DELETE) e o EventSource do Realtime Database.
// Segue as mesmas regras de escrita do database.rules.json: sem login, só dá para gravar
// equipe, trocas, golpe da batalha, apelidos e anotações dos jogadores.
export const FIREBASE_FALSO = `(()=>{const K='__fbmock';const ld=()=>{try{return JSON.parse(localStorage.getItem(K)||'null')}catch(e){return null}};const sv=s=>localStorage.setItem(K,JSON.stringify(s));
const get=(o,parts)=>parts.reduce((a,k)=>a&&typeof a=='object'?a[k]:undefined,o);
const setp=(o,parts,v)=>{if(!parts.length)return v;o=(o&&typeof o=='object')?{...o}:{};const[k,...r]=parts;const nv=setp(o[k],r,v);if(nv==null)delete o[k];else o[k]=nv;return Object.keys(o).length?o:null};
const subs=new Set();
const pathOf=u=>{const m=u.match(/firebaseio\\.com\\/(.*?)\\.json/);return m?m[1].split('/').filter(Boolean):null};
const notify=()=>subs.forEach(s=>s.push());
addEventListener('storage',e=>{if(e.key===K)notify()});
class ES{constructor(u){this.p=pathOf(u);this.l={};this.readyState=1;subs.add(this);setTimeout(()=>this.push(),30)}
 addEventListener(t,f){(this.l[t]=this.l[t]||[]).push(f)} push(){const d=get(ld(),this.p);const s=JSON.stringify(d??null);if(s===this.last)return;this.last=s;(this.l.put||[]).forEach(f=>f({type:'put',data:JSON.stringify({path:'/',data:d??null})}))} close(){subs.delete(this)}}
window.EventSource=ES;
const aberto=p=>(p[0]=='pkx'&&['eqp','trade','bcmd','nick'].includes(p[1]))||(p[0]=='lotm'&&p[1]=='notas');
const of=window.fetch;window.fetch=async(u,o={})=>{u=String(u);
 if(u.includes('identitytoolkit'))return new Response(JSON.stringify({idToken:'TOK',refreshToken:'RT',expiresIn:'3600',localId:'M'}),{status:200});
 if(u.includes('securetoken'))return new Response(JSON.stringify({id_token:'TOK',expires_in:'3600'}),{status:200});
 const p=pathOf(u);if(p){const m=(o.method||'GET');const auth=u.includes('auth=TOK');
  if(m=='GET'){if(p[0]=='mund'&&!auth)return new Response('{"error":"Permission denied"}',{status:401});const d=get(ld(),p);if(u.includes('shallow')&&d&&typeof d=='object')return new Response(JSON.stringify(Object.fromEntries(Object.keys(d).map(k=>[k,true]))));return new Response(JSON.stringify(d??null))}
  if(!auth&&!aberto(p))return new Response('{"error":"Permission denied"}',{status:401});
  if(m=='PATCH'){let st=ld();const b=JSON.parse(o.body);for(const k in b)st=setp(st,[...p,...k.split('/').filter(Boolean)],b[k]);sv(st);notify();return new Response(o.body)}
  if(p[0]=='pkxapp'||(p[0]=='pkx'&&p[1]=='app'))return new Response(o.body||'null');
  sv(setp(ld(),p,m=='DELETE'?null:JSON.parse(o.body)));notify();return new Response(o.body||'null')}
 return of(u,o)}})();`;
