/* King Royale: partite online. Usa le funzioni di js/app.js per disegnare tavolo e mani.
   Le carte degli altri non arrivano mai a questo telefono: di loro si conosce solo quante ne hanno. */
const Online=(()=>{
  const URL_='https://dcznbcnvvzuhcmiuutqn.supabase.co',KEY='sb_publishable_l6JTLKbuYGaFgBhvy1dxkw_CDA-LPyb';
  const MODEN={lampo:'Partita Lampo',king:'King',doppio:'Doppio King Automatico',scelta:'Doppio King a Scelta Libera',super:'Super King'};
  let sb=null,uid=null,table=null,me=0,V=null,ver=0,Q=[],next=0,wake=null,ch=null,done=new Set(),live=false,recv=0,tk=null,poll=null,msg='';
  class Skip extends Error{}
  const esc=t=>String(t).replace(/[<>&"'`]/g,''),pr=n=>n+' '+(n===1?'presa':'prese');
  const r=p=>(p-me+4)%4,rot=a=>[0,1,2,3].map(i=>a[(i+me)%4]),card=id=>({s:id[0],r:+id.slice(1),id});
  const load=src=>new Promise((ok,ko)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>ko(new Error('Non riesco a collegarmi. Controlla la rete.'));document.head.appendChild(s);});
  async function connect(name){
    if(!sb){if(!window.supabase)await load('js/supabase.js');sb=window.supabase.createClient(URL_,KEY);}
    let {data:{session}}=await sb.auth.getSession();
    if(!session){if(name==null)return false;const x=await sb.auth.signInAnonymously({options:{data:{name}}});if(x.error)throw new Error('Accesso non riuscito. Riprova tra poco.');session=x.data.session;}
    uid=session.user.id;
    if(name){const x=await sb.from('profiles').update({name}).eq('id',uid);if(x.error)throw new Error('Nome non valido: da 2 a 20 lettere.');store.set('king-royale-nome',name);}
    return true;
  }
  async function call(b){
    const {data,error}=await sb.functions.invoke('gioco',{body:b,region:'eu-central-1'});
    if(!error)return data;
    let j={};try{j=await error.context.json();}catch(e){}
    const x=new Error(j.error||'Connessione persa. Riprovo…');x.stale=j.stale;x.net=!j.error;throw x;
  }
  /* ---- scheda Amici ---- */
  function tab(code){
    const nm=esc(store.get('king-royale-nome')||'');
    return `<div class="onl">${msg?`<p class="onmsg" role="alert">${msg}</p>`:''}<label>Il tuo nome<input id="onName" maxlength="20" autocomplete="nickname" value="${nm}" placeholder="Come ti vedono gli altri"></label>`+
      `<button class="btn" type="button" data-v="on:new">Crea un tavolo</button><div class="onjoin"><label>Codice del tavolo<input id="onCode" maxlength="5" autocapitalize="characters" autocomplete="off" value="${esc(code||pend||'')}" placeholder="Es. KNG23"></label><button class="btn ghost" type="button" data-v="on:join">Entra</button></div>`+
      `<div id="onBack"></div><p>I posti vuoti li prendono i bot. Per ora le partite online non danno King Points.</p></div>`;
  }
  let pend=(new URLSearchParams(location.search).get('t')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5);
  /* partita lasciata a metà: si può rientrare */
  async function offerBack(){
    const t=tok;try{if(!(await connect()))return;const {data}=await sb.from('tables').select('id,mode,status,updated_at').in('status',['playing','waiting']).order('updated_at',{ascending:false}).limit(1);
      const el=document.getElementById('onBack');if(t!==tok||!el||!data||!data.length||Date.now()-Date.parse(data[0].updated_at)>6*36e5)return;
      el.innerHTML=`<button class="btn ghost" type="button" data-v="on:back:${data[0].id}">Rientra al tavolo: ${MODEN[data[0].mode]}</button>`;}catch(e){}
  }
  const wait=(h,t)=>{const m=$('modal');m.className='';m.onclick=null;m.innerHTML=`<div class="sheet"><h2>${h}</h2><p>${t||'Un momento…'}</p></div>`;m.hidden=false;};
  async function go(v){
    const name=esc(($('onName')||{}).value||'').trim(),code=(($('onCode')||{}).value||'').toUpperCase().replace(/[^A-Z0-9]/g,'');msg='';
    try{
      if(v.startsWith('back:')){wait('Rientro al tavolo');if(!(await connect()))return home();table=v.slice(5);return await enter();}
      if(name.length<2){msg='Scrivi prima il tuo nome, almeno 2 lettere.';return home();}
      if(v==='join'&&code.length!==5){msg='Il codice ha 5 caratteri.';store.set('king-royale-nome',name);return home();}
      let mode='';
      if(v==='new'){mode=await askModal(`<div class="eyebrow">Crea un tavolo</div><h2>Modalità di gioco</h2>${[['lampo','7 mani'],['king','13 mani'],['scelta','26 mani'],['doppio','26 mani'],['super','52 mani']].map(x=>`<button class="btn ghost" type="button" data-v="${x[0]}">${MODEN[x[0]]}<small>${x[1]}</small></button>`).join('')}<button class="btn" type="button" data-v="no">Indietro</button>`);if(mode==='no')return home();}
      wait(v==='new'?'Preparo il tavolo':'Cerco il tavolo');await connect(name);
      const x=await call(v==='new'?{a:'create',mode}:{a:'join',code});table=x.table;pend='';if(location.search)history.replaceState(null,'',location.pathname);
      await enter();
    }catch(e){msg=esc(e.message);homeTab='amici';home();}
  }
  /* ---- sala d'attesa ---- */
  function watch(){
    unwatch();
    ch=sb.channel('t-'+table).on('postgres_changes',{event:'*',schema:'public',table:'views',filter:'user_id=eq.'+uid},p=>{if(p.new&&p.new.table_id===table)got(p.new.view,p.new.version);})
      .on('postgres_changes',{event:'*',schema:'public',table:'seats',filter:'table_id=eq.'+table},()=>sync()).subscribe();
    /* se il canale tace si ricontrolla comunque */
    poll=setInterval(()=>{if(Date.now()-recv>3500)sync();},4000);
  }
  function unwatch(){if(ch)sb.removeChannel(ch);ch=null;clearInterval(poll);clearTimeout(tk);}
  let lobby=null;
  async function enter(){tok++;live=false;V=null;ver=0;Q=[];done.clear();msg='';watch();await sync(true);}
  async function sync(first){
    recv=Date.now();const T=table;
    const {data:v,error}=await sb.from('views').select('version,view').eq('table_id',T).eq('user_id',uid).maybeSingle();
    if(T!==table)return;if(v)return got(v.view,v.version);if(error&&!first)return;
    const [{data:t},{data:s}]=await Promise.all([sb.from('tables').select('code,owner,mode,status').eq('id',T).maybeSingle(),sb.from('seats').select('seat,user_id,name').eq('table_id',T).order('seat')]);
    if(T!==table||live)return;
    if(!t){unwatch();table=null;msg='Il tavolo è stato chiuso.';homeTab='amici';return home();}
    if(t.status==='waiting')room(t,s||[]);
  }
  function room(t,s){
    const own=t.owner===uid,key=JSON.stringify([t,s]);if(lobby===key&&!$('modal').hidden&&$('onRoom'))return;lobby=key;
    const link=location.origin+location.pathname+'?t='+t.code,m=$('modal');m.className='';
    m.innerHTML=`<div class="sheet" id="onRoom"><div class="eyebrow">${MODEN[t.mode]}</div><h2>In attesa di giocatori</h2><p>Manda questo codice ai tuoi amici.</p><div class="oncode" aria-label="Codice ${t.code.split('').join(' ')}">${t.code}</div><button class="btn ghost" type="button" data-r="share">Condividi il link</button>`+
      `<div class="rank">${[0,1,2,3].map(i=>{const x=s.find(y=>y.seat===i);return `<div class="${x&&x.user_id===uid?'first':''}"><span class="k">${i+1}</span><span class="nm">${x?esc(x.name)+(x.user_id===uid?' (tu)':''):'Posto libero'}</span><span class="dt">${x?(x.user_id===t.owner?'capotavola':''):'bot'}</span></div>`;}).join('')}</div>`+
      (own?`<button class="btn" type="button" data-r="start">${s.length>1?'Inizia la partita':'Inizia da solo con i bot'}</button>`:'<p><b>Aspetta che chi ha creato il tavolo inizi la partita.</b></p>')+`<button class="btn ghost" type="button" data-r="leave">Lascia il tavolo</button><p id="onErr" role="alert"></p></div>`;
    m.hidden=false;
    m.onclick=async e=>{const b=e.target.closest('[data-r]');if(!b||b.disabled)return;const a=b.dataset.r;
      if(a==='share'){try{if(navigator.share)await navigator.share({title:'King Royale',text:'Giochiamo a King? Codice '+t.code,url:link});else{await navigator.clipboard.writeText(link);b.textContent='Link copiato';}}catch(x){if(x.name!=='AbortError')$('onErr').textContent=link;}return;}
      b.disabled=true;
      try{if(a==='start'){b.textContent='Do le carte…';const x=await call({a:'start',table});if(x.view)got(x.view,x.version);else sync();}
        else{const T=table;table=null;unwatch();lobby=null;await call({a:'leave',table:T});homeTab='amici';home();}}
      catch(x){b.disabled=false;const el=$('onErr');if(el)el.textContent=x.message;}};
  }
  /* ---- partita ---- */
  function got(view,version){
    if(!view||version<=ver)return;ver=version;V=view;recv=Date.now();lobby=null;
    const left=view.dl?Math.max(0,view.dl-view.now):0;clearTimeout(tk);
    if(view.dl)tk=setTimeout(()=>{call({a:'tick',table}).then(x=>{if(x.view)got(x.view,x.version);}).catch(()=>{});},left+1200+view.me*500);
    if(!live){me=view.me;if(view.done&&!view.ev.length)return;live=true;run();return;}
    const E=view.ev.filter(e=>e.k>=next);
    if(E.length&&(E[0].k>next||E.length>90))Q=[{t:'snap',k:view.n}];else Q.push(...E);
    next=view.n;
    if(pendRej&&asked&&(!view.need||view.need.id!==asked)){const f=pendRej;pendRej=null;f(new Skip());}
    if(wake){const w=wake;wake=null;w();}
  }
  let asked=0;
  function names(){[1,2,3].forEach(i=>{NAMES[i]=esc(V.names[(i+me)%4]);});}
  function snap(){
    const s=V.snap;names();
    G=Object.assign(newGame(s.mult),{online:true,mult:s.mult,seq:s.seq,choice:s.choice,own:s.own,handIdx:s.handIdx,scores:rot(s.scores),track:{},diff:'medium',decretoUsed:true,
      history:s.history.map(h=>({c:h.c,n:h.n,trump:h.trump,pts:rot(h.pts),tws:rot(h.tws),by:h.by<0?-1:r(h.by)})),chosenBy:s.chosenBy>=0?r(s.chosenBy):-1,picking:!s.known,contract:s.contract||'no_tricks',
      dealer:r(s.dealer),declarer:s.declarer==null?null:r(s.declarer),buyer:s.buyer==null?null:r(s.buyer),sold:s.sold,trump:s.trump,leader:r(s.leader),turn:r(s.turn),trick:s.trick.map(t=>({p:r(t.p),card:t.card})),
      taken:rot(s.taken),tricksWon:rot(s.tricksWon),trickNo:s.trickNo,broken:s.broken,lastWinners:s.lastWinners.map(r),played:s.played,board:s.board,domStarted:s.domStarted,domWinner:s.domWinner<0?-1:r(s.domWinner),over:s.over,
      hands:rot(s.cnt).map((n,i)=>i?Array(n).fill(0):s.hand.slice()),done:V.done});
    next=V.n;trickShown=0;$('trick').innerHTML='';$('panel').hidden=true;pick=null;renderAll();
  }
  const handNote=()=>{const i=inf(G.contract);return note(`<div class="eyebrow">Mano ${G.handIdx+1} di ${totalHands(G)} · ${G.chosenBy>=0?(G.chosenBy===0?'scelta da te':'scelta da '+NAMES[G.chosenBy]):'mazziere '+NAMES[G.dealer]}</div><h2>${i.name}</h2><div class="val">${i.val}</div><p>${i.desc}</p>`,2600);};
  async function show(e){
    const p=e.p==null?-1:r(e.p),N=NAMES[p],you=p===0;
    if(e.t==='snap')return snap();
    if(e.t==='deal'){
      if(e.again){const q=r(e.again.p);await note(`<div class="eyebrow">Carte da ridare</div><h2>${NAMES[q]} ${q===0?'passi':'passa'} le carte</h2><p>Si ridanno le carte.</p>`,1300);}
      const h=rot(e.hands);G.handIdx=e.i;G.dealer=r(e.dealer);G.chosenBy=e.by>=0?r(e.by):-1;
      G.hands=h.map((x,i)=>i?Array(x).fill(0):x.map(card));
      Object.assign(G,{trick:[],taken:[[],[],[],[]],tricksWon:[0,0,0,0],trickNo:1,broken:false,trump:null,played:{},lastWinners:[],over:false,buyer:null,sold:0,sovereign:false,board:e.board?JSON.parse(JSON.stringify(e.board)):{s:{},h:{},c:{},d:{}},domStarted:!!e.board,domWinner:-1,domLast:null,bets:null,auto:false,done:false,picking:!e.c});
      G.contract=e.c||'no_tricks';G.declarer=e.c==='decl'?G.dealer:null;G.leader=(G.dealer+1)%4;G.turn=r(e.turn);log=[];
      setStatus('');dealAnim=true;renderAll();SFX.deal();setTimeout(()=>{dealAnim=false;},1300);
      if(e.c&&!e.again)await handNote();else await sleep(700);
    }else if(e.t==='hand'){G.picking=false;G.chosenBy=p;G.contract=e.c;G.declarer=e.c==='decl'?G.dealer:null;G.turn=r(e.turn);renderAll();await handNote();}
    else if(e.t==='sell'){log=[`<span><b>${N}</b> ${you?'vendi':'vende'} ${pr(e.n)}</span>`];await auction(1100);}
    else if(e.t==='bid'){log.push(`<span><b>${N}</b> ${e.n?(you?'compri ':'compra ')+pr(e.n):you?'rifiuti':'rifiuta'}</span>`);await auction(900);}
    else if(e.t==='trump'){
      G.trump=e.s;G.buyer=e.buyer==null?null:r(e.buyer);G.sold=e.sold;G.leader=G.turn=p;renderAll();
      await note(`<div class="eyebrow">${N} ${you?'hai':'ha'} scelto</div><h2>Briscola ${SYM[e.s]} ${SNAME[e.s]}</h2>${G.buyer!=null?`<p>${N} ${you?'devi':'deve'} ${pr(G.sold)} a ${G.dealer===0?'te':NAMES[G.dealer]}.</p>`:''}`,G.buyer!=null?2200:1500);
    }else if(e.t==='card'){
      const c=card(e.c);if(!you)setStatus(N+' gioca…');
      await sleep(you?60:Q.length>25?180:480);
      const full=playCard(G,p,c);
      renderAll();SFX.card();if(G.contract==='domino'&&!you)setStatus(N+' cala '+cardName(c));
      if(!full&&G.contract==='domino')await sleep(250);
    }else if(e.t==='trick'){
      const w=r(e.w);setStatus(w===0?'La presa è tua':'Prende '+NAMES[w]);
      const wc=$('trick').querySelector('.t'+w+' .card');if(wc)wc.classList.add('win');await sleep(900);
      const el=$('trick'),v=[[0,130],[130,0],[0,-130],[-130,0]][w];el.style.setProperty('--wx',v[0]+'px');el.style.setProperty('--wy',v[1]+'px');el.classList.add('collect');SFX.take();await sleep(360);
      resolveTrick(G);setStatus('');renderAll();
    }else if(e.t==='pass'){setStatus(you?'Non hai carte giocabili: passi':N+' passa',you);G.turn=(p+1)%4;renderAll();await sleep(you?1000:600);}
    else if(e.t==='away'){V.away[e.p]=e.on;if(!you)await note(`<h2>${N} ${e.on?'si è allontanato':'è tornato'}</h2><p>${e.on?'Gioca il bot al suo posto finché non torna.':'Riprende le sue carte.'}</p>`,1300);}
    else if(e.t==='end'){
      const pts=rot(e.pts),nm=contractLabel();G.scores=rot(e.scores);G.history.push({c:G.contract,n:G.handIdx,pts,trump:G.trump,by:G.chosenBy,tws:G.tricksWon.slice()});G.handIdx++;G.done=true;
      setStatus('');renderAll();(pts[0]>0?SFX.good:pts[0]<0?SFX.bad:SFX.note)();
      if(G.handIdx<totalHands(G))await timed(`<div class="eyebrow">Fine mano ${G.handIdx} di ${totalHands(G)}</div><h2>${nm}</h2>${ranking(pts)}<button class="btn" type="button" data-v="go">Prossima mano</button>`,8000);
    }
  }
  let log=[];
  const auction=ms=>note(`<div class="eyebrow">Vendita della dichiarazione</div><div class="log">${log.join('')}</div>`,ms);
  /* riepilogo che si chiude da solo, così nessuno blocca il tavolo */
  function timed(html,ms){const t=tok,m=$('modal');return new Promise((ok,ko)=>{m.className='';m.innerHTML=`<div class="sheet">${html}</div>`;m.hidden=false;
    const end=()=>{clearTimeout(z);if(t!==tok)return ko(new Abort());m.hidden=true;m.onclick=null;ok();},z=setTimeout(end,ms);m.onclick=e=>{if(e.target.closest('[data-v]'))end();};});}
  async function prompt(N){
    const D=NAMES[G.dealer],yn=(a,b)=>`<div class="row"><button class="btn ghost" type="button" data-v="n">${a}</button><button class="btn" type="button" data-v="y">${b}</button></div>`;let v;
    if(N.kind==='card'){
      const L=legalMoves(G,0);setStatus(G.contract==='domino'?'Tocca a te: cala una carta':G.trick.length?'Tocca a te':'Tocca a te: apri la presa');SFX.turn();v=(await humanPick(L)).id;
    }else if(N.kind==='choose')v=await ask(`<div class="eyebrow">Sei il mazziere · mano ${G.handIdx+1} di ${totalHands(G)}</div><h2>Scegli la mano</h2><p>${G.own?`Ti restano ${N.left} mani, tutte tue.`:`Ti restano ${4-N.myCom} mani comuni e ${2-N.myDec} Dichiarazioni.`}</p><div class="picks">${N.opts.map(o=>`<button class="btn ${o==='decl'?(N.opts.length%2?'wide':''):'ghost'}" type="button" data-v="${o}">${INFO[o].name}<small>${INFO[o].val}${N.last.includes(o)&&NEGS.includes(o)?' · ultima':''}</small></button>`).join('')}</div>`);
    else if(N.kind==='weak')v=(await ask(`<div class="eyebrow">Dichiarazione</div><h2>Carte deboli</h2><p>Le tue carte sono molto deboli. Vuoi far ridare le carte?</p>${yn('Le tengo','Passo')}`))==='y';
    else if(N.kind==='monte')v=(await ask(`<div class="eyebrow">Mano sfortunata</div><h2>Mandare a monte?</h2><p>Hai troppe carte estreme. Puoi chiedere di ridare le carte.</p>${yn('Gioco questa','A monte')}`))==='y';
    else if(N.kind==='bid')v=(await ask(`<div class="eyebrow">Vendita della dichiarazione</div><div class="log">${log.join('')}</div><p>Compri ${pr(N.nx)}? A fine mano ne devi ${N.nx} a ${D}, da ${vals(G).decl} punti l'una. In cambio scegli la briscola e apri.</p>${yn('Rifiuto',N.first?'Accetto '+N.nx:'Rilancio a '+N.nx)}`))==='y';
    else if(N.kind==='trump'){
      v=await ask(`<div class="eyebrow">${N.sell?'Sei il mazziere':N.bought?'Hai comprato la dichiarazione':'Nessuno compra: dichiari tu'}</div><h2>Scegli la briscola</h2>${suitButtons()}${N.sell?'<button class="btn ghost" type="button" data-v="sell">Vendi la dichiarazione</button>':''}`);
      if(v==='sell')v=+(await ask(`<div class="eyebrow">Vendi la dichiarazione</div><h2>Quante prese vendi?</h2><p>Chi compra ti deve quelle prese a fine mano, da ${vals(G).decl} punti l'una.</p><div class="nums">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<button class="btn" type="button" data-v="${n}">${n}</button>`).join('')}</div>`));
    }
    return v;
  }
  async function send(b){
    for(let k=0;;k++){
      try{const x=await call(Object.assign({table},b));if(x&&x.view)got(x.view,x.version);return true;}
      catch(e){if(!e.net||k>5){await sync();if(e.stale||!e.net)return false;throw e;}setStatus(e.message,true);await sleep(900+k*600);}
    }
  }
  const signal=ms=>new Promise(ok=>{const z=setTimeout(()=>{wake=null;ok();},ms);wake=()=>{clearTimeout(z);ok();};});
  async function run(){
    tok++;pick=null;pendRej=null;restart=false;const t=tok;$('modal').hidden=true;$('modal').onclick=null;
    /* all'inizio si rivede la mano dal principio, altrimenti si entra dove si è arrivati */
    const fresh=V.ev.length&&V.ev[0].k===0&&V.snap.handIdx===0;
    if(fresh){const s=V;snap();G.done=true;G.hands=null;renderAll();Q=s.ev.slice();next=s.n;}else snap();
    if(V.away[me])send({a:'back'}).catch(()=>{});
    try{
      while(t===tok){
        if(Q.length){await show(Q.shift());continue;}
        if(V.done)break;
        const N=V.need;
        if(N&&N.p===me&&!done.has(N.id)){
          asked=N.id;let v;
          try{v=await prompt(N);}catch(e){if(!(e instanceof Skip))throw e;$('panel').hidden=true;pick=null;renderHand();asked=0;continue;}
          asked=0;done.add(N.id);setStatus('…');
          if(!(await send({a:'act',id:N.id,v})))done.delete(N.id);
          continue;
        }
        if(V.away[me])setStatus('Il bot gioca per te: tocca lo schermo per riprendere',true);
        else if(N&&N.p!==me&&G&&!G.done)setStatus('Tocca a '+NAMES[r(N.p)]+'…');
        await signal(4000);if(!Q.length&&Date.now()-recv>3500)await sync();
      }
      if(t!==tok)return;
      const w=[0,1,2,3].sort((a,b)=>G.scores[b]-G.scores[a])[0],win=!G.scores.some(x=>x>G.scores[0]);(win?SFX.win:SFX.bad)();unwatch();live=false;table=null;
      await askModal(`<div class="eyebrow">Partita online finita</div><h2>${win?'Hai vinto!':'Vince '+NAMES[w]}</h2>${ranking()}${recap()}<button class="btn" type="button" data-v="go">Torna alla home</button>`);
      homeTab='amici';home();
    }catch(e){if(!(e instanceof Abort)){if(t!==tok)return;msg='Connessione persa. Puoi rientrare al tavolo.';stopHere();homeTab='amici';home();}}
  }
  function stopHere(){unwatch();live=false;table=null;V=null;ver=0;Q=[];}
  async function leave(){const T=table;stopHere();homeTab='amici';home();try{await sb.functions.invoke('gioco',{body:{a:'leave',table:T},region:'eu-central-1'});}catch(e){}}
  /* se il bot stava giocando per te, basta toccare lo schermo per riprendere */
  document.addEventListener('pointerdown',()=>{if(live&&V&&V.away[me]){V.away[me]=false;send({a:'back'}).catch(()=>{});}});
  function auto(on){send({a:on?'auto':'back'}).catch(()=>{});if(on&&pendRej&&asked){done.add(asked);const f=pendRej;pendRej=null;f(new Skip());}}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&table&&sb){sync();if(live&&V&&V.away[me])send({a:'back'}).catch(()=>{});}});
  if(pend)homeTab='amici';
  return{tab,go,leave,auto,offerBack,on:()=>live};
})();
window.Online=Online;if(homeTab==='amici'){home();}
