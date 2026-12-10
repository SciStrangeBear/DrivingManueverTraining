import { getCarBounds } from '../geometry.js?v=24';
import { car } from '../car.js?v=24';
import { CAR_CONFIG } from '../config.js?v=24';

export const Level3 = {
    name: "关卡 3: 侧方位停车",
    description: "将车辆侧向停入目标车位",

    // 1. 车辆初始状态：垂直放置，车头朝上 (逆时针旋转90度)
    // 原始位置 (200, 300) -> 旋转后 (300, 800) -> 平移后 (600, 500)
    // 原始角度 0 -> -PI/2
    start: { x: 600, y: 500, angle: -Math.PI / 2 },

    // 碰撞检测白线段
    lines: [],

    // 胜利区域配置 (目标车位)
    // 旋转后: 位于道路右侧 (X > 400), 宽105.6, 高264, Y=300
    // 平移后: X=700, Y=0
    // 再次下移120px: Y=120
    targetZone: {
        x: 700,
        y: 120,
        width: 105.6,
        height: 264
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
        // 2. 道路设计规范
        // 旋转后为垂直道路
        // 道路宽度 200px
        // 原: 左边缘 X=200, 右边缘 X=400 (道路中心 X=300)
        // 新: 左边缘 X=500, 右边缘 X=700 (道路中心 X=600)
        const roadLeftX = 500;
        const roadRightX = 700;

        // 3. 车位布局
        // 目标车位 (绿色): 位于道路右侧 (X > 700)
        // 尺寸：宽(X) 105.6, 高(Y) 264
        // 原: slotX=400, slotY=300
        // 新: slotX=700, slotY=0
        // 再下移120: slotY=120
        const slotX = 700; // 右边缘
        const slotY = 120; // 车位顶部Y
        const slotW = 105.6; // 向右延伸深度
        const slotH = 264; // 沿路长度

        this.lines = [
            // --- 道路左边缘 (实线) ---
            // Y坐标整体减300，原0->-300
            { x1: roadLeftX, y1: -300, x2: roadLeftX, y2: 1700, color: "white", isColliding: false, flashTimer: 0 },

            // --- 道路右边缘 (分段实线，留出车位开口) ---
            // 第一段：从上方 -300 到 车位顶部 120
            { x1: roadRightX, y1: -300, x2: roadRightX, y2: slotY, color: "white", isColliding: false, flashTimer: 0 },
            // 第二段：从车位底部 到 屏幕边缘
            { x1: roadRightX, y1: slotY + slotH, x2: roadRightX, y2: 1700, color: "white", isColliding: false, flashTimer: 0 },

            // --- 目标车位三边 (实线) ---
            // 上边线
            { x1: slotX, y1: slotY, x2: slotX + slotW, y2: slotY, color: "white", isColliding: false, flashTimer: 0 },
            // 右边线
            { x1: slotX + slotW, y1: slotY, x2: slotX + slotW, y2: slotY + slotH, color: "white", isColliding: false, flashTimer: 0 },
            // 下边线
            { x1: slotX + slotW, y1: slotY + slotH, x2: slotX, y2: slotY + slotH, color: "white", isColliding: false, flashTimer: 0 }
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

        // 3. 车位布局参数
        const startSlotCenterX = 600; // 道路中心 (300+300)
        const startSlotCenterY = 500; // 起始位置 (800-300)
        const startSlotW = 120; // 宽 (X方向)
        const startSlotH = 200; // 高 (Y方向)

        const slotX = 700;
        const slotY = 120; // 0 + 120
        const slotW = 105.6;
        const slotH = 264;

        ctx.lineWidth = 4;

        // 起始车位填充 (淡黄色)
        // 中心 (600, 500), 尺寸 120x200
        // 左上角: (600 - 60, 500 - 100) = (540, 400)
        ctx.fillStyle = "rgba(255, 255, 0, 0.1)";
        ctx.fillRect(startSlotCenterX - startSlotW/2, startSlotCenterY - startSlotH/2, startSlotW, startSlotH);

        // 目标车位填充 (淡绿色)
        ctx.fillStyle = "rgba(0, 255, 0, 0.1)";
        ctx.fillRect(slotX, slotY, slotW, slotH);

        // 绘制所有实线 (后绘制以避免被覆盖)
        this.lines.forEach(line => {
            ctx.beginPath();
            ctx.strokeStyle = line.color;
            ctx.moveTo(line.x1, line.y1);
            ctx.lineTo(line.x2, line.y2);
            ctx.stroke();
        });

        // 绘制车位虚线 (开口处)
        // 左边与道路白线共线但显示为虚线
        ctx.beginPath();
        ctx.strokeStyle = "white";
        ctx.setLineDash([10, 10]); // 虚线样式
        ctx.moveTo(slotX, slotY);
        ctx.lineTo(slotX, slotY + slotH);
        ctx.stroke();
        ctx.setLineDash([]); // 恢复实线

        ctx.restore();
    }
};
