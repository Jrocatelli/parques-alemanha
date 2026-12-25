import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parent.parent;URL=(ROOT/'index.html').as_uri();(ROOT/'shots').mkdir(exist_ok=True)
LIVE={'liveData':[{'name':n,'entityType':'ATTRACTION','status':st,'lastUpdated':'2026-12-26T14:58:00Z','queue':{'STANDBY':{'waitTime':w}}} for n,w,st in [('Taron',95,'OPERATING'),('Black Mamba',20,'OPERATING'),('F.L.Y.',70,'OPERATING'),('Chiapas',None,'CLOSED')]]}
SC={'schedule':[{'date':f'2026-12-{d}','type':'OPERATING','openingTime':f'2026-12-{d}T11:00:00+01:00','closingTime':f'2026-12-{d}T20:00:00+01:00'} for d in (26,27)]}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for quando in ('2026-12-25T19:00:00+01:00','2026-12-26T16:00:00+01:00','2027-03-30T09:05:00+02:00'):
            c=await b.new_context(viewport={'width':390,'height':780},device_scale_factor=2,is_mobile=True,has_touch=True,timezone_id='America/Sao_Paulo')
            async def h(r): await r.fulfill(json=LIVE if '/live' in r.request.url else SC if '/2026/12' in r.request.url else {'schedule':[]},headers={'access-control-allow-origin':'*'})
            await c.route('**/api.themeparks.wiki/**',h);pg=await c.new_page();er=[];pg.on('pageerror',lambda e:er.append(str(e)))
            await pg.clock.install(time=quando)
            if '2027' in quando: await pg.add_init_script("localStorage.setItem('parques-alemanha-v1',JSON.stringify({v:2,at:1,visit:'pl',plan:{pl:['pl0','pl1','pl2']},ts:{'pl|pl0':{done:900}},pos:{pl:[0,0]},lunch:{pl:{done:850}}}))")
            await pg.goto(URL);await pg.clock.run_for(3000);await pg.wait_for_timeout(300);await pg.clock.run_for(3000)
            if '2027' not in quando: await pg.evaluate("()=>__T.act('gen')")
            print(quando,await pg.evaluate("()=>[__T.isReal(),document.querySelector('#where').innerText+' / '+document.querySelector('#clk').innerText,__T.todT(),__T.hours(),__T.S.ts,__T.compute().out.slice(0,3).map(o=>o.lunch?'almoço':__T.fmt(o.arr)+' '+__T.nm(o.r)+' '+o.q)]"),'ERR',er)
            await pg.clock.run_for(6000);await pg.screenshot(path=str(ROOT/f"shots/vivo_{quando[:10]}.png"))
            await pg.evaluate("()=>__T.act('cfg')");await pg.clock.run_for(500);print(' voltar:',await pg.evaluate("()=>[__back(),__back()]"));await c.close()
        await b.close()
asyncio.run(main())
