import * as Don from '../src/don.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, respawnTime } from '../src/game.js';
import { CHAMPIONS, RULES, championBaseSpeed } from '../src/data.js';
import { mentalWhip } from '../src/skills.js';
import { ultGrowth } from '../src/v06-champions.js';
import { skillTargeting } from '../src/targeting.js';
const close=(a,b,t=1e-5)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);
const run=(g,s)=>{for(let i=0;i<Math.ceil(s*60);i++)g.step(1/60);};
function quiet(key){const g=new Game(key);for(const fn of ['aiChampion','aiMinion','aiStructure','aiNeutral'])g[fn]=()=>{};const p=g.player,t=g.champions(1).find(c=>c.key==='faust')||g.makeChampion('faust',1,8);Object.assign(p,{x:40,y:7});Object.assign(t,{armor:0,x:44,y:7,hp:10000,maxHp:10000});g.units=[p,t];g.minionQueue=[];return {g,p,t};}
function enemy(g,x=44,y=7){const t=g.makeChampion('faust',1,8);Object.assign(t,{armor:0,x,y,hp:10000,maxHp:10000});return t;}

test('Don charged thrust covers a side-edge target and reports half width 1.05',()=>{
 const {g,p,t}=quiet('don');Object.assign(t,{x:40+2*Math.cos(.7),y:7+2*Math.sin(.7)});g.cast(p,'q',{x:45,y:7});Don.release(g,p,{x:45,y:7});assert.ok(t.hp<10000);assert.equal(skillTargeting(g,p,'q').radius,1.05);
});
test('Meursault two-hit basic, auxiliary refill and temporary ultimate armor affect actual combat',()=>{
 const {g,p,t}=quiet('meursault');t.x=41;assert.equal(g.ammoCap(p),3);g.attack(p,t);close(10000-t.hp,120*.9);run(g,.1);close(10000-t.hp,240*.9);p.ammo=0;g.cast(p,'a',p);assert.equal(p.ammo,1);g.cast(p,'r',t);close(g.armor(p),65);run(g,3.05);close(g.armor(p),50);
});
test('Gubo normal shot pierces all three enemies',()=>{
 const {g,p,t}=quiet('gubo'),b=enemy(g,46),c=enemy(g,48);g.attack(p,t);run(g,.8);assert.ok(t.hp<10000);assert.ok(b.hp<10000);assert.ok(c.hp<10000);
});
test('Gubo allied execution has a long uncapped cone, halves respawn and grants return haste',()=>{
 const {g,p,t}=quiet('gubo');t.x=48;const a=g.makeChampion('yi',0,9);Object.assign(a,{x:41,y:7,maxHp:1000,hp:200,lastDamageAt:20});const near=enemy(g,43),back=enemy(g,38),b=enemy(g,49);g.time=20;
 g.attack(p,a);run(g,.05);assert.equal(a.alive,false);close(a.respawnAt-g.time,respawnTime(20,1)*.5-.05,.04);g.projectiles=[];run(g,.91);const blast=5*(75+.04*10000);close(10000-t.hp,blast);close(10000-near.hp,blast);close(back.hp,10000);close(10000-b.hp,blast);g.time=a.respawnAt;g.step(.001);assert.ok(a.alive);assert.ok(g.buff(a,'executedHaste'));close(g.speed(a)/championBaseSpeed(a.key),1.4);
});
test('Gubo shot and ultimate respect the inclusive live ally health threshold and its temporary increase',()=>{
 const {g,p}=quiet('gubo'),a=g.makeChampion('faust',0,8);Object.assign(a,{x:42,y:7,maxHp:1000,hp:211});close(g.deal(p,a,1,{fixed:true,allowFriendly:true}),0);a.hp=210;close(g.deal(p,a,1,{fixed:true,allowFriendly:true}),1);a.hp=350;g.cast(p,'a',p);close(g.deal(p,a,1,{fixed:true,allowFriendly:true}),1);a.hp=351;close(g.deal(p,a,1,{fixed:true,allowFriendly:true}),0);
});
test('Gubo ultimate aims without damage and hits when its fast projectile arrives',()=>{
 const {g,p,t}=quiet('gubo');t.x=50;assert.ok(g.cast(p,'r',t));assert.equal(p.state.guboAim.target,t);close(t.hp,10000);run(g,1.1);close(t.hp,10000);run(g,.12);assert.equal(t.hp,10000);assert.equal(g.projectiles.length,1);run(g,.08);assert.equal(g.projectiles.length,0);assert.ok(g.effects.some(f=>f.type==='guboLaser'));assert.ok(t.hp<10000);assert.equal(p.state.guboAim,undefined);
});
test('Gubo ultimate ally kill does not duplicate the passive blast',()=>{
 const {g,p,t}=quiet('gubo'),a=g.makeChampion('yi',0,8);Object.assign(a,{x:42,y:7,hp:200,maxHp:1000,lastDamageAt:0});t.x=48;assert.ok(g.cast(p,'r',a));run(g,2.3);assert.equal(a.alive,false);close(10000-t.hp,5*(100+.06*t.maxHp));
});
test('Gahwan converts five gaze stacks and ultimate applies contempt without allowing new gaze',()=>{
 const {g,p,t}=quiet('gahwan');t.x=48;for(let i=0;i<4;i++)g.deal(p,t,1);assert.equal(t.state.gaze[p.id].n,4);g.deal(p,t,1);assert.deepEqual(t.state.gaze,{});assert.ok(t.state.contempt[p.id]>g.time);g.deal(p,t,1);assert.deepEqual(t.state.gaze,{});g.cast(p,'r',t);run(g,1.8);assert.ok(t.state.contempt[p.id]>g.time+2.6);assert.deepEqual(t.state.gaze,{});
});
test('Gahwan close knockback cooldown is independent per champion and does not remove close extra damage',()=>{
 const {g,p,t}=quiet('gahwan'),b=enemy(g,42,7.4);t.x=42;g.attack(p,t);close(t.motion.total,2.5);close(b.motion.total,2.5);delete t.motion;delete b.motion;p.attackCd=0;const hp=t.hp;g.attack(p,t);assert.equal(t.motion,undefined);assert.ok(t.hp<hp);g.time=2.01;p.attackCd=0;p.ammo=1;g.attack(p,t);close(t.motion.total,2.5);
});
test('Nelly mark does fixed 4.5 percent max HP and basic and ultimate triggers both refund Q charge time',()=>{
 for(const ult of [false,true]){const {g,p,t}=quiet('nelly');t.x=41;p.state.knifeCharges=0;p.state.knifeReady=10;p.qCd=10;g.attack(p,t);const hp=t.hp;if(ult)g.cast(p,'r',t);else{p.attackCd=0;g.attack(p,t);}assert.ok(hp-t.hp>=450);close(p.state.knifeReady,5);}
});
test('Nelly knives pierce multiple enemies and refill no more than once per throw; R restores two ammo',()=>{
 const {g,p,t}=quiet('nelly'),b=enemy(g,46);t.state.nellyMarks={[p.id]:{active:true,until:5,hold:0}};b.state.nellyMarks={[p.id]:{active:true,until:5,hold:0}};g.cast(p,'q',t);run(g,.5);assert.ok(t.hp<10000&&b.hp<10000);assert.ok(p.state.knifeReady>2.5&&p.state.knifeReady<2.7);p.ammo=0;t.x=43;g.cast(p,'r',t);assert.equal(p.ammo,2);
});
test('Myo kill refill, one-ammo Q and 4.5-second expanded magazine clamp correctly at expiry',()=>{
 const {g,p,t}=quiet('myo');assert.equal(g.ammoCap(p),4);p.ammo=0;g.kill(t,p);assert.equal(p.ammo,2);g.cast(p,'q',{x:45,y:7});assert.equal(p.ammo,1);g.cast(p,'r',p);assert.equal(p.ammo,2);assert.equal(g.ammoCap(p),6);close(p.buffs.rabbitFrenzy,4.5);p.ammo=6;g.time=5.99;g.step(.02);assert.equal(g.ammoCap(p),4);assert.equal(p.ammo,4);
});
test('Rudolph consumes ten SP per second and caps the new damage debuff at three stacks',()=>{
 const {g,p,t}=quiet('rudolph');g.attack(p,t);close(p.ammo,100-10*.3);const ammo=t.ammo;t.qCd=4;t.rCd=10;for(let i=0;i<20;i++){g.time+=.1;mentalWhip(g,p,t);}assert.equal(t.state.mentalWhip[p.id].stage,3);close(g.stat(t,'slow'),0);assert.equal(t.ammo,ammo);close(t.qCd,4);close(t.rCd,10);
});
test('Rudolph cooldown reversal also delays ready charged skills and running charge regeneration',()=>{
 for(const key of ['nelly','dongrang']){const {g,p}=quiet(key);const s=p.state,field=key==='nelly'?'knifeReady':'treeReady',charges=key==='nelly'?'knifeCharges':'treeCharges';s[field]=g.time+3;s[charges]=1;g.rewindCooldowns(p,1.5);g.step(.01);assert.ok(p.qCd>1.4);close(s[field],4.5);assert.equal(g.cast(p,'q',{x:42,y:7}),false);run(g,1.6);assert.ok(g.cast(p,'q',{x:42,y:7}));}
});
test('Dongbaek ultimate delivers four 105-damage pulses, gives only a timed reload buff and no bonus basic stacks',()=>{
 const {g,p,t}=quiet('dongbaek');const gap=g.reloadInterval(p);g.cast(p,'r',t);close(10000-t.hp,105*.9);run(g,.76);close(10000-t.hp,420*.9);assert.ok(!p.channelUntil);assert.equal(g.pending.length,0);assert.equal(p.state.fragranceStacks,undefined);assert.ok(g.reloadInterval(p)<gap);run(g,3.05);close(g.reloadInterval(p),gap);
});
test('Dongrang converts bonus power into health and armor, never damage or incoming healing',()=>{
 const {g,p,t}=quiet('dongrang');close(p.maxHp,3000);close(g.armor(p),20);p.hp-=100;close(g.heal(null,p,50,false),50);p.upgrades.power=3;g.refreshEquipment(p);close(g.armor(p),20*1.02);close(p.maxHp,3000*1.06);p.hp-=100;close(g.heal(null,p,50,false),50);t.x=41;g.attack(p,t);close(10000-t.hp,260);
});
test('Dongrang passive power purchases apply health immediately and augment removal refreshes converted stats',()=>{
 const {g,p}=quiet('dongrang');p.alive=false;p.hp=0;p.gold=10000;const hp=p.maxHp;assert.ok(g.buy(p,'power'));assert.ok(p.maxHp>hp);close(p.hp,0);p.upgrades.power=3;const before=g.maxHp(p);assert.ok(g.buyAugment(p,'power15'));assert.ok(p.maxHp>before);assert.ok(g.sellAugment(p,'power15'));close(p.maxHp,before);
});
test('natural healing is excluded while direct healing advances 1500-point Dongrang growth',()=>{
 const {g,p}=quiet('dongrang');p.hp-=3000;g.step(.1);assert.ok(p.naturalHealing);close(p.totalHealingReceived,0);g.heal(p,p,1500,false);assert.equal(ultGrowth(p).damage,205);g.heal(null,p,800,false,{natural:true});assert.equal(ultGrowth(p).damage,205);
});

