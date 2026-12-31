const {chromium}=require('playwright');const F=process.argv[2];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1.5});const er=[];p.on('pageerror',e=>er.push(e.message));
// profilo vecchio: deve migrare senza perdere nulla
await p.addInitScript(()=>{if(!localStorage.getItem('king-royale-profile-v1'))localStorage.setItem('king-royale-profile-v1',JSON.stringify({rating:21300,kp2:1,elo:1184,games:74,wins:31,hands:820,arcade:7,perfect:22,slam:2,forced:7,architect:4,banker:9,cold:0,lampo:5,champ:1,pollo:3,broken:0,shame:{pollo:9}}))});
await p.goto('file://'+F);await p.waitForTimeout(500);
const R=await p.evaluate(()=>{
  const out=[],ok=(n,c,x)=>out.push((c?'ok   ':'ERRORE ')+n+(c?'':' -> '+JSON.stringify(x)));
  ok('migrazione',P.rank===3&&P.gr.perfect===3&&P.gr.banker===2&&P.sh.pollo===3&&P.shame===undefined&&titleNow().name==='Lupo di Picche',[P.rank,P.gr,P.sh,titleNow().name]);
  const N=(c,pts,o)=>Object.assign({c,n:0,pts,tw:3,tws:[3,3,3,4],buy:0,sov:false,by:-1},o||{});
  const play=(sc,H,T,x)=>{G=Object.assign(newGame(1),{diff:'medium',scores:sc,history:H,track:T||{}},x||{});return endGame();};
  const KP=()=>P.rating;
  // salita e protezione
  P.rating=41900;P.rank=3;P.prot=0;P.ws=0;P.khS=0;P.freeS=0;
  play([100,0,-50,-50],[]);ok('sale a Orso +1500',KP()===43400&&P.rank===4&&P.prot===3,[KP(),P.rank,P.prot]);
  const lose=()=>play([-300,100,100,100],[]);
  lose();ok('protetto 1',P.rank===4&&P.prot===2&&KP()===42350,[KP(),P.rank,P.prot]);
  lose();lose();ok('protetto fino a 3, sotto soglia',P.rank===4&&P.prot===0&&KP()===40250,[KP(),P.rank,P.prot]);
  const h=lose();ok('poi retrocede',P.rank===3&&/declassato/.test(h),[P.rank,h.slice(-200)]);
  P.rating=100;P.rank=0;lose();ok('mai sotto 0',KP()===0,KP());
  // sigillo su e giu, stessi King Points
  P.rating=50000;P.rank=4;P.prot=0;P.perfect=4;P.gr.perfect=1;P.hold={};
  bump('perfect',1);let a=KP();play([-1,-1,1,1],[]);const up=KP()-a;bump('perfect',-1);a=KP();play([-1,-1,1,1],[]);const dn=KP()-a;
  ok('Argento +250 e -250',up-dn===500&&P.gr.perfect===1,[up,dn,P.gr.perfect]);
  // consacrazione
  P.perfect=5;P.gr.perfect=2;P.hold={};for(let i=0;i<20;i++){P.rating=50000;play([100,0,0,-100],[]);}
  ok('Argento consacrato dopo 20',consOf('perfect')===2,P.hold.perfect);for(let i=0;i<9;i++)bump('perfect',-1);ok('non scende sotto 5',P.perfect===5,P.perfect);
  // calamita: 3 di fila si accende a 3, poi 4, poi giu fino a 0
  P.sh={};P.khS=0;const kh=y=>play([0,1,1,-2],[N('no_king_hearts',[y?-250:0,0,0,0])]);const s=[];
  kh(1);kh(1);s.push(P.sh.magnet||0);kh(1);s.push(P.sh.magnet);kh(1);s.push(P.sh.magnet);const five=kh(1);s.push(P.sh.magnet);kh(0);kh(0);s.push(P.sh.magnet);play([0,1,1,-2],[]);s.push(P.sh.magnet);kh(1);s.push(P.sh.magnet);kh(0);kh(0);kh(0);kh(0);s.push(P.sh.magnet);
  ok('Calamita 0,3,4,5,3,3,4,0',s.join()==='0,3,4,5,3,3,4,0',s);ok('Calamita a 5: -500',/5 di fila<\/span><b class="neg">−500/.test(five),five.slice(0,400));
  // pollo
  P.sh={};play([0,1,1,-2],[N('no_king_hearts',[-250,0,0,0]),N('no_8_diamonds',[-200,0,0,0])]);ok('Pollo a 3',P.sh.pollo===3,P.sh);kh(0);kh(0);kh(0);ok('Pollo spento',P.sh.pollo===0,P.sh);
  // serie
  P.ws=0;const W=()=>play([10,0,0,-10],[]);W();W();ok('3 vittorie +300',/In Serie: 3/.test(W()),0);W();ok('5 vittorie +1000',/In Serie: 5/.test(W())&&P.ws===0,P.ws);
  // vendetta e colpo doppio passando da handStats
  G=Object.assign(newGame(1),{track:{},contract:'no_king_hearts',tricksWon:[1,1,1,1],hands:[[],[],[],[]],handIdx:3});G.dump={p:2,w:0,id:'h13'};handStats([-250,0,0,0]);G.contract='no_8_diamonds';G.dump={p:0,w:2,id:'d8'};handStats([0,0,-200,0]);
  ok('Vendetta',G.track.venge===1,G.track);
  // una sola voce per Dichiarazione
  const items=(x)=>{G=Object.assign(newGame(1),{diff:'medium',scores:[1,0,0,-1],history:[N('decl',[0,0,0,0],x)],track:{}});return kingPoints(1,[]).items.slice(1).filter(i=>!/Generale/.test(i[0])).map(i=>i[0]+i[1]).join('|');};
  ok('Sovrano 11 prese',items({tw:11,tws:[11,1,1,0],sov:true})==='Chiamata del Sovrano150',items({tw:11,tws:[11,1,1,0],sov:true}));
  ok('Cappotto',items({tw:13,tws:[13,0,0,0],sov:true})==='Il Cappotto1000',0);
  ok('Promessa Infranta',items({tw:2,tws:[2,4,4,3],buy:3,pts:[-25,0,0,0]})==='Promessa Infranta-200',items({tw:2,tws:[2,4,4,3],buy:3}));
  ok('8 prese',items({tw:8,tws:[8,2,2,1]})==='7-9 prese in Dichiarazione25',items({tw:8,tws:[8,2,2,1]}));
  P.rating=96400;P.rank=5;P.prot=2;P.elo=1284;P.games=94;P.wins=41;P.perfect=22;P.slam=6;P.forced=7;P.comeback=1;P.banker=16;P.cold=0;P.lampo=41;P.champ=1;P.hold={perfect:[0,30,24,8,0,0]};SEALS.forEach(x=>{if(!x[3])P.gr[x[0]]=gradeOf(P[x[0]]);});P.sh={magnet:4,pollo:0,crash:2};P.magnet=2;P.pollo=3;P.crash=1;saveP();
  return out;});
console.log(R.join('\n'));
await p.reload();await p.waitForTimeout(600);await p.screenshot({path:'/tmp/d0.png'});await p.click('.nav [data-v="profile"]');await p.waitForTimeout(500);await p.screenshot({path:'/tmp/d1.png'});
await p.evaluate(()=>{const s=document.querySelector('.sheet');s.scrollTop=s.scrollHeight});await p.click('.medal >> nth=0');await p.waitForTimeout(300);await p.evaluate(()=>{const s=document.querySelector('.sheet');s.scrollTop=s.scrollHeight});await p.waitForTimeout(200);await p.screenshot({path:'/tmp/d2.png'});
console.log('errori pagina',JSON.stringify(er));await b.close()})();
