/* WeYes — end-to-end workflow: estimates, customer orders, job orders, karigar gold account,
   dashboard, customer ledger, daily rates. Uses the billing engine exposed as window.JB. */
(function(){
'use strict';
const J=window.JB;if(!J){console.error('JB missing');return}
const {S,LS,$,esc,n,nf,R,G,today,fyOf}=J;
const K={est:'est',ord:'ord',job:'job',kar:'kar',ktx:'ktx'};
const recs=k=>S.recs.filter(r=>r.kind===k);
const byId=id=>S.recs.find(r=>r.id===id);
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const addDays=(d,k)=>{const x=new Date(d||today());x.setDate(x.getDate()+k);return x.toISOString().slice(0,10)};
const custKey=(name,phone)=>{const d=String(phone||'').replace(/\D/g,'').slice(-10);return d.length===10?'p'+d:'n'+String(name||'').trim().toLowerCase()};
function putRec(r){r.savedAt=Date.now();const i=S.recs.findIndex(x=>x.id===r.id);if(i>=0)S.recs[i]=r;else S.recs.push(r);
 try{localStorage.setItem('jb_recs',JSON.stringify(S.recs))}catch(e){alertMsg('Storage is full. Export a backup and connect sync.');throw e}J.scheduleSync();refresh()}
function delRec(id){const t=J.LS.get('jb_tomb',{});t[id]=Date.now();J.LS.set('jb_tomb',t);S.recs=S.recs.filter(r=>r.id!==id);localStorage.setItem('jb_recs',JSON.stringify(S.recs));J.scheduleSync();refresh()}
function nextSeries(pre,kind,date){const ser=pre+'/'+fyOf(date)+'/';let hi=0;for(const r of recs(kind)){const x=String(r.no||'');if(x.startsWith(ser)){const k=parseInt(x.slice(ser.length),10);if(k>hi)hi=k}}return ser+String(hi+1).padStart(3,'0')}
function alertMsg(t){const el=document.querySelector('.pane.on .fmsg');if(el){el.textContent=t;el.style.color='var(--warn)'}}
function flashBtn(b,t){if(!b)return;const o=b.textContent;b.textContent=t;setTimeout(()=>b.textContent=o,1600)}
function purityOpts(sel){return J.M().map(x=>`<option value="${esc(x.n)}"${x.n===sel?' selected':''}>${esc(x.n)}</option>`).join('')}
const mtOf=x=>x&&x.m==='s'?'s':'g',mpv=x=>(mtOf(x)==='s'?'s:':'')+String(+x.p);
const mp=v=>{v=String(v??'');return v.startsWith('s:')?{m:'s',p:n(v.slice(2))}:{m:'g',p:n(v)}};
const mpFind=v=>{const q=mp(v);return J.M().find(x=>mtOf(x)===q.m&&+x.p===q.p)};
const mpName=v=>{const f=mpFind(v),q=mp(v);return f?f.n:(q.m==='s'?'Silver ':'')+q.p+'%'};
const mpOfName=nm=>{const x=J.M().find(y=>y.n===nm);return x?mpv(x):''};
const metalName=m=>m==='s'?'Silver':'Gold';
function pctOpts(sel,metal){return J.M().filter(x=>!metal||mtOf(x)===metal).map(x=>`<option value="${esc(mpv(x))}"${mpv(x)===String(sel)?' selected':''}>${esc(x.n)} · ${esc(String(+x.p))}%</option>`).join('')}
const pctOf=name=>{const m=J.M().find(x=>x.n===name);return m?+m.p:0};
const topOf=metal=>J.M().filter(x=>mtOf(x)===metal).sort((a,b)=>b.p-a.p)[0];
const shopName=()=>J.brand(S.prof.pShop||'WeYes');

/* ---------------- styles ---------------- */
document.head.insertAdjacentHTML('beforeend',`<style>
.hbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-bottom:12px}
.hbar h2{font-size:24px}.chip{display:inline-block;font-size:12px;font-weight:600;padding:3px 9px;border-radius:20px;border:1px solid var(--line);white-space:nowrap}
.chip.ok{color:var(--ok);border-color:currentColor}.chip.warn{color:var(--warn);border-color:currentColor}.chip.gold{color:var(--goldb);border-color:currentColor}
.kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:0 0 16px}
.kp .tile{cursor:pointer}.kp .tile small{display:block;color:var(--mute);font-size:12px;margin-top:2px}
.lines2{display:grid;gap:8px}.ln2{display:grid;grid-template-columns:repeat(4,minmax(0,1fr)) 44px;gap:8px;align-items:end}
.ln2 .x{min-height:44px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--warn);font-size:20px;cursor:pointer}
@media(max-width:600px){.ln2{grid-template-columns:repeat(2,minmax(0,1fr));padding-bottom:8px;border-bottom:1px solid var(--line)}.ln2 .x{grid-column:2;justify-self:end;width:44px}}
.sum{border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:var(--bg);margin:8px 0}
.sum .ln{font-size:15px}.more{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px}
.more button{text-align:left;padding:16px;min-height:72px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:600 16px Figtree,system-ui,sans-serif;cursor:pointer}
.more button small{display:block;font-weight:400;color:var(--mute);font-size:13px;margin-top:4px}
.rates{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}
.cards{display:grid;gap:10px}.card{border:1px solid var(--line);border-radius:12px;padding:12px 14px;background:var(--card)}
.card .t{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:baseline}.card .t b{font-size:16px}
.card .m{color:var(--mute);font-size:14px;margin:4px 0 8px}.card .bar{gap:6px}.card .btn{min-height:44px;padding:8px 14px;font-size:14px}.card .btn.del{margin-left:auto;background:none;border-color:transparent;color:var(--warn)}
.qa{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 16px}.qa .btn{width:100%}
.sec{font:600 13px Figtree,system-ui,sans-serif;color:var(--mute);margin:18px 0 8px}
#rateDet{border:1px solid var(--line);border-radius:12px;background:var(--card);padding:4px 14px;margin:0 0 4px}#rateDet[open]{padding-bottom:14px}#rateDet summary{justify-content:flex-start}#rateDet .rs{font-weight:400;color:var(--mute);margin-left:auto;font-size:14px}
.fmsg{font-size:14px;color:var(--mute);margin:8px 0 0}
</style>`);

/* ---------------- panes ---------------- */
document.querySelector('main.wrap').insertAdjacentHTML('afterbegin',`
<section class="pane" id="p-dash">
 <div class="hbar"><h2>Today</h2></div>
 <div class="qa"><button class="btn gold" data-go="newEst">New estimate</button><button class="btn" data-go="newOrd">New order</button><button class="btn" data-go="newJob">New job order</button><button class="btn" data-go="newBill">New bill</button></div>
 <h3 class="sec">Needs attention</h3><div class="cards" id="attn"></div>
 <h3 class="sec">Gold rate</h3>
 <details id="rateDet"><summary><span id="rateHead">Today's gold rate</span><span class="rs" id="rateMsg"></span></summary>
  <div class="rates" id="rateBox" style="margin-top:6px"></div>
  <div class="bar" style="margin-top:10px"><button class="btn pri" type="button" id="rateSave">Save rates</button></div>
  <p class="note" style="margin:8px 0 0">Enter today's pure gold and pure silver rates; every purity's rate is worked out from them. New estimates and bills start with the rate for their purity; change it on any bill when needed. It is also your gold cost on the costing sheet.</p></details>
 <h3 class="sec">Work in progress</h3><div class="kp" id="kpiW"></div>
 <h3 class="sec">Money</h3><div class="kp" id="kpiM"></div>
</section>
<section class="pane" id="p-est">
 <div class="hbar"><h2>Estimates</h2><button class="btn gold" data-go="newEst">New estimate</button></div>
 <label style="max-width:420px;margin-bottom:12px">Search customer, phone, number or item<input id="estQ" type="search"></label>
 <div class="cards" id="estList"></div>
</section>
<section class="pane" id="p-ord">
 <div class="hbar"><h2>Customer orders</h2><button class="btn gold" data-go="newOrd">New order</button></div>
 <div class="bar" style="margin-bottom:10px"><label style="flex:1;min-width:200px">Search<input id="ordQ" type="search"></label><label>Show<select id="ordF"><option value="open">Open orders</option><option value="all">All orders</option></select></label></div>
 <div class="cards" id="ordList"></div>
</section>
<section class="pane" id="p-ordf">
 <div class="hbar"><h2 id="ordTitle">New order</h2><button class="btn" data-go="ord">← Orders</button></div>
 <form id="ordForm" autocomplete="off">
 <fieldset><legend>Customer</legend><div class="row">
  <label>Name<input data-k="cName"></label><label>Phone<input data-k="cPhone" inputmode="tel"></label><label>Address <small>optional</small><input data-k="cAddr"></label>
 </div></fieldset>
 <fieldset><legend>Order</legend><div class="row">
  <label>Order no.<input data-k="no"></label><label>Order date<input data-k="date" type="date"></label><label>Delivery due<input data-k="due" type="date"></label>
  <label data-only="saved">Status<select data-k="manual"><option value="">Automatic</option><option value="Delivered">Delivered</option><option value="Cancelled">Cancelled</option></select></label>
  <label data-only="cancel">Advance / articles returned on<input data-k="refDate" type="date"></label>
 </div></fieldset>
 <fieldset><legend>Item</legend><div class="row">
  <label>Description<input data-k="iDesc"></label><label>Purity<select data-k="iPurity"></select></label><label>Expected weight (g)<input data-k="expWt" type="number" step="any" inputmode="decimal"></label>
  <label class="chk"><input type="checkbox" data-k="lockOn"> Lock gold rate for this customer</label><label>Locked rate ₹/g<input data-k="lockRate" type="number" step="any" inputmode="decimal"></label>
  <label>Notes / design details<input data-k="notes"></label>
 </div>
 <div class="row" style="margin-top:8px">
  <label>Wastage to customer %<input data-k="wPct" type="number" step="any" inputmode="decimal"></label><label>Making charge to customer ₹<input data-k="mkCh" type="number" step="any" inputmode="decimal"></label>
  <label class="costing">Karigar making, expected ₹<input data-k="mkEst" type="number" step="any" inputmode="decimal"></label><label class="costing">Karigar charge, expected %<input data-k="chEst" type="number" step="any" inputmode="decimal"></label>
 </div>
 <div class="pur"><div class="pt">Design photo</div><div class="phwrap"><div class="phbox" data-ph hidden><img alt="Design photo"><button type="button" class="x" data-phdel aria-label="Remove photo">×</button></div>
  <div class="bar"><label class="btn">Take photo<input type="file" accept="image/*" capture="environment" hidden data-phin></label><label class="btn">Gallery<input type="file" accept="image/*" hidden data-phin></label></div></div></div>
 </fieldset>
 <fieldset><legend>Old gold / silver articles received</legend><p class="note" style="margin-top:0">Old jewellery the customer hands over now. It is adjusted in the invoice as old gold exchange. Leave the rate blank to value it at the rate on the billing day.</p>
  <div class="lines2" id="ogoList"></div><button class="btn" type="button" id="ogoAdd" style="margin-top:8px">+ Add old article</button><div class="sum" id="ogoSum" hidden></div></fieldset>
 <fieldset><legend>Advance received</legend><div class="lines2" id="advList"></div><button class="btn" type="button" id="advAdd" style="margin-top:8px">+ Add advance</button>
  <div class="sum" id="ordSum"></div></fieldset>
 <div class="bar"><button class="btn pri" type="button" id="ordSave">Save order</button><button class="btn" type="button" id="ordRcpt">Order receipt</button><button class="btn" type="button" id="ordJob">Create job order</button><button class="btn gold" type="button" id="ordInv">Create invoice</button></div>
 <p class="fmsg" id="ordMsg"></p>
 <div id="ordLinks" class="cards" style="margin-top:12px"></div>
 </form>
</section>
<section class="pane" id="p-job">
 <div class="hbar"><h2>Job orders</h2><div class="bar"><button class="btn" data-go="kar">Karigars</button><button class="btn gold" data-go="newJob">New job order</button></div></div>
 <div class="bar" style="margin-bottom:10px"><label style="flex:1;min-width:200px">Search<input id="jobQ" type="search"></label><label>Show<select id="jobF"><option value="open">With karigar</option><option value="all">All job orders</option></select></label></div>
 <div class="cards" id="jobList"></div>
</section>
<section class="pane" id="p-jobf">
 <div class="hbar"><h2 id="jobTitle">New job order</h2><button class="btn" data-go="job">← Job orders</button></div>
 <form id="jobForm" autocomplete="off">
 <fieldset><legend>Job order</legend><div class="row">
  <label>Job no.<input data-k="no"></label><label>Date<input data-k="date" type="date"></label><label>Due from karigar<input data-k="due" type="date"></label>
  <label>Karigar / supplier<select data-k="karId"></select></label><label>For customer order<select data-k="ordId"></select></label>
  <label data-only="saved">Status<select data-k="manual"><option value="">Automatic</option><option value="Cancelled">Cancelled</option></select></label>
 </div></fieldset>
 <fieldset><legend>Piece and terms</legend><div class="row">
  <label>Description<input data-k="iDesc"></label><label>Purity (job order)<select data-k="cPur"></select></label><label>Target weight (g)<input data-k="tWt" type="number" step="any" inputmode="decimal"></label>
  <label>Karigar charge in<select data-k="sMode"><option value="pct">% of net wt</option><option value="g">Grams</option></select></label><label>Karigar charge<input data-k="sVal" type="number" step="any" inputmode="decimal"></label>
  <label>Making cost as<select data-k="mkMode"><option value="fixed">Fixed ₹</option><option value="perg">₹ per gram (net)</option></select></label><label>Making cost<input data-k="mkVal" type="number" step="any" inputmode="decimal"></label>
  <label>Instructions<input data-k="notes"></label>
 </div>
 <div class="pur"><div class="pt">Design photo</div><div class="phwrap"><div class="phbox" data-ph hidden><img alt="Design photo"><button type="button" class="x" data-phdel aria-label="Remove photo">×</button></div>
  <div class="bar"><label class="btn">Take photo<input type="file" accept="image/*" capture="environment" hidden data-phin></label><label class="btn">Gallery<input type="file" accept="image/*" hidden data-phin></label></div></div></div>
 </fieldset>
 <fieldset><legend>Gold / silver given to karigar</legend><div class="lines2" id="issList"></div><button class="btn" type="button" id="issAdd" style="margin-top:8px">+ Give gold</button></fieldset>
 <fieldset><legend>Diamonds &amp; stones given to karigar</legend><div class="lines2" id="sIssList"></div><button class="btn" type="button" id="sIssAdd" style="margin-top:8px">+ Give stones</button>
  <div class="pt" style="margin-top:14px;font-weight:600">Stones returned unused</div><div class="lines2" id="sRetList"></div><button class="btn" type="button" id="sRetAdd" style="margin-top:8px">+ Stones returned</button></fieldset>
 <fieldset><legend>Piece received back</legend><div class="row">
  <label>Received on<input data-k="rDate" type="date"></label><label>Gross wt (g)<input data-k="rGross" type="number" step="any" inputmode="decimal"></label><label>Stone wt (g)<input data-k="rStone" type="number" step="any" inputmode="decimal"></label><label>Remarks<input data-k="rNote"></label>
 </div><div class="sum costing" id="jobSum"></div></fieldset>
 <div class="bar"><button class="btn pri" type="button" id="jobSave">Save job order</button><button class="btn" type="button" id="jobSheet">Job sheet</button></div>
 <p class="fmsg" id="jobMsg"></p>
 </form>
</section>
<section class="pane" id="p-kar">
 <div class="hbar"><h2>Karigars</h2><button class="btn" data-go="job">← Job orders</button></div>
 <fieldset><legend id="karLeg">Add karigar / supplier</legend><div class="row">
  <label>Name<input id="kName"></label><label>Phone<input id="kPhone" inputmode="tel"></label>
  <label>Usual charge in<select id="kSMode"><option value="pct">% of net wt</option><option value="g">Grams</option></select></label><label>Usual charge<input id="kSVal" type="number" step="any"></label>
  <label>Usual making as<select id="kMkMode"><option value="fixed">Fixed ₹</option><option value="perg">₹ per gram</option></select></label><label>Usual making<input id="kMkVal" type="number" step="any"></label>
 </div><div class="bar" style="margin-top:10px"><button class="btn pri" type="button" id="kSave">Save karigar</button><button class="btn" type="button" id="kClear">Clear</button></div><p class="fmsg" id="kMsg"></p></fieldset>
 <div class="cards costing" id="karList"></div>
</section>
<section class="pane" id="p-cust">
 <div class="hbar"><h2>Customers</h2><button class="btn" data-go="more">← More</button></div>
 <label style="max-width:420px;margin-bottom:12px">Search name or phone<input id="custQ" type="search"></label>
 <div class="cards" id="custList"></div>
</section>
<section class="pane" id="p-more">
 <div class="hbar"><h2>More</h2></div>
 <div class="more">
  <button data-go="bills">Saved bills<small>Invoices, consolidated print, cancel</small></button>
  <button data-go="cust">Customers<small>Orders, bills, advances and balance by customer</small></button>
  <button data-go="kar">Karigars<small>Gold account and job history</small></button>
  <button data-go="purch">Gold purchases<small>Gold bought and position by bill</small></button>
  <button data-go="prof">Shop profile<small>Details, purity master, sync, backup</small></button>
 </div>
</section>`);

/* ---------------- small form helpers ---------------- */
const fv=(form,k)=>{const e=form.querySelector('[data-k="'+k+'"]');return e?(e.type==='checkbox'?e.checked:e.value):undefined};
const fs=(form,k,v)=>{const e=form.querySelector('[data-k="'+k+'"]');if(!e)return;if(e.type==='checkbox')e.checked=!!v;else e.value=v??''};
function lineRow(fields,vals){const d=document.createElement('div');d.className='ln2';
 d.innerHTML=fields.map(f=>f.type==='select'?`<label>${esc(f.label)}<select data-l="${f.k}">${f.opts()}</select></label>`:`<label>${esc(f.label)}<input data-l="${f.k}" type="${f.type||'text'}"${f.type==='number'?' step="any" inputmode="decimal"':''}></label>`).join('')+'<button type="button" class="x" aria-label="Remove">×</button>';
 for(const f of fields){const e=d.querySelector('[data-l="'+f.k+'"]');const v=vals[f.k]??(typeof f.def==='function'?f.def():f.def);if(v!=null)e.value=v}
 d.querySelector('.x').onclick=()=>{d.remove();d.dispatchEvent(new Event('change',{bubbles:true}))};return d}
const readLines=box=>[...box.querySelectorAll('.ln2')].map(r=>Object.fromEntries([...r.querySelectorAll('[data-l]')].map(e=>[e.dataset.l,e.value])));
function photoBlock(form,get,set){const box=form.querySelector('[data-ph]'),img=box.querySelector('img');
 const show=()=>{const pid=get();box.hidden=!pid;if(pid)J.loadPhoto(pid).then(o=>{if(o&&get()===pid)img.src=o.u})};
 form.querySelectorAll('[data-phin]').forEach(inp=>inp.addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;
  try{const o=await J.shrink(f),pid='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);await J.IDB.set(pid,o);J.PHOTO[pid]=o;set(pid);show()}catch{alertMsg('Could not read that photo.')}}));
 box.querySelector('[data-phdel]').onclick=()=>{set(null);show()};return show}

/* ---------------- daily rates ---------------- */
const basePur=(metal='g')=>topOf(metal)||(metal==='s'?{n:'Silver 999',p:99.9,m:'s'}:{n:'24K (999)',p:99.9});
function rateUI(){const r=S.prof.rates||{},by=r.by||{},b=basePur('g'),base=n(r.base)||n(by[String(+b.p)]),bs=basePur('s'),sbase=n(r.sbase)||n((r.sby||{})[String(+bs.p)]);
 $('rateBox').innerHTML=`<label style="grid-column:1/-1">Pure gold rate · ${esc(b.n)} ₹ per gram<input id="rateBase" type="number" step="any" inputmode="decimal" value="${base||''}"></label><div id="rateDer" style="grid-column:1/-1"></div><label style="grid-column:1/-1;margin-top:6px">Pure silver rate · ${esc(bs.n)} ₹ per gram <small>(₹ per kg ÷ 1000)</small><input id="rateSBase" type="number" step="any" inputmode="decimal" value="${sbase||''}"></label><div id="rateSDer" style="grid-column:1/-1"></div>`;
 const der=()=>{const v=n($('rateBase').value);$('rateDer').innerHTML=v?`<div class="sum" style="margin:0">${J.M().filter(x=>mtOf(x)==='g').sort((a,c)=>c.p-a.p).map(x=>`<div class="ln${x===b?'':' sub'}"><span>${esc(x.n)}</span><span>${esc(R(Math.round(v*x.p/b.p)))}/g</span></div>`).join('')}</div>`:''};
 const sder=()=>{const v=n($('rateSBase').value);const L=J.M().filter(x=>mtOf(x)==='s').sort((a,c)=>c.p-a.p);$('rateSDer').innerHTML=v&&L.length?`<div class="sum" style="margin:0">${L.map(x=>`<div class="ln${x===bs||+x.p===+bs.p?'':' sub'}"><span>${esc(x.n)}</span><span>${esc(R(Math.round(v*x.p/bs.p*100)/100))}/g · ${esc(R(Math.round(v*x.p/bs.p*1000)))}/kg</span></div>`).join('')}</div>`:''};
 $('rateBase').addEventListener('input',der);der();$('rateSBase').addEventListener('input',sder);sder();
 const old=r.date&&r.date!==today(),set=r.date&&!old;$('rateMsg').textContent=r.date?(old?'Last set '+r.date+', update':'Set today ✓'):'Not set, tap to enter';$('rateMsg').style.color=set?'var(--ok)':'var(--warn)';
 $('rateHead').textContent=base||sbase?[base?b.n.split(' ')[0]+' '+R(base)+'/g':'',sbase?'Silver '+R(sbase)+'/g':''].filter(Boolean).join('  ·  '):"Today's gold & silver rate";if(!set)$('rateDet').open=true}
$('rateSave').onclick=async()=>{const v=n($('rateBase').value),sv=n($('rateSBase').value),b=basePur('g'),bs=basePur('s'),msg=t=>{$('rateMsg').textContent=t;$('rateMsg').style.color='var(--warn)'};
 if(!v&&!sv)return msg('Enter the pure gold or silver rate in ₹ per gram.');
 if(v&&!(v>=500&&v<=50000))return msg('Enter the pure gold rate in ₹ per gram.');
 if(sv&&!(sv>=20&&sv<=2000))return msg(sv>2000?'Silver rate is per gram: divide the per-kg rate by 1000.':'Enter the pure silver rate in ₹ per gram.');
 const old=S.prof.rates||{},by=v?{}:(old.by||{}),sby=sv?{}:(old.sby||{});
 if(v)for(const x of J.M().filter(y=>mtOf(y)==='g'))by[String(+x.p)]=Math.round(v*x.p/b.p);
 if(sv)for(const x of J.M().filter(y=>mtOf(y)==='s'))sby[String(+x.p)]=Math.round(sv*x.p/bs.p*100)/100;
 S.prof.rates={date:today(),base:v||old.base||0,sbase:sv||old.sbase||0,by,sby};await J.saveProf();rateUI();$('rateDet').open=false;rateHint();
 if(!S.editing){if(!S.link){const r=J.rateFor($('iPurity').value);if(r)$('rate').value=r}if(!$('buyRate').value)$('buyRate').value=J.fineRate(J.metalOf($('iPurity').value))||'';J.render()}}
/* market-rate hint under the bill's selling rate: reference only, one tap to use */
$('rate').closest('label').insertAdjacentHTML('afterend','<div id="rateHint" class="note" style="margin:-4px 0 0;display:flex;gap:8px;align-items:center;flex-wrap:wrap"></div>');
function rateHint(){const h=$('rateHint');if(!h)return;const pr=$('iPurity').value,mr=J.rateFor(pr),r=S.prof.rates||{};
 if(!mr){h.innerHTML='';return}const stale=r.date!==today();
 h.innerHTML=`<span>Market ${esc(pr)}: <b>${esc(R(mr))}/g</b>${stale?' (set '+esc(r.date)+')':''}</span>${n($('rate').value)===mr?'':'<button type="button" class="btn" id="rateUse" style="min-height:44px;padding:4px 14px;font-size:14px">Use</button>'}`}
document.addEventListener('click',e=>{if(e.target.id==='rateUse'){$('rate').value=J.rateFor($('iPurity').value);J.render();J.saveDraft();rateHint()}});
function metalUI(){const m=J.metalOf($('iPurity').value),lab=$('rate').closest('label');if(lab)lab.firstChild.textContent=metalName(m)+' rate ₹/g';
 const cp=$('cPur'),cv=cp.value;cp.innerHTML=J.purOpts(false,m);if(cv&&[...cp.options].some(o=>o.value===cv))cp.value=cv;
 document.querySelectorAll('#purList .pty').forEach(x=>{const v=x.value;x.innerHTML=J.purOpts(true,m);if([...x.options].some(o=>o.value===v))x.value=v});return m}
$('iPurity').addEventListener('change',()=>{const m=metalUI();if(!S.editing&&!S.link){const r=J.rateFor($('iPurity').value);if(r)$('rate').value=r;const f=J.fineRate(m);if(f)$('buyRate').value=f;const t=topOf(m);if(t&&J.metalOf($('iPurity').value)!==(J.M().find(x=>+x.p===+$('cPur').value&&mtOf(x)===m)?m:'x'))$('cPur').value='';J.render();J.saveDraft()}rateHint()});
addEventListener('jb:newBill',()=>setTimeout(metalUI));$('rate').addEventListener('input',rateHint);
new MutationObserver(rateHint).observe($('billNo'),{attributes:true});setInterval(()=>{if(document.getElementById('p-bill').classList.contains('on'))rateHint()},1500);

/* ---------------- estimates ---------------- */
function saveEst(btn){const v=J.read(),c=J.calc(v);v._doc='est';
 if(!v.cName.trim()&&!v.iDesc.trim()){flashBtn(btn,'Add customer or item');return false}
 if(n(v.gross)>0&&!(n(v.rate)>0)){flashBtn(btn,'Enter the gold rate for this estimate');$('rate').focus();return false}
 const old=S.editing&&byId(S.editing);const r={...(old||{}),id:old?old.id:uid('e'),kind:K.est,no:v.billNo,date:v.billDate,validTill:v.validTill,cName:v.cName,cPhone:v.cPhone,iDesc:v.iDesc,iPurity:v.iPurity,gross:v.gross,total:c.total,photo:v.photo||null,f:v,status:old?.status||'open'};
 if(!old&&recs(K.est).some(x=>x.no===r.no)){r.no=nextSeries('EST',K.est,v.billDate);v.billNo=r.no;$('billNo').value=r.no}
 putRec(r);S.editing=r.id;J.LS.set('jb_draft',{editing:r.id,v,at:Date.now()});flashBtn(btn,old?'Updated ✓':'Saved ✓');J.render();return true}
function estStatus(r){if(r.status==='ordered')return['Ordered','ok'];if(r.validTill&&r.validTill<today())return['Expired','warn'];return['Open','gold']}
function openEst(r){J.fill(r.f);S.editing=r.id;J.render();J.go('bill')}
function estDoc(r){return{photos:[r.photo],build:()=>[J.invHTML(r.f)],file:'Estimate-'+r.no.replace(/[\/\\]/g,'-')+'.pdf',phone:r.cPhone,text:`${shopName()} · Estimate ${r.no}\n${r.iDesc||''} (${r.iPurity||''})\nEstimated total ${R(r.total)}${r.validTill?'\nValid till '+r.validTill:''}`}}
function estList(){const q=$('estQ').value.trim().toLowerCase();const L=recs(K.est).filter(r=>!q||[r.no,r.cName,r.cPhone,r.iDesc].join(' ').toLowerCase().includes(q)).sort((a,b)=>b.savedAt-a.savedAt);
 $('estList').innerHTML=L.length?L.map(r=>{const [st,cl]=estStatus(r);return `<div class="card"><div class="t"><b>${esc(r.cName||'—')}</b><span class="chip ${cl}">${st}</span></div>
 <div class="m">${esc(r.no)} · ${esc(r.date)} · ${esc(r.iDesc||'')} · <b>${esc(R(n(r.total)))}</b>${r.validTill?' · valid till '+esc(r.validTill):''}</div>
 <div class="bar"><button class="btn" data-a="open" data-id="${esc(r.id)}">Open</button><button class="btn" data-a="share" data-id="${esc(r.id)}">WhatsApp</button>${r.status==='ordered'?`<button class="btn" data-a="goord" data-id="${esc(r.ordId||'')}">View order</button>`:`<button class="btn gold" data-a="toord" data-id="${esc(r.id)}">Convert to order</button><button class="btn del" data-a="del" data-id="${esc(r.id)}">Delete</button>`}</div></div>`}).join(''):'<div class="empty">No estimates yet. Tap <b>New estimate</b>.</div>'}
$('estQ').addEventListener('input',estList);
$('estList').addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const r=byId(b.dataset.id);
 if(b.dataset.a==='open'&&r)openEst(r);if(b.dataset.a==='share'&&r){await J.openDoc(estDoc(r))}
 if(b.dataset.a==='del'&&r){if(confirmOnce(b,'Tap again to delete'))delRec(r.id);return}
 if(b.dataset.a==='toord'&&r)newOrder({fromEst:r});if(b.dataset.a==='goord'&&r)openOrder(r)});

/* ---------------- orders ---------------- */
let OF=null;const ordForm=$('ordForm');
const ordPhoto=photoBlock(ordForm,()=>OF&&OF.photo,p=>{OF.photo=p});
const advFields=[{k:'d',label:'Date',type:'date',def:()=>today()},{k:'a',label:'Amount ₹',type:'number'},{k:'m',label:'Paid by',type:'select',opts:()=>['UPI','Cash','Card','Bank transfer','Cheque'].map(x=>`<option>${x}</option>`).join(''),def:'UPI'},{k:'r',label:'Note',type:'text'}];
function jobsOf(ord){return recs(K.job).filter(j=>j.ordId===ord.id)}
function jobCalc(j){const iss=(j.iss||[]).map(x=>({...x,fine:n(x.g)*mp(x.t).p/100,cost:n(x.g)*n(x.r)})),issFine=iss.reduce((s,x)=>s+x.fine,0),issCost=iss.reduce((s,x)=>s+x.cost,0);
 const rcv=n(j.rGross)>0&&j.manual!=='Cancelled',net=Math.max(n(j.rGross)-n(j.rStone),0),pure=net*mp(j.cPur).p/100,chg=j.sMode==='g'?n(j.sVal):net*n(j.sVal)/100,due=rcv?pure+chg:0,mk=rcv?(j.mkMode==='perg'?n(j.mkVal)*net:n(j.mkVal)):0;
 return{iss,issFine,issCost,rcv,net,pure,chg,due,mk,bal:issFine-due,touch:net?(pure+chg)/net*100:0}}
function jobStatus(j){if(j.manual==='Cancelled')return['Cancelled','warn'];if(n(j.rGross)>0)return['Received','ok'];if(j.due&&j.due<today())return['Overdue','warn'];return['With karigar','gold']}
const liveBill=o=>{const b=o.billId&&S.bills.find(x=>x.id===o.billId);return b&&!b.f._cancelled?b:null};
const ogoFields=[{k:'d',label:'Article',type:'text'},{k:'t',label:'Purity',type:'select',opts:()=>pctOpts(),def:()=>{const m=J.M().find(x=>+x.p===91.6&&mtOf(x)==='g')||J.M()[0];return m?mpv(m):''}},{k:'g',label:'Gross g',type:'number'},{k:'s',label:'Stone / dust g',type:'number'},{k:'dv',label:'Wastage %',type:'number'},{k:'r',label:'Rate ₹/g (optional)',type:'number'}];
const mktRate=t=>{const q=mp(t),R0=S.prof.rates||{},by=(q.m==='s'?R0.sby:R0.by)||{};return n(by[String(q.p)])};
function ogoCalc(o){const L=(o.og||[]).map(x=>{const net=Math.max(n(x.g)-n(x.s),0),dg=net*n(x.dv)/100,cw=net-dg,r=n(x.r)||mktRate(x.t);return{...x,m:mp(x.t).m,net,dg,cw,fine:cw*mp(x.t).p/100,rate:r,fixed:!!n(x.r),val:cw*r}}).filter(x=>x.net>0);
 return{L,net:L.reduce((s,x)=>s+x.net,0),cw:L.reduce((s,x)=>s+x.cw,0),val:L.reduce((s,x)=>s+x.val,0),open:L.some(x=>!x.fixed)}}
function ordAdv(o){return(o.adv||[]).reduce((s,x)=>s+n(x.a),0)}
function ordStatus(o){if(o.manual)return[o.manual,o.manual==='Cancelled'?'warn':'ok'];if(liveBill(o))return['Invoiced','ok'];const js=jobsOf(o).filter(j=>j.manual!=='Cancelled');
 if(js.some(j=>n(j.rGross)>0))return['Ready','ok'];if(js.length)return[o.due&&o.due<today()?'Overdue':'With karigar',o.due&&o.due<today()?'warn':'gold'];return[o.due&&o.due<today()?'Overdue':'Booked',o.due&&o.due<today()?'warn':'gold']}
const refundDue=o=>o.manual==='Cancelled'&&!o.refDate&&(ordAdv(o)>0||(o.og||[]).some(x=>n(x.g)>0));
const isOpenOrd=o=>!['Invoiced','Delivered','Cancelled'].includes(ordStatus(o)[0]);
function newOrder(opt={}){const e=opt.fromEst;const f=e?e.f:{};
 const ec=e?J.calc(f):null,ks=recs(K.kar),kAvg=ks.length?ks.reduce((s,k)=>s+(k.mkMode==='perg'?n(k.mkVal)*n(f.gross||0):n(k.mkVal)),0)/ks.length:0,chAvg=ks.filter(k=>k.sMode!=='g'&&n(k.sVal)).map(k=>n(k.sVal));
 OF={wPct:ec?+ec.wPct.toFixed(2):'',mkCh:ec?+(ec.mk).toFixed(2):'',mkEst:kAvg?Math.round(kAvg):'',chEst:f.sMode==='pct'&&n(f.sVal)?f.sVal:chAvg.length?+(chAvg.reduce((a,b)=>a+b,0)/chAvg.length).toFixed(2):(S.prof.pSMode==='pct'&&S.prof.pSVal||''),id:null,kind:K.ord,no:nextSeries('ORD',K.ord,today()),date:today(),due:addDays(today(),14),cName:f.cName||'',cPhone:f.cPhone||'',cAddr:f.cAddr||'',iDesc:f.iDesc||'',iPurity:f.iPurity||'22K (916)',expWt:f.gross||'',lockOn:false,lockRate:f.rate||J.rateFor(f.iPurity||'22K (916)')||'',notes:'',photo:f.photo||null,adv:[],estId:e?e.id:null,manual:''};
 loadOrderForm();J.go('ordf')}
function openOrder(o){OF=JSON.parse(JSON.stringify(o));loadOrderForm();J.go('ordf')}
function loadOrderForm(){fs(ordForm,'iPurity','');ordForm.querySelector('[data-k="iPurity"]').innerHTML=purityOpts(OF.iPurity);
 for(const k of ['no','date','due','manual','cName','cPhone','cAddr','iDesc','iPurity','expWt','lockOn','lockRate','notes','refDate','wPct','mkCh','mkEst','chEst'])fs(ordForm,k,OF[k]);
 $('ogoList').innerHTML='';(OF.og||[]).forEach(x=>$('ogoList').append(lineRow(ogoFields,x)));
 $('advList').innerHTML='';(OF.adv||[]).forEach(a=>$('advList').append(lineRow(advFields,a)));
 $('ordTitle').textContent=OF.id?'Order '+OF.no:'New order';$('ordMsg').textContent='';ordPhoto();ordSum();ordLinks()}
function readOrder(){for(const k of ['no','date','due','manual','cName','cPhone','cAddr','iDesc','iPurity','expWt','lockOn','lockRate','notes','refDate','wPct','mkCh','mkEst','chEst'])OF[k]=fv(ordForm,k);OF.adv=readLines($('advList')).filter(a=>n(a.a)>0);OF.og=readLines($('ogoList')).filter(x=>n(x.g)>0);return OF}
function lockCheck(o){const rate=n(o.lockRate),wt=n(o.expWt),fr=J.fineRate(J.metalOf(o.iPurity));if(!o.lockOn||!rate||!wt||!fr)return null;
 const pur=pctOf(o.iPurity),touch=(pur+n(o.chEst))/100,reg=!!S.prof.pGstReg,pg=reg?0:n(S.prof.pPurGst),mg=reg?0:n(S.prof.pMkGst),w=n(o.wPct)/100;
 const goldCost=wt*touch*fr*(1+pg/100),mkCost=n(o.mkEst)*(1+mg/100),cost=goldCost+mkCost,sale=wt*(1+w)*rate+n(o.mkCh),margin=sale-cost,be=(cost-n(o.mkCh))/(wt*(1+w));
 return{sale,cost,margin,pct:sale?margin/sale*100:0,be,fr,touch,miss:[!n(o.chEst)&&'karigar charge',!n(o.mkEst)&&'karigar making'].filter(Boolean)}}
function ordSum(){readOrder();{const g=ogoCalc(OF),b=$('ogoSum');b.hidden=!g.L.length;b.innerHTML=g.L.map(x=>`<div class="ln sub"><span>${esc(x.d||'Old article')}: ${esc(G(x.net))} net − ${esc(G(x.dg))} wastage = ${esc(G(x.cw))}</span><span>${x.rate?esc(R(x.val))+(x.fixed?'':' today'):'rate at billing'}</span></div>`).join('')+(g.L.length?`<div class="ln tot"><span>Old gold to adjust ${esc(G(g.cw))}</span><span>${g.val?'≈ '+esc(R(g.val)):''}</span></div>${g.open?'<div class="note" style="margin:4px 0 0">Valued at today\'s rate for now; the invoice uses the rate on the billing day unless you enter a rate.</div>':''}`:'')}ordForm.querySelectorAll('[data-only=saved]').forEach(e=>e.hidden=!OF.id);ordForm.querySelectorAll('[data-only=cancel]').forEach(e=>e.hidden=OF.manual!=='Cancelled');const adv=ordAdv(OF),cash=OF.adv.filter(a=>a.m==='Cash').reduce((s,a)=>s+n(a.a),0),[st,cl]=OF.id?ordStatus(OF):['New','gold'];const est=OF.estId&&byId(OF.estId);
 $('ordSum').innerHTML=`<div class="ln"><span>Status</span><span class="chip ${cl}">${esc(st)}</span></div>${est?`<div class="ln"><span>Estimate ${esc(est.no)}</span><span>${esc(R(n(est.total)))}</span></div>`:''}<div class="ln tot"><span>Total advance</span><span>${esc(R(adv))}</span></div>${OF.lockOn&&n(OF.lockRate)?`<div class="ln sub"><span>Rate locked</span><span>${esc(R(n(OF.lockRate)))}/g</span></div>`:''}${(()=>{const L=lockCheck(OF);if(!L)return OF.lockOn&&!J.fineRate(J.metalOf(OF.iPurity))?'<div class="w">Set today\'s pure '+metalName(J.metalOf(OF.iPurity)).toLowerCase()+' rate on the Today screen to check this locked rate against cost.</div>':'';const bad=L.margin<0,thin=!bad&&L.pct<3;
  return `<div class="costing"><div class="ln"><span>Expected cost at ${esc(R(L.fr))}/g fine (touch ${esc((L.touch*100).toFixed(2))}%)</span><span>${esc(R(L.cost))}</span></div><div class="ln"><span>Expected sale at locked rate</span><span>${esc(R(L.sale))}</span></div><div class="ln tot"><span>Expected margin</span><span style="color:${bad?'var(--warn)':'inherit'}">${esc(R(L.margin))} · ${esc(L.pct.toFixed(1))}%</span></div><div class="ln sub"><span>Break-even locked rate</span><span>${esc(R(L.be))}/g</span></div>${bad?`<div class="w">Locked rate is below cost. Lock at least ${esc(R(Math.ceil(L.be)))}/g, or raise wastage or making.</div>`:thin?`<div class="w">Thin margin: under 3% of the sale.</div>`:''}${L.miss.length?`<div class="note" style="margin:4px 0 0">Enter expected ${L.miss.join(' and ')} for an accurate check.</div>`:''}</div>`})()}${refundDue(OF)?'<div class="w">Order cancelled: return the advance and any old articles (or move them to another order), then enter the date returned.</div>':''}${cash>=200000?'<div class="w">Cash advance of '+esc(R(cash))+' from one person: Section 269ST bars receiving ₹2,00,000 or more in cash.</div>':''}`}
ordForm.addEventListener('input',ordSum);ordForm.addEventListener('change',ordSum);
$('ogoAdd').onclick=()=>{$('ogoList').append(lineRow(ogoFields,{}));ordSum()};
$('advAdd').onclick=()=>{$('advList').append(lineRow(advFields,{}));ordSum()};
function ordLinks(){if(!OF.id){$('ordLinks').innerHTML='';return}const js=jobsOf(OF),bill=liveBill(OF);
 $('ordLinks').innerHTML=js.map(j=>{const [st,cl]=jobStatus(j),k=byId(j.karId);return `<div class="card"><div class="t"><b>Job ${esc(j.no)}</b><span class="chip ${cl}">${st}</span></div><div class="m">${esc(k?k.name:'—')} · due ${esc(j.due||'—')}${n(j.rGross)>0?' · received '+esc(G(n(j.rGross))):''}</div><div class="bar"><button class="btn" data-oj="${esc(j.id)}">Open job</button></div></div>`}).join('')+
 (bill?`<div class="card"><div class="t"><b>Invoice ${esc(bill.no)}</b><span class="chip ok">${esc(R(n(bill.t?.total)))}</span></div><div class="bar"><button class="btn" data-ob="${esc(bill.id)}">Open invoice</button></div></div>`:'')}
$('ordLinks').addEventListener('click',e=>{const a=e.target.closest('[data-oj]'),b=e.target.closest('[data-ob]');if(a)openJob(byId(a.dataset.oj));if(b){const x=S.bills.find(y=>y.id===b.dataset.ob);if(x){J.fill(x.f);S.editing=x.id;J.render();J.go('bill')}}});
function saveOrder(btn){readOrder();if(!OF.cName.trim()){$('ordMsg').textContent='Enter the customer name.';return false}
 const cash=OF.adv.filter(a=>a.m==='Cash').reduce((s,a)=>s+n(a.a),0);
 if(cash>=200000&&!confirmOnce(btn,'Cash ≥ ₹2 lakh. Tap again to save','cs'))return false;
 {const L=lockCheck(OF);if(L&&L.margin<0&&!confirmOnce(btn,'Rate below cost. Tap again to save','lk'))return false}
 const isNew=!OF.id;if(isNew){OF.id=uid('o');if(recs(K.ord).some(x=>x.no===OF.no))OF.no=nextSeries('ORD',K.ord,OF.date);fs(ordForm,'no',OF.no)}
 putRec(JSON.parse(JSON.stringify(OF)));
 if(isNew&&OF.estId){const e=byId(OF.estId);if(e)putRec({...e,status:'ordered',ordId:OF.id})}
 $('ordTitle').textContent='Order '+OF.no;flashBtn(btn,isNew?'Saved ✓':'Updated ✓');ordSum();ordLinks();return true}
$('ordSave').onclick=e=>saveOrder(e.currentTarget);
function ordReceiptHTML(o){const p=J.shopOf(null),adv=ordAdv(o),ph=J.PHOTO[o.photo];
 return `<div class="hd">${J.shopHead(p)}<div class="meta"><div class="ttl">ORDER RECEIPT</div><div>No. <b>${esc(o.no)}</b></div><div>Date: ${esc(o.date)}</div><div>Delivery by: ${esc(o.due||'—')}</div></div></div><hr>
 <div><b>Customer:</b> ${esc(o.cName)}${o.cPhone?' · '+esc(o.cPhone):''}</div>${o.cAddr?`<div>${esc(o.cAddr)}</div>`:''}
 <table><thead><tr><th>Item</th><th>Purity</th><th class="n">Expected weight</th><th>Gold rate</th></tr></thead><tbody><tr><td>${esc(o.iDesc)}${o.notes?'<div class="note2">'+esc(o.notes)+'</div>':''}</td><td>${esc(o.iPurity)}</td><td class="n">${n(o.expWt)?esc(G(n(o.expWt))):'—'}</td><td>${o.lockOn&&n(o.lockRate)?'Locked at '+esc(R(n(o.lockRate)))+'/g':'Rate on delivery day'}</td></tr></tbody></table>
 <div class="mid">${ph?`<div class="ph"><img src="${ph.u}" alt="Design"></div>`:''}<table><thead><tr><th>Advance date</th><th>Paid by</th><th class="n">Amount</th></tr></thead><tbody>${(o.adv||[]).map(a=>`<tr><td>${esc(a.d)}</td><td>${esc(a.m)}${a.r?' · '+esc(a.r):''}</td><td class="n">${esc(R(n(a.a)))}</td></tr>`).join('')||'<tr><td colspan="3">No advance yet</td></tr>'}<tr class="b"><td colspan="2">Total advance received</td><td class="n">${esc(R(adv))}</td></tr></tbody></table></div>
 ${(()=>{const g=ogoCalc(o);return g.L.length?`<table style="margin-top:12px"><thead><tr><th>Old article received</th><th>Purity</th><th class="n">Gross g</th><th class="n">Stone g</th><th class="n">Wastage</th><th class="n">Credited g</th><th class="n">Rate</th></tr></thead><tbody>${g.L.map(x=>{return `<tr><td>${esc(x.d||'Old article')}</td><td>${esc(mpName(x.t))}</td><td class="n">${n(x.g).toFixed(3)}</td><td class="n">${n(x.s).toFixed(3)}</td><td class="n">${n(x.dv)?esc(n(x.dv)+'%'):'—'}</td><td class="n">${x.cw.toFixed(3)}</td><td class="n">${x.fixed?esc(R(x.rate))+'/g':'On billing day'}</td></tr>`}).join('')}<tr class="b"><td colspan="5">Total old gold to adjust</td><td class="n">${g.cw.toFixed(3)}</td><td></td></tr></tbody></table>`:''})()}
 <div style="margin-top:10px"><b>Amount in words:</b> Rupees ${esc(J.words(adv))} only</div>
 <p class="note2" style="margin-top:12px">${(o.og||[]).length?'The old articles listed above are received for exchange and will be credited in the final invoice at their net weight after wastage. ':''}The advance will be adjusted in the final invoice, which is made on the actual weight of the finished piece. Please bring this receipt at delivery.</p><div class="sig">Authorised signatory</div>`}
$('ordRcpt').onclick=async e=>{if(!OF.id&&!saveOrder(e.currentTarget))return;readOrder();const o=OF;
 await J.openDoc({photos:[o.photo],build:()=>[ordReceiptHTML(o)],file:'Order-'+o.no.replace(/[\/\\]/g,'-')+'.pdf',phone:o.cPhone,text:`${shopName()} · Order ${o.no}\n${o.iDesc} (${o.iPurity})\nAdvance received ${R(ordAdv(o))}${ogoCalc(o).L.length?'\nOld gold received '+G(ogoCalc(o).cw)+' (after wastage)':''}\nDelivery by ${o.due||'—'}`})};
$('ordJob').onclick=e=>{if(!OF.id&&!saveOrder(e.currentTarget))return;readOrder();newJob({ord:OF})};
$('ordInv').onclick=async e=>{if(!OF.id&&!saveOrder(e.currentTarget))return;readOrder();invoiceFromOrder(OF)};
function ordList(){const q=$('ordQ').value.trim().toLowerCase(),f=$('ordF').value;
 const L=recs(K.ord).filter(o=>(f==='all'||isOpenOrd(o))&&(!q||[o.no,o.cName,o.cPhone,o.iDesc].join(' ').toLowerCase().includes(q))).sort((a,b)=>String(a.due).localeCompare(String(b.due)));
 $('ordList').innerHTML=L.length?L.map(o=>{const [st,cl]=ordStatus(o);return `<div class="card"><div class="t"><b>${esc(o.cName)}</b><span class="chip ${cl}">${esc(st)}</span></div>
 <div class="m">${esc(o.no)} · ${esc(o.iDesc||'')} · due ${esc(o.due||'—')} · advance ${esc(R(ordAdv(o)))}${ogoCalc(o).L.length?' · old gold '+esc(G(ogoCalc(o).cw)):''}</div><div class="bar"><button class="btn" data-o="${esc(o.id)}">Open</button></div></div>`}).join(''):'<div class="empty">No orders here. Tap <b>New order</b>, or convert an estimate.</div>'}
$('ordQ').addEventListener('input',ordList);$('ordF').addEventListener('change',ordList);
$('ordList').addEventListener('click',e=>{const b=e.target.closest('[data-o]');if(b)openOrder(byId(b.dataset.o))});

/* ---------------- job orders ---------------- */
let JF=null;const jobForm=$('jobForm');
const jobPhoto=photoBlock(jobForm,()=>JF&&JF.photo,p=>{JF.photo=p});
const issFields=[{k:'d',label:'Date',type:'date',def:()=>today()},{k:'t',label:'Metal type',type:'select',opts:()=>pctOpts(null,JF?mp(JF.cPur).m:'g'),def:()=>{const f=topOf(JF?mp(JF.cPur).m:'g');return f?mpv(f):''}},{k:'g',label:'Grams given',type:'number'},{k:'r',label:'Cost ₹/g',type:'number',def:()=>{const f=topOf(JF?mp(JF.cPur).m:'g');return f?mktRate(mpv(f))||'':''}}];
function karOpts(sel){return '<option value="">Choose…</option>'+recs(K.kar).sort((a,b)=>a.name.localeCompare(b.name)).map(k=>`<option value="${esc(k.id)}"${k.id===sel?' selected':''}>${esc(k.name)}</option>`).join('')}
function ordOpts(sel){return '<option value="">None (stock piece)</option>'+recs(K.ord).filter(o=>isOpenOrd(o)||o.id===sel).map(o=>`<option value="${esc(o.id)}"${o.id===sel?' selected':''}>${esc(o.no)} · ${esc(o.cName)}</option>`).join('')}
const stTypeOpts=()=>J.SM().map(x=>`<option value="${esc(x.n)}">${esc(x.n)}</option>`).join('');
const sIssFields=[{k:'d',label:'Date',type:'date',def:()=>today()},{k:'t',label:'Stone',type:'select',opts:stTypeOpts,def:()=>J.SM()[0].n},{k:'pc',label:'Pieces',type:'number'},{k:'w',label:'Weight (ct or g)',type:'number'},{k:'cr',label:'Cost ₹ per unit',type:'number'}];
const sRetFields=sIssFields.slice(0,4);
function jobStones(j){const M=new Map();const add=(x,sg)=>{if(!n(x.w)&&!n(x.pc))return;const k=x.t;if(!M.has(k))M.set(k,{t:k,u:J.stU(k),pc:0,w:0,amt:0,iw:0});const m=M.get(k);m.pc+=sg*n(x.pc);m.w+=sg*n(x.w);if(sg>0){m.amt+=n(x.w)*n(x.cr);m.iw+=n(x.w)}};
 (j.sIss||[]).forEach(x=>add(x,1));(j.sRet||[]).forEach(x=>add(x,-1));return[...M.values()].map(m=>({...m,cr:m.iw?m.amt/m.iw:0})).filter(m=>Math.abs(m.w)>1e-9||m.pc)}
const stTxt=L=>L.map(m=>`${+m.w.toFixed(3)} ${m.u} ${m.t}${m.pc?' ('+m.pc+(m.pc===1?' pc)':' pcs)'):''}`).join(', ');
function newJob(opt={}){const o=opt.ord;const k=opt.karId&&byId(opt.karId);
 JF={id:null,kind:K.job,no:nextSeries('JO',K.job,today()),date:today(),due:o&&o.due?addDays(o.due,-3):addDays(today(),10),karId:k?k.id:'',ordId:o?o.id:'',iDesc:o?o.iDesc:'',cPur:mpOfName(o?o.iPurity:'22K (916)'),tWt:o?o.expWt:'',sMode:k?k.sMode:'pct',sVal:k?k.sVal:'',mkMode:k?k.mkMode:'fixed',mkVal:k?k.mkVal:'',notes:o?o.notes:'',photo:o?o.photo:null,iss:[],rDate:'',rGross:'',rStone:'',rNote:'',manual:'',sIss:[],sRet:[]};
 loadJobForm();J.go('jobf')}
function openJob(j){if(!j)return;JF=JSON.parse(JSON.stringify(j));loadJobForm();J.go('jobf')}
const JK=['no','date','due','karId','ordId','manual','iDesc','cPur','tWt','sMode','sVal','mkMode','mkVal','notes','rDate','rGross','rStone','rNote'];
function loadJobForm(){jobForm.querySelector('[data-k="karId"]').innerHTML=karOpts(JF.karId);jobForm.querySelector('[data-k="ordId"]').innerHTML=ordOpts(JF.ordId);jobForm.querySelector('[data-k="cPur"]').innerHTML=pctOpts(JF.cPur);if(JF.cPur&&!String(JF.cPur).startsWith('s:')&&!mpFind(JF.cPur)){}
 for(const k of JK)fs(jobForm,k,JF[k]);$('issList').innerHTML='';(JF.iss||[]).forEach(x=>$('issList').append(lineRow(issFields,x)));$('sIssList').innerHTML='';(JF.sIss||[]).forEach(x=>$('sIssList').append(lineRow(sIssFields,x)));$('sRetList').innerHTML='';(JF.sRet||[]).forEach(x=>$('sRetList').append(lineRow(sRetFields,x)));
 $('jobTitle').textContent=JF.id?'Job order '+JF.no:'New job order';$('jobMsg').textContent=recs(K.kar).length?'':'Add your karigars first: More → Karigars.';jobPhoto();jobSum()}
function readJob(){for(const k of JK)JF[k]=fv(jobForm,k);JF.iss=readLines($('issList')).filter(x=>n(x.g)>0);JF.sIss=readLines($('sIssList')).filter(x=>n(x.w)>0||n(x.pc)>0);JF.sRet=readLines($('sRetList')).filter(x=>n(x.w)>0||n(x.pc)>0);return JF}
function jobSum(){readJob();jobForm.querySelectorAll('[data-only=saved]').forEach(e=>e.hidden=!JF.id);const c=jobCalc(JF);const k=byId(JF.karId);
 $('jobSum').innerHTML=`<div class="ln"><span>Gold given (fine)</span><span>${esc(G(c.issFine))}</span></div><div class="ln sub"><span>Cost of gold given</span><span>${esc(R(c.issCost))}</span></div>`+
 (c.rcv?`<div class="ln"><span>Net weight received</span><span>${esc(G(c.net))}</span></div><div class="ln sub"><span>Fine owed for piece @ ${esc(c.touch.toFixed(2))}% touch</span><span>${esc(G(c.due))}</span></div><div class="ln tot"><span>${c.bal>=0?'Karigar still holds':'You owe karigar'}</span><span style="color:${c.bal>=0?'inherit':'var(--warn)'}">${esc(G(Math.abs(c.bal)))} fine</span></div><div class="ln"><span>Making cost payable</span><span>${esc(R(c.mk))}</span></div>`:
 `<div class="ln sub"><span>Enter the received weight when the piece comes back</span><span></span></div>`)+(()=>{const L=jobStones(JF);return L.length?`<div class="ln"><span>${c.rcv?'Stones set in piece':'Stones with karigar'}</span><span>${esc(stTxt(L))}</span></div>`:''})()+(k?`<div class="ln sub"><span>${esc(k.name)}'s overall balance</span><span>${esc(karBalTxt(k.id))}</span></div>`:'')}
jobForm.addEventListener('input',jobSum);jobForm.addEventListener('change',e=>{if(e.target.dataset.k==='karId'&&!JF.id){const k=byId(e.target.value);if(k){fs(jobForm,'sMode',k.sMode);fs(jobForm,'sVal',k.sVal);fs(jobForm,'mkMode',k.mkMode);fs(jobForm,'mkVal',k.mkVal)}}
 if(e.target.dataset.k==='rGross'&&n(e.target.value)>0&&!fv(jobForm,'rDate'))fs(jobForm,'rDate',today());jobSum()});
$('issAdd').onclick=()=>{$('issList').append(lineRow(issFields,{}));jobSum()};
$('sIssAdd').onclick=()=>{$('sIssList').append(lineRow(sIssFields,{}));jobSum()};$('sRetAdd').onclick=()=>{$('sRetList').append(lineRow(sRetFields,{}));jobSum()};
function saveJob(btn){readJob();if(!JF.karId){$('jobMsg').textContent='Choose the karigar.';return false}if(!JF.iDesc.trim()){$('jobMsg').textContent='Describe the piece.';return false}
 const bad=JF.iss.some(x=>n(x.r)>0&&(n(x.r)<1000||n(x.r)>50000));if(bad&&!btn.dataset.ok){btn.dataset.ok=1;flashBtn(btn,'A cost rate looks wrong. Tap again');setTimeout(()=>delete btn.dataset.ok,4000);return false}
 const isNew=!JF.id;if(isNew){JF.id=uid('j');if(recs(K.job).some(x=>x.no===JF.no))JF.no=nextSeries('JO',K.job,JF.date);fs(jobForm,'no',JF.no)}
 putRec(JSON.parse(JSON.stringify(JF)));$('jobTitle').textContent='Job order '+JF.no;flashBtn(btn,isNew?'Saved ✓':'Updated ✓');$('jobMsg').textContent=n(JF.rGross)>0&&JF.ordId?'Piece received. Open the order and tap Create invoice.':'';jobSum();return true}
$('jobSave').onclick=e=>saveJob(e.currentTarget);
function jobSheetHTML(j){const p=J.shopOf(null),k=byId(j.karId),o=j.ordId&&byId(j.ordId),c=jobCalc(j),ph=J.PHOTO[j.photo],pn={n:mpName(j.cPur)};
 return `<div class="hd">${J.shopHead(p)}<div class="meta"><div class="ttl">JOB ORDER</div><div>No. <b>${esc(j.no)}</b></div><div>Date: ${esc(j.date)}</div><div>Due: <b>${esc(j.due||'—')}</b></div></div></div><hr>
 <div><b>Karigar:</b> ${esc(k?k.name:'—')}${k&&k.phone?' · '+esc(k.phone):''}</div>${o?`<div><b>Customer order:</b> ${esc(o.no)}</div>`:''}
 <table><thead><tr><th>Piece</th><th>Purity</th><th class="n">Target weight</th><th>Your charge</th><th>Making</th></tr></thead><tbody><tr><td>${esc(j.iDesc)}</td><td>${esc(pn.n)}</td><td class="n">${n(j.tWt)?esc(G(n(j.tWt))):'—'}</td><td>${j.sMode==='g'?esc(n(j.sVal)+' g'):esc(n(j.sVal)+'% of net wt')}</td><td>${j.mkMode==='perg'?esc(R(n(j.mkVal)))+'/g':esc(R(n(j.mkVal)))}</td></tr></tbody></table>
 ${j.notes?`<div><b>Instructions:</b> ${esc(j.notes)}</div>`:''}
 <div class="mid">${ph?`<div class="ph"><img src="${ph.u}" alt="Design"></div>`:''}<table><thead><tr><th>Metal given on</th><th>Type</th><th class="n">Grams</th><th class="n">Fine g</th></tr></thead><tbody>${c.iss.map(x=>{return `<tr><td>${esc(x.d)}</td><td>${esc(mpName(x.t))}</td><td class="n">${esc(n(x.g).toFixed(3))}</td><td class="n">${esc(x.fine.toFixed(3))}</td></tr>`}).join('')||'<tr><td colspan="4">No gold given yet</td></tr>'}<tr class="b"><td colspan="3">Total fine ${metalName(mp(j.cPur).m).toLowerCase()} given</td><td class="n">${esc(c.issFine.toFixed(3))}</td></tr></tbody></table></div>
 ${(j.sIss||[]).length?`<table style="margin-top:12px"><thead><tr><th>Stones given on</th><th>Stone</th><th class="n">Pieces</th><th class="n">Weight</th></tr></thead><tbody>${j.sIss.map(x=>`<tr><td>${esc(x.d)}</td><td>${esc(x.t)}</td><td class="n">${esc(x.pc||'')}</td><td class="n">${esc(n(x.w).toFixed(3)+' '+J.stU(x.t))}</td></tr>`).join('')}</tbody></table><div class="note2">Return unused stones with the piece. Broken or lost stones are recorded against you.</div>`:''}
 <table style="margin-top:18px"><tbody><tr><td>Received on: ____________</td><td>Gross wt: ____________ g</td><td>Stone wt: ____________ g</td></tr></tbody></table>
 <div style="display:flex;justify-content:space-between;margin-top:40px"><div>Karigar signature</div><div>Authorised signatory</div></div>`}
$('jobSheet').onclick=async e=>{if(!JF.id&&!saveJob(e.currentTarget))return;readJob();const j=JF,k=byId(j.karId);
 await J.openDoc({photos:[j.photo],build:()=>[jobSheetHTML(j)],file:'Job-'+j.no.replace(/[\/\\]/g,'-')+'.pdf',phone:k&&k.phone,text:`${shopName()} · Job order ${j.no}\n${j.iDesc}\nDue ${j.due||'—'}\nGold given ${G(jobCalc(j).issFine)} fine`})};
function jobList(){const q=$('jobQ').value.trim().toLowerCase(),f=$('jobF').value;
 const L=recs(K.job).filter(j=>(f==='all'||(j.manual!=='Cancelled'&&!(n(j.rGross)>0)))&&(!q||[j.no,j.iDesc,(byId(j.karId)||{}).name].join(' ').toLowerCase().includes(q))).sort((a,b)=>String(a.due).localeCompare(String(b.due)));
 $('jobList').innerHTML=L.length?L.map(j=>{const [st,cl]=jobStatus(j),k=byId(j.karId),o=j.ordId&&byId(j.ordId),c=jobCalc(j);return `<div class="card"><div class="t"><b>${esc(j.iDesc)}</b><span class="chip ${cl}">${st}</span></div>
 <div class="m">${esc(j.no)} · ${esc(k?k.name:'—')} · due ${esc(j.due||'—')}${o?' · for '+esc(o.cName):''} · given ${esc(G(c.issFine))} fine</div><div class="bar"><button class="btn" data-j="${esc(j.id)}">Open</button></div></div>`}).join(''):'<div class="empty">No job orders here.</div>'}
$('jobQ').addEventListener('input',jobList);$('jobF').addEventListener('change',jobList);
$('jobList').addEventListener('click',e=>{const b=e.target.closest('[data-j]');if(b)openJob(byId(b.dataset.j))});

/* ---------------- karigars ---------------- */
let KE=null;
function karBal(id,metal='g'){let bal=0,mk=0;for(const j of recs(K.job)){if(j.karId!==id)continue;const c=jobCalc(j);mk+=c.mk;if(mp(j.cPur).m===metal)bal+=c.bal}for(const t of recs(K.ktx)){if(t.karId!==id)continue;mk-=n(t.paid);if((t.m||'g')===metal)bal+=n(t.give)-n(t.ret)}return{bal,mk}}
function karStones(id){const M=new Map();for(const j of recs(K.job)){if(j.karId!==id||(n(j.rGross)>0&&j.manual!=='Cancelled'))continue;for(const m of jobStones(j)){if(!M.has(m.t))M.set(m.t,{...m,pc:0,w:0});const x=M.get(m.t);x.pc+=m.pc;x.w+=m.w}}return[...M.values()].filter(m=>Math.abs(m.w)>1e-9||m.pc)}
function karBalTxt(id){const one=(b,w)=>Math.abs(b)<0.0005?'':(b>0?'holds '+G(b)+' fine '+w+' of yours':'you owe '+G(-b)+' fine '+w);const t=[one(karBal(id,'g').bal,'gold'),one(karBal(id,'s').bal,'silver')].filter(Boolean);return t.length?t.join(' · '):'settled'}
function karList(){const L=recs(K.kar).sort((a,b)=>a.name.localeCompare(b.name));
 $('karList').innerHTML=L.length?L.map(k=>{const {bal,mk}=karBal(k.id),js=recs(K.job).filter(j=>j.karId===k.id),open=js.filter(j=>j.manual!=='Cancelled'&&!(n(j.rGross)>0)).length;
  return `<div class="card"><div class="t"><b>${esc(k.name)}</b><span class="chip ${Math.abs(bal)<0.0005?'ok':bal>0?'gold':'warn'}">${esc(karBalTxt(k.id))}</span></div>
  ${(()=>{const L=karStones(k.id);return L.length?`<div class="m" style="color:var(--goldb)">Holding stones: ${esc(stTxt(L))}</div>`:''})()}<div class="m">${k.phone?esc(k.phone)+' · ':''}${js.length} job${js.length===1?'':'s'} · ${open} with karigar · making still payable ${esc(R(mk))} · usual charge ${k.sMode==='g'?esc(n(k.sVal)+' g'):esc(n(k.sVal)+'%')}</div>
  <details><summary>Settle gold / pay making</summary><div class="row" style="margin-top:6px">
   <label>Date<input type="date" data-s="d" value="${esc(today())}"></label><label>Metal<select data-s="m"><option value="g">Gold</option><option value="s">Silver</option></select></label><label>Fine metal he returned (g)<input type="number" step="any" inputmode="decimal" data-s="ret"></label>
   <label>Extra fine metal you gave (g)<input type="number" step="any" inputmode="decimal" data-s="give"></label><label>Making paid ₹<input type="number" step="any" inputmode="decimal" data-s="paid"></label><label>Note<input data-s="note"></label></div>
   <div class="bar" style="margin-top:8px"><button class="btn pri" data-k="${esc(k.id)}" data-a="settle">Save entry</button></div>
   ${recs(K.ktx).filter(t=>t.karId===k.id).sort((a,b)=>String(b.d).localeCompare(String(a.d))).slice(0,10).map(t=>`<div class="m">${esc(t.d)} · ${t.ro?'rounded off '+esc(G(n(t.ret)||n(t.give)))+((t.m||'g')==='s'?' silver':' gold')+' · ':n(t.ret)?'returned '+esc(G(n(t.ret)))+((t.m||'g')==='s'?' silver':'')+' · ':''}${!t.ro&&n(t.give)?'given '+esc(G(n(t.give)))+((t.m||'g')==='s'?' silver':'')+' · ':''}${n(t.paid)?'paid '+esc(R(n(t.paid)))+' · ':''}${esc(t.note||'')} <button class="btn del" style="min-height:44px;margin-left:0" data-a="undo" data-k="${esc(t.id)}">Delete</button></div>`).join('')}</details>
  <div class="bar">${['g','s'].map(m=>{const b=karBal(k.id,m).bal;return Math.abs(b)>=0.0005&&Math.abs(b)<=RO_LIM[m]?`<button class="btn" data-k="${esc(k.id)}" data-m="${m}" data-a="round">Round off ${esc(G(Math.abs(b)))} ${m==='s'?'silver':'gold'}</button>`:''}).join('')}<button class="btn" data-k="${esc(k.id)}" data-a="edit">Edit</button><button class="btn gold" data-k="${esc(k.id)}" data-a="job">New job order</button>${js.length||recs(K.ktx).some(t=>t.karId===k.id)?'':`<button class="btn del" data-k="${esc(k.id)}" data-a="kdel">Delete</button>`}</div></div>`}).join(''):'<div class="empty">No karigars yet. Add the first one above.</div>'}
const RO_LIM={g:0.01,s:0.01};
function karClear(){KE=null;['kName','kPhone','kSVal','kMkVal'].forEach(i=>$(i).value='');$('kSMode').value='pct';$('kMkMode').value='fixed';$('karLeg').textContent='Add karigar / supplier';$('kMsg').textContent=''}
$('kClear').onclick=karClear;
$('kSave').onclick=e=>{const name=$('kName').value.trim();if(!name){$('kMsg').textContent='Enter a name.';return}
 const k={...(KE||{}),id:KE?KE.id:uid('k'),kind:K.kar,name,phone:$('kPhone').value.trim(),sMode:$('kSMode').value,sVal:$('kSVal').value,mkMode:$('kMkMode').value,mkVal:$('kMkVal').value};
 putRec(k);flashBtn(e.currentTarget,'Saved ✓');karClear();karList()};
$('karList').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const k=byId(b.dataset.k);if(!k)return;
 if(b.dataset.a==='edit'){KE=k;$('kName').value=k.name;$('kPhone').value=k.phone||'';$('kSMode').value=k.sMode||'pct';$('kSVal').value=k.sVal||'';$('kMkMode').value=k.mkMode||'fixed';$('kMkVal').value=k.mkVal||'';$('karLeg').textContent='Edit '+k.name;window.scrollTo(0,0)}
 if(b.dataset.a==='round'){if(!confirmOnce(b,'Tap again to round off','ro'))return;const m=b.dataset.m,x=karBal(k.id,m).bal;putRec({id:uid('t'),kind:K.ktx,karId:k.id,m,d:today(),ret:x>0?+x.toFixed(4):'',give:x<0?+(-x).toFixed(4):'',paid:'',note:'Round off',ro:1});karList();return}
 if(b.dataset.a==='job')newJob({karId:k.id});if(b.dataset.a==='kdel'&&confirmOnce(b,'Tap again to delete')){delRec(k.id);karList()}});
