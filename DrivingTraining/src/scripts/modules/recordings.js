import {car,updatePrediction} from './car.js?v=29';
import {LevelManager as LM} from './level_manager.js?v=29';
import {CAR_CONFIG} from './config.js?v=29';
import {isKeyPressed,resetInput} from './input.js?v=29';
const $=id=>document.getElementById(id), clone=x=>JSON.parse(JSON.stringify(x));
const KEY='driving-recordings-v1', fields=['x','y','angle','speed','steerAngle','idleEnabled','idleDirection'];
let library=[], recording=null, playback=null, saved=null, last=null;
let answerRequest=null, libraryView=false;
const pose=()=>fields.map(k=>car[k]);
const apply=f=>{fields.forEach((k,i)=>car[k]=f[i]);car.previousSteerAngle=car.steerAngle;car.showPrediction=true;car.predictionAlpha=1;updatePrediction(true);};
function mapData(){const l=LM.currentLevel;return {level:LM.levels.indexOf(l),stage:l.stageIndex??0,name:l.name,mode:CAR_CONFIG.gameMode,custom:l.custom?clone({obstacles:l.obstacles,start:l.start,startPlaced:l.startPlaced,target:l.target,running:l.running}):null};}
function message(t){$('record-status').textContent=t;}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(library));return true;}catch{message('本地空间不足，请导出备份后删除旧录制。');return false;}}
export function stopRecording(reason='手动停止'){
 if(!recording)return; const r=recording;recording=null;r.reason=reason;r.won=reason==='通关';r.duration=r.frames.length*r.step;
 if(r.frames.length){library.unshift(r);if(!persist())message('录制暂存于本页，请立即导出；刷新后可能丢失。');else message(`已保存：${reason}，${r.duration.toFixed(1)} 秒`);}
 $('record-btn').textContent='录制';$('record-btn').classList.toggle('recording',false);
}
export function captureTick(dt,won){
 if(!recording)return;
 if(recording.map.level!==LM.levels.indexOf(LM.currentLevel)||recording.map.stage!==(LM.currentLevel.stageIndex??0)){stopRecording('切换地图');return;}
 recording.step=dt;recording.frames.push(pose());
 if(won)stopRecording('通关');else if(recording.frames.length*dt>=60-1e-8)stopRecording('达到 60 秒');
}
export function beforeRecordTick(){if(recording){const c='wasdqetb'.split('').filter(isKeyPressed).join('')+`|${car.idleEnabled?car.idleDirection:0}`;if(c!==recording.commands.at(-1)?.keys)recording.commands.push({tick:recording.frames.length,keys:c});}}
function loadMap(m){const l=LM.levels[m.level];if(l.stages)l.selectStage(m.stage);if(m.custom)Object.assign(l,clone(m.custom));LM.loadLevel(m.level);}
function lock(on){document.body.classList.toggle('is-replaying',on);for(const sel of ['.topbar','#custom-editor','#stage','#ui','.mobile-controls'])document.querySelector(sel).inert=on;}
export function stopPlayback(){if(!playback)return;playback=null;loadMap(saved.map);Object.assign(LM.currentLevel,saved.level);Object.assign(car,saved.car);LM.completed=saved.completed;LM.parkedTime=saved.parkedTime;resetInput();lock(false);$('replay-controls').hidden=true;saved=null;message('已退出播放，返回原来的训练状态。');}
function play(r){stopRecording();saved={map:mapData(),level:clone(Object.fromEntries(Object.entries(LM.currentLevel).filter(([k,v])=>typeof v!=='function'&&!['start','description','viewBounds','victoryHoldDuration'].includes(k)))),car:clone(car),completed:LM.completed,parkedTime:LM.parkedTime};loadMap(r.map);playback={r,time:0,paused:false,speed:1};$('replay-speed').value='1';last=null;apply(r.initial);lock(true);$('record-library').close();$('replay-controls').hidden=false;$('replay-pause').textContent='暂停';message('正在播放：'+r.name);}
export function playbackFrame(now){
 if(!playback)return false;
 const p=playback,r=p.r;if(last!==null&&!p.paused&&!document.hidden)p.time=Math.min(r.duration,p.time+Math.min(Math.max((now-last)/1000,0),.1)*p.speed);last=now;
 const i=Math.min(r.frames.length-1,Math.max(0,Math.floor(p.time/r.step)));apply(r.frames[i]);
 $('replay-time').textContent=`${p.time.toFixed(1)} / ${r.duration.toFixed(1)} 秒`;
 const cue=r.notes.filter(n=>n.time<=p.time).at(-1);$('replay-note').textContent=cue?cue.text:'';
 if(p.time>=r.duration){p.paused=true;$('replay-pause').textContent='重新播放';}
 return true;
}
function render(answers=false){
 const box=$('record-list');box.replaceChildren();$('library-title').textContent=answers?'参考答案':'录制列表';
 const items=library.filter(r=>!answers||r.answer);if(!items.length)box.textContent=answers?'还没有参考答案。在录制列表中，将通关录制设为参考答案，并添加文字提示。':'还没有录制。进入训练后点击“录制”。';
 for(const r of items){const row=document.createElement('article');const title=document.createElement('h3');title.textContent=r.name;row.append(title);const info=document.createElement('p');info.textContent=`${r.map.name}${r.map.level===4?' · 阶段 '+(r.map.stage+1):''} · ${r.map.mode==='real'?'真实':'练习'} · ${r.duration.toFixed(1)} 秒 · ${r.reason}`;row.append(info);
 const button=(text,fn)=>{const b=document.createElement('button');b.textContent=text;b.className='secondary-btn';b.onclick=fn;row.append(b);};
 button('播放',()=>play(r));button('导出',()=>download(r));
 if(!answers){button(r.answer?'取消参考答案':'设为参考答案',()=>{if(!r.won){message('只有通关录制可以设为参考答案。');return;}r.answer=!r.answer;persist();render();});
 const label=document.createElement('label');label.textContent='名称';const name=document.createElement('input');name.value=r.name;name.maxLength=100;name.onchange=()=>{r.name=name.value.trim()||r.name;persist();};label.append(name);row.append(label);
 const notes=document.createElement('textarea');notes.placeholder='每行：秒数 提示文字，例如 3.5 开始向右打方向';notes.value=r.notes.map(n=>n.time+' '+n.text).join('\n');notes.setAttribute('aria-label','按时间显示的文字提示');row.append(notes);
 button('保存文字提示',()=>{const lines=notes.value.split('\n').filter(s=>s.trim());const parsed=lines.map(s=>{const m=s.match(/^(\d+(?:\.\d+)?)\s+(.+)$/);return m?{time:Number(m[1]),text:m[2].slice(0,500)}:null;});if(parsed.some(n=>!n||n.time>r.duration)){message('提示格式应为“秒数 文字”，时间不能超过录制时长。');return;}r.notes=parsed.sort((a,b)=>a.time-b.time);persist();message('文字提示已保存。');});
 button('删除',()=>{library=library.filter(x=>x!==r);persist();render();});}box.append(row);}
}
function download(r){const url=URL.createObjectURL(new Blob([JSON.stringify({format:'driving-recording',version:1,recording:r})],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='driving-'+r.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function valid(r){return r&&typeof r.id==='string'&&typeof r.name==='string'&&Number.isInteger(r.map?.level)&&r.map.level>=0&&r.map.level<6&&Number.isInteger(r.map.stage)&&r.map.stage>=0&&r.map.stage<4&&Array.isArray(r.frames)&&r.frames.length>0&&r.frames.length<=7200&&Number.isFinite(r.step)&&r.step>0&&r.step<=.1&&Number.isFinite(r.duration)&&r.duration>0&&r.duration<=60.1&&Math.abs(r.duration-r.step*r.frames.length)<.01&&[r.initial,...r.frames].every(f=>Array.isArray(f)&&f.length===7&&f.every((v,i)=>i===5?typeof v==='boolean':Number.isFinite(v)))&&Array.isArray(r.notes)&&r.notes.every(n=>Number.isFinite(n.time)&&n.time>=0&&n.time<=r.duration&&typeof n.text==='string'&&n.text.length<=500)&&(r.map.level!==5?!r.map.custom:(r.map.level===5&&Array.isArray(r.map.custom.obstacles)&&r.map.custom.obstacles.length<=1000&&r.map.custom.obstacles.every(o=>['x','y','width','height'].every(k=>Number.isFinite(o[k]))&&['fill','stroke'].every(k=>/^#[0-9a-f]{6}$/i.test(o[k])))&&['x','y','angle'].every(k=>Number.isFinite(r.map.custom.start?.[k]))&&['x','y'].every(k=>Number.isFinite(r.map.custom.target?.[k]))));}
// Resolve assets from this module, independently of the page's public/rewritten URL.
export function loadReferenceAnswers(){
 if(answerRequest)return answerRequest;
 answerRequest=(async()=>{
  const base=new URL('../../assets/answers/',import.meta.url);
  const read=async url=>{const response=await fetch(url,{cache:'no-store'});if(!response.ok)throw new Error('参考答案文件加载失败');return response.json();};
  const files=await read(new URL('index.json',base));
  if(!Array.isArray(files))throw new Error('参考答案目录格式错误');
  const records=await Promise.all(files.map(async file=>{
   if(typeof file!=='string'||!/^[a-zA-Z0-9_-]+\.json$/.test(file))throw new Error('参考答案文件名错误');
   const data=await read(new URL(file,base));
   if(data.format!=='driving-recording'||data.version!==1||!valid(data.recording)||!data.recording.won)throw new Error('参考答案数据校验失败');
   return {...data.recording,answer:true,id:'bundled-'+file};
  }));
  for(const r of records){const i=library.findIndex(x=>x.id===r.id);if(i<0)library.push(r);else library[i]=r;}
  return records;
 })().finally(()=>{answerRequest=null;});
 return answerRequest;
}
async function openLibrary(answers){
 stopRecording();resetInput();libraryView=answers;render(answers);
 $('record-library').showModal();
 if(answers&&!library.some(r=>r.answer))$('record-list').textContent='正在加载参考答案…';
 try{await loadReferenceAnswers();if($('record-library').open&&libraryView===answers)render(answers);}
 catch(error){if(!$('record-library').open||libraryView!==answers)return;
  render(answers);const status=document.createElement('p');status.textContent='网站参考答案暂时加载失败，请重试。'+error.message;
  const retry=document.createElement('button');retry.className='secondary-btn';retry.textContent='重新加载参考答案';retry.onclick=()=>{$('record-library').close();openLibrary(answers);};
  $('record-list').append(status,retry);
 }
}
export function initRecordings(){
 new ResizeObserver(entries=>document.documentElement.style.setProperty('--record-bar-height',entries[0].contentRect.height+17+'px')).observe(document.querySelector('.record-bar'));
 try{library=JSON.parse(localStorage.getItem(KEY)||'[]').filter(valid);}catch{message('无法读取本地录制，仍可导入备份文件。');}

 const originalLoad=LM.loadLevel;LM.loadLevel=function(...args){stopRecording('重新开始或切换地图');return originalLoad.apply(this,args);};
 $('record-btn').onclick=()=>{if(recording){stopRecording();return;}if(playback||!LM.currentLevel||LM.completed||(LM.currentLevel.custom&&!LM.currentLevel.running)){message('请先开始或重新开始训练，再录制。');return;}recording={id:Date.now().toString(36),name:new Date().toLocaleString()+' 录制',map:mapData(),initial:pose(),frames:[],commands:[],notes:[],step:1/60,answer:false};$('record-btn').textContent='停止录制';$('record-btn').classList.toggle('recording',true);message('录制中，最长 60 秒；通关自动保存。');};
 for(const [id,answers] of [['record-open',false],['answers-open',true]])$(id).onclick=()=>openLibrary(answers);
 $('library-close').onclick=()=>$('record-library').close();
 $('replay-speed').onchange=()=>{if(!playback)return;const speed=Number($('replay-speed').value);if([.5,1,2].includes(speed)){playback.speed=speed;last=null;}};
 $('replay-stop').onclick=stopPlayback;$('replay-pause').onclick=()=>{if(playback.time>=playback.r.duration)playback.time=0;playback.paused=!playback.paused;$('replay-pause').textContent=playback.paused?'继续':'暂停';last=null;};
 $('record-import').onchange=async e=>{try{for(const file of e.target.files){if(file.size>5000000)throw Error();const data=JSON.parse(await file.text());if(data.format!=='driving-recording'||data.version!==1||!valid(data.recording))throw Error();const r=data.recording;r.id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);library.unshift(r);}persist();render();message('导入完成。');}catch{message('导入失败：文件格式、数据或版本不受支持。');}e.target.value='';};
}
