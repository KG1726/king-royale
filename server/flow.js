/* generato da flow.src.js e js/engine.js: non modificare a mano */
/* King Royale: regole del gioco e intelligenza dei bot. Nessuna dipendenza dalla pagina. */
//<ENGINE>
const SUITS=['s','h','c','d'];
const SYM={s:'♠\uFE0E',h:'♥\uFE0E',c:'♣\uFE0E',d:'♦\uFE0E'};
const SNAME={s:'Picche',h:'Cuori',c:'Fiori',d:'Quadri'};
const RL={11:'J',12:'Q',13:'K',14:'A'};
const rl=r=>RL[r]||String(r);
const ORDER=['no_kj','no_queens','no_king_hearts','no_8_diamonds','no_hearts','no_tricks','no_last_two','domino','decl','decl','decl','decl','plus_tricks'];
/* Valori delle mani: la somma dei quattro giocatori a fine partita è sempre 0.
   La Partita Lampo ha valori suoi: ogni negativa toglie 260, ogni Dichiarazione ne dà 130. */
const VN={K:50,J:50,Q:75,kh:250,d8:200,h:25,t:25,l2:100,dom:25,decl:25};
const VL={K:40,J:25,Q:65,kh:260,d8:260,h:20,t:20,l2:130,dom:10,decl:10};
const vals=G=>G.seq?VL:VN;
const mkInfo=(v,L)=>({
  no_kj:{name:'No Re e Fanti',val:L?`Re −${v.K}, Fante −${v.J}`:`−${v.K} l'uno`,desc:L?`Ogni Re nelle tue prese ti costa ${v.K} punti, ogni Fante ${v.J}.`:`Ogni Re e ogni Fante che finisce nelle tue prese ti costa ${v.K} punti.`},
  no_queens:{name:'No Donne',val:`−${v.Q} l'una`,desc:`Ogni Donna che finisce nelle tue prese ti costa ${v.Q} punti.`},
  no_king_hearts:{name:'No Re di Cuori',val:`−${v.kh}`,desc:`Chi prende il Re di Cuori perde ${v.kh} punti. Non si apre a cuori finché il seme non è stato giocato. Se non puoi rispondere al seme e hai il Re di Cuori, devi scartarlo.`},
  no_8_diamonds:{name:'No 8 di Quadri',val:`−${v.d8}`,desc:`Chi prende l'8 di Quadri perde ${v.d8} punti. Non si apre a quadri finché il seme non è stato giocato. Se non puoi rispondere al seme e hai l'8 di Quadri, devi scartarlo.`},
  no_hearts:{name:'No Cuori',val:`−${v.h} l'una`,desc:`Ogni carta di cuori nelle tue prese ti costa ${v.h} punti. Non si apre a cuori finché il seme non è stato giocato.`},
  no_tricks:{name:'No Prese',val:`−${v.t} l'una`,desc:`Ogni presa che fai ti costa ${v.t} punti.`},
  no_last_two:{name:'No Ultime Due',val:`−${v.l2} l'una`,desc:`Contano solo le ultime due prese della mano: ognuna costa ${v.l2} punti.`},
  domino:{name:L?'Domino corto':'Domino',val:`−${v.dom} a carta`,desc:(L?`Dodici carte sono già sul tavolo e ognuno ne ha dieci. Sotto il 7 si scende fino all'Asso, sopra si sale fino al Re: con il 3 a terra puoi mettere il 2, non il 4. Un 7 si può sempre giocare.`:`Si parte dal 7 di Quadri. Al tuo turno cali una carta adiacente a una già sul tavolo, oppure un altro 7.`)+` Chi finisce per primo guadagna ${v.dom} punti per ogni carta rimasta agli altri, che ne perdono ${v.dom} per ogni carta in mano.`},
  decl:{name:'Dichiarazione',val:`+${v.decl} a presa`,desc:`Il mazziere sceglie la briscola e apre il gioco, oppure vende la dichiarazione. Si vende a prese: chi compra 3 prese ne deve 3 a chi ha venduto, da ${v.decl} punti l'una, poi sceglie il seme e apre. Non si apre a briscola finché non è stata giocata.`},
  plus_tricks:{name:'La Più Prese',val:'+50, ultima +100',desc:`Senza briscola. Ogni presa vale 50 punti, l'ultima ne vale 100.`}
});
const INFO=mkInfo(VN),INFOL=mkInfo(VL,true);
const dv=c=>c.r===14?1:c.r;
function mkDeck(){const d=[];for(const s of SUITS)for(let r=2;r<=14;r++)d.push({s,r,id:s+r});return d;}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function sortHand(h){const o={s:0,h:1,c:2,d:3};return h.sort((a,b)=>o[a.s]-o[b.s]||b.r-a.r);}
function newGame(mult){return{scores:[0,0,0,0],handIdx:0,history:[],mult:mult||1,decretoUsed:false};}
const totalHands=G=>G.seq?G.seq.length:G.choice?26:13*(G.mult||1);
function strength(hand){return hand.reduce((a,c)=>a+Math.max(0,c.r-10),0);}
function deal(G){
  const d=shuffle(mkDeck());
  G.dealer=G.forceD!=null?G.forceD:G.handIdx%4;
  G.hands=[0,1,2,3].map(i=>sortHand(d.slice(i*13,i*13+13)));
  G.trick=[];G.taken=[[],[],[],[]];G.tricksWon=[0,0,0,0];G.trickNo=1;G.broken=false;G.trump=null;
  G.played={};G.lastWinners=[];G.over=false;
  G.buyer=null;G.sold=0;G.sovereign=false;
  G.board={s:{},h:{},c:{},d:{}};G.domStarted=false;G.domWinner=-1;G.domLast=null;
  setContract(G,G.forceC||ORDER[G.handIdx%13]);
  /* Domino corto della Lampo: 12 carte già a terra, 10 a testa */
  if(G.seq&&G.contract==='domino'){
    d.slice(40).forEach(c=>{G.board[c.s][dv(c)]=1;});
    G.hands=[0,1,2,3].map(i=>sortHand(d.slice(i*10,i*10+10)));G.domStarted=true;G.turn=G.leader;}
}
function setContract(G,c){
  G.contract=c;G.declarer=c==='decl'?G.dealer:null;G.leader=(G.dealer+1)%4;
  G.turn=c==='domino'?G.hands.findIndex(h=>h.some(x=>x.id==='d7')):G.leader;
}
const NEGS=ORDER.slice(0,7);
/* Partita Lampo, 7 mani: due negative a sorte, Domino corto, quattro Dichiarazioni, una a testa. */
const lampoSeq=()=>shuffle(NEGS.slice()).slice(0,2).concat(['domino','decl','decl','decl','decl']);
/* La Scommessa: chiudere la mano senza penalità. Vale solo King Points (+50 o −100). */
const BETC=['no_kj','no_queens','no_hearts','no_tricks'];
/* Doppio King a Scelta Libera (G.choice), 26 mani: 6 scelte a testa, 4 dal mazzo comune
   (7 negative due volte, un Domino, una Più Prese) e 2 Dichiarazioni.
   Automatiche: Domino alla 13ª mano, La Più Prese alla 26ª.
   Super King (G.own), 52 mani: ognuno sceglie tra le sue 13. */
