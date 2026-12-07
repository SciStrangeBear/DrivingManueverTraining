import assert from 'node:assert/strict';
globalThis.window={innerWidth:1200,innerHeight:800};
globalThis.document={getElementById:()=>null,querySelectorAll:()=>[]};
globalThis.cancelAnimationFrame=()=>{};
const {car}=await import('../src/scripts/modules/car.js');
const {getCarBounds,lineHitsBody}=await import('../src/scripts/modules/geometry.js');
const {LevelManager}=await import('../src/scripts/modules/level_manager.js');
const {Level5:level,MAP_SCALE:s}=await import('../src/scripts/modules/levels/level5.js');
LevelManager.init();LevelManager.loadLevel(4);
assert.equal(LevelManager.levels.length,5);assert.equal(LevelManager.currentLevel,level);
const bounds=getCarBounds({x:0,y:0,angle:0});assert.ok(Math.abs((bounds[1].y-bounds[0].y)/s-1.8)<1e-12);
assert.ok(Math.abs(level.garage.width/s-2.3)<1e-12);assert.ok(Math.abs(level.garage.height/s-5.2)<1e-12);
assert.ok(Math.abs(level.side.width/s-7.75)<1e-12);assert.ok(Math.abs(level.side.height/s-2.5)<1e-12);
assert.ok(level.lines.every(line=>Object.values(line).filter(v=>typeof v==='number').every(Number.isFinite)));
assert.ok(level.lines.every(line=>!lineHitsBody(line,car)),'Start must be clear of boundaries');
assert.equal(level.curve.length,181);assert.ok(Math.abs(level.curveEnd.heading+Math.PI/2)<1e-10);
// Parking at the end cannot bypass the two parking exercises and ordered gates.
Object.assign(car,{x:49.63*s,y:23*s,angle:-Math.PI/2,speed:0});assert.equal(level.checkVictoryCondition(),false);
for(const zone of [level.garage,level.side]) {
 const vertical=zone===level.garage;
 Object.assign(car,{x:zone.x+(vertical?zone.width/2:.5*s),y:zone.y+(vertical?zone.height-.5*s:zone.height/2),angle:vertical?-Math.PI/2:0,speed:0});
 for(let i=0;i<48;i++)assert.equal(level.checkVictoryCondition(),false);
}
assert.equal(level.phase,2);
for(const [x,y] of level.gates){Object.assign(car,{x:x*s,y:y*s});level.checkVictoryCondition();}
Object.assign(car,{x:49.63*s,y:23*s,angle:-Math.PI/2,speed:0});assert.equal(level.checkVictoryCondition(),true);
LevelManager.loadLevel(4);assert.equal(level.phase,0);assert.equal(level.checkpoint,0);
console.log('PASS: fifth-level registration, 1.8 m width calibration, standard dimensions, clear spawn, tangent S bends, ordered objectives and complete reset.');
