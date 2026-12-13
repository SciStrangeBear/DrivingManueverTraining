// Render-only materials. Keep the grain anchored in world coordinates while zooming.
function surface(width, height = width) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas.getContext('2d');
}

let pavement, paint;
function makeMaterials(ctx) {
    let seed = 14057;
    const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
    const size = 768;
    const tile = surface(size);
    const image = tile.createImageData(size, size);
    const pixels = image.data;
    for (let i = 0; i < pixels.length; i += 4) {
        const aggregate = random();
        const shade = 151 + (random() + random() - 1) * 32
            + (aggregate < .036 ? -31 : aggregate > .96 ? 37 : 0);
        pixels[i] = shade + 1;
        pixels[i+1] = shade;
        pixels[i+2] = shade - 2;
        pixels[i+3] = 255;
    }
    tile.putImageData(image, 0, 0);
    // Wrap the edges of each noise layer before interpolating to avoid visible tile seams.
    for (const [n, opacity] of [[6,.09],[24,.065],[96,.07],[288,.12]]) {
        const layer = surface(n + 2);
        const noise = layer.createImageData(n + 2,n + 2);
        const values = Uint8Array.from({length:n*n}, () => 75 + random()*136);
        for (let y=0; y<n+2; y++) for (let x=0; x<n+2; x++) {
            const i = 4*(y*(n+2)+x);
            const v = values[(y%n)*n+x%n];
            noise.data[i] = noise.data[i+1] = noise.data[i+2] = v;
            noise.data[i+3] = 255;
        }
        layer.putImageData(noise,0,0);
        tile.globalAlpha = opacity;
        tile.drawImage(layer.canvas,1,1,n,n,0,0,size,size);
    }
    pavement = ctx.createPattern(tile.canvas,'repeat');
    const stripe = surface(128);
    const pigment = stripe.createImageData(128,128);
    for (let i=0; i<pigment.data.length; i+=4) {
        const tone = 251 - random()*12;
        pigment.data.set([tone+2,tone,tone-6,random()<.055 ? 120 : 252],i);
    }
    stripe.putImageData(pigment,0,0);
    paint = ctx.createPattern(stripe.canvas,'repeat');
}

export function drawPavement(ctx, view, width, height) {
    if (!pavement) makeMaterials(ctx);
    const x = -view.x/view.zoom, y = -view.y/view.zoom;
    const w = width/view.zoom, h = height/view.zoom;
    ctx.fillStyle = pavement;
    ctx.fillRect(x,y,w,h);
    const light = ctx.createLinearGradient(x,y,x+w*.65,y+h);
    light.addColorStop(0,'rgba(255,239,209,.13)');
    light.addColorStop(.6,'rgba(246,243,231,.02)');
    light.addColorStop(1,'rgba(25,36,51,.07)');
    ctx.fillStyle = light;
    ctx.fillRect(x,y,w,h);
}

export const startPaint = 'rgba(238,194,79,.41)';
export const goalPaint = 'rgba(87,181,99,.48)';
export const roadPaint = color => color === 'red' ? color : paint || '#faf8ef';

// Bake the original alpha silhouette, soft shadows and glazing once, not on every frame.
let sprite;
export function vehicleArt(image) {
    if (sprite?.source === image) return sprite;
    const body = surface(1024, 576);
    const {width:w,height:h} = body.canvas;
    body.drawImage(image,0,0,w,h);
    const shadow = surface(w,h);
    shadow.shadowBlur = 18;
    shadow.shadowColor = 'rgba(19,22,28,.8)';
    shadow.drawImage(body.canvas,0,0);
    shadow.globalCompositeOperation = 'source-in';
    shadow.fillStyle = '#17191d';
    shadow.fillRect(0,0,w,h);

    // Dark glass picks up cool sky reflections. A narrow pearl highlight follows the body.
    body.globalCompositeOperation = 'source-atop';
    const sky = body.createLinearGradient(0,h*.25,w,h*.65);
    for (const [pos,alpha] of [[0,.03],[.27,.08],[.39,.33],[.41,.19],[.53,.05],[.7,.2],[.76,.05],[1,.02]]) {
        sky.addColorStop(pos,'rgba(177,207,231,'+alpha+')');
    }
    body.fillStyle = sky;
    body.fillRect(0,0,w,h);
    const finish = body.createLinearGradient(0,h*.21,0,h*.79);
    for (const [pos,color] of [[0,'#21304150'],[.12,'#ffffff70'],[.27,'#ffffff00'],[.7,'#ffffff0a'],[.86,'#ffffff75'],[1,'#212b394a']]) {
        finish.addColorStop(pos,color);
    }
    body.fillStyle = finish;
    body.fillRect(0,0,w,h);
    sprite = {source:image,body:body.canvas,shadow:shadow.canvas};
    return sprite;
}
