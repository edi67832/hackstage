const fs=require('fs');const SR=44100,D=24,N=SR*D;const Lc=new Float32Array(N),Rc=new Float32Array(N);
let seed=1;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647*2-1};
const add=(i,l,r)=>{if(i>=0&&i<N){Lc[i]+=l;Rc[i]+=r;}};
const BPM=150,beat=60/BPM;const f=n=>440*Math.pow(2,(n-69)/12);
const CUTS=[2.8,5.6,9.6,14,17.2,20.4];
// sidechain env
const duck=t=>{const ph=(t%beat)/beat;return 0.45+0.55*Math.min(1,ph*4)};
const musicOn=t=>t<23.52;
// kick
function kick(t0,g=1){const s=Math.floor(t0*SR);let ph=0;for(let i=0;i<SR*.35;i++){const t=i/SR;const fr=45+110*Math.exp(-t*28);ph+=2*Math.PI*fr/SR;const v=Math.sin(ph)*Math.exp(-t*7)*g*0.9+(i<200?rnd()*0.15*Math.exp(-i/40):0);add(s+i,v,v);}}
function clap(t0,g=1){const s=Math.floor(t0*SR);let lp=0;for(let i=0;i<SR*.22;i++){const t=i/SR;const n=rnd();lp+=0.35*(n-lp);const hp=n-lp;const env=Math.exp(-t*18)*(1+0.6*(t<.03?Math.sin(t*700):0));const v=hp*env*0.42*g;add(s+i,v*0.9,v);}}
function hat(t0,g=1,open=false){const s=Math.floor(t0*SR);let lp=0;const len=open?.18:.05;for(let i=0;i<SR*len;i++){const t=i/SR;const n=rnd();lp+=0.6*(n-lp);const v=(n-lp)*Math.exp(-t*(open?22:70))*0.16*g;add(s+i,v*0.8,v);}}
function whoosh(tc,g=1){const len=.9,s=Math.floor((tc-.6)*SR);let lp=0,lp2=0;for(let i=0;i<SR*len;i++){const t=i/SR;const x=t/len;const env=Math.pow(Math.sin(Math.PI*Math.min(1,x*1.3)),2)*(x<.77?1:Math.max(0,1-(x-.77)*5));const c=0.02+0.5*Math.pow(Math.min(1,x/0.67),2);const n=rnd();lp+=c*(n-lp);lp2+=c*(lp-lp2);const pan=Math.sin(x*Math.PI)*.6;const v=lp2*env*0.55*g;add(s+i,v*(1-pan*.5),v*(0.5+pan*.5));}}
function boom(t0,g=1){const s=Math.floor(t0*SR);let ph=0;for(let i=0;i<SR*1.4;i++){const t=i/SR;const fr=38+60*Math.exp(-t*8);ph+=2*Math.PI*fr/SR;const v=Math.sin(ph)*Math.exp(-t*2.6)*0.8*g;add(s+i,v,v);}}
function riser(t0,t1){const s=Math.floor(t0*SR),e=Math.floor(t1*SR);let lp=0;for(let i=s;i<e;i++){const x=(i-s)/(e-s);const n=rnd();lp+=(0.02+0.4*x*x)*(n-lp);const v=lp*x*x*0.35;add(i,v,v);}}
// drums
for(let b=0;b*beat<23.52;b++){const t=b*beat;
 const intro=t<2.8;
 kick(t,intro?0.8:1);
 if(!intro&&(b%2==1))clap(t,1);
 hat(t+beat/2,intro?0.6:1,(b%4==3)&&!intro);
 if(!intro){hat(t+beat/4,.45);hat(t+3*beat/4,.45);}
}
// extra kick fill before end
// bass + pad: chords per bar (2s): Am F C G
const prog=[[57,60,64],[53,57,60],[48,55,64],[55,59,62]];const bassN=[45,41,48,43];
let lpB=0,lpPL=0,lpPR=0;
for(let i=0;i<N;i++){const t=i/SR;if(!musicOn(t))continue;const bar=Math.floor(t/1.6)%4;const d=duck(t);
 const fadeIn=Math.min(1,t/1.0);
 // bass: 8th note pulses, saw lowpassed
 const st=(t%(beat/2))/(beat/2);const fb=f(bassN[bar])*(st<.5?1:2*0+1);const saw=2*((t*fb)%1)-1;const sq=Math.sign(Math.sin(2*Math.PI*fb*t*0.5));
 const benv=Math.exp(-st*3.5);lpB+=0.07*((saw*0.7+sq*0.3)-lpB);
 const bv=t>=2.8?lpB*benv*0.38*d:lpB*benv*0.18*d;
 // pad
 let pl=0,pr=0;for(const n of prog[bar]){const fr=f(n+12);pl+=2*((t*fr*1.003)%1)-1;pr+=2*((t*fr*0.997)%1)-1;}
 lpPL+=0.045*(pl-lpPL);lpPR+=0.045*(pr-lpPR);
 const pg=0.06*d*fadeIn;
 // pluck arpeggio on 16ths from S2 on
 let ar=0;if(t>=2.8){const s16=beat/4;const k=Math.floor(t/s16);const ph=(t%s16)/s16;const notes=prog[bar];const n=notes[k%3]+24+(k%8==7?12:0);ar=Math.sin(2*Math.PI*f(n)*t)*Math.exp(-ph*6)*0.07;}
 Lc[i]+=bv+lpPL*pg+ar*0.8;Rc[i]+=bv+lpPR*pg+ar;
}
CUTS.forEach(c=>whoosh(c,1));boom(0,1);boom(20.4,0.9);riser(18.8,20.36);
// final hit
kick(23.52,1.2);boom(23.52,1);clap(23.52,1.2);
// normalize & fade
let pk=0;for(let i=0;i<N;i++)pk=Math.max(pk,Math.abs(Lc[i]),Math.abs(Rc[i]));const g=0.89/pk;
const buf=Buffer.alloc(44+N*4);buf.write('RIFF',0);buf.writeUInt32LE(36+N*4,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(2,22);buf.writeUInt32LE(SR,24);buf.writeUInt32LE(SR*4,28);buf.writeUInt16LE(4,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(N*4,40);
for(let i=0;i<N;i++){const t=i/SR;const fo=t>23.9?Math.max(0,(24-t)/0.1):1;buf.writeInt16LE(Math.round(Math.max(-1,Math.min(1,Lc[i]*g*fo))*32767),44+i*4);buf.writeInt16LE(Math.round(Math.max(-1,Math.min(1,Rc[i]*g*fo))*32767),46+i*4);}
fs.writeFileSync('music.wav',buf);console.log('peak',pk);
