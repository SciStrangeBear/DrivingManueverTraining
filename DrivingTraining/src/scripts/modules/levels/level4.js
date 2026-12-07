import { getCarBounds } from '../geometry.js?v=19';
import { car } from '../car.js?v=19';
import { CAR_CONFIG } from '../config.js?v=19';

export const Level4 = {
    name: "关卡 4: 狭窄路段实践",
    description: "从黄色车位移动到绿色车位",
    // 原始 start y=450。roadY=310 -> start y=460
    start: { x: 400, y: 460, angle: -Math.PI / 2 },
    // 碰撞检测白线段
    lines: [],

    // 胜利区域配置 (目标车位)
    // 原位置: x: 700, y: 20, w: 220, h: 130
    // 调整后: 左边线向左移动20px -> x=680, w=240
    targetZone: {
        x: 680,
        y: 20,
        width: 240,
        height: 130
    },

    checkVictoryCondition: function() {
        const carBounds = this.getCarBounds();

        const isInside = carBounds.every(p =>
            p.x >= this.targetZone.x &&
            p.x <= this.targetZone.x + this.targetZone.width &&
            p.y >= this.targetZone.y &&
            p.y <= this.targetZone.y + this.targetZone.height
        );

        const isStopped = Math.abs(car.speed) < 0.1;

        return isInside && isStopped;
    },

    getCarBounds: function() { return getCarBounds(car); },

    initLines: function() {
        const roadY = 310;
        const garageW = 130;
        const garageH = 200;

        const startGarageW = 130;

        // 调整死胡同宽度为 160px (与路面垂直高度一致)
        const deadEndW = 160;
        const deadEndX = 920 - deadEndW; // 920 - 160 = 760
        const deadEndY = roadY;
        const targetGarageW = deadEndW;

        // 旧目标位置 (现在是死胡同路面)
        const oldTargetGarageX = deadEndX;
        const oldTargetGarageY = roadY;

        // 起始车位 (下方)
        const startGarageX = 400 - (startGarageW / 2);
        const startGarageY = roadY;

        // 新增：上方平行线 (垂直间距 160px)
        const upperLineY = 150;

        // 车库参数调整：
        // 原 x=700, w=220
        // 现 x=680 (向左20), w=240 (220+20)
        // bottom 必须与 upperLineY (150) 接触 -> h = 130
        const newGarageX = 680;
        const newGarageY = 20;
        const newGarageW = 240;
        const newGarageH = 130; // 延伸到底部 y=150
        const newGarageRightX = newGarageX + newGarageW; // 680 + 240 = 920 (保持右侧不变)

        this.lines = [
            // --- 1. 起始车库 (黄色) ---
            { x1: startGarageX, y1: startGarageY, x2: startGarageX, y2: startGarageY + garageH, color: "white", isColliding: false, flashTimer: 0 },
            { x1: startGarageX, y1: startGarageY + garageH, x2: startGarageX + startGarageW, y2: startGarageY + garageH, color: "white", isColliding: false, flashTimer: 0 },
            { x1: startGarageX + startGarageW, y1: startGarageY + garageH, x2: startGarageX + startGarageW, y2: startGarageY, color: "white", isColliding: false, flashTimer: 0 },

            // --- 2. 原绿色车库区域 (现在是普通路面/死胡同) ---
            // 左线
            { x1: oldTargetGarageX, y1: oldTargetGarageY, x2: oldTargetGarageX, y2: oldTargetGarageY + garageH, color: "white", isColliding: false, flashTimer: 0 },
            // 底线
            { x1: oldTargetGarageX, y1: oldTargetGarageY + garageH, x2: oldTargetGarageX + targetGarageW, y2: oldTargetGarageY + garageH, color: "white", isColliding: false, flashTimer: 0 },
            // 右线 (被延伸线取代部分，向上延伸)
            // 延伸线: x=920, 从上(150) 到下(510)
            { x1: oldTargetGarageX + targetGarageW, y1: 150, x2: oldTargetGarageX + targetGarageW, y2: oldTargetGarageY + garageH, color: "white", isColliding: false, flashTimer: 0 },

            // --- 3. 道路下边缘 ---
            // 第一段：0 -> 黄色车库左
            { x1: 0, y1: roadY, x2: startGarageX, y2: roadY, color: "white", isColliding: false, flashTimer: 0 },
            // 第二段：黄色车库右 -> 原绿色车库左 (现在是死胡同左)
            { x1: startGarageX + startGarageW, y1: roadY, x2: oldTargetGarageX, y2: roadY, color: "white", isColliding: false, flashTimer: 0 },
            // 第三段：原绿色车库右 -> x=920 (截止)
            // 这里的第三段实际上在死胡同右侧，但死胡同右侧就是截止线 920。
            // 所以这里不需要额外的横线了？
            // 原逻辑: x1=800+120=920. x2=newGarageRightX=920.
            // 所以这是一个长度为0的线。保留也无妨。
            { x1: oldTargetGarageX + targetGarageW, y1: roadY, x2: newGarageRightX, y2: roadY, color: "white", isColliding: false, flashTimer: 0 },

            // --- 4. 道路上边缘 ---
            // 0 -> 700 (新车库左壁) 实线
            { x1: 0, y1: upperLineY, x2: newGarageX, y2: upperLineY, color: "white", isColliding: false, flashTimer: 0 },
            // 右侧水平线：超出绿色车库右侧边线(920)的部分移除。
            // 也就是说 920 -> 2000 的线没了。
            // 那么 x=920 处就是死路尽头。

            // 新车库三壁
            { x1: newGarageX, y1: newGarageY, x2: newGarageX, y2: upperLineY, color: "white", isColliding: false, flashTimer: 0 }, // 左 (延长接触到路线)
            { x1: newGarageX, y1: newGarageY, x2: newGarageRightX, y2: newGarageY, color: "white", isColliding: false, flashTimer: 0 },  // 顶
            { x1: newGarageRightX, y1: newGarageY, x2: newGarageRightX, y2: 150, color: "white", isColliding: false, flashTimer: 0 }  // 右 (上半段)
        ];
    },

    draw: function(ctx) {
        if (!this.lines || this.lines.length === 0) {
            this.initLines();
        }

        ctx.save();

        // 1. 绘制浅灰色地面
        ctx.fillStyle = "#e0e0e0";
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

        const roadY = 310;
        const garageH = 200;
        const startGarageW = 130;

        // 死胡同参数
        const deadEndW = 160;
        const deadEndX = 920 - deadEndW; // 760
        const oldTargetGarageY = roadY;

        const startGarageX = 400 - (startGarageW / 2);
        const startGarageY = roadY;

        // 新车库位置
        const newTargetX = 680;
        const newTargetY = 20;
        const newTargetW = 240;
        const newTargetH = 130;
        const newGarageRightX = newTargetX + newTargetW; // 920

        // 2. 绘制危险提示区域 (狭窄通道)
        const upperLineY = 150;
        ctx.fillStyle = "rgba(255, 0, 0, 0.05)";
        ctx.fillRect(0, upperLineY, newGarageRightX, 160);

        // 3. 绘制车位填充 (在绘制线条之前，避免覆盖线条)
        // 起始点填充 (淡黄色)
        ctx.fillStyle = "rgba(255, 255, 0, 0.1)";
        ctx.fillRect(startGarageX, startGarageY, startGarageW, garageH);

        // 原目标点填充 (路面色 #e0e0e0 - 死胡同)
        ctx.fillStyle = "#e0e0e0";
        ctx.fillRect(deadEndX, oldTargetGarageY, deadEndW, garageH);

        // 新目标点填充 (淡绿色)
        ctx.fillStyle = "rgba(0, 255, 0, 0.1)";
        ctx.fillRect(newTargetX, newTargetY, newTargetW, newTargetH);

        // 4. 绘制所有线条 (放在填充之后，确保线宽不被遮挡)
        ctx.lineWidth = 4;
        this.lines.forEach(line => {
            ctx.beginPath();
            ctx.strokeStyle = line.color;
            ctx.moveTo(line.x1, line.y1);
            ctx.lineTo(line.x2, line.y2);
            ctx.stroke();
        });

        // 5. 绘制车库底边虚线
        ctx.beginPath();
        ctx.strokeStyle = "white";
        ctx.setLineDash([5, 3]);
        ctx.moveTo(newTargetX, upperLineY); // 680, 150
        ctx.lineTo(newGarageRightX, upperLineY); // 920, 150
        ctx.stroke();
        ctx.setLineDash([]); // 恢复实线

        ctx.restore();
    }
};
