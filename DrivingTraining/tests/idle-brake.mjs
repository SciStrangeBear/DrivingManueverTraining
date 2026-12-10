import assert from 'node:assert/strict';
const events={},touch={};let now=1000;
const button={dataset:{key:'b'},style:{},classList:{add(){},remove(){},toggle(){}},setPointerCapture(){},addEventListener:(name,fn)=>touch[name]=fn};
globalThis.performance={now:()=>now};
globalThis.window={innerWidth:1200,innerHeight:800,addEventListener:(name,fn)=>events[name]=fn};
globalThis.document={getElementById:()=>null,querySelectorAll:selector=>selector==='.control-btn'?[button]:[],addEventListener(){}};
globalThis.cancelAnimationFrame=()=>{};
const {car,updateCar,toggleIdleGear}=await import('../src/scripts/modules/car.js?v=25');
const {initInput,isKeyPressed}=await import('../src/scripts/modules/input.js?v=25');
const {LevelManager}=await import('../src/scripts/modules/level_manager.js?v=25');
const {createStepper}=await import('../src/scripts/modules/clock.js?v=25');
const {SPEED_TO_KMH_FACTOR}=await import('../src/scripts/modules/config.js?v=25');
initInput();LevelManager.init();
const down=key=>events.keydown({key,preventDefault(){}}),up=key=>events.keyup({key});
function reset(direction){LevelManager.loadLevel(0);LevelManager.activityBounds={left:-20000,right:20000,top:-20000,bottom:20000};Object.assign(car,{x:0,y:0,angle:0,idleEnabled:true,idleDirection:direction});}
for(const direction of [1,-1])for(const fps of [30,60,120,144]) {
 reset(direction);
 const clock=createStepper(()=>updateCar());
 for(let frame=0;frame<=fps;frame++)clock.tick(frame*1000/fps);
 assert.ok(Math.abs(car.speed*SPEED_TO_KMH_FACTOR-direction*5)<1e-10);
 const cruising=car.speed;down('b');updateCar();
 assert.ok(Math.abs(car.speed)>0 && Math.abs(car.speed)<Math.abs(cruising),'Initial braking is gradual');
 let previous=Math.abs(car.speed);
 for(let frame=1;frame<=fps;frame++){
  clock.tick(1000+frame*1000/fps);
  assert.ok(Math.abs(car.speed)<=previous+1e-10,'Braking is monotonic at all frame rates');previous=Math.abs(car.speed);
  assert.ok(direction*car.speed>=0,'Brake never reverses');
 }
 assert.equal(Math.abs(car.speed),0);assert.equal(car.idleEnabled,true,'Brake preserves selected idle');up('b');
 for(let i=0;i<60;i++)updateCar();assert.ok(Math.abs(car.speed*SPEED_TO_KMH_FACTOR-direction*5)<1e-10,'Release resumes selected gear');
 down('b');up('b');updateCar();assert.ok(Math.abs(car.speed)<Math.abs(cruising),'A tap between ticks still brakes');
 down('b');events.blur();assert.equal(isKeyPressed('b'),false,'Blur releases brake');
}
reset(-1);for(let i=0;i<60;i++)updateCar();
touch.pointerdown({preventDefault(){},pointerId:1});const before=Math.abs(car.speed);updateCar();
assert.ok(Math.abs(car.speed)<before,'Touch B brakes reverse idle');touch.pointerup({pointerId:1});assert.equal(isKeyPressed('b'),false);
car.idleDirection=1;let last=car.speed;
for(let i=0;i<60;i++){updateCar();assert.ok(car.speed>=last,'Gear change crosses zero smoothly');assert.ok(car.speed-last<=.1500000001);last=car.speed;}
assert.ok(Math.abs(car.speed*SPEED_TO_KMH_FACTOR-5)<1e-10);
down('b');down('w');down('s');now+=1000;for(let i=0;i<120;i++)updateCar();assert.equal(Math.abs(car.speed),0,'B overrides W/S while idle is enabled');
events.blur();LevelManager.loadLevel(0);assert.equal(car.idleEnabled,false);assert.equal(car.idleDirection,1);
LevelManager.activityBounds={left:-20000,right:20000,top:-20000,bottom:20000};
Object.assign(car,{x:0,y:0,angle:0});
for(const direction of [1,-1]) {
 toggleIdleGear(direction);assert.equal(car.idleEnabled,true);assert.equal(car.idleDirection,direction);
 for(let i=0;i<60;i++)updateCar();const speed=car.speed;
 toggleIdleGear(direction);assert.equal(car.idleEnabled,false,'Click selected gear cancels idle');
 assert.equal(car.speed,speed,'Cancel preserves pose and resumes coasting');updateCar();assert.ok(Math.abs(car.speed)<Math.abs(speed));
}
toggleIdleGear(1);toggleIdleGear(-1);assert.equal(car.idleEnabled,true);assert.equal(car.idleDirection,-1,'Other gear switches direction');
toggleIdleGear(-1);assert.equal(car.idleEnabled,false);toggleIdleGear(-1);assert.equal(car.idleEnabled,true,'Cancelled gear can be enabled again');
const valid=car.idleDirection;toggleIdleGear(0);assert.equal(car.idleDirection,valid);
// Hold cancellation is measured in fixed simulation ticks, with fresh timing per press.
for(const direction of [1,-1])for(const fps of [30,60,120,144]) {
 reset(direction);for(let i=0;i<60;i++)updateCar();down('b');
 const clock=createStepper(()=>updateCar());
 for(let frame=0;frame<fps*1.5;frame++)clock.tick(frame*1000/fps);
 assert.equal(car.idleEnabled,true,'Do not cancel before 1.5 s');
 clock.tick(1500);assert.equal(car.idleEnabled,false,'Cancel at 1.5 s for both gears and every render rate');
 up('b');for(let i=0;i<120;i++)updateCar();assert.equal(Math.abs(car.speed),0,'Release after cancellation never resumes idle');
 toggleIdleGear(direction);for(let i=0;i<60;i++)updateCar();assert.ok(Math.abs(car.speed)>0,'Gear can restart idle after long brake');
}
reset(1);down('b');for(let i=0;i<89;i++)updateCar();assert.equal(car.idleEnabled,true);
up('b');down('b');updateCar();assert.equal(car.idleBrakeTicks,1,'Separate presses cannot accumulate even without an intervening tick');
events.blur();down('b');updateCar();assert.equal(car.idleBrakeTicks,1,'Blur starts a fresh hold');up('b');
reset(-1);touch.pointerdown({preventDefault(){},pointerId:2});
for(let i=0;i<89;i++)updateCar();assert.equal(car.idleEnabled,true);updateCar();assert.equal(car.idleEnabled,false,'Touch long hold also cancels');
touch.pointerup({pointerId:2});updateCar();assert.equal(car.idleBrakeTicks,0);
reset(1);down('b');for(let i=0;i<89;i++)updateCar();toggleIdleGear(-1);updateCar();assert.equal(car.idleBrakeTicks,1,'Changing gear restarts timer');
LevelManager.loadLevel(0);assert.equal(car.idleBrakeTicks,0);assert.equal(car.idleBrakeHoldId,0);
console.log('PASS: D/R 5 km/h idle, damped braking at all frame rates, no reversal, release resume, short taps, touch B, blur release and gear changes.');
console.log('PASS: 1.5 s hold cancels D/R idle, no early cancellation, no auto-resume, independent presses, touch, blur, gear changes and resets.');
