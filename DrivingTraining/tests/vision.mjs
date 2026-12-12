import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {VISION,getVisionGeometry,drawVisionAids} from '../src/scripts/modules/vision.js?v=28';
import {CAR_CONFIG} from '../src/scripts/modules/config.js?v=28';
const data=JSON.parse(readFileSync(new URL('../design/driving-vision-data.json',import.meta.url)));
const {eye,blindZone:z,mirrors,scale}=getVisionGeometry();
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
close(VISION.frontBlindLengthM,data.frontBlindZone.longitudinalDistanceAheadOfFrontM);
close((z[1].x-z[0].x)/scale,2.8);close(z[0].x,CAR_CONFIG.L+10);
close((z[2].y-z[1].y)/scale,data.frontBlindZone.farWidthM);close(z[1].y/scale,-data.frontBlindZone.farLeftOfCenterM);close(z[2].y/scale,data.frontBlindZone.farRightOfCenterM);
for(const mirror of mirrors){close(mirror.radius/scale,25);close(Math.abs(mirror.endAngle-mirror.startAngle)*180/Math.PI,13);}
const calls=[],gradients=[];
const ctx=new Proxy({}, {get:(_,name)=>name==='createRadialGradient'? (...args)=>{const stops=[];gradients.push({args,stops});return {addColorStop:(...stop)=>stops.push(stop)};}:(...args)=>calls.push([name,...args]),set:()=>true});
const state={x:100,y:200,angle:.75,showMirrors:false,showFrontBlind:false};
drawVisionAids(ctx,state,.5,'mirrors');drawVisionAids(ctx,state,.5,'frontBlind');assert.equal(calls.length,0);
state.showMirrors=true;const before=JSON.stringify(state);
drawVisionAids(ctx,state,.5,'mirrors');assert.equal(JSON.stringify(state),before);
assert.equal(calls.filter(c=>c[0]==='arc').length,2,'Mirrors have curved ends');
assert.equal(gradients.length,4,'Both fill and edge use gradients for each mirror');
for(const {stops} of gradients){const alphas=stops.map(s=>Number(s[1].match(/,([.0-9]+)\)$/)[1]));assert.ok(alphas[0]>0);assert.equal(alphas.at(-1),0);for(let i=1;i<alphas.length;i++)assert.ok(alphas[i]<=alphas[i-1]);}
state.showMirrors=false;state.showFrontBlind=true;calls.length=0;
drawVisionAids(ctx,state,.5,'frontBlind');assert.equal(calls.filter(c=>c[0]==='arc').length,0,'No former reference dots');assert.equal(calls.filter(c=>c[0]==='lineTo').length,3,'Blind area is a closed polygon');
assert.ok(calls.some(c=>c[0]==='rotate'&&c[1]===state.angle));
assert.equal(calls.filter(c=>c[0]==='save').length,calls.filter(c=>c[0]==='restore').length);
console.log('PASS: 2.8 m blind zone, saved data consistency, curved mirror fields, independent monotonic fill/edge fades, independent toggles and body transforms.');
