// Sons 8-bit gerados no navegador (nenhum arquivo de áudio).
let ac=null,on=true,gv=.8;
try{on=localStorage.getItem('dexSom')!=='0';const v=localStorage.getItem('dexSomVol');if(v!=null)gv=Math.max(0,Math.min(1,+v))}catch(e){}
const ctx=()=>{if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;ac=new A()}if(ac.state==='suspended')ac.resume();return ac};
addEventListener('pointerdown',()=>{if(on)ctx()},{once:true});

function tone(f,t0,d,{type='square',vol=.08,to=null}={}){const a=ctx();if(!a||!on)return;const o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,a.currentTime+t0);
 if(to)o.frequency.linearRampToValueAtTime(to,a.currentTime+t0+d);g.gain.setValueAtTime(Math.max(.0002,vol*gv*1.25),a.currentTime+t0);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+t0+d);
 o.connect(g).connect(a.destination);o.start(a.currentTime+t0);o.stop(a.currentTime+t0+d+.02)}
function noise(t0,d,vol=.05){const a=ctx();if(!a||!on)return;const b=a.createBuffer(1,a.sampleRate*d,a.sampleRate),c=b.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=(Math.random()*2-1)*(1-i/c.length);
 const s=a.createBufferSource(),g=a.createGain();g.gain.value=vol*gv*1.25;s.buffer=b;s.connect(g).connect(a.destination);s.start(a.currentTime+t0)}

export const SFX={
 get on(){return on},
 set(v){on=!!v;try{localStorage.setItem('dexSom',on?'1':'0')}catch(e){}if(on){ctx();SFX.bip()}},
 get vol(){return gv},
 setVol(v){gv=Math.max(0,Math.min(1,+v));try{localStorage.setItem('dexSomVol',gv)}catch(e){}},
 bip(){tone(1320,0,.05,{vol:.05})},
 // "Grito" inventado a partir do número do Pokémon: cada espécie soa diferente, sempre igual.
 cry(n){let s=n*9301+49297;const rnd=()=>(s=(s*9301+49297)%233280)/233280;const base=180+rnd()*520;
  for(let i=0;i<4;i++){const f=base*(.7+rnd()*.9);tone(f,i*.09,.12,{to:f*(.6+rnd()*.9),vol:.07})}noise(.05,.25,.02)},
 throw(){tone(500,0,.25,{to:1400,type:'triangle',vol:.06})},
 shake(){tone(220,0,.06,{vol:.08});tone(180,.07,.05,{vol:.06})},
 caught(){[523,659,784,1047].forEach((f,i)=>tone(f,.05+i*.11,.14,{vol:.07}));tone(1047,.5,.35,{vol:.06})},
 escape(){tone(400,0,.15,{to:900,vol:.06});noise(.05,.2,.03)},
 flee(){tone(700,0,.35,{to:180,type:'sawtooth',vol:.05})},
 hit(){noise(0,.18,.09);tone(140,0,.12,{vol:.06,to:70})},
 hitBig(){noise(0,.3,.12);tone(220,0,.08,{vol:.08});tone(110,.06,.2,{vol:.08,to:50})},
 miss(){tone(600,0,.12,{type:'triangle',vol:.05,to:300})},
 faint(){tone(500,0,.7,{vol:.07,to:60})},
 ballOut(){tone(900,0,.05,{vol:.05});noise(.05,.15,.05)},
 win(){[523,523,523,659,587,523,784].forEach((f,i)=>tone(f,i*.13,.12,{vol:.06}))},
 lose(){[392,349,330,262].forEach((f,i)=>tone(f,i*.22,.2,{type:'triangle',vol:.06}))},
 shine(){[1568,2093,2637,2093,2637,3136].forEach((f,i)=>tone(f,i*.07,.09,{type:'triangle',vol:.045}))},
 centro(){[523,659,784,1047,784,1047,1319].forEach((f,i)=>tone(f,i*.16,.15,{type:'triangle',vol:.06}));tone(1568,1.15,.5,{type:'triangle',vol:.05})},
 local(){[392,523,659,784,659,784,1047].forEach((f,i)=>tone(f,i*.13,.14,{type:'square',vol:.04}))},
 ping(){tone(1760,0,.08,{type:'triangle',vol:.05})},
 menu(){tone(1800,0,.03,{vol:.035})},
 heal(){[784,988,1175,988,1175,1568].forEach((f,i)=>tone(f,i*.12,.12,{type:'triangle',vol:.06}))},
 badge(){[659,784,988,1319].forEach((f,i)=>tone(f,i*.09,.12,{vol:.06}))},
 trade(){[392,523,659,523,784].forEach((f,i)=>tone(f,i*.1,.12,{type:'triangle',vol:.06}))}
};
