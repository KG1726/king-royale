/* King Royale: interfaccia, profilo, King Points, sigilli, modalità. Usa js/engine.js. */
/* ================= interfaccia ================= */
const $=id=>document.getElementById(id);
const NAMES=['Tu','Livia','Enzo','Marta'];
const FINALISTS=['Ottavio','Bianca','Ruggero','Fosca','Tancredi','Isotta','Lapo','Ginevra','Corrado','Elda'];
const SAVE='king-royale-v2',PREFS='king-royale-v1-prefs';
const inf=c=>(G&&G.seq?INFOL:INFO)[c];
const store={get(k){try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}},del(k){try{localStorage.removeItem(k);}catch(e){}}};
let G=null,tok=0,pick=null,fast=false,trickShown=0,restart=false,pendRej=null;
class Abort extends Error{}
class Restart extends Error{}
const sleep=ms=>{const t=tok;return new Promise((res,rej)=>setTimeout(()=>t!==tok?rej(new Abort()):restart?rej(new Restart()):res(),fast?ms*.45:ms));};
const save=()=>store.set(SAVE,{scores:G.scores,handIdx:G.handIdx,history:G.history,mult:G.mult,decretoUsed:G.decretoUsed,choice:G.choice,own:G.own,seq:G.seq,tour:G.tour,diff:G.diff,arcade:G.arcade,track:G.track});
const PKEY='king-royale-profile-v1';
const P=Object.assign({games:0,wins:0,hands:0,points:0,rating:0,arcade:1,perfect:0,slam:0,forced:0,ghost:0,martyr:0,architect:0,comeback:0,superWins:0,clean:0,cappotto:0,boia:0,banker:0,cold:0,lampo:0,pollo:0,broken:0,elo:1000},store.get(PKEY)||{});
if(P.architect){P.banker=(P.banker||0)+P.architect;P.architect=0;}
const saveP=()=>store.set(PKEY,P);
if(!P.kp2){P.rating=(P.rating||0)*10;P.kp2=1;}
let diff='medium';
const LOOK={view:['3d','alto'],hand:['ventaglio','due file'],felt:['rosso','smeraldo','blu','viola'],back:['oro','rosso','notte']};
const look={view:'3d',hand:'ventaglio',felt:'rosso',back:'oro'};
const LOOKN={view:{'3d':'In prospettiva','alto':'Dall\'alto'},hand:{'ventaglio':'A ventaglio','due file':'Su due file'},felt:{rosso:'Rosso',smeraldo:'Smeraldo',blu:'Blu',viola:'Viola'},back:{oro:'Oro',rosso:'Rosso',notte:'Notte'}};
function applyLook(){const d=document.body.dataset;d.view=look.view;d.felt=look.felt;d.back=look.back;}
let snd=true,AC=null,dealAnim=false,homeTab='gioca',P0={};
function av(i){
  let m,s;
  if(i===0){const t=titleOf(P.rating);m=t.mark;s=t.suit;}
  else{m=G&&G.diff==='easy'?'3':G&&G.diff==='hard'?'K':'J';s=['','h','s','d'][i];}
  return `<span class="av ${s&&red(s)?'red':''}">${m}${s?SYM[s]:''}</span>`;
}
function tone(f,d,type,vol,when,f2){
  try{
    if(!snd)return;
    if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;AC=new C();}
    if(AC.state==='suspended')AC.resume();
    const t=AC.currentTime+(when||0),o=AC.createOscillator(),g=AC.createGain();
    o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
    g.gain.setValueAtTime(vol||.1,t);g.gain.exponentialRampToValueAtTime(.001,t+d);
    o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.02);
  }catch(e){}
}
const SFX={
  card:()=>tone(420,.09,'triangle',.14,0,90),
  take:()=>tone(300,.14,'sine',.08,0,620),
  turn:()=>tone(880,.12,'sine',.05),
  deal:()=>{for(let k=0;k<8;k++)tone(520,.04,'triangle',.05,k*.07,220);},
  note:()=>tone(660,.1,'triangle',.06),
  good:()=>[523,659,784].forEach((f,k)=>tone(f,.18,'sine',.1,k*.12)),
  bad:()=>{tone(330,.2,'sawtooth',.05);tone(247,.32,'sawtooth',.05,.17);},
  win:()=>[523,659,784,1047].forEach((f,k)=>tone(f,.28,'triangle',.1,k*.14))
};
const DIFFN={easy:'Principiante',medium:'Intermedio',hard:'Esperto'};
const savePrefs=()=>store.set(PREFS,{fast,diff,snd,look});
const TITLES=[[100000,"L'Innominabile",'♛'],[68000,"L'Asso Sovrano",'A'],[48000,'Il Re Consacrato','K'],[32000,'La Dama Velata','Q'],[20000,'Il Fante Giurato','J'],[12000,'Il Dieci Alfiere','10'],[6000,"Il Sette d'Arme",'7'],[2000,'Lo Scarto Errante','3'],[0,'Il Due Mendico','2']];
const DIV=['s','c','d','h'];
function titleOf(r){
  const i=TITLES.findIndex(t=>r>=t[0]),t=TITLES[i],up=i>0?TITLES[i-1]:null;
  const full=(k,d)=>TITLES[k][1]+(k>=2?' di '+SNAME[DIV[d]]:'');
  if(i<2)return{name:t[1],rank:t[1],mark:t[2],suit:null,div:-1,min:t[0],next:up?[up[0],up[1]]:null};
  const span=(up[0]-t[0])/4,d=Math.min(3,Math.floor((r-t[0])/span));
  return{name:full(i,d),rank:t[1],mark:t[2],suit:DIV[d],div:d,min:Math.round(t[0]+d*span),next:d<3?[Math.round(t[0]+(d+1)*span),full(i,d+1)]:[up[0],full(i-1,0)]};
}
const TIERS=[[100,'Leggenda'],[40,'Diamante'],[15,'Oro'],[5,'Argento'],[1,'Bronzo']];
const SEALS=[
  ['perfect','Lo Spettro','Chiudi una mano negativa senza prendere penalità.'],
  ['slam','Il Tiranno','Fai 10 o più prese in una mano di Dichiarazione.'],
  ['forced','Il Cecchino','Scarica il Re di Cuori o l\'8 di Quadri su un avversario.'],
  ['comeback','Il Ribaltone','Sei ultimo dopo il Domino e vinci la partita.'],
  ['banker','Il Banchiere','Compra una dichiarazione e mantieni le prese promesse, oppure vendila a chi poi non le mantiene.'],
  ['cold','Sangue Freddo','Riesci in una Chiamata del Sovrano.'],
  ['lampo','Lampo','Chiudi il Domino quando agli altri restano almeno 12 carte.'],
  ['champ','Il Campione','Vinci un torneo a 16.'],
  ['pollo','Il Pollo','Prendi Re di Cuori e 8 di Quadri nella stessa partita. Il marchio resta acceso per 10 partite: se non ci ricaschi si spegne.',1],
  ['broken','Cuore Infranto','Prendi tutte e 13 le cuori in No Cuori. Il marchio resta acceso per 10 partite: se non ci ricaschi si spegne.',1]];
