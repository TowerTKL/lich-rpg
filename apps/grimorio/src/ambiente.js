// Som de página virando, gerado no navegador (nenhum arquivo de áudio).
// Um sopro de ruído filtrado que sobe e desce, mais o "estalo" seco do papel no fim.
let ac=null;
const A=()=>{if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ac=new C()}if(ac.state==='suspended')ac.resume();return ac};
function leaf(a,t0,vol){
 const dur=.42,len=Math.floor(a.sampleRate*dur),buf=a.createBuffer(1,len,a.sampleRate),d=buf.getChannelData(0);
 let last=0;for(let i=0;i<len;i++){const x=i/len;const env=Math.sin(Math.PI*Math.min(1,x*1.15))**1.6;const w=(Math.random()*2-1);last=last*.55+w*.45;d[i]=last*env*(.6+.4*Math.sin(x*38))}
 const s=a.createBufferSource();s.buffer=buf;
 const bp=a.createBiquadFilter();bp.type='bandpass';bp.Q.value=.7;bp.frequency.setValueAtTime(900,t0);bp.frequency.linearRampToValueAtTime(3200,t0+dur*.55);bp.frequency.linearRampToValueAtTime(1400,t0+dur);
 const hp=a.createBiquadFilter();hp.type='highpass';hp.frequency.value=380;
 const g=a.createGain();g.gain.value=.55*vol;s.connect(bp).connect(hp).connect(g).connect(a.destination);s.start(t0);
 // estalo do papel assentando
 const n=Math.floor(a.sampleRate*.045),cb=a.createBuffer(1,n,a.sampleRate),c=cb.getChannelData(0);for(let i=0;i<n;i++)c[i]=(Math.random()*2-1)*Math.pow(1-i/n,4);
 const cs=a.createBufferSource(),cf=a.createBiquadFilter(),cg=a.createGain();cs.buffer=cb;cf.type='bandpass';cf.frequency.value=2200;cg.gain.value=.22*vol;cs.connect(cf).connect(cg).connect(a.destination);cs.start(t0+dur*.86)}
export const AMB={
 // n folhas, uma atrás da outra (mesmo ritmo da animação: 0,16 s)
 page(n=1){const a=A();if(!a)return;try{for(let k=0;k<n;k++)leaf(a,a.currentTime+.02+k*.16,k?0.75:1)}catch(e){}},
 // papel desdobrando (revelação na mesa): duas folhas mais lentas
 unfold(){const a=A();if(!a)return;try{leaf(a,a.currentTime+.02,.9);leaf(a,a.currentTime+.3,.7)}catch(e){}}
};