$('karList').addEventListener('click',e=>{const b=e.target.closest('[data-a=settle],[data-a=undo]');if(!b)return;
 if(b.dataset.a==='undo'){if(!confirmOnce(b,'Tap again to delete'))return;delRec(b.dataset.k);karList();return}
 const box=b.closest('details'),v=k=>box.querySelector('[data-s="'+k+'"]').value;if(!(n(v('ret'))||n(v('give'))||n(v('paid'))))return flashBtn(b,'Enter grams or amount');
 putRec({id:uid('t'),kind:K.ktx,karId:b.dataset.k,m:v('m')||'g',d:v('d')||today(),ret:v('ret'),give:v('give'),paid:v('paid'),note:v('note')});karList()});

/* ---------------- invoice from order ---------------- */
function invoiceFromOrder(o,btn){{const b=liveBill(o);if(b){J.fill(b.f);S.editing=b.id;J.render();J.go('bill');return}}
 const js=jobsOf(o).filter(j=>j.manual!=='Cancelled'),j=js.find(x=>n(x.rGross)>0);
 if(!j&&!confirmOnce(btn||$('ordInv'),'No piece received yet. Tap again to bill anyway'))return;
 const e=o.estId&&byId(o.estId),ef=e?e.f:{},k=j&&byId(j.karId),c=j&&jobCalc(j),last=(o.adv||[]).slice(-1)[0];
 J.newBill(false);
 const v={cName:o.cName,cPhone:o.cPhone,cAddr:o.cAddr,iDesc:o.iDesc,iPurity:o.iPurity,
  gross:j?j.rGross:(o.expWt||''),stoneB:j?(j.rStone||0):'',stoneA:j?(j.rStone||0):'',
  ...(o.wPct!==''&&o.wPct!=null?{wMode:'pct',wVal:o.wPct}:{wMode:ef.wMode||S.prof.pWMode||'g',wVal:ef.wVal||''}),...(o.mkCh!==''&&o.mkCh!=null?{mMode:'fixed',mVal:o.mkCh}:{mMode:ef.mMode||'fixed',mVal:ef.mVal||''}),stoneAmt:ef.stoneAmt||'',dMode:ef.dMode||'none',dVal:ef.dVal||'',
  rate:o.lockOn&&n(o.lockRate)?o.lockRate:(J.rateFor(o.iPurity)||ef.rate||''),advance:ordAdv(o)||'',advMode:last?last.m:'UPI',og:(o.og||[]).filter(x=>n(x.g)>0).map(x=>{return{d:x.d||'Old article',t:String(mp(x.t).p),tn:mpName(x.t),g:x.g,s:x.s||'',dm:'pct',dv:x.dv||'',r:n(x.r)?x.r:(mktRate(x.t)||''),u:'stock'}}),
  joNo:j?j.no:'',supName:k?k.name:'',cPur:j?String(mp(j.cPur).p):'',sMode:j?j.sMode:'pct',sVal:j?j.sVal:'',mkCost:c?+c.mk.toFixed(2):'',buyRate:J.fineRate(J.metalOf(o.iPurity))||'',
  stones:j&&jobStones(j).length?jobStones(j).map(m=>{const ms=J.SM().find(x=>x.n===m.t)||{},es=(ef.stones||[]).find(x=>x.t===m.t)||{};return{t:m.t,u:m.u,pc:m.pc||'',w:+m.w.toFixed(3),r:es.r||ms.r||'',q:es.q||'',cert:es.cert||'',cr:m.cr?+m.cr.toFixed(2):(ms.cr||'')}}):(ef.stones||[]),
  purch:j?(j.iss||[]).map(x=>({d:x.d,t:String(mp(x.t).p),tn:mpName(x.t),m:'g',val:x.g,rate:x.r})):[]};
 J.fill(v);S.photo=o.photo||(j&&j.photo)||null;S.link=o.id;J.render();J.saveDraft();J.go('bill');
 J.$('save').scrollIntoView&&0}
