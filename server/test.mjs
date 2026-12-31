import * as F from './flow.js';
const E=F._engine,R=n=>Math.floor(Math.random()*n);let games=0,acts=0,kinds={},maxView=0,maxEv=0;
const check=(c,m)=>{if(!c)throw new Error(m);};
for(let g=0;g<800;g++){
  const mode=['lampo','king','doppio','scelta','super'][g%5];if((mode==='super')&&g%10)continue;
  const humans=[0,1,2,3].filter(()=>Math.random()<.6);
  let S=F.create(mode,[0,1,2,3].map(i=>({name:'G'+i,bot:!humans.includes(i)})));F.advance(S);let seen=0,steps=0;
  while(S.phase!=='done'){
    check(++steps<20000,'troppo lunga');S=JSON.parse(JSON.stringify(S));      // come dal database
    const N=S.need;check(N&&humans.includes(N.p),'attesa di un bot');kinds[N.kind]=(kinds[N.kind]||0)+1;
    for(const m of humans){
      const v=F.view(S,m),s=JSON.stringify(v);maxView=Math.max(maxView,s.length);
      // nessuna carta altrui nella vista: le mani degli altri sono solo numeri
      v.ev.forEach(e=>{if(e.t==='deal')e.hands.forEach((h,i)=>check(i===m?Array.isArray(h):typeof h==='number','carte visibili'));});
      check(!v.need||v.need.p===m||Object.keys(v.need).length===3,'attesa altrui con dettagli');
      const others=S.G.hands.flatMap((h,i)=>i===m?[]:h.map(c=>c.id));const now=v.ev.filter(e=>e.t==='deal').pop();
      const pub=JSON.stringify(v.snap);others.forEach(id=>check(!pub.includes('"id":"'+id+'"'),'carta '+id+' trapelata'));
    }
    maxEv=Math.max(maxEv,S.n-seen);seen=S.n;const sec=F.seconds(S,seen);check(sec>=30&&sec<=120,'secondi');
    // mosse sbagliate: devono essere rifiutate
    if(R(6)===0){for(const f of[()=>F.act(S,(N.p+1)%4,N.id,'x'),()=>F.act(S,N.p,N.id-1,'x'),()=>N.kind==='card'&&F.act(S,N.p,N.id,'z99'),()=>N.kind==='choose'&&F.act(S,N.p,N.id,'boh'),()=>N.kind==='trump'&&F.act(S,N.p,N.id,'q')]){let ko=false;const b=JSON.stringify(S);try{if(f()===false)ko=true;}catch(e){ko=true;}check(ko,'mossa sbagliata accettata');check(JSON.stringify(S)===b,'stato cambiato');}}
    if(R(60)===0){F.away(S,N.p);if(S.phase!=='done'&&R(2)){F.back(S,N.p);}if(S.need===null&&S.phase!=='done')F.advance(S);if(S.phase!=='done'&&S.away.every((a,i)=>a||S.bot[i])){}continue;}
    if(N.kind==='card'&&!S.G.seq&&S.G.hands[N.p].length<=4&&R(8)===0){F.finish(S,N.p);continue;}
    let val;if(N.kind==='card')val=E.legalMoves(S.G,N.p)[0].id;else if(N.kind==='choose')val=N.opts[R(N.opts.length)];else if(N.kind==='trump')val=N.sell&&R(2)?1+R(3):E.SUITS[R(4)];else val=R(2)===1;
    F.act(S,N.p,N.id,val);acts++;
  }
  check(S.G.scores.reduce((a,b)=>a+b,0)===0,'somma '+S.G.scores);check(S.G.history.length===E.totalHands(S.G),'mani');games++;
}
console.log('partite',games,'scelte',acts,JSON.stringify(kinds),'vista max KB',(maxView/1024).toFixed(1),'eventi tra due scelte max',maxEv);
