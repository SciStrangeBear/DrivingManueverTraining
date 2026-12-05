import { car } from './car.js';
import { CAR_CONFIG, SPEED_TO_KMH_FACTOR, STEERING_CONFIG } from './config.js';
import { LevelManager } from './level_manager.js';
import { resetInput, isKeyPressed } from './input.js';
const byId = id => document.getElementById(id);
let activeLevel = null;
const names=['基础倒车入库','窄路倒车入库','侧方位停车','狭窄路段实践'];
const categories=['基础训练','进阶训练','专项训练','综合训练'];
function selectLevel(index) {
    LevelManager.loadLevel(index);
    byId('level-panel').classList.remove('open');
    byId('coursesBtn').setAttribute('aria-expanded','false');
}
function resetLevel() { selectLevel(LevelManager.levels.indexOf(LevelManager.currentLevel)); }
function pressed(button, state) {
    button.classList.toggle('active',state);
    button.setAttribute('aria-pressed',String(state));
}
function updateMode() {
    const practice = CAR_CONFIG.gameMode==='practice';
    pressed(byId('btn-practice'),practice); pressed(byId('btn-real'),!practice);
    byId('difficulty-label').textContent=practice?'练习模式':'真实模式';
    byId('mode-description').textContent=practice?'压线提示，可继续调整':'压线后返回起点，重新练习';
}
export function initUI() {
    const select=byId('level-select'), cards=byId('level-cards');
    LevelManager.levels.forEach((level,index)=>{
        const option=document.createElement('option'); option.value=index;option.textContent=level.name;select.appendChild(option);
        const card=document.createElement('button');card.className='level-card';
        card.innerHTML=`<span class="number">0${index+1}</span><span><small>${categories[index]}</small><strong>${names[index]}</strong></span><span class="arrow">›</span>`;
        card.addEventListener('click',()=>{selectLevel(index);card.blur();}); cards.appendChild(card);
    });
    select.addEventListener('change',()=>{selectLevel(Number(select.value));select.blur();});
    for(const id of ['resetBtn','retryBtn']) byId(id).addEventListener('click',()=>{resetLevel();byId(id).blur();});
    byId('nextBtn').addEventListener('click',()=>selectLevel(LevelManager.levels.indexOf(LevelManager.currentLevel)+1));
    for(const [id,property] of [['togglePredictionBtn','showPrediction'],['toggleTrailsBtn','showTrails']]) {
        pressed(byId(id),car[property]);
        byId(id).addEventListener('click',()=>{car[property]=!car[property];pressed(byId(id),car[property]);byId(id).blur();});
    }
    try { const saved=localStorage.getItem('driving_game_mode'); if(['practice','real'].includes(saved)) CAR_CONFIG.gameMode=saved; } catch {}
    for(const [id,mode] of [['btn-practice','practice'],['btn-real','real']]) byId(id).addEventListener('click',()=>{
        CAR_CONFIG.gameMode=mode; try {localStorage.setItem('driving_game_mode',mode);}catch{} updateMode();byId(id).blur();
    });
    updateMode();
    byId('coursesBtn').setAttribute('aria-expanded','false');
    byId('coursesBtn').addEventListener('click',()=>{
        const open=byId('level-panel').classList.toggle('open');byId('coursesBtn').setAttribute('aria-expanded',String(open));byId('coursesBtn').blur();
    });
    byId('stage').addEventListener('pointerdown',()=>{byId('level-panel').classList.remove('open');byId('coursesBtn').setAttribute('aria-expanded','false');});
    byId('helpBtn').addEventListener('click',()=>{resetInput();byId('help-dialog').showModal();});
    byId('help-dialog').addEventListener('keydown',event=>{if(['w','a','s','d','q','e','t'].includes(event.key.toLowerCase())) event.stopPropagation();});
    byId('closeHelpBtn').addEventListener('click',()=>byId('help-dialog').close());
    byId('help-dialog').addEventListener('close',()=>byId('helpBtn').blur());
}
export function updateUI(alpha = 1) {
    const steer = car.previousSteerAngle + (car.steerAngle - car.previousSteerAngle) * alpha;
    const wheelDegrees = steer / CAR_CONFIG.maxSteer * STEERING_CONFIG.wheelLockDegrees;
    byId('steering-wheel').style.transform = `rotate(${wheelDegrees}deg)`;
    byId('wheel-degrees').textContent = `${Math.abs(wheelDegrees)<0.5 ? 0 : Math.round(wheelDegrees)}°`;
    const speed=Math.abs(car.speed)*SPEED_TO_KMH_FACTOR;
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
    const completed=LevelManager.completed;
    byId('completion').hidden=!completed;
    byId('nextBtn').hidden=LevelManager.levels.indexOf(activeLevel)===LevelManager.levels.length-1;
    const status=byId('training-status');status.hidden=completed || (LevelManager.parkedTime<=0 && CAR_CONFIG.gameMode!=='real');
    const text=LevelManager.parkedTime>0?'已入位，保持停稳…':CAR_CONFIG.gameMode==='real'?'真实模式 · 压线将返回起点':'';
    if(status.textContent!==text)status.textContent=text;
    document.querySelectorAll('kbd').forEach(key=>key.classList.toggle('active',isKeyPressed(key.textContent.toLowerCase())));
}
