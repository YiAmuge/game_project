import {CHAMPION_TEXT} from './champion-text.js';
export const MAXIM={health:2900,armor:30,speed:4,ammo:3,reload:.9,interval:.7,range:2.5,nearRange:2.5,dashDamage:180,dashRange:5,swingDamage:200,dashSpeed:18,passiveDistance:7.5,passiveCooldown:5,shield:.025,shieldCap:.15,shieldDuration:10,rRefund:5,qCooldown:11,qDuration:7,qStartup:.05,qStep:.1,qSpeedStep:.15,qSpeedCap:1.5,qRadius:2.8,qDamage:120,qDistance:5,qBonus:70,qBonusCap:420,qStunAfter:2,qStun:2.5,qBaseStun:1,rCooldown:70,rWindup:1,rRange:12,rAngle:150*Math.PI/180,rDamage:750,rStun:2,rArmorDown:.2};
export const MAXIM_DATA={id:40,name:'막심',tag:'MAXIM',role:'돌격',color:'#ee993d',icon:'R',power:3,health:3,armor:3,speed:3,ammo:3,reload:2,range:2.5,damage:200,attackTime:.7,q:11,r:70,passive:'Rhino 시술',basic:'맥시멈 크래시',tactical:'코뿔소 돌진',ultimate:'대지 강타',brief:'이동으로 보호막을 쌓고 거대한 망치로 전선을 돌파하는 중장갑 전사'};
export const MAXIM_TEXT=CHAMPION_TEXT.maxim;

export const maximUltimateArea=(origin,angle)=>({kind:'cone',x:origin.x,y:origin.y,angle,range:MAXIM.rRange,spread:MAXIM.rAngle});
