import * as Buffet from './buffet.js';
import {SOLEIL_TEXT,BOUGH_EXPANSION_TEXT,BOUGH_SKILL_SLOTS} from './bough-expansion-data.js';
import {MAXIM} from './maxim-data.js';
import {WINGS,NEUTRALIZE,CHANGED_ULTIMATES,ultimateNotes,cooldown as boughCooldown} from './golden-bough.js';
import * as AhabEgo from './ahab-ego.js';
import {GASHARPOON_NAME,GASHARPOON_TEXT,GASHARPOON_SKILLS as GAS} from './ahab-ego-data.js';
import*as Moses from'./moses.js';
import{basicFanAngle}from'./data.js';
import{ARCANA_STAGES}from'./queen.js';
import {Game} from './game.js';
import {CHAMPIONS,RULES} from './data.js';
import {championDescription} from './champion-reference.js';
import {skillTargeting} from './targeting.js';
import {SORA} from './sora.js';
import {YAN} from './yan.js';
import {HOHENHEIM} from './hohenheim.js';
import {DON_CHARGE} from './don.js';
import {KROMER} from './kromer.js';
import {JAMILA} from './jamila.js';
import {SKILL_SUMMARIES} from './skill-summaries.js';
import {SKILL_DETAILS} from './skill-details.js';

