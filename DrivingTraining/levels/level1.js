window.Level1 = {
    name: "关卡 1: 基础倒车入库",
    // 初始位置：车头朝上，准备倒车入库
    start: {
        x: 400,
        y: 300,
        angle: 0
    },

    // 绘制地图
    draw: function(ctx) {
        // console.log("Drawing Level 1");
        // 地面背景
        ctx.save();
        ctx.fillStyle = "#d0d0d0"; // Slightly darker to distinguish from body
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

        // 绘制道路边界
        ctx.strokeStyle = "#555";
        ctx.lineWidth = 4;

        // 简单的T型路口或车库区域
        // 车库位置 (假设车库宽3.5m, 长6m -> 140px * 240px approx)
        const garageX = 600;
        const garageY = 400;
        const garageW = 120;
        const garageH = 200;

        // 绘制车库线
        ctx.beginPath();
        ctx.strokeStyle = "white";
        ctx.lineWidth = 4;
        ctx.setLineDash([]);

        // 车库左边线
        ctx.moveTo(garageX, garageY);
        ctx.lineTo(garageX, garageY + garageH);

        // 车库右边线
        ctx.moveTo(garageX + garageW, garageY);
        ctx.lineTo(garageX + garageW, garageY + garageH);

        // 车库底线
        ctx.moveTo(garageX, garageY + garageH);
        ctx.lineTo(garageX + garageW, garageY + garageH);
        ctx.stroke();

        // 绘制停车区填充
        ctx.fillStyle = "rgba(0, 255, 0, 0.1)";
        ctx.fillRect(garageX, garageY, garageW, garageH);

        // 绘制一些参考线或路沿
        ctx.beginPath();
        ctx.strokeStyle = "#333";
        ctx.setLineDash([10, 10]);
        ctx.moveTo(100, 400);
        ctx.lineTo(900, 400); // 停车位前的路沿
        ctx.stroke();

        ctx.restore();
    }
};
