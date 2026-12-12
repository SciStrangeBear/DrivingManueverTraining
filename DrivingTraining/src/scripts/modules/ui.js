import {initMapView} from './map-view.js?v=26';
import {initCustomEditor,updateCustomEditor} from './custom-editor.js?v=26';
import { car, toggleIdleGear } from './car.js?v=26';
import { CAR_CONFIG, SPEED_TO_KMH_FACTOR, STEERING_CONFIG } from './config.js?v=26';
import { LevelManager } from './level_manager.js?v=26';
import { resetInput, isKeyPressed } from './input.js?v=26';
const byId = id => document.getElementById(id);
let activeLevel = null;
let realNoticeUntil=0;
const names=['基础倒车入库','窄路倒车入库','侧方位停车','狭窄路段实践','科目二分项训练','自定义模式'];
const categories=['基础训练','进阶训练','专项训练','综合训练','考试场地','自由编辑'];
function selectLevel(index) {
    LevelManager.loadLevel(index);
    setCourseDrawer(false);
}

function setCourseDrawer(open) {
    const panel=byId('level-panel');
    resetInput();
    panel.inert=!open;
    panel.classList.toggle('open',open);
    byId('coursesBtn').setAttribute('aria-expanded',String(open));
    byId('course-backdrop').hidden=!open;
    document.querySelector('.driving-column').inert=open;
    document.querySelector('.topbar').inert=open;
    if(open) { panel.setAttribute('aria-modal','true'); byId('closeCoursesBtn').focus(); }
    else { panel.removeAttribute('aria-modal'); byId('coursesBtn').focus({preventScroll:true}); }
}

