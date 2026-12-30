import { PARTS, MEURSAULT_STEPS } from './champion-parts.js';
import { basicStance } from './champion-pose.js';

const CYCLE = 16;
const CACHE_PIXELS = 5000000;
const DISTANCE = 1.85;
const wrap = n => (n % CYCLE + CYCLE) % CYCLE;
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));

// Animation belongs to the renderer. In particular it must not change aim, simulation
// positions or fields sent over the network. Keep the same phase on direction changes.
export function sampleGait(previous, {x, y, time, angle, mobileY, form, blocked}) {
  const last = previous?.form === form && previous.time <= time ? previous : null;
  const sy = mobileY ?? Math.sin(angle);
  const rear = sy < -.12 || (sy < -.045 && !!last?.rear);
  const view = rear ? 'back' : 'front';
  const phase = last?.phase ?? CYCLE / 4;
  const state = {x, y, time, rear, view, phase, form, frame:-1};
  if (!last || blocked || PARTS[form]?.[view].mode === 'float') return state;
  const dt = time - last.time;
  if (!dt) return {...state, frame:last.frame};
  const dx = x - last.x, dy = y - last.y, length = Math.hypot(dx,dy);
  // Discard teleports, returning from fog of war and long gaps between snapshots.
  if (dt > .3 || length < 1e-5 || length > Math.max(.6, dt*13)) return state;
  const dot = dx*Math.cos(angle) + dy*sy;
  const sign = mobileY != null || dot >= -length*.05 ? 1 : -1;
  state.phase = wrap(phase + sign*length*CYCLE/DISTANCE);
  state.frame = Math.floor(state.phase);
  return state;
}

// The short portions below a robe translate further than they rotate. A full leg
// swings about its hip. Sole samples keep the planted shoe on the floor as it tilts.
function legTransform(piece, frame, near, feetOnly) {
  const t = wrap(frame + (near ? 0 : 8)) / CYCLE;
  const stride = t <= .5 ? 1-4*t : -Math.cos((t-.5)*Math.PI*2);
  const lift = t <= .5 ? 0 : Math.sin((t-.5)*Math.PI*2)**1.5;
  const length = piece[3]-piece[7];
  const reach = feetOnly ? clamp(length*.38, 10, 20) : clamp(length*.26, 18, 32);
  const swing = -stride*(feetOnly ? clamp(length*.00265,.105,.213) : .213);
  const contact = piece[9] + ((swing < 0 ? piece[8] : piece[10])-piece[9])*Math.abs(swing)/.28;
  return [
    stride*reach + length*Math.sin(swing),
    -contact - lift*Math.min(17,length*.24),
    swing
  ];
}

export function partPose(key, view, frame, part) {
  const rig = PARTS[key][view];
  if (frame < 0 || rig.mode === 'float') return [0,0,0];
  if (key === 'meursault') {
    const [x,y,degrees] = MEURSAULT_STEPS[view][frame][part];
    return [x,y,degrees*Math.PI/180];
  }
  if (part === 'body' || part === 'head') {
    const bounce = Math.sin(frame*Math.PI/8)**2;
    return [0, -bounce*(rig.mode === 'feet' ? 1.7 : 3), 0];
  }
  return legTransform(rig[part],frame,part === 'right',rig.mode === 'feet');
}

export function paintParts(c, atlas, key, view, frame) {
  const rig = PARTS[key][view];
  for (const name of ['left','right','body','head']) {
    const p = rig[name];
    if (!p) continue;
    const [sx,sy,w,h,x,y,px=0,py=0] = p;
    const [dx,dy,angle] = partPose(key,view,frame,name);
    c.save();
    c.translate(x+px+dx,y+py+dy);
    if (angle) c.rotate(angle);
    c.drawImage(atlas,sx,sy,w,h,-px,-py,w,h);
    if (name === 'left' && frame >= 0) {
      c.globalCompositeOperation='source-atop';
      c.fillStyle='rgba(10,12,22,.23)';
      c.fillRect(-px,-py,w,h);
    }
    c.restore();
  }
}

function loadParts(side) {
  const asset = document.getElementById('champion-'+side+'-data');
  const image = new Image();
  image.src = asset ? JSON.parse(asset.textContent) : './src/assets/champion-'+side+'.webp';
  return image;
}

// Share immutable poses between duplicate champions. The same canvas also serves
// as the mask for hit flashes and buffs. Evict by pixel count on smaller devices.
export class ChampionMotion {
  constructor() {
    this.sheets = {front:loadParts('front'), back:loadParts('back')};
    this.tracks = new WeakMap();
    this.poses = new Map();
    this.pixels = 0;
  }
  sample(game, actor, key, angle) {
    if (!PARTS[key] || actor.previewStance) return null;
    const stance = basicStance(game,actor);
    const input = actor !== game.player && actor.networkControl || game.input;
    const state = sampleGait(this.tracks.get(actor), {
      x:actor.x, y:actor.y, time:game.time, angle, form:key,
      mobileY:stance ? input.y : undefined,
      blocked:!!actor.motion || !actor.alive || !!actor.recall
    });
    this.tracks.set(actor,state);
    return state;
  }
  pose(key, view, frame, height) {
    const sheet = this.sheets[view], rig = PARTS[key]?.[view];
    if (!rig || !sheet.naturalWidth) return null;
    const id = key+'/'+view+'/'+frame;
    const hit = this.poses.get(id);
    if (hit) {
      this.poses.delete(id);
      this.poses.set(id,hit);
      return hit;
    }
    const [ax,ay] = rig.base;
    const layers = [rig.head,rig.body,rig.left,rig.right].filter(Boolean);
    const x = Math.min(-ax,...layers.map(p=>p[4]))-44;
    const right = Math.max(...layers.map(p=>p[4]+p[2]))+44;
    const y = Math.min(-ay,...layers.map(p=>p[5]))-8;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil((right-x)/2);
    canvas.height = Math.ceil((Math.max(height-ay,0)+12-y)/2);
    const c = canvas.getContext('2d');
    c.scale(.5,.5);
    c.translate(-x,-y);
    paintParts(c,sheet,key,view,frame);
    const f = {x:0,y:0,w:canvas.width,h:canvas.height,rear:view==='back'};
    const pose = {atlas:canvas, f, x, y, pixels:f.w*f.h};
    this.poses.set(id,pose);
    this.pixels += pose.pixels;
    while (this.pixels > CACHE_PIXELS) {
      const first = this.poses.keys().next().value;
      this.pixels -= this.poses.get(first).pixels;
      this.poses.delete(first);
    }
    return pose;
  }
}

// Both the live body and its dash afterimages use the same ground anchor.
export function bodyFrame(motion, step, key, source, atlas, height) {
  const pose = step && motion?.pose(key,step.view,step.frame,source.h);
  const px = height/source.h, w = source.w*px;
  const left = -w*(source.foot?.[0]??.5), top = -height*(source.foot?.[1]??1);
  if (!pose) return {atlas,f:source,left,top,w,h:height};
  const {f,x,y} = pose;
  const [dx,dy] = partPose(key,step.view,step.frame,'head');
  const face = {left:left+dx*px,top:top+dy*px,w,h:height};
  return {atlas:pose.atlas,f,left:x*px,top:y*px,w:f.w*2*px,h:f.h*2*px,face};
}