function arcadeObjective(level){
  const zero=(h,c)=>{const e=h.find(x=>x.c===c);return !e||e.pts[0]>=0;};
  if(level===1)return{description:'Vinci la partita piazzandoti al primo posto.',check:w=>w};
  const t=Math.floor(level/10)*10+(level%10)*5,cy=level%5;
  if(cy===1)return{description:`Vinci la partita con un punteggio finale superiore a ${t}.`,check:(w,sc)=>w&&sc>t};
  if(cy===2){const c=level<20?'no_king_hearts':level<40?'no_hearts':level<60?'no_queens':'no_kj';
    return{description:`Vinci la partita senza prendere penalità nella mano ${INFO[c].name}.`,check:(w,sc,h)=>w&&zero(h,c)};}
  if(cy===3)return{description:`Vinci la partita con un punteggio superiore a ${t+15}.`,check:(w,sc)=>w&&sc>t+15};
  if(cy===4){const a=level<50?'no_kj':'no_last_two',b=level<50?'no_8_diamonds':'no_queens';
    return{description:`Vinci schivando le penalità in ${INFO[a].name} e ${INFO[b].name}.`,check:(w,sc,h)=>w&&zero(h,a)&&zero(h,b)};}
  return{description:'Arriva primo e chiudi in positivo (punteggio sopra 0).',check:(w,sc)=>w&&sc>0};
}
function handStats(pts){
  const c=G.contract;P.hands++;
  if(c.startsWith('no_')&&pts[0]>=0)P.perfect++;
  if(c==='decl'&&G.tricksWon[0]>=10)P.slam++;
  if(c==='decl'&&G.buyer===0&&G.tricksWon[0]>=G.sold)P.banker++;
  if(c==='decl'&&G.tricksWon[0]===13)P.cappotto++;
  if(c==='decl'&&G.declarer===0&&G.buyer!=null&&G.tricksWon[G.buyer]<G.sold)P.banker++;
  if(c==='decl'&&G.sovereign&&G.declarer===0&&G.buyer==null&&G.tricksWon[0]>=10)P.cold++;
  if(c==='domino'&&!G.seq&&G.domWinner===0&&G.hands.reduce((a,h)=>a+h.length,0)>=12)P.lampo++;
  if(c==='no_hearts'&&pts[0]===-13*vals(G).h){P.broken++;(P.shame=P.shame||{}).broken=11;}
  if(G.handIdx<totalHands(G)){const sc=G.scores;
    if(sc.every((v,i)=>i===0||v<sc[0]))G.track.everFirst=true;
    if(c==='domino'&&G.handIdx<=13&&sc.every((v,i)=>i===0||v>sc[0]))G.track.lastAfterDomino=true;}
  saveP();
}
/* King Points come da "Le Leggi dell'Arena": Punti Vittoria (base del tavolo) + Punti Abilità */
function kingPoints(place){
  const sc=G.scores,H=G.history,v=vals(G),items=[],add=(t,x)=>{if(x)items.push([t,x]);},pos=sc[0]>=0;
  const B={easy:[500,200],medium:[1500,600],hard:[4000,1600]}[G.diff]||[1500,600],len=G.mult||1;
  const wp=place===1?B[0]:place===2?(pos?.2*B[0]:-.5*B[1]):place===3?(pos?.05*B[0]:-.75*B[1]):-B[1];
  add(place===1?'Il Trionfatore':place===4?'Lo Sconfitto':pos?'Il Sopravvissuto':'Il Caduto',Math.round(wp*len));
  const FULL={no_tricks:[-13*v.t,75],no_hearts:[-13*v.h,60],no_kj:[-4*(v.K+v.J),40],no_queens:[-4*v.Q,30]};
  const negs=H.filter(h=>h.c.startsWith('no_')),dec=H.filter(h=>h.c==='decl'&&h.tw!=null);
  let def=0,crash=0;
  negs.forEach(h=>{const f=FULL[h.c];if(!f)return;if(h.pts[0]>=0)def+=f[1];else if(h.pts[0]<=f[0])crash-=f[1];});
  /* L'Intoccabile prende il posto delle singole Difese Perfette */
  if(!G.seq&&negs.length>=7&&negs.every(h=>h.pts[0]>=0))add(`L'Intoccabile`,1000);else add('La Difesa Perfetta',def);
  /* in una Dichiarazione vale una sola voce; la Promessa Infranta e il Sovrano fallito cancellano i bonus */
  const D={};dec.forEach(h=>{
    const o=[];
    if(h.buy>0&&h.tw<h.buy)o.push(['Promessa Infranta',-200]);
    else if(h.sov&&h.tw<10)o.push(['Chiamata del Sovrano',-150]);
    else{
      if(h.tw===13)o.push(['Il Cappotto',1000]);
      if(h.sov)o.push(['Chiamata del Sovrano',150]);
      if(h.buy>0&&h.tw>=h.buy+5)o.push(['Il Mercenario',100]);
      if(h.tw>=10)o.push(['10-12 prese in Dichiarazione',75]);else if(h.tw>=7)o.push(['7-9 prese in Dichiarazione',25]);}
    if(o.length){const b=o.reduce((x,y)=>y[1]>x[1]?y:x);D[b[0]]=(D[b[0]]||0)+b[1];}});
  Object.keys(D).forEach(k=>add(k,D[k]));
  const posH=H.filter(h=>h.c==='decl'||h.c==='plus_tricks');
  if(posH.length&&posH.every(h=>h.tws)){const t=[0,1,2,3].map(i=>posH.reduce((a,h)=>a+h.tws[i],0));if(t.every((x,i)=>i===0||x<t[0]))add(`Generale d'Armata`,150);}
  /* Scelta Libera: chi toglie agli altri il Domino o La Più Prese del mazzo comune */
  if(G.choice)H.filter(h=>h.by===0&&(h.c==='domino'||h.c==='plus_tricks')).forEach(h=>{
    const a=h.c==='domino'?h.pts:h.tws,o=a.slice(1);
    add(`${INFO[h.c].name} scelto da te`,o.every(x=>x<a[0])?100:o.every(x=>x>a[0])?-200:0);});
  add('Scommesse',H.filter(h=>h.bet&&h.bet[0]).reduce((a,h)=>a+(h.pts[0]>=0?50:-100),0));
  /* Lo Zimbello Reale e gli Schianti non si sommano: vale il più pesante */
  let zim=0;if(negs.length){const t=[0,1,2,3].map(i=>negs.reduce((a,h)=>a+h.pts[i],0));if(t.every((x,i)=>i===0||x>t[0]))zim=-100;}
  if(zim<crash)add('Lo Zimbello Reale',zim);else add('Lo Schianto',crash);
  if(G.tour&&G.tour.stage===2&&place<=2)add(place===1?'Campione del torneo':'Finalista',place===1?1000:200);
  return{items,mult:1,total:items.reduce((a,x)=>a+x[1],0)};
}
/* ELO a quattro: confronto con ciascun avversario; i bot hanno un ELO fisso per difficoltà */
function eloDelta(){
  const me=P.elo||1000,bot={easy:800,medium:1000,hard:1200}[G.diff]||1000,sc=G.scores;let s=0;
  for(let i=1;i<4;i++)s+=(sc[0]>sc[i]?1:sc[0]===sc[i]?.5:0)-1/(1+Math.pow(10,(bot-me)/400));
  return Math.round(40*(G.seq?.6:1)*s/3);
}
function endGame(){
  const sc=G.scores,place=1+sc.filter(v=>v>sc[0]).length,win=place===1;
  const K=kingPoints(place),E=eloDelta();let d=K.total,arc='';
  P.games++;P.points+=sc[0];
  /* le vergogne si scontano: restano accese per 10 partite */
  P.shame=P.shame||{};['pollo','broken'].forEach(k=>{if(P.shame[k]>0)P.shame[k]--;});
  if(win){P.wins++;if(G.mult===4)P.superWins++;if(!G.track.everFirst)P.ghost++;if(G.track.lastAfterDomino)P.comeback++;}
  const negH=G.history.filter(h=>h.c.startsWith('no_')),took=c=>G.history.some(h=>h.c===c&&h.pts[0]<0);
  if(negH.length>=7&&negH.every(h=>h.pts[0]>=0))P.clean++;
  if(took('no_king_hearts')&&took('no_8_diamonds')){P.pollo++;P.shame.pollo=10;}
  if(G.arcade){const o=arcadeObjective(G.arcade);
    if(o.check(win,sc[0],G.history)){if(P.arcade===G.arcade&&P.arcade<100)P.arcade++;
      arc=`<p><b class="pos">Obiettivo raggiunto.</b> ${G.arcade<100?'Sali al livello '+P.arcade+'.':'Hai completato l\'Arcade.'}</p>`;}
    else arc=`<p><b class="neg">Obiettivo mancato.</b> ${o.description}</p>`;}
  if(G.tour&&G.tour.stage===2&&win)P.champ=(P.champ||0)+1;
  /* Forgiatura: ogni sigillo che sale di grado in questa partita dà King Points */
  const tierIdx=n=>TIERS.filter(t=>n>=t[0]).length,TB=[0,100,250,600,1500,4000];let forge=0;
  SEALS.forEach(x=>{if(x[3])return;const a=tierIdx(P0[x[0]]||0),b=tierIdx(P[x[0]]||0);for(let k=a+1;k<=b;k++)forge+=TB[k];});
  if(forge){d+=forge;K.items.push(['Forgiatura dei sigilli',forge]);}
  const before=titleOf(P.rating).name;P.rating=Math.max(0,P.rating+d);P.elo=Math.max(100,(P.elo||1000)+E);const after=titleOf(P.rating).name;
  saveP();
  return arc+`<div class="eyebrow">King Points</div><div class="recap">${K.items.map(x=>`<div><span>${x[0]}</span><b class="${cls(x[1])}">${sgn(x[1])}</b></div>`).join('')}<div><span>Totale${K.mult!==1?' (×'+String(K.mult).replace('.',',')+')':''}</span><b class="${cls(d)}">${sgn(d)} KP</b></div><div><span>ELO</span><b>${P.elo} <em class="${cls(E)}">${sgn(E)}</em></b></div></div><p>Hai ${P.rating} King Points.${after!==before?(d<0?` Sei stato declassato: ora sei <b>${after}</b>.`:` Nuovo titolo: <b>${after}</b>.`):''}</p>`;
}
const HEARTP='M24 40 L9 24 A8.5 8.5 0 0 1 24 15 A8.5 8.5 0 0 1 39 24 Z';
const SEALICO={
  perfect:['M17 7 h14 a4 4 0 0 1 4 4 v26 a4 4 0 0 1 -4 4 h-14 a4 4 0 0 1 -4 -4 v-26 a4 4 0 0 1 4 -4 Z','','','4 5'],
  slam:['M11 42 L29 18 M27 12 a6.5 6.5 0 1 0 13 0 a6.5 6.5 0 1 0 -13 0 M33.5 2 v4 M31.5 4 h4 M20 24 l6 5 M8 39 l6 5'],
  forced:['M9 24 a15 15 0 1 0 30 0 a15 15 0 1 0 -30 0 M24 4 v8 M24 36 v8 M4 24 h8 M36 24 h8','M24 31 L17.5 24.5 A3.8 3.8 0 0 1 24 20.5 A3.8 3.8 0 0 1 30.5 24.5 Z','#d62839'],
  wins:['M24 44 C12 38 9 28 9 12 L24 7 L39 12 C39 28 36 38 24 44 Z M17 27 L16 17 L21 21 L24 15 L27 21 L32 17 L31 27 Z'],
  ghost:['M6 18 Q24 9 42 18 Q42 33 31 33 Q26 33 24 26 Q22 33 17 33 Q6 33 6 18 Z M13 22 q4 -3 7 1 M28 23 q3 -4 7 -1'],
  martyr:[HEARTP+' M24 3 V45 M17 9 H31'],
  architect:['M21 9 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0 M23 12 L12 41 M25 12 L36 41 M15 33 Q24 39 33 33'],
  comeback:['M12 6 H36 M12 42 H36 M15 6 C15 19 33 29 33 42 M33 6 C33 19 15 29 15 42','M19 39 Q24 31 29 39 Z','#f2b84b'],
  superWins:['M8 32 L6 12 L17 22 L24 8 L31 22 L42 12 L40 32 Z','M24 35 Q19 42 24 45 Q29 42 24 35 Z','#d62839'],
  clean:['M15 43 H31 M16 43 V26 L11 20 a3 3 0 0 1 5 -3 l2 3 V10 a2.5 2.5 0 0 1 5 0 V20 V7 a2.5 2.5 0 0 1 5 0 V20 V10 a2.5 2.5 0 0 1 5 0 V30 Q33 39 30 43'],
  cappotto:['M18 7 Q24 11 30 7 L42 40 L36 35 L30 42 L24 35 L18 42 L12 35 L6 40 Z'],
  boia:['M24 5 V44 M20 44 H28 M24 12 Q13 8 7 12 Q12 21 7 31 Q13 35 24 30 M24 12 Q35 8 41 12 Q36 21 41 31 Q35 35 24 30'],
  banker:['M9 24 a15 15 0 1 0 30 0 a15 15 0 1 0 -30 0 M24 15 L31 24 L24 33 L17 24 Z'],
  cold:[HEARTP+' M24 20 V34 M18 23.5 L30 30.5 M30 23.5 L18 30.5'],
  lampo:['M27 5 L12 27 H22 L19 43 L36 20 H26 Z'],
  champ:['M15 8 H33 V17 A9 9 0 0 1 15 17 Z M15 11 H9 Q9 19 16 20 M33 11 H39 Q39 19 32 20 M24 26 V34 M16 40 H32'],
  pollo:['M36 8 C18 10 10 24 12 40 C26 36 38 26 36 8 Z M12 40 L29 19'],
  broken:[HEARTP+' M24 15 L20 23 L27 27 L22 36']};
