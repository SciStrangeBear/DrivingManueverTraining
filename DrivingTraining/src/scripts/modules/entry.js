import { LevelManager } from './level_manager.js';
import { resetInput } from './input.js';
import { VictoryEffect } from './VictoryEffect.js';

let entered = false;
let transitioning = false;
let pendingCourse = 0;
let hasEntered = false;
const byId = id => document.getElementById(id);
const titles = ['基础倒车入库','窄路倒车入库','侧方位停车','狭窄路段实践'];
const descriptions = ['宽阔场地，熟悉转向与倒车','缩小空间，练习精准调整','沿路停车，掌握后轮走向','狭窄通道，组合运用驾驶技巧'];

export function isTrainingActive() {
    return entered && !byId('help-dialog').open;
}
function updateSelection() {
    byId('entry-selection').textContent = `0${pendingCourse+1} ${titles[pendingCourse]} / ${hasEntered ? '按自己的节奏继续' : '从这里出发'}`;
    [...byId('entry-course-list').children].forEach((button,index) => button.setAttribute('aria-pressed', String(index === pendingCourse)));
}
function enterTraining(changeCourse = false) {
    if (transitioning) return;
    transitioning = true;
    if (changeCourse) LevelManager.loadLevel(pendingCourse);
    const entry = byId('entry-screen');
    byId('training-app').hidden = false;
    // Clear held keys before input becomes available after the fade.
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
    byId('entry-start-label').textContent = '继续驾驶练习';
    updateSelection();
    byId('enterTrainingBtn').focus({preventScroll:true});
}
export function initEntry() {
    const wheel = byId('steering-wheel').cloneNode(true);
    // Reuse the existing wheel drawing with independent SVG gradient IDs.
    wheel.removeAttribute('id');
    wheel.innerHTML = wheel.innerHTML.replaceAll('wheel-leather','entry-leather').replaceAll('wheel-metal','entry-metal');
    byId('entry-wheel-art').appendChild(wheel);
    const courses=byId('entry-courses');
    LevelManager.levels.forEach((level,index) => {
        const button=document.createElement('button'); button.className='entry-course-option';
        button.innerHTML=`<span class="course-num">0${index+1}</span><span><strong>${titles[index]}</strong><small>${descriptions[index]}</small></span><span class="course-check">↗</span>`;
        button.addEventListener('click',()=>{pendingCourse=index;updateSelection();});
        byId('entry-course-list').appendChild(button);
    });
    byId('enterTrainingBtn').addEventListener('click',()=>enterTraining());
    byId('entryCoursesBtn').addEventListener('click',()=>{pendingCourse=LevelManager.levels.indexOf(LevelManager.currentLevel);updateSelection();courses.showModal();});
    byId('entryCoursesClose').addEventListener('click',()=>courses.close());
    courses.addEventListener('close',()=>{if(!transitioning){pendingCourse=LevelManager.levels.indexOf(LevelManager.currentLevel);updateSelection();}});
    byId('entryCourseStart').addEventListener('click',()=>{courses.close();enterTraining(true);});
    byId('entryHelpBtn').addEventListener('click',()=>{resetInput();byId('help-dialog').showModal();});
    byId('homeBtn').addEventListener('click',returnHome);
    // Prevent driving keys from being queued behind the entrance or modal.
    window.addEventListener('keydown',event=>{
        if (!isTrainingActive() && ['w','a','s','d','q','e','t'].includes(event.key.toLowerCase())) {
            event.preventDefault();event.stopImmediatePropagation();
        }
    },true);
    byId('entry-start-label').textContent='进入驾驶练习室';
    for(const id of ['enterTrainingBtn','entryCoursesBtn','entryHelpBtn']) byId(id).disabled=false;
    updateSelection();
}
