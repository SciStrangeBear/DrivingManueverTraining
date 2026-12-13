import assert from 'node:assert/strict';
let now=100, reduced=false, raf=0, mounts=0;
const canceled=[];
const gradient={addColorStop(){}};
const ctx=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,fillText(){throw new Error('Victory must not draw text');}}, {get(target,key){return target[key] ?? (()=>{});}});
const stage={clientWidth:900,clientHeight:600,appendChild(canvas){canvas.parentElement=this;mounts++;}};
globalThis.window={devicePixelRatio:3,addEventListener(){},matchMedia:()=>({matches:reduced})};
globalThis.document={hidden:false,getElementById:id=>id==='stage'?stage:null,addEventListener(){},createElement:()=>({style:{},setAttribute(){},getContext:()=>ctx})};
globalThis.performance={now:()=>now};
globalThis.requestAnimationFrame=()=>++raf;
globalThis.cancelAnimationFrame=id=>canceled.push(id);
const {VictoryEffect:effect}=await import('../src/scripts/modules/VictoryEffect.js?v=29');
effect.init();effect.init();assert.equal(mounts,1);assert.equal(effect.canvas.parentElement,stage);assert.equal(effect.canvas.style.pointerEvents,'none');assert.equal(effect.canvas.width,1800);
effect.play();const firstFrame=effect.frameId;effect.play();assert.equal(effect.frameId,firstFrame,'No duplicate animation loops');
const snapshots=[];
for(const fps of [30,60,120,144]) {
 effect.cleanup();now=100;effect.play();
 const random=Math.random;Math.random=()=>.5;
 for(let frame=0;frame<=fps*2;frame++)effect.animate(100+frame*1000/fps);
 snapshots.push(effect.particles.map(p=>effect.position(p,2000-p.at)));
 Math.random=random;
 assert.ok(effect.particles.length<=effect.config.maxParticles);
 effect.animate(100+effect.config.duration);assert.equal(effect.isActive,false);assert.equal(effect.particles.length,0);assert.equal(effect.frameId,null);
}
for(const snapshot of snapshots)assert.deepEqual(snapshot,snapshots[0],'Particle trajectories must be independent of refresh rate');
effect.play();effect.animate(now+700);assert.ok(effect.particles.length>0);effect.cleanup();effect.animate(now+900);assert.equal(effect.particles.length,0);assert.equal(effect.shells.length,0);
reduced=true;effect.play();effect.animate(now+200);assert.ok(effect.particles.length<=40);const particle=effect.particles[0];assert.deepEqual(effect.position(particle,10),effect.position(particle,500),'Reduced motion uses stationary sparks');effect.animate(now+1200);assert.equal(effect.isActive,false);
reduced=false;effect.play();document.hidden=true;effect.animate(now+100);assert.equal(effect.isActive,false);assert.ok(canceled.length>0);
console.log('PASS: no text, bounded particles, deterministic trajectories at 30/60/120/144 Hz, cleanup, duplicate playback, DPI, reduced motion and hidden-page stop.');
