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
  if touch:p.tap('#a-btn')
  else:p.keyboard.press('Shift')
  assert p.evaluate('!!__moba.game.player.state.nikolaiCommand'),errors[:2]
  if touch:p.tap('#a-btn')
  else:p.keyboard.press('Shift')
  assert p.evaluate('__moba.game.player.state.nikolaiCommand.converted')
  for key in ('queen','yi','gahwan','yan','dongbaek','dongrang','kromer','marton','ppui','starbuck','maxim','denis','myo','ryoshu','heathcliff'):
   p.evaluate(SETUP,key)
   p.evaluate("""key=>{const g=__moba.game,e=g.player,t=target(42);g.input.aim=t;e.state.fragments=4;
   if(key==='ppui')e.buffet=true;
   if(['myo','marton','starbuck','dongbaek'].includes(key))g.cast(e,'q',t);
   else if(key!=='denis')g.cast(e,'a',t);
   advance(.12)}""",key)
   p.wait_for_timeout(110)
   assert not errors,(key,errors[:2])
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
   p.mouse.move(620,340)
   p.keyboard.down('Shift')
   p.mouse.move(620,240)
   p.keyboard.up('Shift')
   assert p.evaluate('__moba.game.player.state.denisRound')=='ice'
   p.mouse.click(620,240,button='right')
   assert p.evaluate('!!__moba.game.player.state.denisBurst')
  assert not errors,errors[:1]
  p.close()
  print(mode,'passed',flush=True)
 b.close()
