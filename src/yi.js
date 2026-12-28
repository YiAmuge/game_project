import{distance}from'./geometry.js';
export const YI={qDuration:3,qStartRadius:3.2,qRadius:5.6,qFinal:140,rRadius:5.5,rDamage:200,rShield:.20};
export function updateZone(g,z){
 z.createdAt??=z.until-YI.qDuration;z.r=YI.qStartRadius+(YI.qRadius-YI.qStartRadius)*Math.min(1,Math.max(0,(g.time-z.createdAt)/YI.qDuration));
 const targets=g.units.filter(t=>g.hostile(z.source,t)&&distance(z,t)<=z.r+t.radius&&g.clearLine(z,t));
 if(g.time+1e-8>=z.until){
  if(!z.finished){z.finished=true;for(const t of targets){if(t.kind==='champion')gain(z.source);g.deal(z.source,t,YI.qFinal,{damageKind:'skill',sound:{slot:'q',phase:'yi-zone-final'}});if(!g.debuffImmune(t))g.changeAmmo(t,-1);}g.effects.push({type:'burst',source:z.source.id,theme:'yi',x:z.x,y:z.y,r:YI.qRadius,life:.45,maxLife:.45});}
  return;
 }
 const control=g.time+1e-8>=(z.nextControl??0);
 for(const t of targets){
  if(control&&t.kind==='champion'){g.status(t,'silence',1,.25,z.source);g.status(t,'reloadWeak',.1,.25,z.source);}
  if(g.time+1e-8>=z.nextTick){if(t.kind==='champion'&&z.nextTick<=z.createdAt+.50001)gain(z.source);g.deal(z.source,t,45,{sound:{slot:'q',phase:'yi-zone-hit'}});z.hitIds??=new Set();z.slowStacks??={};if(t.kind==='champion'){if(!z.hitIds.has(t.id)){z.hitIds.add(t.id);g.changeAmmo(t,-1);}}}
 }
 if(control)z.nextControl=g.time+.1;if(g.time+1e-8>=z.nextTick)z.nextTick+=.5;
}

export function gain(e){e.state.fragments=Math.min(5,(e.state.fragments||0)+1);}
export function shardHit(g,e,t){
 if(e.state.fragments)g.status(t,'slow',.03*e.state.fragments,1.5,e);
 if(t.kind!=='champion')return;
 e.state.shardHits=((e.state.shardHits||0)+1)%12;
 if(e.state.shardHits===0)gain(e);
}
