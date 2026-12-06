import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {deflateSync} from 'node:zlib';
const root=new URL('../',import.meta.url),out=new URL('dist/',root);
await mkdir(new URL('game/',out),{recursive:true});
const files=['index.html','icon.svg','manifest.webmanifest','game/style.css','game/app.js','game/rules.js','game/questions.js'];
const hash=createHash('sha256');
for(const f of files){await copyFile(new URL(f,root),new URL(f,out));hash.update(await readFile(new URL(f,out)));}
function png(size){
 function chunk(type,buf){const data=Buffer.concat([Buffer.from(type),buf]);let crc=0xffffffff;
 for(const byte of data){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
 const head=Buffer.alloc(4),tail=Buffer.alloc(4);head.writeUInt32BE(buf.length);tail.writeUInt32BE((crc^0xffffffff)>>>0);return Buffer.concat([head,data,tail]);}
 const pixels=Buffer.alloc(size*(size*3+1));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const u=x/size,v=y/size;const n=v>.29&&v<.71&&((u>.2&&u<.29)||(u>.49&&u<.58)||(u>.25&&u<.54&&Math.abs(v-(.33+(u-.25)*1.15))<.065));const bar=v>.29&&v<.71&&u>.69&&u<.78;const rgb=n?[255,191,98]:bar?[166,241,200]:[17,22,34],offset=y*(3*size+1)+1+x*3;for(let c=0;c<3;c++)pixels[offset+c]=rgb[c];}
 const hdr=Buffer.alloc(13);hdr.writeUInt32BE(size);hdr.writeUInt32BE(size,4);hdr[8]=8;hdr[9]=2;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hdr),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);}
for(const size of [192,512]){const path='icon-'+size+'.png',bytes=png(size);files.push(path);await writeFile(new URL(path,out),bytes);hash.update(bytes);}
const version=hash.digest('hex').slice(0,12);
await writeFile(new URL('sw.js',out),`const prefix='nacht-v1:'+self.registration.scope+':', cache=prefix+'${version}';
const files=${JSON.stringify(files.map(f=>'./'+f))};
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(caches.open(cache).then(async c=> (await c.match(e.request.mode==='navigate'?'./index.html':e.request))||fetch(e.request)));});`);
console.log('Produktionsbuild erstellt: dist/ ('+version+')');
