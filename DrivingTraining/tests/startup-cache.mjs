import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=new URL('../src/',import.meta.url);
const worker=readFileSync(new URL('sw.js',src),'utf8');
const assets=[...worker.matchAll(/'\.\/(.*?)'/g)].map(m=>m[1]);
const scripts=assets.filter(p=>/\.js(?:\?|$)/.test(p));
for(const path of scripts) {
 assert.ok(path.endsWith('?v=20'),path);
 const code=readFileSync(new URL(path.split('?')[0],src),'utf8');
 for(const [,dependency] of code.matchAll(/(?:from\s+|import\s*)['"]([^'"]+)['"]/g)) {
  if(!dependency.startsWith('.'))continue;
  const url=new URL(dependency,new URL(path,src));
  assert.ok(scripts.includes(url.href.slice(src.href.length)),`Dependency absent from release cache: ${dependency}`);
 }
}
const events={}, deleted=[], stores=new Map();let offline=false,skipped=false,claimed=false;
const base='https://training.example/src/';
const key=request=>new URL(typeof request==='string'?request:request.url,base).href;
const open=async name=>{
 if(!stores.has(name))stores.set(name,new Map());
 const entries=stores.get(name);
 return {addAll:async requests=>{for(const request of requests)entries.set(key(request),new Response('release'));},
  match:async request=>entries.get(key(request)),put:async(request,response)=>entries.set(key(request),response)};
};
stores.set('driving-sim-v15-bounds',new Map());stores.set('unrelated-app',new Map());
vm.runInNewContext(worker,{
 self:{location:{origin:'https://training.example'},addEventListener:(type,fn)=>events[type]=fn,
  skipWaiting:async()=>{skipped=true;},clients:{claim:async()=>{claimed=true;}}},
 caches:{open,keys:async()=>[...stores.keys()],delete:async name=>{deleted.push(name);stores.delete(name);}},
 Request:class{constructor(url){this.url=new URL(url,base).href;}},URL,console,
 fetch:async request=>{if(offline)throw new Error('Offline');return new Response('network');}
});
const lifecycle=async type=>{let pending;events[type]({waitUntil:p=>pending=p});await pending;};
await lifecycle('install');assert.equal(skipped,true);
await lifecycle('activate');assert.equal(claimed,true);
assert.deepEqual(deleted,['driving-sim-v15-bounds']);assert.ok(stores.has('unrelated-app'));
const request=async(path,mode='cors')=>{
 let response;
 events.fetch({request:{url:new URL(path,base).href,method:'GET',mode},respondWith:p=>response=p});
 return response;
};
assert.equal(await (await request('views/','navigate')).text(),'network','Online HTML is refreshed');
offline=true;
assert.equal(await (await request('views/','navigate')).text(),'network','Navigation remains available offline');
assert.equal(await (await request('scripts/modules/car.js?v=20')).text(),'release','Modules use current release cache');
const html=readFileSync(new URL('views/index.html',src),'utf8');
assert.ok(html.includes('controllerchange'));assert.ok(html.includes("updateViaCache:'none'"));
console.log('PASS: complete module graph shares one release, immediate worker upgrade, cache isolation, fresh navigation and offline fallback.');
