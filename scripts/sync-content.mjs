import {SOLEIL_TEXT} from '../src/bough-expansion-data.js';
import {championForms} from '../src/champion-reference.js';
import {NEUTRALIZE,CHANGED_ULTIMATES,ultimateNotes,giftNotes,cooldown as boughCooldown} from '../src/golden-bough.js';
import {readFile,writeFile} from 'node:fs/promises';
import { RUNTIME_CHAMPIONS,POSITIONS,AUGMENTS,AUGMENT_RULES } from '../src/data.js';
import{REFERENCE_RULES as GAME_RULES,MONSTER_GUIDE as MONSTERS}from'../src/reference-content.js';
import{exclusiveAugments}from'../src/augments.js';
const root=new URL('../',import.meta.url),roster=JSON.parse(await readFile(new URL('src/roster.json',root),'utf8')),text={};
for(const [key,c] of Object.entries(RUNTIME_CHAMPIONS)){
 const record=roster.find(r=>r.id===c.id);
 text[key]={...(record.skills[4]?{auxiliary:record.skills[4].name,aText:record.skills[4].description,a:record.skills[4].cooldown}:{}),...Object.fromEntries(['passiveText','basicText','qText','rText'].map((slot,i)=>[slot,record.skills[i].description])),...Object.fromEntries(['passive','basic','tactical','ultimate'].map((slot,i)=>[slot,record.skills[i].name])),...(record.forms?{forms:record.forms,baseUltimates:record.baseUltimates}:{})};
}
await writeFile(new URL('src/champion-text.js',root),'// Skill descriptions shared by tooltips and encyclopedia.\nexport const CHAMPION_TEXT='+JSON.stringify(text,null,2)+';\n');
const sections=['# 도시 경계 — 현재 구현 규칙\n\n설명 기준: 현재 구현된 효과만 상세하게 설명하며, 삭제된 효과·과거 버전과의 비교·특정 챔피언의 대체 적용 안내는 포함하지 않는다.\n\n모든 경기는 3D 전장과 평면 챔피언 스프라이트를 사용하는 2.5D다. 역할군은 플레이 성향을 나타내는 정보다.\n'];
sections.push('## 공통 규칙\n',...GAME_RULES.map(([name,body])=>`### ${name}\n\n${body}\n`));
sections.push('## E.G.O 기프트\n',`기본 최대 ${AUGMENT_RULES.slots}개·카테고리별 일반 E.G.O 기프트 최대 ${AUGMENT_RULES.categorySlots}개. 딜리버리 캐리어는 구매 즉시 흡수되어 칸을 차지하지 않고 모든 카테고리의 2개 제한을 해제한다. 심층 대전의 기본 가격은 일반 E.G.O 기프트500코스트·황금 가지750코스트다. 빠른 대전은 E.G.O 기프트250코스트·강화 시술50% 할인이다. 판매 시 해당 모드 구매가의70%를 반환한다. 특수는 상시 해금되며 황금 가지는 즉시 흡수·재구매/판매 불가다. 전투는 전투력 3단계, 생존은 체력 3단계, 기술은 이동속도·장전속도·스킬 가속 합계 3단계에서 구매한다.\n`);
for(const [group,name] of [['combat','전투'],['survival','생존'],['tech','기술'],['special','특수']])sections.push(`### ${name}\n`,...AUGMENTS.filter(a=>a.group===group).map(a=>`#### ${a.name}\n\n${a.text}.\n`));
sections.push('## 몹과 건물\n',...MONSTERS.map(m=>`### ${m.name}\n\n체력 ${m.hp}·방어력 ${m.armor}·공격 ${m.attack}. 보상 ${m.reward}.\n\n${m.sections.map(([title,text])=>`**${title}**\n\n${text}`).join('\n\n')}\n`));
sections.push('## 챔피언\n');
for(const[key,c]of Object.entries(RUNTIME_CHAMPIONS)){
 const r=roster.find(r=>r.id===c.id),effects=exclusiveAugments(key).filter(a=>a.key!=='goldenBough');sections.push(`### ${c.name}\n\n${r.note}\n\n${r.stats}.\n`,...r.skills.map((s,i)=>`**${s.kind} — ${s.name}${i===4?' (기본 쿨타임 '+s.cooldown+'초)':''}**\n\n${s.description}\n`+(i===4&&key==='yi'?'\n**※ 황금 가지 흡수 시 — 기억중화 (기본 쿨타임 10초)**\n\n'+NEUTRALIZE+'\n':'')+(i===3&&CHANGED_ULTIMATES[key]?'\n**※ 황금 가지 흡수 시 — '+CHANGED_ULTIMATES[key]+'**\n\n기본 재사용 대기시간 '+boughCooldown({key,goldenBough:true},'r',c.r)+'초.\n\n'+ultimateNotes(key).map(n=>'**'+n.label+'** — '+n.text).join('\n\n')+'\n':'')+(i===0&&giftNotes(key).length?'\n**※ 황금 가지**\n\n'+giftNotes(key).map(n=>'**'+n.label+'** — '+n.text).join('\n\n')+'\n':'')+(i===1&&key==='meursault'?'\n**※ 황금 가지 흡수 시 — SOLEIL**\n\n'+SOLEIL_TEXT+'\n':'')+(i===0&&effects.length?'\n**E.G.O 기프트 전용 효과**\n\n'+effects.map(a=>`**${a.name}** — ${a.text}`).join('\n\n')+'\n':'')),...(championForms(key)?[`**${championForms(key).transformed.name}**\n`,...championForms(key).transformed.skills.map((s,i)=>`**${['패시브','기본','전술기','궁극기'][i]} — ${s.name}**\n\n${s.description}\n`)]:[]),...(key==='ppui'?['**보조기 — '+championForms(key).transformed.data.auxiliary+' (기본 쿨타임 11초)**\n\n'+championForms(key).transformed.data.aText+'\n']:[]));
}
sections.push(await readFile(new URL('docs/GOLDEN_BOUGH.md',root),'utf8'));
await writeFile(new URL('docs/CURRENT_RULES.md',root),sections.join('\n'));
console.log('Current encyclopedia, tooltips and rules reference synchronized.');
