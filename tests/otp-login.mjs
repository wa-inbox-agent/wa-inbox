import assert from 'node:assert/strict';
import {mkdtempSync,cpSync,mkdirSync,writeFileSync,readFileSync,existsSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
import {randomInt,scryptSync,createHmac} from 'node:crypto';
const source=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const root=mkdtempSync(path.join(tmpdir(),'otp-login-test-'));
cpSync(path.join(source,'src'),path.join(root,'src'),{recursive:true});
cpSync(path.join(source,'public'),path.join(root,'public'),{recursive:true});
writeFileSync(path.join(root,'package.json'),'{"type":"module"}');
symlinkSync(path.join(source,'node_modules'),path.join(root,'node_modules'),'dir');
// WhatsApp functions are stubbed in this isolated copy: no credentials, no provider requests.
writeFileSync(path.join(root,'src/whatsapp.js'),`
import {appendFileSync,mkdirSync} from 'node:fs';
const call=(name,args)=>{mkdirSync('data',{recursive:true});appendFileSync('data/transports.jsonl',JSON.stringify({name,args})+'\\n');return {messages:[{id:'stub-'+Date.now()+Math.random()}]};};
export const sendText=async(...a)=>call('sendText',a),sendTemplate=async(...a)=>call('sendTemplate',a),sendTemplateEx=async(...a)=>call('sendTemplateEx',a),sendMedia=async(...a)=>call('sendMedia',a),sendMediaId=async(...a)=>call('sendMediaId',a),sendInteractive=async(...a)=>call('sendInteractive',a);
export const uploadMedia=async()=>'x',getMediaUrl=async()=>'x',downloadMedia=async()=>({buf:Buffer.alloc(0),contentType:'text/plain'});
export const listTemplates=async()=>[],createTemplate=async()=>({}),deleteTemplate=async()=>({});
export const getBusinessProfile=async()=>({}),updateBusinessProfile=async()=>({}),getNumberQuality=async()=>({}),verifyNumberForLink=async(id,display)=>({id,display_number:display});
`);
process.chdir(root);process.env.PHONE_NUMBER_ID='1226967047176539';
const s=await import(pathToFileURL(path.join(root,'src/db.js'))),db=s.db;
const {createDepartmentPrivacy}=await import(pathToFileURL(path.join(root,'src/department-privacy.js')));
createDepartmentPrivacy({app:{use(){}}});
const otp=await import(pathToFileURL(path.join(root,'src/otp-login.js')));
let assertions=0;const check=(ok,label)=>{assert.ok(ok,label);assertions++;};

// ---- unit: store ----
{let t=1e9;const codes=['111111','222222','333333','444444','555555','666666'];let i=0;
 const st=otp.createOtpStore({now:()=>t,randomCode:()=>codes[i++]});
 const a=st.issue('966500000001');check(a.ok&&a.code==='111111','issue');
 check(st.issue('966500000001').reason==='cooldown','cooldown');
 check(!st.verify('966500000001','000000'),'wrong code');
 check(!st.verify('966500000002','111111'),'code bound to its own number');
 check(st.verify('966500000001','111111'),'right code');
 check(!st.verify('966500000001','111111'),'single use');
 t+=61e3;const b=st.issue('966500000001');
 for(let n=0;n<5;n++)st.verify('966500000001','999999');
 check(!st.verify('966500000001',b.code),'5 wrong tries invalidates the code');
 t+=61e3;const c=st.issue('966500000001');t+=otp.OTP_TTL_MS+1;check(!st.verify('966500000001',c.code),'expired');
 let n2=0;const st2=otp.createOtpStore({now:()=>t,randomCode:()=>String(100000+n2++)});let ok=0;
 for(let n=0;n<8;n++){t+=61e3;if(st2.issue('966500000009').ok)ok++;}check(ok===5,'hourly cap '+ok);
 check(otp.normalizePhone('0501234567')==='966501234567'&&otp.normalizePhone('+966 50 123 4567')==='966501234567'&&otp.normalizePhone('abc')===null,'normalize');
 check(otp.isOtpKeyword(' دخول ')&&otp.isOtpKeyword('Login')&&!otp.isOtpKeyword('أريد الدخول للدورة'),'keyword exact match only');
}

// ---- integration ----
db.prepare('UPDATE phone_numbers SET connected=1').run();
db.prepare("UPDATE phone_numbers SET connected=1,display_number='966173152962' WHERE phone_number_id='1226967047176539'").run();
const pass='isolated-password',salt='fixture-salt',hash=salt+':'+scryptSync(pass,salt,32).toString('hex');
for(const u of ['owner','staff','inactive','dup1','dup2'])s.createAgent({username:u,name:u,passHash:hash,role:u==='owner'?'admin':'agent',phoneNumberId:u==='owner'?null:'1226967047176539'});
const id=n=>s.getAgentByUsername(n).id;
s.setAgentPhone(id('owner'),'966500000001');s.setAgentPhone(id('staff'),'966500000002');s.setAgentPhone(id('inactive'),'966500000003');s.setAgentActive(id('inactive'),false);
s.setAgentPhone(id('dup1'),'966500000009');s.setAgentPhone(id('dup2'),'966500000009');
const secret='synthetic-webhook-secret',port1=randomInt(34000,41000),port2=randomInt(41001,49000);
const mkenv=(port,extra={})=>({PATH:process.env.PATH,HOME:process.env.HOME,PORT:String(port),AUTH_SECRET:'isolated-test-signing-secret',PHONE_NUMBER_ID:'1226967047176539',WABA_ID:'fixture',WHATSAPP_TOKEN:'fixture-not-real',VERIFY_TOKEN:'fixture',META_APP_SECRET:secret,WEBHOOK_SIGNATURE_ENFORCE:'1',NODE_ENV:'production',...extra});
let logs='';const kids=[];
const root2=mkdtempSync(path.join(tmpdir(),'otp-login-test-gate-'));for(const d of ['src','public'])cpSync(path.join(root,d),path.join(root2,d),{recursive:true});writeFileSync(path.join(root2,'package.json'),'{"type":"module"}');symlinkSync(path.join(source,'node_modules'),path.join(root2,'node_modules'),'dir');
const start=(port,extra,cwd=root)=>{const c=spawn(process.execPath,['src/server.js'],{cwd,env:mkenv(port,extra),stdio:['ignore','pipe','pipe']});c.stdout.on('data',b=>logs+=b);c.stderr.on('data',b=>logs+=b);kids.push(c);return c;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const calls=()=>existsSync('data/transports.jsonl')?readFileSync('data/transports.jsonl','utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[];
const mk=base=>async(url,{method='GET',body,cookie,raw,headers={}}={})=>{const r=await fetch(base+url,{method,headers:{...(cookie?{cookie}:{}),...(body?{'Content-Type':'application/json'}:{}),...headers},body:raw??(body?JSON.stringify(body):undefined)});const text=await r.text();let data;try{data=JSON.parse(text);}catch{}return {status:r.status,text,data,headers:r.headers};};
const base1='http://127.0.0.1:'+port1,req=mk(base1),req2=mk('http://127.0.0.1:'+port2);
let seq=0;
async function inbound(from,text,{ageSec=0}={}){
 const msg={from,id:'wamid.test'+(++seq),timestamp:String(Math.floor(Date.now()/1000)-ageSec),type:'text',text:{body:text}};
 const raw=JSON.stringify({object:'whatsapp_business_account',entry:[{id:'fixture',changes:[{field:'messages',value:{metadata:{phone_number_id:'1226967047176539'},contacts:[{wa_id:from,profile:{name:'X'}}],messages:[msg]}}]}]});
 const sig='sha256='+createHmac('sha256',secret).update(raw).digest('hex');
 const r=await req('/webhook',{method:'POST',raw,headers:{'Content-Type':'application/json','x-hub-signature-256':sig}});await sleep(250);return r;
}
const codeFrom=c=>c.args[1].match(/\b(\d{6})\b/)?.[1];
try{
 start(port1);start(port2,{RECAPTCHA_SECRET:'fixture-not-a-real-secret',RECAPTCHA_SITE_KEY:'fixture-site'},root2);
 for(const p of [port1,port2])for(let i=0;i<100;i++){try{await fetch('http://127.0.0.1:'+p+'/api/health');break;}catch{await sleep(40);}}
 const cfg=await req('/api/auth/otp-config');check(cfg.data.enabled&&cfg.data.number==='966173152962','otp-config public, shows the Academy number');

 // password login still works (no captcha secret configured on server 1)
 const pw=await req('/api/auth/login',{method:'POST',body:{username:'owner',password:pass}});check(pw.status===200,'password login still works');
 check((await req('/api/auth/login',{method:'POST',body:{username:'owner',password:'bad'}})).status===401,'bad password rejected');

 // request a code from the registered number
 await inbound('966500000001','دخول');
 let sent=calls().filter(c=>c.name==='sendText');check(sent.length===1&&sent[0].args[0]==='966500000001','one normal text reply to the sender');
 check(sent[0].args[2]==='1226967047176539'&&!calls().some(c=>/template/i.test(c.name)),'reply is plain text from the Academy number, no template');
 const code=codeFrom(sent[0]);check(/^\d{6}$/.test(code),'6-digit code');
 check(db.prepare("SELECT count(*) n FROM messages WHERE body LIKE ?").get('%'+code+'%').n===0,'code is not stored in the inbox/messages');
 check(db.prepare("SELECT count(*) n FROM conversations WHERE wa_id='966500000001'").get().n===0,'staff login request is not shown as an inbox conversation');

 // verify
 check((await req('/api/auth/otp-verify',{method:'POST',body:{phone:'966500000001',code:'000000'}})).status===401,'wrong code rejected');
 check((await req('/api/auth/otp-verify',{method:'POST',body:{phone:'966500000002',code}})).status===401,'owner code does not log in another account');
 const ok=await req('/api/auth/otp-verify',{method:'POST',body:{phone:'0500000001',code}});check(ok.status===200&&ok.data.agent.username==='owner','right code logs in the owner (local number format accepted)');
 const ck=ok.headers.get('set-cookie').split(';')[0];check((await req('/api/me',{cookie:ck})).data.agent.username==='owner','session works');
 check((await req('/api/auth/otp-verify',{method:'POST',body:{phone:'966500000001',code}})).status===401,'code is single use');

 // cooldown reply carries no new code
 await inbound('966500000001','دخول');sent=calls().filter(c=>c.name==='sendText');
 check(sent.length===2&&!codeFrom(sent[1]),'second request inside a minute gets a wait message, no code');

 // senders that must NOT receive a code
 const before=calls().length;
 await inbound('966599999999','دخول');
 await inbound('966500000003','دخول');
 await inbound('966500000009','دخول');
 await inbound('966500000002','أريد الدخول للدورة');
 await inbound('966500000002','دخول',{ageSec:600});
 check(!calls().slice(before).some(c=>c.name==='sendText'&&codeFrom(c)),'unknown, inactive, shared-number, free-text and stale messages never get a code');
 check(db.prepare("SELECT count(*) n FROM conversations WHERE wa_id='966599999999'").get().n===1,'unknown sender is handled as a normal customer message');

 // replayed webhook with the same message id does not issue again
 await inbound('966500000002','دخول');const n1=calls().filter(c=>c.name==='sendText'&&codeFrom(c)).length;check(n1===2,'staff number gets its own code');

 // admin sets phones
 const owner=ck;
 const sid=id('staff');
 check((await req('/api/agents/'+sid+'/phone',{method:'POST',body:{phone:'123'},cookie:owner})).status===400,'invalid phone rejected');
 check((await req('/api/agents/'+sid+'/phone',{method:'POST',body:{phone:'966500000001'},cookie:owner})).status===409,'phone already used by another account rejected');
 const set=await req('/api/agents/'+sid+'/phone',{method:'POST',body:{phone:'0500000077'},cookie:owner});check(set.status===200&&set.data.phone==='966500000077','phone normalized and saved');
 const staffLogin=await req('/api/auth/login',{method:'POST',body:{username:'staff',password:pass}});
 check((await req('/api/agents/'+sid+'/phone',{method:'POST',body:{phone:'0500000078'},cookie:staffLogin.headers.get('set-cookie').split(';')[0]})).status===403,'staff cannot set phones');
 check((await req('/api/agents/'+sid+'/phone',{method:'POST',body:{phone:''},cookie:owner})).status===200&&!s.getAgent(sid).phone&&true,'phone can be cleared');
 check((await req('/api/agents/'+sid+'/phone',{method:'POST',body:{phone:'x'}})).status===401,'anonymous cannot set phones');

 // reCAPTCHA stays enforced on both paths when configured (server 2)
 check((await req2('/api/auth/login',{method:'POST',body:{username:'owner',password:pass}})).status===400,'password login needs captcha');
 check((await req2('/api/auth/otp-verify',{method:'POST',body:{phone:'966500000001',code:'123456'}})).status===400,'otp verify needs captcha');
 const bogus=await req2('/api/auth/otp-verify',{method:'POST',body:{phone:'966500000001',code:'123456',recaptcha_token:'bogus'}});check([400,502].includes(bogus.status),'bogus captcha token rejected '+bogus.status);
 check((await req2('/api/auth/captcha-config')).data.site_key==='fixture-site','captcha-config unchanged');
 console.log('PASS '+assertions+' isolated assertions. Provider requests: 0 (stub transport only).');
}catch(e){console.error(logs);throw e;}finally{for(const k of kids){k.kill('SIGTERM');await new Promise(r=>k.once('exit',r));}db.close();}