const RINGC={Bronzo:'bronze',Argento:'silver',Oro:'gold',Diamante:'diamond',Leggenda:'legend'};
function sealTip(el){document.querySelectorAll('.medal.sel').forEach(x=>x.classList.remove('sel'));el.classList.add('sel');const t=document.getElementById('sealInfo');if(t)t.innerHTML='<b>'+el.dataset.n+'</b> '+el.dataset.d;}
function medal(x){
  const n=P[x[0]]||0,ti=TIERS.find(t=>n>=t[0]),nx=TIERS.slice().reverse().find(t=>n<t[0]),ic=SEALICO[x[0]]||[''],sh=!!x[3];
  const left=sh?((P.shame||{})[x[0]]||0):0;
  const ring=sh?(left?'shame':'off'):ti?RINGC[ti[1]]:'off';
  const lab=sh?(left?(left===1?'Ancora 1 partita':'Ancora '+left+' partite'):n?'Scontato':'Mai successo'):ti?ti[1]:'Da sbloccare';
  return `<button type="button" class="medal ${ring}" onclick="sealTip(this)" data-n="${x[1].replace(/"/g,'&quot;')}" data-d="${x[2].replace(/"/g,'&quot;')}"><span class="ring"><span class="face"><svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${ic[1]?`<path d="${ic[1]}" fill="${ic[2]}" stroke="none"/>`:''}<path d="${ic[0]}"${ic[3]?` stroke-dasharray="${ic[3]}"`:''}/></svg></span></span><b>${x[1]}</b><em>${lab}</em><small>${sh?(n===1?'1 volta in tutto':n+' volte in tutto'):n+(nx?' / '+nx[0]:'')}</small></button>`;}
function profileSheet(){
  const t=titleOf(P.rating),pct=t.next?Math.round(100*(P.rating-t.min)/(t.next[0]-t.min)):100,nf=n=>Number(n).toLocaleString('it-IT');
  const got=SEALS.filter(x=>(P[x[0]]||0)>0&&!x[3]).length,tot=SEALS.filter(x=>!x[3]).length;
  return `<div class="prof"><div class="phead"><span class="pav">${NAMES[0][0]}</span><div><h2>Il tuo profilo</h2><span>${nf(P.games)} partite · ${nf(P.wins)} vittorie</span></div></div>`+
    `<div class="plevel"><div class="pcard3"><i aria-hidden="true"></i><div class="pc ${t.suit&&red(t.suit)?'red':''}"><span class="r">${t.mark}${t.suit?`<small>${SYM[t.suit]}</small>`:''}</span><span class="big" aria-hidden="true">${t.suit?SYM[t.suit]:'♛'}</span></div></div>`+
    `<div class="pl"><span class="eyebrow">Titolo</span><b>${t.name}</b><div class="bar"><i style="width:${pct}%"></i></div><span>${nf(P.rating)} King Points${t.next?` · ne mancano ${nf(t.next[0]-P.rating)} per ${t.next[1]}`:''}</span></div></div>`+
    `<div class="ladder">${TITLES.slice().reverse().map(x=>`<span class="${x[1]===t.rank?'cur':P.rating>=x[0]?'done':''}">${x[2]}</span>`).join('')}</div>${t.suit?`<div class="ladder div">${DIV.map((x,k)=>`<span class="${k===t.div?'cur':k<t.div?'done':''}">${SYM[x]} ${SNAME[x]}</span>`).join('')}</div>`:''}`+
    `<div class="stats three">${[['King Points',nf(P.rating)],['ELO',nf(P.elo||1000)],['Arcade',P.arcade+'/100']].map(x=>`<div><b>${x[1]}</b><span>${x[0]}</span></div>`).join('')}</div>`+
    `<div class="pmini"><span><b>${nf(P.games)}</b> partite</span><span><b>${nf(P.wins)}</b> vittorie</span><span><b>${nf(P.hands)}</b> mani</span></div>`+
    `<div class="psec"><h3>Sigilli</h3><span>${got} di ${tot} ottenuti</span></div><div class="medals">${SEALS.filter(x=>!x[3]).map(medal).join('')}</div>`+
    `<div class="psec"><h3>Sigilli della vergogna</h3></div><div class="medals">${SEALS.filter(x=>x[3]).map(medal).join('')}</div>`+
    `<p id="sealInfo" class="sealinfo" aria-live="polite">Tocca un sigillo per sapere come si ottiene.</p>`+
    `<p class="pnote">I progressi sono salvati solo su questo dispositivo.</p></div>`;
}
const sgn=n=>(n>0?'+':n<0?'−':'')+Math.abs(n);
const cls=n=>n>0?'pos':n<0?'neg':'';
const red=s=>s==='h'||s==='d';
const cardHTML=(c,extra)=>`<button type="button" class="card ${red(c.s)?'red':''} ${extra||''}" data-id="${c.id}" data-s="${SYM[c.s]}" aria-label="${rl(c.r)} di ${SNAME[c.s]}"><span class="r">${rl(c.r)}</span><span class="u">${SYM[c.s]}</span></button>`;
const cardName=c=>rl(c.r)+SYM[c.s];

function setStatus(t,warn){const s=$('status');s.textContent=t||'';s.className=warn?'warn':/^Tocca a te/.test(t||'')?'mine':'';}
function contractLabel(){
  if(!G||!G.contract)return 'King Royale';
  if(G.picking)return 'Scegli la mano';
  let n=inf(G.contract).name;
  if(G.contract==='decl'){n+=G.own?'':G.choice?' '+Math.min(8,G.history.filter(h=>h.c==='decl').length+(G.done?0:1))+'/8':' '+(G.seq?G.handIdx-2:G.handIdx%13-7)+'/4';if(G.trump)n=SYM[G.trump]+' '+n;if(G.sovereign)n+=' ♛';}
  return n;}
