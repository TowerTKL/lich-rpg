

/* ============ util ============ */
export const uid=()=>crypto.randomUUID?crypto.randomUUID():'id-'+Date.now()+'-'+Math.random().toString(36).slice(2);
export const now=()=>Date.now();
export const esc=s=>(s==null?'':String(s)).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const $=sel=>document.querySelector(sel);
export const debounce=(fn,ms)=>{let t;return(...a)=>{clearTimeout(t);t=setTimeout(()=>fn(...a),ms);};};
export function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('show'),1800);}
export function fmtDate(ts){if(!ts)return'';const d=new Date(ts);return d.toLocaleDateString('pt-BR')+' '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});}
export function modal(html){const bg=$('#modalbg');$('#modal').className='modal';$('#modal').innerHTML=html;bg.classList.add('open');return bg;}
export function closeModal(){$('#modalbg').classList.remove('open');}
/* reduz uma imagem (arquivo ou blob) para no máximo `max` px, em webp: retratos leves que cabem na nuvem */
export function shrinkImage(file,max=420,q=.82){return new Promise((res,rej)=>{const url=URL.createObjectURL(file);const im=new Image();
  im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);let d=c.toDataURL('image/webp',q);if(!d.startsWith('data:image/webp'))d=c.toDataURL('image/jpeg',q);res(d);};
  im.onerror=()=>{URL.revokeObjectURL(url);rej(new Error('imagem inválida'));};im.src=url;});}
