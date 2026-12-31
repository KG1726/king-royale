import {createRequire} from 'module';const require=createRequire('/home/claude/online/pkg/');const {createClient}=require('@supabase/supabase-js');
import * as F from './flow.js';
const U='https://dcznbcnvvzuhcmiuutqn.supabase.co',K='sb_publishable_l6JTLKbuYGaFgBhvy1dxkw_CDA-LPyb';
const mk=async n=>{const c=createClient(U,K,{auth:{persistSession:false}});const r=await c.auth.signInAnonymously({options:{data:{name:n}}});if(r.error)throw r.error;c.uid=r.data.user.id;
  c.g=async b=>{const t=Date.now(),{data,error}=await c.functions.invoke('gioco',{body:b,region:'eu-central-1'});c.ms=(c.ms||[]).concat(Date.now()-t);if(error){let j={};try{j=await error.context.json();}catch(e){}return{error:j.error||error.message};}return data;};return c;};
const A=await mk('Prova A'),B=await mk('Prova <b>B');
console.log('nomi',(await A.from('profiles').select('name')).data,(await B.from('profiles').select('name')).data);
const t=await A.g({a:'create',mode:process.argv[2]||'lampo'});console.log('tavolo',t);
console.log('codice sbagliato',await B.g({a:'join',code:'ZZZZZ'}));
const j=await B.g({a:'join',code:t.code.toLowerCase()});console.log('entra',j);
console.log('B non puo iniziare',await B.g({a:'start',table:t.table}));
console.log('posti',(await B.from('seats').select('seat,name,is_bot')).data);
console.log('start',await A.g({a:'start',table:t.table}));
const see=async c=>(await c.from('views').select('version,view').eq('table_id',t.table)).data;
let v=await see(A);console.log('viste leggibili da A',v.length,'| stato segreto',(await A.from('games').select('state')).error?.code);
let n=0,sbagli=0;
for(;;){
  const va=(await see(A))[0].view,vb=(await see(B))[0].view;if(va.done){console.log('fine: A',va.snap.scores,'B',vb.snap.scores,'mani',va.snap.history.length);break;}
  const c=va.need.p===0?A:B,o=c===A?B:A,V=c===A?va:vb,N=V.need,m=V.me;
  if(n%25===3){const r=await o.g({a:'act',table:t.table,id:N.id,v:'h13'});if(!r.error)throw Error('mossa altrui accettata');sbagli++;}
  let val;if(N.kind==='card'){const G=Object.assign({},V.snap,{hands:[0,1,2,3].map(i=>i===m?V.snap.hand:[])});val=F._engine.legalMoves(G,m)[0].id;}
  else if(N.kind==='choose')val=N.opts[0];else if(N.kind==='trump')val=N.sell?1:'h';else val=false;
  const r=await c.g({a:'act',table:t.table,id:N.id,v:val});if(r.error)throw Error(N.kind+' '+r.error);n++;
}
const ms=[...A.ms,...B.ms].sort((a,b)=>a-b);console.log('mosse',n,'mosse altrui respinte',sbagli,'tempo per mossa ms: tipico',ms[ms.length>>1],'peggiore',ms[ms.length-1]);
process.exit(0);