function subLine(i,live){
  if(G.contract==='domino')return G.hands[i].length+' carte';
  const goal=G.buyer===i?'/'+G.sold:(G.sovereign&&G.declarer===i?'/10':'');
  return 'Prese '+G.tricksWon[i]+goal+(live[i]?` · <span class="${cls(live[i])}">${sgn(live[i])}</span>`:'');}
function renderAll(){
  const inHand=G&&G.hands&&!G.done;
  $('hContract').textContent=contractLabel();
  $('hMeta').textContent=G&&G.contract?`${G.tour?(G.tour.stage===2?'Finale · ':'Torneo · '):''}${G.arcade?'Arcade '+G.arcade+' · ':''}Mano ${Math.min(G.handIdx+1,totalHands(G))}/${totalHands(G)}${G.picking?'':' · '+inf(G.contract).val}`:'King Royale';
  const live=inHand?scoreHand(G):[0,0,0,0];
  const top=G?Math.max(...G.scores):0,lead=G&&G.history.length&&G.scores.filter(v=>v===top).length===1?G.scores.indexOf(top):-1;
  for(let i=1;i<4;i++){
    const el=$('seat'+i);
    el.className='seat'+(inHand&&!G.over&&G.turn===i?' on':'');
    const sc=G?G.scores[i]:0,k=inHand?Math.max(0,Math.min(6,Math.ceil(G.hands[i].length/13*6))):0;let fan='';
    for(let j=0;j<k;j++)fan+=`<span style="left:${(22-(k-1)*3.5+j*7).toFixed(1)}px;transform:rotate(${(j-(k-1)/2)*8}deg)"></span>`;
    el.innerHTML=`<div class="avc">${NAMES[i][0]}${lead===i?'<u>♛</u>':''}</div><div class="n">${NAMES[i]}${inHand&&G.bets&&G.bets[i]?'<i>S</i>':''}${inHand&&G.dealer===i?'<i>M</i>':''}<b class="${cls(sc)}">${sc}</b></div>${inHand?`<div class="fanb" aria-hidden="true">${fan}</div>`:''}<div class="s">${inHand?subLine(i,live):'&nbsp;'}</div>`;
  }
  const me=$('me');
  me.className=inHand&&!G.over&&G.turn===0?'on':'';
  const ms=G?G.scores[0]:0;
  me.innerHTML=`<span class="avc">${NAMES[0][0]}${lead===0?'<u>♛</u>':''}</span><span class="mi"><em>${NAMES[0]}${inHand&&G.bets&&G.bets[0]?' <i>S</i>':''}${inHand&&G.dealer===0?' <i>M</i>':''}</em><small>${inHand?subLine(0,live):''}</small></span><b class="${cls(ms)}">${ms}</b>`;
  const dom=inHand&&G.contract==='domino';
  $('table').classList.toggle('dom',!!dom);
  $('domino').hidden=!dom;$('trick').hidden=!!dom;
  if(dom)renderDomino();else renderTrick();
  renderHand();
}
function renderHand(){
  const el=$('hand');
  if(!G||!G.hands||G.done){el.innerHTML='';el.className='';el.style.height='';return;}
  const h=G.hands[0],n=h.length,W=el.clientWidth||340,VH=window.innerHeight||780,cw=Math.min(W*.19,VH*.135,104);
  const step=n>1?Math.min(cw*.66,(W-cw-36)/(n-1)):0,x0=(W-(cw+step*(n-1)))/2;
  el.style.setProperty('--cw',cw.toFixed(1)+'px');el.style.height=(cw*1.42+52).toFixed(0)+'px';
  el.className=(pick?'picking':'')+(dealAnim?' deal':'');
  if(look.hand==='due file'){
    const per=n>7?Math.ceil(n/2):n,rows=n>per?2:1,c2=Math.min((W-6*4)/7,VH*.105,84),rh=c2*1.42+6;
    el.style.setProperty('--cw',c2.toFixed(1)+'px');el.style.height=(rows*rh+12).toFixed(0)+'px';
    el.innerHTML=h.map((c,k)=>{const ok=pick&&pick.ids.has(c.id),r=k<per?0:1,m=r?n-per:per,j=r?k-per:k,x=(W-(m*c2+(m-1)*4))/2+j*(c2+4);
      return cardHTML(c,ok?'ok':'').replace('<button',`<button style="--i:${k};left:${x.toFixed(1)}px;top:${(8+r*rh).toFixed(0)}px;transform:${ok?'translateY(-6px)':'none'}"`);}).join('');
    return;
  }
  el.innerHTML=h.map((c,k)=>{const ok=pick&&pick.ids.has(c.id),a=(k-(n-1)/2)*1.5;
    return cardHTML(c,ok?'ok':'').replace('<button',`<button style="--i:${k};left:${(x0+step*k).toFixed(1)}px;transform:rotate(${a}deg)${ok?' translateY(-20px)':''}"`);}).join('');
}
function renderTrick(){
  const el=$('trick'),t=G&&G.trick?G.trick:[];
  if(t.length<trickShown||!t.length){el.innerHTML='';el.classList.remove('collect');trickShown=0;}
  for(let i=trickShown;i<t.length;i++){
    const d=document.createElement('div');d.className='tc t'+t[i].p;d.innerHTML=cardHTML(t[i].card);el.appendChild(d);}
  trickShown=t.length;
}
function renderDomino(){
  const hand=G.hands[0];
  $('domino').innerHTML=['d','h','c','s'].map(s=>{
    const b=G.board[s];let cells='';
    for(let v=1;v<=13;v++){
      const r=v===1?14:v,inb=!!b[v];
      const next=!inb&&G.domStarted&&dominoPlayable(G,{s,r})&&hand.some(c=>c.s===s&&c.r===r);
      cells+=`<div class="dc ${inb?'in':''} ${inb&&red(s)?'red':''} ${G.domLast===s+r?'new':''} ${next?'next':''}">${rl(r)}</div>`;}
    return `<div class="drow"><div class="dl" style="color:${red(s)?'#ff8a80':'#fff'}">${SYM[s]}</div>${cells}</div>`;
  }).join('');
  G.domLast=null;
}

