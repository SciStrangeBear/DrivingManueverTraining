import {initRecordings,captureTick,beforeRecordTick,playbackFrame} from './modules/recordings.js?v=29';
import { initEntry, isTrainingActive } from './modules/entry.js?v=29';
import { createStepper } from './modules/clock.js?v=29';
import { updateCar } from './modules/car.js?v=29';
import { draw } from './modules/renderer.js?v=29';
import { initInput } from './modules/input.js?v=29';
import { initUI, updateUI } from './modules/ui.js?v=29';
import { LevelManager } from './modules/level_manager.js?v=29';
import { VictoryEffect } from './modules/VictoryEffect.js?v=29';

const canvas = document.getElementById('simCanvas');
if (!canvas) {
    console.error("Canvas element not found!");
}
const ctx = canvas ? canvas.getContext('2d') : null;

// 错误捕获
window.onerror = function(message, source, lineno, colno, error) {
    console.error("Global Error:", message, "at", source, ":", lineno);
};

// 加载车辆图片
const carImg = new Image();
carImg.src = new URL('../assets/images/car.png', import.meta.url).href;

// 标记初始化状态，防止重复初始化
let isInitialized = false;

// 延迟一点启动，确保DOM完全就绪
if (document.readyState === 'complete') init();
else window.addEventListener('load', init, {once:true});

carImg.onload = () => {
    console.log("Resource loaded");
};

carImg.onerror = (e) => {
    console.warn("Failed to load car image, using fallback rendering");
};

function init() {
    if (isInitialized) return;
    isInitialized = true;

    try {
        console.log("Initializing...");
        initInput();
        LevelManager.init(); // 初始化关卡
        VictoryEffect.init(); // 恢复初始化
        initUI();
        initEntry();
        initRecordings();

        // 确保画布尺寸正确
        if (canvas) {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        }

        // 开始主循环
        requestAnimationFrame(loop);
        console.log("Initialization complete, loop started.");
    } catch (e) {
        console.error("Initialization failed:", e);
    }
}

const stepper = createStepper(dt => {
    beforeRecordTick();
    updateCar();
    const won=LevelManager.update(dt);
    captureTick(dt,won);
    if (won) VictoryEffect.play();
});
document.addEventListener('visibilitychange', () => stepper.reset());
window.addEventListener('blur', () => stepper.reset());
function loop(now) {
    try {
        if (playbackFrame(now)) stepper.reset();
        else if (!document.hidden && !document.getElementById('record-library').open && isTrainingActive()) stepper.tick(now);
        else stepper.reset();
        if (ctx && !document.getElementById('training-app').hidden) draw(ctx, carImg);
        updateUI(stepper.alpha);
        requestAnimationFrame(loop);
    } catch (error) { console.error('Loop error:', error); }
}
