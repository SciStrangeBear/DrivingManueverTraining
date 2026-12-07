// --- 配置参数 ---
export const SCALE = 40; // 缩放比例 pixels/meter

export const CAR_CONFIG = {
    L: 2.9 * SCALE,       // 物理轴距 (前后轮中心距离)
    W: 1.8 * SCALE,       // 物理轮距 (左右轮中心距离)
    maxSteer: 32 * Math.PI / 180, // 最大转向角
    accel: 0.15,          // 加速度
    friction: 0.96,        // 摩擦力
    maxSpeed: 0,           // 最大速度限制 (将在下方计算)

    // 轨迹系统配置
    trailMode: 'LENGTH',   // 'TIME' (基于时间) | 'LENGTH' (基于长度)
    maxTrailPoints: 1000,  // 最大轨迹点数量限制 (基于长度模式)
    trailDuration: 21000,  // 轨迹保留时长 (基于时间模式)
    trailCapacity: 1000, // 轨迹底层存储容量 (支持的最大点数)

    trailAlphaMax: 0.5,    // 历史轨迹最大透明度
    steerSpeed: 0.027,     // 转向速度：原0.018 * 1.5 = 0.027 (+50%)
    collisionThreshold: 0.1, // 碰撞检测阈值 (米)

    // 游戏模式: 'practice' (练习) | 'real' (真实)
    gameMode: 'practice'
};

// 1. 计算理论最大速度: Vmax = accel / (1 - friction)
export const THEORETICAL_MAX_SPEED = CAR_CONFIG.accel / (1 - CAR_CONFIG.friction);

// 2. 设置新的最大速度为原值的 50%
CAR_CONFIG.maxSpeed = THEORETICAL_MAX_SPEED * 0.5;

// Internal speed is pixels per fixed 60 Hz simulation tick.
export const SIMULATION_HZ = 60;
export const SPEED_TO_KMH_FACTOR = SIMULATION_HZ / SCALE * 3.6;
export const IDLE_SPEED_KMH = 5;
export const MAX_DISPLAY_SPEED_KMH = CAR_CONFIG.maxSpeed * SPEED_TO_KMH_FACTOR;

export const PREDICT_CONFIG = {
    LENGTH: 8.7,         // 预测长度 (米) - 3倍车长 (2.9 * 3 = 8.7)
    STEP_SIZE: 0.1,      // 模拟步长 (米) - 越小越平滑
    UPDATE_INTERVAL: 100,// 更新间隔 (ms) - 10Hz
    MIN_SPEED_KMH: 0,    // 最小显示速度 (km/h) - 设置为0以实现静止时也显示
    LINE_DASH: [3, 3],   // 虚线样式 [实线长, 间隔长]
    START_WIDTH: 2,      // 起始线宽
    END_WIDTH: 1,        // 结束线宽 (50%)
    FADE_DURATION: 300   // 渐隐动画时长 (ms)
};

// --- 视觉调整参数 ---
export const VISUAL_LENGTH = CAR_CONFIG.L * 2.3; // 整车视觉长度约为轴距的2.3倍
export const VISUAL_WIDTH = CAR_CONFIG.W * 2.1;  // 整车视觉宽度为轮距的2.1倍
export const IMG_OFFSET_X = VISUAL_LENGTH * 0.15;

// 转向响应平滑系数 (0.0 - 1.0)
// 值越大响应越快，0.15 -> 0.3 约等于减少一半的平滑延迟
export const QUICK_STEER_SPEED = 0.3;

// Steering wheel display: 1.5 turns from center to either lock.
export const STEERING_CONFIG = {
    returnDuration: 0.5, // Shared duration for Q / E / T shortcuts.
    wheelLockDegrees: 540
};
