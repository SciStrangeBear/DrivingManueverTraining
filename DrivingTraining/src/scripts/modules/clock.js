import { SIMULATION_HZ } from './config.js?v=21';
export function createStepper(update) {
    const step = 1 / SIMULATION_HZ;
    let previous = null, accumulator = 0;
    return {
        get alpha() { return Math.max(0, Math.min(accumulator / step, 1)); },
        reset() { previous=null; accumulator=0; },
        tick(now) {
            if(previous===null) { previous=now; return; }
            accumulator += Math.min(Math.max((now-previous)/1000,0),0.1);
            previous=now;
            while(accumulator+1e-10>=step) { update(step); accumulator-=step; }
        }
    };
}
