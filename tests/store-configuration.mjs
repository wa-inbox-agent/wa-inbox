import assert from 'node:assert/strict';import {mkdtempSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
process.chdir(mkdtempSync(join(tmpdir(),'sale-configured-number-')));
for(const key of ['PHONE_NUMBER_ID','WABA_ID','WHATSAPP_TOKEN'])delete process.env[key];
const s=await import('../src/db.js');s.setSetting('wa_phone_number_id','155555555555555');s.setSetting('wa_waba_id','166666666666666');s.setSetting('wa_token','synthetic-never-real');
const {inspectConfiguredNumber,sendText}=await import('../src/whatsapp.js');let mode='ok',calls=[];
global.fetch=async(url,options)=>{
 const u=new URL(url);assert.equal(u.origin,'https://graph.facebook.com');assert.equal(options.headers.Authorization,'Bearer synthetic-never-real');calls.push({path:u.pathname,method:options.method});
 let data;if(u.pathname.endsWith('/phone_numbers'))data={data:mode==='foreign'?[]:[{id:'155555555555555',display_phone_number:'+966 500 000 005'}]};
 else if(options.method==='POST')data={messages:[{id:'isolated-stub'}]};
 else data={id:'155555555555555',display_phone_number:'+966 500 000 005',status:mode==='disconnected'?'PENDING':'CONNECTED',platform_type:mode==='wrong-platform'?'ON_PREMISE':'CLOUD_API'};
 return {ok:true,json:async()=>data};
};
let n=0;assert.equal((await inspectConfiguredNumber()).id,'155555555555555');n++;assert.ok(calls.every(c=>c.method==='GET'));n++;
for(mode of ['foreign','disconnected','wrong-platform']){await assert.rejects(inspectConfiguredNumber);n++;}
mode='ok';assert.equal((await sendText('966500000006','synthetic stub only')).messages[0].id,'isolated-stub');n++;assert.equal(calls.at(-1).method,'POST');n++;
console.log('PASS '+n+' stored-configuration, WABA-membership, connection-state and credential-key regressions; all fetches stubbed.');