/* prompts */
function ask(html){
  const t=tok,p=$('panel');
  return new Promise((res,rej)=>{pendRej=rej;p.innerHTML=html;p.hidden=false;
    p.onclick=e=>{const b=e.target.closest('[data-v]');if(!b||t!==tok)return;p.hidden=true;p.onclick=null;pendRej=null;res(b.dataset.v);};});
}
async function note(html,ms){const p=$('panel');p.onclick=null;SFX.note();p.innerHTML=html;p.hidden=false;try{await sleep(ms);}finally{p.hidden=true;}}
function askModal(html){
  const t=tok,m=$('modal');
  return new Promise(res=>{m.className='';m.innerHTML=`<div class="sheet">${html}</div>`;m.hidden=false;
    m.onclick=e=>{const b=e.target.closest('[data-v]');if(!b||t!==tok)return;m.hidden=true;m.onclick=null;res(b.dataset.v);};});
}
function info(html){
  const m=$('modal'),busy=!m.hidden;if(busy)return;
  m.className='';m.innerHTML=`<div class="sheet">${html}<button class="btn ghost" type="button" data-close>Chiudi</button></div>`;m.hidden=false;
  m.onclick=e=>{const a=e.target.closest('[data-act]');
    if(a){menuAct(a.dataset.act);return;}
    if(e.target===m||e.target.closest('[data-close]')){m.hidden=true;m.onclick=null;}};
}
function humanPick(legal){
  return new Promise((res,rej)=>{pendRej=rej;pick={ids:new Set(legal.map(c=>c.id)),res};renderHand();});
}
$('hand').addEventListener('click',e=>{
  const b=e.target.closest('.card');if(!b||!pick)return;
  const id=b.dataset.id,card=G.hands[0].find(c=>c.id===id);
  if(!pick.ids.has(id)){b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake');setStatus(whyIllegal(G,0,card),true);return;}
  const r=pick.res;pick=null;pendRej=null;r(card);
});

/* fasi di gioco */
async function intro(){
  const c=G.contract,i=inf(c),bet=BETC.includes(c);
  const v=await ask(`<div class="eyebrow">Mano ${G.handIdx+1} di ${totalHands(G)} · ${G.chosenBy>=0?(G.chosenBy===0?'scelta da te':'scelta da '+NAMES[G.chosenBy]):'mazziere '+NAMES[G.dealer]}</div><h2>${i.name}</h2><div class="val">${i.val}</div><p>${i.desc}</p>${bet?'<button class="btn ghost" type="button" data-v="bet">Scommetto: zero penalità<small>+50 o −100 King Points</small></button>':''}<button class="btn" type="button" data-v="go">Gioca</button>`);
  if(bet){G.bets=[v==='bet',false,false,false];renderAll();}
}
async function chooseContract(cs){
  const p=cs.chooser,opts=cs.opts;let c;G.picking=true;renderAll();
  const txt=G.own?`Ti ${cs.left===1?'resta 1 mano':'restano '+cs.left+' mani'} da scegliere, tutte tue.`:`Ti ${4-cs.myCom===1?'resta 1 mano comune':'restano '+(4-cs.myCom)+' mani comuni'} e ${2-cs.myDec===1?'1 Dichiarazione':(2-cs.myDec)+' Dichiarazioni'}. Le mani comuni le gioca chi le sceglie per primo.`;
  if(opts.length===1){c=opts[0];await sleep(300);}
  else if(p===0)c=await ask(`<div class="eyebrow">Sei il mazziere · mano ${G.handIdx+1} di ${totalHands(G)}</div><h2>Scegli la mano</h2><p>${txt}</p><div class="picks">${opts.map(o=>`<button class="btn ${o==='decl'?(opts.length%2?'wide':''):'ghost'}" type="button" data-v="${o}">${INFO[o].name}<small>${INFO[o].val}${cs.rest&&o!=='decl'&&cs.rest(o)===1?' · ultima':''}</small></button>`).join('')}</div>`);
  else{setStatus(NAMES[p]+' sceglie la mano…');await sleep(1200);c=botChoose(G,p,opts);}
  G.picking=false;G.forceC=c;G.chosenBy=p;setContract(G,c);renderAll();
}
const suitButtons=()=>`<div class="suits">${SUITS.map(s=>`<button type="button" class="${red(s)?'red':''}" data-v="${s}">${SYM[s]}<small>${SNAME[s]}</small></button>`).join('')}</div>`;
async function pickTrump(title,o){
  let sov=false;
  for(;;){
    const v=await ask(`<div class="eyebrow">${title}</div><h2>Scegli la briscola</h2>${suitButtons()}`+
      (o.sov?`<button class="btn ghost" type="button" data-v="sov">${sov?'♛ Chiamata del Sovrano attiva (tocca per togliere)':'Chiamata del Sovrano: 10 prese<small>+150 o −150 King Points</small>'}</button>`:'')+
      (o.sell?`<button class="btn ghost" type="button" data-v="sell">Vendi la dichiarazione</button>`:''));
    if(v==='sov'){sov=!sov;continue;}
    return {v,sov};
  }
}
async function weakRedeal(){
  for(let n=0;n<3;n++){
    let who=-1;
    for(let p=0;p<4&&who<0;p++){const f=strength(G.hands[p]);
      if(f>=4)continue;
      if(p!==0)who=p;
      else if((await ask(`<div class="eyebrow">Scelta passaggio</div><h2>Carte deboli</h2><p>Le tue carte per la Dichiarazione sono molto deboli (forza ${f}, il minimo è 4). Vuoi passarle e far ridare le carte?</p><div class="row"><button class="btn ghost" type="button" data-v="n">Le tengo</button><button class="btn" type="button" data-v="y">Passo</button></div>`))==='y')who=0;}
    if(who<0)return;
    await note(`<div class="eyebrow">Dichiarazione</div><h2>${NAMES[who]} ${who===0?'passi':'passa'} le carte</h2><p>Mano troppo debole: si ridanno le carte.</p>`,1500);
    deal(G);renderAll();
  }
}
async function trumpPhase(){
  const d=G.dealer;let chooser=d,offer=0;
  const pr=n=>n+' '+(n===1?'presa':'prese');
  if(d===0){
    const r=await pickTrump('Sei il mazziere',{sov:true,sell:true});
    if(r.v==='sell')offer=+(await ask(`<div class="eyebrow">Vendi la dichiarazione</div><h2>Quante prese vendi?</h2><p>Chi compra ti deve quelle prese a fine mano, da ${vals(G).decl} punti l'una. In cambio sceglie la briscola e apre.</p><div class="nums">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<button class="btn" type="button" data-v="${n}">${n}</button>`).join('')}</div>`));
    else{G.trump=r.v;G.sovereign=r.sov;}
  }else{
    setStatus(NAMES[d]+' decide la briscola…');await sleep(900);
    offer=botSellOffer(G.hands[d],d);
    if(!offer){G.trump=bestTrump(G.hands[d]).s;}
  }
  if(offer){
    let high=offer,highP=-1,active=[1,2,3].map(k=>(d+k)%4);
    const log=[`<span><b>${NAMES[d]}</b> ${d===0?'vendi':'vende'} ${pr(offer)}</span>`];
    const show=()=>`<div class="eyebrow">Asta della dichiarazione</div><div class="log">${log.join('')}</div>`;
    await note(show(),1100);
    while(active.length&&!(active.length===1&&active[0]===highP)){
      for(const p of active.slice()){
        if(p===highP)continue;
        const next=highP<0?high:high+1;let bid=false;
        if(next<=13){
          if(p===0)bid=(await ask(show()+`<p>Compri ${pr(next)}? A fine mano ne devi ${next} a ${NAMES[d]}, da ${vals(G).decl} punti l'una, anche se ne fai meno. In cambio scegli la briscola e apri.</p><div class="row"><button class="btn ghost" type="button" data-v="n">Rifiuto</button><button class="btn" type="button" data-v="y">${highP<0?'Accetto '+next:'Rilancio a '+next}</button></div>`))==='y';
          else bid=botBuys(G.hands[p],next,p);
        }
        if(bid){high=next;highP=p;log.push(`<span><b>${NAMES[p]}</b> ${p===0?'compri':'compra'} ${pr(high)}</span>`);}
        else{active=active.filter(x=>x!==p);log.push(`<span><b>${NAMES[p]}</b> ${p===0?'rifiuti':'rifiuta'}</span>`);}
        await note(show(),850);
        if(active.length===1&&active[0]===highP)break;
      }
    }
    if(highP>=0){G.buyer=highP;G.sold=high;chooser=highP;}
    if(chooser===0){const r=await pickTrump(highP===0?'Hai comprato la dichiarazione':'Asta fallita: devi dichiarare tu',{sov:highP<0,sell:false});G.trump=r.v;G.sovereign=r.sov&&highP<0;}
    else G.trump=bestTrump(G.hands[chooser]).s;
  }
  G.leader=G.turn=chooser;renderAll();
  await note(`<div class="eyebrow">${NAMES[chooser]} ${chooser===0?'hai':'ha'} scelto</div><h2>Briscola ${SYM[G.trump]} ${SNAME[G.trump]}</h2>`+
    (G.buyer!=null?`<p>${NAMES[G.buyer]} ${G.buyer===0?'devi':'deve'} ${pr(G.sold)} a ${d===0?'te':NAMES[d]}.</p>`:'')+
    (G.sovereign?`<p>♛ Chiamata del Sovrano: 10 prese per +150 King Points, altrimenti −150.</p>`:''),G.buyer!=null||G.sovereign?2300:1500);
}
async function runTricks(){
  while(!G.over){
    const p=G.turn;renderAll();let card;
    if(p===0){
      const legal=legalMoves(G,0);
      if(G.hands[0].length===1){setStatus('');await sleep(450);card=legal[0];}
      else{setStatus(G.trick.length?'Tocca a te':'Tocca a te: apri la presa');SFX.turn();card=await humanPick(legal);}
    }else{setStatus(NAMES[p]+' gioca…');await sleep(600);card=botMove(G,p);}
    const full=playCard(G,p,card);renderAll();SFX.card();
    if(full){
      const w=curWinner(G).p;setStatus(w===0?'La presa è tua':'Prende '+NAMES[w]);
      const wc=$('trick').querySelector('.t'+w+' .card');if(wc)wc.classList.add('win');
      await sleep(950);
      const el=$('trick'),v=[[0,130],[130,0],[0,-130],[-130,0]][w];
      el.style.setProperty('--wx',v[0]+'px');el.style.setProperty('--wy',v[1]+'px');el.classList.add('collect');SFX.take();
      await sleep(380);
      const fid=forcedId(G);if(fid&&w!==0&&G.trick.some(t=>t.p===0&&t.card.id===fid)){P.forced++;if(fid==='h13'&&G.scores[w]===Math.max(...G.scores))P.boia++;saveP();}
      resolveTrick(G);renderAll();
    }
  }
}
async function runDomino(){
  for(let n=0;n<3&&!G.seq;n++){
    let who=-1;
    for(let k=0;k<4&&who<0;k++){const p=(G.turn+k)%4,v=mulliganValue(G.hands[p]);
      if(v<5)continue;
      if(p!==0)who=p;
      else if((await ask(`<div class="eyebrow">Mano sfortunata</div><h2>Mandare a monte?</h2><p>Hai troppe carte estreme (assi, re, donne e due valgono ${String(v).replace('.',',')} su un limite di 5). Puoi chiedere di ridare le carte.</p><div class="row"><button class="btn ghost" type="button" data-v="n">Gioco questa</button><button class="btn" type="button" data-v="y">A monte</button></div>`))==='y')who=0;}
    if(who<0)break;
    await note(`<div class="eyebrow">Domino</div><h2>${NAMES[who]} ${who===0?'mandi':'manda'} a monte</h2><p>Si ridanno le carte.</p>`,1500);
    deal(G);renderAll();
  }
  while(!G.over){
    const p=G.turn,legal=legalMoves(G,p);renderAll();
    if(!legal.length){setStatus(p===0?'Non hai carte giocabili: passi':NAMES[p]+' passa',p===0);await sleep(p===0?1100:650);G.turn=(p+1)%4;continue;}
    let card;
    if(p===0){setStatus('Tocca a te: cala una carta');SFX.turn();card=await humanPick(legal);}
    else{setStatus(NAMES[p]+' gioca…');await sleep(650);card=botMove(G,p);}
    playCard(G,p,card);
    SFX.card();if(p!==0)setStatus(NAMES[p]+' cala '+cardName(card));
    renderAll();
    if(p!==0)await sleep(350);
  }
  setStatus(G.domWinner===0?'Hai finito le carte!':NAMES[G.domWinner]+' ha finito le carte');
  await sleep(1200);
}
function recap(){
  const H=G.history;if(!H.length)return '';
  const nm=h=>(h.n+1)+'. '+INFO[h.c].name,pt=v=>`<em class="${cls(v)}">${v?sgn(v):'0'}</em>`;
  const best=H.reduce((a,b)=>b.pts[0]>a.pts[0]?b:a),worst=H.reduce((a,b)=>b.pts[0]<a.pts[0]?b:a);
  const o=[0,1,2,3].sort((a,b)=>G.scores[b]-G.scores[a]),w=o[0],s=o[1],gap=h=>h.pts[w]-h.pts[s];
  const key=H.reduce((a,b)=>gap(b)>gap(a)?b:a);
  const mine=H.filter(h=>h.bet&&h.bet[0]),won=mine.filter(h=>h.pts[0]>=0).length;
  return `<div class="eyebrow">Riepilogo</div><div class="recap"><div><span>La tua mano migliore</span><b>${nm(best)} ${pt(best.pts[0])}</b></div><div><span>La tua mano peggiore</span><b>${nm(worst)} ${pt(worst.pts[0])}</b></div><div><span>Il colpo decisivo</span><b>${nm(key)}: ${NAMES[w]} ${pt(gap(key))} su ${NAMES[s]}</b></div>${mine.length?`<div><span>Le tue scommesse</span><b>${won} vinte su ${mine.length}</b></div>`:''}</div>`;
}
function ranking(delta){
  const o=[0,1,2,3].sort((a,b)=>G.scores[b]-G.scores[a]);
  return `<div class="rank">${o.map((i,k)=>`<div class="${k===0?'first':''}"><span class="k">${k+1}</span><span class="nm">${NAMES[i]}</span>${delta?`<span class="dt ${cls(delta[i])}">${delta[i]?sgn(delta[i]):'0'}</span>`:''}<span class="pt">${G.scores[i]}</span></div>`).join('')}</div>`;
}
async function run(){
  try{
    const tot=totalHands(G);
    while(G.handIdx<tot){
      G.done=false;G.picking=false;G.chosenBy=-1;
      const cs=G.choice||G.own?choiceState(G):null;
      if(cs){G.forceD=cs.forced?G.handIdx%4:cs.chooser;G.forceC=cs.forced||'no_tricks';}
      if(G.seq){G.forceC=G.seq[G.handIdx];G.forceD=G.handIdx%4;}
      deal(G);G.bets=null;setStatus('');dealAnim=true;renderAll();SFX.deal();setTimeout(()=>{dealAnim=false;},1300);
      try{
        if(cs&&!cs.forced)await chooseContract(cs);
        await intro();
        if(G.contract==='domino')await runDomino();
        else{if(G.contract==='decl'){await weakRedeal();await trumpPhase();}await runTricks();}
      }catch(e){
        if(!(e instanceof Restart))throw e;
        restart=false;pick=null;pendRej=null;trickShown=0;$('panel').hidden=true;$('trick').innerHTML='';setStatus('');
        await note(`<div class="eyebrow">Decreto Reale</div><h2>Mano annullata</h2><p>Si ridanno le carte e la mano riparte da capo.</p>`,1700);
        continue;
      }
      const pts=scoreHand(G),name=contractLabel();
      G.history.push({c:G.contract,n:G.handIdx,pts,trump:G.trump,by:G.chosenBy,bet:G.bets,tw:G.tricksWon[0],tws:G.tricksWon.slice(),buy:G.buyer===0?G.sold:0,sov:!!(G.sovereign&&G.declarer===0&&G.buyer==null)});
      pts.forEach((v,i)=>G.scores[i]+=v);G.handIdx++;G.done=true;
      handStats(pts);save();setStatus('');renderAll();(pts[0]>0?SFX.good:pts[0]<0?SFX.bad:SFX.note)();
      await askModal(`<div class="eyebrow">Fine mano ${G.handIdx} di ${tot}</div><h2>${name}</h2>${ranking(pts)}<button class="btn" type="button" data-v="go">${G.handIdx>=tot?'Classifica finale':'Prossima mano'}</button>`);
    }
    store.del(SAVE);
    const win=[0,1,2,3].sort((a,b)=>G.scores[b]-G.scores[a])[0];
    const iWon=!G.scores.some(v=>v>G.scores[0]),extra=endGame();
    (iWon?SFX.win:SFX.bad)();
    await askModal(`<div class="eyebrow">${G.tour?(G.tour.stage===2?'Finale del torneo':'Torneo · primo turno'):G.arcade?'Arcade livello '+G.arcade:'Partita finita'}</div><h2>${G.tour&&G.tour.stage===2&&iWon?'Campione del torneo!':G.tour&&iWon?'Sei in finale!':iWon?'Hai vinto!':'Vince '+NAMES[win]}</h2>${ranking()}${G.tour&&G.tour.stage===1?(iWon?'<p>Hai vinto il tuo tavolo. Ti aspetta la finale a King completo contro i vincitori degli altri tre tavoli.</p>':'<p>Eliminato al primo turno: in finale va '+NAMES[win]+'.</p>'):''}${recap()}${extra}<button class="btn" type="button" data-v="go">${G.tour&&G.tour.stage===1?(iWon?'Gioca la finale':'Torna alla home'):'Nuova partita'}</button>`);
    if(G.tour&&G.tour.stage===1&&iWon)return start(Object.assign(newGame(1),{diff:'hard',tour:{stage:2,names:shuffle(FINALISTS.slice()).slice(0,3)}}));
    home();
  }catch(e){if(!(e instanceof Abort))throw e;}
}
function start(state){
  tok++;pick=null;pendRej=null;restart=false;trickShown=0;G=state;G.done=true;
  ['Livia','Enzo','Marta'].forEach((n,i)=>{NAMES[i+1]=G.tour&&G.tour.stage===2&&G.tour.names?G.tour.names[i]:n;});P0=Object.assign({},P);
  G.diff=G.diff||diff;G.arcade=G.arcade||0;G.track=G.track||{everFirst:false,lastAfterDomino:false,bigHit:false};
  $('panel').hidden=true;$('modal').hidden=true;$('modal').onclick=null;$('trick').innerHTML='';
  run();
}
function decreto(){
  if(!G||G.done||G.decretoUsed)return;
  G.decretoUsed=true;save();restart=true;
  if(pendRej){const r=pendRej;pendRej=null;r(new Restart());}
}
function homeOther(){
  if(homeTab==='amici')return `<p><b>In arrivo con la versione online.</b> Qui potrai creare un tavolo privato con un codice da mandare agli amici, scegliere la modalità e far riempire i posti vuoti dai bot. Ci saranno anche i club.</p>`;
  return `<button class="btn" type="button" data-v="tour">Torneo a 16 · Lampo e finale</button><p>Quattro tavoli da quattro giocatori. Chi vince il proprio tavolo in Partita Lampo va alla finale a King completo contro gli altri tre vincitori. Il campione guadagna 1.000 King Points e il sigillo Il Campione.</p><p><b>In arrivo con la versione online:</b> partite classificate contro avversari del tuo livello e la Sfida del giorno.</p>`;
}
async function tutorial(){
  const mk=id=>cardHTML({s:id[0],r:+id.slice(1),id});
  const row=ids=>`<div class="hrow trow2">${ids.map(id=>mk(id).replace('data-id=','data-v=')).join('')}</div>`;
  const show=ids=>`<div class="hrow trow2">${ids.map(id=>mk(id).replace('data-id=','disabled data-x=')).join('')}</div>`;
  const S=[
    {t:`Benvenuto a King`,h:`<p>King si gioca in quattro, ognuno per sé, con 52 carte: 13 a testa. Una partita è fatta di più mani e ogni mano ha un obiettivo diverso.</p><p>Nelle prime mani devi <b>evitare</b> certe carte, nelle ultime devi <b>fare più prese</b> possibile. Vince chi ha più punti alla fine.</p>`},
    {t:`La presa`,h:`<p>Si gioca una carta a testa, in senso antiorario. Chi apre sceglie il seme e gli altri devono rispondere con lo stesso seme.</p>${show(['c5','c12','c9','c2'])}<p>Prende chi ha giocato la carta più alta di quel seme: qui la Donna. L'asso è la carta più alta, il due la più bassa.</p>`},
    {t:`Chi prende?`,h:`<p>Hai aperto tu con il 9 di picche. Tocca la carta che vince la presa.</p>${row(['s9','s13','s4','s11'])}`,quiz:'s13',ans:`Vince il Re di Picche`,why:`È la carta più alta del seme con cui si è aperto.`},
    {t:`Se non hai il seme`,h:`<p>Se non hai carte del seme d'apertura puoi giocare qualsiasi carta, ma non vinci la presa. È il momento giusto per liberarti delle carte pericolose.</p><p>Fa eccezione la briscola nelle Dichiarazioni, che vedrai tra poco.</p>`},
    {t:`E adesso chi prende?`,h:`<p>Si è aperto a cuori con il 7. Un giocatore non aveva cuori e ha scartato l'asso di picche. Tocca la carta che vince.</p>${row(['h7','s14','h10','h3'])}`,quiz:'h10',ans:`Vince il 10 di Cuori`,why:`L'asso di picche è di un altro seme, quindi non conta: vince la cuori più alta.`},
    {t:`Le sette mani negative`,h:`<p>In queste mani ogni carta sbagliata nelle tue prese toglie punti.</p><div class="recap">${NEGS.map(c=>`<div><span>${INFO[c].name}</span><b>${INFO[c].val}</b></div>`).join('')}</div><p>Gioca carte basse per non prendere e scarta quelle pesanti quando non hai il seme.</p>`},
    {t:`Il Domino`,h:`<p>Qui non ci sono prese. Si parte dal 7 di quadri e a turno si cala una carta accanto a una già sul tavolo, salendo o scendendo nello stesso seme, oppure un altro 7.</p>${show(['d6','d7','d8'])}<p>Sotto il 7 si scende fino all'asso, sopra si sale fino al Re. Chi resta senza carte per primo guadagna 25 punti per ogni carta rimasta agli altri. Se non puoi calare, passi.</p>`},
    {t:`Le Dichiarazioni`,h:`<p>Ora le prese valgono 25 punti l'una. Il mazziere sceglie la <b>briscola</b>, un seme che batte tutti gli altri: con una briscola vinci la presa anche se non hai il seme d'apertura.</p><p>Con carte deboli può <b>vendere</b> la dichiarazione. Si vende a prese: chi ne compra 3 ne deve 3 a chi ha venduto, e in cambio sceglie la briscola. Con carte fortissime può tentare la <b>Chiamata del Sovrano</b>: 10 prese per 150 King Points.</p>`},
    {t:`La Più Prese`,h:`<p>L'ultima mano si gioca senza briscola: ogni presa vale 50 punti e l'ultima 100. Spesso decide la partita.</p><p>In quattro mani negative puoi anche fare la <b>Scommessa</b> di chiudere senza penalità: +50 King Points se riesci, −100 se sbagli. Una volta per partita puoi usare il <b>Decreto Reale</b> dal Menu per far ridare le carte.</p>`},
    {t:`Pronto a giocare`,h:`<p>Prova con una Partita Lampo da 7 mani contro bot principianti.</p><p>Prima di ogni mano il gioco ti ricorda le regole. Se tocchi una carta che non puoi giocare, ti spiega il perché. Le regole complete sono sempre nel pulsante Regole.</p>`}];
  let i=0;
  for(;;){
    const st=S[i],last=i===S.length-1,backBtn=`<button class="btn ghost" type="button" data-v="${i?'prev':'exit'}">${i?'Indietro':'Esci'}</button>`;
    const v=await askModal(`<div class="eyebrow">Tutorial · ${i+1} di ${S.length}</div><h2>${st.t}</h2>${st.h}`+(st.quiz?backBtn:`<div class="row">${backBtn}<button class="btn" type="button" data-v="next">${last?'Partita di prova':'Avanti'}</button></div>`));
    if(v==='exit')return home();
    if(v==='prev'){i--;continue;}
    if(st.quiz){
      const ok=v===st.quiz;(ok?SFX.good:SFX.bad)();
      await askModal(`<div class="eyebrow">${ok?'Esatto':'Non proprio'}</div><h2>${st.ans}</h2><p>${st.why}</p><button class="btn" type="button" data-v="go">Avanti</button>`);
    }
    if(last)return start(Object.assign(newGame(.5),{diff:'easy',seq:lampoSeq()}));
    i++;
  }
}
function home(){
  tok++;pick=null;pendRej=null;restart=false;trickShown=0;$('panel').hidden=true;$('trick').innerHTML='';
  const sv=store.get(SAVE),ok=sv&&Array.isArray(sv.scores)&&sv.handIdx>0&&sv.handIdx<totalHands(sv);
  const back='<button class="btn ghost" type="button" data-v="b">Indietro</button>';
  ['Livia','Enzo','Marta'].forEach((n,i)=>{NAMES[i+1]=n;});
  G=newGame(1);G.done=true;setStatus('');renderAll();
  const CROWN='<svg aria-hidden="true" width="62" height="42" viewBox="0 0 84 56" fill="#f2b84b" stroke="#14161f" stroke-width="5" stroke-linejoin="round"><path d="M8 46 L6 12 L26 30 L42 6 L58 30 L78 12 L76 46 Z"></path></svg>';
  const IC={gioca:'<rect x="4" y="5" width="11" height="15" rx="2" transform="rotate(-8 9 12)"></rect><rect x="10" y="4" width="11" height="15" rx="2" transform="rotate(10 15 11)"></rect>',amici:'<circle cx="9" cy="8" r="3.5"></circle><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M16 5a3.5 3.5 0 0 1 0 6.5M18 14.8c2 .7 3.2 2.4 3.5 5.2"></path>',gara:'<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1.5 4.5 3.5 5M17 6h3c0 3-1.5 4.5-3.5 5M12 14v4M8 20h8"></path>',profile:'<circle cx="12" cy="8" r="4"></circle><path d="M4 21c.8-4.2 4-6.5 8-6.5s7.2 2.3 8 6.5"></path>'};
  const navB=(v,k,t)=>`<button type="button" class="${k===homeTab?'cur':''}" data-v="${v}"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>${t}</button>`;
  const mode=(v,t,d)=>`<button type="button" data-v="${v}"><b>${t}</b><small>${d}</small></button>`;
  const pr=askModal(`<div class="hometop"><button type="button" class="chip pl" data-v="diff">Bot: ${DIFFN[diff]}</button><span class="chip"><span class="avc">${NAMES[0][0]}</span>${P.rating} KP</span></div>`+
    `<div class="hero"><div class="herof"><div class="hero3d"><div class="hc back"></div><div class="hc q"><i>Q<small>${SYM.s}</small></i></div><div class="hc k"><i>K<small>${SYM.h}</small></i><div class="mid">${CROWN}<span>${SYM.h}</span></div></div></div></div></div>`+
    `<h1 class="lockup"><span>King</span><em>Royale</em></h1>`+
    (ok?`<button class="btn ghost" type="button" data-v="resume">Continua ${sv.arcade?'l\'Arcade':'la partita'}: mano ${sv.handIdx+1} di ${totalHands(sv)}</button>`:'')+
    (homeTab!=='gioca'?homeOther():`<button type="button" class="cta" data-v="l"><span><b>Partita Lampo</b><small>7 mani, la più veloce</small></span><svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"></path></svg></button>`+
      `<div class="modes">${mode('1','King','13 mani')}${mode('dk','Doppio King','26 mani')}${mode('4','Super King','52 mani')}${mode('arcade','Arcade','Livello '+P.arcade)}${mode('tour','Torneo','16 giocatori')}${mode('tut','Tutorial','Impara')}</div>`)+
    `<div class="nav">${navB('tab:gioca','gioca','Gioca')}${navB('tab:amici','amici','Amici')}${navB('tab:gara','gara','Gare')}${navB('profile','profile','Profilo')}</div>`);
  $('modal').classList.add('full');
  pr.then(v=>{
    if(v.startsWith('tab:')){homeTab=v.slice(4);home();}
    else if(v==='tour')start(Object.assign(newGame(.5),{diff:'medium',seq:lampoSeq(),tour:{stage:1}}));
    else if(v==='tut')tutorial();
    else if(v==='diff'){diff=diff==='easy'?'medium':diff==='medium'?'hard':'easy';savePrefs();home();}
    else if(v==='profile')askModal(profileSheet()+back).then(home);
    else if(v==='arcade'){const L=P.arcade,d=L<20?'easy':L<50?'medium':'hard';
      askModal(`<div class="eyebrow">Sfida Arcade</div><h2>Livello ${L} di 100</h2><p>Una partita da 13 mani contro bot di livello ${DIFFN[d].toLowerCase()}.</p><p><b>Obiettivo:</b> ${arcadeObjective(L).description}</p><button class="btn" type="button" data-v="go">Inizia la sfida</button>${back}`)
        .then(x=>x==='go'?start(Object.assign(newGame(1),{diff:d,arcade:L})):home());}
    else if(v==='resume')start(Object.assign(newGame(1),sv));
    else if(v==='dk')askModal(`<div class="eyebrow">26 mani</div><h2>Doppio King</h2><button class="btn" type="button" data-v="c">Scelta Libera</button><p>A turno guardi le tue carte e scegli la mano da giocare: 4 dal mazzo comune e 2 Dichiarazioni a testa.</p><button class="btn" type="button" data-v="2">Automatico</button><p>La sequenza del King, giocata due volte.</p>${back}`)
      .then(x=>x==='c'?start(Object.assign(newGame(2),{diff,choice:true})):x==='2'?start(Object.assign(newGame(2),{diff})):home());
    else if(v==='4')start(Object.assign(newGame(4),{diff,own:true}));
    else if(v==='l')start(Object.assign(newGame(.5),{diff,seq:lampoSeq()}));
    else start(Object.assign(newGame(+v),{diff}));
  });
}

