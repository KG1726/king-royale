// due telefoni veri (due browser separati) giocano una partita online completa
const {chromium}=require('playwright');const URL_=process.argv[2],mode=process.argv[3]||'lampo',SPEED=+(process.argv[4]||12);
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const mk=async n=>{const c=await b.newContext({viewport:{width:390,height:760},deviceScaleFactor:1.5,serviceWorkers:'block'});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>{if(m.type()==='error')p.errs.push('console: '+m.text().slice(0,160));});
  await p.addInitScript(S=>{const st=window.setTimeout;window.setTimeout=(f,ms,...a)=>st(f,ms>9000?ms:(ms||0)/S,...a);},SPEED);p.nm=n;return p;};
const A=await mk('Karim'),B=await mk('Amico');
await A.goto(URL_);await A.click('[data-v="tab:amici"]');await A.fill('#onName','Karim');await A.waitForTimeout(200);await A.screenshot({path:'/tmp/o0.png'});
await A.click('[data-v="on:new"]');await A.click('[data-v="'+mode+'"]');await A.waitForSelector('.oncode',{timeout:20000});const code=(await A.textContent('.oncode')).trim();
await B.goto(URL_+'?t='+code);await B.waitForSelector('#onCode');console.log('codice',code,'precompilato',await B.inputValue('#onCode'));await B.fill('#onName','Amico');await B.click('[data-v="on:join"]');await B.waitForSelector('#onRoom',{timeout:20000});
await A.waitForFunction(()=>/Amico/.test(document.getElementById('modal').innerText),null,{timeout:12000});console.log('Karim vede arrivare Amico');await A.screenshot({path:'/tmp/o1.png'});
await A.click('[data-r="start"]');
const t0=Date.now();let shot=0,fin=[null,null],reload=false,kinds={};
while(Date.now()-t0<330000&&(!fin[0]||!fin[1])){
  for(const [i,p] of [A,B].entries()){ if(fin[i])continue;
    const s=await p.evaluate(()=>({h:G&&G.handIdx,ok:document.querySelectorAll('#hand .card.ok').length,tr:G&&G.trick?G.trick.length:0,m:document.getElementById('modal').hidden?'':document.getElementById('modal').innerText,pan:!document.getElementById('panel').hidden&&!!document.getElementById('panel').onclick})).catch(()=>null);if(!s)continue;
    if(/Partita online finita/i.test(s.m)){fin[i]=s.m.replace(/\n+/g,' | ').slice(0,170);await p.screenshot({path:'/tmp/o4.png'});continue;}
    // a metà partita l'amico ricarica la pagina e rientra
    if(i===1&&!reload&&s.h===2&&s.ok){reload=true;await p.reload();await p.waitForTimeout(400);await p.click('[data-v="tab:amici"]').catch(()=>{});await p.click('#onBack button',{timeout:15000});console.log('Amico ha ricaricato ed è rientrato');continue;}
    if(s.pan){const c=await p.$('#panel [data-v="n"], #panel .picks [data-v], #panel .suits [data-v]');if(c){if(shot===1){shot=2;await p.screenshot({path:'/tmp/o3.png'});}await c.click().catch(()=>{});continue;}}
    if(s.ok){if(shot===0&&s.tr>=2){shot=1;await p.screenshot({path:'/tmp/o2.png'});}await p.evaluate(()=>{const c=document.querySelector('#hand .card.ok');if(c)c.click();});}
    else if(/Prossima mano/.test(s.m))await p.click('#modal [data-v="go"]').catch(()=>{});
  }
  await A.waitForTimeout(25);}
console.log('fine A:',fin[0],'\nfine B:',fin[1],'\nsecondi',Math.round((Date.now()-t0)/1000));
if(!fin[0])console.log('A bloccato',await A.evaluate(()=>JSON.stringify({h:G.handIdx,c:G.contract,st:document.getElementById('status').textContent,m:document.getElementById('modal').innerText.slice(0,100)})));
if(!fin[1])console.log('B bloccato',await B.evaluate(()=>JSON.stringify({h:G.handIdx,c:G.contract,st:document.getElementById('status').textContent,m:document.getElementById('modal').innerText.slice(0,100)})));
console.log('errori',JSON.stringify([...new Set([...A.errs,...B.errs])]));await b.close();})().catch(e=>{console.log('KO',e.message.slice(0,400));process.exit(1);});
