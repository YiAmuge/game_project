import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {CHAMPIONS} from '../src/data.js';
import {FRAMES} from '../src/art.js';
import {PARTS} from '../src/champion-parts.js';
import {bodyFrame, partPose, sampleGait} from '../src/champion-motion.js';

const views=['front','back'];
const forms=[...Object.keys(CHAMPIONS),'ahabGasBody','bloodfiend','soraEgo',
  'queequegUlt','yanDistorted','buffet','jamilaTrooper'];

test('front and rear atlas regions cover every playable form and trooper',async()=>{
  assert.deepEqual(Object.keys(PARTS).sort(),[...forms].sort());
  for(const view of views){
    const webp=await readFile(new URL('../src/assets/champion-'+view+'.webp',import.meta.url));
    assert.equal(webp.toString('ascii',8,16),'WEBPVP8X');
    const width=1+webp.readUIntLE(24,3),height=1+webp.readUIntLE(27,3);
    const regions=[];
    for(const key of forms){
      const rig=PARTS[key][view];
      assert.ok(Math.abs(rig.base[1]-FRAMES[key].h*FRAMES[key].foot[1])<=5,key);
      const names=key==='yanDistorted'?['head','body']:['head','body','right','left'];
      for(const name of names){
        const [x,y,w,h]=rig[name];
        assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height,key);
        for(const r of regions)assert.ok(x>=r.x+r.w||y>=r.y+r.h||x+w<=r.x||y+h<=r.y,key);
        regions.push({x,y,w,h});
        for(let i=0;i<16;i++)assert.ok(partPose(key,view,i,name).every(Number.isFinite),key);
      }
    }
  }
});

test('backpedaling reverses the same distance-based cycle and keeps the foreground leg',()=>{
  const sample={form:'meursault',angle:0,x:0,y:0,time:0};
  let last=sampleGait(null,sample);
  const start=last.phase;
  const forward=[];
  for(let i=1;i<=16;i++){
    last=sampleGait(last,{...sample,x:i*1.85/16,time:i/30});
    forward.push(last.phase);
  }
  for(let i=15;i>=0;i--){
    last=sampleGait(last,{...sample,x:i*1.85/16,time:(32-i)/30});
    assert.ok(Math.abs(last.phase-(forward[i-1]??start))<1e-6);
  }
  for(const view of views)for(const key of forms){
    if(key==='yanDistorted')continue;
    for(const name of ['right','left'])assert.notDeepEqual(partPose(key,view,0,name),partPose(key,view,8,name));
  }
});

test('idle, teleport, dash, stale snapshot and form change hold still while aiming still turns',()=>{
  const input={form:'sora',angle:0,x:2,y:4,time:0};
  const first=sampleGait(null,input);
  const second=sampleGait(first,{...input,x:2.1,time:.05,angle:-.6});
  assert.equal(second.view,'back');
  assert.ok(second.frame>=0);
  for(const change of [{x:2.1},{x:8},{blocked:true},{time:.6},{form:'soraEgo'}]){
    assert.equal(sampleGait(second,{...input,time:.1,...change}).frame,-1);
  }
  assert.equal(sampleGait(first,{...input,time:.05,mobileY:-.8,y:3.9}).view,'back');
  assert.equal(sampleGait(second,{...input,time:.1,angle:Math.PI}).view,'front');
  const fallback=bodyFrame(null,null,'sora',FRAMES.sora,{},2.1);
  assert.equal(fallback.f,FRAMES.sora);
  assert.equal(fallback.h,2.1);
});

test('robes move only the shoes, Sora keeps her tail with the body, distorted Yan floats',()=>{
  for(const view of views){
    for(const key of ['kim','nelly','ppui']){
      const rig=PARTS[key][view];
      assert.equal(rig.mode,'feet');
      assert.ok(Math.max(rig.left[3],rig.right[3])<FRAMES[key].h*.2);
    }
    const sora=PARTS.soraEgo[view];
    assert.ok(sora.body[5]+sora.body[3]>sora.left[5]);
    for(let i=0;i<16;i++)assert.deepEqual(partPose('soraEgo',view,i,'head'),partPose('soraEgo',view,i,'body'));
    const yan=PARTS.yanDistorted[view];
    assert.equal(yan.mode,'float');
    assert.equal(yan.left,undefined);
    assert.equal(yan.right,undefined);
    const input={form:'yanDistorted',angle:view==='back'?-1:1,time:0,x:0,y:0};
    const next=sampleGait(sampleGait(null,input),{...input,time:.04,x:.15});
    assert.equal(next.view,view);
    assert.equal(next.frame,-1);
  }
});
