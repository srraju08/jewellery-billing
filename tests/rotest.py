import os
BASE=os.environ.get('BASE','http://localhost:8765/index.html')
import asyncio
from playwright.async_api import async_playwright
SH=os.environ.get('OUT','/tmp/run/')
def ok(n,c,d=''):print(('PASS ' if c else 'FAIL ')+n+(' · '+str(d) if d!='' else ''))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
    pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True)).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(BASE);await pg.evaluate("localStorage.clear()");await pg.reload();await pg.wait_for_timeout(900)
    E=pg.evaluate;T=pg.inner_text
    await pg.fill('#rateBase','13000');await pg.fill('#rateSBase','160');await pg.click('#rateSave')
    await E("JB.newBill(false);JB.go('bill')")
    await E("JB.fill({cName:'Test',iDesc:'Chain',iPurity:'22K (916)',gross:'20.4',stoneB:'0.2',stoneA:'0.2',rate:'12300',cPur:'91.6',sMode:'pct',sVal:'4',mkCost:'5000',purch:[{d:JB.today(),t:'99.9',tn:'24K (999)',m:'g',val:'19.52',rate:'13000'}]});JB.render()")
    await pg.wait_for_timeout(200);c=await E("JB.calc(JB.read())")
    ok('Excess shown: bought 19.500 g fine for 19.311 g needed',abs(c['exRaw']-(19.52*0.999-20.2*0.956))<0.0005,f"{c['exRaw']:.3f} g")
    ok('Round-off tick-box appears with grams and value',await E("!document.getElementById('roExL').hidden") and 'Round off excess 0.189 g' in await T('#roExL'),await T('#roExL'))
    before=c['margin'];await pg.check('#roEx');await pg.wait_for_timeout(150);c2=await E("JB.calc(JB.read())")
    ok('Ticked: whole purchase costed to this bill, margin drops by ≈ ₹2,460 + GST',abs((before-c2['margin'])-c['exRaw']*c['avgR']*1.03)<1,f"₹{before:,.2f} → ₹{c2['margin']:,.2f}")
    ok('Nothing left as stock',c2['excessG']==0)
    ok('Costing panel says rounded off','rounded off into this bill' in await T('#cost'))
    await pg.click('#save');await pg.wait_for_timeout(250);await E("JB.go('purch')");await pg.wait_for_timeout(200)
    ok('Gold position no longer lists this bill as excess','excess' not in (await T('#posList')).lower(),(await T('#posList'))[:80])
    await E("JB.go('bill')");await pg.wait_for_timeout(100)
    await E("JB.fill(JB.S.bills[0].f);JB.S.editing=JB.S.bills[0].id;JB.render()");await pg.click('#invCost');await pg.wait_for_timeout(400);await pg.click('#pgr [data-pg="1"]');await pg.wait_for_timeout(200)
    ok('Costing sheet notes the rounded-off excess','includes excess 0.189 g rounded off' in await T('#inv'));await pg.click('#cls')
    # karigar round off
    await E("""()=>{const S=JB.S,t=JB.today();S.recs.push({id:'k1',kind:'kar',name:'Ramesh',sMode:'pct',sVal:'4',mkMode:'fixed',mkVal:'0',savedAt:1},
     {id:'j1',kind:'job',no:'JO/26-27/001',karId:'k1',iDesc:'Ring',cPur:'91.6',sMode:'pct',sVal:'4',mkMode:'fixed',mkVal:'0',iss:[{d:t,t:'99.9',g:'5',r:'13000'}],rGross:'5.22',rStone:'',savedAt:2},
     {id:'j2',kind:'job',no:'JO/26-27/002',karId:'k1',iDesc:'Silver plate',cPur:'s:92.5',sMode:'pct',sVal:'3',mkMode:'fixed',mkVal:'0',iss:[{d:t,t:'s:99.9',g:'300',r:'160'}],rGross:'313.82',savedAt:3});localStorage.setItem('jb_recs',JSON.stringify(S.recs))}""")
    gb=await E("JBF.karBal('k1','g').bal");sb=await E("JBF.karBal('k1','s').bal")
    await E("JB.go('kar')");await pg.wait_for_timeout(200);kt=await T('#karList')
    ok(f'Round-off buttons for small balances (gold {gb:.3f} g, silver {sb:.3f} g)','Round off 0.005 g gold' in kt and 'Round off 0.002 g silver' in kt,kt.replace('\n',' | ')[:220])
    btn=pg.locator('#karList [data-a=round][data-m=g]');await btn.click();await pg.wait_for_timeout(100);ok('Needs a second tap','Tap again' in await btn.inner_text());await btn.click();await pg.wait_for_timeout(200)
    ok('Gold settled to zero',abs(await E("JBF.karBal('k1','g').bal"))<0.0005)
    await pg.locator('#karList [data-a=round][data-m=s]').click();await pg.locator('#karList [data-a=round][data-m=s]').click();await pg.wait_for_timeout(200)
    ok('Silver settled to zero, card says settled',abs(await E("JBF.karBal('k1','s').bal"))<0.0005 and 'settled' in await T('#karList'))
    await pg.click('#karList summary');ok('History shows "rounded off" entries','rounded off 0.005 g gold' in await T('#karList') and 'rounded off 0.002 g silver' in await T('#karList'))
    await E("JB.S.recs.push({id:'j3',kind:'job',no:'JO/26-27/003',karId:'k1',iDesc:'Bangle',cPur:'91.6',sMode:'pct',sVal:'4',mkMode:'fixed',mkVal:'0',iss:[{d:JB.today(),t:'99.9',g:'10',r:'13000'}],rGross:'',savedAt:5});JBF.refresh();JB.go('kar')")
    await pg.wait_for_timeout(200);ok('No round-off offered for a large balance (9.990 g)','Round off' not in await T('#karList'))
    await E("JB.S.recs.push({id:'t9',kind:'ktx',karId:'k1',m:'g',d:JB.today(),ret:'9.979',savedAt:9});JBF.refresh();JB.go('kar')");await pg.wait_for_timeout(200);bal=await E("JBF.karBal('k1','g').bal");ok(f'0.011 g is above the 0.010 g limit: no button ({bal:.3f} g)','Round off' not in await T('#karList'))
    print('errors',errs);await b.close()
asyncio.run(main())
