import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {deck,player,judge} from './rules.js';
import {questions} from './questions.js';
import {serve,command} from './server.js';
test('Tagesdeck, Kategorien, eindeutige Fragen und Optionen',()=>{
 assert.equal(questions.length,48);for(const q of questions)assert.equal(new Set(q.answers).size,4);
 for(let i=0;i<100;i++){const qs=deck(i);assert.deepEqual(qs,deck(i));assert.equal(new Set(qs.map(q=>q.id)).size,7);assert.equal(new Set(qs.slice(0,6).map(q=>q.category)).size,6);}
});
test('Serie, Verdoppler, Timeout und negativer Einsatz',()=>{
 const q=deck(1)[0],p={...player('Ada'),streak:2};
 const win=judge(p,q,6,q.answers[0],true);assert.equal(win.delta,3200);assert.equal(win.player.boost,false);
 assert.equal(judge(win.player,q,6,q.answers[1],true).delta,0);
 const loss=judge(p,q,6,q.answers[1],true);assert.equal(loss.delta,-1500);assert.equal(loss.player.streak,0);
 const timeout=judge(p,q,6,null,true);assert.equal(timeout.delta,0);assert.equal(timeout.player.boost,true);
});
async function fullMatch(call){
 const [,host]=await call('create',{name:'Ada'}),[,guest]=await call('join',{code:host.code,name:'Ben'});
 assert.equal((await call('state',{code:host.code,token:'bad'}))[0],403);
 assert.equal((await call('start',guest))[0],409);
 let [,s]=await call('start',host);assert.equal(s.players.length,2);
 for(let round=0;round<7;round++){
  assert.equal(s.round,round);assert.equal(s.phase,'play');assert.equal(s.question.right,undefined);
  const choice=s.question.options[0];await call('pick',{...host,round,choice});
  assert.equal((await call('pick',{...host,round,choice}))[0],409);
  const [,waiting]=await call('state',guest);assert.equal(waiting.results,undefined);assert.equal(waiting.players[0].locked,true);
  if(round===2){const old=Date.now;try{Date.now=()=>old()+31000;[,s]=await call('state',host);}finally{Date.now=old;}assert.equal(s.results[1].choice,null);}
  else {[,s]=await call('pick',{...guest,round,choice});}
  assert.equal(s.phase,'reveal');assert.ok(s.question.fact);[,s]=await call('next',{...host,round});
 }
 assert.equal(s.phase,'done');await call('leave',host);assert.equal((await call('state',guest))[0],404);
}
test('Raumregeln: Start, Ablauf, Reconnect und Finale',async()=>fullMatch(async(action,body={})=>{try{return [200,command(action,body)];}catch(e){return [e.status,{error:e.message}];}}));
test('Vollständiges Match über HTTP',async t=>{
 const server=serve().listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port+'/api/';
 await fullMatch(async(action,body={})=>{const res=await fetch(url+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});return [res.status,await res.json()];});
});
