import assert from 'node:assert/strict';
globalThis.window={innerWidth:1200,innerHeight:800};
globalThis.document={getElementById:()=>null,querySelectorAll:()=>[]};
globalThis.cancelAnimationFrame=()=>{};
const {car}=await import('../src/scripts/modules/car.js?v=22');
const {SPEED_TO_KMH_FACTOR}=await import('../src/scripts/modules/config.js?v=22');
const {getCarBounds,lineHitsBody}=await import('../src/scripts/modules/geometry.js?v=22');
const {LevelManager}=await import('../src/scripts/modules/level_manager.js?v=22');
const {Level5:level,MAP_SCALE:s}=await import('../src/scripts/modules/levels/level5.js?v=22');
LevelManager.init();LevelManager.loadLevel(4);
assert.equal(LevelManager.levels.length,5);assert.equal(LevelManager.currentLevel,level);
const bounds=getCarBounds({x:0,y:0,angle:0});assert.ok(Math.abs((bounds[1].y-bounds[0].y)/s-1.8)<1e-12);
assert.ok(Math.abs(level.garage.width/s-2.3)<1e-12);assert.ok(Math.abs(level.garage.height/s-5.2)<1e-12);
assert.ok(Math.abs(level.side.width/s-7.75)<1e-12);assert.ok(Math.abs(level.side.height/s-2.5)<1e-12);
assert.ok(level.lines.every(line=>Object.values(line).filter(v=>typeof v==='number').every(Number.isFinite)));
assert.ok(level.lines.every(line=>!lineHitsBody(line,car)),'Start must be clear of boundaries');
assert.equal(level.curve.length,181);assert.ok(Math.abs(level.curveEnd.heading+Math.PI/2)<1e-10);

for(let index=0;index<4;index++) {
 assert.equal(level.selectStage(index),true);LevelManager.loadLevel(4);
 assert.equal(level.stageIndex,index);assert.equal(level.checkpoint,0);assert.equal(LevelManager.completed,false);
 assert.ok(level.lines.every(line=>!lineHitsBody(line,car)),`Stage ${index+1} spawn clear`);
 const span=level.viewBounds.right-level.viewBounds.left;
 assert.ok(span<1300,'Each stage uses a close individual view, not the entire field');
 assert.equal(level.checkVictoryCondition(),false,'No instant completion');
 const zone=index===0?level.garage:index===1?level.side:index===2?{x:14.5*s,y:23*s,width:5.5*s,height:3.6*s}:level.finish;
 const vertical=index===0||index===3;
 const park=()=>Object.assign(car,{x:zone.x+(vertical?zone.width/2:.5*s),y:zone.y+(vertical?zone.height-.5*s:zone.height/2),angle:vertical?-Math.PI/2:0,speed:0});
 if(index>=2){
  park();assert.equal(level.checkVictoryCondition(),false,'Must traverse this stage before parking');
  for(const [x,y] of level.gates.slice(0,index===2?3:undefined)){Object.assign(car,{x:x*s,y:y*s});level.checkVictoryCondition();}
  if(index===3){
   Object.assign(car,{x:zone.x+zone.width/2,y:zone.y-11,angle:-Math.PI/2});
   assert.equal(level.checkVictoryCondition(),false,'Cannot skip entering the green finish area');
  }
 }
 park();assert.equal(level.checkVictoryCondition(),index!==3,`Stage ${index+1} completion condition`);
 if(index===1){assert.equal(level.start.angle,0);assert.ok(level.start.x<level.side.x);assert.ok(level.side.y>level.start.y,'Bay is on driver right');}
 if(index>=2)assert.equal(level.start.angle,-Math.PI/2,'Enter upward from below');
 if(index===3){
  car.speed=5/SPEED_TO_KMH_FACTOR;
  assert.equal(LevelManager.update(1/60),false,'Being entirely inside green does not complete the stage');
  car.y=zone.y-9;
  assert.equal(LevelManager.update(1/60),false,'Rear of car must clear the far edge');
  car.y=zone.y-11;car.idleEnabled=true;
  assert.equal(LevelManager.update(1/60),true,'Moving car passing completely beyond green completes immediately');
  assert.equal(car.idleEnabled,false,'Completion switches idle off');
 }
 else assert.equal(LevelManager.update(1/60),false,'Parking stages still require a hold');
 if(index===3)assert.equal(LevelManager.completed,true);
 LevelManager.completed=false;LevelManager.parkedTime=0;
 let wins=0;for(let tick=0;tick<120;tick++)if(LevelManager.update(1/60))wins++;
 assert.equal(wins,1,'Independent stage victory');
 LevelManager.loadLevel(4);assert.equal(level.stageIndex,index,'Retry keeps selected stage');assert.equal(level.checkpoint,0);assert.equal(LevelManager.completed,false);
}
assert.equal(level.selectStage(4),false);assert.equal(level.selectStage(-1),false);
level.selectStage(0);LevelManager.loadLevel(0);assert.equal(LevelManager.levels.length,5);
console.log('PASS: four independent stages, local view bounds, per-stage spawns, ordered gates, independent victory, retry and invalid-stage protection.');
