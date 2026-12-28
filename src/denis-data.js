import {CHAMPION_TEXT} from './champion-text.js';
export const DENIS={health:2600,armor:10,speed:3.1,ammo:5,reload:1.2,interval:1,range:8.7,damage:200,hitReduction:.5,burstEvery:.25,hits:3,reloadBonus:.5,reloadDuration:2,qCooldown:12,aCooldown:11,aStocks:2,rCooldown:50,rRange:10,rDamage:450};
export const DENIS_ROUNDS={up:{key:'ice',name:'빙결',color:'#a9e7ff'},left:{key:'fire',name:'화염',color:'#f35b32'},right:{key:'armor',name:'철갑',color:'#e5e8ec'}};
export const DENIS_TEXT=CHAMPION_TEXT.denis;
export const DENIS_DATA={id:42,name:'데니스',tag:'DENIS',role:'저격',color:'#c18a59',icon:'D',power:3,health:3,armor:1,speed:2,ammo:5,reload:2,range:8.7,damage:200,attackTime:1,q:12,r:50,passive:'화력 집중',basic:'격발',tactical:'집중 사격',ultimate:'충격탄',brief:'강화 탄환을 골라 집중 사격으로 적을 제압하는 소총수',...DENIS_TEXT};
