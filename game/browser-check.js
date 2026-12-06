// Start the system Chromium browser with a private profile and exercise the real UI.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {serve} from './server.js';
const profile=await mkdtemp(join(tmpdir(),'quiz-browser-'));
const server=serve().listen(0,'127.0.0.1');await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
const browser=spawn(process.env.CHROME_BIN||'google-chrome',['--headless','--disable-gpu','--disable-dev-shm-usage','--no-first-run','--disable-extensions','--remote-debugging-pipe','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','inherit','pipe','pipe'],windowsHide:true});
let serial=0,buf='';const calls=new Map();
browser.stdio[4].on('data',bytes=>{buf+=bytes;let pos;while((pos=buf.indexOf('\0'))>=0){const msg=JSON.parse(buf.slice(0,pos));buf=buf.slice(pos+1);const cb=calls.get(msg.id);if(cb){calls.delete(msg.id);cb(msg);}}});
function send(method,params={},sessionId){const id=++serial;return new Promise((ok,fail)=>{const timeout=setTimeout(()=>{calls.delete(id);fail(Error(method+' timeout'));},10000);calls.set(id,m=>{clearTimeout(timeout);m.error?fail(Error(m.error.message)):ok(m.result);});browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');});}
try{
 const {targetId}=await send('Target.createTarget',{url:origin});
 const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
 const js=async(expression)=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||expression);return r.result.value;};
 async function wait(expr){for(let i=0;i<100;i++){if(await js(expr))return;await new Promise(r=>setTimeout(r,60));}throw Error('Missing: '+expr);}
 const click=async selector=>{const ref='document.querySelector('+JSON.stringify(selector)+')';await wait(ref+'!==null');await js(ref+'.click()');};
 const act=k=>click('[data-act="'+k+'"]');
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true},sessionId);
 await act('solo');await act('begin');
 for(let i=0;i<7;i++){await click('[data-index="1"]');await act('next');}
 await wait("document.querySelector('h1')?.textContent==='Dein Ergebnis'");
 assert.ok(await js('document.documentElement.scrollWidth<=window.innerWidth'));
 await act('home');await act('history');await wait("document.querySelector('dialog').textContent.includes('Soloshow')");await js("document.querySelector('dialog').close()");
 await act('couch');await act('begin');await act('ready');await click('[data-index="0"]');await wait("document.querySelector('h1').textContent.includes('Person 2')");
 await send('Page.reload',{},sessionId);await act('resume');await act('ready');await click('[data-index="0"]');
 await wait("document.querySelectorAll('li').length===2");
 console.log('Browserprüfung bestanden: Solopartie, Ergebnisverlauf, mobile Breite, Sofaduell, Wiederaufnahme.');
}finally{browser.kill();server.close();await rm(profile,{recursive:true,force:true,maxRetries:3}).catch(()=>{});}