function choiceState(G){
  const H=G.history;
  if(G.own){
    const chooser=G.handIdx%4,mine=H.filter(h=>h.by===chooser),used=c=>mine.filter(h=>h.c===c).length;
    const opts=NEGS.concat(['domino','plus_tricks']).filter(c=>!used(c));if(used('decl')<4)opts.push('decl');
    return{forced:null,chooser,opts,left:13-mine.length};
  }
  const ch=H.filter(h=>h.by>=0),chooser=ch.length%4,n=c=>ch.filter(h=>h.c===c).length;
  const forced=G.handIdx===12?'domino':G.handIdx===25?'plus_tricks':null;
  const mine=ch.filter(h=>h.by===chooser),myDec=mine.filter(h=>h.c==='decl').length,myCom=mine.length-myDec,opts=[];
  if(myCom<4){for(const c of NEGS)if(n(c)<2)opts.push(c);for(const c of ['domino','plus_tricks'])if(!n(c))opts.push(c);}
  if(myDec<2)opts.push('decl');
  return{forced,chooser,opts,myCom,myDec,left:6-mine.length,rest:c=>NEGS.includes(c)?2-n(c):2};
}
function botChoose(G,p,opts){
  const h=G.hands[p],cnt=f=>h.filter(f).length,has=id=>h.some(c=>c.id===id);
  const good={decl:bestTrump(h).e-4.6,plus_tricks:1.2*(cnt(c=>c.r===14)+.7*cnt(c=>c.r===13)+.4*cnt(c=>c.r===12)-3.4),domino:.7*(2-mulliganValue(h))+.4*(cnt(c=>c.r===7)-1),
    no_kj:-cnt(c=>c.r===11||c.r===13)-.5*cnt(c=>c.r===14),no_queens:-cnt(c=>c.r===12)-.3*cnt(c=>c.r>12),
    no_king_hearts:has('h13')?-3:has('h14')?-2:0,no_8_diamonds:has('d8')?-2:-.5*cnt(c=>c.s==='d'&&c.r>8),
    no_hearts:-cnt(c=>c.s==='h'&&c.r>=10)-.2*cnt(c=>c.r>=13),no_tricks:-.6*cnt(c=>c.r>=11),no_last_two:-.5*cnt(c=>c.r>=12)+.3*cnt(c=>c.r<=5)};
  return opts.reduce((a,b)=>good[b]>good[a]?b:a);
}
function restrictedSuit(G){const c=G.contract;
  if(c==='no_king_hearts'||c==='no_hearts')return 'h';
  if(c==='no_8_diamonds')return 'd';
  if(c==='decl')return G.trump;
  return null;}