function confirmOnce(btn,t,k='ok'){if(btn.dataset[k]){delete btn.dataset[k];return true}btn.dataset[k]=1;flashBtn(btn,t);setTimeout(()=>delete btn.dataset[k],4000);return false}
window.addEventListener('jb:billSaved',e=>{const b=e.detail,oid=b&&b.f&&b.f._ord;if(!oid)return;const o=byId(oid);if(o&&o.billId!==b.id)putRec({...o,billId:b.id})});

/* ---------------- new bill: pick from an open order ---------------- */
document.getElementById('sampleNote').insertAdjacentHTML('afterend','<div id="ordPick" class="card" hidden style="margin-bottom:14px"></div>');
function pickUI(){const box=$('ordPick');if(!box)return;const v=J.read();
 if(S.docMode!=='bill'||S.editing||S.link){box.hidden=true;return}
 const ph=String(v.cPhone||'').replace(/\D/g,'').slice(-10),nm=String(v.cName||'').trim().toLowerCase();
 let L=recs(K.ord).filter(o=>isOpenOrd(o));const typed=nm.length>=2||ph.length>=4;
 if(typed)L=L.filter(o=>(ph.length>=4&&String(o.cPhone||'').replace(/\D/g,'').includes(ph))||(nm.length>=2&&String(o.cName||'').toLowerCase().includes(nm)));
 if(!L.length||(n(v.gross)>0&&!typed)){box.hidden=true;return}
 const rank=o=>{const st=ordStatus(o)[0];return st==='Ready'?0:st==='Overdue'?1:2};L.sort((a,b)=>rank(a)-rank(b)||String(a.due).localeCompare(String(b.due)));
 box.hidden=false;const html=`<div class="t"><b>${typed?(L.length===1?esc(L[0].cName)+' has an open order':'Open orders for this customer'):'Bill from an order?'}</b><span class="note" style="margin:0">${typed?'':'or fill the form for a walk-in sale'}</span></div>
 <div class="cards" style="margin-top:8px">${L.slice(0,6).map(o=>{const [st,cl]=ordStatus(o);return `<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:8px"><div><b>${esc(o.cName)}</b> <span class="chip ${cl}">${esc(st)}</span><div class="m" style="margin:2px 0 0">${esc(o.no)} · ${esc(o.iDesc||'')} · advance ${esc(R(ordAdv(o)))}${(o.og||[]).length?' · old gold '+esc(G(ogoCalc(o).cw)):''}</div></div><button class="btn gold" type="button" data-pick="${esc(o.id)}">Bill this order</button></div>`}).join('')}${L.length>6?`<div class="m">${L.length-6} more: type the customer's name or phone to find them.</div>`:''}</div>`;if(box.dataset.h!==html){box.innerHTML=html;box.dataset.h=html}}
$('ordPick').addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(b){const o=byId(b.dataset.pick);if(o)invoiceFromOrder(o,b);if(S.link)pickUI()}});
document.getElementById('f').addEventListener('input',e=>{if(['cName','cPhone','gross'].includes(e.target.id))pickUI()});
addEventListener('jb:newBill',()=>setTimeout(pickUI));addEventListener('jb:billSaved',()=>setTimeout(pickUI));
setInterval(()=>{if(document.getElementById('p-bill').classList.contains('on'))pickUI()},1200);

