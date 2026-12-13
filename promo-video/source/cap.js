const puppeteer=require('puppeteer-core');const fs=require('fs');const path=require('path');
const mode=process.argv[2];
(async()=>{
const b=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--allow-file-access-from-files']});
const p=await b.newPage();await p.setViewport({width:1920,height:1080,deviceScaleFactor:1});
p.on('console',m=>console.log('PAGE',m.text()));p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file:///'+path.resolve('video.html').replace(/\\/g,'/'),{waitUntil:'networkidle0'});
await p.evaluate(()=>window.ready);await p.evaluate(async()=>{for(let t=0;t<24;t+=0.2)seek(t);await document.fonts.ready;await new Promise(r=>setTimeout(r,1500));await document.fonts.ready;});
if(mode==='stills'){const ts=process.argv.slice(3).map(Number);fs.mkdirSync('stills',{recursive:true});
 for(const t of ts){await p.evaluate(t=>seek(t),t);await p.screenshot({path:`stills/t${t.toFixed(2)}.jpg`,type:'jpeg',quality:80});}}
else{fs.mkdirSync('frames',{recursive:true});const N=720;const A=+(process.argv[3]||0),B=+(process.argv[4]||N);
 for(let i=A;i<B;i++){await p.evaluate(t=>seek(t),i/30);await p.screenshot({path:`frames/f_${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:94});if(i%100==0)console.log('frame',i);}}
await b.close();})();
