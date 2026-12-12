import assert from 'node:assert/strict';
globalThis.window={innerWidth:1200,innerHeight:800};
const nodes=new Map();const node=id=>{if(!nodes.has(id))nodes.set(id,{hidden:false,textContent:'',value:'',files:[],classList:{toggle(){}},setAttribute(){},children:[],replaceChildren(){this.children=[];},append(...items){this.children.push(...items);},showModal(){this.open=true;},close(){this.open=false;}});return nodes.get(id);};
globalThis.document={hidden:false,getElementById:node,querySelector:node,querySelectorAll:()=>[],body:{classList:{toggle(){}}},createElement:()=>node(Math.random())};
globalThis.cancelAnimationFrame=()=>{};globalThis.fetch=async()=>({json:async()=>[]});
globalThis.ResizeObserver=class{observe(){}};
let stored='[]';globalThis.localStorage={getItem:()=>stored,setItem:(k,v)=>stored=v};
const {LevelManager:LM}=await import('../src/scripts/modules/level_manager.js?v=27');
const {car}=await import('../src/scripts/modules/car.js?v=27');
const r=await import('../src/scripts/modules/recordings.js?v=27');
LM.init();r.initRecordings();
node('record-btn').onclick();r.beforeRecordTick();car.x+=10;r.captureTick(1/60,false);node('record-btn').onclick();
let lib=JSON.parse(stored);assert.equal(lib.length,1);assert.equal(lib[0].frames[0][0],car.x);assert.ok(lib[0].commands.length);assert.equal(lib[0].reason,'手动停止');
node('record-btn').onclick();for(let i=0;i<3600;i++){r.beforeRecordTick();r.captureTick(1/60,false);}lib=JSON.parse(stored);assert.equal(lib[0].frames.length,3600);assert.equal(lib[0].duration,60);assert.equal(lib[0].reason,'达到 60 秒');
node('record-btn').onclick();r.captureTick(1/60,true);lib=JSON.parse(stored);assert.equal(lib[0].won,true);
node('record-btn').onclick();r.captureTick(1/60,false);LM.loadLevel(1);lib=JSON.parse(stored);assert.match(lib[0].reason,/切换地图/);
console.log('PASS: manual stop, command and pose capture, exact 60-second limit, victory stop, level reset stop and browser persistence.');

node('record-open').onclick();
const row=node('record-list').children[0];row.children.find(n=>n.textContent==='播放').onclick();
assert.equal(r.playbackFrame(0),true);r.playbackFrame(10);
node('replay-pause').onclick();assert.equal(node('replay-pause').textContent,'继续');
const paused=node('replay-time').textContent;r.playbackFrame(500);assert.equal(node('replay-time').textContent,paused);
node('replay-pause').onclick();assert.equal(node('replay-pause').textContent,'暂停');
r.stopPlayback();assert.equal(r.playbackFrame(600),false);assert.equal(LM.levels.indexOf(LM.currentLevel),1);
console.log('PASS: playback, pause freezes time, resume and exit restore original course.');

