import asyncio,json
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent;URL=(ROOT/'index.html').as_uri();(ROOT/'shots').mkdir(exist_ok=True);O=str(ROOT/'shots')+'/'
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        c=await b.new_context(viewport={'width':390,'height':780},device_scale_factor=2,is_mobile=True,has_touch=True)
        live={'liveData':[{'name':n,'entityType':'ATTRACTION','status':st,'lastUpdated':'2026-12-21T10:00:00Z','queue':{'STANDBY':{'waitTime':w}}} for n,w,st in [('Taron',85,'OPERATING'),('Black Mamba',50,'OPERATING'),('F.L.Y.',70,'OPERATING'),('Talocan',None,'DOWN')]]}
        async def h(r): await r.fulfill(json=live if '/live' in r.request.url else {'schedule':[{'date':'2027-03-30','type':'OPERATING','openingTime':'2027-03-30T09:00:00+02:00','closingTime':'2027-03-30T19:00:00+02:00'}]},headers={'access-control-allow-origin':'*'})
        await c.route('**/api.themeparks.wiki/**',h)
        pg=await c.new_page();er=[];pg.on('pageerror',lambda e:er.append(str(e)))
        await pg.add_init_script("""if(!localStorage.getItem('parques-alemanha-v1'))localStorage.setItem('parques-alemanha-v1',JSON.stringify({park:'ep',plan:{ep:['ep0','ep1','ep2'],pl:['pl0','pl1']},st:{ep1:{done:600}},clock:{real:false,sim:{ep:610}},log:{}}))""")
        await pg.goto(URL);await pg.wait_for_timeout(1500)
        E=pg.evaluate
        print('migração',await E("()=>[__T.S.visit,__T.S.plan,__T.S.ts,__T.S.v]"))
        print('live',await E("()=>[Object.keys(__T.LV),Object.entries(__T.LV.pl.r).map(x=>[__T.nm(__T.RB[x[0]]),x[1].w,x[1].s]),__T.S.sched]"))
        await E("()=>{localStorage.clear();__T.S.plan={};__T.S.ts={};__T.S.visit='pl';__T.act('gen')}")
        # toque num pino
        await pg.wait_for_timeout(300)
        q=await E("()=>{const p=__T.PINS().find(p=>p.id&&p.l===0);const r=p.g.getBoundingClientRect();return[r.x+r.width/2,r.y+12,__T.nm(__T.RB[p.id])]}")
        await pg.touchscreen.tap(q[0],q[1]);await pg.wait_for_timeout(700);print('pino',q[2],'->',await pg.inner_text('#sh h2'))
        await E("()=>{const f=Object.values(__T.RB).find(r=>r.n=='Taron').id;document.querySelector('#sh').scrollTop=0}")
        await pg.tap('[data-a=close]');await pg.wait_for_timeout(300)
        f=await E("()=>Object.values(__T.RB).find(r=>r.n=='Taron').id")
        await pg.tap('nav [data-v=vList]');await pg.tap(f'.li[data-o={f}] b');await pg.wait_for_timeout(500);await pg.screenshot(path=O+'s1.png')
        for _ in range(8): await pg.tap('#sh [data-nd="1"]')
        await pg.wait_for_timeout(200);print('dia',await pg.inner_text('#sh .nav div'));await E("()=>document.querySelector('#sh').scrollTop=230");await pg.wait_for_timeout(100);await pg.screenshot(path=O+'s2.png')
        await pg.tap('[data-a=close]');await pg.wait_for_timeout(300)
        await pg.tap('nav [data-v=vPlan]')
        L="()=>__T.compute().out.map(o=>o.lunch?'ALMOÇO '+__T.fmt(o.arr)+'-'+__T.fmt(o.end):__T.fmt(o.arr)+' '+__T.nm(o.r)+' q'+o.q+' g'+Math.round(o.g)+(o.late?' LATE':''))"
        print(await E(L))
        n=await pg.locator('#its .it[data-id]').count();x=await pg.inner_text('#its .it[data-id]:nth-child(3) b');await pg.tap('#its .it[data-id]:nth-child(3) [data-a=del]');await pg.wait_for_timeout(200)
        print('excluir',x.strip(),n,'->',await pg.locator('#its .it[data-id]').count(),'excluídas:',await E("()=>__T.S.ex"));await pg.tap('#plan [data-a=gen]');print('refazer não repõe:',await pg.locator('#its .it[data-id]').count())
        await E("()=>document.querySelector('#vPlan').scrollTop=0")
        # arrastar
        a=await pg.locator('#its .g').nth(0).bounding_box();z=await pg.locator('#its .g').nth(2).bounding_box();before=await E("()=>__T.pend().slice(0,3).map(__T.nm)")
        await pg.mouse.move(a['x']+20,a['y']+20);await pg.mouse.down();await pg.mouse.move(a['x']+20,z['y']+45,steps=6);await pg.mouse.up();print('arrastar',before,await E("()=>__T.pend().slice(0,3).map(__T.nm)"))
        await pg.tap('nav [data-v=vMap]');await pg.wait_for_timeout(200)
        i0=await pg.inner_text('#next');await pg.tap('#next [data-a=arr]');await pg.wait_for_timeout(200);i1=await pg.inner_text('#next');await pg.screenshot(path=O+'s3.png');await pg.tap('#next [data-a=done]');await pg.wait_for_timeout(300);i2=await pg.inner_text('#next')
        for i in (i0,i1,i2): print('NEXT',i.replace('\n',' | '))
        t=await E("()=>__T.fmt(__T.S.sim.pl)");await pg.tap('#next [data-a=arr]');print('cheguei antes',t,(await pg.inner_text('#next')).replace('\n',' | '))
        await E("()=>{__T.S.cur={};__T.S.sim.pl=835;__T.S.last={};__T.act('close')}");print((await pg.inner_text('#next')).replace('\n',' | '));await pg.screenshot(path=O+'s4.png');await pg.tap('#next [data-a=ldone]');print('pós almoço',await E(L))
        await pg.reload();await pg.wait_for_timeout(800);print('persistiu',await E("()=>[__T.S.visit,__T.S.plan.pl.length,Object.keys(__T.S.ts).length,__T.S.sim.pl,__T.S.lunch.pl]"))
        await pg.tap('#menu');await pg.wait_for_timeout(400);await pg.tap('#dr [data-a=cfg]');await pg.wait_for_timeout(500);await pg.screenshot(path=O+'s5.png')
        await E("()=>{__T.act('close');__T.S.visit='ep1';__T.act('gen')}");await pg.wait_for_timeout(5300);await pg.screenshot(path=O+'s6.png');print('ep1',await E(L));await E("()=>{__T.S.visit='ep2';__T.render()}");print('ep2',await E(L))
        await E("()=>{__T.S.visit='hp';__T.act('gen')}");print('hp',await E(L));await pg.wait_for_timeout(300);await pg.screenshot(path=O+'s7.png')
        await pg.set_viewport_size({'width':360,'height':700});await pg.wait_for_timeout(200);print('overflow',await E("()=>document.documentElement.scrollWidth"))
        print('ERR',er);await b.close()
asyncio.run(main())