/* menu, punti, regole */
function scoreSheet(){
  if(!G||!G.history.length)return '<h2>Punti</h2><p>Nessuna mano conclusa per ora.</p>';
  const rows=G.history.map(h=>`<tr><td>${h.n+1}. ${INFO[h.c].name}${h.trump?' '+SYM[h.trump]:''}</td>${h.pts.map(v=>`<td class="${cls(v)}">${v?sgn(v):'0'}</td>`).join('')}</tr>`).join('');
  return `<h2>Punti</h2><div style="overflow-x:auto"><table><tr><th>Mano</th>${NAMES.map(n=>`<th>${n}</th>`).join('')}</tr>${rows}<tr class="tot"><td>Totale</td>${G.scores.map(v=>`<td>${v}</td>`).join('')}</tr></table></div>`;
}
const ABIL=[['Difesa Perfetta: nessuna penalità',[['No Prese','+75'],['No Cuori','+60'],['No Re e Fanti','+40'],['No Donne','+30']]],
  ['Lo Schianto: prendi tutte le penalità',[['No Prese','−75'],['No Cuori','−60'],['No Re e Fanti','−40'],['No Donne','−30']]],
  ['Nelle Dichiarazioni vale solo la voce più alta',[['7-9 prese','+25'],['10-12 prese','+75'],['Il Mercenario: compri e fai 5 prese più della promessa','+100'],['Chiamata del Sovrano: 10 prese','+150 / −150'],['Il Cappotto: tutte e 13 le prese','+1.000'],['Promessa Infranta: compri e fai meno prese','−200']]],
  ['Scommessa e scelte',[['La Scommessa di chiudere senza penalità','+50 / −100'],['Scelta Libera: il Domino o La Più Prese scelti da te','+100 / −200']]],
  ['A fine partita',[[`L'Intoccabile: nessuna penalità in tutte le negative. Non vale nella Lampo`,'+1.000'],[`Generale d'Armata: più prese di tutti nelle mani positive`,'+150'],['Lo Zimbello Reale: il peggiore nelle negative','−100']]]];
