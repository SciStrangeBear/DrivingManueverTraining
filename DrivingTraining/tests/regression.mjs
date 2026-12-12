import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const events={}; let now=1000;
globalThis.performance={now:()=>now};
globalThis.window={innerWidth:1200,innerHeight:800,addEventListener:(name,fn)=>events[name]=fn};
globalThis.document={querySelectorAll:()=>[],getElementById:()=>null,addEventListener:(name,fn)=>events[name]=fn};
globalThis.cancelAnimationFrame=()=>{};
const {car,updateCar}=await import('../src/scripts/modules/car.js?v=28');
const {LevelManager}=await import('../src/scripts/modules/level_manager.js?v=28');
const {createStepper}=await import('../src/scripts/modules/clock.js?v=28');
const {initInput,isKeyPressed}=await import('../src/scripts/modules/input.js?v=28');
const {lineHitsBody,getCarBounds,advancePose}=await import('../src/scripts/modules/geometry.js?v=28');
const {CAR_CONFIG,SPEED_TO_KMH_FACTOR}=await import('../src/scripts/modules/config.js?v=28');
initInput();LevelManager.init();
const down=key=>events.keydown({key,preventDefault(){}});
const results=[];
for(const fps of [30,60,120,144]){
 LevelManager.loadLevel(0); Object.assign(car,{x:0,y:0,angle:0,speed:CAR_CONFIG.maxSpeed});
 down('w'); now+=1000;
 const clock=createStepper(()=>updateCar());
 for(let frame=0;frame<=fps;frame++)clock.tick(frame*1000/fps);
 results.push(car.x);
}
for(const distance of results)assert.ok(Math.abs(distance-112.5)<1e-8);
assert.ok(Math.abs(CAR_CONFIG.maxSpeed*SPEED_TO_KMH_FACTOR-10.125)<1e-8);
down('w');events.blur();assert.equal(isKeyPressed('w'),false);
LevelManager.loadLevel(0);Object.assign(car,{x:837,y:450,angle:-Math.PI/2,speed:0});
assert.equal(LevelManager.currentLevel.checkVictoryCondition(),false);
Object.assign(car,{x:860,y:450});
let wins=0;for(let i=0;i<600;i++)if(LevelManager.update(1/60))wins++;
assert.equal(wins,1);LevelManager.loadLevel(0);assert.equal(LevelManager.completed,false);
const body={x:0,y:0,angle:0};
assert.equal(lineHitsBody({x1:10,y1:0,x2:20,y2:0},body),true);
assert.equal(lineHitsBody({x1:-20,y1:41,x2:150,y2:41},body),true);
assert.equal(lineHitsBody({x1:-20,y1:42,x2:150,y2:42},body),false);
assert.equal(getCarBounds(body).length,4);
const pose={...body};advancePose(pose,100,0.05);assert.ok(pose.y>0);
// A flashing wall must still reset the car on every contact.
CAR_CONFIG.gameMode='real';const level=LevelManager.currentLevel;
for(let attempt=0;attempt<2;attempt++){
 const line=level.lines[0];line.isColliding=true;line.flashTimer=Date.now();
 Object.assign(car,{x:340,y:450,angle:-Math.PI/2,speed:0});updateCar();
 assert.equal(car.x,level.start.x);
}
CAR_CONFIG.gameMode='practice';
const sw=readFileSync(new URL('../src/sw.js?v=28',import.meta.url),'utf8');
for(const [,asset] of sw.matchAll(/'\.\/(.*?)'/g))assert.ok(existsSync(new URL('../src/'+asset.split('?')[0],import.meta.url)),asset);
const manifest=JSON.parse(readFileSync(new URL('../src/manifest.json',import.meta.url)));
for(const icon of manifest.icons)assert.ok(existsSync(new URL('../src/'+icon.src,import.meta.url)));
console.log('PASS: 30/60/120/144 Hz distance, calibrated speed, blur release, unified bounds, single victory, resets, geometry and offline asset paths.');

