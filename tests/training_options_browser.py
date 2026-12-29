"""Check training controls, both Ppui forms and the embedded rabbit offline."""
import os
import shutil
from playwright.sync_api import sync_playwright, expect

url = os.getenv('MOBA_TEST_URL', 'http://127.0.0.1:5174')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=['--no-sandbox', '--disable-dev-shm-usage'])
    for mode in os.getenv('MODES','desktop mobile offline').split():
        touch = mode == 'mobile'
        size = {'width':844,'height':390} if touch else {'width':1440,'height':900}
        page = browser.new_page(viewport=size, is_mobile=touch, has_touch=touch)
        errors = []
        page.on('pageerror',lambda error: errors.append(error.stack))
        page.add_init_script("Element.prototype.requestFullscreen=()=>Promise.reject(new Error('fixed viewport'))")
        if mode == 'offline':
            page.route('**/*',lambda route:route.continue_() if route.request.is_navigation_request() else route.abort())
        page.goto(url+('/dist/city-border.html?debug' if mode=='offline' else '/?debug'), wait_until='networkidle', timeout=90000)
        page.set_default_timeout(9000)
        expect(page.locator('#menu-version')).to_have_text('v1.0.5')
        page.click('#training-open')
        page.locator('button[aria-label^="뿌이 선택"]').first.click()
        page.click('#start')
        page.wait_for_function('__moba.renderer.scene25d.skin.ready')
        click = page.tap if touch else page.click
        if touch:
            click('#training-panel-toggle')
        expect(page.locator('#training-buffet')).to_be_hidden()
        expect(page.locator('#training-auto-heal')).to_be_checked()
        click('#training-auto-heal')
        page.wait_for_function('!__moba.game.practice.autoHeal')
        click('#training-hazard-value')
        expect(page.locator('#training-hazard-value')).to_be_focused()
        page.fill('#training-hazard-value','50')
        page.press('#training-hazard-value','Enter')
        expect(page.locator('#training-hazard')).to_have_value('50')
        slider = page.locator('#training-hazard')
        slider.scroll_into_view_if_needed()
        rect = slider.bounding_box()
        x,y = rect['x']+rect['width']*.45,rect['y']+rect['height']*.5
        (page.touchscreen.tap if touch else page.mouse.click)(x,y)
        page.wait_for_function('1<__moba.game.practice.hazardRate&&__moba.game.practice.hazardRate<50')
        assert page.evaluate("""()=>{const g=__moba.game,p=g.player;Object.assign(p,{x:22,y:40});return g.buyAugment(p,'goldenBough')}""")
        button = page.locator('#training-buffet')
        expect(button).to_be_visible()
        click('#training-buffet')
        expect(button).to_have_text('뿌이로 돌아가기')
        expect(page.locator('#a-btn span')).to_have_text('마 주이상스')
        page.wait_for_timeout(800)
        if os.getenv('ART'):
            page.screenshot(path=os.environ['ART']+'/'+mode+'-options.png')
        click('#training-buffet')
        expect(button).to_have_text('뷔페로 변신')
        expect(page.locator('#a-btn span')).to_have_text('내 손 잡아')
        click('#training-panel-toggle')
        assert page.evaluate("__moba.game.champions().filter(e=>e.trainingDummy&&e.name==='교육용 오뚜기 토끼').length===5")
        page.wait_for_function("__moba.renderer.atlasFor('trainingRabbit').naturalWidth===326")
        if mode=='offline':
            assert page.evaluate("__moba.renderer.atlasFor('trainingRabbit').src.startsWith('data:image/png;base64,')")
        if not touch:
            page.keyboard.down('Tab')
            expect(page.locator('.score-champion small',has_text='교육용 오뚜기 토끼')).to_have_count(5)
            page.keyboard.up('Tab')
        assert not errors,errors[:2]
        print(mode,'passed',flush=True)
        page.close()
    browser.close()
