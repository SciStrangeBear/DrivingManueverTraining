import { getCarBounds } from '../geometry.js?v=27';
import { car } from '../car.js?v=27';
import { CAR_CONFIG } from '../config.js?v=27';

export const Level1 = {
    name: "关卡 1: 基础倒车入库",
    description: "从黄色车位移动到绿色车位",
    // 原始 y=300 -> 上移150=150 -> 下移50=200 -> 移到下方车库中心=400 -> Y坐标增加50px = 450
    // 角度：车头向上 (-Math.PI / 2)
    start: { x: 400, y: 450, angle: -Math.PI / 2 },
    // 碰撞检测白线段
    lines: [],

    // 胜利区域配置 (目标车位)
    targetZone: {
        x: 800,
        y: 300,
        width: 120,
        height: 200
    },

    checkVictoryCondition: function() {
        // 获取车辆包围盒
        const carBounds = this.getCarBounds();

        // 检查车辆是否完全在目标区域内
        const isInside = carBounds.every(p =>
            p.x >= this.targetZone.x &&
            p.x <= this.targetZone.x + this.targetZone.width &&
            p.y >= this.targetZone.y &&
            p.y <= this.targetZone.y + this.targetZone.height
        );

        // 额外的条件：车速接近0
        const isStopped = Math.abs(car.speed) < 0.1;

        // 返回布尔值，不直接调用特效
        return isInside && isStopped;
    },

    getCarBounds: function() { return getCarBounds(car); },

    initLines: function() {
        // 调整垂直位置：原始基准400，最终期望路面在 300
        const roadY = 300;
        const garageW = 120;
        const garageH = 200;

        // --- 目标车库 (下方) ---
        // 向右平移 200px (600 -> 800)
        const targetGarageX = 800;
        const targetGarageY = roadY;

        // --- 起始车库 (下方) ---
        const startGarageX = 400 - (garageW / 2);
        // 移到道路下方
        const startGarageY = roadY;

        // 重新定义线条数据结构，包含状态
        this.lines = [
            // 1. 起始车库左线
            { x1: startGarageX, y1: startGarageY, x2: startGarageX, y2: startGarageY + garageH, color: "white", isColliding: false, flashTimer: 0 },
            // 起始车库底线
            { x1: startGarageX, y1: startGarageY + garageH, x2: startGarageX + garageW, y2: startGarageY + garageH, color: "white", isColliding: false, flashTimer: 0 },
            // 起始车库右线
            { x1: startGarageX + garageW, y1: startGarageY + garageH, x2: startGarageX + garageW, y2: startGarageY, color: "white", isColliding: false, flashTimer: 0 },

            // 2. 目标车库左线
            { x1: targetGarageX, y1: targetGarageY, x2: targetGarageX, y2: targetGarageY + garageH, color: "white", isColliding: false, flashTimer: 0 },
            // 目标车库底线
            { x1: targetGarageX, y1: targetGarageY + garageH, x2: targetGarageX + garageW, y2: targetGarageY + garageH, color: "white", isColliding: false, flashTimer: 0 },
            // 目标车库右线
            { x1: targetGarageX + garageW, y1: targetGarageY + garageH, x2: targetGarageX + garageW, y2: targetGarageY, color: "white", isColliding: false, flashTimer: 0 },

            // 3. 道路中线 (分界线)
            // 第一段：从左边 0 到 起始车库左侧
            { x1: 0, y1: roadY, x2: startGarageX, y2: roadY, color: "white", isColliding: false, flashTimer: 0 },
            // 第二段：从起始车库右侧 到 目标车库左侧
            { x1: startGarageX + garageW, y1: roadY, x2: targetGarageX, y2: roadY, color: "white", isColliding: false, flashTimer: 0 },
            // 第三段：从目标车库右侧 到 屏幕边缘
            { x1: targetGarageX + garageW, y1: roadY, x2: 2000, y2: roadY, color: "white", isColliding: false, flashTimer: 0 }
        ];
    },
    draw: function(ctx) {
        if (!this.lines || this.lines.length === 0) {
            this.initLines();
        }

        ctx.save();

        // 绘制浅灰色地面
        ctx.fillStyle = "#e0e0e0";
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

        // 调整垂直位置：原始基准400，最终期望路面在 300
        const roadY = 300;
        const garageW = 120;
        const garageH = 200;

        // --- 目标车库 (下方) ---
        // 向右平移 200px (600 -> 800)
        const targetGarageX = 800;
        const targetGarageY = roadY;

        // --- 起始车库 (下方) ---
        const startGarageX = 400 - (garageW / 2);
        // 移到道路下方
        const startGarageY = roadY;

        ctx.lineWidth = 4;

        // 绘制所有线条
        this.lines.forEach(line => {
            ctx.beginPath();
            ctx.strokeStyle = line.color;
            ctx.moveTo(line.x1, line.y1);
            ctx.lineTo(line.x2, line.y2);
            ctx.stroke();
        });

        // 起始点填充 (淡黄色)
        ctx.fillStyle = "rgba(255, 255, 0, 0.1)";
        ctx.fillRect(startGarageX, startGarageY, garageW, garageH);

        // 目标点填充 (淡绿色)
        ctx.fillStyle = "rgba(0, 255, 0, 0.1)";
        ctx.fillRect(targetGarageX, targetGarageY, garageW, garageH);

        ctx.restore();
    }
};
