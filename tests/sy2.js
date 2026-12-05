const {JSDOM}=require('jsdom');const fs=require('fs');const {webcrypto}=require('crypto');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8').replace(/<script src="vendor[^>]*><\/script>/,'').replace('const S={','var S=window.S={');
const store={sha:null,content:null,commits:0};
async function mockFetch(url,opt={}){const auth=(opt.headers||{}).Authorization;const res=(st,b)=>({ok:st<300,status:st,json:async()=>b,text:async()=>typeof b==='string'?b:JSON.stringify(b)});
 if(auth!=='Bearer good')return res(401,{});if(!opt.method){if(!store.sha)return res(404,{});return res(200,{sha:store.sha,content:store.content})}
 const b=JSON.parse(opt.body);if((b.sha||null)!==store.sha)return res(409,{});store.content=b.content;store.sha='s'+(++store.commits);return res(200,{})}
function dev(name,seed={}){const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://'+name+'.test/',beforeParse(w){w.jspdf=require('jspdf');w.scrollTo=()=>{};w.fetch=mockFetch;Object.defineProperty(w,'crypto',{value:webcrypto});w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;for(const k in seed)w.localStorage.setItem(k,seed[k])}});dom.window.addEventListener('error',e=>console.log(name,'ERR',e.message));return dom.window}
const sl=ms=>new Promise(r=>setTimeout(r,ms));const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);const $=(w,id)=>w.document.getElementById(id);
const dump=w=>{const o={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);o[k]=w.localStorage.getItem(k)}return o};
async function connect(w,tok,pass){$(w,'syRepo').value='srraju08/jewellery-data';$(w,'syTok').value=tok;$(w,'syPass').value=pass;$(w,'syOn').click();await sl(2500)}
(async()=>{
 const A=dev('a'),B=dev('b');await sl(400);
 A.eval("fill({cName:'Ravi',iDesc:'Chain',gross:10,rate:13000,mVal:1000,cPur:92,sVal:4,buyRate:12500});render()");$(A,'save').click();await sl(100);
 await connect(A,'good','secret123');await connect(B,'good','secret123');
 const cfg=JSON.parse(A.localStorage.getItem('jb_sync'));ok(cfg.tokenEnc&&!cfg.token&&!cfg.pass,'token stored encrypted, passphrase not remembered: keys '+Object.keys(cfg));
 ok(!A.localStorage.getItem('jb_sync').includes('good'),'token text not readable in storage');
 const id=B.eval('S.bills[0].id');ok(!!id,'B received bill');
 // concurrent offline edits
 B.eval(`fill(S.bills[0].f);S.editing='${id}';render()`);A.eval(`fill(S.bills[0].f);S.editing='${id}';render()`);
 const offline=w=>Object.defineProperty(w.navigator,'onLine',{value:false,configurable:true});const online=w=>Object.defineProperty(w.navigator,'onLine',{value:true,configurable:true});
 offline(A);offline(B);
 $(A,'mVal').value='2000';$(A,'save').click();await sl(50);$(B,'mVal').value='3000';$(B,'save').click();await sl(2000);
 online(A);$(A,'syNow').click();await sl(2500);online(B);$(B,'syNow').click();await sl(2500);$(A,'syNow').click();await sl(2500);
 const ba=A.eval('S.bills[0]'),bb=B.eval('S.bills[0]');
 ok(ba.f.mVal===bb.f.mVal,'both devices agree after conflict: making '+ba.f.mVal);
 const lost=(ba.history||[]).find(h=>h.conflict);ok(lost&&lost.f&&lost.f.mVal==='2000','other device edit kept in history (making '+(lost&&lost.f.mVal)+')');
 ok(ba.conflict===1,'bill flagged "edited on 2 devices"');
 // reopen A: locked until passphrase
 const A2=dev('a',dump(A));await sl(1500);ok(/locked/i.test($(A2,'status').textContent),'reopened without remembered passphrase shows: '+$(A2,'status').textContent);
 $(A2,'syPass').value='wrongpass';$(A2,'syOn').click();await sl(1500);ok(/Wrong passphrase/i.test($(A2,'syMsg').textContent),'wrong passphrase refused');
 $(A2,'syPass').value='secret123';$(A2,'syOn').click();await sl(2500);ok(/Synced/.test($(A2,'status').textContent),'unlocked with passphrase: '+$(A2,'status').textContent);
 // migration of an old plain-token config
 const old=dump(A);old.jb_sync=JSON.stringify({repo:'srraju08/jewellery-data',token:'good',pass:'secret123'});const A3=dev('a',old);await sl(2500);
 const c3=JSON.parse(A3.localStorage.getItem('jb_sync'));ok(c3.tokenEnc&&!c3.token,'old plain token re-saved encrypted');
 process.exit(0)})();