test('each desire tree converts at 350 actual damage, heals one for one, stops attacking and lasts ten more seconds',()=>{
 const {g,p,t}=quiet('dongrang');p.hp-=1000;p.lastAttackAt=0;g.cast(p,'q',t);run(g,2.6);const z=g.zones[0];assert.equal(z.dealt,175);close(p.totalHealingReceived,175);run(g,2.5);assert.ok(z.golden);close(z.dealt,350);close(z.until-g.time,9.9,.08);const hp=t.hp;run(g,1);close(t.hp,hp);g.time=z.until+.01;g.updateDelayed(0);assert.equal(g.zones.length,0);
});
test('basic harvest only consumes golden trees hit in the attack direction and heals seven percent each',()=>{
 const {g,p}=quiet('dongrang');p.hp-=1500;const make=(x,golden)=>({kind:'desireTree',source:p,x,y:7,r:2.5,until:10,golden,nextTick:100});g.zones=[make(41,true),make(39,true),make(41.5,false)];const hp=p.hp;g.attack(p,{x:45,y:7});assert.equal(g.zones.length,2);close(p.hp-hp,p.maxHp*.07);
});
test('Dongrang ultimate travels four units at visible speed and preserves its trees',()=>{
 const {g,p,t}=quiet('dongrang');t.x=60;p.hp-=2000;p.lastDamageAt=100;g.zones=[{kind:'desireTree',source:p,x:44,y:7,until:10,nextTick:100},{kind:'desireTree',source:p,x:43,y:7,until:10,nextTick:100,golden:true}];const hp=p.hp;assert.ok(skillTargeting(g,p,'r').confirm);g.cast(p,'r',{x:60,y:7});close(p.x,40);run(g,.1);assert.ok(p.x>40&&p.x<44);run(g,1);close(p.x,48.5);assert.equal(g.zones.length,2);close(p.hp,hp);
});