function resetLevel() { selectLevel(LevelManager.levels.indexOf(LevelManager.currentLevel)); }
function pressed(button, state) {
    button.classList.toggle('active',state);
    button.setAttribute('aria-pressed',String(state));
}
function updateMode() {
    const practice = CAR_CONFIG.gameMode==='practice';
    realNoticeUntil=practice?0:performance.now()+2000;
    pressed(byId('btn-practice'),practice); pressed(byId('btn-real'),!practice);
    byId('difficulty-label').textContent=practice?'练习模式':'真实模式';
    byId('difficulty-label').title=practice?'切换到真实模式':'切换到练习模式';
    byId('mode-description').textContent=practice?'压线提示，可继续调整':'压线后返回起点，重新练习';
}
function setMode(mode) {
    CAR_CONFIG.gameMode=mode;
    try {localStorage.setItem('driving_game_mode',mode);}catch{}
    updateMode();
}
export function initUI() {
    initCustomEditor();
    initMapView();
    const select=byId('level-select'), cards=byId('level-cards');
    LevelManager.levels.forEach((level,index)=>{
        const option=document.createElement('option'); option.value=index;option.textContent=level.name;select.appendChild(option);
        const card=document.createElement('button');card.className='level-card';
        card.innerHTML=`<span class="number">0${index+1}</span><span><small>${categories[index]}</small><strong>${names[index]}</strong></span><span class="arrow">›</span>`;
        card.addEventListener('click',()=>{selectLevel(index);card.blur();}); cards.appendChild(card);
    });
    select.addEventListener('change',()=>{selectLevel(Number(select.value));select.blur();});
    for(const id of ['resetBtn','retryBtn']) byId(id).addEventListener('click',()=>{resetLevel();byId(id).blur();});
    byId('nextBtn').addEventListener('click',()=>{
        const level=LevelManager.currentLevel;
        if(level.stages){level.selectStage(level.stageIndex+1);selectLevel(4);}
        else selectLevel(LevelManager.levels.indexOf(level)+1);
    });
    const stagedLevel=LevelManager.levels[4];
    stagedLevel.stages.forEach((stage,index)=>{
        const button=document.createElement('button');button.className='secondary-btn';
        button.textContent=`05-${index+1} ${stage.name}`;
        button.addEventListener('click',()=>{stagedLevel.selectStage(index);selectLevel(4);byId('stage-dialog').close();});
        byId('stage-options').appendChild(button);
    });
    byId('stageSelectBtn').addEventListener('click',()=>{resetInput();byId('stage-dialog').showModal();});
    byId('closeStageBtn').addEventListener('click',()=>byId('stage-dialog').close());
    byId('stage-dialog').addEventListener('close',()=>{resetInput();byId('stageSelectBtn').focus();});
    for(const [id,direction] of [['idleDriveBtn',1],['idleReverseBtn',-1]]) {
        byId(id).addEventListener('click',()=>{toggleIdleGear(direction);byId(id).blur();});
    }
    for(const [id,property] of [['togglePredictionBtn','showPrediction'],['toggleMirrorsBtn','showMirrors'],['toggleFrontBlindBtn','showFrontBlind']]) {
        pressed(byId(id),car[property]);
        byId(id).addEventListener('click',()=>{car[property]=!car[property];pressed(byId(id),car[property]);byId(id).blur();});
    }
    try { const saved=localStorage.getItem('driving_game_mode'); if(['practice','real'].includes(saved)) CAR_CONFIG.gameMode=saved; } catch {}
    for(const [id,mode] of [['btn-practice','practice'],['btn-real','real']]) byId(id).addEventListener('click',()=>{
        setMode(mode);byId(id).blur();
    });
    byId('difficulty-label').addEventListener('click',()=>{
        setMode(CAR_CONFIG.gameMode==='practice'?'real':'practice');
        byId('difficulty-label').blur();
    });
    updateMode();
    byId('coursesBtn').setAttribute('aria-expanded','false');
    byId('coursesBtn').setAttribute('aria-controls','level-panel');
    byId('coursesBtn').addEventListener('click',async()=>{
        if(document.fullscreenElement)await document.exitFullscreen();
        else if(document.querySelector('.map-expanded'))byId('fullscreenBtn').click();
        setCourseDrawer(true);
    });
    byId('closeCoursesBtn').addEventListener('click',()=>setCourseDrawer(false));
    byId('course-backdrop').addEventListener('click',()=>setCourseDrawer(false));
    byId('level-panel').addEventListener('keydown',event=>{
        if(event.key==='Escape') {event.preventDefault();setCourseDrawer(false);}
        if(event.key==='Tab') {
            const controls=[...byId('level-panel').querySelectorAll('button,select')].filter(el=>!el.disabled && el.id!=='level-select');
            const first=controls[0],last=controls[controls.length-1];
            if(event.shiftKey && document.activeElement===first){event.preventDefault();last.focus();}
            else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first.focus();}
        }
    });
    byId('helpBtn').addEventListener('click',()=>{resetInput();byId('help-dialog').showModal();});
    byId('help-dialog').addEventListener('keydown',event=>{if(['w','a','s','d','q','e','t','b'].includes(event.key.toLowerCase())) event.stopPropagation();});
    byId('closeHelpBtn').addEventListener('click',()=>byId('help-dialog').close());
    byId('help-dialog').addEventListener('close',()=>byId('helpBtn').blur());
}
export function updateUI(alpha = 1) {
    updateCustomEditor();
    const steer = car.previousSteerAngle + (car.steerAngle - car.previousSteerAngle) * alpha;
    const wheelDegrees = steer / CAR_CONFIG.maxSteer * STEERING_CONFIG.wheelLockDegrees;
    byId('steering-wheel').style.transform = `rotate(${wheelDegrees}deg)`;
    byId('wheel-degrees').textContent = `${Math.abs(wheelDegrees)<0.5 ? 0 : Math.round(wheelDegrees)}°`;
    const speed=Math.abs(car.speed)*SPEED_TO_KMH_FACTOR;
    pressed(byId('idleDriveBtn'),car.idleEnabled && car.idleDirection===1);
    pressed(byId('idleReverseBtn'),car.idleEnabled && car.idleDirection===-1);
    byId('speed').textContent=speed.toFixed(1);
    byId('angle').textContent=(car.steerAngle*180/Math.PI).toFixed(1);
    byId('steer-icon').textContent=Math.abs(car.steerAngle)<0.01?'↟':car.steerAngle<0?'↶':'↷';
    byId('gear').textContent=speed<0.1?'停':car.speed<0?'R':'D';
    if(activeLevel!==LevelManager.currentLevel) {
        activeLevel=LevelManager.currentLevel;
        const index=LevelManager.levels.indexOf(activeLevel);
        byId('level-select').value=String(index);
        [...byId('level-cards').children].forEach((card,i)=>{card.classList.toggle('active',i===index);card.setAttribute('aria-current',i===index?'step':'false');});
    }
    byId('goal-rule').textContent=activeLevel?.custom?'碰到旗杆底部即可通关，无需停稳。':activeLevel?.victoryHoldDuration===0?'整车通过绿色区域即可通关。':'完整入位，停稳 0.8 秒。';
    const completed=LevelManager.completed;
    byId('completion').hidden=!completed;
    const staged=Boolean(activeLevel?.stages);
    byId('stageSelectBtn').hidden=!staged;
    if(staged){
        byId('stageSelectBtn').textContent=`选择阶段 · ${activeLevel.stageIndex+1}/4`;
        [...byId('stage-options').children].forEach((button,index)=>button.setAttribute('aria-pressed',String(index===activeLevel.stageIndex)));
    }
    byId('nextBtn').hidden=staged?activeLevel.stageIndex===activeLevel.stages.length-1:LevelManager.levels.indexOf(activeLevel)===LevelManager.levels.length-1;
    byId('nextBtn').textContent=staged?'下一阶段 →':'下一关 →';
    const showReal=CAR_CONFIG.gameMode==='real' && performance.now()<realNoticeUntil;
    const status=byId('training-status');status.hidden=completed || (LevelManager.parkedTime<=0 && !showReal);
    const text=LevelManager.parkedTime>0?'已入位，保持停稳…':showReal?'真实模式 · 压线将返回起点':'';
    if(status.textContent!==text)status.textContent=text;
    document.querySelectorAll('kbd').forEach(key=>key.classList.toggle('active',isKeyPressed(key.textContent.toLowerCase())));
}
