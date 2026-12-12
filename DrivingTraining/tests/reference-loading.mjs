import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const nodes=new Map();const node=id=>{if(!nodes.has(id))nodes.set(id,{children:[],textContent:'',classList:{toggle(){}},replaceChildren(){this.children=[];this.textContent='';},append(...items){this.children.push(...items);},showModal(){this.open=true;},close(){this.open=false;}});return nodes.get(id);};
globalThis.window={innerWidth:1200,innerHeight:800};globalThis.document={getElementById:node,querySelector:node,querySelectorAll:()=>[],createElement:()=>node(Math.random())};globalThis.ResizeObserver=class{observe(){}};globalThis.localStorage={getItem:()=> '[]'};
const {initRecordings,loadReferenceAnswers}=await import('../src/scripts/modules/recordings.js?v=29');
let release;const gate=new Promise(r=>release=r);const requests=[];
globalThis.fetch=async url=>{requests.push(String(url));await gate;return {ok:true,json:async()=>JSON.parse(readFileSync(url,'utf8'))};};
initRecordings();const pending=node('answers-open').onclick();
assert.equal(node('record-list').textContent,'正在加载参考答案…');release();await pending;
assert.equal(node('record-list').children.length,1);assert.equal(node('record-list').children[0].children[0].textContent,'窄路操作参考答案A');
assert.ok(requests.every(u=>u.includes('/src/assets/answers/')));
const loaded=await loadReferenceAnswers();assert.equal(loaded[0].map.level,3);assert.equal(loaded[0].frames.length,3246);
node('record-library').close();globalThis.fetch=async()=>({ok:false});await node('answers-open').onclick();
assert.ok(node('record-list').children.some(n=>n.textContent==='重新加载参考答案'));
console.log('PASS: actual published recording passes production validator, delayed loading updates open answers dialog, module-relative asset paths, HTTP failures display retry.');

