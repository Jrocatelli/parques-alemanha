import asyncio
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent;URL=(ROOT/'index.html').as_uri();(ROOT/'shots').mkdir(exist_ok=True);O=str(ROOT/'shots')+'/'
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        c=await b.new_context(viewport={'width':390,'height':780},device_scale_factor=2,is_mobile=True,has_touch=True);pg=await c.new_page();er=[];pg.on('pageerror',lambda e:er.append(str(e)))
        await pg.goto(URL);await pg.wait_for_timeout(1800)
        for v in ['pl','hp','ep1']:
            await pg.evaluate("v=>{__T.S.visit=v;__T.act('gen')}",v);await pg.wait_for_timeout(5400);await pg.screenshot(path=f'{O}m_{v}.png')
            ok=0;ps=await pg.evaluate("()=>__T.PINS().filter(p=>p.id&&p.l===0).map(p=>{const r=p.g.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height*.55,p.id]})")
            for x,y,i in ps:
                await pg.touchscreen.tap(x,y);await pg.wait_for_timeout(480)
                t=await pg.evaluate("i=>document.querySelector('#sh').classList.contains('on')&&document.querySelector('#sh h2').textContent===__T.nm(__T.RB[i])",i);ok+=bool(t)
                await pg.evaluate("()=>__T.act('close')");await pg.wait_for_timeout(260)
            print(v,'toques certos',ok,'de',len(ps))
        print('ERR',er);await b.close()
asyncio.run(main())
