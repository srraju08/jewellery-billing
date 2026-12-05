import os
BASE=os.environ.get('BASE','http://localhost:8765/index.html')
import asyncio,base64
from playwright.async_api import async_playwright
SH=os.environ.get('OUT','/tmp/run/')
def ok(n,c,d=''):print(('PASS ' if c else 'FAIL ')+n+(' · '+str(d) if d!='' else ''))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
    pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True)).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(BASE);await pg.evaluate("localStorage.clear()");await pg.reload();await pg.wait_for_timeout(900)
    E=pg.evaluate;T=pg.inner_text;V=pg.input_value
    await pg.fill('#rateBase','13000');await pg.click('#rateSave')
    await E("JBF.newOrder()");await pg.fill('#ordForm [data-k=cName]','Meena');await pg.fill('#ordForm [data-k=cPhone]','9844455566');await pg.fill('#ordForm [data-k=iDesc]','Long haram');await pg.fill('#ordForm [data-k=expWt]','40')
    await pg.click('#ogoAdd');r=pg.locator('#ogoList .ln2').nth(0);await r.locator('[data-l=d]').fill('Old chain');await r.locator('[data-l=g]').fill('12');await r.locator('[data-l=s]').fill('0.2');await r.locator('[data-l=dv]').fill('5')
    await pg.click('#ogoAdd');r2=pg.locator('#ogoList .ln2').nth(1);await r2.locator('[data-l=d]').fill('Old bangle');await r2.locator('[data-l=t]').select_option('75');await r2.locator('[data-l=g]').fill('5');await r2.locator('[data-l=r]').fill('9000')
    await pg.click('#advAdd');await pg.fill('#advList [data-l=a]','25000');await pg.wait_for_timeout(150)
    sm=await T('#ogoSum');ok('Order shows old gold 16.210 g after wastage, valued ≈ ₹1,78,623','16.210 g' in sm and '1,78,623' in sm,sm.replace('\n',' | '))
    ok('Chain without rate marked as valued today','today' in sm)
    await pg.click('#ordSave');await pg.wait_for_timeout(200)
    o=await E("JB.S.recs.find(r=>r.kind==='ord').og.length");ok('Saved 2 old articles on the order',o==2)
    await pg.click('#ordRcpt');await pg.wait_for_timeout(500);t=await T('#inv')
    ok('Receipt lists old articles, credited weight and "On billing day"','Old article received' in t and 'Old chain' in t and '11.210' in t and 'On billing day' in t and '9,000.00/g' in t)
    d=await E("""async()=>{const blob=await JB.makePdfBlob(JB.S.modalDoc.pages);return await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(blob)})}""");open(SH+'order_oldgold_receipt.pdf','wb').write(base64.b64decode(d.split(',')[1]))
    await pg.click('#cls')
    ok('Order list shows old gold',('old gold 16.210 g' in await E("(JB.go('ord'),document.getElementById('ordList').innerText)")))
    await E("JBF.openOrder(JB.S.recs.find(r=>r.kind==='ord'))");await pg.click('#ordInv');await pg.click('#ordInv');await pg.wait_for_timeout(300)
    og=await E("JB.read().og.map(o=>o.d+' '+o.t+' '+o.g+'-'+o.s+' '+o.dv+'% @'+o.r).join(' | ')");ok('Invoice old gold exchange has both articles with rates',og=='Old chain 91.6 12-0.2 5% @11920 | Old bangle 75 5- 0% @9000' or ('Old chain 91.6 12-0.2 5% @11920' in og and 'Old bangle 75 5-' in og and '@9000' in og),og)
    c=await E("JB.calc(JB.read())");ok('Old gold credit = 11.21 × 11,920 + 5 × 9,000 = ₹1,78,623.20',abs(c['ogCredit']-178623.2)<0.01,c['ogCredit'])
    ok('Balance = total − advance − old gold',abs(c['bal']-(c['total']-25000-c['ogCredit']))<1,f"total {c['total']:,} bal {c['bal']:,.2f}")
    await pg.click('#invBtn');await pg.wait_for_timeout(400);t=await T('#inv');ok('Invoice prints old gold lines','Old chain' in t and 'Old bangle' in t);await pg.click('#cls')
    # cancel order -> refund/return due
    await E("JBF.openOrder(JB.S.recs.find(r=>r.kind==='ord'))");await pg.select_option('#ordForm [data-k=manual]','Cancelled');await pg.wait_for_timeout(100)
    ok('Cancelled: asks to return advance and old articles','old articles' in await T('#ordSum'))
    print('errors',errs);await b.close()
asyncio.run(main())
