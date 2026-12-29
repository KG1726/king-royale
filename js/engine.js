/* King Royale: regole del gioco e intelligenza dei bot. Nessuna dipendenza dalla pagina. */
//<ENGINE>
const SUITS=['s','h','c','d'];
const SYM={s:'♠\uFE0E',h:'♥\uFE0E',c:'♣\uFE0E',d:'♦\uFE0E'};
const SNAME={s:'Picche',h:'Cuori',c:'Fiori',d:'Quadri'};
const RL={11:'J',12:'Q',13:'K',14:'A'};
const rl=r=>RL[r]||String(r);
const ORDER=['no_kj','no_queens','no_king_hearts','no_8_diamonds','no_hearts','no_tricks','no_last_two','domino','decl','decl','decl','decl','plus_tricks'];
const INFO={
  no_kj:{name:'No Re e Fanti',val:'−50 l\'uno',desc:'Ogni Re e ogni Fante che finisce nelle tue prese ti costa 50 punti.'},
  no_queens:{name:'No Donne',val:'−75 l\'una',desc:'Ogni Donna che finisce nelle tue prese ti costa 75 punti.'},
  no_king_hearts:{name:'No Re di Cuori',val:'−250',desc:'Chi prende il Re di Cuori perde 250 punti. Non si apre a cuori finché il seme non è stato giocato. Se non puoi rispondere al seme e hai il Re di Cuori, devi scartarlo.'},
  no_8_diamonds:{name:'No 8 di Quadri',val:'−200',desc:'Chi prende l\'8 di Quadri perde 200 punti. Non si apre a quadri finché il seme non è stato giocato. Se non puoi rispondere al seme e hai l\'8 di Quadri, devi scartarlo.'},
  no_hearts:{name:'No Cuori',val:'−25 l\'una',desc:'Ogni carta di cuori nelle tue prese ti costa 25 punti. Non si apre a cuori finché il seme non è stato giocato.'},
  no_tricks:{name:'No Prese',val:'−25 l\'una',desc:'Ogni presa che fai ti costa 25 punti.'},
  no_last_two:{name:'No Ultime Due',val:'−100 l\'una',desc:'Contano solo le ultime due prese della mano: ognuna costa 100 punti.'},
  domino:{name:'Domino',val:'+25 / −25',desc:'Si parte dal 7 di Quadri. Al tuo turno cali una carta adiacente a una già sul tavolo, oppure un altro 7. Chi finisce per primo guadagna 25 punti per ogni carta rimasta agli altri, che ne perdono 25 per ogni carta in mano.'},
  decl:{name:'Dichiarazione',val:'+25 a presa',desc:'Il mazziere sceglie la briscola e apre il gioco, oppure vende la dichiarazione: fissa quante prese vendere e chi compra gliele paga 50 punti l\'una, sceglie il seme e apre. Se il compratore fa meno prese di quelle comprate perde 100 punti per ogni presa mancante. Con la Chiamata del Sovrano chi dichiara punta a 10 prese: +300 se ci riesce, altrimenti −300 e +100 a ogni avversario. Non si apre a briscola finché non è stata giocata.'},
  plus_tricks:{name:'La Più Prese',val:'+50, ultima +100',desc:'Senza briscola. Ogni presa vale 50 punti, l\'ultima ne vale 100.'}
};
const dv=c=>c.r===14?1:c.r;
function mkDeck(){const d=[];for(const s of SUITS)for(let r=2;r<=14;r++)d.push({s,r,id:s+r});return d;}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function sortHand(h){const o={s:0,h:1,c:2,d:3};return h.sort((a,b)=>o[a.s]-o[b.s]||b.r-a.r);}
function newGame(mult){return{scores:[0,0,0,0],handIdx:0,history:[],mult:mult||1,decretoUsed:false};}
const totalHands=G=>G.seq?G.seq.length:G.choice?24:13*(G.mult||1);
function strength(hand){return hand.reduce((a,c)=>a+Math.max(0,c.r-10),0);}
function deal(G){
  const d=shuffle(mkDeck());
  G.dealer=G.forceD!=null?G.forceD:G.handIdx%4;
  G.hands=[0,1,2,3].map(i=>sortHand(d.slice(i*13,i*13+13)));
  G.trick=[];G.taken=[[],[],[],[]];G.tricksWon=[0,0,0,0];G.trickNo=1;G.broken=false;G.trump=null;
  G.played={};G.lastWinners=[];G.over=false;
  G.buyer=null;G.sold=0;G.sovereign=false;
  G.board={s:null,h:null,c:null,d:null};G.domStarted=false;G.domWinner=-1;G.domLast=null;
  setContract(G,G.forceC||ORDER[G.handIdx%13]);
}
function setContract(G,c){
  G.contract=c;G.declarer=c==='decl'?G.dealer:null;G.leader=(G.dealer+1)%4;
  G.turn=c==='domino'?G.hands.findIndex(h=>h.some(x=>x.id==='d7')):G.leader;
}
/* Doppio King a scelta: 24 mani. Ogni giocatore sceglie 3 negative e 2 dichiarazioni;
   Domino dopo 6 e 12 negative, Più Prese dopo 4 e 8 dichiarazioni. */
