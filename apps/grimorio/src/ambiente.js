// Som ambiente gerado no navegador: chuva fina e vela crepitando. Mais o sino da revelação.
let ac=null,nodes=null,on=false;
const A=()=>{if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ac=new C()}if(ac.state==='suspended')ac.resume();return ac};
function start(){const a=A();if(!a||nodes)return;const len=a.sampleRate*4,buf=a.createBuffer(1,len,a.sampleRate),d=buf.getChannelData(0);let b0=0,b1=0,b2=0;
 for(let i=0;i<len;i++){const w=Math.random()*2-1;b0=.99765*b0+w*.099;b1=.963*b1+w*.2965;b2=.57*b2+w*1.0526;d[i]=(b0+b1+b2+w*.1848)*.12}
 const src=a.createBufferSource();src.buffer=buf;src.loop=true;const lp=a.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1800;const hp=a.createBiquadFilter();hp.type='highpass';hp.frequency.value=300;
 const g=a.createGain();g.gain.value=0;g.gain.linearRampToValueAtTime(.35,a.currentTime+2);src.connect(hp).connect(lp).connect(g).connect(a.destination);src.start();
 const crack=()=>{if(!nodes)return;const n=a.createBuffer(1,a.sampleRate*.03,a.sampleRate),c=n.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=(Math.random()*2-1)*Math.pow(1-i/c.length,3);
  const s=a.createBufferSource(),cg=a.createGain(),bp=a.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1200+Math.random()*2500;cg.gain.value=.05+Math.random()*.12;s.buffer=n;s.connect(bp).connect(cg).connect(a.destination);s.start();nodes.t=setTimeout(crack,60+Math.random()*700)};
 nodes={src,g,t:0};crack()}
function stop(){if(!nodes)return;const a=ac;nodes.g.gain.linearRampToValueAtTime(0,a.currentTime+.8);const n=nodes;nodes=null;clearTimeout(n.t);setTimeout(()=>{try{n.src.stop()}catch(e){}},900)}
export const AMB={get on(){return on},toggle(){on=!on;on?start():stop();return on},
 chime(){const a=A();if(!a)return;[784,1175,1568].forEach((f,i)=>{const o=a.createOscillator(),g=a.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,a.currentTime+i*.12);g.gain.exponentialRampToValueAtTime(.12,a.currentTime+i*.12+.02);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+i*.12+1.6);o.connect(g).connect(a.destination);o.start(a.currentTime+i*.12);o.stop(a.currentTime+i*.12+1.7)})}};
