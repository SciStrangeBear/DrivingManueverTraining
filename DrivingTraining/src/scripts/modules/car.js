import { CAR_CONFIG, SPEED_TO_KMH_FACTOR, IDLE_SPEED_KMH, PREDICT_CONFIG, SCALE, QUICK_STEER_SPEED, STEERING_CONFIG, SIMULATION_HZ } from './config.js?v=16';
import { getKeyFactor, isKeyPressed, consumeKeyPress } from './input.js?v=16';
import { LevelManager } from './level_manager.js?v=16';
import { advancePose, advanceWithinBounds, lineHitsBody } from './geometry.js?v=16';

// --- 轨迹队列类 (基于 TypedArray 的环形缓冲区) ---
class TrajectoryQueue {
    constructor(capacity) {
        this.capacity = capacity;
        this.xs = new Float32Array(capacity);
        this.ys = new Float32Array(capacity);
        this.times = new Float64Array(capacity);
        this.head = 0; // 写入位置指针
        this.tail = 0; // 读取位置指针
        this.count = 0; // 当前元素数量
    }

    // 添加新点 O(1)
    push(x, y, time) {
        this.xs[this.head] = x;
        this.ys[this.head] = y;
        this.times[this.head] = time;

        this.head = (this.head + 1) % this.capacity;

        if (this.count < this.capacity) {
            this.count++;
        } else {
            // 覆盖了最旧的数据，tail 指针前移
            this.tail = (this.tail + 1) % this.capacity;
        }
    }

    // 移除最旧的点 O(1)
    shift() {
        if (this.count === 0) return null;

        // 实际上不需要创建对象返回，除非需要
        // 这里为了兼容性逻辑，仅移动指针
        this.tail = (this.tail + 1) % this.capacity;
        this.count--;
    }

    // 获取最旧点的引用 (用于检查时间) O(1)
    peekOldest() {
        if (this.count === 0) return null;
        return {
            time: this.times[this.tail]
        };
    }

    // 清空队列
    clear() {
        this.head = 0;
        this.tail = 0;
        this.count = 0;
    }

    // 获取用于渲染的访问器
    // index: 0 是最旧的, count-1 是最新的
    getPoint(index, outObj = {}) {
        if (index < 0 || index >= this.count) return null;
        const ptr = (this.tail + index) % this.capacity;
        outObj.x = this.xs[ptr];
        outObj.y = this.ys[ptr];
        outObj.time = this.times[ptr];
        return outObj;
    }
}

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

    // 轨迹显示状态
    showTrails: false,      // 历史轨迹
    showPrediction: true,   // 预期轨迹

    // 轨迹显示动画 alpha 值 (0.0 - 1.0)
    historyAlpha: 0.0,
    predictionAlpha: 1.0, // 默认开启

    // 轨迹数组：使用高性能队列
    trails: {
        fl: new TrajectoryQueue(CAR_CONFIG.trailCapacity),
        fr: new TrajectoryQueue(CAR_CONFIG.trailCapacity),
        rl: new TrajectoryQueue(CAR_CONFIG.trailCapacity),
        rr: new TrajectoryQueue(CAR_CONFIG.trailCapacity)
    },

    // --- 预测轨迹相关 ---
    predictedTrails: { fl: [], fr: [], rl: [], rr: [] },
    lastPredictTime: 0,

    // 记录上一帧的位置，用于距离阈值判断
    lastRecordState: { x: 0, y: 0, angle: 0 }
};

// Make car globally available for debug and level manager if needed (though we should avoid global state if possible, LevelManager currently relies on window.car)
window.car = car;

let isAutoCentering = false;

export function setAutoCentering(enabled) {
    isAutoCentering = enabled;
}

export function updateCar() {
    // 1. 动力 (应用线性加速曲线)
    if (car.idleEnabled && !isKeyPressed('s')) {
        const target = IDLE_SPEED_KMH / SPEED_TO_KMH_FACTOR;
        car.speed += Math.max(-CAR_CONFIG.accel, Math.min(CAR_CONFIG.accel, target-car.speed));
    } else {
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

    // 6. 记录轨迹坐标
    // 修正：只有当车辆发生明显位移或旋转时才记录轨迹点，防止静止时重复点填满队列
    const distSq = Math.pow(car.x - car.lastRecordState.x, 2) + Math.pow(car.y - car.lastRecordState.y, 2);
    const angleDiff = Math.abs(car.angle - car.lastRecordState.angle);

    // 阈值：位移 > 2px 或 旋转 > 1度 (0.017 rad)
    // 使用平方距离避免开方，2^2 = 4
    if (distSq > 4 || angleDiff > 0.017) {
        recordTrails();
        // 更新记录状态
        car.lastRecordState.x = car.x;
        car.lastRecordState.y = car.y;
        car.lastRecordState.angle = car.angle;
    }

    // 6. 轨迹淡入淡出动画更新
    // 只有在开启轨迹显示时才更新alpha，避免影响长度模式下的渲染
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

function recordTrails() {
    const cosA = Math.cos(car.angle);
    const sinA = Math.sin(car.angle);
    const now = Date.now();

    const recordPoint = (relX, relY, queue) => {
        // 将局部坐标转换为全局坐标
        const worldX = car.x + relX * cosA - relY * sinA;
        const worldY = car.y + relX * sinA + relY * cosA;

        queue.push(worldX, worldY, now);

        // 根据模式执行不同的清理策略
        // 强制使用长度限制模式
        const limit = CAR_CONFIG.maxTrailPoints || 1000;
        while (queue.count > limit) {
            queue.shift();
        }
    };

    recordPoint(CAR_CONFIG.L, -CAR_CONFIG.W/2, car.trails.fl); // 左前
    recordPoint(CAR_CONFIG.L, CAR_CONFIG.W/2, car.trails.fr);  // 右前
    recordPoint(0, -CAR_CONFIG.W/2, car.trails.rl);     // 左后
    recordPoint(0, CAR_CONFIG.W/2, car.trails.rr);      // 右后
}

function updateTrailAnimations() {
    // 历史轨迹动画
    const targetHistoryAlpha = car.showTrails ? 1.0 : 0.0;
    if (Math.abs(car.historyAlpha - targetHistoryAlpha) > 0.001) {
        car.historyAlpha += (targetHistoryAlpha - car.historyAlpha) * 0.1;
    } else {
        car.historyAlpha = targetHistoryAlpha;
    }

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

function updatePrediction() {
    const now = Date.now();
    if (now - car.lastPredictTime < PREDICT_CONFIG.UPDATE_INTERVAL) return;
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
