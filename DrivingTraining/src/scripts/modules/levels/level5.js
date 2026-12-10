import { car } from '../car.js?v=25';
import { getCarBounds } from '../geometry.js?v=25';

// Recalibrate only this map: the unchanged model body width is defined as 1.8 m.
const body=getCarBounds({x:0,y:0,angle:0});
export const MAP_SCALE=(Math.max(...body.map(p=>p.y))-Math.min(...body.map(p=>p.y)))/1.8;
const u=m=>m*MAP_SCALE;
const CAR_LENGTH=4.5; // Reference exam car length for length-dependent field dimensions.
const box=(x,y,w,h)=>({x:u(x),y:u(y),width:u(w),height:u(h)});
const inside=(zone)=>getCarBounds(car).every(p=>p.x>=zone.x && p.x<=zone.x+zone.width && p.y>=zone.y && p.y<=zone.y+zone.height);

export const Level5={
    name:'关卡 5：科目二分项训练',
    stageIndex:0,
    stages:[
        {name:'倒车入库',start:{x:u(15),y:u(6.35),angle:0},bounds:{left:u(0),right:u(20),top:u(1),bottom:u(17)},detail:'库宽 2.3 m / 库长 5.2 m / 车道 6.7 m'},
        {name:'侧方停车',start:{x:u(27),y:u(8),angle:0},bounds:{left:u(23),right:u(46),top:u(3),bottom:u(15)},detail:'车位 7.75 × 2.5 m / 车道 3.4 m'},
        {name:'直角转弯',start:{x:u(4.8),y:u(35),angle:-Math.PI/2},bounds:{left:u(1),right:u(23),top:u(20),bottom:u(38)},detail:'路宽 3.6 m / 路长 ≥ 6.8 m'},
        {name:'曲线行驶',start:{x:u(30),y:u(37),angle:-Math.PI/2},bounds:{left:u(27),right:u(54),top:u(20),bottom:u(40)},detail:'外半径 7.5 m / 路宽 3.5 m'}
    ],
    get description(){return `阶段 ${this.stageIndex+1}/4：${this.stages[this.stageIndex].name}。${this.stages[this.stageIndex].detail}。仅完成当前项目即可通关，可使用下方“选择阶段”单独练习。`;},
    get start(){return this.stages[this.stageIndex].start;},
    get viewBounds(){return this.stages[this.stageIndex].bounds;},
    get victoryHoldDuration(){return this.stageIndex===3?0:.8;},
    shortName:'科目二分项训练',category:'综合训练',
    selectStage(index){if(!Number.isInteger(index)||index<0||index>=this.stages.length)return false;this.stageIndex=index;return true;},
    dimensions:{carWidth:1.8,referenceCarLength:CAR_LENGTH,garageWidth:2.3,garageLength:CAR_LENGTH+.7,garageLane:6.7,controlDistance:6.7,sideWidth:2.5,sideLength:1.5*CAR_LENGTH+1,sideLane:3.4,cornerWidth:3.6,cornerLeg:13,curveOuterRadius:7.5,curveWidth:3.5},
    garage:box(8.7,9.7,2.3,CAR_LENGTH+.7),
    side:box(29,9.7,1.5*CAR_LENGTH+1,2.5),
    finish:box(47.88,21.5,3.5,4.4),
    lines:[],curve:[],phase:0,checkpoint:0,hold:0,
    reset(){this.phase=0;this.checkpoint=0;this.hold=0;this.finishEntered=false;},
    initLines(){
        this.lines=[];this.curve=[];
        const line=(x1,y1,x2,y2)=>this.lines.push({x1:u(x1),y1:u(y1),x2:u(x2),y2:u(y2),color:'white',isColliding:false,flashTimer:0});
        // Garage: 6.7 m lane, 2.3 m bay, both control lines 6.7 m from bay.
        line(2,3,17.7,3);line(2,9.7,8.7,9.7);line(11,9.7,17.7,9.7);
        line(8.7,9.7,8.7,14.9);line(8.7,14.9,11,14.9);line(11,14.9,11,9.7);
        // Side parking: 7.75 m bay, 2.5 m width, 3.4 m lane; approaches >=4.5 / 1 m.
        line(25,6.3,44,6.3);line(25,9.7,29,9.7);line(36.75,9.7,44,9.7);
        line(29,9.7,29,12.2);line(29,12.2,36.75,12.2);line(36.75,12.2,36.75,9.7);
        // Enter from below, head upward, then turn right toward the exit.
        line(3,36,3,23);line(3,23,20,23);line(6.6,36,6.6,26.6);line(6.6,26.6,20,26.6);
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
        line(x-1.75,y,x-1.75,21.5);line(x+1.75,y,x+1.75,21.5);
        line(28.25,34,28.25,39);line(31.75,34,31.75,39);
        this.lines=[this.lines.slice(0,6),this.lines.slice(6,12),this.lines.slice(12,16),this.lines.slice(16)][this.stageIndex];
        this.gates=[[4.8,34],[4.8,27],[17.5,24.8],...this.curve.filter((_,i)=>i%15===0).map(p=>[p.x,p.y])];
        if(this.stageIndex===3)this.gates=this.gates.slice(3);
    },
    checkVictoryCondition(){
        if(this.stageIndex<2)return inside(this.stageIndex===0?this.garage:this.side) && Math.abs(car.speed)<.1;
        if(this.checkpoint<this.gates.length){
            const [x,y]=this.gates[this.checkpoint];
            if(Math.hypot(car.x-u(x),car.y-u(y))<u(1.6))this.checkpoint++;
        }
        const finished=this.checkpoint>=(this.stageIndex===2?3:this.gates.length);
        if(!finished)return false;
        if(this.stageIndex===2)return inside(box(14.5,23,5.5,3.6)) && Math.abs(car.speed)<.1;
        if(inside(this.finish))this.finishEntered=true;
        return this.finishEntered && getCarBounds(car).every(p=>p.x>=this.finish.x && p.x<=this.finish.x+this.finish.width && p.y<=this.finish.y);
    },
    draw(ctx){
        ctx.save();ctx.fillStyle='#e0e0e0';ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
        const fill=(z,color)=>{ctx.fillStyle=color;ctx.fillRect(z.x,z.y,z.width,z.height);};
        const zones=[this.garage,this.side,box(14.5,23,5.5,3.6),this.finish];
        fill(zones[this.stageIndex],'#d6e6cb');
        ctx.lineWidth=u(.1);
        for(const line of this.lines){ctx.strokeStyle=line.isColliding?line.color:'#b5a15f';ctx.beginPath();ctx.moveTo(line.x1,line.y1);ctx.lineTo(line.x2,line.y2);ctx.stroke();}
        const dashed=(points,color='#a8a598')=>{ctx.strokeStyle=color;ctx.lineWidth=u(.045);ctx.setLineDash([u(.22),u(.2)]);ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(u(x),u(y)):ctx.moveTo(u(x),u(y)));ctx.stroke();ctx.setLineDash([]);};
        if(this.stageIndex===0){dashed([[2,3],[2,9.7]]);dashed([[17.7,3],[17.7,9.7]]);}
        const bounds=this.viewBounds;
        const zoom=ctx.getTransform().a/(window.devicePixelRatio||1);
        ctx.font=`${Math.max(u(.32),11/zoom)}px sans-serif`;ctx.fillStyle='#5c6256';
        ctx.fillText(`05-${this.stageIndex+1}  ${this.stages[this.stageIndex].name} · 车宽 1.8 m`,bounds.left+u(.6),bounds.top+u(.7));
        ctx.font=`${Math.max(u(.25),10/zoom)}px sans-serif`;
        ctx.fillText(this.stages[this.stageIndex].detail,bounds.left+u(.6),bounds.bottom-u(.35));
        ctx.restore();
    }
};