const fields=[['passive','passiveText'],['basic','basicText'],['tactical','qText'],['ultimate','rText'],['auxiliary','aText']];
const directText={sora:"2",yi:"0123",faust:"2",don:"013",ryoshu:"2",meursault:"02",honglu:"2",heathcliff:"2",ishmael:"12",rodya:"2",sinclair:"01",outis:"2",gregor:"03",gubo:"02",nelly:"3",ahab:"2",queequeg:"12",starbuck:"12",dongbaek:"02",ppui:"02",alisa:"2",marton:"012",maxim:"01",nikolai:"012",moses:"2",gahwan:"0123",hohenheim:"0",rudolph:"2",yan:"02",jamila:"1",denis:"023",nosferatu:"02",buffet:'2',yanDistorted:'0'};
const cache=new Map();
export const number=n=>String(Number(Number(n).toFixed(4)));
const row=(label,text)=>({label,text});
const section=(title,text)=>{text=text.trim();return{title,text:text.startsWith(title+':')?text.slice(title.length+1).trim():text};};
function referenceArena(key,transformed){
 const id=key+':'+transformed;if(cache.has(id))return cache.get(id);
 const g=new Game(key,'bottom',{mode:'training',seed:70}),e=g.player;g.time=0;g.units=[e];e.lastCombat=0;if(key==='dongbaek')e.aCd=1;
 if(transformed&&key==='ppui'){e.buffet=true;e.name='뷔페';e.armor=10;e.range=6.5;e.maxHp=g.maxHp(e);e.hp=e.maxHp;e.ammo=g.ammoCap(e);}
 if(transformed&&key==='ahab'){g.buyAugment(e,'goldenBough');AhabEgo.begin(g,e);}
 if(transformed&&key==='sora'){e.buffs.soraEgo=Infinity;e.state.egoQCharges=SORA.egoQCharges;}
 if(transformed&&key==='nosferatu')e.state.bloodfiend={until:10,at:0,hp:e.hp,feast:0,x:e.x,y:e.y};
 if(transformed&&key==='yan')e.buffs.yanDistorted=Infinity;
 e.maxHp=g.maxHp(e);e.hp=e.maxHp;const value={g,e};cache.set(id,value);return value;
}
export function championReferenceStats(key,transformed=false){const{g,e}=referenceArena(key,transformed);return{health:Math.round(g.maxHp(e)),armor:Number(g.armor(e).toFixed(2)),speed:Number(g.speed(e).toFixed(2)),range:g.attackRange(e),ammo:g.ammoCap(e),reload:g.reloadInterval(e)};}
const degrees=r=>number(Number((r*180/Math.PI).toFixed(1)))+'°';
function basicRanges(key,g,e,transformed){
 const range=g.attackRange(e),r=number(range);
 if(key==='starbuck')return[row('작살 찌르기','사거리 3.75 · 폭 1.5')];
 if(key==='don')return[row('공격 범위','돌진 거리 '+r+' · 직선 폭 1.5')];
 if(key==='moses')return[row('기본 숨결','사거리 6 · 부채꼴 115°'),row('하얀 숨','사거리 6 · 전방 반원 180°'),row('푸른 숨','사거리 8.6 · 부채꼴 121°')];
 if(key==='ezra')return[row('알라스 공방 장갑','돌진 거리 3.8'),row('네스터 공방 망치','1타 반경 2.6 · 2타 반경 3.6 · 3타 반경 4.6'),row('스크류 아틀리에제 드릴 망치','사거리 3.3 · 부채꼴 150°'),row('나미르 공방 건틀릿','지정 도약 거리 2.5 · 착지 반경 3.5')];
 if(key==='queen')return[row('관통 투사체','사거리 '+r)];
 if(key==='nosferatu')return transformed?[row('공격 범위','자신 중심 반경 '+r)]:[row('근접 참격','사거리 '+r+' · 전방 반원 180°'),row('피의 칼날','사거리 6.8 · 폭 4.54 · 관통 불가')];
 if(key==='yan')return transformed?[row('손 조작','조작 거리 '+YAN.handLeash+' · 손 공격 반경 '+YAN.handRadius)]:[row('미충전','사거리 '+YAN.basicRange+' · 폭 '+YAN.width),row('최대 충전','사거리 '+YAN.fullRange+' · 폭 '+YAN.width),row('충전 변화','사거리 최소 '+YAN.basicRange+' ~ 최대 '+YAN.fullRange)];
 if(key==='hohenheim')return[row('미충전','사거리 '+HOHENHEIM.minRange+' · 직선 폭 '+number(HOHENHEIM.width*2)),row('최대 충전','사거리 '+HOHENHEIM.maxRange+' · 직선 폭 '+number(HOHENHEIM.width*2)),row('충전 변화','사거리 최소 '+HOHENHEIM.minRange+' ~ 최대 '+HOHENHEIM.maxRange)];
 if(key==='sora')return transformed?[row('공격 범위','자신 중심 반경 '+SORA.egoRadius)]:[row('공격 범위','중심점 사거리 '+SORA.basicRange+' · 반경 '+SORA.basicRadius)];
 if(key==='marton')return[row('근접 공격','사거리 2.7')];
 if(key==='kim')return[row('발검','사거리 '+r+' · 부채꼴 '+degrees(basicFanAngle(key))),row('후속 베기','사거리 '+number(range*1.2*1.08)+' · 부채꼴 '+degrees(basicFanAngle(key)))];
 if(key==='gregor')return[row('기본','사거리 '+r+' · 부채꼴 '+degrees(basicFanAngle(key))),row('변이','사거리 '+number(range*1.3)+' · 부채꼴 '+degrees(basicFanAngle(key)))];
 if(key==='yi')return[row('기본','사거리 '+r+' · 관통 파편 3개'),row('오감도','사거리 '+number(range+1)+' · 관통 파편 7개')];
 if(key==='gahwan')return[row('전체 공격','사거리 '+r+' · 직선 폭 1.5')];
 if(key==='rudolph')return[row('공격 범위','중심점 사거리 '+r+' · 반경 2.1675')];
 if(key==='maxim')return[row('망치 휘두르기','사거리 2.5 · 전방 반원')];
 if(key==='mei')return[row('돌진','지정 위치까지 '+r),row('연타','자신 중심 반경 1.6 · 탄창 수만큼')];
 if(key==='ahab')return[row('직격','사거리 '+r+' · 직선 투사체'),row('폭발','적중 지점 반경 2')];
 if(key==='honglu')return[row('공격 범위','자신 중심 반경 '+r)];
 if(key==='kromer')return[row('공격 범위','사거리 '+r+' · 직사각형 폭 2')];
 if(key==='meursault')return[row('공격 범위','사거리 '+r+' · 직사각형 폭 2.6')];
 if(key==='queequeg')return[row('공격 범위','사거리 '+r+' · 직선 폭 1.8')];
 const cones={sinclair:Math.PI,ryoshu:Math.PI,heathcliff:1.7,ishmael:1.6,nelly:1.2,dongbaek:1.3,dongrang:1.9,alisa:1.1,starbuck:.975*1.2};
 if(cones[key])return[row('공격 범위','사거리 '+r+' · '+('부채꼴 '+degrees(basicFanAngle(key))))];
 const widths={faust:2.196,rodya:1.65,jamila:.242,yi:.594};
 return[row('공격 범위','사거리 '+r+' · 직선'+(widths[key]?' 폭 '+number(widths[key]):''))];
}
function skillRanges(key,index,g,e,transformed,variant){
 if(Buffet.active(e))return index===0?[row('붉은 신','자신 중심 반경 8')]:index===1?[row('사복검','사거리 6.5 · 부채꼴 120°')]:index===2?[row('못','자신 중심 반경 7 · 0.2초 간격 6회')]:[row('자동 공격·마무리','사거리 8 · 전방 반원 180°')];
 if(key==='denis')return[row('적용 대상',['적 챔피언','사거리 8.7 · 철갑은 관통','탄창 3개 이상 · 0.25초 간격 · 3연사','사거리 10 · 챔피언 이외 관통'][index])];
 if(key==='nikolai')return[row('적용 범위',['표적 한 명 · 10초','사거리 8 · 관통','표적 거리 10 이내 · 돌진 거리 3.5','사거리 7.5 · 적 챔피언 한 명'][index])];
 if(index===2&&key==='starbuck')return[row('공격 범위','자신 중심 사거리 4 · 150도')];
 if(index===2&&key==='gubo')return[row('탄환','사거리 9.5'),row('후방 사격','사거리 5 · 130도')];
 if(key==='maxim'){if(index===0)return[row('발동','7.5 이동 · 최대 5초마다 1회')];if(index===2)return[row('돌진','최대 7초 · 커서 방향 조작'),row('충돌','자신 중심 반경 2.8')];if(index===3)return[row('충격파','사거리 12 · 부채꼴 150°')];}
 if(key==='mei'&&index===0)return[row('화상','같은 적 3회 피해 · 2초간 0.5초마다')];
 if(key==='mei'&&index===2)return[row('정주','지정 방향으로 4.5 돌진'),row('회축','자신 중심 반경 3.6 · 2초 내 재사용')];
 if(key==='mei'&&index===3)return[row('철산고','3.6 돌진 · 0.6초 정신집중'),row('회축 연계','1.3초 이내 · 거리 1.8 · 즉시 돌진')];
 if(key==='ezra'&&index===2)return basicRanges(key,g,e,transformed);
 if(key==='moses'&&index===3)return[row('붉은 점','사거리 무제한 · 폭 2 · 길이 3.7')];
 if(key==='ezra'&&index===3)return[row('도끼 돌진','거리 2.5'),row('1~3번째 공격','자신 중심 반경 3'),row('4번째 공격','자신 중심 반경 3')];
 if(key==='queen'&&index===3)return ARCANA_STAGES.map((s,i)=>row(i+'단계','사거리 '+s.range+' · 폭 '+s.width));
 if(key==='nosferatu'&&index===2)return[row('소환','사거리 6.8 · 최대 3마리'),row('박쥐 활동','주인 중심 거리 8 · 공격 사거리 2.5')];
 if(index===1)return basicRanges(key,g,e,transformed);
 if(index===0){
  if(key==='ppui')return[row('맥동','최대 100중첩')];
  const targets={kromer:'공격한 적 챔피언',jamila:'공격한 적 · 자신',sinclair:'기본 공격에 적중한 적 챔피언',don:'반경 7의 적 챔피언 중 악당 선정',honglu:'스킬로 치유한 아군 챔피언 · 자신',gahwan:'공격한 적 챔피언',nelly:'공격한 적 챔피언'};
  if(targets[key])return[row('적용 대상',targets[key])];
  const passive={yi:[row('기억의 조각','최대 5개')],kim:[row('보호막 대상','자신 중심 반경 4의 아군')],gubo:[row('아군 처형','기본 공격 사거리 9.5 · 궁극기 조준 사거리 12'),row('처형 파급','처치 위치에서 사거리 14.7의 부채꼴')],marton:[row('초롱 미끼','시야 반경 8 · 도발 반경 6.5')],gregor:[row('변이 해충','자신 중심 반경 5.5')],alisa:[row('자폭','자신 중심 반경 4')],outis:[row('근접 강화','대상과 거리 2.5 이내')],sora:transformed?[row('적용 대상','자신')]:[row('자동 지령','자신 중심 반경 5 · 최대 표식 2개')],yan:transformed?[row('손 공격','손 중심 반경 3.5 · 조작 거리 10')]:[row('적용 대상','자신 또는 아군이 공격한 가짜 지령 대상')]};
  return passive[key]||[row('적용 대상',key==='ahab'?'처치에 관여한 아군 최대 3명':'자신')];
 }

 if(index===3&&variant===1&&['sora','yan'].includes(key))return[row('변신 범위','자신')];
 if(index===3&&key==='sora')return[row('지령 대상','사거리 '+SORA.ultimateRange)];
 if(key==='kromer')return index===2?[row('투척','사거리 '+KROMER.qRange),row('표식 추적','3.5초 내 재사용 · 지형·적 충돌 무시')]:[row('돌진','거리 3'),row('던지기','거리 3.5')];
 if(index===2&&key==='don')return[row('미충전','사거리 '+DON_CHARGE.minRange+' · 폭 '+DON_CHARGE.width),row('최대 충전','사거리 '+DON_CHARGE.maxRange+' · 폭 '+DON_CHARGE.width),row('충전 변화','사거리 최소 '+DON_CHARGE.minRange+' ~ 최대 '+DON_CHARGE.maxRange)];
 if(index===2&&key==='heathcliff')return[row('미충전','도약 거리 0.5 · 착지 반경 1.8'),row('최대 충전','도약 거리 7 · 착지 반경 1.8'),row('충전 변화','사거리 최소 0.5 ~ 최대 7'),row('시체자루 중','도약 거리 7 · 착지 반경 1.8 · 즉시 최대 충전')];
 if(index===2&&key==='gregor')return[row('기본','사거리 6 · 직선 폭 2.4'),row('변이','사거리 8.5 · 직선 폭 2.4')];
 if(index===2&&key==='jamila')return[row('돌진','거리 '+JAMILA.qRange),row('베기','사거리 '+JAMILA.qRange+' · 부채꼴 165°'),row('후퇴','거리 '+JAMILA.qRetreat)];
 if(index===2&&key==='myo')return[row('공격 범위','투사체 사거리 7 · 탄환 4발')];
 if(index===2&&key==='nelly')return[row('공격 범위','사거리 7 · 관통 나이프 5개 부채 발사')];
 if(index===2&&key==='kim')return[row('돌진','거리 2.8 · 경로의 첫 적 챔피언'),row('해제 밀치기','거리 2.5')];
 if(index===2&&key==='outis')return[row('돌진','거리 3'),row('베기','자신 중심 반경 2.5')];
 if(index===2&&key==='hohenheim')return[row('돌진','거리 3.5 · 경로의 첫 적'),row('후퇴','거리 2')];
 if(index===2&&key==='sora')return transformed?[row('돌진','거리 '+SORA.egoQRange+' · 공격 반폭 '+SORA.egoHitWidth),row('후속 장판','실제 이동 길이의 1.1배 · 반폭 '+SORA.trailWidth)]:[row('도약','사거리 '+SORA.qRange+' · 공격 반경 '+number(SORA.qWidth))];
 if(index===2&&key==='yan'&&!transformed)return[row('충격파','전방 반원 · 사거리 5'),row('아군 보호','자신 중심 반경 6.5')];
 if(index===2&&key==='yan'&&transformed)return[row('지점 지정','사거리 '+YAN.distortedQRange+' · 전체 반경 '+YAN.distortedQRadius),row('중심 추가 피해·기절','지정 지점 중심 반경 '+YAN.distortedQInner)];
 if(index===3&&key==='outis')return[row('돌진','거리 4.5 · 경로의 첫 적'),row('산탄','사거리 6.5 · 부채꼴 165°'),row('후퇴','거리 2.5')];
 if(index===3&&key==='hohenheim')return[row('지점 지정','사거리 8'),row('전기장 생성','반경 4'),row('확장 완료','반경 7.5')];
 if(index===3&&key==='kim')return[row('기본 발동','사거리 6 · 직선 검기'),row('피격 반격','사거리 8 · 직선 검기')];
 if(index===3&&key==='queequeg')return[row('적용 대상','자신 · 연결된 아군')];
 if(index===3&&key==='jamila')return[row('소환 위치','자신 주변에 전투원 2명')];
 if(index===3&&key==='alisa')return[row('돌진','거리 2.5'),row('자폭','자신 중심 반경 4')];
 if(index===3&&key==='myo')return[row('적용 대상','자신')];
 const spec=skillTargeting(g,e,index===2?'q':'r'),range=number(spec.range),radius=number(spec.radius);
 if(spec.kind==='cone')return[row('공격 범위','사거리 '+range+' · '+(Math.abs(spec.radius-Math.PI)<.001?'반원':'부채꼴 '+degrees(spec.radius)))];
 if(spec.kind==='line')return[row('공격 범위','사거리 '+range+' · 직선 폭 '+number(spec.radius*2)+(spec.impact?' · 끝 범위 반경 '+number(spec.impact):''))];
 if(spec.kind==='circle')return[row('지정 범위','사거리 '+range+' · 반경 '+radius)];
 if(spec.kind==='quick')return[row('이동 범위','거리 '+range+' · 돌진 경로')];
 if(spec.kind==='self')return[row('적용 범위','자신 중심 반경 '+radius)];
 return[row('지정 대상','사거리 '+range)];
}
function cooldownLabel(key,index,g,e,transformed,variant){
 if(Buffet.active(e))return ['아군 구호 65초','탄창 3개 · 1개 장전 0.6초 · 공격 간격 0.7초','쿨타임 12초 · 정신집중 0.3초','쿨타임 50초 · 최초 사용 즉시 시작'][index];
 if(index===0)return ({maxim:'발동 대기시간 5초',kim:'재사용 1초',ishmael:'재사용 70초',gregor:'변이 재사용 30초',outis:'보호막 재사용 1초',don:'악당 지정 6초',nelly:'표식 재부여 3초',sora:transformed?'지속 '+SORA.egoDuration+'초':'표식 주기 3초',yan:'대상별 재부여 3초'})[key]||'상시';
 if(index===1){
  if(key==='maxim')return '탄창 3개 · 1개 장전 0.9초 · 공격 간격 0.7초';
  if(key==='mei')return '탄창 4개 · 1개 장전 0.75초 · 연타 간격 0.15초';
  if(key==='moses')return '숨 '+Moses.airCap(g,e)+' · 공격 간격 0.3초';
  if(key==='ezra')return '탄창 4개 · 전탄 소진 후 일괄 장전 2.5초 · 장전 속도 보정 1.5배';
  if(key==='nosferatu'&&transformed)return '탄창 소모 없음 · 자동 공격 간격 0.4초';
  if(key==='jamila')return '탄창 '+g.ammoCap(e)+'개 · 일괄 장전 '+number(g.reloadInterval(e))+'초 · 공격 간격 0.2초';
  if(key==='yan')return transformed?'탄창 소모 없음 · 손 기본 타격 주기 0.5초':'탄창 소모 없음 · 완충 '+YAN.chargeTime+'초 · 최소 공격 간격 0.9초';
  if(key==='hohenheim')return '탄창 소모 없음 · 완충 '+HOHENHEIM.chargeTime+'초 · 발사 후 대기 '+HOHENHEIM.interval+'초';
  if(key==='rudolph')return '정신력 '+g.ammoCap(e)+' · 회복 초당 '+number(18*RULES.reload[CHAMPIONS[key].reload]/g.reloadInterval(e))+' · 공격 간격 '+number(g.attackInterval(e))+'초';
  return '탄창 '+g.ammoCap(e)+'개 · 1개 장전 '+number(g.reloadInterval(e))+'초 · 공격 간격 '+number(g.attackInterval(e))+'초';
 }
 if(index===3&&variant===1&&['sora','yan'].includes(key))return '변신 재사용 대기 없음';
 if(key==='mei'&&index===2)return '회축 사용 또는 기회 종료 후 9초';
 if(key==='nosferatu'&&index===2)return '쿨타임 '+number(g.cooldown(e,'q'))+'초 · 2.5초 내 최대 2회 재사용';
 const charges=index===2&&(key==='marton'||key==='moses'||key==='dongbaek'||key==='nelly'||key==='sora'&&transformed)?2:1;
 return (charges>1?'충전당 ':'쿨타임 ')+number(key==='myo'&&index===2?.15:g.cooldown(e,index===2?'q':'r'))+'초'+(charges>1?' · 최대 '+charges+'회 충전':'');
}
export function cleanSkillDetails(text){
 const value='(?:최소\\s*)?\\d+(?:\\.\\d+)?(?:\\s*~\\s*(?:최대\\s*)?\\d+(?:\\.\\d+)?)?';
 return text
  .replace(/발사 또는 충전 취소부터 쿨다운 \d+(?:\.\d+)?초\./gu,'발사 또는 충전 취소 후 재사용 대기가 시작된다.')
  .replace(/(?:변이\s+)?(?:내부\s*)?(?:기본\s*)?(?:쿨다운|쿨타임|재사용 대기시간|재사용 대기|충전 회복|충전당 기본 대기시간|충전당 기본 재사용 대기시간)\s*(?:은|이|:)?\s*\d+(?:\.\d+)?초(?!\s*(?:감소|반환|환급|단축|증가))((?:이며|이고|이다|다)?)[.,]?/gu,(_,tail)=>['이며','이고'].includes(tail)?'재사용 대기시간은 ':'')
  .replace(new RegExp('사거리(?:는|가)?(?:\\s*충전량에 따라)?\\s*'+value+'\\s*(?:의|안의|내|안)?','gu'),'')
  .replace(new RegExp('(?:전체\\s*)?(?:반경|반폭|폭|각도)\\s*'+value+'(?:라디안|도)?\\s*(?:의|에|내|안의)?','gu'),'')
  .replace(/\(\s*\)/gu,'').replace(/(?<=[.!?])\s*[·,]+|^[·,.\s]+/gu,'').replace(/\s*[·,]\s*(?=[.!?])/gu,'').replace(/\s+/gu,' ').replace(/ ([.,])/gu,'$1').trim();
}
export function cleanBasicDetails(text){
 return text
  .replace(/(?:기본\s*)?공격\s*(?:최소\s*사용\s*|최소\s*)?간격(?:은|는|이|가)?\s*\d+(?:\.\d+)?초(?:\([^)]*\))?(?:이다|다)?[.,]?/gu,'')
  .replace(/(?:기본\s*)?탄창(?:\s*수)?(?:은|는|이|가)?\s*\d+\s*개(?!당)(?:이며|이다|다)?[.,]?/gu,'')
  .replace(/(?:기본\s*)?(?:재장전|장전)(?:\s*시간)?(?:은|는)?\s*\d+(?:\.\d+)?초(?:이다|다)?[.,]?/gu,'')
  .replace(/^[\s·,.]+|[·,]\s*(?=[.!?])/gu,'').replace(/ {2,}/gu,' ').trim();
}
export function skillReference(key,index,transformed=false,variant){
 const {g,e}=referenceArena(key,transformed),c=championDescription(key,transformed),[title,field]=fields[index];
 if(index===4){
  const spec=skillTargeting(g,e,'a'),range=spec.range||spec.radius;
  const ranges=[row('적용 범위',range?(spec.kind==='self'?'자신 중심 반경 ':'사거리 ')+number(range):'자신')];
  const details=c.aText,summary=SKILL_SUMMARIES[Buffet.active(e)?'buffet':key]?.[4]||details;
  const sections=key==='ahab'?details.split(/\n\s*\n/).map((text,i)=>section(['명령 전환','엄호해라!','자, 막아내라!'][i],text)):null;
  return{title:c.auxiliary,summary,details,ranges,sections,summarySections:null,cooldown:'쿨타임 '+number(g.cooldown(e,'a'))+'초'+(!e.buffet&&['denis','ppui','maxim'].includes(key)?' · 최대 2회 비축':'')};
 }
 if(key==='ahab'&&transformed)return gasharpoonSkillReference(index,c);
 const alternate=index===3&&variant!==undefined?c.baseUltimates?.[variant]:null;
 const summaryKey=Buffet.active(e)?'buffet':transformed?(key==='sora'?'soraEgo':key==='nosferatu'?'bloodfiend':'yanDistorted'):key;
 let summary=SKILL_SUMMARIES[summaryKey]?.[index]||c[field]?.split(/[.!?]/u)[0]||'';
 if(alternate){summary=key==='sora'?(variant===0?'새 지령을 부여하고 지령을 갱신한다.':'대행을 모아 개화 E.G.O 상태가 된다.'):(variant===0?'주변의 적 챔피언에게 가짜 지령을 새긴다.':'불길한 힘을 모아 뒤틀린다.');}
 const direct=directText[summaryKey]?.includes(String(index));
 const rawDetails=direct?c[field]:alternate?cleanSkillDetails(alternate.description):SKILL_DETAILS[summaryKey]?.[index]??cleanSkillDetails(c[field]||''),details=index===1&&!direct?cleanBasicDetails(rawDetails):rawDetails,labels=key==='mei'&&index===2?['정주','회축']:key==='mei'&&index===3?['철산고','회축 연계']:key==='ezra'&&index===1?['공방무기','알라스 공방 장갑','네스터 공방 망치','스크류 아틀리에제 드릴 망치','나미르 공방 건틀릿']:key==='gubo'&&index===0?['아군 처형','처형 파급']:key==='jamila'&&index===3?['전투원 소환','LCA 우제트 전투원']:null;return{title:alternate?.name||c[title],cooldown:cooldownLabel(key,index,g,e,transformed,variant),ranges:skillRanges(key,index,g,e,transformed,variant),summary,details,summarySections:null,sections:labels?details.split(/\n\s*\n/).map((text,i)=>section(labels[i],text)):null};
}

