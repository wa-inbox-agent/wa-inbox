// Independent SQLite connections race for the same refresh lease. Synthetic only.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {ProviderLifecycle} from '../src/provider-lifecycle.js';
if(!isMainThread){
 const db=new DatabaseSync(workerData.file);db.exec('PRAGMA busy_timeout=5000');const core=new ProviderLifecycle(db);
 parentPort.postMessage('ready');parentPort.once('message',()=>{try{parentPort.postMessage({ok:true,lock:core.operations.begin({tenant:'tenant',connection:'connection',kind:workerData.kind})});}catch(e){parentPort.postMessage({ok:false,error:e.message});}finally{db.close();}});
}else{
 const dir=mkdtempSync(join(tmpdir(),'lifecycle-concurrency-')),file=join(dir,'synthetic.db'),db=new DatabaseSync(file);db.exec('PRAGMA busy_timeout=5000');const core=new ProviderLifecycle(db);
 try{
  core.begin({tenant:'tenant',connection:'connection',provider:'salla',store:'synthetic',session:'synthetic-session'});core.acceptSynthetic({tenant:'tenant',connection:'connection',credentialRef:'synthetic:first',expiresAt:Date.now()+600000,refreshDue:Date.now()+300000});
  const workers=['refresh','authorization'].map(kind=>new Worker(new URL(import.meta.url),{workerData:{file,kind}}));
  await Promise.all(workers.map(w=>new Promise((resolve,reject)=>{w.once('message',resolve);w.once('error',reject);})));const results=workers.map(w=>new Promise((resolve,reject)=>{w.once('message',resolve);w.once('error',reject);}));workers.forEach(w=>w.postMessage('start'));const actual=await Promise.all(results);assert.equal(actual.filter(r=>r.ok).length,1);assert.equal(actual.find(r=>!r.ok).error,'operation_unresolved');
  const winning=actual.find(r=>r.ok).lock;core.revoke('tenant','connection');assert.throws(()=>core.completeRefresh('tenant','connection',winning,{credentialRef:'synthetic:stale',expiresAt:Date.now()+600000,refreshDue:Date.now()+300000}),/stale_refresh/);assert.equal(core.row('tenant','connection').credential_ref,null);
  await Promise.all(workers.map(w=>new Promise(resolve=>{if(w.threadId===-1)resolve();else w.once('exit',resolve);})));console.log('PASS independent SQLite-worker refresh contention and revoke/late-completion checks; no external effects.');
 }finally{db.close();rmSync(dir,{recursive:true,force:true});}
}