/* ---------------- customers ---------------- */
function custData(){const M=new Map();const add=(name,phone,kind,item)=>{if(!name&&!phone)return;const key=custKey(name,phone);if(!M.has(key))M.set(key,{name,phone,est:[],ord:[],bill:[]});const c=M.get(key);if(name&&!c.name)c.name=name;if(phone&&!c.phone)c.phone=phone;c[kind].push(item)};
 for(const r of recs(K.est))add(r.cName,r.cPhone,'est',r);for(const r of recs(K.ord))add(r.cName,r.cPhone,'ord',r);for(const b of S.bills)if(!b.f._cancelled)add(b.f.cName,b.f.cPhone,'bill',b);return[...M.values()]}
function custList(){const q=$('custQ').value.trim().toLowerCase();const L=custData().filter(c=>!q||[c.name,c.phone].join(' ').toLowerCase().includes(q)).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
 $('custList').innerHTML=L.length?L.map(c=>{const billed=c.bill.reduce((s,b)=>s+n(b.t?.total),0),due=c.bill.reduce((s,b)=>s+Math.max(n(b.t?.bal),0),0),held=c.ord.filter(o=>isOpenOrd(o)||refundDue(o)).reduce((s,o)=>s+ordAdv(o),0);
  return `<div class="card"><div class="t"><b>${esc(c.name||'—')}</b>${due>0.5?`<span class="chip warn">Due ${esc(R(due))}</span>`:held?`<span class="chip gold">Advance ${esc(R(held))}</span>`:'<span class="chip ok">Clear</span>'}</div>
  <div class="m">${c.phone?esc(c.phone)+' · ':''}${c.est.length} estimate${c.est.length===1?'':'s'} · ${c.ord.length} order${c.ord.length===1?'':'s'} · ${c.bill.length} bill${c.bill.length===1?'':'s'} · billed ${esc(R(billed))}</div>
  <details><summary>Show history</summary><div class="cards" style="margin-top:8px">${[
   ...c.est.map(r=>({d:r.date,h:`Estimate ${esc(r.no)} · ${esc(R(n(r.total)))}`,b:`<button class="btn" data-ce="${esc(r.id)}">Open</button>`})),
   ...c.ord.map(r=>({d:r.date,h:`Order ${esc(r.no)} · ${esc(ordStatus(r)[0])} · advance ${esc(R(ordAdv(r)))}`,b:`<button class="btn" data-co="${esc(r.id)}">Open</button>`})),
   ...c.bill.map(b=>({d:b.f.billDate,h:`Invoice ${esc(b.no)} · ${esc(R(n(b.t?.total)))}${n(b.t?.bal)>0.5?' · balance '+esc(R(n(b.t.bal))):''}`,b:`<button class="btn" data-cb="${esc(b.id)}">Open</button>`}))]
   .sort((a,b)=>String(b.d).localeCompare(String(a.d))).map(x=>`<div class="t" style="align-items:center"><span>${esc(x.d)} · ${x.h}</span>${x.b}</div>`).join('')}</div></details></div>`}).join(''):'<div class="empty">No customers yet.</div>'}
