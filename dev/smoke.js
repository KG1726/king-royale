const {chromium}=require('playwright');
var covered=0;
(async()=>{
  const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
  for(const mode of process.argv.slice(3)){
    const p=await b.newPage({viewport:{width:390,height:760}});
    const errs=[];p.on('pageerror',e=>errs.push(e.message));
    await p.addInitScript(()=>{const st=window.setTimeout;window.setTimeout=(f,ms)=>st(f,(ms||0)/30);});
    await p.goto('file://'+process.argv[2]);
    if(mode==='tour'){await p.click('[data-v="tab:gara"]');}
    if(mode==='tut'){await p.click('[data-v="tut"]');}
    else{if(mode==='c'||mode==='2')await p.click('#modal [data-v="dk"]');await p.click('#modal [data-v="'+mode+'"]');}
    const t0=Date.now();let fin='',finals=0,dec=false;
    while(Date.now()-t0<240000&&!errs.length){
      const st=await p.evaluate(()=>({h:G.handIdx,tr:G.trick?G.trick.length:0,ok:document.querySelectorAll('#hand .card.ok').length,txt:document.getElementById('modal').hidden?'':document.getElementById('modal').innerText}));
      if(/King Points/.test(st.txt)&&/ELO/.test(st.txt)&&!/Profilo/.test(st.txt.slice(0,20))){fin=st.txt.replace(/\n+/g,' | ').slice(0,520);finals++;if(mode!=='tour'||!/Gioca la finale/i.test(st.txt)||finals>3)break;}
      if(!dec&&st.h===1&&st.ok&&st.tr===1){dec=true;await p.evaluate(()=>decreto());continue;}
      const btn=await p.$('#modal:not([hidden]) .card[data-v], #modal:not([hidden]) [data-v="next"], #modal:not([hidden]) [data-v="go"], #panel:not([hidden]) [data-v="bet"], #panel:not([hidden]) [data-v="go"], #panel:not([hidden]) [data-v="sell"], #panel:not([hidden]) .nums [data-v="1"], #panel:not([hidden]) [data-v="y"], #panel:not([hidden]) .picks [data-v], #panel:not([hidden]) .suits [data-v]');
      if(btn){await btn.click().catch(()=>{});continue;}
      const pt=await p.evaluate(()=>{const c=document.querySelector('#hand .card.ok');if(!c)return null;const r=c.getBoundingClientRect();for(let y=r.top+6;y<r.bottom;y+=8)for(let x=r.left+3;x<r.right;x+=4){const e=document.elementFromPoint(x,y);if(e&&(e===c||c.contains(e)))return{x,y};}return 'covered';});
      if(pt==='covered'){covered=(typeof covered==='undefined'?0:covered)+1;await p.evaluate(()=>document.querySelector('#hand .card.ok').click());continue;}
      if(pt){await p.mouse.click(pt.x,pt.y);continue;}
      await p.waitForTimeout(12);
    }
    console.log('MODE',mode,'covered',covered,'errors',JSON.stringify(errs),'\n  final:',fin||'(not reached) '+JSON.stringify(await p.evaluate(()=>({h:G.handIdx,c:G.contract,modal:document.getElementById('modal').innerText.slice(0,80)}))));
    if(mode==='l')await p.screenshot({path:'/tmp/fin.png'});
    await p.close();
  }
  await b.close();
})();