// Escape first; only numeric spans selected by local Korean effect labels may
// introduce markup. No description-provided HTML is ever executed.
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function skillTextHTML(text){
 const matches=[],atom='[+−-]?\\d+(?:\\.\\d+)?(?:%|/3)?',n='(?:최소\\s*)?'+atom+'(?:\\s*~\\s*(?:최대\\s*)?'+atom+')?',formula='\\([^)]*\\d[^)]*\\)%?',kinds=[['true','고정\\s*(?:피해|화상)'],['healing','(?:회복|치유)(?:량)?'],['damage','(?:추가\\s*)?피해(?:량)?']];
 for(const[kind,label]of kinds){
  for(const pattern of [new RegExp('('+formula+')\\s*(?:를|만큼|의)?\\s*(?:총\\s*\\d+\\s*회\\s*)?'+label,'gu'),new RegExp(label+'(?:는|은|가|이|의|를|:)?\\s*('+formula+')','gu'),new RegExp('('+n+')\\s*(?:의|를|만큼|의 체력을|에 해당하는)?\\s*'+label,'gu'),new RegExp(label+'(?:는|은|가|이|의|를|:)?\\s*('+n+')','gu')])for(const m of text.matchAll(pattern)){
   const start=m.index+m[0].indexOf(m[1]),end=start+m[1].length;if(!matches.some(p=>start<p.end&&end>p.start))matches.push({start,end,kind});
  }
 }
 matches.sort((a,b)=>a.start-b.start);let at=0,out='';for(const m of matches){out+=escape(text.slice(at,m.start))+`<span class="skill-value ${m.kind}">${escape(text.slice(m.start,m.end))}</span>`;at=m.end;}return out+escape(text.slice(at));
}


