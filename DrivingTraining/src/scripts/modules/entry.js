import { LevelManager } from './level_manager.js?v=24';
import { resetInput } from './input.js?v=24';
import { VictoryEffect } from './VictoryEffect.js?v=24';

let entered = false;
let transitioning = false;
let pendingCourse = 0;
let hasEntered = false;
const byId = id => document.getElementById(id);
const titles = ['基础倒车入库','窄路倒车入库','侧方位停车','狭窄路段实践','科目二分项训练','自定义模式'];
const descriptions = ['宽阔场地，熟悉转向与倒车','缩小空间，练习精准调整','沿路停车，掌握后轮走向','狭窄通道，组合运用驾驶技巧','四个独立阶段：倒库、侧方、直角与 S 弯','绘制障碍物，设置起点与目标旗帜'];

export function isTrainingActive() {
    return entered && (!LevelManager.currentLevel?.custom || (LevelManager.currentLevel.running && !LevelManager.completed)) && !byId('stage-dialog').open && !byId('help-dialog').open && !byId('level-panel').classList.contains('open');
}
function updateSelection() {
    byId('entry-selection').textContent = `已选择：${titles[pendingCourse]}`;
    byId('entry-start-label').textContent = hasEntered && pendingCourse === LevelManager.levels.indexOf(LevelManager.currentLevel) ? '继续训练' : '开始训练';
    [...byId('entry-course-list').children].forEach((button,index) => button.setAttribute('aria-pressed', String(index === pendingCourse)));
}
function enterTraining(changeCourse = false) {
    if (transitioning) return;
    transitioning = true;
    if (changeCourse) LevelManager.loadLevel(pendingCourse);
    const entry = byId('entry-screen');
    byId('training-app').hidden = false;
    // Clear held keys before input becomes available after the slide.
    resetInput();
    entry.inert = true;
    entry.classList.add('is-leaving');
    const finish = () => {
        if (!transitioning) return;
        transitioning = false; entered = true; hasEntered = true;
        entry.hidden = true;
        byId('training-app').inert = false;
        document.body.classList.remove('at-entry');
        resetInput();
        const stage = byId('stage'); stage.tabIndex = -1; stage.focus({preventScroll:true});
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) finish();
    else window.setTimeout(finish, 420);
}
function returnHome() {
    if (transitioning) return;
    entered = false;
    resetInput();
    VictoryEffect.cleanup();
    pendingCourse = LevelManager.levels.indexOf(LevelManager.currentLevel);
    byId('training-app').inert = true;
    byId('training-app').hidden = true;
    const entry=byId('entry-screen'); entry.hidden = false; entry.inert = false; entry.classList.remove('is-leaving');
    document.body.classList.add('at-entry');
    byId('entry-start-label').textContent = '继续训练';
    updateSelection();
    byId('enterTrainingBtn').focus({preventScroll:true});
}
export function initEntry() {
    LevelManager.levels.forEach((level,index) => {
        const button=document.createElement('button'); button.className='entry-course-option';
        button.innerHTML=`<span class="course-num">0${index+1}</span><span><strong>${titles[index]}</strong><small>${descriptions[index]}</small></span><span class="course-check">→</span>`;
        button.addEventListener('click',()=>{pendingCourse=index;updateSelection();});
        byId('entry-course-list').appendChild(button);
    });
    byId('enterTrainingBtn').addEventListener('click',()=>enterTraining(pendingCourse !== LevelManager.levels.indexOf(LevelManager.currentLevel)));
    byId('entryHelpBtn').addEventListener('click',()=>{resetInput();byId('help-dialog').showModal();});
    byId('homeBtn').addEventListener('click',returnHome);
    byId('entryHomeBtn').addEventListener('click',()=>{returnHome();byId('entry-screen').scrollTop=0;});
    // Prevent driving keys from being queued behind the entrance or modal.
    window.addEventListener('keydown',event=>{
        if (!isTrainingActive() && ['w','a','s','d','q','e','t','b'].includes(event.key.toLowerCase())) {
            event.preventDefault();event.stopImmediatePropagation();
        }
    },true);
    byId('entry-start-label').textContent='开始训练';
    for(const id of ['enterTrainingBtn','entryHelpBtn']) byId(id).disabled=false;
    updateSelection();
}
