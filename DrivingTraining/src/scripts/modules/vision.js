import { CAR_CONFIG } from './config.js?v=29';

// Confirmed parameters and modeling limits: design/driving-vision-data.json.
export const VISION = Object.freeze({widthM:1.8, eyeLeftM:.35, eyeBehindFrontM:2.2,
    frontBlindLengthM:2.8, mirrorForwardM:.45, mirrorLateralM:.9,
    mirrorAngleDegrees:13, mirrorLengthM:25});

export function getVisionGeometry() {
    const scale=(CAR_CONFIG.W+10)/VISION.widthM;
    const front=CAR_CONFIG.L+10;
    const eye={x:front-VISION.eyeBehindFrontM*scale,y:-VISION.eyeLeftM*scale};
    const near=[{x:front,y:-VISION.widthM*scale/2},{x:front,y:VISION.widthM*scale/2}];
    const ratio=1+VISION.frontBlindLengthM/VISION.eyeBehindFrontM;
    const far=near.map(p=>({x:front+VISION.frontBlindLengthM*scale,y:eye.y+(p.y-eye.y)*ratio}));
    const blindZone=[near[0],far[0],far[1],near[1]];
    const mirrors=[-1,1].map(side=>({
        origin:{x:eye.x+VISION.mirrorForwardM*scale,y:side*VISION.mirrorLateralM*scale},
        radius:VISION.mirrorLengthM*scale,
        startAngle:Math.PI,endAngle:Math.PI-side*VISION.mirrorAngleDegrees*Math.PI/180,
        anticlockwise:side===1
    }));
    return {eye,blindZone,mirrors,scale};
}

export function drawVisionAids(ctx,state,zoom,layer) {
    if(layer==='mirrors'?!state.showMirrors:!state.showFrontBlind)return;
    const {blindZone,mirrors}=getVisionGeometry();
    ctx.save();ctx.translate(state.x,state.y);ctx.rotate(state.angle);
    ctx.lineWidth=1/zoom;
    if(layer==='mirrors') {
        for(const {origin,radius,startAngle,endAngle,anticlockwise} of mirrors) {
            const gradient=(rgb,alpha)=>{
                const g=ctx.createRadialGradient(origin.x,origin.y,0,origin.x,origin.y,radius);
                for(const [offset,factor] of [[0,1],[.35,.65],[.7,.22],[1,0]])g.addColorStop(offset,`rgba(${rgb},${alpha*factor})`);
                return g;
            };
            ctx.fillStyle=gradient('69,142,177',.18);
            ctx.strokeStyle=gradient('48,111,143',.65);
            ctx.beginPath();ctx.moveTo(origin.x,origin.y);
            ctx.arc(origin.x,origin.y,radius,startAngle,endAngle,anticlockwise);
            ctx.closePath();ctx.fill();ctx.stroke();
        }
    } else {
        ctx.fillStyle='rgba(177,110,34,0.16)';ctx.strokeStyle='rgba(153,93,28,0.65)';
        ctx.beginPath();ctx.moveTo(blindZone[0].x,blindZone[0].y);
        for(const point of blindZone.slice(1))ctx.lineTo(point.x,point.y);
        ctx.closePath();ctx.fill();ctx.stroke();
    }
    ctx.restore();
}
