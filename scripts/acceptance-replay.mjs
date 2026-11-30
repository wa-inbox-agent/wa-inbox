// Synthetic replay only. No capture endpoint, credentials, provider connection or sending.
import {mkdtempSync,readFileSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';import {createHmac} from 'node:crypto';
import express from 'express';
if(process.env.NODE_ENV==='production')throw new Error('SYNTHETIC_REPLAY_ONLY');
const arg=k=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:undefined;};
const provider=arg('provider'),dir=arg('dir')&&resolve(arg('dir'));
if(process.argv[2]!=='replay'||!['zid','salla','shopify'].includes(provider)||!dir||process.argv.includes('--password')||process.argv.includes('--secret')||process.argv.includes('--username')){
 console.error('Synthetic only: node scripts/acceptance-replay.mjs replay --provider zid --dir ./synthetic-fixtures');process.exit(2);
}
const fixtures=readdirSync(dir).filter(f=>f.endsWith('.json')).sort().map(file=>{
 const raw=readFileSync(join(dir,file),'utf8');if(raw.length>1000000)throw new Error('fixture_too_large');
 const f=JSON.parse(raw);
 if(f.synthetic!==true||typeof f.topic!=='string'||!f.body||typeof f.body!=='object'||f.headers||Object.keys(f).some(k=>!['synthetic','topic','body','expectedRecords','expectedStatus','rejectAuth'].includes(k)))throw new Error('synthetic_fixture_only_no_auth_headers');
 return {...f,file};
});
if(!fixtures.length)throw new Error('no_fixtures');
const work=mkdtempSync(join(tmpdir(),'synthetic-ecom-replay-'));process.chdir(work);
for(const k of Object.keys(process.env))if(/TOKEN|SECRET|ECOM_WEBHOOK|PASSWORD/.test(k))delete process.env[k];
const {createEcommerce}=await import(fileURLToPath(new URL('../src/ecommerce.js',import.meta.url)));
const app=express(),mount=createEcommerce({app,express,tenantId:()=>'synthetic-only',requireAdmin:(req,res,next)=>req.get('x-fixture-admin')==='1'?next():res.sendStatus(403)});
app.use(express.json());mount();
const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
const origin='http://127.0.0.1:'+server.address().port;
// Refuse all non-loopback requests made by this process, including accidental future changes.
const localFetch=global.fetch;global.fetch=(url,options)=>{if(new URL(url).origin!==origin)throw new Error('non_loopback_network_forbidden');return localFetch(url,options);};
try{
 const storeRef=provider==='shopify'?'synthetic.myshopify.com':'251073';
 const registration=await fetch(origin+'/api/ecommerce/connections',{method:'POST',headers:{'Content-Type':'application/json','x-fixture-admin':'1'},body:JSON.stringify({provider,label:'Synthetic replay',store_ref:storeRef})});
 const {id}=await registration.json();if(!id)throw new Error('fixture_registration_failed');
 const secret='public-synthetic-secret',username='public-fixture',password='public-fixture';
 process.env.ECOM_WEBHOOK_BINDINGS=JSON.stringify({[id]:{provider,store_ref:storeRef,secret,username,password}});
 const results=[];
 for(const f of fixtures){
  const raw=JSON.stringify(f.body),headers={'Content-Type':'application/json'};
  if(provider==='zid')headers.authorization='Basic '+Buffer.from(username+':'+password).toString('base64');
  if(provider==='salla'){headers['x-salla-security-strategy']='Signature';headers['x-salla-signature']=createHmac('sha256',secret).update(raw).digest('hex');}
  if(provider==='shopify'){headers['x-shopify-hmac-sha256']=createHmac('sha256',secret).update(raw).digest('base64');headers['x-shopify-shop-domain']=storeRef;headers['x-shopify-topic']=f.topic;}
  if(f.rejectAuth)for(const k of Object.keys(headers))if(k!=='Content-Type')delete headers[k];
  const r=await fetch(origin+'/hooks/ecommerce/'+id+'/'+encodeURIComponent(f.topic),{method:'POST',headers,body:raw});
  const response=await r.json().catch(()=>({}));
  const state=await (await fetch(origin+'/api/ecommerce',{headers:{'x-fixture-admin':'1'}})).json();
  const checks={http:r.status===(f.expectedStatus??200),records:f.expectedRecords===undefined||state.records.length===f.expectedRecords};
  results.push({file:f.file,topic:f.topic,http:r.status,duplicate:response.duplicate===true,recordCount:state.records.length,checks});
 }
 const state=await (await fetch(origin+'/api/ecommerce',{headers:{'x-fixture-admin':'1'}})).json();
 console.log(JSON.stringify({syntheticOnly:true,provider,verdict:results.every(r=>Object.values(r.checks).every(Boolean))?'SYNTHETIC_CHECKS_PASS':'SYNTHETIC_REVIEW',deliveries:results,records:state.records,authenticityVerified:false,merchantAccepted:false,note:'Locally generated test authentication validates code mechanics only. No provider delivery provenance, merchant acceptance, complete field schema or normalized semantic correctness is established.'},null,2));
}finally{await new Promise(r=>server.close(r));}
