const keys = {};
const keyTimes = {};
const pointers = new Map();
const keyboard = new Set();
const presses = new Set();
const holdIds = {};
let holdSequence = 0;
let initialized = false;
function sync(key) {
    const down = keyboard.has(key) || [...pointers.values()].includes(key);
    if (down && !keys[key]) { keyTimes[key] = performance.now(); presses.add(key); holdIds[key]=++holdSequence; }
    keys[key] = down;
    document.querySelectorAll(`[data-key="${key}"]`).forEach(btn => btn.classList.toggle('active',down));
}
export function resetInput() {
    keyboard.clear(); pointers.clear(); presses.clear();
    for (const key of Object.keys(keys)) { keys[key]=false; keyTimes[key]=0; }
    document.querySelectorAll('.control-btn').forEach(btn=>btn.classList.remove('active'));
}
export function initInput() {
    if (initialized) return;
    initialized = true;
    window.addEventListener('keydown', e => {
        if (e.target?.matches?.('input,textarea,select,[contenteditable="true"]')) return;
        const key=e.key.toLowerCase();
        if (!'wasdqetb'.includes(key) || key.length!==1) return;
        e.preventDefault(); keyboard.add(key); sync(key);
    });
    window.addEventListener('keyup', e => { const key=e.key.toLowerCase(); keyboard.delete(key); sync(key); });
    window.addEventListener('blur', resetInput);
    document.addEventListener('visibilitychange', () => { if(document.hidden) resetInput(); });
    document.querySelectorAll('.control-btn').forEach(btn => {
        btn.style.touchAction='none';
        // Suppress browser selection/long-press menus without changing pointer capture.
        for (const event of ['selectstart','contextmenu','dragstart']) {
            btn.addEventListener(event, e => e.preventDefault());
        }
        btn.addEventListener('pointerdown', e => {
            e.preventDefault(); btn.setPointerCapture(e.pointerId);
            pointers.set(e.pointerId,btn.dataset.key); sync(btn.dataset.key);
        });
        const release=e=>{const key=pointers.get(e.pointerId); pointers.delete(e.pointerId); if(key) sync(key);};
        for(const event of ['pointerup','pointercancel','lostpointercapture']) btn.addEventListener(event,release);
    });
}
export function isKeyPressed(key) { return !!keys[key]; }
export function getKeyHoldId(key) { return keys[key] ? holdIds[key] : 0; }
export function getKeyFactor(key) {
    return keys[key] ? Math.min(Math.max((performance.now()-keyTimes[key])/800,0),1) : 0;
}

// Preserve short taps between physics ticks. Held keys do not restart actions.
export function consumeKeyPress(key) {
    return presses.delete(key);
}