$('custQ').addEventListener('input',custList);
$('custList').addEventListener('click',e=>{const a=e.target.closest('[data-ce]'),b=e.target.closest('[data-co]'),c=e.target.closest('[data-cb]');
 if(a)openEst(byId(a.dataset.ce));if(b)openOrder(byId(b.dataset.co));if(c){const x=S.bills.find(y=>y.id===c.dataset.cb);if(x){J.fill(x.f);S.editing=x.id;J.render();J.go('bill')}}});

/* ---------------- dashboard ---------------- */
function dash(){rateUI();const t=today(),ym=t.slice(0,7);
 const ords=recs(K.ord),open=ords.filter(isOpenOrd),dueOrd=open.filter(o=>o.due&&o.due<=t),ready=open.filter(o=>ordStatus(o)[0]==='Ready');
 const jobs=recs(K.job).filter(j=>j.manual!=='Cancelled'),openJobs=jobs.filter(j=>!(n(j.rGross)>0)),lateJobs=openJobs.filter(j=>j.due&&j.due<t);
 let withK=0,oweK=0;for(const k of recs(K.kar)){const b=karBal(k.id,'g').bal;if(b>0)withK+=b;else oweK-=b}
 const refd=ords.filter(refundDue),held=open.reduce((s,o)=>s+ordAdv(o),0)+refd.reduce((s,o)=>s+ordAdv(o),0),bills=S.bills.filter(b=>!b.f._cancelled),recv=bills.reduce((s,b)=>s+Math.max(n(b.t?.bal),0),0);
 const mon=bills.filter(b=>String(b.f.billDate).slice(0,7)===ym),sales=mon.reduce((s,b)=>s+n(b.t?.total),0),mg=mon.reduce((s,b)=>s+n(b.t?.margin),0);
 const openEst=recs(K.est).filter(r=>r.status!=='ordered'&&(!r.validTill||r.validTill>=t));
 const T=(go,label,val,sub,cls='')=>`<div class="tile ${cls}" data-go="${go}"><span class="cap">${label}</span><b>${val}</b>${sub?`<small>${sub}</small>`:''}</div>`;
 $('kpiW').innerHTML=T('ord','Orders due',dueOrd.length,dueOrd.length?'today or overdue':'nothing due')+T('ord','Ready to deliver',ready.length,'piece received')+T('job','With karigars',openJobs.length,lateJobs.length?lateJobs.length+' overdue':'none overdue')+
  T('kar','Gold with karigars',G(withK),oweK>0.0005?'you owe '+G(oweK):'fine','costing')+T('est','Open estimates',openEst.length,'not yet ordered');
 $('kpiM').innerHTML=T('ord','Advances held',R(held),open.length+' open order'+(open.length===1?'':'s'))+T('bills','To collect',R(recv),'balance on invoices')+
  T('bills','Sales this month',R(sales),mon.length+' invoice'+(mon.length===1?'':'s'))+T('bills','Margin this month',R(mg),'before GST','costing');
 const A=[...dueOrd.map(o=>({d:o.due,h:`Order ${esc(o.no)} · ${esc(o.cName)} · ${esc(o.iDesc||'')}`,s:ordStatus(o),b:`<button class="btn" data-ao="${esc(o.id)}">Open</button>`})),
  ...ready.filter(o=>!dueOrd.includes(o)).map(o=>({d:o.due,h:`Ready: ${esc(o.no)} · ${esc(o.cName)}`,s:['Ready','ok'],b:`<button class="btn gold" data-ai="${esc(o.id)}">Create invoice</button>`})),
  ...refd.map(o=>({d:o.due,h:`Refund advance ${esc(R(ordAdv(o)))} · ${esc(o.no)} · ${esc(o.cName)} (order cancelled)`,s:['Refund due','warn'],b:`<button class="btn" data-ao="${esc(o.id)}">Open</button>`})),
  ...lateJobs.map(j=>({d:j.due,h:`Job ${esc(j.no)} · ${esc((byId(j.karId)||{}).name||'')} · ${esc(j.iDesc)}`,s:['Overdue','warn'],b:`<button class="btn" data-aj="${esc(j.id)}">Open</button>`}))].sort((a,b)=>String(a.d).localeCompare(String(b.d)));
 $('attn').innerHTML=A.length?A.map(x=>`<div class="card"><div class="t"><span>${x.h}</span><span class="chip ${x.s[1]}">${esc(x.s[0])}</span></div><div class="m">due ${esc(x.d||'—')}</div><div class="bar">${x.b}</div></div>`).join(''):'<div class="empty">Nothing needs attention today.</div>'}
