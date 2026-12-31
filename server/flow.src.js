/* King Royale online: conduce la partita sul server.
   S è lo stato completo (carte di tutti). advance() va avanti finché serve la scelta di una persona.
   view(S,m) è ciò che può vedere il posto m: le sue carte e quelle giocate, mai quelle degli altri. */
const MODES={lampo:.5,king:1,doppio:2,scelta:2,super:4};
const KEEP=160;                       /* eventi conservati per chi resta indietro */
export function create(mode,seats){   /* seats: [{name,bot}] x4 */
  if(!(mode in MODES)||seats.length!==4)throw new Error('modalità');
  const G=newGame(MODES[mode]);G.diff='medium';
  if(mode==='lampo')G.seq=lampoSeq();if(mode==='scelta')G.choice=true;if(mode==='super')G.own=true;
  return{G,mode,names:seats.map(s=>s.name),bot:seats.map(s=>!!s.bot),away:[false,false,false,false],auto:[false,false,false,false],phase:'deal',need:null,nid:0,ev:[],n:0,x:{}};
}
const push=(S,e)=>{S.ev.push(Object.assign({k:S.n++},e));if(S.ev.length>KEEP)S.ev.splice(0,S.ev.length-KEEP);};
const isBot=(S,p)=>S.bot[p]||S.away[p]||S.auto[p];
const want=(S,p,kind,d)=>{S.need=Object.assign({id:++S.nid,p,kind},d||{});};
const dealEv=(S,again)=>{const G=S.G;push(S,{t:'deal',i:G.handIdx,dealer:G.dealer,c:S.x.known?G.contract:null,by:G.chosenBy,hands:G.hands.map(h=>h.map(c=>c.id)),board:G.seq&&G.contract==='domino'?G.board:null,turn:G.turn,again:again||null});};
function redeal(S,p,why){S.x.n++;deal(S.G);dealEv(S,{p,why});}
export function advance(S){
  const G=S.G;S.need=null;let guard=0;
  while(!S.need&&S.phase!=='done'){
    if(++guard>5000)throw new Error('ciclo');
    if(S.phase==='deal'){
      S.auto=[false,false,false,false];G.chosenBy=-1;G.sovereign=false;
      const cs=G.choice||G.own?choiceState(G):null;
      if(cs){G.forceD=cs.forced?G.handIdx%4:cs.chooser;G.forceC=cs.forced||'no_tricks';}
      if(G.seq){G.forceC=G.seq[G.handIdx];G.forceD=G.handIdx%4;}
      deal(G);G.bets=null;S.x={n:0,known:!cs||!!cs.forced};dealEv(S);
      S.phase=S.x.known?'start':'choose';
    }else if(S.phase==='choose'){
      const cs=choiceState(G),p=cs.chooser;
      if(cs.opts.length===1)setHand(S,p,cs.opts[0]);
      else if(isBot(S,p))setHand(S,p,botChoose(G,p,cs.opts));
      else want(S,p,'choose',{opts:cs.opts,left:cs.left,myCom:cs.myCom,myDec:cs.myDec,last:cs.rest?cs.opts.filter(o=>o!=='decl'&&cs.rest(o)===1):[]});
    }else if(S.phase==='start'){
      S.x.p=0;S.phase=G.contract==='domino'?(G.seq?'play':'monte'):G.contract==='decl'?'weak':'play';
    }else if(S.phase==='weak'||S.phase==='monte'){
      /* mano debole o troppo estrema: si può chiedere di ridare le carte, al massimo 3 volte */
      const M=S.phase==='monte',p=S.x.p;
      if(p>3||S.x.n>=3){S.phase=M?'play':'trump';continue;}
      const bad=M?mulliganValue(G.hands[p])>=5:strength(G.hands[p])<4;
      if(!bad)S.x.p++;
      else if(isBot(S,p)){redeal(S,p,S.phase);S.x.p=0;}
      else want(S,p,S.phase,{v:M?mulliganValue(G.hands[p]):strength(G.hands[p])});
    }else if(S.phase==='trump'){
      const d=G.dealer;
      if(isBot(S,d)){const o=botSellOffer(G.hands[d],d);if(o)offer(S,o);else setTrump(S,d,bestTrump(G.hands[d]).s);}
      else want(S,d,'trump',{sell:true});
    }else if(S.phase==='auction'){
      const A=S.x.a;
      if(!A.act.length||(A.act.length===1&&A.act[0]===A.hp)){closeAuction(S);continue;}
      const p=A.act[A.i%A.act.length];
      if(p===A.hp){A.i=(A.i+1)%A.act.length;continue;}
      const nx=A.hp<0?A.high:A.high+1;
      if(nx>13)bid(S,p,false);
      else if(isBot(S,p))bid(S,p,botBuys(G.hands[p],nx,p));
      else want(S,p,'bid',{nx,d:G.dealer,first:A.hp<0});
    }else if(S.phase==='trump2'){
      const p=S.x.c;
      if(isBot(S,p))setTrump(S,p,bestTrump(G.hands[p]).s);else want(S,p,'trump',{sell:false,bought:G.buyer===p});
    }else if(S.phase==='play'){
      if(G.over){S.phase='end';continue;}
      const p=G.turn,L=legalMoves(G,p);
      if(G.contract==='domino'&&!L.length){push(S,{t:'pass',p});G.turn=(p+1)%4;}
      else if(L.length===1&&G.contract!=='domino'&&G.hands[p].length===1)play(S,p,L[0]);
      else if(isBot(S,p))play(S,p,botMove(G,p));
      else want(S,p,'card');
    }else if(S.phase==='end'){
      const pts=scoreHand(G);
      G.history.push({c:G.contract,n:G.handIdx,pts,trump:G.trump,by:G.chosenBy,bet:null,tws:G.tricksWon.slice(),buyer:G.buyer,sold:G.sold,declarer:G.declarer});
      pts.forEach((v,i)=>G.scores[i]+=v);G.handIdx++;
      push(S,{t:'end',pts,scores:G.scores.slice()});
      S.phase=G.handIdx>=totalHands(G)?'done':'deal';
      if(S.phase==='done')push(S,{t:'final'});
    }else throw new Error('fase '+S.phase);
  }
  return S;
}
function setHand(S,p,c){const G=S.G;G.forceC=c;G.chosenBy=p;setContract(G,c);S.x.known=true;push(S,{t:'hand',p,c,turn:G.turn});S.phase='start';}
function offer(S,n){const d=S.G.dealer;S.x.a={high:n,hp:-1,act:[1,2,3].map(k=>(d+k)%4),i:0};push(S,{t:'sell',p:d,n});S.phase='auction';}
function bid(S,p,yes){
  const A=S.x.a,i=A.act.indexOf(p);
  if(yes){A.high=A.hp<0?A.high:A.high+1;A.hp=p;push(S,{t:'bid',p,n:A.high});A.i=(i+1)%A.act.length;}
  else{A.act.splice(i,1);push(S,{t:'bid',p,n:0});A.i=A.act.length?i%A.act.length:0;}
}
function closeAuction(S){const G=S.G,A=S.x.a;if(A.hp>=0){G.buyer=A.hp;G.sold=A.high;S.x.c=A.hp;}else S.x.c=G.dealer;S.phase='trump2';}
function setTrump(S,p,s){const G=S.G;G.trump=s;G.leader=G.turn=p;push(S,{t:'trump',p,s,buyer:G.buyer,sold:G.sold});S.phase='play';}
function play(S,p,card){
  const G=S.G,full=playCard(G,p,card);push(S,{t:'card',p,c:card.id});
  if(full){const w=curWinner(G).p;resolveTrick(G);push(S,{t:'trick',w});}
}
/* scelta di una persona: si controlla tutto, non ci si fida del telefono */
export function act(S,p,id,v){
  const N=S.need,G=S.G,bad=m=>{throw new Error(m);};
  if(!N||N.id!==id||N.p!==p)bad('non tocca a te');
  if(N.kind==='card'){const c=legalMoves(G,p).find(x=>x.id===v);if(!c)bad('carta non valida');play(S,p,c);}
  else if(N.kind==='choose'){if(!N.opts.includes(v))bad('mano non valida');setHand(S,p,v);}
  else if(N.kind==='weak'||N.kind==='monte'){if(v===true){redeal(S,p,N.kind);S.x.p=0;}else S.x.p++;}
  else if(N.kind==='bid')bid(S,p,v===true);
  else if(N.kind==='trump'){
    if(N.sell&&Number.isInteger(v)&&v>=1&&v<=10)offer(S,v);
    else if(SUITS.includes(v))setTrump(S,p,v);else bad('seme non valido');}
  return advance(S);
}
/* il bot prende il posto di chi non risponde, finché non torna */
export function away(S,p){S.away[p]=true;push(S,{t:'away',p,on:true});return S.need&&S.need.p!==p?S:advance(S);}
export function back(S,p){if(S.away[p]||S.auto[p]){const w=S.away[p];S.away[p]=S.auto[p]=false;if(w)push(S,{t:'away',p,on:false});}return S;}
export function finish(S,p){if(S.G.seq||S.phase!=='play'||S.G.hands[p].length>4||S.away[p])throw new Error('non ora');S.auto[p]=true;return S.need&&S.need.p===p?advance(S):S;}
/* secondi per rispondere: 30 più il tempo per vedere le animazioni */
export function seconds(S,from){const E=S.ev.filter(e=>e.k>=from);return Math.min(120,Math.round(30+E.reduce((a,e)=>a+({card:1,trick:1.5,end:9,deal:2.5,hand:3,trump:2.5,sell:1.5,bid:1.2,pass:1}[e.t]||0),0)));}
export function view(S,m){
  const G=S.G,hide=e=>e.t==='deal'?Object.assign({},e,{hands:e.hands.map((h,i)=>i===m?h:h.length)}):e;
  return{v:1,me:m,mode:S.mode,names:S.names,bot:S.bot,away:S.away,n:S.n,done:S.phase==='done',
    ev:S.ev.map(hide),
    need:S.need?(S.need.p===m?S.need:{id:S.need.id,p:S.need.p,kind:S.need.kind}):null,
    snap:{seq:G.seq||null,choice:!!G.choice,own:!!G.own,mult:G.mult,handIdx:G.handIdx,scores:G.scores,history:G.history,chosenBy:G.chosenBy,known:!!S.x.known,contract:S.x.known?G.contract:null,
      dealer:G.dealer,declarer:G.declarer,buyer:G.buyer,sold:G.sold,trump:G.trump,leader:G.leader,turn:G.turn,trick:G.trick,taken:G.taken,tricksWon:G.tricksWon,trickNo:G.trickNo,
      broken:G.broken,lastWinners:G.lastWinners,played:G.played,board:G.board,domStarted:G.domStarted,domWinner:G.domWinner,over:G.over,hand:G.hands?G.hands[m]:[],cnt:G.hands?G.hands.map(h=>h.length):[0,0,0,0]}};
}
