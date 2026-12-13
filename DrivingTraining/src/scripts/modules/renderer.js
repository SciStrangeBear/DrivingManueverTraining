import {drawPavement, vehicleArt} from './materials.js?v=29';
import {mapTransform} from './map-view.js?v=29';
import { drawVisionAids } from './vision.js?v=29';
import { CAR_CONFIG, VISUAL_LENGTH, VISUAL_WIDTH, IMG_OFFSET_X, PREDICT_CONFIG } from './config.js?v=29';
import { car } from './car.js?v=29';
import { LevelManager } from './level_manager.js?v=29';

export function draw(ctx, carImg) {
    const dpr = window.devicePixelRatio || 1;
    const w = ctx.canvas.parentElement.clientWidth;
    const h = ctx.canvas.parentElement.clientHeight;

    if (ctx.canvas.width !== Math.round(w * dpr) || ctx.canvas.height !== Math.round(h * dpr)) {
        ctx.canvas.width = Math.round(w * dpr);
        ctx.canvas.height = Math.round(h * dpr);
        ctx.canvas.style.width = w + 'px';
        ctx.canvas.style.height = h + 'px';
    }

    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    ctx.save();
    ctx.scale(dpr, dpr);

    // Fixed framing per level; camera never follows or zooms with the car.
    const sideParking = LevelManager.levels.indexOf(LevelManager.currentLevel) === 2;
    const bounds = LevelManager.currentLevel?.viewBounds || (sideParking ? {left:420,right:900,top:-40,bottom:650} : {left:180,right:1100,top:-40,bottom:620});
    const usableHeight=Math.max(100,h-116);
    const fitted=Math.min((w-40)/(bounds.right-bounds.left),usableHeight/(bounds.bottom-bounds.top));
    const base={zoom:fitted,x:(w-(bounds.right-bounds.left)*fitted)/2-bounds.left*fitted,
        y:58+(usableHeight-(bounds.bottom-bounds.top)*fitted)/2-bounds.top*fitted};
    const view=mapTransform(base,w,h,LevelManager.currentLevel?.name+JSON.stringify(bounds));
    const zoom=view.zoom;
    ctx.translate(view.x,view.y);ctx.scale(zoom,zoom);
    ctx.canvas.worldTransform=view;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    drawPavement(ctx, view, w, h);
    // 绘制关卡地图
    if (LevelManager && LevelManager.currentLevel) {
        LevelManager.draw(ctx);
    } else {
        // Fallback: 如果没有关卡，绘制默认背景，防止白屏
        ctx.fillStyle = "#e0e0e0";
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

        ctx.fillStyle = "red";
        ctx.font = "20px Arial";
        ctx.fillText("No Level Loaded!", 50, 50);
    }

    if(LevelManager.currentLevel?.custom&&!LevelManager.currentLevel.startPlaced){ctx.restore();return;}
    drawVisionAids(ctx,car,zoom,'mirrors');
    // 绘制预测轨迹
    if (car.predictionAlpha > 0.01) {
        drawPredictedTrails(ctx);
    }

    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);

    const drawX = -VISUAL_LENGTH + IMG_OFFSET_X + 37;
    const drawY = -VISUAL_WIDTH + 75;
    const art = carImg?.complete && carImg.naturalWidth ? vehicleArt(carImg) : null;
    if (art) {
        ctx.save();
        ctx.rotate(Math.PI);
        ctx.globalAlpha = .42;
        ctx.drawImage(art.shadow,drawX,drawY,VISUAL_LENGTH,VISUAL_WIDTH);
        // Offset in map space so the light source stays fixed through turns.
        const c = Math.cos(car.angle), s = Math.sin(car.angle);
        ctx.globalAlpha = .31;
        ctx.drawImage(art.shadow,drawX-6*c-8*s,drawY+6*s-8*c,VISUAL_LENGTH,VISUAL_WIDTH);
        ctx.restore();
    }

    // 绘制轮胎
    drawWheel(ctx, CAR_CONFIG.L, -CAR_CONFIG.W/2, car.steerAngle, true); // 左前
    drawWheel(ctx, CAR_CONFIG.L, CAR_CONFIG.W/2, car.steerAngle, true);  // 右前
    drawWheel(ctx, 0, -CAR_CONFIG.W/2, 0, false);                 // 左后
    drawWheel(ctx, 0, CAR_CONFIG.W/2, 0, false);                  // 右后

    // 绘制车身图片
    ctx.save();
    ctx.rotate(Math.PI);
    if (art) {
        ctx.drawImage(art.body, drawX, drawY, VISUAL_LENGTH, VISUAL_WIDTH);
    } else {
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(-CAR_CONFIG.L-10,-CAR_CONFIG.W/2-5,CAR_CONFIG.L+20,CAR_CONFIG.W+10);
    }
    ctx.restore();

    ctx.restore();
    drawVisionAids(ctx,car,zoom,'frontBlind');
    ctx.restore();
}

function drawWheel(ctx, x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = '#333';
    ctx.fillRect(-12, -4, 24, 8);
    ctx.restore();
}

function drawPredictedTrails(ctx) {
    drawGradientLine(ctx, car.predictedTrails.fl, '0, 123, 255');
    drawGradientLine(ctx, car.predictedTrails.fr, '0, 123, 255');
    drawGradientLine(ctx, car.predictedTrails.rl, '255, 0, 0');
    drawGradientLine(ctx, car.predictedTrails.rr, '255, 0, 0');
}

function drawGradientLine(ctx, points, colorRgb) {
    if (points.length < 2) return;

    ctx.save();
    ctx.setLineDash([3, 3]); // 建议 3px 间隔
    ctx.lineCap = 'butt';

    for (let i = 0; i < points.length - 1; i++) {
        const progress = i / (points.length - 1);
        const alpha = (1.0 - progress) * car.predictionAlpha;
        const width = PREDICT_CONFIG.START_WIDTH * (1 - progress) + PREDICT_CONFIG.END_WIDTH * progress;

        ctx.beginPath();
        ctx.strokeStyle = `rgba(${colorRgb}, ${alpha})`;
        ctx.lineWidth = width;
        ctx.moveTo(points[i].x, points[i].y);
        ctx.lineTo(points[i+1].x, points[i+1].y);
        ctx.stroke();
    }
    ctx.restore();
}
