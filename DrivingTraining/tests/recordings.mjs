import assert from 'node:assert/strict';
globalThis.window={innerWidth:1200,innerHeight:800};
const nodes=new Map();const node=id=>{if(!nodes.has(id))nodes.set(id,{hidden:false,textContent:'',value:'',files:[],classList:{toggle(){}},setAttribute(){},children:[],replaceChildren(){this.children=[];},append(...items){this.children.push(...items);},showModal(){this.open=true;},close(){this.open=false;}});return nodes.get(id);};
globalThis.document={hidden:false,getElementById:node,querySelector:node,querySelectorAll:()=>[],body:{classList:{toggle(){}}},createElement:()=>node(Math.random())};
globalThis.cancelAnimationFrame=()=>{};globalThis.fetch=async()=>({json:async()=>[]});
globalThis.ResizeObserver=class{observe(){}};
let stored='[]';globalThis.localStorage={getItem:()=>stored,setItem:(k,v)=>stored=v};
const {LevelManager:LM}=await import('../src/scripts/modules/level_manager.js?v=28');
const {car}=await import('../src/scripts/modules/car.js?v=28');
const r=await import('../src/scripts/modules/recordings.js?v=28');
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


// Use the minute-long clip to measure rate changes without reaching the end.
car.showPrediction=false;car.predictionAlpha=0;
node('record-open').onclick();
const longRow=node('record-list').children.find(row=>row.children.some(n=>n.textContent?.includes('60.0 秒')));
longRow.children.find(n=>n.textContent==='播放').onclick();
assert.equal(node('replay-speed').value,'1');
assert.equal(car.showPrediction,true);assert.equal(car.predictionAlpha,1);
assert.ok(Object.values(car.predictedTrails).every(points=>points.length>0));
const {advancePose}=await import('../src/scripts/modules/geometry.js?v=28');
const {CAR_CONFIG,PREDICT_CONFIG,SCALE}=await import('../src/scripts/modules/config.js?v=28');
const expected={x:car.x,y:car.y,angle:car.angle};
advancePose(expected,(car.speed>=0?1:-1)*PREDICT_CONFIG.STEP_SIZE*SCALE,car.steerAngle);
assert.ok(Math.abs(car.predictedTrails.fl[0].x-(expected.x+CAR_CONFIG.L*Math.cos(expected.angle)+CAR_CONFIG.W/2*Math.sin(expected.angle)))<1e-8);
let now=1000;
for(const [speed,expectedTime] of [['0.5','0.5 / 60.0 秒'],['1','1.5 / 60.0 秒'],['2','3.5 / 60.0 秒']]){
 node('replay-speed').value=speed;node('replay-speed').onchange();r.playbackFrame(now);
 for(let i=0;i<10;i++){now+=100;r.playbackFrame(now);}
 assert.equal(node('replay-time').textContent,expectedTime);
}
node('replay-pause').onclick();const frozen=node('replay-time').textContent;
node('replay-speed').value='0.5';node('replay-speed').onchange();now+=100;r.playbackFrame(now);now+=100;r.playbackFrame(now);
assert.equal(node('replay-time').textContent,frozen);assert.ok(car.predictedTrails.fl.length);
node('replay-pause').onclick();r.playbackFrame(now);now+=100;r.playbackFrame(now);
assert.equal(node('replay-time').textContent,'3.6 / 60.0 秒');
r.stopPlayback();assert.equal(car.showPrediction,false);assert.equal(car.predictionAlpha,0);
console.log('PASS: default speed, 0.5x/1x/2x timeline progression, paused rate changes, predicted wheel geometry and restoration of original prediction preference.');