$('attn').addEventListener('click',e=>{const a=e.target.closest('[data-ao]'),b=e.target.closest('[data-ai]'),c=e.target.closest('[data-aj]');if(a)openOrder(byId(a.dataset.ao));if(b)invoiceFromOrder(byId(b.dataset.ai));if(c)openJob(byId(c.dataset.aj))});

/* ---------------- invoice + costing sheet (internal) ---------------- */
function costHTML(v){const c=J.calc(v),p=J.shopOf(v),est=v._doc==='est',money=x=>esc(R(x)),g3=x=>esc(n(x).toFixed(3)),pn=J.M().find(x=>+x.p===+v.cPur&&mtOf(x)===J.metalOf(v.iPurity));
 const row=(a,b,cl='')=>`<tr${cl?` class="${cl}"`:''}><td>${a}</td><td class="n">${b}</td></tr>`;
 const sale=[row(`Gold ${g3(c.totW)} g × ${money(c.rate)}/g <span class="note2">(net ${g3(c.net)} g + wastage ${g3(c.wG)} g, ${esc(c.wPct.toFixed(2))}%)</span>`,money(c.gold)),row('Making charges',money(c.mk)),
  c.stVal?row(`Stones ${c.stCt?esc(c.stCt.toFixed(2))+' ct':''}`,money(c.stVal)):'',c.st-c.stVal>0.0001?row('Setting / other stone charges',money(c.st-c.stVal)):'',c.disc?row(esc(c.discLbl),'− '+money(c.disc)):'',row('<b>Sale value before GST</b>','<b>'+money(c.sub)+'</b>','b'),
  c.gst?row(`GST ${esc(String(c.gstR))}%${c.ogBefore?' on '+money(c.taxable):''}`,money(c.gst)):'',row('Bill total',money(c.total)),
  c.ogCredit?row(`Old gold taken ${g3(c.ogNet)} g (credit)`,'− '+money(c.ogCredit)):'',c.adv?row('Advance received','− '+money(c.adv)):'',row(est?'Estimated balance':'Balance payable',money(c.bal))].join('');
 const stT=c.sl.length?c.sl.map(x=>`<tr><td>${esc(x.t)}${x.q?' · '+esc(x.q):''}${x.cert?' · '+esc(x.cert):''}</td><td class="n">${x.pc||''}</td><td class="n">${x.w.toFixed(3)} ${x.u}</td><td class="n">${money(x.r)}</td><td class="n">${money(x.val)}</td><td class="n">${money(x.cr)}</td><td class="n">${money(x.cost)}</td><td class="n" style="color:${x.val-x.cost<0?'#a12a1c':'inherit'}">${money(x.val-x.cost)}</td></tr>`).join('')+`<tr class="b"><td>Total</td><td></td><td class="n">${c.stCt?c.stCt.toFixed(3)+' ct':''}</td><td></td><td class="n">${money(c.stVal)}</td><td></td><td class="n">${money(c.stCost)}</td><td class="n">${money(c.stMg)}</td></tr>`:'';
 const fineT=[J.metalOf(v.iPurity)==='s'?row('<b>Silver piece</b>',''):'',row(`Gross ${g3(c.gross)} g − actual stone ${g3(c.sa)} g = net`,g3(c.netC)+' g'),row(`Pure gold @ ${esc(pn?pn.n:(+v.cPur||0)+'%')}`,g3(c.pureW)+' g'),
  row(`Karigar charge (${v.sMode==='g'?esc(n(v.sVal)+' g'):esc(n(v.sVal)+'% of net')})`,g3(c.supW)+' g'),row(`<b>Fine gold required</b> <span class="note2">touch ${esc(c.touchPct.toFixed(2))}%</span>`,'<b>'+g3(c.fine)+' g</b>','b')].join('');
 const buy=c.pl.length?c.pl.map(x=>`<tr><td>${esc(x.d||'')}</td><td>${esc(x.tn)}</td><td class="n">${g3(x.gr)}</td><td class="n">${g3(x.g)}</td><td class="n">${money(x.r)}</td><td class="n">${money(x.amt)}</td></tr>`).join('')+`<tr class="b"><td colspan="3">Total bought</td><td class="n">${g3(c.boughtG)}</td><td class="n">${c.boughtG?money(c.avgR):''}</td><td class="n">${money(c.boughtAmt)}</td></tr>`:'<tr><td colspan="6">No gold purchase entered for this piece</td></tr>';
 const cost=[row('Gold used'+(c.excessG>0.0005?` <span class="note2">(excess ${g3(c.excessG)} g kept at average cost)</span>`:c.roEx?` <span class="note2">(includes excess ${g3(c.exRaw)} g rounded off)</span>`:''),money(c.usedAmt)),
  c.remW>0.0005?row(`Gold still to buy ${g3(c.remW)} g × ${money(c.br)}/g`,money(c.remAmt)):'',row('Making paid to karigar',money(n(v.mkCost))),c.sl.length?row('Stones cost',money(c.stCost)):'',n(v.otherCost)?row('Other costs',money(n(v.otherCost))):'',
  c.gstGold?row(`GST paid on gold (${esc(String(n(v.pgst)))}%)`,money(c.gstGold)):'',c.gstMk?row(`GST paid on making (${esc(String(n(v.mgst)))}%)`,money(c.gstMk)):'',row('<b>Total cost</b>','<b>'+money(c.cost)+'</b>','b')].join('');
 const mg=[row('Sale value before GST',money(c.sub)),row('Less total cost','− '+money(c.cost)),row('Margin on sale',money(c.saleMargin)),
  c.sl.length?row('of which margin on stones',money(c.stMg)):'',c.sl.length?row('of which margin on gold and making',money(c.saleMargin-c.stMg)):'',
  c.ogStock.length?row(`Gain on old gold kept as stock <span class="note2">(fine × ${money(c.fineRate)}/g − credit)</span>`,money(c.ogStockGain)):'',
  `<tr class="b"><td>NET MARGIN · ${esc(c.mPct.toFixed(2))}% of sale</td><td class="n" style="color:${c.margin<0?'#a12a1c':'#1d6b3a'}">${money(c.margin)}</td></tr>`].join('');
 const warn=[c.remW>0.0005?`Gold still to buy (${g3(c.remW)} g) is costed at ${money(c.br)}/g. Margin changes when you buy it.`:'',c.margin<0?'This bill is below cost.':'',
  Math.abs(c.sDiff)>0.0005?`Billed stone ${g3(c.sb)} g; actual stone ${g3(c.sa)} g (difference ${g3(c.sDiff)} g).`:'',!c.br&&c.remW>0.0005?'No estimate rate for the balance gold: cost is understated.':'',c.sl.some(x=>!x.cr)?'A stone line has no cost rate: stone cost and margin are overstated.':''].filter(Boolean);
 return `<div class="cx" style="background:#1a1712;color:#e7c873">INTERNAL COSTING · NOT FOR THE CUSTOMER</div><div class="hd">${J.shopHead(p)}<div class="meta"><div class="ttl">COSTING SHEET</div><div>${est?'Estimate':'Invoice'} <b>${esc(v.billNo)}</b></div><div>Date: ${esc(v.billDate)}</div>${v.joNo?`<div>Job order: ${esc(v.joNo)}</div>`:''}${v.supName?`<div>Karigar: ${esc(v.supName)}</div>`:''}</div></div><hr>
 <div><b>Customer:</b> ${esc(v.cName||'—')} · <b>Item:</b> ${esc(v.iDesc||'—')} (${esc(v.iPurity||'')}) · gross ${g3(c.gross)} g</div>
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:6px"><div><h3 style="font:600 14px Figtree;margin:8px 0 2px">1. What the customer pays</h3><table><tbody>${sale}</tbody></table></div>
 <div><h3 style="font:600 14px Figtree;margin:8px 0 2px">2. Fine ${J.metalOf(v.iPurity)==='s'?'silver':'gold'} the piece needs</h3><table><tbody>${fineT}</tbody></table></div></div>
 ${stT?`<h3 style="font:600 14px Figtree;margin:14px 0 2px">Stones</h3><table class="stt"><thead><tr><th>Stone</th><th class="n">Pcs</th><th class="n">Weight</th><th class="n">Sale rate</th><th class="n">Sale</th><th class="n">Cost rate</th><th class="n">Cost</th><th class="n">Margin</th></tr></thead><tbody>${stT}</tbody></table>`:''}
 <h3 style="font:600 14px Figtree;margin:14px 0 2px">3. ${J.metalOf(v.iPurity)==='s'?'Silver':'Gold'} bought for this piece</h3><table><thead><tr><th>Date</th><th>Type</th><th class="n">Grams</th><th class="n">Fine g</th><th class="n">Rate</th><th class="n">Amount</th></tr></thead><tbody>${buy}</tbody></table>
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px"><div><h3 style="font:600 14px Figtree;margin:14px 0 2px">4. Cost</h3><table><tbody>${cost}</tbody></table></div>
 <div><h3 style="font:600 14px Figtree;margin:14px 0 2px">5. Margin</h3><table><tbody>${mg}</tbody></table></div></div>
 ${warn.length?`<div style="margin-top:12px;border:1px solid #d9b9a0;background:#fbf3ec;padding:8px 10px;border-radius:6px">${warn.map(x=>'• '+x).join('<br>')}</div>`:''}
 <div class="note2" style="margin-top:14px">Margin is before income tax${c.gstReg?'':' and assumes GST on purchases is a cost because the shop is not GST registered'}. Prepared ${esc(today())}.</div>`}