export function goldenUltimateReference(key){
 if(key==='yi')return{title:CHANGED_ULTIMATES.yi,cooldown:'충전당 10초 · 최대 2회 비축',ranges:[row('순간이동','사거리 6'),row('도착 지점','반경 5.5')],summary:'기억의 조각 효과가 두 배가 된다. 탄창을 채우고 순간이동해 주위 적을 공격하며 날개를 얻는다.',details:WINGS,sections:null,summarySections:null};
 if(key==='denis')return{title:'충격탄',cooldown:'충전당 35초 · 최대 2회 비축',ranges:[row('관통 충격탄','사거리 10 · 직선 폭 0.672')],summary:'충격탄을 비축할 수 있고 더 자주 쏠 수 있다.',details:CHAMPIONS.denis.rText.replace('재사용 대기시간은 50초다.','충전당 재사용 대기시간은 35초이며 최대 2회 비축한다.'),sections:null,summarySections:null};
 if(key==='ahab')return {title:GASHARPOON_NAME,cooldown:'쿨타임 45초 · 최대 12초 변신',ranges:[row('변신','자신')],summary:'가스하푼을 개화해 전용 기술을 쓴다. 기술을 모두 쓰면 변신이 끝난다.',details:GASHARPOON_TEXT,sections:null,summarySections:null};
 if(!CHANGED_ULTIMATES[key])return null;
 const notes=ultimateNotes(key),details=notes.map(n=>n.label+': '+n.text).join('\n\n');
 return {title:CHANGED_ULTIMATES[key],cooldown:'쿨타임 '+boughCooldown({key,goldenBough:true},'r',CHAMPIONS[key].r)+'초'+(key==='ryoshu'?' · 종료 후 시작':''),
  ranges:key==='ryoshu'?[row('순간이동','사거리 5.5'),row('연속 베기','자신 중심 반경 3')]:[row('장판 부착','자신 · 생존 중인 모든 아군 챔피언'),row('장판 범위','각 아군 중심 반경 3.5 · 4초')],
  summary:key==='ryoshu'?'순간이동해 주위를 계속 베며 적 투사체를 지운다. 공격할 때마다 체력을 잃고 다시 쓰면 공격을 끝내고 회복한다.':'아군의 상태이상을 풀고 각자에게 치유 장판을 붙인다. 장판은 따라다니며 적에게 피해를 준다.',details,sections:notes.map(n=>({title:n.label,text:n.text})),summarySections:null};
}

