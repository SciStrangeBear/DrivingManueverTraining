export const VictoryEffect = {
    canvas: null,
    ctx: null,
    isActive: false,
    particles: [],
    textOpacity: 0,
    startTime: 0,
    audioCtx: null,

    // 配置
    config: {
        text: "成 功",
        font: "bold 80px Arial, sans-serif",
        colors: ["#FFD700", "#FF4500", "#00FF7F", "#00BFFF", "#FF1493"],
        particleCount: 80, // 每次爆炸的粒子数
        duration: 4000,    // 总持续时间
        gravity: 0.15,
        friction: 0.95
    },

    init: function() {
        console.log("VictoryEffect initializing...");
        // 创建独立图层 (覆盖在 simCanvas 上)
        if (!this.canvas) {
            this.canvas = document.createElement('canvas');
            this.canvas.id = 'victoryCanvas';
            this.canvas.style.position = 'absolute';
            this.canvas.style.top = '0';
            this.canvas.style.left = '0';
            this.canvas.style.pointerEvents = 'none'; // 不阻挡交互
            this.canvas.style.zIndex = '1000'; // 最上层
            this.canvas.style.backgroundColor = 'transparent'; // 确保背景透明！
            document.body.appendChild(this.canvas);

            this.ctx = this.canvas.getContext('2d');
            this.resize();

            window.addEventListener('resize', () => this.resize());
        }

        // 预加载音效 (使用 Web Audio API 生成，无需文件)
        // 注意：AudioContext 必须在用户交互后才能创建或 resume，否则会被浏览器挂起
        // 这里只是尝试创建，如果被挂起，playVictorySound 会尝试 resume
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                this.audioCtx = new AudioContext();
            }
        } catch (e) {
            console.warn("Web Audio API not supported or blocked", e);
        }
    },

    resize: function() {
        if (this.canvas) {
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
        }
    },

    play: function() {
        if (this.isActive) return; // 避免重复触发

        this.timers = [];
        this.isActive = true;
        this.textOpacity = 0;
        this.startTime = Date.now();
        this.particles = [];

        // 播放胜利音效
        this.playVictorySound();

        // 初始烟花
        this.createFirework(window.innerWidth * 0.3, window.innerHeight * 0.4);
        this.createFirework(window.innerWidth * 0.7, window.innerHeight * 0.4);

        // 启动动画循环
        this.frameId = requestAnimationFrame(() => this.animate());

        // 随机追加烟花
        this.timers.push(setTimeout(() => this.createFirework(window.innerWidth * 0.5, window.innerHeight * 0.3), 500));
        this.timers.push(setTimeout(() => this.createFirework(window.innerWidth * 0.2, window.innerHeight * 0.6), 1000));
        this.timers.push(setTimeout(() => this.createFirework(window.innerWidth * 0.8, window.innerHeight * 0.6), 1500));
    },

    createFirework: function(x, y) {
        // 恢复烟花生成 (之前禁用了，现在恢复以测试效果)
        const color = this.config.colors[Math.floor(Math.random() * this.config.colors.length)];
        for (let i = 0; i < this.config.particleCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 6 + 2;
            this.particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                alpha: 1,
                color: color,
                size: Math.random() * 4 + 2
            });
        }
    },

    animate: function() {
        if (!this.isActive) return;

        const now = Date.now();
        const elapsed = now - this.startTime;

        // 清理画布
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // 1. 绘制文字 (渐显)
        if (elapsed < 1000) {
            this.textOpacity = elapsed / 1000;
        } else if (elapsed > this.config.duration - 1000) {
            // 最后1秒渐隐
            this.textOpacity = Math.max(0, (this.config.duration - elapsed) / 1000);
        } else {
            this.textOpacity = 1;
        }

        this.ctx.save();
        this.ctx.globalAlpha = this.textOpacity;
        this.ctx.fillStyle = "#FFD700";
        this.ctx.font = this.config.font;
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        this.ctx.shadowColor = "rgba(0,0,0,0.5)";
        this.ctx.shadowBlur = 10;
        this.ctx.shadowOffsetX = 4;
        this.ctx.shadowOffsetY = 4;
        this.ctx.fillText(this.config.text, this.canvas.width / 2, this.canvas.height / 2);
        this.ctx.restore();

        // 2. 绘制粒子
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];

            p.x += p.vx;
            p.y += p.vy;
            p.vy += this.config.gravity; // 重力
            p.vx *= this.config.friction; // 摩擦力
            p.vy *= this.config.friction;
            p.alpha -= 0.01;

            if (p.alpha <= 0) {
                this.particles.splice(i, 1);
            } else {
                this.ctx.save();
                this.ctx.globalAlpha = p.alpha;
                this.ctx.fillStyle = p.color;
                this.ctx.beginPath();
                this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.restore();
            }
        }

        // 结束检查
        if (elapsed < this.config.duration) {
            this.frameId = requestAnimationFrame(() => this.animate());
        } else {
            this.cleanup();
        }
    },

    cleanup: function() {
        this.isActive = false;
        if (this.ctx) this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.particles = [];
        for (const timer of this.timers || []) clearTimeout(timer);
        this.timers = [];
        cancelAnimationFrame(this.frameId);
        // 不移除 canvas，以便下次复用
    },

    playVictorySound: function() {
        if (!this.audioCtx) return;

        // 确保 audioCtx 处于运行状态 (浏览器自动播放策略可能挂起它)
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }

        // 简单的胜利旋律 (C5 - E5 - G5 - C6)
        const notes = [523.25, 659.25, 783.99, 1046.50];
        const times = [0, 0.15, 0.3, 0.45];

        notes.forEach((freq, i) => {
            const osc = this.audioCtx.createOscillator();
            const gain = this.audioCtx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime + times[i]);

            gain.gain.setValueAtTime(0, this.audioCtx.currentTime + times[i]);
            gain.gain.linearRampToValueAtTime(0.3, this.audioCtx.currentTime + times[i] + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + times[i] + 0.4);

            osc.connect(gain);
            gain.connect(this.audioCtx.destination);

            osc.start(this.audioCtx.currentTime + times[i]);
            osc.stop(this.audioCtx.currentTime + times[i] + 0.5);
        });
    }
};
