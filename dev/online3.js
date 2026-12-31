// l'amico chiude il telefono a metà: la partita deve andare avanti col bot e finire
const {chromium}=require('playwright');const URL_=process.argv[2];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const mk=async()=>{const c=await b.newContext({viewport:{width:390,height:760},serviceWorkers:'block'});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.addInitScript(()=>{const st=window.setTimeout;window.setTimeout=(f,ms,...a)=>st(f,ms>9000?ms:(ms||0)/12,...a);});return p;};
const A=await mk(),B=await mk();await A.goto(URL_);await A.click('[data-v="tab:amici"]');await A.fill('#onName','Karim');await A.click('[data-v="on:new"]');await A.click('[data-v="lampo"]');await A.waitForSelector('.oncode');const code=(await A.textContent('.oncode')).trim();
await B.goto(URL_+'?t='+code);await B.fill('#onName','Amico');await B.click('[data-v="on:join"]');await B.waitForSelector('#onRoom');await A.waitForFunction(()=>/Amico/.test(document.getElementById('modal').innerText));await A.click('[data-r="start"]');
const step=async p=>{const s=await p.evaluate(()=>({h:G&&G.handIdx,m:document.getElementById('modal').hidden?'':document.getElementById('modal').innerText,pan:!document.getElementById('panel').hidden&&!!document.getElementById('panel').onclick,t:document.getElementById('panel').hidden?'':document.getElementById('panel').innerText})).catch(()=>null);if(!s)return s;
  if(s.pan){const c=await p.$('#panel [data-v="n"], #panel .suits [data-v]');if(c)await c.click().catch(()=>{});}else await p.evaluate(()=>{const c=document.querySelector('#hand .card.ok');if(c)c.click();const g=document.querySelector('#modal:not([hidden]) [data-v="go"]');if(g&&/Prossima/.test(g.textContent))g.click();});return s;};
let gone=0,seen='',t0=Date.now(),fin='';
while(Date.now()-t0<300000){const a=await step(A);if(a&&/Partita online finita/i.test(a.m)){fin=a.m.replace(/\n+/g,' | ').slice(0,120);break;}if(a&&/allontanato/.test(a.t)&&!seen){seen=a.t.replace(/\n+/g,' ')+' dopo '+Math.round((Date.now()-gone)/1000)+'s';}
  if(!gone){const s=await step(B);if(s&&s.h>=1){gone=Date.now();await B.close();}}await A.waitForTimeout(25);}
console.log('avviso:',seen,'\nfine:',fin,'\nerrori',JSON.stringify(A.errs));await b.close();})().catch(e=>console.log('KO',e.message.slice(0,300)));
