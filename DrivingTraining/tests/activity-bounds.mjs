import assert from 'node:assert/strict';
const events={};
globalThis.window={innerWidth:1200,innerHeight:800,addEventListener:(name,fn)=>events[name]=fn};
globalThis.document={querySelectorAll:()=>[],getElementById:()=>null,addEventListener:()=>{}};
globalThis.performance={now:()=>10000};
globalThis.cancelAnimationFrame=()=>{};
const {car,updateCar}=await import('../src/scripts/modules/car.js?v=16');
const {LevelManager}=await import('../src/scripts/modules/level_manager.js?v=16');
const {getCarBounds,bodyInsideBounds,advanceWithinBounds}=await import('../src/scripts/modules/geometry.js?v=16');
const {initInput}=await import('../src/scripts/modules/input.js?v=16');
initInput();LevelManager.init();
const bounds={left:-500,right:500,top:-500,bottom:500};
for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2,.7])for(const direction of [-1,1]) {
 const pose={x:0,y:0,angle};
 assert.equal(advanceWithinBounds(pose,direction*1000,0,bounds),true);
 assert.equal(bodyInsideBounds(pose,bounds),true,'Entire body remains inside');
 const stopped={...pose};
 assert.equal(advanceWithinBounds(pose,direction*2,0,bounds),true);
 assert.ok(Math.hypot(pose.x-stopped.x,pose.y-stopped.y)<1e-6,'No creeping beyond edge');
 assert.equal(advanceWithinBounds(pose,-direction*2,0,bounds),false,'Can reverse away from edge');
}
for(const idle of [false,true])for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2]) {
 LevelManager.loadLevel(0);LevelManager.activityBounds=bounds;
 Object.assign(car,{x:0,y:0,angle,idleEnabled:idle});
 if(!idle)events.keydown({key:'w',preventDefault(){}});
 for(let tick=0;tick<1600;tick++)updateCar();
 assert.equal(bodyInsideBounds(car,bounds),true);assert.equal(car.speed,0,'Boundary stops both manual and idle movement');
 assert.equal(car.idleEnabled,false,'Boundary shuts off idle');
 events.blur();
}
for(const steer of [-.4,.4]) {
 const pose={x:370,y:0,angle:0};
 for(let tick=0;tick<1000;tick++)advanceWithinBounds(pose,2,steer,bounds);
 assert.equal(bodyInsideBounds(pose,bounds),true,'Turning corners cannot cross boundary');
}
for(let index=0;index<5;index++)for(let stage=0;stage<(index===4?4:1);stage++) {
 if(index===4)LevelManager.levels[4].selectStage(stage);
 LevelManager.loadLevel(index);
 assert.equal(bodyInsideBounds(car,LevelManager.activityBounds),true,'All spawns fit activity area');
 assert.ok(getCarBounds(car).every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
}
console.log('PASS: whole-body boundaries on all sides, reversing, turning, sustained manual input, idle shutdown and all stage spawns.');
