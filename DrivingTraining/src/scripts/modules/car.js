import { CAR_CONFIG, SPEED_TO_KMH_FACTOR, IDLE_SPEED_KMH, IDLE_CANCEL_BRAKE_SECONDS, PREDICT_CONFIG, SCALE, QUICK_STEER_SPEED, STEERING_CONFIG, SIMULATION_HZ } from './config.js?v=29';
import { getKeyFactor, isKeyPressed, consumeKeyPress, getKeyHoldId } from './input.js?v=29';
import { LevelManager } from './level_manager.js?v=29';
import { advancePose, advanceWithinBounds, lineHitsBody } from './geometry.js?v=29';

export const car = {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    angle: -Math.PI / 2,  // 初始车头向上 (负Y轴方向)
    steerAngle: 0,        // 当前物理转角
    previousSteerAngle: 0,
    steeringReturn: null,
    targetSteerAngle: 0,  // 目标转角
    speed: 0,
    idleEnabled: false,
    idleDirection: 1, // D = 1, R = -1.
    idleBrakeTicks: 0,
    idleBrakeHoldId: 0,

    // 轨迹显示状态
    showPrediction: true,   // 预期轨迹

    // 轨迹显示动画 alpha 值 (0.0 - 1.0)
    predictionAlpha: 1.0, // 默认开启

    // --- 预测轨迹相关 ---
    predictedTrails: { fl: [], fr: [], rl: [], rr: [] },
    lastPredictTime: 0,
    showMirrors: false,
    showFrontBlind: false
};

// Make car globally available for debug and level manager if needed (though we should avoid global state if possible, LevelManager currently relies on window.car)
window.car = car;

let isAutoCentering = false;

export function setAutoCentering(enabled) {
    isAutoCentering = enabled;
}

export function toggleIdleGear(direction) {
    if (direction!==1 && direction!==-1) return;
    car.idleEnabled = !(car.idleEnabled && car.idleDirection===direction);
    car.idleDirection = direction;
    car.idleBrakeTicks = 0;
}

export function updateCar() {
    // 1. 动力 (应用线性加速曲线)
    const brakeTap = consumeKeyPress('b');
    const brakeHeld = isKeyPressed('b');
    const holdId = getKeyHoldId('b');
    if (!brakeHeld || holdId!==car.idleBrakeHoldId) car.idleBrakeTicks=0;
    car.idleBrakeHoldId=holdId;
    if (car.idleEnabled && brakeHeld) car.idleBrakeTicks++;
    const cancelIdle = car.idleBrakeTicks >= IDLE_CANCEL_BRAKE_SECONDS*SIMULATION_HZ;
    if ((car.idleEnabled && (brakeHeld || brakeTap)) || (cancelIdle && brakeHeld)) {
        // Damped braking acts immediately, including a tap between simulation ticks.
        // Clamp magnitude to zero so braking can never change the travel direction.
        car.speed = Math.sign(car.speed) * Math.max(0, Math.abs(car.speed)*.94-.004);
        if (cancelIdle) car.idleEnabled=false;
    } else if (car.idleEnabled && !isKeyPressed('s')) {
        const target = car.idleDirection * IDLE_SPEED_KMH / SPEED_TO_KMH_FACTOR;
        car.speed += Math.max(-CAR_CONFIG.accel, Math.min(CAR_CONFIG.accel, target-car.speed));
    } else {
        car.idleBrakeTicks=0;
        if (isKeyPressed('w')) {
            car.speed += CAR_CONFIG.accel * getKeyFactor('w');
        }
        if (isKeyPressed('s')) {
            car.speed -= CAR_CONFIG.accel * getKeyFactor('s');
        }
        car.speed *= CAR_CONFIG.friction;
    }

    // 应用最大速度限制 (Clamping)
    if (Math.abs(car.speed) > CAR_CONFIG.maxSpeed) {
        car.speed = Math.sign(car.speed) * CAR_CONFIG.maxSpeed;
    }

    // Q/E/T share one timed steering action; A/D can take over at any point.
    car.previousSteerAngle = car.steerAngle;
    const leftPressed = consumeKeyPress('q');
    const rightPressed = consumeKeyPress('e');
    const returnPressed = consumeKeyPress('t');
    const manualSteer = isKeyPressed('a') || isKeyPressed('d');
    if (manualSteer && car.steeringReturn) {
        car.steeringReturn = null;
        car.targetSteerAngle = car.steerAngle;
    }
    const shortcutPressed = leftPressed || rightPressed || returnPressed;
    if (shortcutPressed && !manualSteer) {
        const to = returnPressed ? 0 : rightPressed ? CAR_CONFIG.maxSteer : -CAR_CONFIG.maxSteer;
        car.steeringReturn = {from:car.steerAngle, to, ticks:0};
    }
    if (car.steeringReturn) {
        const action = car.steeringReturn;
        action.ticks++;
        const t = Math.min(action.ticks / (STEERING_CONFIG.returnDuration * SIMULATION_HZ), 1);
        const eased = t*t*(3-2*t);
        car.steerAngle = t === 1 ? action.to : action.from + (action.to-action.from)*eased;
        car.targetSteerAngle = car.steerAngle;
        if (t === 1) car.steeringReturn = null;
    } else {
        if (isKeyPressed('a')) car.targetSteerAngle -= CAR_CONFIG.steerSpeed * getKeyFactor('a');
        else if (isKeyPressed('d')) car.targetSteerAngle += CAR_CONFIG.steerSpeed * getKeyFactor('d');
        else if (isAutoCentering) car.targetSteerAngle = 0;
        car.targetSteerAngle = Math.max(-CAR_CONFIG.maxSteer, Math.min(CAR_CONFIG.maxSteer, car.targetSteerAngle));
        car.steerAngle += (car.targetSteerAngle - car.steerAngle) * QUICK_STEER_SPEED;
    }

    // 4. 物理运动 (阿克曼/单车模型微分方程)
    if (advanceWithinBounds(car, car.speed, car.steerAngle, LevelManager.activityBounds)) {
        car.speed = 0;
        car.idleEnabled = false;
    }

    // 5. 碰撞检测与物理反馈 (普通模式)
    checkCollision();

    updateTrailAnimations();

    // 7. 碰撞检测 (已整合到上方步骤)
    // checkCollision();
}

