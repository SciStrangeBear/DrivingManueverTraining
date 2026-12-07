import { car } from '../car.js';
import { getCarBounds } from '../geometry.js';

// Recalibrate only this map: the unchanged model body width is defined as 1.8 m.
const body=getCarBounds({x:0,y:0,angle:0});
export const MAP_SCALE=(Math.max(...body.map(p=>p.y))-Math.min(...body.map(p=>p.y)))/1.8;
const u=m=>m*MAP_SCALE;
const CAR_LENGTH=4.5; // Reference exam car length for length-dependent field dimensions.
const box=(x,y,w,h)=>({x:u(x),y:u(y),width:u(w),height:u(h)});
const inside=(zone)=>getCarBounds(car).every(p=>p.x>=zone.x && p.x<=zone.x+zone.width && p.y>=zone.y && p.y<=zone.y+zone.height);

export const Level5={
    name:'关卡 5：科目二平面综合',
    description:'依次完成倒车入库、侧方停车、直角转弯、S 弯，最后在终点停稳。项目按 GA 1029—2022 小型载客汽车尺寸；连接区为训练布局，不含坡道和考试评分。',
    shortName:'科目二平面综合',category:'综合训练',
    start:{x:u(15),y:u(6.35),angle:0},
    viewBounds:{left:u(-1),right:u(57),top:u(0),bottom:u(43)},
    dimensions:{carWidth:1.8,referenceCarLength:CAR_LENGTH,garageWidth:2.3,garageLength:CAR_LENGTH+.7,garageLane:6.7,controlDistance:6.7,sideWidth:2.5,sideLength:1.5*CAR_LENGTH+1,sideLane:3.4,cornerWidth:3.6,cornerLeg:13,curveOuterRadius:7.5,curveWidth:3.5},
    garage:box(8.7,9.7,2.3,CAR_LENGTH+.7),
    side:box(29,9.7,1.5*CAR_LENGTH+1,2.5),
    finish:box(47.88,18.5,3.5,5.5),
    lines:[],curve:[],phase:0,checkpoint:0,hold:0,
    reset(){this.phase=0;this.checkpoint=0;this.hold=0;},
    initLines(){
        this.lines=[];this.curve=[];
        const line=(x1,y1,x2,y2)=>this.lines.push({x1:u(x1),y1:u(y1),x2:u(x2),y2:u(y2),color:'white',isColliding:false,flashTimer:0});
        // Garage: 6.7 m lane, 2.3 m bay, both control lines 6.7 m from bay.
        line(2,3,17.7,3);line(2,9.7,8.7,9.7);line(11,9.7,17.7,9.7);
        line(8.7,9.7,8.7,14.9);line(8.7,14.9,11,14.9);line(11,14.9,11,9.7);
        // Side parking: 7.75 m bay, 2.5 m width, 3.4 m lane; approaches >=4.5 / 1 m.
        line(25,6.3,44,6.3);line(25,9.7,29,9.7);line(36.75,9.7,44,9.7);
        line(29,9.7,29,12.2);line(29,12.2,36.75,12.2);line(36.75,12.2,36.75,9.7);
        // Right-angle turn, open entry at y=22 and open exit at x=20.
        line(3,22,3,35);line(3,35,20,35);line(6.6,22,6.6,31.4);line(6.6,31.4,20,31.4);
        // Two tangent 135 degree arcs; outer radius 7.5, inner radius 4.0 m.
        let x=30,y=34,heading=-Math.PI/2;
        const radius=7.5-3.5/2;
        this.curve.push({x,y,heading});
        for(const sign of [1,-1]) for(let i=0;i<90;i++) {
            const turn=sign*(Math.PI*3/4)/90;
            const next=heading+turn;
            x+=(Math.sin(next)-Math.sin(heading))*radius/sign;
            y+=(Math.cos(heading)-Math.cos(next))*radius/sign;
            heading=next;this.curve.push({x,y,heading});
        }
        for(const offset of [-1.75,1.75]) {
            const edges=this.curve.map(p=>({x:p.x-Math.sin(p.heading)*offset,y:p.y+Math.cos(p.heading)*offset}));
            for(let i=1;i<edges.length;i++)line(edges[i-1].x,edges[i-1].y,edges[i].x,edges[i].y);
        }
        this.curveEnd={x,y,heading};
        line(x-1.75,y,x-1.75,18.5);line(x+1.75,y,x+1.75,18.5);
        this.gates=[[4.8,24],[4.8,31],[17.5,33.2],...this.curve.filter((_,i)=>i%15===0).map(p=>[p.x,p.y])];
    },
    checkVictoryCondition(){
        if(this.phase<2){
            const zone=this.phase===0?this.garage:this.side;
            this.hold=inside(zone) && Math.abs(car.speed)<.1 ? this.hold+1/60 : 0;
            if(this.hold>=.8-1e-9){this.phase++;this.hold=0;}
        } else if(this.checkpoint<this.gates.length){
            const [x,y]=this.gates[this.checkpoint];
            if(Math.hypot(car.x-u(x),car.y-u(y))<u(1.6))this.checkpoint++;
            this.phase=this.checkpoint<3?2:3;
        } else this.phase=4;
        return this.phase===4 && inside(this.finish) && Math.abs(car.speed)<.1;
    },
    draw(ctx){
        ctx.save();ctx.fillStyle='#e0e0e0';ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
        const fill=(z,color)=>{ctx.fillStyle=color;ctx.fillRect(z.x,z.y,z.width,z.height);};
        fill(this.garage,this.phase>0?'#d5ddcd':'#d6e6cb');fill(this.side,this.phase>1?'#d5ddcd':'#d6e6cb');fill(this.finish,'#d6e6cb');
        ctx.lineWidth=u(.1);
        for(const line of this.lines){ctx.strokeStyle=line.isColliding?line.color:'#b5a15f';ctx.beginPath();ctx.moveTo(line.x1,line.y1);ctx.lineTo(line.x2,line.y2);ctx.stroke();}
        const dashed=(points,color='#a8a598')=>{ctx.strokeStyle=color;ctx.lineWidth=u(.045);ctx.setLineDash([u(.22),u(.2)]);ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(u(x),u(y)):ctx.moveTo(u(x),u(y)));ctx.stroke();ctx.setLineDash([]);};
        dashed([[2,3],[2,9.7]]);dashed([[17.7,3],[17.7,9.7]]);
        dashed([[17.7,6.35],[22,6.35],[22,8],[25,8]]);
        dashed([[44,8],[46,8],[46,17],[4.8,17],[4.8,22]]);
        dashed([[20,33.2],[25,33.2],[25,40],[30,40],[30,34]]);
        const label=(text,x,y,size=.36)=>{const zoom=ctx.getTransform().a/(window.devicePixelRatio||1);ctx.font=`${Math.max(u(size),(size>=.45?12:9)/zoom)}px sans-serif`;ctx.fillStyle='#5c6256';ctx.fillText(text,u(x),u(y));};
        label('科目二 · 平面综合训练',2,1.5,.6);
        const steps=['01 倒车入库','02 侧方停车','03 直角转弯','04 曲线行驶','终点停稳'];
        label('当前：'+steps[this.phase]+'  /  车宽 1.8 m',27,1.5,.45);
        label('01 倒车入库',2,2.4);label('库宽 2.3 m / 车道 6.7 m',3,11);label('库长 5.2 m',8.5,15.8);
        label('02 侧方停车',27,5.4);label('库长 7.75 m × 库宽 2.5 m',28,13.3);label('车道宽 3.4 m',38,11);
        label('03 直角转弯',2,20.8);label('路宽 3.6 m / 路长 ≥ 6.8 m',2,37);
        label('04 曲线行驶',30,41);label('外半径 7.5 m / 路宽 3.5 m',35,39);label('终点',48,18);
        label('虚线：训练连接区与控制线；项目间连接布局非考试统一标准。',2,41.5,.3);
        ctx.strokeStyle='#6c7166';ctx.lineWidth=u(.04);ctx.beginPath();ctx.moveTo(u(42),u(41));ctx.lineTo(u(47),u(41));ctx.stroke();label('5 m',44,42,.3);
        ctx.restore();
    }
};
