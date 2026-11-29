import { $ } from '../util.js';


/* ============ sons ambientes — sintetizados com Web Audio, sem nenhum arquivo ============ */
export const AMB={ctx:null,master:null,bus:null,nodes:[],timers:[],cur:null,vol:0.5,bufs:{}};
export function ambCtx(){if(!AMB.ctx){AMB.ctx=new(window.AudioContext||window.webkitAudioContext)();AMB.master=AMB.ctx.createGain();AMB.master.gain.value=AMB.vol;AMB.master.connect(AMB.ctx.destination);}return AMB.ctx;}
export function noiseBuf(ctx,kind){
  if(AMB.bufs[kind])return AMB.bufs[kind];
  const len=ctx.sampleRate*4,b=ctx.createBuffer(1,len,ctx.sampleRate),d=b.getChannelData(0);
  if(kind==='white'){for(let i=0;i<len;i++)d[i]=Math.random()*2-1;}
  else if(kind==='brown'){let l=0;for(let i=0;i<len;i++){l=(l+0.02*(Math.random()*2-1))/1.02;d[i]=l*3.5;}}
  else{let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;b0=.99886*b0+w*.0555179;b1=.99332*b1+w*.0750759;b2=.969*b2+w*.153852;b3=.8665*b3+w*.3104856;b4=.55*b4+w*.5329522;b5=-.7616*b5-w*.016898;d[i]=(b0+b1+b2+b3+b4+b5+b6+w*.5362)*.11;b6=w*.115926;}}
  return AMB.bufs[kind]=b;
}
export function loopSrc(ctx,buf){const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;s.start(0,Math.random()*3);AMB.nodes.push(s);return s;}
export function filt(ctx,type,freq,q){const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;if(q)f.Q.value=q;return f;}
export function gainN(ctx,v){const g=ctx.createGain();g.gain.value=v;return g;}
export function chain(...n){for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1]);return n[n.length-1];}
export function lfo(ctx,freq,depth,param){const o=ctx.createOscillator();o.frequency.value=freq;const g=gainN(ctx,depth);o.connect(g);g.connect(param);o.start();AMB.nodes.push(o);}
export function every(fn,min,max){const h={t:0};const tick=()=>{fn();h.t=setTimeout(tick,min+Math.random()*(max-min));};h.t=setTimeout(tick,min);AMB.timers.push(h);}
export function burst(ctx,out,{freq,type='bandpass',q=1,peak,len}){const t=ctx.currentTime,b=ctx.createBufferSource();b.buffer=noiseBuf(ctx,'white');
  const f=filt(ctx,type,freq,q),e=ctx.createGain();e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(peak,t+0.004);e.gain.exponentialRampToValueAtTime(0.0001,t+len);
  chain(b,f,e,out);b.start(t,Math.random()*3.5);b.stop(t+len+0.02);}
export const SOUNDS={
  chuva:{label:'🌧️ Chuva',build(ctx,out){
    chain(loopSrc(ctx,noiseBuf(ctx,'pink')),filt(ctx,'highpass',450),filt(ctx,'lowpass',6500),gainN(ctx,0.9),out);
    chain(loopSrc(ctx,noiseBuf(ctx,'brown')),filt(ctx,'lowpass',300),gainN(ctx,0.35),out);
    every(()=>burst(ctx,out,{freq:1800+Math.random()*3500,q:6,peak:0.05+Math.random()*0.18,len:0.04+Math.random()*0.05}),12,90);}},
  vento:{label:'🌬️ Vento',build(ctx,out){
    const lp=filt(ctx,'lowpass',520,7),g=gainN(ctx,0.38);
    chain(loopSrc(ctx,noiseBuf(ctx,'white')),lp,g,out);lfo(ctx,0.06,330,lp.frequency);lfo(ctx,0.1,0.2,g.gain);
    const lp2=filt(ctx,'bandpass',900,12),g2=gainN(ctx,0.12);chain(loopSrc(ctx,noiseBuf(ctx,'pink')),lp2,g2,out);lfo(ctx,0.045,500,lp2.frequency);}},
  lareira:{label:'🔥 Lareira',build(ctx,out){
    chain(loopSrc(ctx,noiseBuf(ctx,'brown')),filt(ctx,'lowpass',650),gainN(ctx,0.85),out);
    every(()=>burst(ctx,out,{freq:1300+Math.random()*2800,type:'highpass',peak:0.12+Math.random()*0.5,len:0.012+Math.random()*0.035}),50,650);
    every(()=>burst(ctx,out,{freq:420+Math.random()*300,q:3,peak:0.25,len:0.09}),900,3200);}},
  mar:{label:'🌊 Mar',build(ctx,out){
    const lp=filt(ctx,'lowpass',850),g=gainN(ctx,0.5);
    chain(loopSrc(ctx,noiseBuf(ctx,'pink')),lp,g,out);lfo(ctx,0.083,0.42,g.gain);lfo(ctx,0.083,420,lp.frequency);
    chain(loopSrc(ctx,noiseBuf(ctx,'brown')),filt(ctx,'lowpass',180),gainN(ctx,0.4),out);}},
};
export function ambStop(){
  AMB.timers.forEach(h=>clearTimeout(h.t));AMB.timers=[];
  AMB.nodes.forEach(n=>{try{n.stop();}catch(e){}try{n.disconnect();}catch(e){}});AMB.nodes=[];
  if(AMB.bus){try{AMB.bus.disconnect();}catch(e){}AMB.bus=null;}AMB.cur=null;
}
export function ambPlay(key){
  ambStop();
  if(key&&SOUNDS[key]){const ctx=ambCtx();ctx.resume();AMB.bus=gainN(ctx,1);AMB.bus.connect(AMB.master);SOUNDS[key].build(ctx,AMB.bus);AMB.cur=key;}
  const b=$('#ambbtn');if(b)b.textContent='🎧'+(AMB.cur?' '+SOUNDS[AMB.cur].label.split(' ')[0]:'');
}
export function ambVol(v){AMB.vol=v;if(AMB.master)AMB.master.gain.value=v;}
export function bindAmbPanel(el){
  el.innerHTML=Object.entries(SOUNDS).map(([k,v])=>`<button data-amb="${k}" class="${AMB.cur===k?'on':''}">${v.label}</button>`).join('')
    +`<button data-amb="">⏹ Silêncio</button><div style="padding:8px 10px 4px"><input type="range" min="0" max="1" step="0.05" value="${AMB.vol}" data-ambvol style="width:100%;padding:0"><div class="muted" style="font-size:11px;margin-top:4px">volume · gerado na hora, sem arquivos</div></div>`;
  el.onclick=e=>{const b=e.target.closest('[data-amb]');if(!b)return;e.stopPropagation();ambPlay(b.dataset.amb);el.querySelectorAll('[data-amb]').forEach(x=>x.classList.toggle('on',!!x.dataset.amb&&x.dataset.amb===AMB.cur));};
  el.oninput=e=>{if('ambvol' in e.target.dataset)ambVol(+e.target.value);};
}
