const fs=require('fs');const html=fs.readFileSync(process.argv[2],'utf8');
const eng=html.match(/\/\/<ENGINE>([\s\S]*?)\/\/<\/ENGINE>/)[1];
const E=new Function(eng+';return {ORDER,newGame,deal,legalMoves,playCard,resolveTrick,scoreHand,botMove,botSellOffer,botBuys,botSovereign,bestTrump,choiceState,botChoose,setContract,lampoSeq,botBets,BETC,totalHands};')();
let n=0,bets=0,betWon=0;const modes={};
for(let g=0;g<2400;g++){
  const G=E.newGame(1);const m=g%4;if(m===1){G.choice=true;G.mult=2;}if(m===2){G.seq=E.lampoSeq();G.mult=.5;}if(m===3)G.diff='easy';
  const TOT=E.totalHands(G);
  while(G.handIdx<TOT){
    let by=-1;
    if(G.choice){const cs=E.choiceState(G);G.forceD=cs.chooser;G.forceC=cs.forced||'no_tricks';E.deal(G);if(!cs.forced){const c=E.botChoose(G,cs.chooser,cs.opts);if(!cs.opts.includes(c))throw new Error('choice');G.forceC=c;E.setContract(G,c);by=cs.chooser;}}
    else{if(G.seq){G.forceC=G.seq[G.handIdx];G.forceD=G.forceC==='decl'?G.scores.indexOf(Math.min(...G.scores)):G.handIdx%4;}E.deal(G);}
    G.bets=null;const c=G.contract;
    if(E.BETC.includes(c)){G.bets=[false,E.botBets(G,1),E.botBets(G,2),E.botBets(G,3)];}
    if(c==='domino'){let guard=0;while(!G.over){if(++guard>500)throw new Error('dom loop');const p=G.turn,l=E.legalMoves(G,p);if(!l.length){G.turn=(p+1)%4;continue;}E.playCard(G,p,E.botMove(G,p));}}
    else{
      if(c==='decl'){const d=G.dealer;let ch=d;const offer=E.botSellOffer(G.hands[d],d);
        if(offer){let high=offer,hp=-1,act=[1,2,3].map(k=>(d+k)%4);while(act.length&&!(act.length===1&&act[0]===hp)){for(const p of act.slice()){if(p===hp)continue;const nx=hp<0?high:high+1;if(nx<=13&&E.botBuys(G.hands[p],nx,p)){high=nx;hp=p;}else act=act.filter(x=>x!==p);if(act.length===1&&act[0]===hp)break;}}
          if(hp>=0){G.buyer=hp;G.sold=high;ch=hp;}}
        G.trump=E.bestTrump(G.hands[ch]).s;if(G.buyer==null)G.sovereign=E.botSovereign(G.hands[ch],ch);G.leader=G.turn=ch;}
      while(!G.over){const p=G.turn,l=E.legalMoves(G,p);if(!l.length)throw new Error('no legal');const k=E.botMove(G,p);if(!k||!l.some(x=>x.id===k.id))throw new Error('illegal '+c);if(E.playCard(G,p,k))E.resolveTrick(G);}
    }
    const pts=E.scoreHand(G);if(pts.some(v=>!Number.isFinite(v)))throw new Error('nan');
    if(G.bets)G.bets.forEach((b,i)=>{if(b){bets++;if(pts[i]>0)betWon++;}});
    pts.forEach((v,i)=>G.scores[i]+=v);G.history.push({c,pts,by});G.handIdx++;
  }
  modes[m]=(modes[m]||0)+1;n++;
}
console.log('ok games',n,JSON.stringify(modes),'bot bets',bets,'won',(betWon/bets).toFixed(2));
