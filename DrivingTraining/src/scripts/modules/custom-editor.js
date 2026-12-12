import {CustomLevel as level} from './levels/custom.js?v=27';
import {LevelManager} from './level_manager.js?v=27';
import {car} from './car.js?v=27';
import {resetInput} from './input.js?v=27';
const el=id=>document.getElementById(id);
let tool='rectangle',drag=null;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
function refresh(){level.initLines();resetInput();car.idleEnabled=false;}
function message(text){el('custom-message').textContent=text;}
function select(index){level.selected=index;const r=level.obstacles[index];if(r){el('custom-fill').value=r.fill;el('custom-stroke').value=r.stroke;}}
export function initCustomEditor(){
 const canvas=el('simCanvas');
 const point=e=>{const box=canvas.getBoundingClientRect(),t=canvas.worldTransform;const b=level.activityBounds;return {x:clamp((e.clientX-box.left-t.x)/t.zoom,b.left,b.right),y:clamp((e.clientY-box.top-t.y)/t.zoom,b.top,b.bottom)};};
 el('custom-tool').addEventListener('change',()=>{tool=el('custom-tool').value;drag=null;level.preview=null;message('');});
 for(const [id,key] of [['custom-fill','fill'],['custom-stroke','stroke']])el(id).addEventListener('input',()=>{if(level.obstacles[level.selected]){level.obstacles[level.selected][key]=el(id).value;refresh();}});
 el('custom-angle').addEventListener('input',()=>{el('custom-angle-value').value=el('custom-angle').value+'°';if(level.startPlaced){level.start.angle=Number(el('custom-angle').value)*Math.PI/180;Object.assign(car,level.start);}});
 el('custom-delete').addEventListener('click',()=>{if(level.selected>=0){level.obstacles.splice(level.selected,1);select(-1);refresh();}});
 el('custom-start').addEventListener('click',()=>{refresh();const error=level.startError();if(error){message(error);return;}level.running=true;level.selected=-1;LevelManager.loadLevel(5);message('碰到旗杆底部即可通关。');});
 el('custom-edit').addEventListener('click',()=>{level.running=false;LevelManager.loadLevel(5);message('编辑模式：驾驶已暂停。');});
 el('custom-clear').addEventListener('click',()=>{level.running=false;level.obstacles=[];level.target=null;level.startPlaced=false;level.preview=null;drag=null;tool='rectangle';el('custom-tool').value=tool;select(-1);LevelManager.loadLevel(5);message('地图已清空，请重新绘制并放置车辆、旗帜。');});
 canvas.addEventListener('pointerdown',e=>{
  if(LevelManager.currentLevel!==level||level.running||!canvas.worldTransform||e.button!==0)return;
  e.preventDefault();canvas.setPointerCapture(e.pointerId);const p=point(e);
  if(tool==='car'){level.start={...p,angle:Number(el('custom-angle').value)*Math.PI/180};level.startPlaced=true;Object.assign(car,level.start);message('可拖动车辆位置，使用角度滑块旋转。');drag={type:'car',id:e.pointerId};return;}
  if(tool==='flag'){level.target=p;message('旗帜已放置。');return;}
  if(tool==='select'){
   const i=level.obstacles.findLastIndex(r=>p.x>=r.x-10&&p.x<=r.x+r.width+10&&p.y>=r.y-10&&p.y<=r.y+r.height+10);select(i);
   if(i>=0){const r=level.obstacles[i];drag={type:Math.hypot(p.x-r.x-r.width,p.y-r.y-r.height)<20?'resize':'move',p,original:{...r},id:e.pointerId};}return;
  }
  select(-1);drag={type:'rectangle',p,id:e.pointerId};
 });
 canvas.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId||level.running||LevelManager.currentLevel!==level)return;
  const p=point(e),b=level.activityBounds;
  if(drag.type==='car'){Object.assign(level.start,p);Object.assign(car,level.start);return;}
  if(drag.type==='rectangle'){level.preview={x:Math.min(p.x,drag.p.x),y:Math.min(p.y,drag.p.y),width:Math.abs(p.x-drag.p.x),height:Math.abs(p.y-drag.p.y),fill:el('custom-fill').value,stroke:el('custom-stroke').value};return;}
  const r=level.obstacles[level.selected],o=drag.original;if(!r)return;
  if(drag.type==='resize'){r.width=clamp(p.x-o.x,10,b.right-o.x);r.height=clamp(p.y-o.y,10,b.bottom-o.y);}
  else{r.x=clamp(o.x+p.x-drag.p.x,b.left,b.right-r.width);r.y=clamp(o.y+p.y-drag.p.y,b.top,b.bottom-r.height);}
  refresh();
 });
 const end=e=>{if(!drag||drag.id!==e.pointerId)return;if(e.type==='pointerup'&&drag.type==='rectangle'&&level.preview&&level.preview.width>=10&&level.preview.height>=10){level.obstacles.push(level.preview);select(level.obstacles.length-1);}level.preview=null;drag=null;refresh();};
 for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,end);
}
export function updateCustomEditor(){
 const active=LevelManager.currentLevel===level;
 el('custom-editor').hidden=!active;
 if(!active){drag=null;level.preview=null;canvasStyle(false);return;}
 el('custom-fields').disabled=level.running;el('custom-start').hidden=level.running;el('custom-edit').hidden=!level.running;
 canvasStyle(active&&!level.running);
}
function canvasStyle(editing){el('simCanvas').style.touchAction=editing?'none':'';el('simCanvas').style.cursor=editing?'crosshair':'';}