$('invCost').onclick=async()=>{const v=J.read();await J.openDoc({photos:[S.photo],noShare:true,build:()=>[J.invHTML(),costHTML(v)],file:'Invoice-costing-'+String(v.billNo).replace(/[\/\\]/g,'-')+'.pdf',phone:'',text:`${shopName()} · costing ${v.billNo} · margin ${R(J.calc(v).margin)}`})};

/* ---------------- navigation ---------------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b||b.closest('.tabs'))return;const g=b.dataset.go;
 if(g==='newEst'){J.newBill(false,'est');J.go('bill')}else if(g==='newOrd')newOrder();else if(g==='newJob')newJob();else if(g==='newBill'){J.newBill(false);J.go('bill')}else J.go(g)});
function onGo(p){if(p==='bill'){rateHint();pickUI()}if(p==='dash')dash();if(p==='est')estList();if(p==='ord')ordList();if(p==='job')jobList();if(p==='kar')karList();if(p==='cust')custList()}
function refresh(){const p=(document.querySelector('.pane.on')||{}).id||'';onGo(p.replace('p-',''))}
if(!S.prof._silv){S.prof._silv=1;const P=S.prof.purities||[];if(!P.some(x=>x.m==='s')){P.push({n:'Silver 999',p:99.9,m:'s'},{n:'Silver 925',p:92.5,m:'s'});S.prof.purities=P}J.saveProf();try{J.applyProf()}catch{}}
window.JBF={jobStones,karStones,lockCheck,costHTML,saveEst,onGo,refresh,newOrder,newJob,openOrder,openJob,invoiceFromOrder,jobCalc,karBal,ordStatus};
J.go(S.editing||S.docMode==='est'?'bill':'dash');
})();