const NEGS=ORDER.slice(0,7);
/* Partita Lampo: tre negative a sorte, poi Domino, una Dichiarazione e La Più Prese. */
const lampoSeq=()=>shuffle(NEGS.slice()).slice(0,3).concat(['domino','decl','plus_tricks']);
/* La Scommessa: chi scommette chiude la mano senza penalità (+50) oppure perde 50. */
const BETC=['no_kj','no_queens','no_hearts','no_tricks'];
function botBets(G,p){
  const h=G.hands[p],c=G.contract,cnt=f=>h.filter(f).length,high=cnt(x=>x.r>=11);let risk;
  if(c==='no_kj')risk=cnt(x=>x.r===11||x.r>=13)+high*.2;
  else if(c==='no_queens')risk=cnt(x=>x.r>=12)*.8;
  else if(c==='no_hearts')risk=cnt(x=>x.s==='h'&&x.r>=9)*1.2+high*.4;
  else risk=high+cnt(x=>x.r>=8)*.3;
  return risk<=[0,1.6,2.8,2.2][p]*(G.diff==='easy'?1.4:1);
}
function choiceState(G){
  const H=G.history,n=f=>H.filter(f).length;
  const neg=n(h=>h.c.startsWith('no_')),dec=n(h=>h.c==='decl'),dom=n(h=>h.c==='domino'),plus=n(h=>h.c==='plus_tricks');
  const chooser=(neg+dec)%4;let forced=null;
  if((neg>=6&&dom===0)||(neg>=12&&dom===1))forced='domino';
  else if((dec>=4&&plus===0)||(dec>=8&&plus===1))forced='plus_tricks';
  const myNeg=n(h=>h.by===chooser&&h.c.startsWith('no_')),myDec=n(h=>h.by===chooser&&h.c==='decl');
  const opts=[];
  if(myNeg<3)for(const c of NEGS)if(n(h=>h.c===c)<2)opts.push(c);
  if(myDec<2)opts.push('decl');
  return{forced,chooser,opts,myNeg,myDec,dec};
}
function botChoose(G,p,opts){
  const h=G.hands[p],cnt=f=>h.filter(f).length,has=id=>h.some(c=>c.id===id);
  const negs=opts.filter(c=>c!=='decl');
  if(opts.includes('decl')&&(!negs.length||bestTrump(h).e>=4.5))return 'decl';
  const danger={no_kj:cnt(c=>c.r===11||c.r===13)+.5*cnt(c=>c.r===14),no_queens:cnt(c=>c.r===12)+.3*cnt(c=>c.r>12),
    no_king_hearts:has('h13')?3:has('h14')?2:0,no_8_diamonds:has('d8')?2:.5*cnt(c=>c.s==='d'&&c.r>8),
    no_hearts:cnt(c=>c.s==='h'&&c.r>=10)+.2*cnt(c=>c.r>=13),no_tricks:.6*cnt(c=>c.r>=11),no_last_two:.5*cnt(c=>c.r>=12)-.3*cnt(c=>c.r<=5)};
  return negs.reduce((a,b)=>danger[b]<danger[a]?b:a);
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
  const b=G.board[c.s];return !!b&&(v===b[0]-1||v===b[1]+1);}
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
  if(G.contract==='domino')return G.domStarted?'Quella carta non è adiacente a nessuna sul tavolo':'Si parte dal 7 di Quadri';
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
    const v=dv(card),b=G.board[card.s];
    if(!b)G.board[card.s]=[7,7];else if(v<b[0])b[0]=v;else b[1]=v;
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
  const p=[0,0,0,0],c=G.contract;
  for(let i=0;i<4;i++){const t=G.taken[i];
    if(c==='no_kj')p[i]=-50*t.filter(x=>x.r===11||x.r===13).length;
    else if(c==='no_queens')p[i]=-75*t.filter(x=>x.r===12).length;
    else if(c==='no_king_hearts')p[i]=t.some(x=>x.id==='h13')?-250:0;
    else if(c==='no_8_diamonds')p[i]=t.some(x=>x.id==='d8')?-200:0;
    else if(c==='no_hearts')p[i]=-25*t.filter(x=>x.s==='h').length;
    else if(c==='no_tricks')p[i]=-25*G.tricksWon[i];
    else if(c==='decl')p[i]=25*G.tricksWon[i];
    else if(c==='plus_tricks')p[i]=50*G.tricksWon[i];
  }
  if(c==='no_last_two')G.lastWinners.forEach((w,k)=>{if(k>=11)p[w]-=100;});
  if(c==='plus_tricks'&&G.lastWinners.length===13)p[G.lastWinners[12]]+=50;
  if(c==='decl'){
    if(G.buyer!=null){p[G.declarer]+=G.sold*50;p[G.buyer]-=G.sold*50;if(G.over)p[G.buyer]-=100*Math.max(0,G.sold-G.tricksWon[G.buyer]);}
    else if(G.sovereign&&G.over){const d=G.declarer;if(G.tricksWon[d]>=10)p[d]+=300;else{p[d]-=300;for(let i=0;i<4;i++)if(i!==d)p[i]+=100;}}
  }
  if(G.bets&&G.over&&BETC.includes(c))for(let i=0;i<4;i++)if(G.bets[i])p[i]+=p[i]===0?50:-50;
  if(c==='domino'&&G.domWinner>=0){const w=G.domWinner;let tot=0;
    for(let i=0;i<4;i++)if(i!==w){const n=G.hands[i].length;p[i]=-25*n;tot+=n;}
    p[w]=25*tot;}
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
const botBuys=(hand,n,p)=>{const e=bestTrump(hand).e+(p===2?.9:p===1?-.8:0);return e>=2*n+3.2&&e>=n+1;};
const botSovereign=(hand,p)=>bestTrump(hand).e>=(p===2?8.8:9.5);
//</ENGINE>