test('Ishmael weakens enemies only with her tactical for two seconds',()=>{
 const {g,p,t}=quiet('ishmael');t.x=41;for(let i=0;i<3;i++){p.attackCd=0;g.attack(p,t);}close(g.powerWeak(t),0);g.cast(p,'q',t);close(g.powerWeak(t),.3);g.time=1.999;close(g.powerWeak(t),.3);g.time=2;close(g.powerWeak(t),0);g.kill(t,p);close(g.powerWeak(t),0);
});
test('Ishmael survival shield is 25 percent and shock hits farther enemies, reducing R by five per champion',()=>{
 const {g,p,t}=quiet('ishmael');p.hp=p.maxHp*.29;g.deal(t,p,1,{fixed:true});close(g.shield(p),p.maxHp*.25);p.shields=[];g.cast(p,'a',p);p.rCd=25;const b=enemy(g,40,11);g.cast(p,'a',p);assert.ok(t.hp<10000&&b.hp<10000);close(p.rCd,25-10);
});
test('Ishmael wider harpoon pulls even a distant champion all the way in front with no teleport',()=>{
 const {g,p,t}=quiet('ishmael');t.x=54;g.cast(p,'r',t);close(p.rCd,25);assert.equal(g.projectiles.length,0);run(g,.25);close(g.projectiles[0].width,.585);run(g,.43);close(t.x,54);run(g,.08);assert.ok(t.motion);assert.ok(t.x>50&&t.x<54);run(g,2.5);close(t.x,p.x+p.radius+t.radius+.15);
});
test('Rodya three-head jackpot doubles only the heads bonuses',()=>{
 const {g,p}=quiet('rodya');g.random=()=>.1;p.ammo=0;p.rCd=30;g.cast(p,'a',p);assert.ok(p.state.jackpot);assert.equal(p.state.coinHeads,3);assert.equal(p.state.coinTails,0);assert.equal(p.ammo,0);assert.ok(!g.buff(p,'coinSpeed'));close(p.rCd,18);close(p.aCd,12);close(g.extraRate(p),.48);
});
test('Rodya ultimate creates ice on a miss at max range; its dot and reload debuff apply only to enemy champions',()=>{
 const {g,p,t}=quiet('rodya');t.y=15;g.cast(p,'r',{x:50,y:7});run(g,1);assert.equal(g.zones.length,1);const z=g.zones[0];close(z.x,48);Object.assign(t,{x:48,y:7});const n=g.entity({kind:'neutral',team:2,x:48,y:7,maxHp:1000});const hp=t.hp;z.nextTick=g.time;g.updateDelayed(0);assert.ok(t.hp<hp);close(g.stat(t,'reloadWeak'),.5);close(n.hp,1000);const after=t.hp;g.time+=.5;g.updateDelayed(0);close(after-t.hp,50*RULES.power[CHAMPIONS.rodya.power]*.9);g.zones=[];g.time+=.81;close(g.stat(t,'reloadWeak'),0);
});

test('Ishmael pull follows the moving caster instead of ending at her previous location',()=>{
 const {g,p,t}=quiet('ishmael');t.x=50;g.cast(p,'r',t);run(g,.6);assert.ok(t.motion);p.x=42;run(g,2);close(t.x,p.x+p.radius+t.radius+.15);
});

test('a lethal Ishmael basic cannot reapply a permanent debuff after death cleanup',()=>{
 const {g,p,t}=quiet('ishmael');t.x=41;t.hp=1;g.attack(p,t);assert.equal(t.alive,false);close(g.powerWeak(t),0);
});
