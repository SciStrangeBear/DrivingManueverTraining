import { resetInput } from './input.js?v=17';
import { VictoryEffect } from './VictoryEffect.js?v=17';
import { car } from './car.js?v=17';
import { Level1 } from './levels/level1.js?v=17';
import { Level2 } from './levels/level2.js?v=17';
import { Level3 } from './levels/level3.js?v=17';
import { Level4 } from './levels/level4.js?v=17';
import { Level5 } from './levels/level5.js?v=17';

export const LevelManager = {
    currentLevel: null,
    levels: [],
    completed: false,
    parkedTime: 0,
    activityBounds: null,

    update: function(dt) {
        if (this.completed || !this.currentLevel) return false;
        const reached = this.currentLevel.checkVictoryCondition();
        this.parkedTime = reached ? this.parkedTime + dt : 0;
        if (!reached || this.parkedTime + 1e-9 < (this.currentLevel.victoryHoldDuration ?? 0.8)) return false;
        this.completed = true;
        car.idleEnabled = false;
        return true;
    },

    init: function() {
        // Expose to window for collision detection in car.js
        window.LevelManager = this;

        this.levels = [Level1, Level2, Level3, Level4, Level5];

        this.loadLevel(0);
        console.log("LevelManager initialized with " + this.levels.length + " levels.");
    },

    loadLevel: function(index) {
        if (index >= 0 && index < this.levels.length) {
            this.currentLevel = this.levels[index];
            // Fixed world coordinates: leave a 240 px buffer beyond the training frame.
            const view=this.currentLevel.viewBounds || (index===2 ? {left:420,right:900,top:-40,bottom:650} : {left:180,right:1100,top:-40,bottom:620});
            this.activityBounds={left:view.left-240,right:view.right+240,top:view.top-240,bottom:view.bottom+240};
            this.completed = false;
            this.parkedTime = 0;
            resetInput();
            VictoryEffect.cleanup();
            this.currentLevel.initLines();
            this.currentLevel.reset?.();
            car.lastRecordState = {x:-Infinity,y:-Infinity,angle:0};
            car.lastPredictTime = -Infinity;

            // 重置车辆状态
            car.x = this.currentLevel.start.x;
            car.y = this.currentLevel.start.y;
            car.angle = this.currentLevel.start.angle;
            car.speed = 0;
            car.idleEnabled = false;
            car.steerAngle = 0;
            car.previousSteerAngle = 0;
            car.steeringReturn = null;
            car.targetSteerAngle = 0;

            // 清空轨迹
            if (car.trails && car.trails.fl && typeof car.trails.fl.clear === 'function') {
                car.trails.fl.clear();
                car.trails.fr.clear();
                car.trails.rl.clear();
                car.trails.rr.clear();
            } else {
                 // Fallback if not initialized with Queue yet (should not happen if car.js is loaded)
                 car.trails = { fl: [], fr: [], rl: [], rr: [] };
            }

            car.predictedTrails = { fl: [], fr: [], rl: [], rr: [] };

            // 更新UI显示
            const levelNameEl = document.getElementById('level-name');
            if (levelNameEl) levelNameEl.innerText = this.currentLevel.name;

            const levelDescEl = document.getElementById('level-description');
            if (levelDescEl) {
                levelDescEl.innerText = this.currentLevel.description || "暂无描述";
            }
        }
    },

    draw: function(ctx) {
        if (this.currentLevel && this.currentLevel.draw) {
            this.currentLevel.draw(ctx);
        } else {
            // 默认背景 - 浅灰色
            ctx.fillStyle = "#e0e0e0";
            ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        }
    }
};
