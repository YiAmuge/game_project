import {goldenSkillReference} from './skill-reference.js';
import * as Buffet from './buffet.js';
import * as Mei from './mei.js';
import * as AhabEgo from './ahab-ego.js';
import * as Bough from './golden-bough.js';
import{championDescription}from'./champion-reference.js';
import{SKILL_SUMMARIES}from'./skill-summaries.js';
export function mobileSkillHelp(g,e,index,mode='summary'){
 const transformed=Boolean(AhabEgo.active(e)||e.key==='sora'&&g.buff(e,'soraEgo')||e.key==='yan'&&g.buff(e,'yanDistorted')),key=AhabEgo.active(e)?'gasharpoon':e.buffet?'buffet':transformed?(e.key==='sora'?'soraEgo':'yanDistorted'):e.key,c={...championDescription(e.key,transformed),...Bough.abilityInfo(g,e),...AhabEgo.abilityInfo(g,e),...Mei.abilityInfo(g,e),...Buffet.abilityInfo(g,e)},[title,field]=[['passive','passiveText'],['basic','basicText'],['tactical','qText'],['ultimate','rText'],['auxiliary','aText']][index];
 if(index===4&&e.key==='gregor'&&e.state.mutations>=7)return{title:'변신',text:'해충을 모두 소모하고 즉시 변이한다.'};
 if(index===4&&transformed)return{title:e.key==='yan'&&e.goldenBough?'두 번째 손':'보조기',text:e.key==='yan'&&e.goldenBough?'두 번째 손을 조작한다.':'변신 중에는 사용할 수 없다.'};
 const upgraded=mode==='summary'&&Bough.active(e)&&!transformed&&!e.buffet&&(e.key!=='ahab'||index===3)?goldenSkillReference(e.key,index):null;
 const summary=upgraded?.summary??SKILL_SUMMARIES[key]?.[index];
 return{title:c[title]||'',text:(mode==='summary'?summary:null)??c[field]??''};
}
export class MobileScore{
 constructor(root,skills,game){
  this.root=root;this.game=game;
  const map=document.createElement('section');map.id='mobile-score-map';root.querySelector('#score-map').before(map);map.append(root.querySelector('#score-map'),root.querySelector('#camp-timers'));
  this.panels={map,scores:root.querySelector('.score-scroll'),champion:skills};
  const tabs=document.createElement('nav');tabs.id='mobile-score-tabs';tabs.setAttribute('aria-label','전장 현황 카테고리');
  for(const[key,label]of[['map','미니맵'],['scores','점수창'],['champion','챔피언 설명']]){const b=document.createElement('button');b.dataset.page=key;b.textContent=label;b.onclick=()=>this.select(key);tabs.append(b);}
  root.append(tabs);this.select('map');
 }
 select(page){
  this.root.dataset.mobilePage=page;
  for(const b of this.root.querySelectorAll('#mobile-score-tabs button')){const active=b.dataset.page===page;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));}
  this.fit();
 }
 fit(){
  if(this.root.dataset.mobilePage!=='map'||!document.body.classList.contains('mobile-ui')||this.root.classList.contains('hidden'))return;
  const panel=this.panels.map,map=panel.querySelector('canvas'),timers=panel.querySelector('#camp-timers'),g=this.game(),ratio=g.bounds.w/g.bounds.h,availableW=Math.max(1,panel.clientWidth-2),availableH=Math.max(1,panel.clientHeight-timers.offsetHeight-8),width=Math.min(availableW,availableH*ratio),height=width/ratio,dpr=Math.min(2,devicePixelRatio||1);
  map.style.width=width+'px';map.style.height=height+'px';
  for(const[key,size]of[['width',width],['height',height]])if(map[key]!==Math.round(size*dpr))map[key]=Math.round(size*dpr);
 }
}