function forcedId(G){return G.contract==='no_king_hearts'?'h13':G.contract==='no_8_diamonds'?'d8':null;}
function dominoPlayable(G,c){
  if(!G.domStarted)return c.id==='d7';
  const v=dv(c);if(v===7)return true;
  return !!G.board[c.s][v<7?v+1:v-1];}
function legalMoves(G,p){
  const hand=G.hands[p];
  if(G.contract==='domino')return hand.filter(c=>dominoPlayable(G,c));
  if(!G.trick.length){
    const rs=restrictedSuit(G);
    if(rs&&!G.broken){const non=hand.filter(c=>c.s!==rs);if(non.length)return non;}
    return hand.slice();
  }
  const led=G.trick[0].card.s;
  const follow=hand.filter(c=>c.s===led);
  if(follow.length)return follow;
  if(G.trickNo===1){const safe=hand.filter(c=>!penalty(G,c));return safe.length?safe:hand.slice();}
  const f=forcedId(G);
  if(f){const fc=hand.filter(c=>c.id===f);if(fc.length)return fc;}
  return hand.slice();
}
function whyIllegal(G,p,card){
  if(G.contract==='domino')return G.domStarted?'Non si aggancia: sotto il 7 si scende, sopra si sale':'Si parte dal 7 di Quadri';
  if(!G.trick.length){const rs=restrictedSuit(G);return 'Non puoi aprire a '+SNAME[rs].toLowerCase()+' finché il seme non è stato giocato';}
  const led=G.trick[0].card.s;
  if(G.hands[p].some(c=>c.s===led))return 'Devi rispondere a '+SNAME[led].toLowerCase()+' '+SYM[led];
  if(G.trickNo===1)return 'Alla prima presa non puoi scartare carte penalizzanti';
  return G.contract==='no_king_hearts'?'Devi scartare il Re di Cuori':'Devi scartare l\'8 di Quadri';
}
function curWinner(G){let best=G.trick[0];for(const t of G.trick){const a=t.card,b=best.card;if(a.s===b.s?a.r>b.r:(G.trump&&a.s===G.trump))best=t;}return best;}
function playCard(G,p,card){
  const h=G.hands[p];h.splice(h.findIndex(c=>c.id===card.id),1);
  G.played[card.id]=1;
  if(G.contract==='domino'){
    G.board[card.s][dv(card)]=1;
    G.domStarted=true;G.domLast=card.id;
    if(!h.length){G.domWinner=p;G.over=true;}else G.turn=(p+1)%4;
    return false;
  }
  G.trick.push({p,card});
  if(card.s===restrictedSuit(G))G.broken=true;
  if(G.trick.length<4){G.turn=(p+1)%4;return false;}
  return true;
}
function penaltiesLeft(G){
  const all=[].concat(...G.taken),c=G.contract;
  if(c==='no_kj')return 8-all.filter(x=>x.r===11||x.r===13).length;
  if(c==='no_queens')return 4-all.filter(x=>x.r===12).length;
  if(c==='no_king_hearts')return all.some(x=>x.id==='h13')?0:1;
  if(c==='no_8_diamonds')return all.some(x=>x.id==='d8')?0:1;
  if(c==='no_hearts')return 13-all.filter(x=>x.s==='h').length;
  return 1;
}
function resolveTrick(G){
  const w=curWinner(G).p;
  G.trick.forEach(t=>G.taken[w].push(t.card));
  G.tricksWon[w]++;G.lastWinners.push(w);G.trick=[];G.trickNo++;G.leader=G.turn=w;
  if(!G.hands[0].length||penaltiesLeft(G)===0)G.over=true;
  return w;
}
function scoreHand(G){
  const p=[0,0,0,0],c=G.contract,v=vals(G);
  for(let i=0;i<4;i++){const t=G.taken[i];
    if(c==='no_kj')p[i]=-v.K*t.filter(x=>x.r===13).length-v.J*t.filter(x=>x.r===11).length;
    else if(c==='no_queens')p[i]=-v.Q*t.filter(x=>x.r===12).length;
    else if(c==='no_king_hearts')p[i]=t.some(x=>x.id==='h13')?-v.kh:0;
    else if(c==='no_8_diamonds')p[i]=t.some(x=>x.id==='d8')?-v.d8:0;
    else if(c==='no_hearts')p[i]=-v.h*t.filter(x=>x.s==='h').length;
    else if(c==='no_tricks')p[i]=-v.t*G.tricksWon[i];
    else if(c==='decl')p[i]=v.decl*G.tricksWon[i];
    else if(c==='plus_tricks')p[i]=50*G.tricksWon[i];
    if(!p[i])p[i]=0;
  }
  if(c==='no_last_two')G.lastWinners.forEach((w,k)=>{if(k>=11)p[w]-=v.l2;});
  if(c==='plus_tricks'&&G.lastWinners.length===13)p[G.lastWinners[12]]+=50;
  /* la vendita si paga in prese: chi compra ne deve tante quante ne ha promesse */
  if(c==='decl'&&G.buyer!=null){p[G.declarer]+=G.sold*v.decl;p[G.buyer]-=G.sold*v.decl;}
  if(c==='domino'&&G.domWinner>=0){const w=G.domWinner;let tot=0;
    for(let i=0;i<4;i++)if(i!==w){const n=G.hands[i].length;p[i]=-v.dom*n;tot+=n;}
    p[w]=v.dom*tot;}
  return p;
}
function mulliganValue(hand){return hand.reduce((a,c)=>a+(c.r>=13?1:(c.r===12||c.r===2)?.5:0),0);}

