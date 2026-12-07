import { CAR_CONFIG } from './config.js?v=18';

// Confirmed assumptions and calculations are saved in design/driving-vision-data.json.
export const VISION = Object.freeze({widthM:1.8, eyeHeightM:1.15, eyeLeftM:.35,
    eyeBehindFrontM:2.2, hoodForwardM:1.35, hoodHeightM:.8,
    mirrorForwardM:.45, mirrorLateralM:.9, mirrorAngleDegrees:13, mirrorLengthM:25});

export function getVisionGeometry() {
    const scale=(CAR_CONFIG.W+10)/VISION.widthM;
    const eyeX=CAR_CONFIG.L+10-VISION.eyeBehindFrontM*scale;
    const eye={x:eyeX,y:-VISION.eyeLeftM*scale};
    const hood={x:eyeX+VISION.hoodForwardM*scale,y:0};
    const t=VISION.eyeHeightM/(VISION.eyeHeightM-VISION.hoodHeightM);
    const ground={x:eye.x+t*(hood.x-eye.x),y:eye.y+t*(hood.y-eye.y)};
    const length=VISION.mirrorLengthM*scale;
    const spread=length*Math.tan(VISION.mirrorAngleDegrees*Math.PI/180);
    const mirrors=[-1,1].map(side=>{
        const origin={x:eyeX+VISION.mirrorForwardM*scale,y:side*VISION.mirrorLateralM*scale};
        return [origin,{x:origin.x-length,y:origin.y},{x:origin.x-length,y:origin.y+side*spread}];
    });
    return {eye,hood,ground,mirrors,scale};
}

export function drawVisionAids(ctx,state,zoom,layer) {
    if(layer==='mirrors'?!state.showMirrors:!state.showReference)return;
    const {eye,hood,ground,mirrors}=getVisionGeometry();
    ctx.save();ctx.translate(state.x,state.y);ctx.rotate(state.angle);
    ctx.lineWidth=1/zoom;
    if(layer==='mirrors') {
        ctx.fillStyle='rgba(69,142,177,0.12)';ctx.strokeStyle='rgba(48,111,143,0.65)';
        for(const points of mirrors) {
            ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
            for(const point of points.slice(1))ctx.lineTo(point.x,point.y);
            ctx.closePath();ctx.fill();ctx.stroke();
        }
    } else {
        ctx.strokeStyle='#b16e22';ctx.fillStyle='#b16e22';
        ctx.lineWidth=1.5/zoom;ctx.setLineDash([6/zoom,5/zoom]);
        ctx.beginPath();ctx.moveTo(eye.x,eye.y);ctx.lineTo(hood.x,hood.y);ctx.lineTo(ground.x,ground.y);ctx.stroke();
        ctx.setLineDash([]);
        for(const point of [eye,hood,ground]) {
            ctx.beginPath();ctx.arc(point.x,point.y,3/zoom,0,Math.PI*2);ctx.fill();
        }
    }
    ctx.restore();
}
