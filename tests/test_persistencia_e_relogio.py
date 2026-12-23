import asyncio
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent;URL=(ROOT/'index.html').as_uri();(ROOT/'shots').mkdir(exist_ok=True);O=str(ROOT/'shots')+'/'
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        c=await b.new_context(viewport={'width':390,'height':780},is_mobile=True,has_touch=True)
        pg=await c.new_page()
        await pg.goto(URL);await pg.wait_for_timeout(800)
        g="()=>[localStorage.length,(localStorage.getItem('parques-alemanha-v1')||'').length,__T.S.visit,(__T.S.plan.pl||[]).length,Object.keys(__T.S.ts).length]"
        await pg.evaluate("()=>{__T.act('gen')}");await pg.tap('#next [data-a=done]');print(await pg.evaluate(g))
        await pg.reload();await pg.wait_for_timeout(800);print('reload',await pg.evaluate(g))
        await pg.close();pg=await c.new_page();await pg.goto(URL);await pg.wait_for_timeout(800);print('fechar e abrir',await pg.evaluate(g))
        # ultimo caso: desfazer volta tudo
        n=await pg.evaluate("()=>{const a=__T.pend().length;__T.act('del',__T.pend()[0].id);const b=__T.pend().length;__T.act('undoT');return[a,b,__T.pend().length]}");print('desfazer',n)
        # tempo real no dia da visita
        await c.close()
        c=await b.new_context(viewport={'width':390,'height':780},is_mobile=True,has_touch=True,timezone_id='America/Sao_Paulo')
        pg=await c.new_page();await pg.clock.install(time='2027-04-13T09:20:00+02:00')
        await pg.goto(URL);await pg.clock.run_for(1000)
        print('13/04/27 9h20:',await pg.evaluate("()=>[__T.S.visit,document.querySelector('#clk').innerText]"))
        await pg.evaluate("()=>__T.act('gen')");a=await pg.evaluate("()=>{const o=__T.compute().out;return o.slice(0,3).map(x=>__T.fmt(x.arr)+' '+__T.nm(x.r))}");print(a)
        await pg.evaluate("()=>__T.act('arr',__T.pend()[0].id)");await pg.clock.run_for(12*60000);await pg.evaluate("()=>__T.act('done',__T.pend()[0].id)")
        print(await pg.evaluate("()=>{const o=__T.compute().out;return [document.querySelector('#clk').innerText].concat(o.slice(0,2).map(x=>__T.fmt(x.arr)+' '+__T.nm(x.r)+' livres '+Math.round(x.g)))}"))
        await b.close()
asyncio.run(main())
