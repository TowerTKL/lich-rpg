// Firebase (mesmo projeto da Pokédex) — dados da campanha de Lord of Mysteries em /lotm.
const KEY='AIzaSyC4tdyVJ3Wsbh3ZIOkWMtvLOekrKyRZOXw';
const LS={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
export const FB={url:'https://pokedex-lich-default-rtdb.firebaseio.com/lotm',tok:null,exp:0,
 async signIn(email,password){const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});const j=await r.json();if(!r.ok)throw new Error((j.error&&j.error.message)||'erro');FB.tok=j.idToken;FB.exp=Date.now()+(+j.expiresIn-60)*1000;LS.set('dexFBrt',j.refreshToken);return true},
 async token(){if(FB.tok&&Date.now()<FB.exp)return FB.tok;const rt=LS.get('dexFBrt');if(!rt)return null;try{const r=await fetch('https://securetoken.googleapis.com/v1/token?key='+KEY,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(rt)});const j=await r.json();if(!r.ok){if(r.status==400)LS.set('dexFBrt',null);return null}FB.tok=j.id_token;FB.exp=Date.now()+(+j.expires_in-60)*1000;return FB.tok}catch(e){return null}},
 signOut(){FB.tok=null;FB.exp=0;LS.set('dexFBrt',null)},
 async write(path,val){const tk=await FB.token();if(!tk)throw new Error('sem login');const r=await fetch(FB.url+'/'+path+'.json?auth='+encodeURIComponent(tk),{method:val===null?'DELETE':'PUT',headers:{'Content-Type':'application/json'},body:val===null?undefined:JSON.stringify(val)});if(!r.ok)throw new Error('HTTP '+r.status)},
 stream(path,cb){let state=null,es=null,stop=false;const setAt=(o,parts,v)=>{if(!parts.length)return v;o=o&&typeof o=='object'?{...o}:{};const[k,...rest]=parts;const nv=setAt(o[k],rest,v);if(nv==null)delete o[k];else o[k]=nv;return o};
  const open=()=>{if(stop)return;es=new EventSource(FB.url+(path?'/'+path:'')+'.json');const h=e=>{try{const m=JSON.parse(e.data);const parts=m.path.split('/').filter(Boolean);if(e.type=='put')state=setAt(state,parts,m.data);else for(const k in m.data)state=setAt(state,[...parts,...k.split('/').filter(Boolean)],m.data[k]);cb(state)}catch(err){}};
   es.addEventListener('put',h);es.addEventListener('patch',h);es.onerror=()=>{if(es.readyState===2){setTimeout(open,4000)}}};
  open();return()=>{stop=true;es&&es.close()}}
};
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
