const fs=require('fs');const html=fs.readFileSync(process.argv[2],'utf8');
const eng=html.match(/\/\/<ENGINE>([\s\S]*?)\/\/<\/ENGINE>/)[1];
const E=new Function(eng+';return {ORDER,newGame,deal,legalMoves,playCard,resolveTrick,scoreHand,botMove,botSellOffer,botBuys,bestTrump,choiceState,curWinner,botChoose,setContract,lampoSeq,BETC,totalHands};')();
const EV={};let n=0,decN=0,sold=0,gain=0;const HD=null;const seen={};const modes={};
for(let g=0;g<6000;g++){
  const G=E.newGame(1);const m=[0,0,2,1][g%4];if(m===1){G.choice=true;G.mult=2;}if(m===2){G.seq=E.lampoSeq();G.mult=.5;}G.diff='medium';G.tk={};if(m===4){G.own=true;G.mult=4;}if(m===5)G.mult=2;
  const TOT=E.totalHands(G);
  while(G.handIdx<TOT){
    let by=-1;
    if(G.choice||G.own){const cs=E.choiceState(G);if(!cs.forced&&!cs.opts.length)throw new Error('senza scelte');G.forceD=cs.forced?G.handIdx%4:cs.chooser;G.forceC=cs.forced||'no_tricks';E.deal(G);if(!cs.forced){const c=E.botChoose(G,cs.chooser,cs.opts);if(!cs.opts.includes(c))throw new Error('choice');G.forceC=c;E.setContract(G,c);by=cs.chooser;}}
    else{if(G.seq){G.forceC=G.seq[G.handIdx];G.forceD=G.handIdx%4;}E.deal(G);}
    G.bets=null;const c=G.contract;
    if(c==='domino'){let guard=0;while(!G.over){if(++guard>500)throw new Error('dom loop');const p=G.turn,l=E.legalMoves(G,p);if(!l.length){G.turn=(p+1)%4;continue;}E.playCard(G,p,E.botMove(G,p));}}
    else{
      if(c==='decl'){const d=G.dealer;let ch=d;const offer=E.botSellOffer(G.hands[d],d);
        if(offer){let high=offer,hp=-1,act=[1,2,3].map(k=>(d+k)%4);while(act.length&&!(act.length===1&&act[0]===hp)){for(const p of act.slice()){if(p===hp)continue;const nx=hp<0?high:high+1;if(nx<=13&&E.botBuys(G.hands[p],nx,p)){high=nx;hp=p;}else act=act.filter(x=>x!==p);if(act.length===1&&act[0]===hp)break;}}
          if(hp>=0){G.buyer=hp;G.sold=high;ch=hp;}}
        G.trump=E.bestTrump(G.hands[ch]).s;G.ee=Math.round(E.bestTrump(G.hands[ch]).e);G.leader=G.turn=ch;G.leader0=ch;}
      while(!G.over){const p=G.turn,l=E.legalMoves(G,p);if(!l.length)throw new Error('no legal');const k=E.botMove(G,p);if(!k||!l.some(x=>x.id===k.id))throw new Error('illegal '+c);if(E.playCard(G,p,k)){const f=c==='no_king_hearts'?'h13':c==='no_8_diamonds'?'d8':null,z=f&&G.trick.find(x=>x.card.id===f),w=E.curWinner(G).p;if(z&&z.p!==w){const o=EV[m]=EV[m]||{};o.cecchino=o.cecchino||[0,0];o.cecchino[0]++;}E.resolveTrick(G);}}
    }
    const pts=E.scoreHand(G);if(pts.some(v=>!Number.isFinite(v)))throw new Error('nan');
    if(c==='decl'){const w=seen[G.ee]=seen[G.ee]||[0,0];w[0]++;w[1]+=G.tricksWon[G.leader0];decN++;if(G.buyer!=null){sold++;gain+=G.tricksWon[G.buyer]-G.sold;}}
    for(let q=0;q<4;q++){const k=(n,s)=>{const o=EV[m]=EV[m]||{};o[n]=o[n]||[0,0];o[n][s>0?0:1]++;};
      const L=!!G.seq,full={no_tricks:L?-260:-325,no_hearts:L?-260:-325,no_kj:L?-260:-400,no_queens:L?-260:-300}[c];
      if(c.startsWith('no_')&&pts[q]===0)k('spettro_tutte',1);
      if(full){if(pts[q]===0)k('spettro_4mani',1);if(pts[q]<=full){k('spettro_4mani',-1);k('spettro_tutte',-1);}}
      if(c==='decl'){const own=(G.buyer==null?G.declarer:G.buyer)===q,w=G.tricksWon[q];if(w>=10)k('tiranno',1);if(own&&w<=3)k('tiranno',-1);if(own&&w<=2)k('tir<=2',-1);if(own&&w<=1)k('tir<=1',-1);if(w>=9)k('tir9',1);if(w>=8)k('tir8',1);
        if(G.buyer===q){k('banchiere',w>=G.sold?1:-1);}if(G.buyer!=null&&G.declarer===q&&G.tricksWon[G.buyer]<G.sold)k('banchiere',1);}
      if(c==='domino'){const oth=G.hands.reduce((a,h,i)=>a+(i===q?0:h.length),0);if(G.domWinner===q&&oth>=12)k('fulmine12',1);if(G.domWinner===q&&oth>=8)k('fulmine8',1);if(G.hands[q].length>=6)k('fulmine12',-1);if(G.hands[q].length>=5)k('dom>=5',-1);}
      if(c==='no_king_hearts'&&pts[q]<0)G.tk['a'+q]=1;if(c==='no_8_diamonds'&&pts[q]<0)G.tk['b'+q]=1;
    }
    pts.forEach((v,i)=>G.scores[i]+=v);if(c==='domino'&&G.dom==null)G.dom=G.scores.slice();G.history.push({c,pts,by});G.handIdx++;
  }
  if(G.scores.reduce((a,b)=>a+b,0)!==0)throw new Error('somma '+m+' '+G.scores);
  if(G.choice||G.own){for(let q=0;q<4;q++){const my=G.history.filter(h=>h.by===q);const d=my.filter(h=>h.c==='decl').length;if(my.length!==(G.own?13:6)||d!==(G.own?4:2))throw new Error('scelte '+q);}for(const k of new Set(E.ORDER)){const z=G.history.filter(h=>h.c===k).length,w=(k==='decl'?4:1)*(G.own?4:2);if(z!==w)throw new Error('conteggio '+k+' '+z);}}
  for(let q=0;q<4;q++){const k=(n,s)=>{const o=EV[m];o[n]=o[n]||[0,0];o[n][s>0?0:1]++;};if(G.tk['a'+q]&&G.tk['b'+q])k('cecchino',-1);const mn=Math.min(...G.scores),mx=Math.max(...G.scores);if(G.dom){if(G.dom[q]===Math.min(...G.dom)&&G.scores[q]===mx)k('ribaltone',1);if(G.dom[q]===Math.max(...G.dom)&&G.scores[q]===mn)k('ribaltone',-1);const below=G.dom.filter(x=>x>G.dom[q]).length;if(below>=2&&G.scores[q]===mx)k('ribalt_3o4',1);if(below<=1&&G.scores[q]===mn)k('ribalt_3o4',-1);}}
  modes[m]=(modes[m]||0)+1;n++;
}
console.log('ok partite',n,'somma sempre 0',JSON.stringify(modes),'dichiarazioni vendute',(sold/decN).toFixed(2),'guadagno medio del compratore in prese',(gain/sold).toFixed(2));
console.log('forza->prese',Object.keys(seen).map(k=>k+':'+(seen[k][1]/seen[k][0]).toFixed(1)+'('+seen[k][0]+')').join(' '));

for(const m in EV){const N=modes[m]*4;console.log({0:'KING',1:'SCELTA LIBERA',2:'LAMPO'}[m],'per giocatore ogni 100 partite');for(const k in EV[m])console.log('  ',k.padEnd(14),'+'+(EV[m][k][0]/N*100).toFixed(1),'-'+(EV[m][k][1]/N*100).toFixed(1));}
