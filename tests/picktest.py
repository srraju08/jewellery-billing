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
    E=pg.evaluate;T=pg.inner_text;V=pg.input_value
    await pg.fill('#rateBase','13000');await pg.click('#rateSave')
    await E("""()=>{const S=JB.S,t=JB.today();S.recs.push({id:'k1',kind:'kar',name:'Ramesh',sMode:'pct',sVal:'4',mkMode:'fixed',mkVal:'5000',savedAt:1},
     {id:'o1',kind:'ord',no:'ORD/26-27/001',date:t,due:'2026-12-20',cName:'Gowri',cPhone:'9876543210',iDesc:'Necklace',iPurity:'22K (916)',expWt:'20',lockOn:true,lockRate:'12300',wPct:8,mkCh:2000,adv:[{d:t,a:'50000',m:'UPI'}],og:[{d:'Old chain',t:'91.6',g:'10',s:'0',dv:'5',r:''}],savedAt:2},
     {id:'o2',kind:'ord',no:'ORD/26-27/002',date:t,due:'2026-12-05',cName:'Ravi',cPhone:'9123456780',iDesc:'Ring',iPurity:'22K (916)',expWt:'6',adv:[{d:t,a:'10000',m:'Cash'}],savedAt:3},
     {id:'j1',kind:'job',no:'JO/26-27/001',date:t,karId:'k1',ordId:'o1',iDesc:'Necklace',cPur:'91.6',sMode:'pct',sVal:'4',mkMode:'fixed',mkVal:'5000',iss:[{d:t,t:'99.9',g:'19',r:'13000'}],rGross:'20.4',rStone:'0.2',savedAt:4});localStorage.setItem('jb_recs',JSON.stringify(S.recs))}""")
    await E("JB.newBill(false);JB.go('bill')");await pg.wait_for_timeout(300)
    t=await T('#ordPick');ok('New bill shows "Bill from an order?" with both open orders',await E("!document.getElementById('ordPick').hidden") and 'Gowri' in t and 'Ravi' in t,t.replace('\n',' | ')[:200])
    ok('Ready order listed first',t.find('Gowri')<t.find('Ravi'))
    await pg.screenshot(path=SH+'pick_list.png')
    await pg.fill('#cPhone','91234');await pg.wait_for_timeout(200);t=await T('#ordPick');ok('Typing Ravi\'s phone narrows to his order','Ravi' in t and 'Gowri' not in t and 'has an open order' in t,t.split('\n')[0])
    await pg.fill('#cPhone','');await pg.fill('#cName','gow');await pg.wait_for_timeout(200);t=await T('#ordPick');ok('Typing part of the name finds Gowri','Gowri' in t and 'Ravi' not in t)
    await pg.click('#ordPick [data-pick=o1]');await pg.wait_for_timeout(300)
    vals=[await V(x) for x in ['#cName','#gross','#stoneB','#rate','#advance','#joNo','#supName']]
    ok('One tap fills the invoice from the order (weight, locked rate, advance, job)',vals==['Gowri','20.4','0.2','12300','50000','JO/26-27/001','Ramesh'],vals)
    ok('Old chain from the order is in old gold exchange',(await E("JB.read().og.length"))==1 and (await E("JB.read().og[0].d"))=='Old chain')
    ok('Picker hides once the bill is linked',await E("document.getElementById('ordPick').hidden"))
    await pg.click('#save');await pg.wait_for_timeout(300);ok('Saved: order marked Invoiced',(await E("JBF.ordStatus(JB.S.recs.find(r=>r.id==='o1'))[0]"))=='Invoiced')
    await pg.click('#newB');await pg.wait_for_timeout(300);t=await T('#ordPick');ok('Next new bill lists only Ravi','Ravi' in t and 'Gowri' not in t)
    btn=pg.locator('#ordPick [data-pick=o2]');await btn.click();await pg.wait_for_timeout(150);ok('Order with no piece received asks to tap again','Tap again' in await btn.inner_text())
    await btn.click();await pg.wait_for_timeout(300);ok('Second tap bills it',(await V('#cName'))=='Ravi' and (await V('#advance'))=='10000')
    await E("JB.newBill(false,'est');JB.go('bill')");await pg.wait_for_timeout(300);ok('Not shown on estimates',await E("document.getElementById('ordPick').hidden"))
    print('errors',errs);await b.close()
asyncio.run(main())
