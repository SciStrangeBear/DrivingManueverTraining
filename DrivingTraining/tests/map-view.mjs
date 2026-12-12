import assert from 'node:assert/strict';
import {mapTransform,zoomMapAt,resetMapView} from '../src/scripts/modules/map-view.js?v=27';
const base={zoom:.8,x:100,y:50};
let view=mapTransform(base,1000,800,'one');
assert.equal(view.zoom,.8);
const p={x:650,y:300},world={x:(p.x-view.x)/view.zoom,y:(p.y-view.y)/view.zoom};
zoomMapAt(view,p.x,p.y,-120);view=mapTransform(base,1000,800,'one');
assert.ok(view.factor>1);assert.ok(Math.abs(world.x*view.zoom+view.x-p.x)<1e-9);assert.ok(Math.abs(world.y*view.zoom+view.y-p.y)<1e-9);
// Multiple wheel events before the next drawing frame must preserve the anchor too.
zoomMapAt(view,p.x,p.y,-120);zoomMapAt(view,p.x,p.y,-120);view=mapTransform(base,1000,800,'one');
assert.ok(Math.abs(world.x*view.zoom+view.x-p.x)<1e-9);
for(let i=0;i<200;i++){zoomMapAt(view,500,400,-200);view=mapTransform(base,1000,800,'one');}assert.equal(view.factor,4);
for(let i=0;i<200;i++){zoomMapAt(view,500,400,200);view=mapTransform(base,1000,800,'one');}assert.equal(view.factor,.5);
resetMapView();view=mapTransform(base,1000,800,'one');assert.equal(view.factor,1);assert.equal(view.x,base.x);
zoomMapAt(view,500,400,-200);view=mapTransform(base,1000,800,'two');assert.equal(view.factor,1,'Level or stage changes reset framing');
console.log('PASS: cursor anchored zoom, repeated wheel events, bounds, reset and stage changes.');
