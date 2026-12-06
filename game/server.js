import http from 'node:http';
import {randomBytes, randomInt, timingSafeEqual} from 'node:crypto';
import {readFile, stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve, extname, sep} from 'node:path';
import {deck, player, judge, ROUND_COUNT} from './rules.js';

const rooms = new Map(), life = 2 * 60 * 60 * 1000;
const clock = () => Date.now();
const reject = (status, message) => { throw Object.assign(new Error(message), {status}); };
const nameOf = input => String(input || '').trim().replace(/\s+/g,' ').slice(0,20) || 'Gast';
function member(name) { return {token:randomBytes(24).toString('hex'), ...player(nameOf(name))}; }
function same(a,b) { return typeof b==='string' && b.length===a.length && Buffer.byteLength(b)===a.length && timingSafeEqual(Buffer.from(a),Buffer.from(b)); }
function roundEnd(r) {
  const question=r.deck[r.round];
  r.results=r.players.map((p,i)=>{
    const pick=r.picks[i];
    const hit=judge(p,question,r.round,pick?.choice ?? null,pick?.boost);
    Object.assign(p,hit.player);
    return {name:p.name,delta:hit.delta,choice:hit.choice};
  });
  r.phase='reveal';
}
function begin(r) { r.round++; r.phase='play'; r.picks=Object.fromEntries(r.players.flatMap((p,i)=>p.left?[[i,{choice:null,boost:false}]]:[])); r.deadline=clock()+30000; }
function view(r,i) {
  const q=r.deck[r.round], reveal=r.phase==='reveal';
  return {code:r.code,host:i===0,me:i,phase:r.phase,round:r.round,serverNow:clock(),deadline:r.deadline,
    players:r.players.map(({token,...p},j)=>({...p,locked:Object.hasOwn(r.picks,j)})),
    question:q && {category:q.category,prompt:q.prompt,options:q.options,...(reveal?{right:q.answers[0],fact:q.fact}:{})},
    results:reveal?r.results:undefined};
}
function sweep() { for (const [k,r] of rooms) if (clock()-r.touched>life) rooms.delete(k); }
export function command(action,b) {
  sweep();
  if(action==='hello') return {live:true};
  if(action==='create'){
    if(rooms.size>=100) reject(429,'Alle Räume sind belegt.');
    let code; do {code=String(randomInt(100000,1000000));} while(rooms.has(code));
    const host=member(b.name),r={code,players:[host],deck:deck(randomBytes(8).toString('hex')),round:-1,phase:'lobby',picks:{},touched:clock()};
    rooms.set(code,r);return {code,token:host.token};
  }
  const r=rooms.get(String(b.code)); if(!r) reject(404,'Raum beendet oder Raumcode ungültig.');
  if(action==='join'){
    if(r.phase!=='lobby'||r.players.length>=8)reject(409,'Raum voll oder bereits gestartet.');
    const p=member(b.name);if(r.players.some(x=>x.name.toLowerCase()===p.name.toLowerCase()))reject(409,'Dieser Name ist bereits vergeben.');
    r.players.push(p);r.touched=clock();return {code:r.code,token:p.token};
  }
  const i=r.players.findIndex(p=>!p.left && same(p.token,b.token)); if(i<0)reject(403,'Deine Sitzung ist abgelaufen.');
  r.touched=clock();
  if(r.phase==='play'&&clock()>=r.deadline)roundEnd(r);
  if(action==='start' && i===0 && r.phase==='lobby' && r.players.length>=2)begin(r);
  else if(action==='next' && i===0 && r.phase==='reveal' && b.round===r.round){if(r.round===ROUND_COUNT-1)r.phase='done';else begin(r);}
  else if(action==='pick' && r.phase==='play' && b.round===r.round && !Object.hasOwn(r.picks,i) && r.deck[r.round].options.includes(b.choice)){
    r.picks[i]={choice:b.choice,boost:b.boost===true};
    if(Object.keys(r.picks).length===r.players.length)roundEnd(r);
  } else if(action==='leave'){if(i===0){rooms.delete(r.code);return {left:true};}if(r.phase==='lobby')r.players.splice(i,1);else {r.players[i].left=true;if(r.phase==='play'){r.picks[i]??={choice:null,boost:false};if(Object.keys(r.picks).length===r.players.length)roundEnd(r);}}return {left:true};}
  else if(action!=='state')reject(409,'Die Runde hat sich geändert. Ansicht wird aktualisiert.');
  return view(r,i);
}
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
export function serve(){
 return http.createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,'http://localhost');
   if(url.pathname.startsWith('/api/')){
    if(req.method!=='POST'||!String(req.headers['content-type']).startsWith('application/json'))reject(405,'Ungültige Anfrage.');
    let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>4096)reject(413,'Anfrage zu groß.');}
    let body;try{body=JSON.parse(raw);}catch{reject(400,'Ungültiges JSON.');}if(!body||typeof body!=='object')reject(400,'Ungültige Anfrage.');
    const result=command(url.pathname.slice(5),body);
    res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(result));return;
   }
   if(!['GET','HEAD'].includes(req.method))reject(405,'Ungültige Anfrage.');
   const path=resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
   if(!path.startsWith(resolve(root)+sep)||!(await stat(path)).isFile())reject(404,'Nicht gefunden.');
   res.writeHead(200,{'Content-Type':(types[extname(path)]||'application/octet-stream')+'; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
   res.end(req.method==='HEAD'?undefined:await readFile(path));
  }catch(e){if(!res.headersSent)res.writeHead(e.status||404,{'Content-Type':'application/json'});res.end(JSON.stringify({error:e.status?e.message:'Nicht gefunden.'}));}
 });
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))serve().listen(Number(process.env.PORT)||5173,process.env.HOST||'0.0.0.0',()=>console.log('Quizclub läuft auf Port '+(process.env.PORT||5173)));
