"""Exercise the codex and real PC, touch and offline auxiliary inputs."""
import ast, os, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
SETUP=next(ast.literal_eval(n.value) for n in ast.parse((ROOT/'tests/champion-refresh_browser.py').read_text()).body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='SETUP' for t in n.targets))
URL=os.getenv('MOBA_TEST_URL','http://127.0.0.1:5173')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for mode in os.getenv('MODES','desktop mobile offline').split():
  touch=mode=='mobile'
  p=b.new_page(viewport={'width':844 if touch else 1440,'height':390 if touch else 900},is_mobile=touch,has_touch=touch)
  errors=[]
  p.on('pageerror',lambda e:errors.append(e.stack))
  p.add_init_script("Element.prototype.requestFullscreen=()=>Promise.reject(new Error('fixed viewport'))")
  url=URL+('/dist/city-border.html?debug' if mode=='offline' else '/?debug')
  if mode=='offline':
   p.route('**/*',lambda r:r.continue_() if r.request.is_navigation_request() else r.abort())
  p.goto(url+'#codex/champions',wait_until='networkidle',timeout=90000)
  p.click('#roster-list [data-key=nikolai]')
  assert '니콜라이' in p.inner_text('#roster-detail'),errors
  p.click('#skill-tab-4')
  assert '전투 지휘' in p.inner_text('#skill-description')
  if mode=='desktop':
   result=p.evaluate("""()=>{let n=0;const failures=[];
    for(const key of Array.from(document.querySelectorAll('#roster-list [data-key]'),el=>el.dataset.key)){
     document.querySelector('#roster-list [data-key='+key+']').click();
     for(const i of [0,1,2,4,3]){
      const tab=document.querySelector('#skill-tab-'+i);
      if(!tab){failures.push([key,i,'missing tab']);continue;}
      tab.click();
      document.querySelector('[data-description-mode=summary]').click();
      const record=document.querySelector('#skill-description');
      if(record.querySelector('.skill-ranges,.skill-cooldown')||Array.from(record.querySelectorAll('.skill-body')).some(el=>/[0-9]|undefined/.test(el.innerText)||!el.innerText.trim()))failures.push([key,i,record.innerText]);
      document.querySelector('[data-description-mode=details]')?.click();
      const title=document.querySelector('#skill-description h3')?.innerText;
      if(!title||document.querySelector('#skill-description').innerText.includes('undefined'))failures.push([key,i,title]);
      n++;
     }
    }return {n,failures};}""")
   print(result,errors[:1],flush=True)
   assert not result['failures'] and result['n']==195 and not errors
  p.goto(url,wait_until='networkidle',timeout=90000)
  p.reload(wait_until='networkidle',timeout=90000)
  p.click('#training-open')
  p.locator('button[aria-label^="니콜라이 선택"]').first.click(timeout=5000)
  p.click('#start')
  p.wait_for_function('__moba.renderer.scene25d.skin.ready')
  p.evaluate(SETUP,'nikolai')
  p.wait_for_timeout(350)
  print(mode,p.evaluate("""()=>Array.from(document.querySelectorAll('.ability,#recall-btn'),a=>{const r=a.getBoundingClientRect();return [a.id,r.x,r.y,r.width,r.height]})"""),errors[:1],flush=True)
  if touch:
   buttons=[p.locator('#'+name+'-btn').bounding_box() for name in ['basic','q','a','r','recall']]
   for i,a in enumerate(buttons):
    assert 0<=a['x']<=844-a['width'] and 0<=a['y']<=390-a['height'],a
    for b2 in buttons[i+1:]:
     assert any(a[axis]+a[size]<=b2[axis] or b2[axis]+b2[size]<=a[axis] for axis,size in [('x','width'),('y','height')]),(a,b2)
  if touch:p.tap('#a-btn')
  else:p.keyboard.press('Shift')
  assert p.evaluate('!!__moba.game.player.state.nikolaiCommand'),errors[:2]
  if touch:p.tap('#a-btn')
  else:p.keyboard.press('Shift')
  assert p.evaluate('__moba.game.player.state.nikolaiCommand.converted')
  for key in ('faust','sinclair','don','kim','nelly','sora','mei','hohenheim','outis','queen','yi','gahwan','meursault','honglu','ishmael','gubo','nosferatu','yan','dongbaek','dongrang','kromer','marton','ppui','starbuck','maxim','denis','myo','ryoshu','heathcliff'):
   p.evaluate(SETUP,key)
   p.evaluate("""key=>{const g=__moba.game,e=g.player,t=target(42);g.input.aim=t;e.state.fragments=4;e.state.bloodFeast=500;
   if(key==='ppui')e.buffet=true;
   if(['meursault','honglu','ishmael','gubo','nosferatu','myo','marton','starbuck','dongbaek'].includes(key))g.cast(e,'q',t);
   else if(key!=='denis')g.cast(e,'a',t);
   advance(.12);
   if(key==='ppui')g.attack(e,t);
   if(key==='nosferatu'){g.cast(e,'q',t);g.cast(e,'q',t);}
   advance(.05)}""",key)
   p.wait_for_timeout(110)
   assert not errors,(key,errors[:2])
  p.evaluate(SETUP,'nosferatu')
  p.evaluate('__moba.game.player.state.bloodFeast=750')
  p.wait_for_timeout(250)
  if touch:
   rect=p.locator('#a-btn').bounding_box()
   touch_session=p.context.new_cdp_session(p)
   touch_session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']/2}]})
  else:p.keyboard.down('Shift')
  p.wait_for_function('!!__moba.game.player.state.bloodCharge',timeout=3000)
  p.evaluate('advance(1)')
  if touch:touch_session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  else:p.keyboard.up('Shift')
  p.wait_for_function('__moba.game.player.state.bloodFeast===855',timeout=3000)
  assert p.evaluate('__moba.game.shield(__moba.game.player)>0')
  if not touch:
   p.evaluate(SETUP,'moses')
   p.mouse.move(700,420)
   p.mouse.down(button='right')
   p.mouse.move(625,420)
   assert p.evaluate('__moba.dragging.choice')=='left'
   assert not p.evaluate('__moba.game.player.state.smokeQueue.length')
   p.mouse.up(button='right')
   assert p.evaluate('__moba.game.player.state.smokeQueue')==['left']
   p.mouse.click(700,420,button='right')
   assert p.evaluate('__moba.game.player.state.smokeQueue')==['left']
  p.evaluate(SETUP,'denis')
  if touch:
   p.wait_for_timeout(200)
   rect=p.locator('#a-btn').bounding_box()
   cx,cy=rect['x']+rect['width']/2,rect['y']+rect['height']/2
   cdp=p.context.new_cdp_session(p)
   for kind,offset in [('touchStart',0),('touchMove',-55),('touchEnd',None)]:
    points=[] if offset is None else [{'x':cx,'y':cy+offset}]
    cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points})
   p.wait_for_function("__moba.game.player.state.denisRound==='ice'",timeout=3000)
  else:
   p.mouse.move(720,220)
   p.keyboard.down('Shift')
   assert not p.evaluate('__moba.game.player.state.denisRound')
   p.mouse.move(720,100)
   p.keyboard.up('Shift')
   assert p.evaluate('__moba.game.player.state.denisRound')=='ice'
   p.mouse.click(620,240,button='right')
   assert p.evaluate('!!__moba.game.player.state.denisBurst')
   p.evaluate(SETUP,'yi')
   p.mouse.move(870,430)
   p.mouse.down(button='right')
   assert p.evaluate('__moba.game.player.qCd>0&&!__moba.targeting')
   p.mouse.up(button='right')
   p.keyboard.down('Space')
   assert p.evaluate('__moba.game.player.rCd>0&&!__moba.targeting')
   p.keyboard.up('Space')
  assert not errors,errors[:1]
  p.close()
  print(mode,'passed',flush=True)
 b.close()