// Timed return from either lock or a partial turn, including a tap between ticks.
const up=key=>events.keyup({key});
for(const initial of [-CAR_CONFIG.maxSteer,CAR_CONFIG.maxSteer,0.1]) {
 LevelManager.loadLevel(0);
 Object.assign(car,{steerAngle:initial,targetSteerAngle:initial});
 down('t');up('t');
 let previous=Math.abs(initial);
 for(let tick=1;tick<=30;tick++) {
  updateCar();
  assert.ok(Math.abs(car.steerAngle)<=previous+1e-12,'Return must be monotonic');
  if(tick<30)assert.ok(Math.abs(car.steerAngle)>0,'Must not finish early');
  if(tick===15)assert.ok(Math.abs(car.steerAngle-initial/2)<1e-12,'Halfway at 0.25 s');
  previous=Math.abs(car.steerAngle);
 }
 assert.equal(car.steerAngle,0);assert.equal(car.targetSteerAngle,0);assert.equal(car.steeringReturn,null);
}
// Rendering frequency must not change the 0.5 second return.
for(const fps of [30,60,120,144]) {
 LevelManager.loadLevel(0);Object.assign(car,{steerAngle:CAR_CONFIG.maxSteer,targetSteerAngle:CAR_CONFIG.maxSteer});
 down('t');up('t');const clock=createStepper(()=>updateCar());
 for(let frame=0;frame<=fps/2;frame++)clock.tick(frame*1000/fps);
 assert.equal(car.steerAngle,0,`Return at ${fps} Hz`);
 assert.ok(clock.alpha>=0 && clock.alpha<=1);
}
LevelManager.loadLevel(0);Object.assign(car,{steerAngle:CAR_CONFIG.maxSteer,targetSteerAngle:CAR_CONFIG.maxSteer});
down('t');for(let tick=0;tick<10;tick++)updateCar();
const midReturn=car.steerAngle;
down('q');updateCar();assert.equal(car.steeringReturn.to,-CAR_CONFIG.maxSteer);assert.ok(car.steerAngle<midReturn,'New shortcut interrupts the return');up('q');
// Holding T must not restart it after another shortcut takes over.
updateCar();assert.equal(car.steeringReturn.to,-CAR_CONFIG.maxSteer);up('t');
down('a');updateCar();assert.equal(car.steeringReturn,null);up('a');
down('t');updateCar();assert.ok(car.steeringReturn);LevelManager.loadLevel(1);updateCar();assert.equal(car.steeringReturn,null);assert.equal(car.steerAngle,0);assert.equal(car.previousSteerAngle,0);
console.log('PASS: 0.5 s return, short taps, both directions, partial angle, render rates, manual takeover and reset.');

for(const [key,target] of [['q',-CAR_CONFIG.maxSteer],['e',CAR_CONFIG.maxSteer],['t',0]]) {
 for(const start of [-CAR_CONFIG.maxSteer,0,0.1,CAR_CONFIG.maxSteer]) {
  LevelManager.loadLevel(0);Object.assign(car,{steerAngle:start,targetSteerAngle:start});
  down(key);up(key);let previous=start;
  for(let tick=1;tick<=30;tick++) {
   updateCar();
   assert.ok(Math.abs(target-car.steerAngle)<=Math.abs(target-previous)+1e-12,'Monotonic shortcut');
   if(tick===15)assert.ok(Math.abs(car.steerAngle-(start+target)/2)<1e-12,'Same easing at 0.25 s');
   if(start!==target && tick<30)assert.notEqual(car.steerAngle,target,'No early completion');
   previous=car.steerAngle;
  }
  assert.equal(car.steerAngle,target);assert.equal(car.targetSteerAngle,target);assert.equal(car.steeringReturn,null);
 }
 for(const fps of [30,60,120,144]) {
  LevelManager.loadLevel(0);Object.assign(car,{steerAngle:0.2,targetSteerAngle:0.2});
  down(key);const clock=createStepper(()=>updateCar());
  for(let frame=0;frame<=fps/2;frame++)clock.tick(frame*1000/fps);
  assert.equal(car.steerAngle,target);assert.equal(car.steeringReturn,null);
  for(let tick=0;tick<60;tick++)updateCar();
  assert.equal(car.steerAngle,target,'Held shortcut stays at target');up(key);
 }
}
console.log('PASS: Q/E/T share 0.5 s easing from all starting angles, including opposite lock, taps, holds and refresh rates.');

// Idle reaches and holds the same displayed speed at every render rate.
for(const fps of [30,60,120,144]) {
 LevelManager.loadLevel(0);Object.assign(car,{x:-10000,y:-10000,angle:0,idleEnabled:true});
 LevelManager.activityBounds={left:-20000,right:20000,top:-20000,bottom:20000};
 const clock=createStepper(()=>updateCar());
 for(let frame=0;frame<=fps*2;frame++)clock.tick(frame*1000/fps);
 assert.ok(Math.abs(car.speed*SPEED_TO_KMH_FACTOR-5)<1e-10,'Idle holds 5 km/h without W');
 down('w');now+=1000;for(let i=0;i<60;i++)updateCar();up('w');
 assert.ok(Math.abs(car.speed*SPEED_TO_KMH_FACTOR-5)<1e-10,'W does not exceed idle target');
 down('s');now+=1000;for(let i=0;i<60;i++)updateCar();
 assert.ok(car.speed<0,'S can brake and reverse while idle is on');up('s');
 for(let i=0;i<60;i++)updateCar();
 assert.ok(Math.abs(car.speed*SPEED_TO_KMH_FACTOR-5)<1e-10,'Release S resumes idle');
 car.idleEnabled=false;const prior=car.speed;updateCar();assert.ok(car.speed<prior,'Disabling idle restores coasting');
 car.idleEnabled=true;LevelManager.loadLevel(0);assert.equal(car.idleEnabled,false,'Retry switches idle off');
}
console.log('PASS: 5 km/h idle at all render rates, manual braking/reverse, resume, coasting and reset.');