function rulesSheet(){
  const seen={},L=!!(G&&G.seq),I=L?INFOL:INFO,rule=(t,v,d)=>`<div class="rule"><h3>${t}<span>${v}</span></h3><p>${d}</p></div>`;
  return `<h2>Regole</h2><p>Quattro giocatori, si gira in senso antiorario. Si risponde sempre al seme; vince la carta più alta del seme d'apertura, o la briscola nelle Dichiarazioni. Alla prima presa chi non può rispondere non può scartare carte penalizzanti, se ne ha altre. Le mani negative finiscono appena tutte le penalità sono state prese.</p><p>Vince chi ha più punti alla fine. <b>La somma dei quattro punteggi è sempre 0.</b></p>`+
    `<div class="eyebrow">Le mani${L?' della Partita Lampo':''}</div>`+ORDER.filter(c=>!(L&&c==='plus_tricks')&&!seen[c]&&(seen[c]=1)).map(c=>rule(I[c].name,I[c].val,I[c].desc)).join('')+
    `<div class="eyebrow">Le modalità</div>`+rule('Partita Lampo','7 mani','Due negative a sorte, Domino corto e quattro Dichiarazioni, una a testa. Ha punteggi suoi, più bassi.')+rule('King','13 mani','Le mani in ordine fisso.')+
    rule('Doppio King Automatico','26 mani','La sequenza del King giocata due volte.')+rule('Doppio King a Scelta Libera','26 mani','A turno il mazziere guarda le carte e sceglie. Ognuno sceglie 4 mani dal mazzo comune (le negative due volte, un Domino e una Più Prese) e 2 Dichiarazioni. Il Domino torna in automatico alla 13ª mano, La Più Prese alla 26ª.')+
    rule('Super King','52 mani','Ognuno ha le sue 13 mani e al suo turno sceglie quale giocare.')+
    `<div class="eyebrow">I Punti Abilità</div><p>I King Points sono la tua carriera: dipendono da come arrivi (Punti Vittoria) e da come giochi (Punti Abilità). Non cambiano i punti della partita.</p>`+
    ABIL.map(g=>`<p><b>${g[0]}</b></p><div class="recap">${g[1].map(x=>`<div><span>${x[0]}</span><b>${x[1]}</b></div>`).join('')}</div>`).join('');
}
function menuSheet(confirmNew){
  if(confirmNew)return '<h2>Nuova partita?</h2><p>La partita in corso verrà persa.</p><button class="btn" type="button" data-act="new">Sì, ricomincia</button>';
  return `<h2>Menu</h2><button class="btn" type="button" data-act="asknew">Nuova partita</button><button class="btn ghost" type="button" data-act="profile">Profilo</button><div class="eyebrow">Aspetto</div><div class="optg">${[['view','Vista del tavolo'],['hand','La tua mano'],['felt','Colore del tavolo'],['back','Dorso delle carte']].map(o=>`<button type="button" data-act="look:${o[0]}"><small>${o[1]}</small><b>${LOOKN[o[0]][look[o[0]]]}</b></button>`).join('')}</div><button class="btn ghost" type="button" data-act="speed">Velocità: ${fast?'veloce':'normale'}</button><button class="btn ghost" type="button" data-act="snd">Suoni: ${snd?'attivi':'spenti'}</button>${G&&!G.done?(G.decretoUsed?'<p>Decreto Reale già usato in questa partita.</p>':'<button class="btn ghost" type="button" data-act="decreto">Decreto Reale: annulla e ridai questa mano</button><p>Il Decreto Reale si può usare una sola volta per partita.</p>'):''}`;
}
function reopen(html){const m=$('modal');m.hidden=true;info(html);}
function menuAct(a){
  if(a==='asknew')reopen(menuSheet(true));
  else if(a==='new'){store.del(SAVE);$('modal').hidden=true;$('modal').onclick=null;home();}
  else if(a==='decreto'){$('modal').hidden=true;$('modal').onclick=null;decreto();}
  else if(a.startsWith('look:')){const k=a.slice(5),L=LOOK[k];look[k]=L[(L.indexOf(look[k])+1)%L.length];applyLook();savePrefs();renderAll();reopen(menuSheet());}
  else if(a==='profile')reopen(profileSheet());
  else if(a==='speed'){fast=!fast;savePrefs();reopen(menuSheet());}
  else if(a==='snd'){snd=!snd;savePrefs();SFX.note();reopen(menuSheet());}
}
$('bScore').onclick=()=>info(scoreSheet());
$('bRules').onclick=()=>info(rulesSheet());
$('bMenu').onclick=()=>info(menuSheet());

document.addEventListener('pointermove',e=>{
  const h=document.querySelector('.hero3d');if(!h||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches))return;
  const r=h.closest('.hero').getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
  h.style.setProperty('--rx',Math.max(-14,Math.min(26,9-y*26)).toFixed(0)+'deg');h.style.setProperty('--ry',Math.max(-40,Math.min(14,-16+x*44)).toFixed(0)+'deg');
});
let rzT=0;window.addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(()=>{if(G&&G.hands&&!G.done)renderHand();},120);});
/* avvio */
(function boot(){
  const pr=store.get(PREFS);if(pr){if(pr.emerald)look.felt='smeraldo';if(pr.look)for(const k in LOOK)if(LOOK[k].includes(pr.look[k]))look[k]=pr.look[k];fast=!!pr.fast;if(DIFFN[pr.diff])diff=pr.diff;if(pr.snd===false)snd=false;}
  applyLook();home();
})();

/* app installabile: funziona senza rete dopo la prima apertura */
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{});});
