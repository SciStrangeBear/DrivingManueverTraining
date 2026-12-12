import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root=new URL('../src/assets/answers/',import.meta.url);
const catalog=JSON.parse(readFileSync(new URL('index.json',root),'utf8'));
assert.ok(catalog.includes('level4.json'));
const data=JSON.parse(readFileSync(new URL('level4.json',root),'utf8').replace(/^\uFEFF/,''));
const r=data.recording;
assert.equal(data.format,'driving-recording');assert.equal(data.version,1);assert.equal(r.map.level,3);assert.equal(r.won,true);
assert.ok(r.duration<=60);assert.equal(r.frames.length*r.step,r.duration);
for(const f of [r.initial,...r.frames]){assert.equal(f.length,7);assert.ok(f.every((v,i)=>i===5?typeof v==='boolean':Number.isFinite(v)));}
globalThis.window={innerWidth:1200,innerHeight:800};globalThis.document={getElementById:()=>null,querySelectorAll:()=>[]};globalThis.cancelAnimationFrame=()=>{};
const {car}=await import('../src/scripts/modules/car.js?v=27');
const {LevelManager:LM}=await import('../src/scripts/modules/level_manager.js?v=27');
LM.init();LM.loadLevel(r.map.level);
const fields=['x','y','angle','speed','steerAngle','idleEnabled','idleDirection'];fields.forEach((key,i)=>car[key]=r.frames.at(-1)[i]);
assert.equal(LM.currentLevel.checkVictoryCondition(),true,'Final frame must satisfy the fourth course victory condition');
console.log('PASS: published fourth-course answer, frame integrity, duration and final victory pose.');
