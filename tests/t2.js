const {JSDOM}=require('jsdom');const fs=require('fs');const {webcrypto}=require('crypto');
let html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8').replace(/<script src="vendor[^>]*><\/script>/,'').replace('const S={','var S=window.S={');
function dev(seed={}){const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.jspdf=require('jspdf');w.scrollTo=()=>{};Object.defineProperty(w,'crypto',{value:webcrypto});w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;w.print=()=>{w.__p=w.document.getElementById('printArea').innerHTML};for(const k in seed)w.localStorage.setItem(k,seed[k])}});dom.window.addEventListener('error',e=>console.log('ERR',e.message,e.error&&e.error.stack&&e.error.stack.split('\n')[1]));return dom.window}
const sl=ms=>new Promise(r=>setTimeout(r,ms));const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{
 const w=dev();await sl(400);const d=w.document,$=id=>d.getElementById(id),ev=(id)=>$(id).dispatchEvent(new w.Event('input',{bubbles:true}));
 const fillv=o=>{w.eval('fill('+JSON.stringify(o)+');render()')};
 ok(/^INV\/\d\d-\d\d\/001$/.test($('billNo').value),'FY numbering starts at '+$('billNo').value);
 // 1 frozen GST + shop
 w.eval("S.prof.pGstReg=true;S.prof.pShop='Muneshwara Jewellery';S.prof.pState='Karnataka (29)';applyProf()");$('newB').click();
 fillv({cName:'Ravi',cPhone:'99',iDesc:'Ring',gross:10,stoneB:0,wMode:'pct',wVal:8,rate:12000,mMode:'fixed',mVal:1000,gstOn:true,gstRate:3,cPur:92,sMode:'pct',sVal:4,buyRate:12500,mkCost:500,pgst:3,mgst:5,advMode:'Cash',balMode:'Cash',advance:''});
 $('save').click();await sl(150);const id1=w.eval('S.editing');const tot1=w.eval(`S.bills.find(b=>b.id==='${id1}').t.total`);
 w.eval("S.prof.pGstReg=false;S.prof.pShop='Changed Name';applyProf()");w.eval(`fill(S.bills.find(b=>b.id==='${id1}').f);S.editing='${id1}';render()`);
 ok($('totCap').textContent.replace(/[^0-9]/g,'').includes(String(tot1)),'saved GST bill unchanged after GST turned off ('+$('totCap').textContent+')');
 $('invBtn').click();await sl(60);const inv=$('inv').innerHTML;ok(inv.includes('Muneshwara Jewellery')&&!inv.includes('Changed Name'),'reprint keeps original shop name');
 ok(inv.includes('<th>HSN</th>')&&inv.includes('7113'),'HSN 7113 on invoice');ok(inv.includes('Place of supply: Karnataka (29)'),'place of supply on tax invoice');ok(inv.includes('<svg class="mj"'),'MJ logo on invoice');
 $('cls').click();
 // 8 purchase GST cost
 const cost=$('cost').textContent;ok(/GST paid, no credit/.test(cost),'purchase GST counted as cost: '+(cost.match(/GST paid, no credit[^₹]*₹[\d,\.]+/)||[''])[0]);
 // 6 cash per day: second bill same customer same day
 w.eval("S.prof.pGstReg=false;applyProf()");$('newB').click();const no2=$('billNo').value;
 fillv({billNo:no2,billDate:$('billDate').value,cName:'Ravi',cPhone:'99',iDesc:'Chain',gross:8,rate:12000,mMode:'fixed',mVal:500,advMode:'UPI',balMode:'Cash',cPur:92,sVal:4,buyRate:12500});
 ok(/from this customer on/.test($('warns').textContent),'per-day cash check across bills: '+$('warns').textContent.slice(0,110));
 ok(no2.endsWith('/002'),'next number '+no2);
 $('save').click();await sl(150);const id2=w.eval('S.editing');
 // 2 cancel
 w.eval("go('bills')");let btn=d.querySelector(`[data-d="${id2}"]`);btn.click();btn.click();await sl(150);
 ok(/CANCELLED/.test($('list').textContent)&&!d.querySelector(`[data-d="${id2}"]`),'bill cancelled, not deleted');
 ok(!/from this customer/.test(((()=>{$('newB').click();fillv({cName:'Ravi',cPhone:'99',iDesc:'x',gross:1,rate:100,balMode:'Cash'});return $('warns').textContent})())),'cancelled bill excluded from cash check');
 $('newB').click();ok($('billNo').value.endsWith('/003'),'cancelled number not reused: next '+$('billNo').value);
 w.eval(`fill(S.bills.find(b=>b.id==='${id2}').f);S.editing='${id2}';render()`);ok($('save').disabled,'cancelled bill cannot be saved');$('invBtn').click();await sl(60);ok(/CANCELLED on/.test($('inv').textContent),'cancelled banner on print');$('cls').click();
 // FY change
 $('newB').click();$('billDate').value='2027-04-02';$('billDate').dispatchEvent(new w.Event('change',{bubbles:true}));ok($('billNo').value==='INV/27-28/001','date in next FY gives '+$('billNo').value);
 // 5 old gold net mode
 w.eval("S.prof.pGstReg=true;S.prof.pOgGst='net';applyProf()");$('newB').click();
 fillv({cName:'Og',iDesc:'Necklace',gross:20,rate:12000,mMode:'fixed',mVal:0,gstOn:true,gstRate:3,og:[{d:'old',t:'91.6',g:10,s:0,dm:'pct',dv:0,r:11000,u:'stock'}],cPur:92,sVal:4,buyRate:12500});
 const ln=$('lines').textContent;ok(/Taxable value₹1,30,000/.test(ln.replace(/\s/g,'')),'net mode taxable = 2,40,000 − 1,10,000: '+(ln.match(/Taxable value[^C]*/)||[''])[0]);
 // 9 history compact
 $('save').click();await sl(100);for(let i=0;i<5;i++){$('mVal').value=String(100+i);ev('mVal');$('save').click();await sl(30)}
 const b=w.eval("S.bills.find(b=>b.cust==='Og')");ok(b.history.length===5&&!b.history[4].f&&b.history[4].ch&&'mVal' in b.history[4].ch,'history keeps only changes ('+JSON.stringify(b.history[4].ch)+')');
 ok(/Storage used on this device/.test($('stMeter').textContent),$('stMeter').textContent);
 // 3 clear device
 const before=w.eval('S.bills.length');w.eval("go('prof')");$('resetB').click();$('resetB').click();await sl(100);
 ok(w.eval('S.bills.length')===0&&before>0,'clear this device works ('+before+' bills cleared): '+$('rMsg').textContent);
 ok($('eraseB').disabled,'erase everywhere disabled until ERASE typed');$('eraseTxt').value='ERASE';$('eraseTxt').dispatchEvent(new w.Event('input'));ok(!$('eraseB').disabled,'erase enabled after typing ERASE');
 process.exit(0)})();