const goldenSummary={
 queequeg:'주변 아군 모두와 연결한다. 연결한 아군이 많을수록 이동과 장전이 빨라진다.',
 gahwan:'왜곡장을 더 자주 쓸 수 있고 종료할 때 잃은 체력을 일부 회복한다.',
 starbuck:'궁극기를 비축할 수 있다. 착지할 때 적을 속박한다.',
 alisa:'지형을 넘어 지정한 곳으로 뛰어들어 즉시 자폭한다. 폭발은 고정 피해를 준다.',
 marton:'움직이면서 집중한다. 더 넓은 범위에 추가 고정 피해를 주며 흡혈한다.',
 moses:'숨이 늘어나며 전술기와 강화 숨결을 더 많이 비축할 수 있다.',
 ezra:'기본 장전 시간이 짧아지고 전술기를 비축할 수 있다.',
 jamila:'전투원을 더 많이 부른다.',dongbaek:'추가 꽃잎이 차례로 돌아오고 소진 후 더 빨리 공격할 수 있다.',
 sora:'여러 번 개화하면 변신이 영구히 유지된다. 능력치 변화가 줄고 전술기 대기시간이 늘어난다.',
 myo:'보조기와 궁극기를 더 자주 쓸 수 있다.',nikolai:'표적 없이도 근접 검기와 원거리 검기를 자유롭게 전환한다.',queen:'전술기를 쓰면 즉시 공격한다.',
 nosferatu:'원거리 칼날과 박쥐 소환, 순간이동의 사거리가 늘어난다.',
 kim:'이동하며 더 오래 집중한다. 반격에 성공하면 일부 피해가 고정 피해로 바뀌고 대기시간이 줄어든다.',
 maxim:'돌진 중과 직후에 받는 피해가 줄고 상태이상에 면역이 된다. 돌진을 더 자주 쓸 수 있다.'
};
export function goldenSkillReference(key,index){
 if(key==='yi'&&index===4)return{title:'기억중화',cooldown:'쿨타임 10초',ranges:[row('적용 대상','자신')],summary:'기억의 조각을 모두 써서 체력을 회복하고 이동속도를 높인다.',details:NEUTRALIZE};
 if(key==='meursault'&&index===1)return{title:'SOLEIL',cooldown:'탄창 1개 · 장전 1초 · 공격 간격 1초',ranges:[row('기본','사거리 3 · 폭 3'),row('Garde','사거리 6 · 폭 3 · 1.5초 충전')],summary:'주먹을 휘둘러 앞을 공격한다. 충전하면 사거리가 늘고 보호막을 얻는다.',details:SOLEIL_TEXT,sections:null,summarySections:null};
 if(key==='yan'&&index===3)return{title:'황금 가지 — 뒤틀림',cooldown:'뒤틀림 23초',ranges:[row('손 조작','각 손 조작 거리 10 · 공격 반경 3.5')],summary:'뒤틀림이 더 오래 유지된다. 보조기로 추가 손을 조작한다.',details:BOUGH_EXPANSION_TEXT.yan,sections:null,summarySections:null};
 if(BOUGH_SKILL_SLOTS[key]?.includes(index)){const c=CHAMPIONS[key],slot=index===4?'a':index===2?'q':'r',base=index===1?(key==='ezra'?'기본 장전 시간 −0.5초':'기본공격 강화'):('기본 재사용 '+boughCooldown({key,goldenBough:true},slot,c[slot])+'초');return{title:c[fields[index][0]],cooldown:base,ranges:[],summary:goldenSummary[key],details:BOUGH_EXPANSION_TEXT[key],sections:null,summarySections:null};}
 if(key!=='ahab')return index===3?goldenUltimateReference(key):null;
 if(index===3)return goldenUltimateReference(key);
 if(index===1||index===2)return gasharpoonSkillReference(index);
 return null;
}

export function gasharpoonSkillReference(index,c=championDescription('ahab',true)){
 const [title,field]=fields[index],details=c[field]||'';
 const cooldown=index===0?'상시':index===1?'고정 탄창 1발 · 장전 불가 · 0.2초 간격 5회 자동 공격':'변신마다 1회 · 쿨타임 없음';
 const ranges=index===0?[row('적용 대상','자신 · 처치에 관여한 아군 최대 3명')]:index===1?[row('공격 범위','사거리 9 · 100° 부채꼴')]:index===2?[row('공격 범위','사거리 10 · 135° 부채꼴')]:[row('관통 작살','사거리 무한 · 관통 폭 0.9')];
 return{title:c[title],cooldown,ranges,summary:SKILL_SUMMARIES.gasharpoon[index],details,sections:null,summarySections:null};
}
