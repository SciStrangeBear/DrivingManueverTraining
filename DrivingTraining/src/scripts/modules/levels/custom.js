import {car} from '../car.js?v=29';
import {getCarBounds,lineHitsBody,bodyInsideBounds} from '../geometry.js?v=29';

export const CustomLevel={
 name:'自定义模式',description:'绘制障碍物，放置车辆和旗帜后开始。碰到旗杆底部即可通关。',
 custom:true,running:false,startPlaced:false,obstacles:[],target:null,lines:[],selected:-1,preview:null,
 start:{x:450,y:350,angle:-Math.PI/2},
 viewBounds:{left:0,right:1200,top:0,bottom:800},
 activityBounds:{left:30,right:1170,top:30,bottom:770},victoryHoldDuration:0,
 initLines(){
  this.lines=this.obstacles.flatMap((r,index)=>[
   [r.x,r.y,r.x+r.width,r.y],[r.x+r.width,r.y,r.x+r.width,r.y+r.height],
   [r.x+r.width,r.y+r.height,r.x,r.y+r.height],[r.x,r.y+r.height,r.x,r.y]
  ].map(([x1,y1,x2,y2])=>({x1,y1,x2,y2,obstacle:index,color:r.stroke,isColliding:false,flashTimer:0})));
 },
 startError(){
  if(!this.startPlaced)return '请先放置车辆。';
  if(!bodyInsideBounds(this.start,this.activityBounds))return '车辆需要完整放在虚线边界内。';
  const corners=getCarBounds(this.start);
  if(this.obstacles.some(r=>corners.some(p=>p.x>=r.x&&p.x<=r.x+r.width&&p.y>=r.y&&p.y<=r.y+r.height))||this.lines.some(l=>lineHitsBody(l,this.start)))return '车辆初始位置与障碍物重叠，请调整。';
  if(!this.target)return '请放置目标旗帜。';
  if(this.obstacles.some(r=>this.target.x>=r.x&&this.target.x<=r.x+r.width&&this.target.y>=r.y&&this.target.y<=r.y+r.height))return '旗帜不能放在障碍物内。';
  if(this.touchesFlag(this.start))return '请将旗帜放在车辆初始位置之外。';
  return '';
 },
 touchesFlag(pose){
  if(!this.target)return false;
  const dx=this.target.x-pose.x,dy=this.target.y-pose.y,c=Math.cos(pose.angle),s=Math.sin(pose.angle);
  const p={x:dx*c+dy*s,y:-dx*s+dy*c};
  const b=getCarBounds({x:0,y:0,angle:0});
  return p.x>=b[2].x-5&&p.x<=b[0].x+5&&p.y>=b[0].y-5&&p.y<=b[1].y+5;
 },
 checkVictoryCondition(){return this.running&&this.touchesFlag(car);},
 draw(ctx){
  ctx.fillStyle='#e0e0e0';ctx.fillRect(0,0,1200,800);
  const b=this.activityBounds;
  ctx.save();ctx.strokeStyle='#7d8274';ctx.lineWidth=2;ctx.setLineDash([12,10]);ctx.strokeRect(b.left,b.top,b.right-b.left,b.bottom-b.top);ctx.setLineDash([]);
  const rect=(r,selected)=>{
   ctx.fillStyle=r.fill;ctx.fillRect(r.x,r.y,r.width,r.height);
   const hit=this.lines.some(l=>l.obstacle===this.obstacles.indexOf(r)&&l.isColliding&&l.color==='red');
   ctx.strokeStyle=hit?'#c34232':r.stroke;ctx.lineWidth=selected?4:2;ctx.strokeRect(r.x,r.y,r.width,r.height);
   if(selected){ctx.fillStyle='#555c4a';ctx.fillRect(r.x+r.width-7,r.y+r.height-7,14,14);}
  };
  this.obstacles.forEach((r,i)=>rect(r,!this.running&&i===this.selected));if(this.preview)rect(this.preview,false);
  if(this.target){const {x,y}=this.target;ctx.strokeStyle='#4b5747';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-42);ctx.stroke();ctx.fillStyle='#68895a';ctx.beginPath();ctx.moveTo(x,y-42);ctx.lineTo(x+30,y-32);ctx.lineTo(x,y-22);ctx.fill();ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();}
  ctx.restore();
 }
};