/* ---- bot ---- */
const lo=l=>l.reduce((a,b)=>b.r<a.r?b:a);
const hi=l=>l.reduce((a,b)=>b.r>a.r?b:a);
function penalty(G,c){const k=G.contract;
  if(k==='no_kj')return c.r===11||c.r===13?50:0;
  if(k==='no_queens')return c.r===12?75:0;
  if(k==='no_king_hearts')return c.id==='h13'?250:0;
  if(k==='no_8_diamonds')return c.id==='d8'?200:0;
  if(k==='no_hearts')return c.s==='h'?25:0;
  return 0;}
function outstanding(G,p,s){const mine={};G.hands[p].forEach(c=>mine[c.id]=1);const o=[];
  for(let r=2;r<=14;r++){const id=s+r;if(!G.played[id]&&!mine[id])o.push(r);}return o;}
function botNegative(G,p,legal){
  const pen=c=>penalty(G,c);
  if(G.contract==='no_last_two'&&G.trickNo<=9)return hi(legal);
  if(!G.trick.length){
    let best=null,bs=1e9;
    for(const k of legal){const o=outstanding(G,p,k.s);const lower=o.filter(r=>r<k.r).length,higher=o.length-lower;
      let sc=lower*10-higher;if(!o.length)sc+=500;else if(!higher)sc+=200;if(pen(k))sc+=50;
      if(sc<bs){bs=sc;best=k;}}
    return best;
  }
  const led=G.trick[0].card.s;
  if(legal[0].s===led){
    let win=G.trick[0].card;for(const t of G.trick)if(t.card.s===led&&t.card.r>win.r)win=t.card;
    const below=legal.filter(k=>k.r<win.r);
    if(below.length){const pc=below.filter(pen);if(pc.length)return pc.sort((a,b)=>pen(b)-pen(a)||b.r-a.r)[0];return hi(below);}
    const safe=legal.filter(k=>!pen(k)),pool=safe.length?safe:legal;
    return G.trick.length===3?hi(pool):lo(pool);
  }
  /* Marta la vendicativa: tiene le carte pesanti per chi è primo in classifica */
  if(p===3&&G.trick.length<3&&!forcedId(G)){const top=Math.max(...G.scores),w=curWinner(G).p,safe=legal.filter(k=>!pen(k));
    if(G.scores[w]<top&&safe.length&&safe.length<legal.length&&Math.random()<.6)return hi(safe);}
  return legal.slice().sort((a,b)=>pen(b)-pen(a)||b.r-a.r)[0];
}
function botPositive(G,p,legal){
  const T=G.trump;
  const master=k=>outstanding(G,p,k.s).every(r=>r<k.r);
  if(!G.trick.length){
    const ms=legal.filter(master);
    if(ms.length){const tm=ms.filter(k=>k.s===T);return tm.length?hi(tm):hi(ms);}
    const cnt={};G.hands[p].forEach(k=>cnt[k.s]=(cnt[k.s]||0)+1);
    const nt=legal.filter(k=>k.s!==T),pool=nt.length?nt:legal;
    return pool.slice().sort((a,b)=>cnt[b.s]-cnt[a.s]||a.r-b.r)[0];
  }
  const led=G.trick[0].card.s,w=curWinner(G).card;
  if(legal[0].s===led){
    if(w.s!==led)return lo(legal);
    const wins=legal.filter(k=>k.r>w.r);
    if(!wins.length)return lo(legal);
    if(G.trick.length===3)return lo(wins);
    const h=hi(wins);
    return master(h)||G.trick.length===2?h:lo(legal);
  }
  if(T){const tr=legal.filter(k=>k.s===T);
    if(tr.length){const over=w.s===T?tr.filter(k=>k.r>w.r):tr;if(over.length)return lo(over);}
    const nt=legal.filter(k=>k.s!==T);return lo(nt.length?nt:legal);}
  return lo(legal);
}
function botDomino(G,p,legal){
  const hand=G.hands[p];let best=null,bs=-1e9;
  for(const k of legal){const v=dv(k);
    const beyond=hand.filter(c=>c.s===k.s&&c.id!==k.id&&(v===7?true:v>7?dv(c)>v:dv(c)<v));
    let sc=beyond.length*3+beyond.reduce((m,c)=>Math.max(m,Math.abs(dv(c)-v)),0);
    if(!beyond.length)sc+=(v===1||v===13)?2:-3;
    if(sc>bs){bs=sc;best=k;}}
  return best;
}
function botMove(G,p){
  const legal=legalMoves(G,p);
  if(legal.length===1)return legal[0];
  const slip=G.diff==='easy'?.45:G.diff==='medium'?.15:0;
  if(slip&&Math.random()<slip)return legal[Math.floor(Math.random()*legal.length)];
  if(G.contract==='domino')return botDomino(G,p,legal);
  if(G.contract==='decl'||G.contract==='plus_tricks')return botPositive(G,p,legal);
  return botNegative(G,p,legal);
}
function evalTrump(hand,s){
  const t=hand.filter(c=>c.s===s);let e=Math.max(0,t.length-3);
  t.forEach(c=>{e+=c.r===14?1:c.r===13?.8:c.r===12?.5:0;});
  for(const o of SUITS)if(o!==s){const k=hand.filter(c=>c.s===o);
    if(k.some(c=>c.r===14))e+=.9;
    if(k.some(c=>c.r===13)&&k.length>=2)e+=.5;
    if(k.length<=1&&t.length>=4)e+=.7;}
  return e;}
function bestTrump(hand){let b={s:'s',e:-1};for(const s of SUITS){const e=evalTrump(hand,s);if(e>b.e)b={s,e};}return b;}
/* Carattere: Livia (1) prudente, Enzo (2) spavaldo */
const botSellOffer=(hand,p)=>bestTrump(hand).e<(p===1?3.6:p===2?2.4:3)?1:0;
const BUYM=3.2;
const botBuys=(hand,n,p)=>{const e=bestTrump(hand).e+(p===2?.9:p===1?-.8:0);return e>=n+BUYM;};
//</ENGINE>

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

export const _engine={legalMoves,dominoPlayable,totalHands,NEGS,SUITS,choiceState};
