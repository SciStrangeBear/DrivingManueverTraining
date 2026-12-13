// Celebration stays inside the training scene and never captures input.
export const VictoryEffect = {
    canvas: null,
    ctx: null,
    isActive: false,
    particles: [],
    shells: [],
    blooms: [],
    startTime: 0,
    frameId: null,
    audioCtx: null,
    width: 0,
    height: 0,
    reducedMotion: false,
    config: {
        colors: ['#ffd364', '#72eeff', '#ff9573', '#fff0ad'],
        particleCount: 78,
        duration: 4400,
        maxParticles: 500
    },

    init() {
        if (this.canvas) return;
        const stage = document.getElementById('stage');
        if (!stage) return;
        this.canvas = document.createElement('canvas');
        this.canvas.id = 'victoryCanvas';
        this.canvas.setAttribute('aria-hidden','true');
        Object.assign(this.canvas.style, {
            position:'absolute', inset:'0', pointerEvents:'none', zIndex:'1', background:'transparent'
        });
        stage.appendChild(this.canvas);
        this.ctx = this.canvas.getContext('2d');
        this.resize();
        window.addEventListener('resize', () => this.resize());
        document.addEventListener('visibilitychange', () => { if(document.hidden) this.cleanup(); });
        if (typeof ResizeObserver !== 'undefined') {
            this.observer = new ResizeObserver(() => this.resize());
            this.observer.observe(stage);
        }
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) this.audioCtx = new AudioContext();
        } catch (error) { console.warn('Victory audio unavailable',error); }
    },

    resize() {
        if (!this.canvas) return;
        const stage=this.canvas.parentElement;
        this.width=Math.max(1,stage.clientWidth);
        this.height=Math.max(1,stage.clientHeight);
        this.dpr=Math.min(window.devicePixelRatio || 1,2);
        this.canvas.width=Math.round(this.width*this.dpr);
        this.canvas.height=Math.round(this.height*this.dpr);
        this.canvas.style.width=this.width+'px';
        this.canvas.style.height=this.height+'px';
    },

    play() {
        if (this.isActive) return;
        if (!this.canvas) this.init();
        if (!this.ctx) return;
        this.resize();
        this.reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
        this.startTime=performance.now();
        this.particles=[]; this.blooms=[];
        this.isActive=true;
        // Staggered launches replace simultaneous, full-screen particle clouds.
        const positions=this.reducedMotion ? [[0,.25,.27],[180,.75,.27]] :
            [[0,.23,.34],[220,.77,.32],[620,.50,.27],[1100,.32,.39],[1410,.68,.38]];
        this.shells=positions.map(([delay,x,y],index)=>({delay,x,y,color:this.config.colors[index%this.config.colors.length],burst:false}));
        this.playVictorySound();
        this.frameId=requestAnimationFrame(time=>this.animate(time));
    },

    createFirework(x,y,color,at) {
        const scale=Math.min(this.width/680,this.height/530,1.3);
        const count=this.reducedMotion ? 20 : this.config.particleCount;
        this.blooms.push({x,y,at,color,scale});
        for(let i=0;i<count && this.particles.length<this.config.maxParticles;i++) {
            const angle=(i/count)*Math.PI*2+(Math.random()-.5)*.08;
            // Two shells of sparks give the burst an outer ring and a softer core.
            const speed=(i%3===0 ? 54+Math.random()*59 : 145+Math.random()*66)*scale;
            this.particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
                at,life:this.reducedMotion ? 760 : 1600+Math.random()*800,
                color:i%3===0 ? '#fff1b5' : color,
                size:(1.45+Math.random()*1.05)*Math.max(scale,.82),scale,phase:Math.random()*Math.PI*2});
        }
    },

    position(p,age) {
        if(this.reducedMotion) return {x:p.x+p.vx*.35,y:p.y+p.vy*.35};
        const seconds=Math.max(0,age)/1000;
        const drag=1.05, gravity=55*p.scale;
        const travel=(1-Math.exp(-drag*seconds))/drag;
        return {x:p.x+p.vx*travel,y:p.y+p.vy*travel+gravity/drag*(seconds-travel)};
    },

    animate(time) {
        if (!this.isActive) return;
        const elapsed=Math.max(0,time-this.startTime);
        if(document.hidden || elapsed>=(this.reducedMotion ? 1200 : this.config.duration)) {
            this.cleanup(); return;
        }
        const ctx=this.ctx;
        ctx.setTransform(1,0,0,1,0,0);
        ctx.clearRect(0,0,this.canvas.width,this.canvas.height);
        ctx.setTransform(this.dpr,0,0,this.dpr,0,0);
        ctx.lineCap='round';
        // Fade the upper sky behind the bursts, keeping the parking area visible.
        const duration=this.reducedMotion ? 1200 : this.config.duration;
        const fade=Math.min(1,elapsed/320,(duration-elapsed)/850);
        ctx.globalAlpha=fade*(this.reducedMotion ? .22 : .56);
        const shade=ctx.createLinearGradient(0,0,0,this.height);
        shade.addColorStop(0,'#10182d');
        shade.addColorStop(.4,'#162035');
        shade.addColorStop(1,'rgba(17,25,41,.08)');
        ctx.fillStyle=shade;
        ctx.fillRect(0,0,this.width,this.height);
        const launchDuration=this.reducedMotion ? 0 : 440;
        for(const shell of this.shells) {
            const age=elapsed-shell.delay;
            if(age<0) continue;
            const x=shell.x*this.width, y=shell.y*this.height;
            if(age>=launchDuration) {
                if(!shell.burst) {
                    shell.burst=true;
                    this.createFirework(x,y,shell.color,shell.delay+launchDuration);
                }
                continue;
            }
            const progress=age/launchDuration;
            const eased=1-(1-progress)*(1-progress);
            const fromY=Math.min(this.height-30,y+180);
            const currentY=fromY+(y-fromY)*eased;
            const currentX=x-12*(1-progress);
            ctx.globalAlpha=Math.min(1,progress*5)*(1-progress*.35);
            ctx.strokeStyle=shell.color;ctx.lineWidth=2.5;
            ctx.beginPath();ctx.moveTo(currentX-2,currentY+30*(1-progress));ctx.lineTo(currentX,currentY);ctx.stroke();
            ctx.fillStyle='#fffce6';ctx.beginPath();ctx.arc(currentX,currentY,2.6,0,Math.PI*2);ctx.fill();
        }
        this.blooms=this.blooms.filter(b=>elapsed-b.at<520);
        for(const bloom of this.blooms) {
            const t=(elapsed-bloom.at)/520;
            const radius=(this.reducedMotion ? 44 : 24+106*Math.sqrt(t))*bloom.scale;
            const glow=ctx.createRadialGradient(bloom.x,bloom.y,0,bloom.x,bloom.y,radius);
            glow.addColorStop(0,'#fffde6');
            glow.addColorStop(.22,bloom.color);
            glow.addColorStop(1,bloom.color+'00');
            ctx.globalAlpha=(1-t)**2*(this.reducedMotion ? .28 : .78);
            ctx.fillStyle=glow;
            ctx.fillRect(bloom.x-radius,bloom.y-radius,2*radius,2*radius);
        }
        this.particles=this.particles.filter(p=>elapsed-p.at<p.life);
        for(const p of this.particles) {
            const age=elapsed-p.at;
            const t=age/p.life;
            const point=this.position(p,age);
            const previous=this.position(p,Math.max(0,age-145));
            const sparkle=this.reducedMotion ? 1 : 1-.36*t*(1+Math.sin(age*.013+p.phase));
            const opacity=Math.min(1,age/65)*(1-t*t)*sparkle;
            ctx.strokeStyle=p.color;
            ctx.beginPath();
            ctx.moveTo(previous.x,previous.y);
            ctx.lineTo(point.x,point.y);
            // Soft colored edge, bright filament and a white-hot tip.
            ctx.globalAlpha=opacity*.23;
            ctx.lineWidth=p.size*3.1;
            ctx.stroke();
            ctx.globalAlpha=opacity;
            ctx.lineWidth=p.size;
            ctx.stroke();
            ctx.fillStyle='#fffef2';
            ctx.beginPath();
            ctx.arc(point.x,point.y,p.size*.66,0,Math.PI*2);
            ctx.fill();
        }
        ctx.globalAlpha=1;
        this.frameId=requestAnimationFrame(now=>this.animate(now));
    },

    cleanup() {
        this.isActive=false;
        if(this.frameId!==null) cancelAnimationFrame(this.frameId);
        this.frameId=null;
        this.particles=[];this.shells=[];this.blooms=[];
        if(this.ctx) {
            this.ctx.setTransform(1,0,0,1,0,0);
            this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);
        }
    },

    playVictorySound: function() {
        if (!this.audioCtx) return;

        // 确保 audioCtx 处于运行状态 (浏览器自动播放策略可能挂起它)
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume().catch(() => {});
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
