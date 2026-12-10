const camera={factor:1,dx:0,dy:0,key:null,width:0,height:0};
export function resetMapView(){camera.factor=1;camera.dx=0;camera.dy=0;}
export function mapTransform(base,width,height,key){
 if(camera.key!==key){resetMapView();camera.key=key;}
 if(camera.width!==width||camera.height!==height){camera.dx=0;camera.dy=0;camera.width=width;camera.height=height;}
 return {zoom:base.zoom*camera.factor,x:width/2+(base.x-width/2)*camera.factor+camera.dx,
  y:height/2+(base.y-height/2)*camera.factor+camera.dy,base,width,height,factor:camera.factor};
}
export function zoomMapAt(view,x,y,delta){
 const next=Math.max(.5,Math.min(4,camera.factor*Math.exp(-delta*.002)));
 const ratio=next/view.factor;
 camera.dx=x-(x-view.x)*ratio-(view.width/2+(view.base.x-view.width/2)*next);
 camera.dy=y-(y-view.y)*ratio-(view.height/2+(view.base.y-view.height/2)*next);
 camera.factor=next;
}
export function initMapView(){
 const canvas=document.getElementById('simCanvas'),stage=document.getElementById('stage');
 const fullTarget=stage.closest('.driving-column') || stage;
 const full=document.getElementById('fullscreenBtn'),reset=document.getElementById('resetViewBtn');
 const fallback=()=>fullTarget.classList.contains('map-expanded');
 const syncFull=()=>{
  const active=Boolean(document.fullscreenElement)||fallback();
  full.textContent=active?'退出全屏':'全屏';full.setAttribute('aria-pressed',String(active));
  full.title=active?'点击或按 Esc 退出全屏':'全屏显示训练场';
 };
 const exitFallback=()=>{fullTarget.classList.remove('map-expanded');document.body.classList.remove('map-expanded-page');syncFull();};
 canvas.addEventListener('wheel',event=>{
  if(!canvas.worldTransform)return;event.preventDefault();
  if(event.buttons)return;
  const rect=canvas.getBoundingClientRect();
  const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?rect.height:1);
  zoomMapAt(canvas.worldTransform,event.clientX-rect.left,event.clientY-rect.top,Math.max(-200,Math.min(200,delta)));
 },{passive:false});
 reset.addEventListener('click',()=>{resetMapView();reset.blur();});
 full.addEventListener('click',async()=>{
  try{
   if(fallback())exitFallback();
   else if(document.fullscreenElement)await document.exitFullscreen();
   else if(fullTarget.requestFullscreen)await fullTarget.requestFullscreen();
   else throw new Error('unsupported');
   full.blur();
  }catch{fullTarget.classList.add('map-expanded');document.body.classList.add('map-expanded-page');syncFull();}
 });
 document.addEventListener('fullscreenchange',syncFull);
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&fallback()){exitFallback();event.preventDefault();}});
}
