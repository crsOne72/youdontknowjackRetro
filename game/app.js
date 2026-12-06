import {deck,player,judge,ranking,value,ROUND_COUNT,dayKey} from './rules.js';

const $=s=>document.querySelector(s), stage=$('#stage'), dialog=$('#dialog');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function read(key,fallback){try{return JSON.parse(localStorage.getItem('nacht.v1.'+key))??fallback;}catch{return fallback;}}
function write(key,data){try{localStorage.setItem('nacht.v1.'+key,JSON.stringify(data));}catch{/* Storage is optional. */}}
const settings=read('options',{voice:false,relaxed:false});
let game=read('game',null), records=read('records',[]), live=null, online=false, setup='', available=null, pending=false, uiKey='', clockOffset=0, noticeTimer;
function session(data){try{if(data)sessionStorage.setItem('nacht.room',JSON.stringify(data));else sessionStorage.removeItem('nacht.room');}catch{}}
let ticket;try{ticket=JSON.parse(sessionStorage.getItem('nacht.room'));}catch{}
const btn=(a,t,cls='')=>'<button class="'+cls+'" data-act="'+a+'">'+esc(t)+'</button>';
const actionRow=(...buttons)=>'<div class="actions">'+buttons.join('')+'</div>';
const over=t=>'<p class="eyebrow">'+esc(t)+'</p>';
function say(t){if(settings.voice && 'speechSynthesis' in window){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='de-DE';speechSynthesis.speak(u);}}
function note(t){$('#notice').textContent=t;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#notice').textContent='',4500);}
function modal(html){$('#inside').innerHTML=html;if(!dialog.open)dialog.showModal();}
function show(html){stage.innerHTML=html;stage.focus({preventScroll:true});window.scrollTo(0,0);}
function storeGame(){write('game',game);}
function saveResult(){if(game.mode==='couch'||records.some(x=>x.id===game.id))return;const p=game.players[0];records=[{id:game.id,date:dayKey(),mode:game.mode,score:p.score,hits:p.hits,relaxed:game.relaxed},...records].slice(0,60);write('records',records);}
const modeNames={solo:'Soloshow',daily:'Tageschallenge',couch:'Sofaduell',room:'Live-Studio'};
function home(){
 window.speechSynthesis?.cancel();
 setup='';online=false;uiKey='';
 const modes=[['solo','Soloshow','Sieben Fragen, dein eigener Rekord.'],['daily','Tageschallenge','Jeden Tag dieselbe neue Mischung für alle.'],['couch','Sofaduell','2–4 Personen, ein Gerät, verdeckte Antworten.'],['room','Live-Studio','2–8 Personen spielen gleichzeitig an eigenen Geräten.']];
 const resume=game&&game.phase!=='done'?btn('resume','Partie fortsetzen'):'';
 show('<div class="hero"><div>'+over('Wissen aus sechs Kategorien')+'<h1>Nachtschicht<br><em>Quizclub</em></h1><p>Die Studiouhr läuft. Spiel auf Sicherheit oder setz deinen einzigen Verdoppler.</p></div><div class="dial" aria-hidden="true"></div></div>'+(resume?actionRow(resume):'')+'<div class="modes">'+modes.map(([k,t,d])=>'<button class="mode" data-act="'+k+'"><strong>'+t+'</strong><small>'+d+'</small></button>').join('')+'</div>'+actionRow(btn('help','Spielregeln','quiet'),btn('history','Meine Ergebnisse','quiet'),...(ticket?[btn('rejoin','Zurück in den Live-Raum','quiet')]:[])));
}
function setupView(mode){
 setup=mode;const daily=mode==='daily';
 if(mode==='room'){
 show(over('Mehrspieler auf eigenen Geräten')+'<h1>Live-Studio</h1><p>Eröffne einen Raum und gib den sechsstelligen Code weiter. Alle öffnen dieselbe Spieladresse.</p><div id="availability" role="status"></div><label>Dein Name<input class="field" id="nickname" maxlength="20" value="Gast"></label>'+actionRow(btn('create','Raum eröffnen'))+'<label>Raumcode<input class="field" id="code" maxlength="6" inputmode="numeric" placeholder="6 Ziffern"></label>'+actionRow(btn('join','Beitreten'),btn('home','Zurück','quiet')));
 available=null;api('hello',{}).then(()=>{available=true;}).catch(()=>{available=false;if(setup==='room'&&$('#availability'))$('#availability').innerHTML='<p class="box">Dieser Spielserver bietet gerade keine Live-Räume an. Das Sofaduell funktioniert auf einem Gerät.</p>';});return;
 }
 const intro=mode==='couch'?'Gebt das Gerät nach jeder Antwort weiter. Erst wenn alle gewählt haben, zeigt das Spiel die Lösung.':daily?'Der Fragenmix wechselt täglich um 00:00 UTC. Jede Frage hat 25 Sekunden. Wiederholungen sind möglich.':'Jede Kategorie kommt einmal dran. Im Finale spielst du um 1.500 Punkte.';
 show(over('Vor dem Start')+'<h1>'+modeNames[mode]+'</h1><p>'+intro+'</p>'+(mode==='couch'?'<label>Personen<select class="field" id="count"><option>2</option><option>3</option><option>4</option></select></label><div id="names"></div>':'')+(!daily?'<label class="toggle"><input id="relaxed" type="checkbox" '+(settings.relaxed?'checked':'')+'>Ohne Zeitlimit spielen</label>':'')+(game&&game.phase!=='done'?'<p class="gold">Beim Start ersetzt diese Partie deinen gespeicherten Spielstand.</p>':'')+actionRow(btn('begin','Partie starten'),btn('home','Zurück','quiet')));
 if(mode==='couch') names();
}
function names(){const n=Number($('#count').value);const old=[...document.querySelectorAll('.who')].map(e=>e.value);$('#names').innerHTML=Array.from({length:n},(_,i)=>'<label>Name '+(i+1)+'<input class="field who" maxlength="20" value="'+esc(old[i]||'Person '+(i+1))+'"></label>').join('');}
function begin(){
 const mode=setup, seed=mode==='daily'?'day-v1-'+dayKey():Math.random().toString(36).slice(2);
 const ps=mode==='couch'?[...document.querySelectorAll('.who')].map((e,i)=>e.value.trim()||'Person '+(i+1)):['Du'];
 if(new Set(ps.map(n=>n.toLowerCase())).size!==ps.length){note('Bitte verwende unterschiedliche Namen.');return;}
 const relaxed=mode!=='daily'&&$('#relaxed').checked;
 game={id:Date.now()+'-'+Math.random(),seed,mode,relaxed,players:ps.map(player),round:0,turn:0,phase:'handoff',picks:[],history:[]};
 setup=''; if(mode!=='couch')openQuestion();else{storeGame();draw();}
}
function openQuestion(){game.phase='play';game.deadline=game.relaxed?null:Date.now()+25000;storeGame();draw();say(deck(game.seed)[game.round].prompt);}
function answer(choice,boost){
 window.speechSynthesis?.cancel();
 if(!game||game.phase!=='play')return;
 if(game.deadline&&Date.now()>=game.deadline){choice=null;boost=false;}
 const q=deck(game.seed)[game.round],i=game.turn;
 const result=judge(game.players[i],q,game.round,choice,boost);
 game.picks[i]=result;
 if(i+1<game.players.length){game.turn++;game.phase='handoff';}
 else {game.players=game.picks.map(x=>x.player);game.phase='reveal';game.history.push({q:q.id,missed:game.picks.some(x=>!x.correct)});}
 game.deadline=null;storeGame();draw();
}
function next(){if(game.phase!=='reveal')return;if(game.round===ROUND_COUNT-1){game.phase='done';saveResult();}else{game.round++;game.turn=0;game.picks=[];game.phase='handoff';if(game.mode!=='couch'){openQuestion();return;}}storeGame();draw();}
function promptView(q,p,round,deadline){
 return '<div class="strip"><span>'+esc(q.category)+' / '+(round===6?'Finale':'Runde '+(round+1)+' von 7')+'</span><span class="timer" id="clock"></span></div>'+(deadline?'<div class="clockbar" aria-hidden="true"><i></i></div>':'')+'<h1 class="question">'+esc(q.prompt)+'</h1>'+over(p.name+' · '+value(round)+' Punkte')+'<div class="answers">'+q.options.map((o,i)=>'<button class="answer" data-index="'+i+'"><b>'+(i+1)+'</b>'+esc(o)+'</button>').join('')+'</div>'+(p.boost?'<label class="toggle"><input id="boost" type="checkbox">Verdoppler setzen</label><p>Richtig: doppelter Grundwert. Falsch: einfacher Grundwert Abzug.</p>':'<p class="box">Verdoppler bereits eingesetzt.</p>');
}
const list=rows=>'<ul class="plain">'+rows.join('')+'</ul>';
function reveal(q,right,rows){return over(q.category+' / Auflösung')+'<h1>'+esc(right)+'</h1><p>'+esc(q.fact)+'</p>'+list(rows.map(r=>'<li><span><b>'+esc(r.name)+'</b><br><span class="dim">'+(r.choice===null?'Zeit abgelaufen':esc(r.choice))+'</span></span><strong class="points">'+(r.delta>0?'+':'')+r.delta+'</strong></li>'));}
function ending(ps){const order=ranking(ps),w=order.filter(x=>x.score===order[0].score);return over('Endstand')+'<h1>'+esc(ps.length===1?'Dein Ergebnis':w.length>1?'Gleichstand an der Spitze':order[0].name+' gewinnt!')+'</h1>'+list(order.map(p=>'<li><span><b>'+esc(p.name)+'</b><br><small>'+p.hits+'/7 richtig · längste Serie '+p.best+'</small></span><strong class="gold">'+p.score+' Pkt.</strong></li>'));}
function draw(){
 const q=deck(game.seed)[game.round],p=game.players[game.turn];
 if(game.phase==='handoff')show(over(modeNames[game.mode]+' / Runde '+(game.round+1))+'<h1>'+esc(p.name)+', du bist dran.</h1><p>Übernimm das Gerät. Die Frage erscheint, sobald du bereit bist.</p>'+actionRow(btn('ready','Ich bin bereit'),btn('home','Später weiterspielen','quiet')));
 if(game.phase==='play'){show(promptView(q,p,game.round,game.deadline));tick();}
 if(game.phase==='reveal')show((game.mode==='couch'?'':over(game.picks[0].correct ? (game.players[0].streak>=3?'Dritter Gang und höher. Serienbonus +200!':'Treffer. Das Studio applaudiert.') : game.picks[0].choice===null?'Der Gong war schneller.':'Daneben. Die nächste Runde gehört dir.'))+reveal(q,q.answers[0],game.picks.map(x=>({...x,name:x.player.name})))+actionRow(btn('next',game.round===6?'Endstand ansehen':'Nächste Runde'),btn('home','Später weiterspielen','quiet')));
 if(game.phase==='done')show(ending(game.players)+(game.history.some(x=>x.missed)?'<details class="box"><summary>Verpasste Fragen nachlesen</summary>'+deck(game.seed).filter(q=>game.history.some(x=>x.q===q.id&&x.missed)).map(q=>'<p><b>'+esc(q.prompt)+'</b><br>'+esc(q.answers[0])+' · '+esc(q.fact)+'</p>').join('')+'</details>':'')+actionRow(btn(game.mode,'Revanche'),btn('home','Zum Quizclub','quiet')));
}
async function api(action,body){let res;try{res=await fetch('./api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(6000)});}catch{throw Error('Keine Verbindung zum Spielserver.');}let json;try{json=await res.json();}catch{throw Error('Hier ist kein Live-Server erreichbar.');}if(!res.ok){const e=Error(json.error||'Server nicht erreichbar.');e.status=res.status;throw e;}return json;}
async function connect(a){if(pending)return;pending=true;try{
 if(a!=='rejoin'){const name=$('#nickname').value.trim(),code=$('#code').value.trim();if(a==='join'&&!/^\d{6}$/.test(code))throw Error('Gib den sechsstelligen Raumcode ein.');
 ticket=await api(a,{name,code});session(ticket);}
 setup='';online=true;uiKey='';await sync('state');
 }catch(e){note(e.message);}finally{pending=false;}}
let polling=false;
async function sync(action='state',extra={}){
 if(!ticket||!online)return;
 if(action==='state'&&polling)return;const current=ticket;polling=true;
 try{const state=await api(action,{...current,...extra});if(ticket!==current||!online)return;
 if(state.left){ticket=null;session(null);home();return;}
 // Ignore stale responses if a rapid action overtakes a poll.
 if(live?.code===state.code && state.serverNow<live.serverNow)return;
 live=state;clockOffset=state.serverNow-Date.now();if($('#connection'))$('#connection').textContent='';drawRoom();
 }catch(e){if((e.status===403||e.status===404)&&current===ticket){ticket=null;session(null);home();note(e.message);}else if(action!=='state')note(e.message);else if($('#connection'))$('#connection').textContent='Verbindung unterbrochen. Erneuter Versuch läuft.';else note(e.message);}
 finally{polling=false;}
}
function drawRoom(){const s=live,p=s.players[s.me],key=JSON.stringify([s.code,s.phase,s.round,s.me,s.players,s.results]);if(key===uiKey){tick();return;}const previous=uiKey,boost=$('#boost')?.checked, focusIndex=document.activeElement?.dataset?.index;const wasPlay=$('#boost')||$('.answer');uiKey=key;
 let html='';if(s.phase==='lobby'){html=over('Live-Studio / Warteraum')+'<h1>Raum <span class="code">'+esc(s.code)+'</span></h1><p>Öffnet diese Spieladresse auf euren Geräten und gebt den Raumcode ein.</p>'+list(s.players.map((p,i)=>'<li>'+esc(p.name)+(i===0?' · Spielleitung':'')+'</li>'))+(s.host&&s.players.length>=2?btn('start','Show starten'):'<p>Warten auf '+(s.host?'eine zweite Person':'den Start')+' …</p>');}
 if(s.phase==='play')html=p.locked?over('Runde '+(s.round+1))+'<h1>Antwort abgegeben.</h1><p>'+s.players.filter(x=>x.locked).length+' von '+s.players.length+' haben gewählt.</p><span class="timer" id="clock"></span>':promptView(s.question,p,s.round,s.deadline);
 if(s.phase==='reveal')html=reveal(s.question,s.question.right,s.results)+(s.host?btn('advance',s.round===6?'Endstand ansehen':'Nächste Runde'):'<p>Die Spielleitung startet die nächste Runde.</p>');
 if(s.phase==='done')html=ending(s.players);
 show(html+'<p id="connection" role="status"></p>'+actionRow(btn('leave',s.host?'Raum beenden':'Raum verlassen','quiet')));
 if(s.phase==='play'&&!p.locked&&previous&&wasPlay){if($('#boost'))$('#boost').checked=Boolean(boost);if(focusIndex)document.querySelector('[data-index="'+focusIndex+'"]')?.focus();}tick();
}
function tick(){const clock=$('#clock');if(!clock)return;
 const deadline=online?live?.deadline:game?.deadline;if(!deadline){clock.textContent='Ohne Zeitlimit';return;}
 const remain=Math.max(0,deadline-Date.now()-(online?clockOffset:0));clock.textContent=Math.ceil(remain/1000)+' s';const bar=$('.clockbar i');if(bar)bar.style.width=Math.min(100,remain/(online?300:250))+'%';
 if(!remain&&!online&&game.phase==='play')answer(null,false);}
function choose(i){const boost=$('#boost')?.checked||false;if(online){if(pending||live?.phase!=='play')return;pending=true;sync('pick',{round:live.round,choice:live.question.options[i],boost}).finally(()=>pending=false);}else if(game?.phase==='play')answer(deck(game.seed)[game.round].options[i],boost);}
stage.addEventListener('click',e=>{const el=e.target.closest('button');if(!el)return;if(el.hasAttribute('data-index')){choose(Number(el.dataset.index));return;}const a=el.dataset.act;
 if(Object.hasOwn(modeNames,a)){setupView(a);return;}
 switch(a){case 'home':home();break;case 'resume':draw();break;case 'begin':begin();break;case 'ready':openQuestion();break;case 'next':next();break;
 case 'help':modal('<h2>So spielst du</h2><p>Sechs Themen, danach ein Finale. Richtige Antworten bringen 500 bis 1.500 Punkte. Ab dem dritten Treffer in Folge gibt es pro Treffer 200 extra.</p><p>Einmal pro Partie darfst du den Grundwert verdoppeln. Liegst du daneben, verlierst du den einfachen Grundwert. Ohne Einsatz kostet ein Fehler keine Punkte. Bei Zeitablauf endet die Serie.</p><p>Wähle per Touch, Klick oder Taste 1 bis 4. Im Sofaduell löst ihr gemeinsam auf. Im Live-Studio habt ihr pro Frage 30 Sekunden.</p>');break;
 case 'history':modal('<h2>Meine Ergebnisse</h2>'+(!records.length?'<p>Nach deiner ersten Solopartie erscheint hier dein Ergebnis.</p>':list(records.slice(0,10).map(r=>'<li><span>'+esc(r.date)+' · '+esc(modeNames[r.mode])+(r.relaxed?' · ohne Uhr':'')+'</span><b>'+esc(r.score)+'</b></li>'))));break;
 case 'create':case 'join':case 'rejoin':connect(a);break;case 'start':sync('start');break;case 'advance':sync('next',{round:live.round});break;case 'leave':modal('<h2>'+ (live.host?'Raum für alle beenden?':'Raum verlassen?')+'</h2>'+btn('confirmLeave','Jetzt bestätigen'));break;}
});
dialog.addEventListener('click',e=>{if(e.target.dataset.act==='confirmLeave'){e.preventDefault();dialog.close();sync('leave');}});
$('#settings').onclick=()=>modal('<h2>Einstellungen</h2><label class="toggle"><input id="voice" type="checkbox" '+(settings.voice?'checked':'')+'>Lokale Fragen vorlesen</label><label class="toggle"><input id="pace" type="checkbox" '+(settings.relaxed?'checked':'')+'>Neue lokale Partien ohne Zeitlimit</label><p>Die Stimme verwendet die Sprachausgabe deines Geräts. Die Uhr einer laufenden Partie läuft weiter.</p>');
document.addEventListener('change',e=>{if(e.target.id==='count')names();if(e.target.id==='voice'){settings.voice=e.target.checked;if(!settings.voice)window.speechSynthesis?.cancel();}if(e.target.id==='pace'){settings.relaxed=e.target.checked;if($('#relaxed'))$('#relaxed').checked=settings.relaxed;}write('options',settings);});
document.addEventListener('keydown',e=>{if(dialog.open||e.repeat||e.ctrlKey||e.altKey||e.metaKey||!/^\d$/.test(e.key))return;const b=document.querySelector('[data-index="'+(Number(e.key)-1)+'"]');if(b){e.preventDefault();b.click();}});
setInterval(tick,200);setInterval(()=>{if(online&&!pending&&!document.hidden)sync();},1000);
home();if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
