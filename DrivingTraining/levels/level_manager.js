window.LevelManager = {
    currentLevel: null,
    levels: [],

    init: function() {
        // 注册所有关卡
        if (window.Level1) this.levels.push(window.Level1);

        // 默认加载第一关
        this.loadLevel(0);
        console.log("LevelManager initialized with " + this.levels.length + " levels.");
    },

    loadLevel: function(index) {
        if (index >= 0 && index < this.levels.length) {
            this.currentLevel = this.levels[index];
            console.log("Loading Level: " + this.currentLevel.name);

            // 重置车辆位置
            if (window.car) {
                window.car.x = this.currentLevel.start.x;
                window.car.y = this.currentLevel.start.y;
                window.car.angle = this.currentLevel.start.angle;

                // 重置车辆状态
                window.car.speed = 0;
                window.car.steerAngle = 0;
                window.car.targetSteerAngle = 0;

                // 清空轨迹
                window.car.trails = { fl: [], fr: [], rl: [], rr: [] };
                window.car.predictedTrails = { fl: [], fr: [], rl: [], rr: [] };

                // 更新UI
                const levelNameEl = document.getElementById('level-name');
                if (levelNameEl) levelNameEl.innerText = this.currentLevel.name;
            }
        }
    },

    draw: function(ctx) {
        if (this.currentLevel && this.currentLevel.draw) {
            this.currentLevel.draw(ctx);
        } else {
            // 默认背景
            ctx.fillStyle = "#e0e0e0";
            ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        }
    }
};
