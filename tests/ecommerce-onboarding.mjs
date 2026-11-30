import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {SyntheticOnboarding,syntheticOnboardingTransport} from '../src/ecommerce-onboarding.js';
let n=0;const ok=v=>{assert.ok(v);n++;};const db=new DatabaseSync(':memory:');
try{
 assert.throws(()=>new SyntheticOnboarding(db,{transport:{kind:'real'}}));n++;
 const c={tenant_id:'one',id:'z',provider:'zid',store_ref:'507530'},core=new SyntheticOnboarding(db,{transport:syntheticOnboardingTransport()});
 ok(core.status('one','z').state==='disconnected');ok((await core.start(c)).state==='preview-ready');ok(core.status('one','z').store_id==='507530');ok(core.status('one','z').operationalReady===false);ok(core.status('other','z').state==='disconnected');
 for(const provider of ['salla','shopify'])ok((await core.start({...c,id:provider,provider,store_ref:provider==='salla'?'123':'synthetic.myshopify.com'})).state==='preview-ready');
 const invalid=new SyntheticOnboarding(db,{transport:{kind:'synthetic-only',async authorize(){return{synthetic:true,provider:'zid',storeRef:'wrong'};}}});ok((await invalid.start(c)).reason==='store_identity_mismatch');
 let release;const gate=new Promise(r=>release=r),pending=new SyntheticOnboarding(db,{transport:{kind:'synthetic-only',async authorize(args){await gate;return syntheticOnboardingTransport().authorize(args);}}});
 const p=pending.start(c);ok(pending.status('one','z').state==='pending');await assert.rejects(()=>pending.start(c),/onboarding_in_progress/);n++;pending.disconnected('one','z');release();await p;ok(pending.status('one','z').state==='disconnected');
 const secret=new SyntheticOnboarding(db,{transport:{kind:'synthetic-only',async authorize(){return{synthetic:true,provider:'zid',storeRef:'507530',access_token:'not-allowed'};}}});ok((await secret.start(c)).state==='error');ok(!JSON.stringify(db.prepare('SELECT * FROM ecom_onboarding').all()).includes('not-allowed'));
 const missing=new SyntheticOnboarding(db,{transport:{kind:'synthetic-only',async authorize({provider,storeRef}){return{synthetic:true,provider,storeRef,capabilities:[]};}}});ok((await missing.start({...c,id:'missing'})).reason==='permissions_missing');
 const frozen=new SyntheticOnboarding(db,{transport:{kind:'synthetic-only',async authorize({provider,storeRef}){return{synthetic:true,provider,storeRef,pending:true};}}});ok((await frozen.start({...c,id:'pending'})).state==='pending');
 await assert.rejects(()=>core.start({...c,provider:'shopify',id:'invalid',store_ref:'https://evil.invalid'}));n++;
 console.log('PASS '+n+' synthetic provider onboarding/alias/pending/disconnect/minimization assertions.');
}finally{db.close();}
