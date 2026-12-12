import { CAR_CONFIG } from './config.js?v=26';

// Rear axle is the shared origin for motion, collision and parking checks.
export function getCarBounds(state) {
    const c = Math.cos(state.angle), s = Math.sin(state.angle);
    const rear = -10, front = CAR_CONFIG.L + 10, halfWidth = CAR_CONFIG.W / 2 + 5;
    return [[front,-halfWidth],[front,halfWidth],[rear,halfWidth],[rear,-halfWidth]]
        .map(([x,y]) => ({x:state.x+x*c-y*s,y:state.y+x*s+y*c}));
}

export function advancePose(state, distance, steer) {
    const curvature = Math.tan(steer) / CAR_CONFIG.L;
    const next = state.angle + distance * curvature;
    if (Math.abs(curvature) < 1e-10) {
        state.x += distance * Math.cos(state.angle);
        state.y += distance * Math.sin(state.angle);
    } else {
        state.x += (Math.sin(next)-Math.sin(state.angle))/curvature;
        state.y += (Math.cos(state.angle)-Math.cos(next))/curvature;
    }
    state.angle = next;
}

export function bodyInsideBounds(state, bounds) {
    return getCarBounds(state).every(p => p.x >= bounds.left && p.x <= bounds.right && p.y >= bounds.top && p.y <= bounds.bottom);
}

// Keep the entire body inside the activity area, including while reversing or turning.
export function advanceWithinBounds(state, distance, steer, bounds) {
    if (!bounds) { advancePose(state, distance, steer); return false; }
    const start = {x:state.x,y:state.y,angle:state.angle};
    const next = {...start};
    advancePose(next, distance, steer);
    if (bodyInsideBounds(next, bounds)) { Object.assign(state,next); return false; }
    let low=0, high=1;
    for(let i=0;i<32;i++) {
        const mid=(low+high)/2, pose={...start};
        advancePose(pose, distance*mid, steer);
        if(bodyInsideBounds(pose,bounds)) low=mid;
        else high=mid;
    }
    Object.assign(state,start);
    advancePose(state,distance*low,steer);
    return true;
}

export function lineHitsBody(line, state) {
    // Transform segment into car-local space, then clip against the body AABB.
    const c=Math.cos(state.angle), s=Math.sin(state.angle);
    const local=(x,y)=>[(x-state.x)*c+(y-state.y)*s,-(x-state.x)*s+(y-state.y)*c];
    const a=local(line.x1,line.y1), b=local(line.x2,line.y2);
    const mins=[-10,-CAR_CONFIG.W/2-5], maxs=[CAR_CONFIG.L+10,CAR_CONFIG.W/2+5];
    let enter=0, exit=1;
    for(let axis=0;axis<2;axis++) {
        const delta=b[axis]-a[axis];
        if(Math.abs(delta)<1e-10) { if(a[axis]<mins[axis] || a[axis]>maxs[axis]) return false; }
        else {
            const t1=(mins[axis]-a[axis])/delta, t2=(maxs[axis]-a[axis])/delta;
            enter=Math.max(enter,Math.min(t1,t2)); exit=Math.min(exit,Math.max(t1,t2));
            if(enter>exit) return false;
        }
    }
    return true;
}