function checkCollision() {
    const level = LevelManager.currentLevel;
    if (!level) return;
    const now = Date.now();
    let collided = false;
    for (const line of level.lines) {
        const hit = lineHitsBody(line, car);
        if (hit) { line.flashTimer = now; collided = true; }
        line.isColliding = hit || (line.flashTimer > 0 && now-line.flashTimer < 1000);
        line.color = line.isColliding && Math.floor((now-line.flashTimer)/200)%2===0 ? 'red' : 'white';
    }
    if (collided && CAR_CONFIG.gameMode === 'real') {
        LevelManager.loadLevel(LevelManager.levels.indexOf(level));
    }
}

function updateTrailAnimations() {
    // 预期轨迹动画
    const targetPredictionAlpha = car.showPrediction ? 1.0 : 0.0;
    if (Math.abs(car.predictionAlpha - targetPredictionAlpha) > 0.001) {
        car.predictionAlpha += (targetPredictionAlpha - car.predictionAlpha) * 0.1;
    } else {
        car.predictionAlpha = targetPredictionAlpha;
    }

    // 如果预期轨迹可见，则进行计算更新
    if (car.predictionAlpha > 0.01) {
        updatePrediction();
    }
}

export function updatePrediction(force = false) {
    const now = Date.now();
    if (!force && now - car.lastPredictTime < PREDICT_CONFIG.UPDATE_INTERVAL) return;
    car.lastPredictTime = now;

    // 清空旧预测
    car.predictedTrails.fl = [];
    car.predictedTrails.fr = [];
    car.predictedTrails.rl = [];
    car.predictedTrails.rr = [];

    // 虚拟模拟
    let simX = car.x;
    let simY = car.y;
    let simAngle = car.angle;
    let simSteer = car.steerAngle;



    const totalSteps = Math.ceil(PREDICT_CONFIG.LENGTH / PREDICT_CONFIG.STEP_SIZE);
    const stepDistPx = PREDICT_CONFIG.STEP_SIZE * SCALE;
    const direction = car.speed >= 0 ? 1 : -1;

    for (let i = 0; i < totalSteps; i++) {
        const pose = {x:simX,y:simY,angle:simAngle};
        advancePose(pose, direction * stepDistPx, simSteer);
        simX=pose.x; simY=pose.y; simAngle=pose.angle;

        const cosA = Math.cos(simAngle);
        const sinA = Math.sin(simAngle);

        const record = (relX, relY, list) => {
             const worldX = simX + relX * cosA - relY * sinA;
             const worldY = simY + relX * sinA + relY * cosA;
             list.push({x: worldX, y: worldY});
        };

        record(CAR_CONFIG.L, -CAR_CONFIG.W/2, car.predictedTrails.fl);
        record(CAR_CONFIG.L, CAR_CONFIG.W/2, car.predictedTrails.fr);
        record(0, -CAR_CONFIG.W/2, car.predictedTrails.rl);
        record(0, CAR_CONFIG.W/2, car.predictedTrails.rr);
    }
}
