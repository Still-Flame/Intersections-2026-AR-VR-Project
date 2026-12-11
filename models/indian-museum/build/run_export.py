# Serves nothing itself: start a server in models/indian-museum first (python3 -m http.server 8799), then run this.
# Writes out.glb (courtyard), in.glb (gallery) and col.json (plinth colliders).
import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        pg = await b.new_page(viewport={"width":800,"height":600})
        pg.on("console", lambda m: print("console:", m.text))
        pg.on("pageerror", lambda e: print("ERR:", e))
        await pg.goto("http://localhost:8799/build/export.html"); await pg.wait_for_timeout(2000)
        r = await pg.evaluate("run()")
        print({k:v for k,v in r.items() if k!='col'}); json.dump(r['col'],open('col.json','w'))
        for n in ['out','in']:
            import base64
            L=await pg.evaluate(f"len('{n}')"); f=open(f'{n}.glb','wb'); i=0
            while i<L:
                f.write(base64.b64decode(await pg.evaluate(f"chunk('{n}',{i},{8<<20})"))); i+=8<<20
            f.close()
        print(await pg.evaluate("heavy()"))
        await b.close()
asyncio.run(main())
