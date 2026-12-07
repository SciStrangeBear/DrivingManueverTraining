import { getCarBounds } from '../geometry.js?v=17';
import { car } from '../car.js?v=17';
import { CAR_CONFIG } from '../config.js?v=17';

export const Level2 = {
    name: "关卡 2：进阶倒车入库",
    description: "路变窄了。将车辆移动到绿色车库",
    // 保持与关卡1相同的初始位置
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

        // 返回布尔值
        return isInside && isStopped;
    },

    getCarBounds: function() { return getCarBounds(car); },

    initLines: function() {
        // 基础参数与 Level1 保持一致
        const roadY = 300;
        const garageW = 120;
        const garageH = 200;

        // --- 目标车库 (下方) ---
        const targetGarageX = 800;
        const targetGarageY = roadY;

        // --- 起始车库 (下方) ---
        const startGarageX = 400 - (garageW / 2);
        const startGarageY = roadY;

        // 新增：上方平行线 (垂直间距 200px)
        const upperLineY = roadY - 200;

        this.lines = [
            // --- 1. 起始车库 ---
            { x1: startGarageX, y1: startGarageY, x2: startGarageX, y2: startGarageY + garageH, color: "white", isColliding: false, flashTimer: 0 },
            { x1: startGarageX, y1: startGarageY + garageH, x2: startGarageX + garageW, y2: startGarageY + garageH, color: "white", isColliding: false, flashTimer: 0 },
            { x1: startGarageX + garageW, y1: startGarageY + garageH, x2: startGarageX + garageW, y2: startGarageY, color: "white", isColliding: false, flashTimer: 0 },

            // --- 2. 目标车库 ---
            { x1: targetGarageX, y1: targetGarageY, x2: targetGarageX, y2: targetGarageY + garageH, color: "white", isColliding: false, flashTimer: 0 },
            { x1: targetGarageX, y1: targetGarageY + garageH, x2: targetGarageX + garageW, y2: targetGarageY + garageH, color: "white", isColliding: false, flashTimer: 0 },
            { x1: targetGarageX + garageW, y1: targetGarageY + garageH, x2: targetGarageX + garageW, y2: targetGarageY, color: "white", isColliding: false, flashTimer: 0 },

            // --- 3. 道路下边缘 (原有中线) ---
            { x1: 0, y1: roadY, x2: startGarageX, y2: roadY, color: "white", isColliding: false, flashTimer: 0 },
            { x1: startGarageX + garageW, y1: roadY, x2: targetGarageX, y2: roadY, color: "white", isColliding: false, flashTimer: 0 },
            { x1: targetGarageX + garageW, y1: roadY, x2: 2000, y2: roadY, color: "white", isColliding: false, flashTimer: 0 },

            // --- 4. 道路上边缘 (新增) ---
            // 全长实线
            { x1: 0, y1: upperLineY, x2: 2000, y2: upperLineY, color: "white", isColliding: false, flashTimer: 0 }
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

        // 渲染参数复用
        const roadY = 300;
        const garageW = 120;
        const garageH = 200;
        const targetGarageX = 800;
        const targetGarageY = roadY;
        const startGarageX = 400 - (garageW / 2);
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
